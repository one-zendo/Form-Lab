const {test, before, after} = require('node:test');
const assert = require('node:assert/strict');
const {createServer} = require('node:http');
const {readFile} = require('node:fs/promises');
const {resolve, extname, sep} = require('node:path');
const {chromium, webkit} = require('playwright');
const {refs} = require('../src/hardware.js');
const {fresh, storageKeys} = require('../src/demo-data.js');

const root = resolve(__dirname, '..');
const types = {'.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json'};
const server = createServer(async (req, res) => {
  const path = resolve(root, '.' + new URL(req.url, 'http://localhost').pathname);
  const file = path === root ? resolve(root, 'index.html') : path;
  try {
    if (!file.startsWith(root + sep)) throw new Error('Outside fixture');
    const contents = await readFile(file);
    res.setHeader('Content-Type', types[extname(file)] || 'application/octet-stream');
    res.end(contents);
  } catch {
    res.writeHead(404).end();
  }
});
before(() => new Promise(resolve => server.listen(0, '127.0.0.1', resolve)));
after(() => new Promise(resolve => server.close(resolve)));

const key = storageKeys('personal').data;
const initial = fresh();
initial.routines = initial.routines.slice(0, 2);
initial.routines[0].exercises = initial.routines[0].exercises.slice(0, 1);
initial.routines[0].exercises[0].sets = initial.routines[0].exercises[0].sets.slice(0, 2);
const origin = () => 'http://127.0.0.1:' + server.address().port;
const readData = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), key);

async function openWorkouts(page, angle) {
  await page.addInitScript(({angle, key, initial}) => {
    Object.defineProperty(screen, 'orientation', {value: Object.assign(new EventTarget(), {angle}), configurable: true});
    if (!localStorage.getItem(key)) {
      localStorage.setItem('form.training.mode.v1', 'personal');
      localStorage.setItem(key, JSON.stringify(initial));
      localStorage.setItem('form.demo.import.v1', 'untouched demo storage');
      localStorage.setItem('form.preferences.v1', '{"name":"Existing user"}');
    }
  }, {angle, key, initial});
  await page.goto(origin());
  await page.locator('nav').getByRole('button', {name: 'Workouts',exact:true}).click();
}

for (const [name, engine] of Object.entries({chromium, webkit})) {
  test(name + ' Digital Paper', async t => {
    const browser = await engine.launch();
    try {
      for (const [id, ref] of Object.entries(refs)) {
        for (const [env, [width, height]] of [['Native', ref.full], ['Safari', ref.safari]]) {
          await t.test(id + ' ' + env, async () => {
            const page = await browser.newPage({viewport: {width, height}, reducedMotion: 'reduce'});
            const errors = [];
            page.on('pageerror', error => errors.push(error.message));
            try {
              await openWorkouts(page, id === 'FL1' ? 90 : id === 'FL2' ? 270 : 0);
              const shell = page.locator('#shell');
              assert.equal(await shell.getAttribute('data-profile'), id);
              assert.equal(await shell.getAttribute('data-env'), env);
              const nav = await page.locator('nav').boundingBox();
              const opener = page.getByRole('button', {name: /^Open routine/}).first();
              const menuButton=page.getByRole('button',{name:/^Manage routine/}).first();
              await menuButton.click();
              await page.getByRole('button',{name:'Duplicate',exact:true}).waitFor();
              assert.equal(await page.getByRole('dialog').count(),0);
              await page.keyboard.press('Escape');
              assert.equal(await menuButton.getAttribute('aria-expanded'),'false');
              await opener.click();
              const paper = page.getByRole('dialog');
              const title = paper.getByLabel('Routine name');
              const edit = paper.getByRole('button', {name: 'Edit routine'});
              const bounds = await paper.boundingBox();
              assert.ok(bounds.x >= 0 && bounds.y >= 0);
              assert.ok(bounds.x + bounds.width <= width && bounds.y + bounds.height <= height);
              assert.ok(bounds.width > width * 0.8 && bounds.height > height * 0.8);
              await paper.locator(':scope > .form-surface > path[d]').waitFor({state: 'attached'});
              const field = await title.boundingBox();
              const row = paper.locator('.paper-table-row').nth(1);
              const rowBounds = await row.boundingBox();
              assert.equal(await title.getAttribute('readonly'), '');
              await edit.click();
              assert.deepEqual(await title.boundingBox(), field);
              assert.deepEqual(await row.boundingBox(), rowBounds);
              assert.deepEqual(await paper.boundingBox(), bounds);
              assert.equal(await paper.evaluate(el => el.getAnimations({subtree: true}).length), 0);
              await title.fill('Unsaved changes');
              await page.keyboard.press('Escape');
              assert.equal(await title.inputValue(), initial.routines[0].title);
              assert.equal(await edit.evaluate(el => el === document.activeElement), true);
              await page.keyboard.press('Escape');
              await paper.waitFor({state: 'hidden'});
              await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label')?.startsWith('Open routine'));
              assert.deepEqual(await page.locator('nav').boundingBox(), nav);
              assert.deepEqual(await readData(page), initial);
              assert.deepEqual(errors, []);
            } finally {
              await page.close();
            }
          });
        }
      }

      await t.test('saves a draft, rejects concurrent edits and retains failed drafts', async () => {
        const page = await browser.newPage({reducedMotion: 'no-preference'});
        try {
          await openWorkouts(page, 0);
          const open = () => page.getByRole('button', {name: /^Open routine/}).first().click();
          await open();
          const paper = page.getByRole('dialog');
          assert.equal(await paper.evaluate(el => el.getAnimations()[0]?.effect.getTiming().duration), 320);
          await page.emulateMedia({reducedMotion: 'reduce'});
          await page.waitForFunction(() => !document.querySelector('dialog').getAnimations().length);
          const edit = paper.getByRole('button', {name: 'Edit routine'});
          await edit.click();
          await paper.getByLabel('Routine name').fill('Updated routine');
          await paper.getByLabel('Weight (kg)').first().fill('22.5');
          await paper.getByText('Set 2 details',{exact:true}).click();
          await paper.getByRole('button', {name: 'Remove set'}).last().click();
          await paper.getByRole('button', {name: 'Add set', exact: true}).click();
          await paper.getByLabel('Reps', {exact: true}).last().fill('0');
          await paper.getByRole('button', {name: 'Add exercise'}).click();
          await paper.getByLabel('Exercise name').last().fill('New exercise');
          await paper.getByRole('button', {name: 'Save', exact: true}).click();
          await paper.waitFor({state: 'hidden'});
          const saved = await readData(page);
          assert.deepEqual(saved.workouts, initial.workouts);
          assert.deepEqual(saved.routines[1], initial.routines[1]);
          assert.equal(saved.routines[0].title, 'Updated routine');
          assert.equal(saved.routines[0].exercises[0].sets[0].weight_kg, 22.5);
          assert.equal(saved.routines[0].exercises[0].sets[1].reps, 0);
          assert.equal(saved.routines[0].exercises[1].title, 'New exercise');
          assert.equal(await page.evaluate(() => localStorage.getItem('form.demo.import.v1')), 'untouched demo storage');
          assert.equal(await page.evaluate(() => localStorage.getItem('form.preferences.v1')), '{"name":"Existing user"}');
          await page.reload();
          await page.locator('nav').getByRole('button', {name: 'Workouts',exact:true}).click();
          await open();
          await edit.click();
          await paper.getByLabel('Routine name').fill('Unsaved draft');
          await page.evaluate(key => {
            const newer = JSON.parse(localStorage.getItem(key));
            newer.routines[0].title = 'Concurrent edit';
            localStorage.setItem(key, JSON.stringify(newer));
          }, key);
          await paper.getByRole('button', {name: 'Save', exact: true}).click();
          await paper.getByText(/changed elsewhere/).waitFor();
          assert.equal(await paper.getByLabel('Routine name').inputValue(), 'Unsaved draft');
          assert.equal((await readData(page)).routines[0].title, 'Concurrent edit');
          await paper.getByRole('button', {name: 'Cancel', exact: true}).click();
          await paper.getByRole('button', {name: 'Close routine'}).click();
          await paper.waitFor({state: 'hidden'});
          await open();
          assert.equal(await paper.getByLabel('Routine name').inputValue(), 'Concurrent edit');
        } finally {
          await page.close();
        }
      });
    } finally {
      await browser.close();
    }
  });
}
