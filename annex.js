'use strict';
/* 門後面的真實空間：倉庫、行政樓大廳、戶外。都照廠區圖上的位置和大小蓋，走得進去。
   房間的座標和廠房相同（公尺）。u 是沿著牆的方向，v 是離開廠房的方向 */
const Annex = {
  DW: k => k === 'a' ? .69 : 1.6, DH: k => k === 'a' ? 2.2 : 3.4, TH: .16,
  /* 廠區圖上的建築換成廠房座標 */
  rect(G, o) { const a = Yard.rect(o, G.site), p = Yard.inHall(G, a[0], a[1]), q = Yard.inHall(G, a[2], a[3]); return [Math.min(p[0], q[0]) * 2, Math.min(p[1], q[1]) * 2, Math.max(p[0], q[0]) * 2, Math.max(p[1], q[1]) * 2]; },
  list(G, S, gates) {
    const l = [], w = S.w * 2, h = S.h * 2; for (const g of gates) {
      const e = g.e, x = g.x * 2 + 1, y = g.y * 2 + 1, V = [[-1, 0], [1, 0], [0, 1], [0, -1]][e], at = [0, w, h, 0][e], u0 = e < 2 ? y : x, P = (u, v) => e < 2 ? [at + V[0] * v, u] : [u, at + V[1] * v], N = { g, k: g.k, e, u0, V, P, at, gx: P(u0, 0)[0], gy: P(u0, 0)[1], dw: this.DW(g.k), dh: this.DH(g.k), B: [], o: [] };
      N.uv = (px, py) => e < 2 ? [py, (px - at) * V[0]] : [px, (py - at) * V[1]];
      if (g.k === 'w' || g.k === 'f') { const t = g.k === 'w' ? 'wraw' : 'wfg', c = G.yard.o.filter(o => o.t === t).map(o => ({ o, r: this.rect(G, o) })).filter(({ r }) => { const s = e < 2 ? [r[1], r[3]] : [r[0], r[2]]; const d = e < 2 ? Math.min(Math.abs(r[0] - at), Math.abs(r[2] - at)) : Math.min(Math.abs(r[1] - at), Math.abs(r[3] - at)); return d < .6 && s[0] < u0 + .1 && s[1] > u0 - .1; })[0]; if (!c) { N.k = 'o'; } else { N.y = c.o; const r = c.r; N.lo = e < 2 ? r[1] : r[0]; N.hi = e < 2 ? r[3] : r[2]; N.D = e < 2 ? r[2] - r[0] : r[3] - r[1]; N.lo += .12; N.hi -= .12; N.D -= .12; this.store(G, N, t); } }
      if (N.k === 'o' || N.k === 'd') { N.lo = u0 - 11; N.hi = u0 + 11; N.D = 16; N.out = 1; this.yard(G, N); }
      l.push(N);
    } return l;
  },
  /* 倉庫的貨架：照真的庫存擺滿幾成 */
  store(G, N, t) {
    const raw = t === 'wraw', L = N.hi - N.lo, cap = raw ? Yard.F.raw : Yard.F.fg, inn = raw ? G.objs.filter(o => o.t === 'rack').length * EQ.rack.store : G.objs.filter(o => o.t === 'store').length * EQ.store.fg, fill = Math.max(0, Math.min(1, (raw ? G.raw : G.fg) / Math.max(1, cap + inn))), rows = [], w = raw ? 1.25 : 1.93, p = raw ? 4.06 : 2.06, v1 = N.D - 1.1;
    rows.push([N.lo + w / 2 + .12, 1]); let u = N.lo + w + 3.4; while (u + 2 * w + .1 + 3.2 + w < N.hi) { rows.push([u + w / 2, -1], [u + w * 1.5 + .1, 1]); u += 2 * w + .1 + 3.4; } if (L > w * 2 + 2.8) rows.push([N.hi - w / 2 - .12, -1]);
    /* 碼頭的鐵捲門：貨車從這裡裝卸 */
    N.sh = []; for (const o of G.yard.o.filter(o => o.t === (raw ? 'din' : 'dout'))) { const ed = Yard.edge(Yard.rect(N.y, G.site), Yard.rect(o, G.site)); if (!ed) continue; const m = (ed.lo + ed.hi) / 2, h = Yard.rect(N.y, G.site), at = [h[1], h[2], h[3], h[0]][ed.dir], c = ed.dir % 2 ? [at, m] : [m, at], q = Yard.inHall(G, c[0], c[1]), uv = N.uv(q[0] * 2, q[1] * 2); N.sh.push(uv); }
    const slots = []; for (const [c, s] of rows) for (let v = Math.abs(c - N.u0) < 3.3 ? 6.4 : .75; v + p < v1 + .5; v += p) { if (N.sh.some(q => Math.hypot(q[0] - c, q[1] - v - p / 2) < 3.4)) continue; slots.push([c, v + p / 2, s]); }
    slots.sort((a, b) => a[1] - b[1]); const n = slots.length, lv = fill * n; slots.forEach(([c, v, s], i) => { const f = Math.max(0, Math.min(1, lv * 1.25 - i * 1.0)), k = fill > .02 ? Math.max(i % 4 === 1 ? 1 : 0, Math.ceil(f * 3)) : 0, a = N.e < 2 ? Math.PI / 2 : 0, q = N.P(c, v); if (raw) N.o.push([k ? (EQ.rack.sp || 'rack') + k : 'rack0', q[0], q[1], a + (s < 0 ? Math.PI : 0), 0]); else if (k) { N.o.push(['store3', q[0], q[1], a, 0]); if (k > 1) N.o.push([k > 2 ? 'store3' : 'store2', q[0], q[1], a, 1.40]); } if (raw || k) { const A = N.P(c - w / 2, v - p / 2), B = N.P(c + w / 2, v + p / 2); N.B.push([Math.min(A[0], B[0]), Math.min(A[1], B[1]), Math.max(A[0], B[0]), Math.max(A[1], B[1])]); } });
    N.rows = rows; N.fill = fill; if (L > 9 && N.D > 8) { const c = N.u0 + (N.hi - N.u0 > N.u0 - N.lo ? 2.9 : -2.9), q = N.P(c, 2.2); if (!N.B.some(b => q[0] > b[0] - 1 && q[0] < b[2] + 1 && q[1] > b[1] - 1 && q[1] < b[3] + 1)) { N.o.push(['cart', q[0], q[1], N.e * 1.57, 0]); N.B.push([q[0] - .6, q[1] - .6, q[0] + .6, q[1] + .6]); } }
  },
  /* 戶外：其他建築照位置蓋出來，晾片區放片材捲 */
  yard(G, N) {
    N.bld = []; for (const o of G.yard.o) { if (['hall', 'gate', 'green', 'park', 'solar'].includes(o.t)) continue; const r = this.rect(G, o); N.bld.push([o.t, r]); if (o.t === 'dry' && N.k === 'd') { for (let x = r[0] + 2.6; x < r[2] - 2; x += 5) for (let y = r[1] + 3.4; y < r[3] - 2.6; y += 7) N.o.push(['dry1', x, y, 0, 0]); } else if (o.t !== 'dry') N.B.push(r); } for (const o of N.o) N.B.push([o[1] - 2.1, o[2] - 3, o[1] + 2.1, o[2] + 3]);
  },
  /* 行政樓大廳：樓層圖的座標（0 到 12）和廠房座標互換 */
  lobby(N) { const [LW, LD] = Ofc.sz(1); N.LW = LW; N.LD = LD; const a = Math.atan2(N.V[1], N.V[0]) - Math.PI, c = Math.cos(a), s = Math.sin(a), T = this.TH, bx = N.gx + N.V[0] * T, by = N.gy + N.V[1] * T; N.ang = a; N.to = (x, y) => [bx + (x - LW) * c - (y - 1.11) * s, by + (x - LW) * s + (y - 1.11) * c]; N.fr = (x, y) => { const p = x - bx, q = y - by; return [LW + p * c + q * s, 1.11 - p * s + q * c]; }; N.M = (() => { const o = N.to(0, 0); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, o[0], o[1], 0, 1]); })(); },
  /* 在這個房間裡面嗎；能不能站 */
  inside(N, x, y) { const [u, v] = N.uv(x, y); if (N.F) { const q = N.fr(x, y); return q[0] > 0 && q[0] < N.LW + .05 && q[1] > 0 && q[1] < N.LD; } return v > .02 && v < N.D + .2 && u > N.lo - .2 && u < N.hi + .2; },
  /* 門洞 */
  gap(N, x, y, R) { const [u, v] = N.uv(x, y); return v > -.6 && v < .75 && Math.abs(u - N.u0) < N.dw - Math.min(R, N.dw * .55); }
};
