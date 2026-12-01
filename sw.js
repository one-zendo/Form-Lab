// FORM offline support. Same-origin GET requests only; provider media and APIs are never intercepted.
// - Page (navigation): network first with a short timeout, cached copy when offline.
// - Build-versioned assets (?v=N): cache first; a new build uses new URLs, so stale code is never served.
// - version.json: always network (the in-app update check must see the deployed build).
// - Other same-origin files (icons, manifest): network first, cache fallback.
'use strict';
const CACHE = 'form-offline-v1';
const PAGE = new URL('./', self.registration.scope).href;

function referenced(html) {
  return [...html.matchAll(/(?:src|href)="([^"#]+)"/g)]
    .map(m => new URL(m[1], PAGE))
    .filter(u => u.origin === self.location.origin)
    .map(u => u.href);
}

async function precache() {
  const cache = await caches.open(CACHE);
  const response = await fetch(PAGE, {cache: 'no-store'});
  if (!response.ok) return;
  const html = await response.clone().text();
  await cache.put(PAGE, response);
  await Promise.allSettled(referenced(html).map(url => cache.add(new Request(url, {cache: 'no-store'}))));
}

// Keep only the page and what the cached page references (plus unversioned files), dropping old builds.
async function prune() {
  const cache = await caches.open(CACHE);
  const page = await cache.match(PAGE);
  if (!page) return;
  const keep = new Set([PAGE, ...referenced(await page.text())]);
  for (const request of await cache.keys()) {
    const url = new URL(request.url);
    if (!keep.has(url.href) && url.searchParams.has('v')) await cache.delete(request);
  }
  for (const name of await caches.keys()) if (name !== CACHE && name.startsWith('form-offline-')) await caches.delete(name);
}

self.addEventListener('install', event => {
  event.waitUntil(precache().catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(prune().catch(() => {}).then(() => self.clients.claim()));
});

function timeout(ms) {
  return new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms));
}

async function page(request) {
  const cache = await caches.open(CACHE);
  try {
    const response = await Promise.race([fetch(request, {cache: 'no-store'}), timeout(5000)]);
    if (response.ok) {
      await cache.put(PAGE, response.clone());
      prune().catch(() => {});
    }
    return response;
  } catch {
    return (await cache.match(PAGE)) || Response.error();
  }
}

async function versioned(request) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(request);
  if (hit) return hit;
  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone()).catch(() => {});
  return response;
}

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone()).catch(() => {});
    return response;
  } catch {
    return (await cache.match(request, {ignoreSearch: true})) || Response.error();
  }
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('/version.json') || url.pathname.endsWith('/sw.js')) return;
  if (request.mode === 'navigate') event.respondWith(page(request));
  else if (url.searchParams.has('v')) event.respondWith(versioned(request));
  else event.respondWith(networkFirst(request));
});
