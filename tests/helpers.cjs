// Shared browser-test fixture: static server, Duo configurations and storage seeding.
const {createServer} = require('node:http');
const {readFile} = require('node:fs/promises');
const {resolve, extname, sep} = require('node:path');
const {refs} = require('../src/hardware.js');

const root = resolve(__dirname, '..');
const mime = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json'
};

async function startServer() {
  const server = createServer(async (req, res) => {
    try {
      const path = resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
      const file = path === root ? resolve(root, 'index.html') : path;
      if (!file.startsWith(root + sep)) throw new Error('Outside fixture');
      res.setHeader('Content-Type', mime[extname(file)] || 'application/octet-stream');
      res.end(await readFile(file));
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  return {
    origin: 'http://127.0.0.1:' + server.address().port,
    close: () => new Promise(r => { server.close(r); server.closeAllConnections(); })
  };
}

// All ten calibrated configurations: five hardware profiles × Native/Safari.
const configurations = Object.entries(refs).flatMap(([id, ref]) =>
  [['Native', ref.full], ['Safari', ref.safari]].map(([env, [width, height]]) => ({
    id, env, width, height, angle: id === 'FL1' ? 90 : id === 'FL2' ? 270 : 0
  }))
);

// Seed storage once per page (survives reloads) and emulate reported screen orientation.
async function seed(page, {angle = 0, entries = {}} = {}) {
  await page.addInitScript(({angle, entries}) => {
    Object.defineProperty(screen, 'orientation', {value: Object.assign(new EventTarget(), {angle}), configurable: true});
    if (!sessionStorage.getItem('form.test.seeded')) {
      sessionStorage.setItem('form.test.seeded', '1');
      for (const [k, v] of Object.entries(entries)) localStorage.setItem(k, v);
    }
  }, {angle, entries});
}

// Block third-party network so tests never depend on the exercise provider.
async function offline(page) {
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, route => route.abort());
}

module.exports = {startServer, configurations, seed, offline, root};
