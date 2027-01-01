/* 存檔放在這台裝置：localStorage 讀寫快，IndexedDB 和手機 App 的檔案是備份，避免系統清空間時整個不見。
   另外負責「存檔碼」：把整份存檔壓縮成一段文字，用來搬到別台裝置。 */
const Store = (() => {
  const KEY = 'factory-v1', TAG = 'FACTORY1:'; let pend = null, busy = false, idb = null;
  const nat = () => { const c = window.Capacitor; return c && c.isNativePlatform && c.isNativePlatform() && c.Plugins && c.Plugins.Filesystem || null; };
  const open = () => idb || (idb = new Promise(r => { try { const q = indexedDB.open('factory', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onsuccess = () => r(q.result); q.onerror = q.onblocked = () => r(null); } catch { r(null); } }));
  const tx = async (m, f) => { const d = await open(); if (!d) return null; return new Promise(r => { try { const t = d.transaction('kv', m), q = f(t.objectStore('kv')); t.oncomplete = () => r(q.result); t.onerror = t.onabort = () => r(null); } catch { r(null); } }); };
  const FILE = { path: 'factory-save.json', directory: 'DATA' };
  async function flush() {
    if (busy) return; busy = true;
    while (pend !== null) { const s = pend; pend = null; if (s) await tx('readwrite', o => o.put(s, KEY)); else await tx('readwrite', o => o.delete(KEY)); const n = nat(); if (n) try { s ? await n.writeFile({ ...FILE, data: s, encoding: 'utf8' }) : await n.deleteFile(FILE); } catch { } }
    busy = false;
  }
  function put(s) { try { localStorage.setItem(KEY, s); } catch { } pend = s; flush(); }
  function clear() { try { localStorage.removeItem(KEY); } catch { } pend = ''; flush(); }
  /* 三個地方都讀，用時間最新的那一份 */
  async function read() {
    const l = []; try { l.push(localStorage.getItem(KEY)); } catch { }
    l.push(await Promise.race([tx('readonly', o => o.get(KEY)), new Promise(r => setTimeout(r, 1500))]));
    const n = nat(); if (n) try { l.push((await n.readFile({ ...FILE, encoding: 'utf8' })).data); } catch { }
    let best = null; for (const s of l) if (s) try { const o = JSON.parse(s); if (o && (!best || (o.t || 0) > (best.t || 0))) best = o; } catch { } return best;
  }
  const pipe = async (b, S) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(S)).arrayBuffer());
  async function code(s) { const u = await pipe(new TextEncoder().encode(s), new CompressionStream('gzip')); let t = ''; for (let i = 0; i < u.length; i += 8192) t += String.fromCharCode(...u.subarray(i, i + 8192)); return TAG + btoa(t); }
  async function decode(c) {
    const t = c.replace(/\s+/g, ''), i = t.indexOf(TAG); if (i < 0) throw Error('tag'); const b = atob(t.slice(i + TAG.length)), u = Uint8Array.from(b, x => x.charCodeAt(0));
    const o = JSON.parse(new TextDecoder().decode(await pipe(u, new DecompressionStream('gzip')))); if (!o || !(o.P && Array.isArray(o.P.fac) && o.P.fac.length || o.g || o.tr)) throw Error('save'); return o;
  }
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { });
  /* 另外存的小東西（老闆照片）：給值是寫入，空字串是刪除，不給值是讀取 */
  async function side(k, v) { if (v === undefined) { let s = null; try { s = localStorage.getItem(k); } catch { } return s || await Promise.race([tx('readonly', o => o.get(k)), new Promise(r => setTimeout(r, 1500))]); } try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch { } await tx('readwrite', o => v ? o.put(v, k) : o.delete(k)); }
  return { side, put, clear, read, code, decode };
})();
