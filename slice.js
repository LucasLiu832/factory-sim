'use strict';
/* 可變大小的建築：從一張小樣本切成 4 公尺一格，再拼成需要的長寬。SLC 由 slpack.py 產生 */
const Slice = (() => {
  const RX = [.8192, .5736], UP = [-.3838, .5481, .7431], C = 4, im = {}, made = new Map();
  const px = (x, y, z, p) => [(x * RX[0] + y * RX[1]) * p, -(x * UP[0] + y * UP[1] + z * UP[2]) * p];
  const load = ks => Promise.all(ks.map(k => im[k] || new Promise((ok, no) => { const i = new Image(); i.onload = () => { im[k] = i; ok(); }; i.onerror = () => no(new Error(k)); i.src = `img/s_${k}.webp`; })));
  /* 第 i 格（共 n 格）要用樣本的第幾格：兩端照原樣，中間重複 */
  const pick = (i, n, N) => { const e = N === 3 ? 1 : 2; if (i < e && i < Math.ceil(n / 2)) return i; if (n - 1 - i < e) return N - n + i; return e + (i - e) % (N - 2 * e); };
  function canvas(k, x0, y0, z0, x1, y1, z1, max = 9e6) {
    const M = SLC[k]; let p = M.p; const P = []; for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) P.push(px(x, y, z, 1)); const X = P.map(a => a[0]), Y = P.map(a => a[1]), w = Math.max(...X) - Math.min(...X), h = Math.max(...Y) - Math.min(...Y); p = Math.min(p, Math.sqrt(max / (w * h)));
    const c = document.createElement('canvas'); c.width = Math.ceil(w * p); c.height = Math.ceil(h * p); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; return { c, g, p, ax: -Math.min(...X) * p, ay: -Math.min(...Y) * p, q: p / M.p };
  }
  function piece(t, k, poly, dx, dy) {
    const { g, p, ax, ay, q } = t, M = SLC[k], I = im[k]; let cx = 0, cy = 0; const P = poly.map(a => { const s = px(a[0], a[1], a[2], p); cx += s[0]; cy += s[1]; return s; }); cx /= P.length; cy /= P.length;
    g.save(); g.beginPath(); P.forEach(([x, y], i) => { const d = Math.hypot(x - cx, y - cy) || 1, X = ax + x + (x - cx) / d * .7, Y = ay + y + (y - cy) / d * .7; i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.closePath(); g.clip(); const o = px(dx, dy, 0, p); g.drawImage(I, ax + o[0] - M.ax * q, ay + o[1] - M.ay * q, I.width * q, I.height * q); g.restore();
  }
  /* 建築外觀：nx × ny 格，原點在左前角 */
  function block(k, nx, ny) {
    const id = k + nx + '_' + ny; if (made.has(id)) return made.get(id); const M = SLC[k], N = M.N, Z = M.z, t = canvas(k, -1.5, -1.5, 0, nx * C + 1.5, ny * C + 1.5, Z + 2.2, 2.6e6);
    for (let j = ny - 1; j >= 0; j--) for (let i = 0; i < nx; i++) { const a = pick(i, nx, N), b = pick(j, ny, N), x0 = i * C - (i ? 0 : 3), x1 = i * C + C, y0 = j * C, y1 = j * C + C + (j === ny - 1 ? 4 : 0); piece(t, k, [[x0, y0, Z], [x1, y0, Z], [x1, y1, Z], [x0, y1, Z]], (i - a) * C, (j - b) * C); }
    for (let j = ny - 1; j >= 0; j--) { const b = pick(j, ny, N), y1 = j * C + C + (j === ny - 1 ? 2 : 0), X = nx * C; piece(t, k, [[X, j * C, -1.2], [X, y1, -1.2], [X, y1, Z], [X, j * C, Z]], (nx - N) * C, (j - b) * C); }
    for (let i = 0; i < nx; i++) { const a = pick(i, nx, N), x0 = i * C - (i ? 0 : 2); piece(t, k, [[x0, 0, -1.2], [i * C + C, 0, -1.2], [i * C + C, 0, Z], [x0, 0, Z]], (i - a) * C, 0); }
    if (made.size > 26) made.delete(made.keys().next().value); made.set(id, t); return t;
  }
  /* 廠房內部底圖：地板、後牆、左牆、前後場地，再放上出貨口和樹 */
  let pc = null;
  function plate(w, h, docks) {
    const id = [w, h, docks].join(); if (pc && pc.id === id) return pc; const k = 'plate_0', N = SLC[k].N, W = w * 2, D = h * 2, nx = Math.ceil(W / C), ny = Math.ceil(D / C), t = canvas(k, -.6, -16, -.7, W + 7.6, D + .5, 5.2); if (pc) pc.c.width = 0;
    const cell = (i, n) => [pick(i, n, N)];
    for (let j = ny - 1; j >= 0; j--) for (let i = 0; i < nx; i++) { const [a] = cell(i, nx), [b] = cell(j, ny); piece(t, k, [[i * C, j * C, 0], [i * C + C, j * C, 0], [i * C + C, j * C + C, 0], [i * C, j * C + C, 0]], (i - a) * C, (j - b) * C); }
    for (let j = 0; j < ny; j++) { const [b] = cell(j, ny); piece(t, k, [[0, j * C, -.1], [0, j * C + C, 0], [-.35, j * C + C + (j === ny - 1 ? .5 : 0), 5.2], [-.35, j * C - (j ? 0 : .4), 5.2]], 0, (j - b) * C); piece(t, k, [[W, j * C, 0], [W, j * C + C, 0], [W + 7.3, j * C + C, -.65], [W + 7.3, j * C, -.65]], (nx - N) * C, (j - b) * C); }
    for (let i = 0; i < nx; i++) { const [a] = cell(i, nx); piece(t, k, [[i * C, D, 0], [i * C + C, D, -.1], [i * C + C + (i === nx - 1 ? .4 : 0), D + .35, 5.2], [i * C - (i ? 0 : .4), D + .35, 5.2]], (i - a) * C, (ny - N) * C); piece(t, k, [[i * C - (i ? 0 : .5), 0, 0], [i * C + C, 0, 0], [i * C + C, -15.8, -.65], [i * C - (i ? 0 : .5), -15.8, -.65]], (i - a) * C, 0); }
    piece(t, k, [[W, 0, 0], [W + 7.3, 0, -.65], [W + 7.3, -15.8, -.65], [W, -15.8, -.65]], (nx - N) * C, 0);
    const put = (n, x, y, s = 1) => { const M = SLC[n], q = t.p / M.p * s, o = px(x, y, 0, t.p); t.g.drawImage(im[n], t.ax + o[0] - M.ax * q, t.ay + o[1] - M.ay * q, im[n].width * q, im[n].height * q); };
    for (let y = D - 3; y > -14; y -= 5) { const o = px(W + 5.8, y, -.6, t.p); t.g.fillStyle = 'rgba(0,0,0,.3)'; t.g.beginPath(); t.g.ellipse(t.ax + o[0] + .8 * t.p, t.ay + o[1] - .3 * t.p, 1.5 * t.p, .7 * t.p, 0, 0, 7); t.g.fill(); put('tree_0', W + 5.8, y - .5, .62); }
    for (const d of docks) put('dockin_0', d * 2 + 1, 0); t.id = id; return pc = t;
  }
  function spr(g, k, p, z, al = 1) { const M = SLC[k], I = im[k]; if (!I) return; const q = z / M.p; if (al !== 1) g.globalAlpha = al; g.drawImage(I, p[0] - M.ax * q, p[1] - M.ay * q, I.width * q, I.height * q); if (al !== 1) g.globalAlpha = 1; }
  function blit(g, t, p, z, al = 1) { const q = z / t.p; if (al !== 1) g.globalAlpha = al; g.drawImage(t.c, p[0] - t.ax * q, p[1] - t.ay * q, t.c.width * q, t.c.height * q); if (al !== 1) g.globalAlpha = 1; }
  return { load, block, plate, spr, blit, im };
})();
