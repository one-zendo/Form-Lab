// Routine preview and Digital Paper editor across all ten Duo configurations (Build 222 behavior).
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {chromium, webkit} = require('playwright');
const {fresh, storageKeys} = require('../src/demo-data.js');
const {startServer, configurations, seed, offline} = require('./helpers.cjs');

const key = storageKeys('personal').data;
const initial = fresh();
initial.routines = initial.routines.slice(0, 2);
initial.routines[0].exercises = initial.routines[0].exercises.slice(0, 1);
initial.routines[0].exercises[0].sets = initial.routines[0].exercises[0].sets.slice(0, 2);
const entries = {
  'form.training.mode.v1': 'personal',
  [key]: JSON.stringify(initial),
  'form.demo.import.v1': 'untouched demo storage',
  'form.preferences.v1': '{"name":"Existing user"}'
};
const readData = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), key);

async function openWorkouts(page, origin, angle) {
  await offline(page);
  await seed(page, {angle, entries});
  await page.goto(origin);
  await page.locator('nav').getByRole('button', {name: 'Workouts', exact: true}).click();
}

for (const [name, engine] of Object.entries({chromium, webkit})) {
  test(name + ' Digital Paper', async t => {
    const server = await startServer();
    const browser = await engine.launch();
    try {
      for (const c of configurations) {
        await t.test(c.id + ' ' + c.env, async () => {
          const page = await browser.newPage({viewport: {width: c.width, height: c.height}, reducedMotion: 'reduce'});
          const errors = [];
          page.on('pageerror', error => errors.push(error.message));
          try {
            await openWorkouts(page, server.origin, c.angle);
            const shell = page.locator('#shell');
            assert.equal(await shell.getAttribute('data-profile'), c.id);
            assert.equal(await shell.getAttribute('data-env'), c.env);
            const nav = await page.locator('nav').boundingBox();
            const opener = page.getByRole('button', {name: /^Open routine/}).first();
            await opener.click();
            assert.equal(await opener.getAttribute('aria-expanded'), 'true');
            const pencil = page.getByRole('button', {name: /^Edit routine:/}).first();
            await pencil.click();
            const paper = page.locator('#routine-paper');
            await paper.waitFor({state: 'visible'});
            const bounds = await paper.boundingBox();
            assert.ok(bounds.x >= 0 && bounds.y >= 0);
            assert.ok(bounds.x + bounds.width <= c.width + 0.5 && bounds.y + bounds.height <= c.height + 0.5);
            assert.ok(bounds.width > c.width * 0.8 && bounds.height > c.height * 0.8);
            await paper.locator(':scope > .form-surface > path[d]').waitFor({state: 'attached'});
            const title = paper.getByLabel('Routine name');
            assert.equal(await title.getAttribute('readonly'), null);
            await title.fill('Unsaved changes');
            await paper.getByRole('button', {name: 'Cancel', exact: true}).click();
            await paper.waitFor({state: 'hidden'});
            assert.deepEqual(await page.locator('nav').boundingBox(), nav);
            assert.deepEqual(await readData(page), initial);
            assert.deepEqual(errors, []);
          } finally {
            await page.close();
          }
        });
      }

      await t.test('saves a draft, rejects concurrent edits and retains failed drafts', async () => {
        const page = await browser.newPage({viewport: {width: 382, height: 678}, reducedMotion: 'reduce'});
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        try {
          await openWorkouts(page, server.origin, 0);
          const edit = async () => {
            const opener = page.getByRole('button', {name: /^Open routine/}).first();
            if (await opener.getAttribute('aria-expanded') !== 'true') await opener.click();
            await page.getByRole('button', {name: /^Edit routine:/}).first().click();
          };
          const paper = page.locator('#routine-paper');
          await edit();
          await paper.getByLabel('Routine name').fill('Updated routine');
          await paper.getByLabel('Weight (kg)').first().fill('22.5');
          await paper.getByRole('button', {name: 'Add set', exact: true}).click();
          await paper.getByRole('button', {name: 'Save', exact: true}).click();
          await paper.waitFor({state: 'hidden'});
          const saved = await readData(page);
          assert.deepEqual(saved.workouts, initial.workouts);
          assert.deepEqual(saved.routines[1], initial.routines[1]);
          assert.equal(saved.routines[0].title, 'Updated routine');
          assert.equal(saved.routines[0].exercises[0].sets[0].weight_kg, 22.5);
          assert.equal(saved.routines[0].exercises[0].sets.length, 3);
          assert.equal(await page.evaluate(() => localStorage.getItem('form.demo.import.v1')), 'untouched demo storage');
          assert.equal(await page.evaluate(() => localStorage.getItem('form.preferences.v1')), '{"name":"Existing user"}');

          await page.reload();
          await page.locator('nav').getByRole('button', {name: 'Workouts', exact: true}).click();
          await edit();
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
          await paper.waitFor({state: 'hidden'});
          await page.reload();
          await page.locator('nav').getByRole('button', {name: 'Workouts', exact: true}).click();
          await page.getByRole('heading', {name: 'Concurrent edit'}).waitFor();
          assert.deepEqual(errors, []);
        } finally {
          await page.close();
        }
      });

      await t.test('reorders and replaces exercises in the draft', async () => {
        const page = await browser.newPage({viewport: {width: 382, height: 678}, reducedMotion: 'reduce'});
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        try {
          await openWorkouts(page, server.origin, 0);
          const second = initial.routines[1];
          const card = page.locator('.routine-card').nth(1);
          await card.getByRole('button', {name: /^Open routine/}).click();
          await card.getByRole('button', {name: /^Edit routine:/}).click();
          const paper = page.locator('#routine-paper');
          await paper.waitFor({state: 'visible'});
          await paper.getByRole('button', {name: /^Exercise options:/}).first().click();
          await page.getByRole('button', {name: 'Move down', exact: true}).click();
          await paper.getByRole('button', {name: /^Exercise options:/}).first().click();
          await page.getByRole('button', {name: 'Replace exercise', exact: true}).click();
          const picker = page.locator('#exercise-picker');
          await picker.getByRole('searchbox').fill('Brand new lift');
          await picker.getByRole('button', {name: /custom/i}).click();
          await paper.getByRole('button', {name: 'Save', exact: true}).click();
          await paper.waitFor({state: 'hidden'});
          const saved = (await readData(page)).routines[1];
          assert.equal(saved.exercises[0].title, 'Brand new lift');
          assert.equal(saved.exercises[0].exercise_template_id, undefined);
          assert.deepEqual(saved.exercises[0].sets, second.exercises[1].sets);
          assert.equal(saved.exercises[1].title, second.exercises[0].title);
          assert.deepEqual(saved.exercises.map(e => e.index), saved.exercises.map((_, i) => i));
          assert.deepEqual(errors, []);
        } finally {
          await page.close();
        }
      });

      await t.test('archives and restores a routine without touching history', async () => {
        const page = await browser.newPage({viewport: {width: 382, height: 678}, reducedMotion: 'reduce'});
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        page.on('dialog', d => d.accept());
        try {
          await openWorkouts(page, server.origin, 0);
          const card = page.locator('.routine-card').first();
          await card.getByRole('button', {name: /^Open routine/}).click();
          await card.getByRole('button', {name: /^Edit routine:/}).click();
          const paper = page.locator('#routine-paper');
          await paper.getByText('Routine details').click();
          await paper.getByRole('button', {name: 'Archive routine'}).click();
          await paper.waitFor({state: 'hidden'});
          let data = await readData(page);
          assert.equal(data.routines[0].archived, true);
          assert.deepEqual(data.workouts, initial.workouts);
          assert.equal(await page.locator('.routine-card').count(), initial.routines.length - 1);
          await page.getByRole('button', {name: /Show archived routines \(1\)/}).click();
          const archived = page.locator('.routine-card[data-archived=true]');
          assert.equal(await archived.count(), 1);
          const archivedOpen = archived.getByRole('button', {name: /^Open routine/});
          if (await archivedOpen.getAttribute('aria-expanded') !== 'true') await archivedOpen.click();
          await archived.getByRole('button', {name: /^Edit routine:/}).click();
          await paper.getByText('Routine details').click();
          await paper.getByRole('button', {name: 'Restore from archive'}).click();
          await paper.waitFor({state: 'hidden'});
          data = await readData(page);
          assert.equal('archived' in data.routines[0], false);
          assert.deepEqual(data.routines, initial.routines);
          assert.deepEqual(errors, []);
        } finally {
          await page.close();
        }
      });

      await t.test('creates a routine only on save, using your exercises offline', async () => {
        const page = await browser.newPage({viewport: {width: 382, height: 678}, reducedMotion: 'reduce'});
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        try {
          await openWorkouts(page, server.origin, 0);
          const paper = page.locator('#routine-paper');
          await page.getByRole('button', {name: 'New routine'}).click();
          await paper.waitFor({state: 'visible'});
          assert.equal(await paper.getByLabel('Routine name').evaluate(el => el === document.activeElement), true);
          await page.keyboard.type('Draft only');
          await paper.getByRole('button', {name: 'Cancel', exact: true}).click();
          await paper.waitFor({state: 'hidden'});
          assert.deepEqual(await readData(page), initial);

          await page.getByRole('button', {name: 'New routine'}).click();
          await paper.getByRole('button', {name: 'Save', exact: true}).click();
          assert.equal(await paper.isVisible(), true, 'empty name is rejected');
          await paper.getByLabel('Routine name').fill('Upper A');
          await paper.getByRole('button', {name: 'Add exercise'}).click();
          const picker = page.locator('#exercise-picker');
          await picker.waitFor({state: 'visible'});
          const own = initial.routines[0].exercises[0].title;
          await picker.getByRole('searchbox').fill(own.split(' ')[0]);
          await picker.getByText('Your exercises', {exact: true}).waitFor();
          await picker.locator('.library-row', {hasText: own}).first().click();
          await picker.waitFor({state: 'hidden'});
          await paper.getByLabel('Weight (kg)').first().fill('30');
          await paper.getByRole('button', {name: 'Save', exact: true}).click();
          await paper.waitFor({state: 'hidden'});
          const data = await readData(page);
          assert.equal(data.routines.length, initial.routines.length + 1);
          const created = data.routines.at(-1);
          assert.equal(created.title, 'Upper A');
          assert.equal(created.exercises[0].title, own);
          assert.equal(created.exercises[0].exercise_template_id, initial.routines[0].exercises[0].exercise_template_id);
          assert.equal(created.exercises[0].sets.length, 1);
          assert.equal(created.exercises[0].sets[0].weight_kg, 30);
          assert.deepEqual(data.routines.slice(0, -1), initial.routines);
          await page.getByRole('heading', {name: 'Upper A'}).waitFor();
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
