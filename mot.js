'use strict';
/* 機台動作：規格放在模型檔裡（哪些零件、怎麼動），這裡依時間算出每個零件的位置。俯視圖的影格也是用同一份算出來的 */
const Mot = (() => {
  const TAU = Math.PI * 2, ease = q => { q = Math.min(1, Math.max(0, q)); return q * q * (3 - 2 * q); }, fr = v => v - Math.floor(v);
  const prof = (k, t) => { t = fr(t); return k === 0 ? .5 - .5 * Math.cos(t * TAU) : k === 2 ? .5 + .5 * Math.cos(t * TAU) : ease((t - .12) / .13) - ease((t - .5) / .22); };
  const tr = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
  function rot(p, a, w) { const [x, y, z] = a, c = Math.cos(w), s = Math.sin(w), q = 1 - c, m = [q * x * x + c, q * x * y + s * z, q * x * z - s * y, 0, q * x * y - s * z, q * y * y + c, q * y * z + s * x, 0, q * x * z + s * y, q * y * z - s * x, q * z * z + c, 0, 0, 0, 0, 1]; for (let i = 0; i < 3; i++) m[12 + i] = p[i] - (m[i] * p[0] + m[4 + i] * p[1] + m[8 + i] * p[2]); return m; }
  const mul = (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; };
  function local(o, t) {
    const k = o[0], d = [o[1], o[2], o[3]], T = f => tr(d[0] * f, d[1] * f, d[2] * f);
    if (k === 'o') return T(prof(o[4], t * (o[5] ?? 1) + (o[6] || 0)));
    if (k === 's') return T(fr(t + (o[5] || 0)) + o[4] / Math.hypot(...d));
    if (k === 'W') return T((o[4] + .5 + t) % o[5] - .5 - o[4]);
    if (k === 'd') return T(ease((fr(t + (o[4] || 0)) - .72) / .26));
    const a = [o[4], o[5], o[6]];
    if (k === 'r') return rot(d, a, TAU * o[7] * t);
    if (k === 'h') return rot(d, a, o[7] * Math.PI / 180 * prof(1, t + o[8]));
    return rot(d, a, o[7] * Math.PI / 180 * Math.sin(TAU * (o[8] * t + o[9])));
  }
  /* 傳回每一組的矩陣；g[i][0] 是它跟著誰動 */
  function mats(S, sec) { const t = sec / S.T, n = S.g.length, L = S.g.map(g => local(g.slice(1), t)), W = [], at = i => W[i] || (W[i] = S.g[i][0] >= 0 ? mul(at(S.g[i][0]), L[i]) : L[i]), o = S.m || (S.m = new Float32Array(n * 16)); for (let i = 0; i < n; i++) o.set(at(i), i * 16); return o; }
  /* 蒸氣 s、火花 k、閃燈 b：機台座標 x, y, 高, 大小 */
  const FX = {
    form: { s: [[-.1, -2.2, 6.3, 1]] }, sheet: { s: [[.95, -5.54, 3.1, .7], [-.55, -3.34, 3.1, .6]] }, dryer: { s: [[-.6, -.95, 2.4, .5], [-.6, .5, 2.4, .5]] }, inj: { s: [[-.75, .85, 2.85, .4]] }, pell: { s: [[0, .6, 1.2, .7]] },
    brew: { s: [[-.42, 1.1, 2.8, .8], [-.46, -1.35, 2.55, .7]] }, steri: { s: [[-.1, -2.3, 2.65, .5], [-.1, 0, 2.65, .5], [-.1, 2.3, 2.65, .5]] }, reflow: { s: [[-.2, -2.2, 2.75, .45], [-.2, 2.2, 2.75, .45]] },
    boothb: { s: [[-1, 0, 4.7, .6]] }, booths: { s: [[-1, 0, 4.7, .6]] }, boothf: { s: [[-1, 0, 4.7, .6]] }, deliv: { s: [[-.3, -1.9, 1.3, .7]] },
    laser: { k: [[-.1, .4, 1.1, 1]] }, edm: { k: [[0, 0, 1.3, .7]] }, bodyw: { k: [[1, .4, 1.1, 1.2], [-1, -1.2, 1.2, 1.2], [1, -1.6, 1, 1], [-1, 1.5, 1.1, 1]] }, fus: { k: [[.98, .9, 1.9, .8], [.98, -1.6, 1.7, .8]] }, wing: { k: [[.6, -2.2, 1.75, .8], [.1, .2, 1.8, .7], [-.3, 2.6, 1.85, .7]] }, join: { k: [[.9, 1.8, 2.1, 1], [-.9, 3.6, 2.1, 1], [2.5, -1.4, 2, .9]] },
    cyc: { b: [[-.26, -1.3, 1.6], [-.26, -.43, 1], [-.26, .43, 1.9], [-.26, 1.3, 1.3], [-.26, -.43, 1.6], [-.26, 1.3, .7]] }, avio: { b: [[-1, -1.8, 1.6], [-1, .1, 1.2], [-1, 1.3, 1.7], [.25, -.8, 1.25]] }, trim: { b: [[-.2, .75, 1.95]] }, light: { b: [[-.2, -2.3, 3.05], [-.2, 0, 3.05], [-.2, 1.2, 3.05]] }
  };
  const rnd = n => fr(Math.sin(n * 127.1) * 43758.5453);
  /* 這台現在要畫的光點：[x, y, 高, 半徑, 顏色, 濃度, 發光] */
  function fx(n, t, id, put) {
    const F = FX[n]; if (!F) return;
    for (const [i, p] of (F.s || []).entries()) for (let k = 0; k < 6; k++) { const q = fr(t * .32 + k / 6 + i * .37), j = Math.floor(t * .32 + k / 6 + i * .37) + k * 7 + i * 31 + id; put(p[0] + (rnd(j) - .5) * .3 * q + q * q * .5 * p[3], p[1] + (rnd(j + 3) - .5) * .4 * q, p[2] + q * 1.7 * p[3], (.14 + q * .5) * p[3], [.93, .95, .97], .3 * Math.min(1, q * 6) * (1 - q), 0); }
    for (const [i, p] of (F.k || []).entries()) { const c = Math.floor(t * 1.1 + i * .43), a = fr(t * 1.1 + i * .43); if (rnd(c + i * 9 + id) < .3 || a > .62) continue; const f = .6 + .4 * Math.sin(t * 41 + i); put(p[0], p[1], p[2], .34 * p[3] * f, [.70, .86, 1], .8 * f, 1); put(p[0], p[1], p[2], .1 * p[3], [1, 1, 1], 1, 1); for (let k = 0; k < 7; k++) { const u = fr(a * 2.4 + k / 7), w = rnd(c * 13 + k) * TAU, v = .5 + rnd(c * 7 + k); put(p[0] + Math.cos(w) * v * u * .7, p[1] + Math.sin(w) * v * u * .7, Math.max(.03, p[2] + u * v * .5 - u * u * 1.7), .028, [1, .72, .30], 1 - u * .8, 1); } }
    for (const [i, p] of (F.b || []).entries()) if (rnd(Math.floor(t * 2.2) + i * 17 + id) > .45) put(p[0], p[1], p[2], .12, i % 3 === 2 ? [1, .72, .2] : [.3, 1, .5], .75, 1);
  }
  return { mats, fx };
})();
