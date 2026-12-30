'use strict';
/* 戶外廠區：一格 4 公尺，y = 0 是馬路這一側。資料存在 G.yard。 */
const LOT = { s: [14, 18], m: [18, 23], l: [23, 29] }, HALL = { s: [5, 7], m: [7, 10], l: [9, 13] };
const YT = {
  hall: { n: '主廠房', d: '正面的門可以裝卸貨。開工後就不能搬了' },
  gate: { n: '大門', w: 3, h: 1, mv: 18e4, d: '貨車從馬路進來的地方，沿著圍牆左右移動' },
  guard: { n: '警衛室', w: 1, h: 1, price: 12e4, d: '車輛和訪客在這裡登記，廠內車禍比較少' },
  wraw: { n: '原料倉庫', w: 4, h: 4, price: 160e4, d: '材料可以多放。離進貨碼頭和廠房越近，搬運越省' },
  wfg: { n: '成品倉庫', w: 4, h: 4, price: 170e4, d: '成品可以多放，旺季先做好等出貨' },
  din: { n: '進貨碼頭', w: 2, h: 4, price: 48e4, d: '材料車專用。進貨不會再占住出貨的門' },
  dout: { n: '出貨碼頭', w: 2, h: 4, price: 56e4, d: '貨車專用，每天可以多出好幾車' },
  park: { n: '員工停車場', w: 4, h: 3, price: 46e4, d: '停車方便，遲到、請假的人比較少，也比較好招人' },
  off: { n: '辦公大樓', w: 3, h: 4, price: 420e4, d: '客戶來參觀更有信心，詢價變多' },
  dorm: { n: '宿舍', w: 3, h: 4, price: 380e4, d: '外地員工有地方住，離職的人變少' },
  green: { n: '綠化公園', w: 3, h: 3, price: 38e4, d: '午休可以散步，大家心情比較好' },
  waste: { n: '廢水處理', w: 3, h: 2, price: 150e4, d: '自己處理製程廢水，不用每月花錢請人載走' },
  trans: { n: '高壓變電站', w: 3, h: 2, price: 120e4, d: '用電上限多一半，機台多的時候才不會超約罰款' },
  solar: { n: '屋頂太陽能', price: 190e4, d: '裝在主廠房屋頂，每月電費少一成多' }
};
const YWW = { drink: 1, pcb: 1.3, bike: .7, fridge: .7, scooter: .7, car: 1, plane: .6, battery: .4, brake: .3, mold: .2, metal: .2 };
const Yard = {
  F: { raw: 0, fg: 0, dk: 0, m: 0, mood: 0, abs: 1, quit: 1, off: 1, kwf: 1, cap: 1, fee: 0, inj: 1, warn: [], dist: {} },
  size(o, st = Sim.G.site) { const e = YT[o.t], [w, h] = o.t === 'hall' ? HALL[st] : [e.w, e.h]; return o.r % 2 ? [h, w] : [w, h]; },
  rect(o, st) { const [w, h] = this.size(o, st); return [o.x, o.y, o.x + w, o.y + h]; },
  price: t => YT[t].price ? m$(YT[t].price * (t === 'solar' ? { s: 1, m: 1.9, l: 3.4 }[Sim.G.site] : 1)) : 0,
  init(G) {
    if (G.yard) return; const [W, D] = LOT[G.site], [hw, hd] = HALL[G.site], hx = Math.floor((W - hw) / 2) + 1, hy = D - hd - 1, gx = Math.floor(W / 2) - 1; let id = 1; const o = (t, x, y, r = 0, fr = 1) => ({ id: id++, t, x, y, r, fr });
    G.yard = { o: [o('hall', hx, hy), o('gate', gx, 0), o('guard', gx + 3, 0), o('wraw', hx - 4, hy + 2), o('din', hx - 3, hy - 2), o('dout', hx + hw, hy), o('park', 0, 1)], nid: 20, sol: 0 };
  },
  can(G, o, ig) {
    const [W, D] = LOT[G.site], a = this.rect(o, G.site); if (o.t === 'gate') { if (a[0] < 0 || a[2] > W) return '超出圍牆'; } else if (a[0] < 0 || a[1] < (o.t === 'guard' ? 0 : 1) || a[2] > W || a[3] > D) return o.y < 1 ? '大門旁邊要留車道' : '超出圍牆';
    for (const b of G.yard.o) { if (b.id === ig) continue; const q = this.rect(b, G.site); if (a[0] < q[2] && a[2] > q[0] && a[1] < q[3] && a[3] > q[1]) return '跟' + YT[b.t].n + '重疊'; } return '';
  },
  /* 門口方向與門前那一格 */
  out: r => [[0, -1], [1, 0], [0, 1], [-1, 0]][r],
  door(o, st) { const a = this.rect(o, st), d = this.out(o.r), cx = (a[0] + a[2]) / 2, cy = (a[1] + a[3]) / 2; return [Math.floor(d[0] > 0 ? a[2] : d[0] < 0 ? a[0] - 1 : cx), Math.floor(d[1] > 0 ? a[3] : d[1] < 0 ? a[1] - 1 : cy)]; },
  field(G, s) {
    const [W, D] = LOT[G.site], n = W * D, bl = new Uint8Array(n), d = new Float32Array(n).fill(1e9), fr = new Int32Array(n).fill(-1); for (const o of G.yard.o) if (o.t !== 'gate') { const a = this.rect(o, G.site); for (let y = a[1]; y < a[3]; y++) for (let x = a[0]; x < a[2]; x++) if (y >= 0) bl[y * W + x] = 1; }
    if (s[0] < 0 || s[1] < 0 || s[0] >= W || s[1] >= D) return { d, fr, W, D }; const q = [s[1] * W + s[0]]; d[q[0]] = 0; for (let k = 0; k < q.length; k++) { const i = q[k], x = i % W, y = (i / W) | 0; for (const [a, b] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const X = x + a, Y = y + b, j = Y * W + X; if (X < 0 || Y < 0 || X >= W || Y >= D || bl[j] || d[j] < 1e8) continue; d[j] = d[i] + 1; fr[j] = i; q.push(j); } } return { d, fr, W, D };
  },
  at(f, c) { return c[0] < 0 || c[1] < 0 || c[0] >= f.W || c[1] >= f.D ? 1e9 : f.d[c[1] * f.W + c[0]]; },
  path(f, c) { const p = []; let i = c[1] * f.W + c[0], k = 0; if (this.at(f, c) > 1e8) return p; while (i >= 0 && k++ < 400) { p.push([i % f.W, (i / f.W) | 0]); i = f.fr[i]; } return p.reverse(); },
  calc(G) {
    const Y = G.yard.o, st = G.site, F = { raw: 0, fg: 0, dk: 0, m: 0, mood: 0, abs: 1, quit: 1, off: 1, kwf: 1, cap: 1, fee: 0, inj: 1, warn: [], dist: {}, route: [] }, by = t => Y.filter(o => o.t === t), gate = by('gate')[0], hall = by('hall')[0], gc = [gate.x + 1, 0], g = this.field(G, gc), hd = this.door(hall, st), tpd = W.tpd || 3, gap = (a, b) => { const p = this.rect(a, st), q = this.rect(b, st); return Math.hypot(Math.max(0, p[0] - q[2], q[0] - p[2]), Math.max(0, p[1] - q[3], q[1] - p[3])) * 4 + 6; };
    const reach = o => { const d = this.at(g, this.door(o, st)); if (d > 1e8) { F.warn.push([o.id, YT[o.t].n + '的門口被擋住，貨車開不到']); return 0; } F.route.push([o, this.path(g, this.door(o, st))]); return d * 4 + 4; };
    F.hall = reach(hall); const di = by('din').filter(reach), dO = by('dout').filter(reach); F.dk = dO.length * tpd + di.length * Math.max(1, Math.round(tpd / 2)) - (F.hall ? 0 : SITES[st].docks.length * tpd);
    const near = (a, l) => l.length ? Math.min(...l.map(b => gap(a, b))) : gap(a, hall); let m = 0, k = 0; for (const w of by('wraw')) { F.raw += EQ.rack.store * 3; const v = near(w, di) + gap(w, hall); F.dist[w.id] = v; m += v; k++; } for (const w of by('wfg')) { F.fg += EQ.store.fg * 10; const v = near(w, dO) + gap(w, hall); F.dist[w.id] = v; m += v; k++; } for (const o of dO.concat(di)) { const v = Math.min(gap(o, hall), ...by(o.t === 'din' ? 'wraw' : 'wfg').map(w => gap(o, w))); F.dist[o.id] = v; m += v; k++; } F.m = k ? m / k : 0;
    const n = t => by(t).length, half = v => v ? 1 + (v > 1 ? .5 : 0) : 0; F.mood = half(n('green')) * 4 + half(n('park')) * 1.5 + half(n('dorm')) * 2; F.abs = 1 - half(n('park')) * .12; F.quit = 1 - half(n('dorm')) * .3; F.off = 1 + half(n('off')) * .14; F.cap = 1 + n('trans') * .5; F.kwf = G.yard.sol ? .87 : 1; F.inj = n('guard') ? 1 : 1.12;
    const ww = (YWW[W.k] || 0) * { s: 1, m: 1.8, l: 3.4 }[st] * 38000; F.ww = ww; F.fee = Math.round(m$(ww * (G.diff === 'easy' ? 0 : n('waste') ? .25 : 1))); return this.F = F;
  },
  buy(t, x, y, r) { const G = Sim.G, c = this.price(t); if (t === 'solar') G.yard.sol = 1; else G.yard.o.push({ id: G.yard.nid++, t, x, y, r }); G.cash -= c; G.equipV += c; this.calc(G); },
  mvc(o) { return Sim.G.open ? o.t === 'gate' ? m$(18e4) : Math.round(this.price(o.t) * .12) : 0; },
  move(o, x, y, r) { const G = Sim.G, c = this.mvc(o); if (o.x === x && o.y === y && o.r === r) return 0; o.x = x; o.y = y; o.r = r; G.cash -= c; G.m.evt += c; this.calc(G); return c; },
  sell(o) { const G = Sim.G, v = o.fr ? 0 : Math.round(this.price(o.t) * (G.open ? .4 : 1)); G.yard.o = G.yard.o.filter(q => q !== o); G.cash += v; if (!o.fr) G.equipV -= this.price(o.t); this.calc(G); return v; }
};
if (typeof module !== 'undefined') Object.assign(globalThis, { Yard, YT, LOT });
