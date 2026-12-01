// Offline launch: after one online visit the app shell, scripts and styles load from the service worker cache.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {chromium, webkit} = require('playwright');
const {fresh, storageKeys} = require('../src/demo-data.js');
const {startServer, seed, offline} = require('./helpers.cjs');

const key = storageKeys('personal').data;
const entries = {'form.training.mode.v1': 'personal', [key]: JSON.stringify(fresh())};

for (const [name, engine] of Object.entries({chromium, webkit})) {
  test(name + ' offline launch', async () => {
    const server = await startServer();
    const browser = await engine.launch();
    const context = await browser.newContext({viewport: {width: 382, height: 678}, reducedMotion: 'reduce'});
    try {
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await offline(page);
      await seed(page, {entries});
      await page.goto(server.origin + '/');
      await page.evaluate(() => navigator.serviceWorker.ready);
      await page.reload();
      await page.waitForFunction(() => !!navigator.serviceWorker.controller);
      // Precache runs at install; wait until every referenced script is cached.
      await page.waitForFunction(async () => {
        const cache = await caches.open('form-offline-v1');
        const urls = [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map(e => e.src || e.href);
        return (await Promise.all(urls.map(u => cache.match(u)))).every(Boolean);
      });
      await server.close();
      await page.reload();
      assert.equal(await page.locator('#headline').textContent(), 'Progress');
      await page.locator('nav').getByRole('button', {name: 'Workouts', exact: true}).click();
      assert.ok(await page.locator('.routine-card').count() > 0);
      await page.locator('.routine-start').first().click();
      await page.locator('#active-paper').waitFor({state: 'visible'});
      assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById('shell')).display !== ''), true);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
      await browser.close();
      await server.close().catch(() => {});
    }
  });
}
