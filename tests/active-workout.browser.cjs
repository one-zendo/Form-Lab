// Complete workout journey: start, log, rest timer, minimize/resume, reload recovery, finish, summary, history.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {chromium, webkit} = require('playwright');
const {fresh, storageKeys} = require('../src/demo-data.js');
const {startServer, configurations, seed, offline} = require('./helpers.cjs');

const key = storageKeys('personal').data;
const initial = fresh();
initial.routines = initial.routines.slice(0, 2);
const entries = {'form.training.mode.v1': 'personal', [key]: JSON.stringify(initial)};
const readData = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), key);
const inside = (b, c) => b && b.x >= -0.5 && b.y >= -0.5 && b.x + b.width <= c.width + 0.5 && b.y + b.height <= c.height + 0.5;

async function open(page, origin, angle) {
  await offline(page);
  await seed(page, {angle, entries});
  await page.goto(origin);
  await page.locator('nav').getByRole('button', {name: 'Workouts', exact: true}).click();
}

for (const [name, engine] of Object.entries({chromium, webkit})) {
  test(name + ' active workout', async t => {
    const server = await startServer();
    const browser = await engine.launch();
    try {
      for (const c of configurations) {
        await t.test(c.id + ' ' + c.env, async () => {
          const page = await browser.newPage({viewport: {width: c.width, height: c.height}, reducedMotion: 'reduce'});
          const errors = [];
          page.on('pageerror', e => errors.push(e.message));
          page.on('dialog', d => d.accept());
          try {
            await open(page, server.origin, c.angle);
            await page.locator('.routine-start').first().click();
            const paper = page.locator('#active-paper');
            await paper.waitFor({state: 'visible'});
            assert.ok(inside(await paper.boundingBox(), c));
            const finish = paper.getByRole('button', {name: 'Finish'});
            assert.ok(inside(await finish.boundingBox(), c));
            // Tick the first set with an empty reps field: previous performance or planned range start is recorded.
            await paper.locator('.active-check').first().click();
            await paper.locator('.active-check[aria-pressed=true]').first().waitFor();
            const session = (await readData(page)).formSession;
            const set = session.exercises[0].sets[0];
            assert.equal(set.completed, true);
            assert.ok(Number.isSafeInteger(set.reps));
            assert.ok(session.restUntil > Date.now() - 5000);
            assert.match(await paper.locator('.active-timer output').textContent(), /^\d+:\d\d$/);
            assert.equal(await paper.locator('.active-timer').getAttribute('data-state'), 'resting');
            assert.match(await paper.locator('.active-timer-label').textContent(), /^Rest · next: .+ set \d+$/);
            assert.ok(await paper.getByRole('button', {name: 'Skip rest'}).isVisible());
            const fill = await paper.locator('.active-timer-bar>span').evaluate(e => e.getBoundingClientRect().width / e.parentElement.getBoundingClientRect().width);
            assert.ok(fill > 0.5 && fill <= 1, 'rest bar drains from full');
            await paper.getByRole('button', {name: 'Minimize workout'}).click();
            await paper.waitFor({state: 'hidden'});
            assert.match(await page.locator('#workout-empty').textContent(), /Resume workout/);
            assert.match(await page.locator('.routine-start').first().textContent(), /Resume/);
            await page.locator('#workout-empty').click();
            await paper.waitFor({state: 'visible'});
            await finish.click();
            const summary = page.locator('#workout-summary');
            await summary.waitFor({state: 'visible'});
            assert.ok(inside(await summary.boundingBox(), c));
            assert.equal(await summary.locator('h2').textContent(), 'Workout complete');
            const done = summary.getByRole('button', {name: 'Done'});
            assert.ok(inside(await done.boundingBox(), c));
            await done.click();
            await summary.waitFor({state: 'hidden'});
            const data = await readData(page);
            assert.equal(data.formSession, undefined);
            assert.equal(data.workouts.length, initial.workouts.length + 1);
            const saved = data.workouts.at(-1);
            assert.equal(saved.routine_id, initial.routines[0].id);
            assert.equal(saved.exercises.length, 1);
            assert.equal(saved.exercises[0].sets.length, 1);
            assert.deepEqual(data.routines, initial.routines);
            assert.equal(await page.locator('#history-count').textContent(), (initial.workouts.length + 1) + ' workouts');
            assert.deepEqual(errors, []);
          } finally {
            await page.close();
          }
        });
      }

      await t.test('Today card starts, resumes and opens history', async () => {
        const page = await browser.newPage({viewport: {width: 382, height: 678}, reducedMotion: 'reduce'});
        const errors = [];
        page.on('pageerror', e => errors.push(e.message));
        try {
          await offline(page);
          await seed(page, {entries});
          await page.goto(server.origin);
          const card = page.locator('#today-card');
          const start = card.getByRole('button', {name: /^Start /});
          await start.click();
          const paper = page.locator('#active-paper');
          await paper.waitFor({state: 'visible'});
          await paper.getByRole('button', {name: 'Minimize workout'}).click();
          await card.getByRole('button', {name: 'Resume workout'}).click();
          await paper.waitFor({state: 'visible'});
          page.once('dialog', d => d.accept());
          await paper.getByRole('button', {name: 'Discard workout'}).click();
          await paper.waitFor({state: 'hidden'});
          await card.getByRole('button', {name: /^Open workout history/}).click();
          assert.equal(await page.locator('#headline').textContent(), 'History');
          assert.deepEqual(errors, []);
        } finally {
          await page.close();
        }
      });

      await t.test('exercise menus, set types, timed sets and repeat from history', async () => {
        const page = await browser.newPage({viewport: {width: 382, height: 678}, reducedMotion: 'reduce'});
        const errors = [];
        page.on('pageerror', e => errors.push(e.message));
        page.on('dialog', d => d.accept());
        try {
          await offline(page);
          await seed(page, {entries: {...entries, [key]: JSON.stringify(fresh())}});
          await page.goto(server.origin);
          await page.locator('nav').getByRole('button', {name: 'Workouts', exact: true}).click();
          await page.locator('#history-open').click();
          const card = page.locator('.history-card', {hasText: 'Monday Recovery'}).filter({hasText: 'Nov 16'}).first();
          await card.locator('.history-toggle').click();
          await card.getByRole('button', {name: /^Repeat/}).click();
          const paper = page.locator('#active-paper');
          await paper.waitFor({state: 'visible'});
          const hang = paper.locator('article', {hasText: 'Dead Hang'});
          assert.equal(await hang.getByText('Time (s)').count(), 1);
          await hang.locator('.active-check').first().click();
          await hang.locator('.active-check[aria-pressed=true]').first().waitFor();
          let s = (await page.evaluate(k => JSON.parse(localStorage.getItem(k)), key)).formSession;
          const i = s.exercises.findIndex(e => e.title === 'Dead Hang');
          assert.equal(s.exercises[i].sets[0].duration_seconds, 20);
          const first = paper.locator('.active-options').first();
          await first.click();
          await page.getByRole('menuitem', {name: 'Move down'}).click();
          await paper.locator('.active-set').first().click();
          await page.getByRole('menuitem', {name: /^Failure/}).click();
          await paper.locator('.active-set[data-set-type=failure]').first().waitFor();
          await paper.locator('.active-set').first().click();
          await page.keyboard.press('Escape');
          assert.equal(await page.getByRole('menu').count(), 0);
          assert.equal(await paper.isVisible(), true, 'Escape closes the menu, not the workout');
          s = (await page.evaluate(k => JSON.parse(localStorage.getItem(k)), key)).formSession;
          assert.equal(s.exercises[0].sets[0].type, 'failure');
          assert.equal(s.title, 'Monday Recovery 😴');
          assert.deepEqual(errors, []);
        } finally {
          await page.close();
        }
      });

      await t.test('reload recovers the session; edits, removal and discard', async () => {
        const page = await browser.newPage({viewport: {width: 669, height: 869}, reducedMotion: 'reduce'});
        const errors = [];
        page.on('pageerror', e => errors.push(e.message));
        page.on('dialog', d => d.accept());
        try {
          await open(page, server.origin, 0);
          await page.locator('#workout-empty').click();
          const paper = page.locator('#active-paper');
          await paper.waitFor({state: 'visible'});
          await paper.getByText('Add an exercise to begin.').waitFor();
          // Without network the picker offers offline mapped records and a custom exercise fallback.
          await paper.getByRole('button', {name: 'Add exercise'}).click();
          const picker = page.locator('#exercise-picker');
          await picker.waitFor({state: 'visible'});
          await picker.getByRole('searchbox').fill('Zercher test lift');
          await picker.getByRole('button', {name: /custom/i}).first().click();
          await picker.waitFor({state: 'hidden'});
          await paper.getByRole('heading', {name: 'Zercher test lift'}).waitFor();
          await paper.getByLabel('Zercher test lift set 1 Weight').fill('42,5');
          await paper.getByLabel('Zercher test lift set 1 Reps').fill('7');
          await paper.getByLabel('Zercher test lift set 1 Reps').press('Tab');
          await paper.getByRole('button', {name: 'Add set'}).click();
          await paper.getByLabel('Zercher test lift set 2 Weight').waitFor();
          await paper.locator('.active-check').first().click();
          await paper.locator('.active-check[aria-pressed=true]').waitFor();
          await page.reload();
          await paper.waitFor({state: 'visible'});
          assert.equal(await paper.getByLabel('Zercher test lift set 1 Weight').inputValue(), '42.5');
          assert.equal(await paper.locator('.active-check[aria-pressed=true]').count(), 1);
          await paper.getByRole('button', {name: /^Set 2/}).click();
          await page.getByRole('menuitem', {name: 'Remove set'}).click();
          await paper.getByLabel('Zercher test lift set 2 Weight').waitFor({state: 'detached'});
          await paper.getByRole('button', {name: 'Extend rest by 15 seconds'}).click();
          await paper.getByRole('button', {name: 'Pause workout'}).click();
          await paper.getByRole('button', {name: 'Resume workout'}).waitFor();
          assert.equal(await paper.locator('.active-timer').getAttribute('data-state'), 'paused');
          assert.ok(await paper.getByRole('button', {name: 'Skip rest'}).isHidden());
          assert.equal(await paper.getByLabel('Zercher test lift set 1 Weight').isDisabled(), true);
          await paper.getByRole('button', {name: 'Resume workout'}).click();
          await paper.getByRole('button', {name: 'Discard workout'}).click();
          await paper.waitFor({state: 'hidden'});
          const data = await readData(page);
          assert.equal(data.formSession, undefined);
          assert.deepEqual(data.workouts, initial.workouts);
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
