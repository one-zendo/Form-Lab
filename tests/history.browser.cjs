// Workout history page across all ten Duo configurations, plus delete and save-as-routine transactions.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {chromium, webkit} = require('playwright');
const {fresh, storageKeys} = require('../src/demo-data.js');
const {startServer, configurations, seed, offline} = require('./helpers.cjs');

const key = storageKeys('personal').data;
const initial = fresh();
initial.workouts = initial.workouts.slice(0, 4);
const entries = {'form.training.mode.v1': 'personal', [key]: JSON.stringify(initial)};
const readData = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), key);

async function openHistory(page, origin, angle) {
  await offline(page);
  await seed(page, {angle, entries});
  await page.goto(origin);
  await page.locator('nav').getByRole('button', {name: 'Workouts', exact: true}).click();
  await page.locator('#history-open').click();
}

for (const [name, engine] of Object.entries({chromium, webkit})) {
  test(name + ' workout history', async t => {
    const server = await startServer();
    const browser = await engine.launch();
    try {
      for (const c of configurations) {
        await t.test(c.id + ' ' + c.env, async () => {
          const page = await browser.newPage({viewport: {width: c.width, height: c.height}, reducedMotion: 'reduce'});
          const errors = [];
          page.on('pageerror', e => errors.push(e.message));
          try {
            await openHistory(page, server.origin, c.angle);
            assert.equal(await page.locator('#headline').textContent(), 'History');
            assert.equal(await page.locator('nav [data-nav=Workouts]').getAttribute('aria-current'), 'page');
            assert.equal(await page.locator('.history-card').count(), 4);
            const first = page.locator('.history-card').first();
            const box = await first.boundingBox();
            assert.ok(box.x >= 0 && box.x + box.width <= c.width + 0.5);
            await first.locator('.history-toggle').click();
            assert.equal(await first.locator('.history-toggle').getAttribute('aria-expanded'), 'true');
            assert.ok(await first.locator('.history-set').count() > 0);
            await first.locator(':scope > .form-surface > path[d]').waitFor({state: 'attached'});
            await page.locator('#history-back').click();
            assert.equal(await page.locator('#headline').textContent(), 'Workouts');
            assert.equal(await page.locator('#history-count').textContent(), '4');
            assert.deepEqual(await readData(page), initial);
            assert.deepEqual(errors, []);
          } finally {
            await page.close();
          }
        });
      }

      await t.test('delete and save as routine', async () => {
        const page = await browser.newPage({viewport: {width: 382, height: 678}, reducedMotion: 'reduce'});
        const errors = [];
        page.on('pageerror', e => errors.push(e.message));
        try {
          await openHistory(page, server.origin, 0);
          const newest = [...initial.workouts].sort((a, b) => Date.parse(b.start_time) - Date.parse(a.start_time))[0];
          const first = page.locator('.history-card').first();
          await first.locator('.history-toggle').click();
          await first.getByRole('button', {name: 'Save as routine'}).click();
          await page.getByText('Saved as routine in Workouts.').waitFor();
          let data = await readData(page);
          assert.equal(data.routines.length, initial.routines.length + 1);
          assert.equal(data.routines.at(-1).title, newest.title);
          page.once('dialog', d => d.dismiss());
          await page.locator('.history-card').first().getByRole('button', {name: 'Delete'}).click();
          assert.equal((await readData(page)).workouts.length, 4);
          page.once('dialog', d => d.accept());
          await page.locator('.history-card').first().getByRole('button', {name: 'Delete'}).click();
          await page.getByText('Workout deleted.').waitFor();
          data = await readData(page);
          assert.equal(data.workouts.length, 3);
          assert.ok(!data.workouts.some(w => w.id === newest.id));
          assert.equal(await page.locator('.history-card').count(), 3);
          await page.reload();
          await page.locator('nav').getByRole('button', {name: 'Workouts', exact: true}).click();
          assert.equal(await page.locator('#history-count').textContent(), '3');
          assert.equal(await page.locator('.routine-card').count(), initial.routines.length + 1);
          assert.deepEqual(errors, []);
        } finally {
          await page.close();
        }
      });
    } finally {
      await browser.close();
      await server.close();
    }
  });
}
