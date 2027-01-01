'use strict';
/* 每個人自己的長相：160 張臉（0–79 男、80–159 女），同一張臉有照片（img/faces.webp）和立體頭（m3/heads.bin、img/heads.webp）。
   p.fc 存在人身上；同一間廠先用沒人用過的臉，全部用完才重複。 */
const Face = (() => {
  const N = 160, COLS = 16, ROWS = 10, fem = p => p.v % 3 === 2;
  const pool = () => { const G = typeof Sim !== 'undefined' && Sim.G; return G ? [...(G.staff || []), ...(G.cands || [])] : []; };
  let D = null; const X = new Map(), hs = v => { let h = 7; for (const c of String(v)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  const f = p => {
    if (!p) return 0; if (p.fc >= 0) return p.fc; const P = pool(), own = P.includes(p), key = p.id + '_' + (fem(p) ? 1 : 0); if (!own && X.has(key)) return p.fc = X.get(key); const a = fem(p) ? 80 : 0, n = new Int16Array(80); for (const q of P) if (q !== p && q.fc >= a && q.fc < a + 80) n[q.fc - a]++;
    const lo = Math.min(...n), s = hs(p.id) % 80; for (let i = 0; i < 80; i++) { const k = (s + i * 7) % 80; if (n[k] === lo) { if (!own) X.set(key, a + k); return p.fc = a + k; } } return p.fc = a + s;
  };
  const pos = k => `background-image:url(img/faces.webp);background-size:${COLS * 100}% ${ROWS * 100}%;background-position:${k % COLS / (COLS - 1) * 100}% ${Math.floor(k / COLS) / (ROWS - 1) * 100}%`;
  /* 身高、胖瘦：固定跟著臉 */
  const bd = p => { const k = f(p), r = (k * .618034) % 1, q = (k * .754877) % 1; return [.95 + q * .12, .955 + r * .09]; };
  const img = (p, c = 'av', s = 0) => `<i class="${c} fcx" role="img" aria-label="照片" style="${s ? `width:${s}px;height:${s}px;` : ''}${pos(f(p))}"></i>`;
  const load = () => D || (D = fetch('m3/heads.bin').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => { const n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); return { b, o: 4 + n, ...h }; }).catch(() => { D = null; return null; }));
  return { f, pos, img, bd, load, N };
})();
