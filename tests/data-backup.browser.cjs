// Profile > Data & backup across all ten configurations; export download, restore and undo in one.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFile} = require('node:fs/promises');
const {chromium, webkit} = require('playwright');
const {fresh, storageKeys} = require('../src/demo-data.js');
const {startServer, configurations, seed, offline} = require('./helpers.cjs');

const key = storageKeys('personal').data;
const initial = fresh();
const entries = {'form.training.mode.v1': 'personal', [key]: JSON.stringify(initial), 'form.preferences.v1': '{"name":"Lifter"}'};
const readData = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), key);

async function openData(page, origin, angle) {
  await offline(page);
  await seed(page, {angle, entries});
  await page.goto(origin);
  await page.locator('nav').getByRole('button', {name: 'Profile', exact: true}).click();
  await page.locator('#data-open').click();
}

for (const [name, engine] of Object.entries({chromium, webkit})) {
  test(name + ' data and backup', async t => {
    const server = await startServer();
    const browser = await engine.launch();
    try {
      for (const c of configurations) {
        await t.test(c.id + ' ' + c.env, async () => {
          const page = await browser.newPage({viewport: {width: c.width, height: c.height}, reducedMotion: 'reduce'});
          const errors = [];
          page.on('pageerror', e => errors.push(e.message));
          try {
            await openData(page, server.origin, c.angle);
            assert.equal(await page.locator('#headline').textContent(), 'Data');
            assert.equal(await page.locator('nav [data-nav=Profile]').getAttribute('aria-current'), 'page');
            assert.match(await page.locator('.data-summary').textContent(), new RegExp('^' + initial.workouts.length + ' workouts · ' + initial.routines.length + ' routines'));
            for (const b of await page.locator('.data-card [data-surface=button]:visible').all()) {
              const box = await b.boundingBox();
              assert.ok(box.x >= 0 && box.x + box.width <= c.width + 0.5 && box.height >= 44);
            }
            assert.deepEqual(errors, []);
          } finally {
            await page.close();
          }
        });
      }

      await t.test('export, restore and undo', async () => {
        const context = await browser.newContext({viewport: {width: 382, height: 678}, reducedMotion: 'reduce', acceptDownloads: true});
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', e => errors.push(e.message));
        try {
          await openData(page, server.origin, 0);
          const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', {name: 'Export backup'}).click()]);
          assert.match(download.suggestedFilename(), /^form-backup-\d{4}-\d\d-\d\d\.json$/);
          const backup = JSON.parse(await readFile(await download.path(), 'utf8'));
          assert.equal(backup.format, 'form-backup');
          assert.deepEqual(backup.training, initial);
          assert.equal(backup.preferences.name, 'Lifter');

          const smaller = {...initial, workouts: initial.workouts.slice(0, 2)};
          page.once('dialog', d => d.accept());
          await page.locator('.data-card input[type=file]').setInputFiles({name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({...backup, training: smaller}))});
          await page.getByText('Backup restored: 2 workouts').waitFor();
          assert.deepEqual(await readData(page), smaller);
          await page.locator('nav').getByRole('button', {name: 'Workouts', exact: true}).click();
          assert.equal(await page.locator('#history-count').textContent(), '2 workouts');
          await page.locator('nav').getByRole('button', {name: 'Profile', exact: true}).click();
          await page.locator('#data-open').click();

          await page.locator('.data-card input[type=file]').setInputFiles({name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{"nope":1}')});
          await page.getByText('This file does not contain valid FORM training data.').waitFor();
          assert.deepEqual(await readData(page), smaller);

          page.once('dialog', d => d.accept());
          await page.getByRole('button', {name: /^Undo last restore/}).click();
          await page.getByText('Earlier data restored.').waitFor();
          assert.deepEqual(await readData(page), initial);
          assert.equal(await page.getByRole('button', {name: /^Undo last restore/}).isHidden(), true);
          assert.deepEqual(errors, []);
        } finally {
          await context.close();
        }
      });
    } finally {
      await browser.close();
      await server.close();
    }
  });
}
