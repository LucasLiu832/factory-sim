'use strict';
/* 戶外廠區：一格 4 公尺，y = 0 是馬路這一側。資料存在 G.yard。 */
const LOT = { s: [14, 18], m: [18, 23], l: [23, 29] }, HALL = { s: [6, 8], m: [9, 12], l: [13, 19] };
/* 每平方公尺每天能晾出的份數（晾 2 天） */
const DRYM = 4.4, CURE = [0, 1.7, 1, .72], LAWCOV = .7;
const YT = {
  hall: { n: '廠房', lim: [5, 6], d: '放機台的地方。越大，能放的機台和人越多，租金也越高。開工後不能改' },
  gate: { n: '大門', w: 3, h: 1, mv: 18e4, d: '貨車從馬路進來的地方，沿著圍牆左右移動' },
  guard: { n: '警衛室', w: 1, h: 1, price: 12e4, d: '車輛和訪客在這裡登記，廠內車禍比較少' },
  wraw: { n: '原料倉庫', w: 4, h: 4, lim: [2, 2], price: 160e4, d: '材料可以多放。離進貨碼頭和廠房越近，搬運越省' },
  wfg: { n: '成品倉庫', w: 4, h: 4, lim: [2, 2], price: 170e4, d: '成品可以多放，旺季先做好等出貨' },
  din: { n: '進貨碼頭', w: 2, h: 4, price: 48e4, d: '材料車專用。進貨不會再占住出貨的門' },
  dout: { n: '出貨碼頭', w: 2, h: 4, price: 56e4, d: '貨車專用，每天可以多出好幾車' },
  park: { n: '員工停車場', w: 4, h: 3, price: 46e4, d: '停車方便，遲到、請假的人比較少，也比較好招人' },
  off: { n: '行政樓', w: 3, h: 4, lim: [2, 2], price: 420e4, d: '業務、會計、會議室都在這裡，三層樓。大一點，客戶來參觀更有信心，詢價變多' },
  dry: { n: '晾片區', w: 3, h: 4, lim: [2, 2], price: 35e4, foam: 1, d: '戶外遮雨棚，四面通風。剛做好的泡沫片材放在這裡，讓丁烷散掉、厚度穩定' },
  gas: { n: '丁烷區', w: 2, h: 2, price: 38e4, foam: 1, d: '存放發泡用的丁烷鋼瓶，用管線送到片材機。易燃，要離廠房和晾片區遠一點' },
  dorm: { n: '宿舍', w: 3, h: 4, price: 380e4, d: '外地員工有地方住，離職的人變少' },
  green: { n: '綠化公園', w: 3, h: 3, price: 38e4, d: '午休可以散步，大家心情比較好' },
  waste: { n: '廢水處理', w: 3, h: 2, price: 150e4, d: '自己處理製程廢水，不用每月花錢請人載走' },
  trans: { n: '高壓變電站', w: 3, h: 2, price: 120e4, d: '用電上限多一半，機台多的時候才不會超約罰款' },
  solar: { n: '屋頂太陽能', price: 190e4, d: '裝在主廠房屋頂，每月電費少一成多' }
};
const YWW = { drink: 1, pcb: 1.3, bike: .7, fridge: .7, scooter: .7, car: 1, plane: .6, battery: .4, brake: .3, mold: .2, metal: .2 };
const Yard = {
  F: { raw: 0, fg: 0, dk: 0, m: 0, mood: 0, abs: 1, quit: 1, off: 1, kwf: 1, cap: 1, fee: 0, inj: 1, warn: [], dist: {} },
  base: (t, st) => t === 'hall' ? HALL[st] : [YT[t].w, YT[t].h],
  size(o, st = Sim.G.site) { const b = this.base(o.t, st), w = o.w || b[0], h = o.h || b[1]; return o.r % 2 ? [h, w] : [w, h]; },
  area(o, st) { const [w, h] = this.size(o, st); return w * h * 16; },
  hall: G => G.yard.o.find(o => o.t === 'hall'),
  rect(o, st) { const [w, h] = this.size(o, st); return [o.x, o.y, o.x + w, o.y + h]; },
  /* 造價照面積算；開局送的部分不用錢，只付加大的 */
  price(t, o, G = Sim.G) { const e = YT[t]; if (!e.price) return 0; if (t === 'solar') { const h = this.hall(G); return m$(e.price * this.area(h, G.site) / 768); } const b = e.w * e.h, n = o ? (o.w || e.w) * (o.h || e.h) : b, f = o && o.fr ? (o.fr > 1 ? o.fr : b) : 0; return Math.round(m$(e.price * Math.max(0, n - f) / b)); },
  full(o) { return this.price(o.t, { ...o, fr: 0 }); },
  /* 建議配置：左邊倉庫，中間廠房，右邊行政樓；免洗餐具再加戶外的晾片區和丁烷區 */
  plan(k, st) {
    let id = 1; const foam = k === 'foam', o = (t, x, y, r = 0, w, h) => { const q = { id: id++, t, x, y, r }; if (w) { q.w = w; q.h = h; } if (t !== 'hall' && t !== 'gate' && t !== 'dry' && t !== 'gas') q.fr = w ? w * h : YT[t].w * YT[t].h; return q; };
    const P = { s: [o('hall', 3, 9, 0, 6, 8), o('gate', 5, 0), o('guard', 8, 0), o('wraw', 0, 4, 1, 4, 4), o('din', 0, 9), o('dout', 9, 9), o('off', 10, 5, 0, 3, 3), o('park', 9, 1)], m: [o('hall', 3, 10, 0, 9, 12), o('gate', 7, 0), o('guard', 10, 0), o('wraw', 0, 5, 1, 4, 4), o('din', 0, 10), o('dout', 12, 10), o('off', 13, 5, 0, 3, 3), o('park', 13, 1)], l: [o('hall', 3, 9, 0, 13, 19), o('gate', 9, 0), o('guard', 12, 0), o('wraw', 0, 4, 1, 4, 4), o('din', 0, 9), o('dout', 16, 9), o('off', 17, 5, 0, 3, 3), o('park', 17, 1)] }[st];
    if (foam) P.push(...{ s: [o('gas', 12, 9), o('dry', 11, 14, 0, 3, 4)], m: [o('gas', 15, 11), o('dry', 14, 17, 0, 4, 5)], l: [o('gas', 20, 13), o('dry', 18, 19, 0, 5, 8)] }[st]);
    return { v: 2, o: P, nid: 30, sol: 0 };
  },
  init(G) {
    if (!G.yard) G.yard = this.plan(G.ind, G.site); if (G.yard.v !== 2) this.old(G); if (!G.sec) G.sec = G.site === 's' ? [1, 0] : [1, 1]; this.apply(G); this.sync(G);
  },
  /* 舊存檔：廠房照新的格子放大一點，把擋到的建築移開；晾片區和丁烷從廠內搬到戶外 */
  old(G) {
    const OW = { s: 11, m: 17, l: 26 }[G.site], NW = HALL[G.site][0] * 2; if (G.u && OW !== NW) for (const k of ['e', 'a', 'w', 'l']) if (G.u[k]) G.u[k] = G.u[k].map(i => Math.floor(i / OW) * NW + i % OW);
    const Y = G.yard, [LW, LD] = LOT[G.site], hall = Y.o.find(o => o.t === 'hall'); hall.w = HALL[G.site][0]; hall.h = HALL[G.site][1]; for (const o of Y.o) if (o.fr === 1) o.fr = YT[o.t].w * YT[o.t].h || 0;
    const [hw, hh] = this.size(hall, G.site); hall.x = Math.max(0, Math.min(LW - hw, hall.x)); hall.y = Math.max(1, Math.min(LD - hh, hall.y)); Y.v = 2;
    if (G.ind === 'foam') { const old = G.objs.filter(o => o.t === 'cnc' && !o.f), n = Math.max(old.length * 480 * 1.05 / DRYM / 16, 6), w = Math.max(2, Math.round(Math.sqrt(n * .75))); if (!G.objs.length || old.length) Y.o.push({ id: Y.nid++, t: 'dry', x: 0, y: 1, r: 0, w, h: Math.max(2, Math.ceil(n / w)) }); if (!G.objs.length || G.objs.some(o => o.t === 'gas' && !o.f)) Y.o.push({ id: Y.nid++, t: 'gas', x: 0, y: 1, r: 0 }); G.objs = G.objs.filter(o => o.f || o.t !== 'cnc' && o.t !== 'gas'); }
    const all = Y.o, keep = [hall, all.find(o => o.t === 'gate'), all.find(o => o.t === 'guard')].filter(Boolean); Y.o = keep; for (const o of all.filter(o => !keep.includes(o)).sort((a, b) => this.area(b, G.site) - this.area(a, G.site))) { if (!this.can(G, o)) { Y.o.push(o); continue; } const s = this.spot(G, o, [o.x, o.y]); if (s) { Object.assign(o, s); Y.o.push(o); } else if (o.t === 'dry' || o.t === 'gas') { const v = Y.o.findIndex(q => ['park', 'green', 'dorm', 'off'].includes(q.t)); if (v >= 0) { G.cash += this.full(Y.o[v]); Y.o.splice(v, 1); } o.w = o.t === 'dry' ? 3 : 2; o.h = o.t === 'dry' ? 3 : 2; const p = this.spot(G, o, [o.x, o.y]); if (p) Object.assign(o, p); Y.o.push(o); } else G.cash += this.full(o); }
    /* 原本的擺法現在擋到貨車，就改用建議配置，多買的建築再找空地放，放不下全額退錢 */
    this.apply(G); if (this.calc(G).warn.length) { const had = Y.o, P = this.plan(G.ind, G.site), rest = had.slice(); for (const o of P.o) { const i = rest.findIndex(q => q.t === o.t); if (i >= 0) rest.splice(i, 1); } P.o = P.o.filter(o => had.some(q => q.t === o.t)); Y.o = P.o; const d0 = had.find(o => o.t === 'dry'), d1 = P.o.find(o => o.t === 'dry'); if (d0 && this.area(d0, G.site) > this.area(d1, G.site)) for (const [w, h] of [[6, 5], [5, 5], [5, 4], [4, 5]]) { Y.o = P.o.filter(o => o !== d1); const s = this.spot(G, { ...d1, w, h }, [d1.x, d1.y], [0]); Y.o = P.o; if (s && w * h * 16 <= this.area(d0, G.site) * 1.3) { Object.assign(d1, s, { w, h }); break; } } Y.nid = Math.max(Y.nid, P.nid); for (const o of rest) { o.id = Y.nid++; const s = this.spot(G, o, [o.x, o.y]); if (s) { Y.o.push(Object.assign(o, s)); if (!this.calc(G).warn.length) continue; Y.o.pop(); } G.cash += this.full(o); } }
  },
  spot(G, o, c, rs = [0, 1, 3, 2]) { const [w, h] = LOT[G.site]; let b = null, bd = 1e9; for (const r of rs) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = { ...o, x, y, r }; if (this.can(G, q, o.id)) continue; const d = Math.hypot(x - c[0], y - c[1]) + r * 1.5; if (d < bd) { bd = d; b = { x, y, r }; } } return b; },
  /* 找空地，而且不能擋到貨車的路 */
  free(G, o, c, rs = [0, 1, 3, 2]) {
    const [w, h] = LOT[G.site], F = this.F, n0 = this.calc(G).warn.length, keep = G.yard.o, l = []; for (const r of rs) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = { ...o, x, y, r }; if (!this.can(G, q, o.id)) l.push([Math.hypot(x - c[0], y - c[1]) + r * 1.5, q]); }
    l.sort((a, b) => a[0] - b[0]); let s = null; for (const [, q] of l.slice(0, 400)) { G.yard.o = keep.concat([{ id: -1, ...q }]); if (this.calc(G).warn.length <= n0) { s = { x: q.x, y: q.y, r: q.r }; break; } } G.yard.o = keep; this.calc(G); return s;
  },
  /* 廠房大小決定室內格數、出貨門數、人數上限和租金 */
  apply(G) { const h = this.hall(G), S = SITES[G.site], w = (h.w || HALL[G.site][0]) * 2, d = (h.h || HALL[G.site][1]) * 2, n = w < 14 ? 1 : w < 22 ? 2 : 3, k = w * d * 4 / (HALL[G.site][0] * HALL[G.site][1] * 16), B = SITES0[G.site]; S.w = w; S.h = d; S.docks = [...Array(n)].map((_, i) => Math.floor(w * (i + 1) / (n + 1)) - (n === 1 ? 1 : 0)); S.maxStaff = Math.round(B.maxStaff * Math.max(.6, Math.min(1.7, .3 + .7 * k))); S.rk = .5 + .5 * k; return S; },
  /* 戶外的晾片區和丁烷區，同步成產線看得懂的設備 */
  sync(G) {
    if (!G.objs || G.ind !== 'foam') return; const K = { dry: 'cnc', gas: 'gas' }, ys = G.yard.o.filter(o => K[o.t]); G.objs = G.objs.filter(o => o.f !== 9 || ys.some(y => y.id === o.yo));
    for (const y of ys) { let o = G.objs.find(o => o.f === 9 && o.yo === y.id); if (!o) G.objs.push(o = { id: G.nid++, t: K[y.t], x: -20, y: -20, r: 0, f: 9, yo: y.id, cond: 100, tool: 0, down: 0, why: '', pd: 0, pv: 0, lv: 1 }); if (y.t === 'dry') o.k = this.area(y, G.site) * DRYM / 480; }
  },
  gap(a, b, st) { const p = this.rect(a, st), q = this.rect(b, st); return Math.hypot(Math.max(0, p[0] - q[2], q[0] - p[2]), Math.max(0, p[1] - q[3], q[1] - p[3])) * 4; },
  /* 戶外一點換成廠房裡的格子座標 */
  inHall(G, x, y) { const h = this.hall(G), a = this.rect(h, G.site), W_ = a[2] - a[0], D_ = a[3] - a[1]; let u = x - a[0], v = y - a[1]; const r = h.r % 4; if (r === 1) [u, v] = [v, W_ - u]; else if (r === 2) [u, v] = [W_ - u, D_ - v]; else if (r === 3) [u, v] = [D_ - v, u]; return [u * 2, v * 2]; },
  cover(G) { const [w, d] = LOT[G.site], T = w * d * 16; let c = 0, u = 0; for (const o of G.yard.o) { if (o.t === 'gate') continue; const a = this.area(o, G.site); u += a; if (o.t !== 'green' && o.t !== 'park' && o.t !== 'trans') c += a; } return { land: T, used: u, left: T - u, cov: c / T }; },
  can(G, o, ig) {
    const [W, D] = LOT[G.site], a = this.rect(o, G.site); if (o.t === 'gate') { if (a[0] < 0 || a[2] > W) return '超出圍牆'; } else if (a[0] < 0 || a[1] < (o.t === 'guard' ? 0 : 1) || a[2] > W || a[3] > D) return o.y < 1 ? '大門旁邊要留車道' : '超出圍牆';
    for (const b of G.yard.o) { if (b.id === ig) continue; const q = this.rect(b, G.site); if (a[0] < q[2] && a[2] > q[0] && a[1] < q[3] && a[3] > q[1]) return '跟' + YT[b.t].n + '重疊'; if ((o.t === 'gas' && b.t !== 'gate') || b.t === 'gas') if (a[0] <= q[2] && a[2] >= q[0] && a[1] <= q[3] && a[3] >= q[1]) return '丁烷區周圍 2 公尺內不能有東西，要空一格'; }
    if (o.lim !== 0 && YT[o.t].lim && o.t !== 'hall' || o.t === 'hall') { const keep = G.yard.o.filter(b => b.id !== ig && b.t !== 'gate'); let c = 0; for (const b of keep.concat([o])) if (!['green', 'park', 'trans'].includes(b.t)) c += this.area(b, G.site); if (c > W * D * 16 * LAWCOV) return '建築占地超過法規上限 70%'; }
    return '';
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
    const Y = G.yard.o, st = G.site, F = { raw: 0, fg: 0, dk: 0, m: 0, mood: 0, abs: 1, quit: 1, off: 1, kwf: 1, cap: 1, fee: 0, inj: 1, warn: [], dist: {}, route: [], gasH: 99, gasD: 99, gasG: 99, dryH: 0 }, by = t => Y.filter(o => o.t === t), gate = by('gate')[0], hall = by('hall')[0], gc = [gate.x + 1, 0], g = this.field(G, gc), hd = this.door(hall, st), tpd = W.tpd || 3, gap = (a, b) => { const p = this.rect(a, st), q = this.rect(b, st); return Math.hypot(Math.max(0, p[0] - q[2], q[0] - p[2]), Math.max(0, p[1] - q[3], q[1] - p[3])) * 4 + 6; };
    const reach = o => { const d = this.at(g, this.door(o, st)); if (d > 1e8) { F.warn.push([o.id, YT[o.t].n + '的門口被擋住，貨車開不到']); return 0; } F.route.push([o, this.path(g, this.door(o, st))]); return d * 4 + 4; };
    F.hall = reach(hall); const di = by('din').filter(reach), dO = by('dout').filter(reach); F.hallC = 1; F.dk = dO.length * tpd + di.length * Math.max(1, Math.round(tpd / 2)) - (F.hall ? 0 : SITES[st].docks.length * tpd) - (G.sec ? G.sec[0] ? Math.min(1, G.sec[0] - 1) * -1 : 1 : 0);
    const near = (a, l) => l.length ? Math.min(...l.map(b => gap(a, b))) : gap(a, hall); let m = 0, k = 0; for (const w of by('wraw')) { F.raw += EQ.rack.store * 3 * this.area(w, st) / 256; const v = near(w, di) + gap(w, hall); F.dist[w.id] = v; m += v; k++; } for (const w of by('wfg')) { F.fg += EQ.store.fg * 10 * this.area(w, st) / 256; const v = near(w, dO) + gap(w, hall); F.dist[w.id] = v; m += v; k++; } for (const o of dO.concat(di)) { const v = Math.min(gap(o, hall), ...by(o.t === 'din' ? 'wraw' : 'wfg').map(w => gap(o, w))); F.dist[o.id] = v; m += v; k++; } F.m = k ? m / k : 0;
    const n = t => by(t).length, half = v => v ? 1 + (v > 1 ? .5 : 0) : 0; F.mood = half(n('green')) * 4 + half(n('park')) * 1.5 + half(n('dorm')) * 2; F.abs = 1 - half(n('park')) * .12; F.quit = 1 - half(n('dorm')) * .3; F.off = 1 + Math.min(.24, by('off').reduce((s, o) => s + Math.max(0, this.area(o, st) - 96), 0) / 96 * .14); F.cap = 1 + n('trans') * .5; F.kwf = G.yard.sol ? .87 : 1; F.inj = n('guard') && (!G.sec || G.sec[0]) ? 1 : 1.12;
    const dr = by('dry'), gs = by('gas'), mn = (A, B) => { let m = 99; for (const a of A) for (const b of B) m = Math.min(m, this.gap(a, b, st)); return m; }; F.gasH = mn(gs, [hall]); F.gasD = mn(gs, dr); F.gasG = mn(gs, [gate].concat(by('park'), by('off'), by('dorm'))); F.dryH = dr.length ? mn(dr, [hall]) : 0; F.dry = dr;
    const ww = (YWW[W.k] || 0) * { s: 1, m: 1.8, l: 3.4 }[st] * 38000; F.ww = ww; F.fee = Math.round(m$(ww * (G.diff === 'easy' ? 0 : n('waste') ? .25 : 1))); return this.F = F;
  },
  buy(t, x, y, r, w, h) { const G = Sim.G; if (t === 'solar') { const c = this.price(t); G.yard.sol = 1; G.cash -= c; G.equipV += c; } else { const o = { id: G.yard.nid++, t, x, y, r }; if (w) { o.w = w; o.h = h; } const c = this.price(t, o); G.yard.o.push(o); G.cash -= c; G.equipV += c; } this.sync(G); this.calc(G); },
  /* 搬遷費加上加大的造價；縮小不退錢（開工前照差價退） */
  mvc(o, n) { const G = Sim.G, d = n ? this.price(o.t, { ...o, w: n.w, h: n.h }) - this.price(o.t, o) : 0, same = !n || (o.x === n.x && o.y === n.y && o.r === n.r); return (G.open ? (same ? 0 : o.t === 'gate' ? m$(18e4) : Math.round(this.full(o) * .12)) + Math.max(0, d) : d); },
  move(o, n) { const G = Sim.G, c = this.mvc(o, n), v0 = this.price(o.t, o); if (o.x === n.x && o.y === n.y && o.r === n.r && o.w === n.w && o.h === n.h) return 0; o.x = n.x; o.y = n.y; o.r = n.r; if (n.w) { o.w = n.w; o.h = n.h; } G.cash -= c; const d = this.price(o.t, o) - v0; G.equipV += d; if (G.open) G.m.evt += Math.max(0, c - Math.max(0, d)); if (o.t === 'hall') this.apply(G); this.sync(G); this.calc(G); return c; },
  sell(o) { const G = Sim.G, v = Math.round(this.price(o.t, o) * (G.open ? .4 : 1)); G.yard.o = G.yard.o.filter(q => q !== o); G.cash += v; G.equipV -= this.price(o.t, o); this.sync(G); this.calc(G); return v; },
  /* 一個守衛每月要付給保全公司多少 */
  secW: G => Math.round(4e4 * W.ms * TW.wf(G.county) / 100) * 100,
  secCost(G) { return (G.sec || [1, 1]).reduce((a, b) => a + b, 0) * this.secW(G); },
  /* 開局要付的戶外設施（晾片區、丁烷區、加大的部分） */
  cost(G) { return G.yard.o.reduce((s, o) => s + this.price(o.t, o, G), 0); }
};
if (typeof module !== 'undefined') Object.assign(globalThis, { Yard, YT, LOT, HALL, DRYM });
