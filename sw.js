/* 離線核心：下載齊全後，所有檔案都從手機裡拿，不碰網路。 */
const FILES = 'factory-files', META = 'factory-meta', ROOT = new URL('./', self.location).pathname;
let act; const abs = p => new URL(p, self.registration.scope).href;
const getM = async n => { const r = await (await caches.open(META)).match(abs('_m/' + n)); return r ? r.json() : null; };
const map = m => m && { v: m.v, f: new Map(m.files.map(f => [f.p, f.h])) };
async function active(nav) {
  if (nav) {
    const n = await getM('next');
    if (n) { const c = await caches.open(META); await c.put(abs('_m/active'), new Response(JSON.stringify(n))); await c.delete(abs('_m/next')); act = map(n); const k = new Set(n.files.map(f => f.h)), F = await caches.open(FILES); for (const r of await F.keys()) if (!k.has(r.url.split('/').pop())) await F.delete(r); }
  }
  if (!act) act = map(await getM('active')); return act;
}
self.addEventListener('install', () => self.skipWaiting()); self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(ROOT) || u.searchParams.has('net')) return;
  e.respondWith((async () => {
    const m = await active(e.request.mode === 'navigate'); let p = decodeURIComponent(u.pathname.slice(ROOT.length)); if (e.request.mode === 'navigate' || !p) p = 'index.html';
    const h = m && m.f.get(p), r = h && await (await caches.open(FILES)).match(abs('_f/' + h)); if (!r) return fetch(e.request);
    const g = /^bytes=(\d*)-(\d*)$/.exec(e.request.headers.get('range') || ''); if (!g || !g[1] && !g[2]) return r;
    const b = await r.arrayBuffer(), n = b.byteLength, a = g[1] ? +g[1] : Math.max(0, n - +g[2]), z = g[1] && g[2] ? Math.min(+g[2], n - 1) : n - 1; if (a > z) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${n}` } });
    return new Response(b.slice(a, z + 1), { status: 206, headers: { 'content-type': r.headers.get('content-type'), 'content-length': String(z - a + 1), 'content-range': `bytes ${a}-${z}/${n}`, 'accept-ranges': 'bytes' } });
  })());
});
