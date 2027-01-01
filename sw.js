// Keeps a copy of the page in the browser, so that it opens at once next time, also on a weak line or offline.
const C = 'reader-data';
addEventListener('install', e => { skipWaiting(); e.waitUntil(caches.open(C).then(c => c.add('./')).catch(() => {})); });
addEventListener('activate', e => e.waitUntil(clients.claim()));
addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return; const v = u.searchParams.get('v'), key = u.origin + u.pathname + (v ? '?v=' + v : '');
  const net = async () => { const r = await fetch(e.request, { cache: v ? 'force-cache' : 'no-cache' }); if (r.ok) { const c = await caches.open(C), copy = r.clone(); e.waitUntil((async () => { if (v) for (const k of await c.keys()) { const o = new URL(k.url); if (o.pathname === u.pathname && o.search !== '?v=' + v) await c.delete(k); } await c.put(key, copy); })().catch(() => {})); } return r; };
  e.respondWith((async () => { const old = await (await caches.open(C)).match(key); if (v) return old || net(); const n = net(); if (!old) return n; n.catch(() => {}); e.waitUntil(n.catch(() => {})); return Promise.race([n.catch(() => old), new Promise(s => setTimeout(s, 2500, old))]); })()); // the page itself: the new one if it comes within 2.5 seconds
});
