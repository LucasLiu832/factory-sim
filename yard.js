'use strict';
/* 戶外廠區：一格 4 公尺，y = 0 是馬路這一側。資料存在 G.yard。 */
const LOT0 = { s: [18, 23], m: [28, 30], l: [38, 36], xl: [47, 44] }, LOT1 = { s: [18, 23], m: [23, 29], l: [30, 38] }, LOT = { ...LOT0 }, HALL = { s: [7, 9], m: [12, 16], l: [17, 22], xl: [22, 29] };
/* 租金和人數上限的基準面積（公尺） */
const HB = { s: 1008, m: 3072, l: 5984, xl: 10208 }, WIDEN = 9000;
/* 每平方公尺每天能晾出的份數（晾 2 天） */
const DRYM = 4.4, drym = G => G && G.sz > 1 ? 6.6 : DRYM, CURE = [0, 1.7, 1, .72], LAWCOV = .7;
const YT = {
  hall: { n: '廠房', lim: [5, 6], d: '放機台的地方。越大，能放的機台和人越多，租金也越高。開工後可以擴建，但不能縮小' },
  gate: { n: '大門', w: 3, h: 1, mv: 18e4, d: '貨車從馬路進來的地方，沿著圍牆左右移動' },
  guard: { n: '警衛室', w: 1, h: 1, price: 12e4, d: '車輛和訪客在這裡登記，廠內車禍比較少' },
  wraw: { n: '原料倉庫', w: 4, h: 4, lim: [2, 2], price: 160e4, d: '材料車只能把貨卸到這裡。緊貼廠房會自動開一道門，直接推進去' },
  wfg: { n: '成品倉庫', w: 4, h: 4, lim: [2, 2], price: 170e4, d: '做好的貨先進這裡，再從出貨碼頭上車。緊貼廠房會自動開一道門' },
  din: { n: '進貨碼頭', w: 2, h: 4, price: 48e4, d: '材料車停這裡卸貨。後面一定要緊貼原料倉庫，不能接廠房' },
  dout: { n: '出貨碼頭', w: 2, h: 4, price: 56e4, d: '貨車停這裡裝貨。後面一定要緊貼成品倉庫，不能接廠房' },
  park: { n: '員工停車場', w: 4, h: 3, lim: [2, 3], price: 46e4, d: '停車方便，遲到、請假的人比較少，也比較好招人' },
  off: { n: '行政樓', w: 3, h: 4, lim: [2, 2], price: 420e4, d: '業務、人事、財務和採購都在這裡上班，三層樓。1 樓可以放食堂、廁所和休息區' },
  dry: { n: '晾片區', w: 3, h: 4, lim: [2, 2], price: 35e4, foam: 1, d: '戶外遮雨棚，四面通風。剛做好的泡沫片材放在這裡，讓丁烷散掉、厚度穩定' },
  gas: { n: '丁烷區', w: 2, h: 2, price: 38e4, foam: 1, d: '存放發泡用的丁烷鋼瓶，用管線送到片材機。易燃，要離廠房和晾片區遠一點' },
  dorm: { n: '宿舍', w: 3, h: 4, price: 380e4, d: '外地員工有地方住，離職的人變少' },
  green: { n: '綠化公園', w: 3, h: 3, lim: [2, 2], price: 38e4, d: '午休可以散步，大家心情比較好' },
  waste: { n: '廢水處理', w: 3, h: 2, price: 150e4, d: '自己處理製程廢水，不用每月花錢請人載走' },
  trans: { n: '高壓變電站', w: 3, h: 2, price: 120e4, d: '用電上限多一半，機台多的時候才不會超約罰款' },
  solar: { n: '屋頂太陽能', price: 190e4, d: '裝在主廠房屋頂，每月電費少一成多' }
};
const YWW = { drink: 1, pcb: 1.3, bike: .7, fridge: .7, scooter: .7, car: 1, plane: .6, battery: .4, brake: .3, mold: .2, metal: .2 };
/* 碼頭只能接自己的倉庫 */
const YD = { din: 'wraw', dout: 'wfg' };
const Yard = {
  F: { ports: [], tk: 0, raw: 0, fg: 0, dk: 0, m: 0, mood: 0, abs: 1, quit: 1, off: 1, kwf: 1, cap: 1, fee: 0, inj: 1, warn: [], dist: {} },
  base: (t, st) => t === 'hall' ? HALL[st] : [YT[t].w, YT[t].h],
  size(o, st = Sim.G.site) { const b = this.base(o.t, st), w = o.w || b[0], h = o.h || b[1]; return o.r % 2 ? [h, w] : [w, h]; },
  area(o, st) { const [w, h] = this.size(o, st); return w * h * 16; },
  hall: G => G.yard.o.find(o => o.t === 'hall'),
  rect(o, st) { const [w, h] = this.size(o, st); return [o.x, o.y, o.x + w, o.y + h]; },
  /* 造價照面積算；開局送的部分不用錢，只付加大的 */
  price(t, o, G = Sim.G) { const e = YT[t]; if (!e.price) return 0; if (t === 'solar') { const h = this.hall(G); return m$(e.price * this.area(h, G.site) / 768); } if (t === 'park' && o && o.m) return Math.round(m$((PM[o.m].p + 900) * 16 * (o.w || e.w) * (o.h || e.h)) / 1e3) * 1e3; const b = e.w * e.h, n = o ? (o.w || e.w) * (o.h || e.h) : b, f = o && o.fr ? (o.fr > 1 ? o.fr : b) : 0; return Math.round(m$(e.price * Math.max(0, n - f) / b)); },
  /* 停車格：車一排 5 公尺、車道 6 公尺，兩排車共用一條車道；最後一條車道另一邊停機車。回傳每一排從哪裡開始、停什麼 */
  rows(d) { const l = [[0, 'c']]; let p = 5; for (;;) { const m = d - p; if (m < 11) { l.push([Math.max(p, d - 2.4), 'm']); break; } l.push([p + 6, 'c']); p += 11; if (d - p < 13.3) { l[l.length - 1].push(1); break; } l.push([p, 'c']); p += 5; } return l; },
  /* r 是地面範圍（公尺）：回傳白線，還有每台車的位置、車頭方向（0 到 3 是 90 度一格） */
  lay(o, r) {
    const Lx = r[2] - r[0] >= r[3] - r[1], D = Lx ? r[3] - r[1] : r[2] - r[0], Q = this.spots(o), n = Q.n, at = (u, v) => Lx ? [r[0] + u, r[1] + v] : [r[0] + v, r[1] + u], a0 = Lx ? 1 : 0, h1 = (a, b) => { const x = Math.sin(a * 12.99 + b * 78.2) * 43758.5; return x - Math.floor(x); }, bars = [], v = [];
    this.rows(D).forEach(([p, ty, x], k) => { const nc = ty === 'm' ? 0 : n - (x ? Q.mx : 0), m0 = .2 + nc * 2.6; if (nc) for (let i = 0; i <= nc; i++) bars.push([...at(.2 + i * 2.6, p + .1), ...at(.2 + i * 2.6, p + 5)]); for (let i = 0; i < nc; i++) v.push(['c', ...at(1.5 + i * 2.6, p + 2.6), a0 + (h1(o.id, i + k * 40) > .7 ? 2 : 0), o.id * 31 + i + k * 97]); for (const [c, u] of ty === 'm' ? [[n * 2, p]] : x ? [[Q.mx * 2, p + .1], [Q.mx * 2, p + 2.6]] : []) { for (let i = 0; i <= c; i++) bars.push([...at(m0 + i * 1.3, u), ...at(m0 + i * 1.3, u + 2.3)]); for (let i = 0; i < c; i++) v.push(['m', ...at(m0 + .65 + i * 1.3, u + 1.2), a0, o.id * 77 + i + k * 193 + Math.round(u)]); } });
    return { bars, v, c: at((Lx ? r[2] - r[0] : r[3] - r[1]) / 2, D / 2) };
  },
  spots(o, st) { const [w, h] = this.size(o, st).map(v => v * 4), n = Math.floor((Math.max(w, h) - .4) / 2.6), mx = Math.max(1, Math.round(n * .3)); let car = 0, moto = 0; for (const [, t, x] of this.rows(Math.min(w, h))) if (t === 'm') moto += n * 2; else { car += n - (x ? mx : 0); if (x) moto += mx * 4; } return { n, mx, car, moto }; },
  full(o) { return this.price(o.t, { ...o, fr: 0 }); },
  /* 建議配置：左邊倉庫，中間廠房，右邊行政樓；免洗餐具再加戶外的晾片區和丁烷區 */
  plan(k, st) {
    let id = 1; const foam = k === 'foam', o = (t, x, y, r = 0, w, h) => { const q = { id: id++, t, x, y, r }; if (w) { q.w = w; q.h = h; } if (t !== 'hall' && t !== 'gate' && t !== 'dry' && t !== 'gas') q.fr = w ? w * h : YT[t].w * YT[t].h; return q; };
    const P = {
      s: [o('hall', 3, 11, 0, 7, 9), o('gate', 3, 0), o('guard', 11, 0), o('wraw', 0, 12, 0, 3, 6), o('din', 0, 8), o('wfg', 4, 7, 0, 5, 4), o('dout', 5, 3), o('off', 13, 5, 0, 3, 3), o('park', 13, 1)],
      m: [o('hall', 4, 12, 0, 12, 16), o('gate', 3, 0), o('guard', 16, 0), o('wraw', 0, 14, 0, 4, 10), o('din', 0, 10), o('din', 2, 10), o('wfg', 5, 8, 0, 9, 4), o('dout', 5, 4), o('dout', 8, 4), o('dout', 11, 4), o('off', 20, 5, 0, 4, 3), o('park', 20, 1)],
      l: [o('hall', 5, 12, 0, 17, 22), o('gate', 3, 0), o('guard', 20, 0), o('wraw', 0, 15, 0, 5, 14), o('din', 0, 11), o('din', 2, 11), o('wfg', 6, 8, 0, 14, 4), o('dout', 6, 4), o('dout', 9, 4), o('dout', 12, 4), o('dout', 15, 4), o('off', 26, 5, 0, 5, 4), o('park', 26, 1), o('park', 31, 1)],
      xl: [o('hall', 6, 13, 0, 22, 29), o('gate', 3, 0), o('guard', 26, 0), o('wraw', 0, 17, 0, 6, 20), o('din', 0, 13), o('din', 2, 13), o('din', 4, 13), o('wfg', 7, 9, 0, 20, 4), o('dout', 7, 5), o('dout', 10, 5), o('dout', 13, 5), o('dout', 16, 5), o('dout', 19, 5), o('dout', 22, 5), o('off', 32, 6, 0, 6, 4), o('park', 32, 1), o('park', 37, 1), o('park', 42, 1)]
    }[st];
    if (foam) P.push(...{ s: [o('gas', 14, 10), o('dry', 12, 15, 0, 5, 7)], m: [o('gas', 22, 10), o('dry', 18, 15, 0, 8, 13)], l: [o('gas', 29, 11), o('dry', 24, 16, 0, 12, 17)], xl: [o('gas', 36, 12), o('dry', 30, 17, 0, 15, 22)] }[st]);
    P.forEach((o, i) => { o.id = i + 1; }); return { v: 3, o: P, nid: 60, sol: 0 };
  },
  init(G) {
    LOT[G.site] = G.yard && G.yard.lot || (G.sz > 1 ? LOT0 : LOT1)[G.site]; { const h = G.yard && G.yard.v >= 2 && !(G.sz > 1) && this.hall(G); if (h && !h.w) { h.w = { s: 7, m: 11, l: 17 }[G.site]; h.h = { s: 9, m: 14, l: 23 }[G.site]; } }
    if (!G.yard) G.yard = this.plan(G.ind, G.site); { const Y = G.yard, s = new Set(); Y.nid = Math.max(60, Y.nid, ...Y.o.map(o => o.id + 1)); for (const o of Y.o) { if (s.has(o.id)) o.id = Y.nid++; s.add(o.id); } } if (!G.yard.v || G.yard.v < 2) this.old(G); if (G.yard.v < 3) this.up3(G); if (!G.sec) G.sec = G.site === 's' ? [1, 0] : [1, 1]; this.apply(G); this.sync(G);
  },
  /* 舊存檔：廠房照新的格子放大一點，把擋到的建築移開；晾片區和丁烷從廠內搬到戶外 */
  old(G) {
    const OW = { s: 11, m: 17, l: 26 }[G.site], OH = { s: [6, 8], m: [9, 12], l: [13, 19] }[G.site], NW = OH[0] * 2; if (G.u && OW !== NW) for (const k of ['e', 'a', 'w', 'l']) if (G.u[k]) G.u[k] = G.u[k].map(i => Math.floor(i / OW) * NW + i % OW);
    const Y = G.yard, [LW, LD] = LOT[G.site], hall = Y.o.find(o => o.t === 'hall'); hall.w = OH[0]; hall.h = OH[1]; for (const o of Y.o) if (o.fr === 1) o.fr = YT[o.t].w * YT[o.t].h || 0;
    const [hw, hh] = this.size(hall, G.site); hall.x = Math.max(0, Math.min(LW - hw, hall.x)); hall.y = Math.max(1, Math.min(LD - hh, hall.y)); Y.v = 2;
    if (G.ind === 'foam') { const old = G.objs.filter(o => o.t === 'cnc' && !o.f), n = Math.max(old.length * 480 * 1.05 / drym(G) / 16, 6), w = Math.max(2, Math.round(Math.sqrt(n * .75))); if (!G.objs.length || old.length) Y.o.push({ id: Y.nid++, t: 'dry', x: 0, y: 1, r: 0, w, h: Math.max(2, Math.ceil(n / w)) }); if (!G.objs.length || G.objs.some(o => o.t === 'gas' && !o.f)) Y.o.push({ id: Y.nid++, t: 'gas', x: 0, y: 1, r: 0 }); G.objs = G.objs.filter(o => o.f || o.t !== 'cnc' && o.t !== 'gas'); }
    const all = Y.o, keep = [hall, all.find(o => o.t === 'gate'), all.find(o => o.t === 'guard')].filter(Boolean); Y.o = keep; for (const o of all.filter(o => !keep.includes(o)).sort((a, b) => this.area(b, G.site) - this.area(a, G.site))) { if (YD[o.t]) { Y.o.push(o); continue; } if (!this.can(G, o)) { Y.o.push(o); continue; } const s = this.spot(G, o, [o.x, o.y]); if (s) { Object.assign(o, s); Y.o.push(o); } else if (o.t === 'dry' || o.t === 'gas') { const v = Y.o.findIndex(q => ['park', 'green', 'dorm', 'off'].includes(q.t)); if (v >= 0) { G.cash += this.full(Y.o[v]); Y.o.splice(v, 1); } o.w = o.t === 'dry' ? 3 : 2; o.h = o.t === 'dry' ? 3 : 2; const p = this.spot(G, o, [o.x, o.y]); if (p) Object.assign(o, p); Y.o.push(o); } else G.cash += this.full(o); }
  },
  spot(G, o, c, rs = [0, 1, 3, 2]) { const [w, h] = LOT[G.site]; let b = null, bd = 1e9; for (const r of rs) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = { ...o, x, y, r }; if (this.can(G, q, o.id)) continue; const d = Math.hypot(x - c[0], y - c[1]) + r * 1.5; if (d < bd) { bd = d; b = { x, y, r }; } } return b; },
  /* 找空地，而且不能擋到貨車的路 */
  free(G, o, c, rs = [0, 1, 3, 2]) {
    const [w, h] = LOT[G.site], F = this.F, n0 = this.calc(G).warn.length, keep = G.yard.o, l = []; for (const r of rs) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = { ...o, x, y, r }; if (!this.can(G, q, o.id)) l.push([Math.hypot(x - c[0], y - c[1]) + r * 1.5 + ((o.t === 'wraw' || o.t === 'wfg') && !this.edge(this.rect(this.hall(G), G.site), this.rect(q, G.site)) ? 30 : 0), q]); }
    l.sort((a, b) => a[0] - b[0]); let s = null; for (const [, q] of l.slice(0, 400)) { const T = this.trial(G, q, 0); if (!T.bad && T.F.warn.length <= n0) { s = { x: q.x, y: q.y, r: q.r }; break; } } G.yard.o = keep; this.calc(G); return s;
  },
  /* 廠房大小決定室內格數、出貨門數、人數上限和租金 */
  apply(G) { const h = this.hall(G), S = SITES[G.site], w = (h.w || HALL[G.site][0]) * 2, d = (h.h || HALL[G.site][1]) * 2, k = w * d * 4 / HB[G.site], B = SITES0[G.site]; S.w = w; S.h = d; S.maxStaff = Math.round(B.maxStaff * Math.max(.6, Math.min(12, k > 1 ? k : .3 + .7 * k))); S.rk = k > 1 ? 1 + .55 * (k - 1) : .5 + .5 * k; S.tier = tierOf(w * d * 4); S.kk = k > 1 ? .4 + .6 * k : 1; return S; },
  /* 戶外的晾片區和丁烷區，同步成產線看得懂的設備 */
  sync(G) { this.syn(G); Pave.auto(G); },
  syn(G) {
    if (!G.objs || G.ind !== 'foam') return; const K = { dry: 'cnc', gas: 'gas' }, ys = G.yard.o.filter(o => K[o.t]); G.objs = G.objs.filter(o => o.f !== 9 || ys.some(y => y.id === o.yo));
    for (const y of ys) { let o = G.objs.find(o => o.f === 9 && o.yo === y.id); if (!o) G.objs.push(o = { id: G.nid++, t: K[y.t], x: -20, y: -20, r: 0, f: 9, yo: y.id, cond: 100, tool: 0, down: 0, why: '', pd: 0, pv: 0, lv: 1 }); if (y.t === 'dry') o.k = this.area(y, G.site) * drym(G) / 480; }
  },
  gap(a, b, st) { const p = this.rect(a, st), q = this.rect(b, st); return Math.hypot(Math.max(0, p[0] - q[2], q[0] - p[2]), Math.max(0, p[1] - q[3], q[1] - p[3])) * 4; },
  /* 戶外一點換成廠房裡的格子座標 */
  /* 廠房的格子換回土地上的位置 */
  outHall(G, x, y) { const h = this.hall(G), a = this.rect(h, G.site), W_ = a[2] - a[0], D_ = a[3] - a[1], r = h.r % 4, p = x / 2, q = y / 2, [u, v] = r === 1 ? [W_ - q, p] : r === 2 ? [W_ - p, D_ - q] : r === 3 ? [q, D_ - p] : [p, q]; return [a[0] + u, a[1] + v]; },
  inHall(G, x, y) { const h = this.hall(G), a = this.rect(h, G.site), W_ = a[2] - a[0], D_ = a[3] - a[1]; let u = x - a[0], v = y - a[1]; const r = h.r % 4; if (r === 1) [u, v] = [v, W_ - u]; else if (r === 2) [u, v] = [W_ - u, D_ - v]; else if (r === 3) [u, v] = [D_ - v, u]; return [u * 2, v * 2]; },
  cover(G) { const [w, d] = LOT[G.site], T = w * d * 16; let c = 0, u = 0; for (const o of G.yard.o) { if (o.t === 'gate') continue; const a = this.area(o, G.site); u += a; if (o.t !== 'green' && o.t !== 'park' && o.t !== 'trans') c += a; } return { land: T, used: u, left: T - u, cov: c / T }; },
  can(G, o, ig) {
    const [W, D] = LOT[G.site], a = this.rect(o, G.site); if (o.t === 'gate') { if (a[0] < 0 || a[2] > W) return '超出圍牆'; } else if (a[0] < 0 || a[1] < 0 || a[2] > W || a[3] > D) return '超出圍牆';
    for (const b of G.yard.o) { if (b.id === ig) continue; if (YD[b.t] && YD[b.t] === o.t) continue; const q = this.rect(b, G.site); if (a[0] < q[2] && a[2] > q[0] && a[1] < q[3] && a[3] > q[1]) return b.t === 'gate' ? '大門前面要留給貨車進出' : '跟' + YT[b.t].n + '重疊'; if ((o.t === 'gas' && b.t !== 'gate') || b.t === 'gas') if (a[0] <= q[2] && a[2] >= q[0] && a[1] <= q[3] && a[3] >= q[1]) return '丁烷區周圍 2 公尺內不能有東西，要空一格'; if ((YD[o.t] && b.t === 'hall' || o.t === 'hall' && YD[b.t]) && this.edge(a, q)) return '碼頭不能接廠房，貨要先進倉庫'; }
    if (YD[o.t] && !this.wh(G, o)) return YT[o.t].n + '後面要緊貼' + YT[YD[o.t]].n;
    if (o.t === 'off' && ig && G.adm && G.objs) { const l = G.yard.o.filter(b => b.t === 'off' && b.id !== ig).concat([o]); if (l.reduce((s, b) => s + this.area(b, G.site), 0) * .82 < Adm.used(G)) return '行政樓太小，1 樓的設施會放不下'; }
    if (o.lim !== 0 && YT[o.t].lim && o.t !== 'hall' || o.t === 'hall') { const keep = G.yard.o.filter(b => b.id !== ig && b.t !== 'gate'); let c = 0; for (const b of keep.concat([o])) if (!['green', 'park', 'trans'].includes(b.t)) c += this.area(b, G.site); if (c > W * D * 16 * LAWCOV) return '建築占地超過法規上限 70%'; }
    return '';
  },
  /* 兩塊地共用的邊：dir 是 b 在 a 的哪一側（0 靠馬路、1 右、2 後面、3 左），lo 到 hi 是共用的範圍 */
  edge(a, b) {
    const y0 = Math.max(a[1], b[1]), y1 = Math.min(a[3], b[3]), x0 = Math.max(a[0], b[0]), x1 = Math.min(a[2], b[2]);
    if (y1 > y0) { if (b[0] === a[2]) return { dir: 1, at: a[2], lo: y0, hi: y1 }; if (b[2] === a[0]) return { dir: 3, at: a[0], lo: y0, hi: y1 }; }
    if (x1 > x0) { if (b[3] === a[1]) return { dir: 0, at: a[1], lo: x0, hi: x1 }; if (b[1] === a[3]) return { dir: 2, at: a[3], lo: x0, hi: x1 }; } return null;
  },
  /* 碼頭後面接的是哪一座倉庫 */
  wh(G, o) { const a = this.rect(o, G.site), t = YD[o.t]; return G.yard.o.find(b => { if (b.t !== t) return 0; const e = this.edge(a, this.rect(b, G.site)); return e && e.dir === (o.r + 2) % 4 && e.hi - e.lo > 1; }) || null; },
  /* 倉庫四周能放碼頭的位置，近的排前面 */
  slots(G, o) {
    const l = []; for (const b of G.yard.o) { if (b.t !== YD[o.t]) continue; const a = this.rect(b, G.site); for (let r = 0; r < 4; r++) { const [w, h] = this.size({ ...o, r }, G.site); if (r % 2) for (let y = a[1]; y + h <= a[3]; y++) l.push({ x: r === 1 ? a[2] : a[0] - w, y, r }); else for (let x = a[0]; x + w <= a[2]; x++) l.push({ x, y: r ? a[3] : a[1] - h, r }); } }
    return l.map(p => ({ ...p, d: Math.hypot(p.x - o.x, p.y - o.y) + (p.r === o.r ? 0 : 1.5) })).sort((a, b) => a.d - b.d);
  },
  /* 倉庫搬動後，把脫離的碼頭接回去 */
  dockfix(G, n = 0) {
    for (const o of G.yard.o) { if (!YD[o.t]) continue; if (!this.can(G, o, o.id) && this.open(G, o)) continue; const k = [o.x, o.y, o.r]; let ok = 0; for (const p of this.slots(G, o)) { o.x = p.x; o.y = p.y; o.r = p.r; if (!this.can(G, o, o.id) && this.open(G, o)) { ok = 1; break; } } if (!ok) { [o.x, o.y, o.r] = k; return o; } } const z = G.yard.o.find(o => YD[o.t] && !(!this.can(G, o, o.id) && this.open(G, o))); return !z ? null : n > 1 ? z : this.dockfix(G, n + 1);
  },
  open(G, o) { const g = G.yard.o.find(q => q.t === 'gate'); return this.at(this.field(G, [g.x + 1, 0]), this.door(o, G.site)) < 1e8; },
  put: (o, n) => { o.x = n.x; o.y = n.y; o.r = n.r || 0; if (n.w) { o.w = n.w; o.h = n.h; } if (n.m) o.m = n.m; },
  /* 先試擺：廠房變大時緊貼的倉庫跟著退，倉庫移動時碼頭跟著走。回傳能不能放、全部的新位置、新的計算 */
  trial(G, n, id) {
    const st = G.site, keep = G.yard.o, F0 = this.F, L = keep.map(q => ({ ...q })), o = id ? L.find(q => q.id === id) : { id: -1, ...n }; let bad = '';
    const carry = (w, dx, dy) => { const a = this.rect(w, st), ds = L.filter(d => { if (YD[d.t] !== w.t) return 0; const e = this.edge(this.rect(d, st), a); return e && e.dir === (d.r + 2) % 4; }); for (const q of [w, ...ds]) { q.x += dx; q.y += dy; } };
    if (!id) L.push(o); else {
      const a = this.rect(o, st), b = this.rect({ ...o, ...n }, st), same = a[2] - a[0] === b[2] - b[0] && a[3] - a[1] === b[3] - b[1] && o.r === n.r;
      if (o.t === 'hall') for (const w of L.filter(q => q.t === 'wraw' || q.t === 'wfg')) { const e = this.edge(a, this.rect(w, st)); if (!e) continue; const dx = b[0] - a[0], dy = b[1] - a[1]; carry(w, same ? dx : e.dir === 1 ? b[2] - a[2] : e.dir === 3 ? dx : 0, same ? dy : e.dir === 2 ? b[3] - a[3] : e.dir === 0 ? dy : 0); }
      if ((o.t === 'wraw' || o.t === 'wfg') && same) { const ds = b[0] - a[0], dt = b[1] - a[1]; carry(o, ds, dt); } this.put(o, n);
    }
    G.yard.o = L; if (YD[o.t]) { const ok = () => !this.can(G, o, o.id) && this.open(G, o); if (!ok()) { const p = this.slots(G, o).filter(p => p.d < 4.6).find(p => { const k = [o.x, o.y, o.r]; o.x = p.x; o.y = p.y; o.r = p.r; if (ok()) return 1; [o.x, o.y, o.r] = k; }); if (!p) bad = this.can(G, o, o.id); } }
    for (const q of L) { if (bad) break; const k = id && keep.find(z => z.id === q.id); if (!YD[q.t] && (q === o || k && (k.x !== q.x || k.y !== q.y))) bad = this.can(G, q, q.id); }
    if (!bad) { const d = this.dockfix(G); if (d) bad = YT[YD[d.t]].n + '旁邊沒有地方放' + YT[d.t].n; } let F = null; if (!bad) { F = this.calc(G); if (F.warn.length > F0.warn.length) bad = F.warn[0][1]; }
    G.yard.o = keep; this.F = F0; return { bad, F, L, o };
  },
  /* 倉庫和碼頭至少各要一座 */
  canSell(G, o) { if (o.t === 'off') return G.adm && Adm.offs(G).length < 2 ? '行政部門都在這裡上班，至少要有一座行政樓' : ''; const m = o.t === 'wraw' || o.t === 'wfg' || YD[o.t]; if (!m) return ''; if (G.yard.o.filter(q => q.t === o.t).length < 2) return '至少要有一座' + YT[o.t].n + '，' + ({ wraw: '不然材料進不來', din: '不然材料進不來' }[o.t] || '不然貨出不去'); const keep = G.yard.o; G.yard.o = keep.filter(q => q !== o).map(q => ({ ...q })); const d = this.dockfix(G); G.yard.o = keep; return d ? '先移開接在這裡的' + YT[d.t].n : ''; },
  /* 舊存檔：廠房不再直接對外，補上成品倉庫，碼頭改接倉庫 */
  up3(G) {
    const Y = G.yard, st = G.site, [LW, LD] = LOT[st], hall = this.hall(G); Y.v = 3; this.apply(G); const cnt = { din: 1, dout: { s: 1, m: 2, l: 3 }[st] }, dk = Y.o.filter(o => YD[o.t]); Y.o = Y.o.filter(o => !YD[o.t]); const at = t => dk.find(o => o.t === t) || hall;
    for (const t in cnt) { const have = dk.filter(o => o.t === t); while (have.length < cnt[t]) { const o = { id: Y.nid++, t, x: at(t).x, y: at(t).y, r: 0, fr: 8 }; have.push(o); dk.push(o); } }
    /* 找得到地方就放好倉庫和它的碼頭：先找緊貼廠房的，門口不能被原本的設備擋住 */
    const inner = t => { this.calc(G); this.G_ = G; if (!G.objs || !G.objs.length) return 1; const d = Layout.doors(st, G.objs).find(d => d.t === t), L = G.objs.filter(o => !o.f && o.t === (t === 'wraw' ? 'rack' : 'store')); if (!d) return 0; if (!L.length) return 1; const g = Layout.grid(st, G.objs.filter(o => !o.f)), f = Layout.field(g, g.mat, [d.i]); return L.every(o => Layout.around(g, o, g.mat).some(c => f.d[c] < 1e8)); };
    const add = (t, w, n) => {
      const d = t === 'wraw' ? 'din' : 'dout', ds = dk.filter(o => o.t === d).slice(0, n), keep = Y.o, c = w || at(d), a = this.rect(hall, st), base = keep.filter(o => o !== w), big = st === 's' ? [] : [[7, 4], [6, 4], [5, 4], [4, 6]];
      const fit = o => { Y.o = base; if (this.can(G, o, o.id)) return 0; Y.o = base.concat([o]); for (const z of ds) { const q = { ...z }, p = this.slots(G, q).find(p => { q.x = p.x; q.y = p.y; q.r = p.r; return !this.can(G, q, q.id) && this.open(G, q); }); if (!p) return 0; Y.o.push(q); } return Y.o.every(q => !YD[q.t] || this.open(G, q)) && inner(t); };
      const l = []; for (const [x, y] of w ? [this.size(w, st), [4, 4], [3, 5], [3, 4], [4, 3], [3, 3], [2, 4], [4, 2]] : big.concat([[4, 4], [3, 5], [3, 4], [4, 3], [3, 3], [2, 4], [4, 2], [2, 3], [3, 2]])) for (let v = 1; v + y <= LD; v++) for (let u = 0; u + x <= LW; u++) { const e = this.edge(a, [u, v, u + x, v + y]); l.push([(e ? e.hi - e.lo > 1 ? 0 : 20 : 60) - x * y * .8 + Math.hypot(u - c.x, v - c.y), u, v, x, y, e]); }
      if (w) { const e = this.edge(a, this.rect(w, st)); if (e && fit(w)) return 1; } l.sort((p, q) => p[0] - q[0]);
      for (const pass of [1, 0]) { if (!pass && w && fit(w)) return 1; for (const [, x, y, ww, hh, e] of l) if (!!e === !!pass) { const o = { ...(w || { id: Y.nid++, t, fr: ww * hh }), x, y, r: 0, w: ww, h: hh }; if (fit(o)) return 1; } } Y.o = keep; return 0;
    };
    const run = () => { for (const t of ['wraw', 'wfg']) { const l = Y.o.filter(o => o.t === t), w = l.find(o => this.edge(this.rect(hall, st), this.rect(o, st))) || l[0], c = cnt[t === 'wraw' ? 'din' : 'dout']; if (!add(t, w, c) && !(c > 1 && add(t, w, 1))) return 0; } return !this.calc(G).warn.length; }, all = Y.o.map(o => ({ ...o })); let out = [], ok = run();
    for (const drop of [['park'], ['green'], ['off', 'dorm'], ['waste', 'trans']]) { if (ok) break; Y.o = all.map(o => ({ ...o })); out.push(...drop); Y.o = Y.o.filter(o => !out.includes(o.t)); ok = run(); }
    if (!ok) { /* 整個重排：廠房靠後，倉庫在左邊和前面 */ const [hw, hh] = this.size(hall, st); out = ['park', 'green', 'off', 'dorm', 'waste', 'trans', 'dry', 'gas', 'wraw', 'wfg']; for (const [x, y] of [[Math.min(4, LW - hw), LD - hh], [LW - hw, LD - hh], [0, LD - hh], [Math.min(4, LW - hw), 10]]) { if (ok || y < 1 || y + hh > LD) continue; const h2 = { ...hall, x, y }; Y.o = all.filter(o => !out.includes(o.t) && o.t !== 'hall').map(o => ({ ...o })); Y.o.push(h2); const g = Y.o.find(o => o.t === 'guard'); if (g) g.y = 0; Object.assign(hall, h2); ok = run(); } }
    if (!ok) { const P = this.plan(G.ind, st); Y.o = P.o; Y.nid = Math.max(Y.nid, P.nid); this.apply(G); }
    /* 多的碼頭接在倉庫旁；移開的建築另外找空地，放不下就全額退錢 */
    for (const t in cnt) for (const o of dk.filter(o => o.t === t).slice(1)) { if (Y.o.some(q => q.id === o.id)) continue; const p = this.slots(G, o).find(p => { const q = { ...o, x: p.x, y: p.y, r: p.r }; if (this.can(G, q)) return 0; Y.o.push(q); if (this.open(G, q) && !this.calc(G).warn.length) return 1; Y.o.pop(); }); if (!p) G.cash += o.fr ? 0 : this.full(o); }
    for (const o of all) { if (Y.o.some(q => q.id === o.id) || o.t === 'hall') continue; const c = [o.x, o.y], q = { ...o }, list = o.t === 'dry' ? [[o.w || 3, o.h || 4], [4, 4], [3, 4], [3, 3]] : [[o.w, o.h]]; let s = null; for (const [w, h] of list) { q.w = w; q.h = h; if (s = this.free(G, q, c)) break; } if (s) Y.o.push(Object.assign(q, s)); else G.cash += this.full(o); } this.calc(G);
  },
  /* 門口方向與門前那一格 */
  out: r => [[0, -1], [1, 0], [0, 1], [-1, 0]][r],
  door(o, st) { const a = this.rect(o, st), d = this.out(o.r), cx = (a[0] + a[2]) / 2, cy = (a[1] + a[3]) / 2; return [Math.floor(d[0] > 0 ? a[2] : d[0] < 0 ? a[0] - 1 : cx), Math.floor(d[1] > 0 ? a[3] : d[1] < 0 ? a[1] - 1 : cy)]; },
  field(G, s) {
    const [W, D] = LOT[G.site], n = W * D, bl = new Uint8Array(n), d = new Float32Array(n).fill(1e9), fr = new Int32Array(n).fill(-1); for (const o of G.yard.o) if (o.t !== 'gate') { const a = this.rect(o, G.site); for (let y = a[1]; y < a[3]; y++) for (let x = a[0]; x < a[2]; x++) if (y >= 0) bl[y * W + x] = 1; }
    if (s[0] < 0 || s[1] < 0 || s[0] >= W || s[1] >= D) return { d, fr, W, D }; const s0 = s[1] * W + s[0], pv = G.yard.pv && Object.keys(G.yard.pv).length ? G.yard.pv : 0; if (pv) { /* 有鋪車道就沿著車道開 */ const ct = new Uint8Array(n).fill(4); for (const k in pv) { const [x, y] = k.split(',').map(Number); if (x < W && y < D) ct[y * W + x] = pv[k][0] === 'w' ? 6 : 1; } d[s0] = 0; const B = [[s0]]; for (let c = 0; c < B.length; c++) for (let m = 0; B[c] && m < B[c].length; m++) { const i = B[c][m]; if (d[i] < c) continue; const x = i % W, y = (i / W) | 0; for (const [a, b] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const X = x + a, Y = y + b, j = Y * W + X; if (X < 0 || Y < 0 || X >= W || Y >= D || bl[j]) continue; const v = c + ct[j]; if (v < d[j]) { d[j] = v; fr[j] = i; (B[v] || (B[v] = [])).push(j); } } } return { d, fr, W, D }; }
    const q = [s0]; d[q[0]] = 0; for (let k = 0; k < q.length; k++) { const i = q[k], x = i % W, y = (i / W) | 0; for (const [a, b] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const X = x + a, Y = y + b, j = Y * W + X; if (X < 0 || Y < 0 || X >= W || Y >= D || bl[j] || d[j] < 1e8) continue; d[j] = d[i] + 1; fr[j] = i; q.push(j); } } return { d, fr, W, D };
  },
  at(f, c) { return c[0] < 0 || c[1] < 0 || c[0] >= f.W || c[1] >= f.D ? 1e9 : f.d[c[1] * f.W + c[0]]; },
  path(f, c) { const p = []; let i = c[1] * f.W + c[0], k = 0; if (this.at(f, c) > 1e8) return p; while (i >= 0 && k++ < 400) { p.push([i % f.W, (i / f.W) | 0]); i = f.fr[i]; } return p.reverse(); },
  calc(G) {
    const Y = G.yard.o, st = G.site, F = { raw: 0, fg: 0, m: 0, mood: 0, abs: 1, quit: 1, off: 1, kwf: 1, cap: 1, fee: 0, inj: 1, warn: [], dist: {}, route: [], gasH: 99, gasD: 99, gasG: 99, dryH: 0 }, by = t => Y.filter(o => o.t === t), gate = by('gate')[0], hall = by('hall')[0], gc = [gate.x + 1, 0], g = this.field(G, gc), tpd = W.tpd || 3, gap = (a, b) => { const p = this.rect(a, st), q = this.rect(b, st); return Math.hypot(Math.max(0, p[0] - q[2], q[0] - p[2]), Math.max(0, p[1] - q[3], q[1] - p[3])) * 4 + 6; };
    const reach = o => { const d = this.at(g, this.door(o, st)); if (d > 1e8) { F.warn.push([o.id, YT[o.t].n + '的門口被擋住，貨車開不到']); return 0; } F.route.push([o, this.path(g, this.door(o, st))]); return d * 4 + 4; };
    const di = by('din').filter(reach), dO = by('dout').filter(reach), hr = this.rect(hall, st); F.ports = [];
    /* 一座碼頭兩個車位；白天沒有守衛少一車，兩個守衛多一車 */
    F.tk = dO.length ? Math.max(1, dO.length * tpd * 2 - (G.sec ? G.sec[0] ? Math.min(1, G.sec[0] - 1) * -1 : 1 : 0)) : 0;
    let m = 0, k = 0; for (const [t, ds] of [['wraw', di], ['wfg', dO]]) { const l = by(t); if (!ds.length && l.length) F.warn.push([l[0].id, '沒有' + (t === 'wraw' ? '進貨' : '出貨') + '碼頭，' + (t === 'wraw' ? '材料進不來' : '貨出不去')]); for (const w of l) { const r = this.area(w, st) / 256; if (t === 'wraw') F.raw += EQ.rack.store * 3 * r; else F.fg += EQ.store.fg * 10 * r * (W.v > 1 ? 1.6 : 1); const e = this.edge(hr, this.rect(w, st)), v = (e ? 0 : gap(w, hall)) + 8 / Math.max(1, ds.length); F.dist[w.id] = v; m += v; k++; F.ports.push(this.port(G, w, e, hr)); } } for (const w of by('off')) { const e = this.edge(hr, this.rect(w, st)); if (e) F.ports.push(this.port(G, w, e, hr)); } /* 行政樓緊貼廠房也開門 */ F.m = k ? m / k : 0;
    const n = t => by(t).length, half = v => v > 1 ? 1 + Math.min(.5, (v - 1) * .5) : v, ar = t => by(t).reduce((s, o) => s + this.area(o, st), 0) / (YT[t].w * YT[t].h * 16); F.mood = half(ar('green')) * 4 + half(ar('park')) * 1.5 + half(ar('dorm')) * 2; F.abs = 1 - half(ar('park')) * .12; F.quit = 1 - half(ar('dorm')) * .3; F.off = 1 + Math.min(.24, by('off').reduce((s, o) => s + Math.max(0, this.area(o, st) - 96), 0) / 96 * .14); F.cap = 1 + n('trans') * .5; F.kwf = G.yard.sol ? .87 : 1; F.inj = n('guard') && (!G.sec || G.sec[0]) ? 1 : 1.12;
    const dr = by('dry'), gs = by('gas'), mn = (A, B) => { let m = 99; for (const a of A) for (const b of B) m = Math.min(m, this.gap(a, b, st)); return m; }; F.gasH = mn(gs, [hall]); F.gasD = mn(gs, dr); F.gasG = mn(gs, [gate].concat(by('park'), by('off'), by('dorm'))); F.dryH = dr.length ? mn(dr, [hall]) : 0; F.dry = dr;
    const ww = (YWW[W.k] || 0) * Math.min(12, 1 + ((G.sc || 1) - 1) * .7) * 38000; F.ww = ww; F.fee = Math.round(m$(ww * (G.diff === 'easy' ? 0 : n('waste') ? .25 : 1))); Pave.calc(G, F); return this.F = F;
  },
  /* 倉庫和廠房之間的門：cells 是廠房裡可以開門的格子，中間的排前面；e 是哪面牆（0 左、1 右、2 後、3 前） */
  port(G, w, e, h) {
    const b = this.rect(w, G.site), cl = (v, a, c) => Math.max(a, Math.min(c, v)), cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, adj = !!e; let mid;
    if (!e) { const gx = Math.max(0, h[0] - b[2], b[0] - h[2]), gy = Math.max(0, h[1] - b[3], b[1] - h[3]); e = gx > gy ? { dir: b[0] >= h[2] ? 1 : 3, lo: h[1], hi: h[3] } : { dir: b[1] >= h[3] ? 2 : 0, lo: h[0], hi: h[2] }; mid = cl(e.dir % 2 ? cy : cx, e.lo + .5, e.hi - .5); } else mid = (e.lo + e.hi) / 2;
    const at = [h[1], h[2], h[3], h[0]][e.dir], o = this.out(e.dir), P = (v, s) => this.inHall(G, e.dir % 2 ? at + o[0] * s : v, e.dir % 2 ? v : at + o[1] * s), cells = []; for (let v = e.lo * 2; v < e.hi * 2; v++) { const c = P(v / 2 + .25, -.25); cells.push([Math.floor(c[0]), Math.floor(c[1]), Math.abs(v / 2 + .25 - mid) + ((v === e.lo * 2 || v === e.hi * 2 - 1) && e.hi - e.lo > 1 ? 2 : 0)]); } cells.sort((a, b) => a[2] - b[2]); { const u = G.dru && G.dru[w.id], i = u ? cells.findIndex(c => c[0] === u[0] && c[1] === u[1]) : -1; if (i > 0) cells.unshift(cells.splice(i, 1)[0]); }
    const p = P(mid, .25), q = P(mid, -.25), d = [p[0] - q[0], p[1] - q[1]]; return { id: w.id, t: w.t, adj, e: d[0] < -.1 ? 0 : d[0] > .1 ? 1 : d[1] > 0 ? 2 : 3, cells, dir: e.dir, at, mid };
  },
  buy(t, x, y, r, w, h, mt) { const G = Sim.G; if (t === 'solar') { const c = this.price(t); G.yard.sol = 1; G.cash -= c; G.equipV += c; } else { const o = { id: G.yard.nid++, t, x, y, r }; if (w) { o.w = w; o.h = h; } if (mt) o.m = mt; const c = this.price(t, o), T = this.trial(G, o, 0); if (!T.bad) { for (const q of G.yard.o) this.put(q, T.L.find(z => z.id === q.id)); this.put(o, T.o); } G.yard.o.push(o); G.cash -= c; G.equipV += c; } this.sync(G); this.calc(G); },
  /* 搬遷費加上加大的造價；縮小不退錢（開工前照差價退） */
  mvc(o, n) { const G = Sim.G; if (o.t === 'hall' && G.open) return n ? Math.max(0, Math.round((this.area({ ...o, w: n.w, h: n.h }, G.site) - this.area(o, G.site)) * m$(WIDEN) / 1e4) * 1e4) : 0; const d = n ? this.price(o.t, { ...o, w: n.w, h: n.h, m: n.m || o.m }) - this.price(o.t, o) : 0, same = !n || (o.x === n.x && o.y === n.y && o.r === n.r); return (G.open ? (same ? 0 : o.t === 'gate' ? m$(18e4) : Math.round(this.full(o) * .12)) + Math.max(0, d) : d); },
  move(o, n) { const G = Sim.G, c = this.mvc(o, n), v0 = this.price(o.t, o); if (o.x === n.x && o.y === n.y && o.r === n.r && o.w === n.w && o.h === n.h && o.m === n.m) return 0; const T = this.trial(G, n, o.id); if (T.bad) return 0; const ow = SITES[G.site].w; for (const q of G.yard.o) this.put(q, T.L.find(z => z.id === q.id)); if (o.t === 'hall' && G.open) { this.apply(G); const nw = SITES[G.site].w; if (G.u && nw !== ow) for (const k of ['e', 'a', 'w', 'l']) if (G.u[k]) G.u[k] = G.u[k].map(i => Math.floor(i / ow) * nw + i % ow); G.cash -= c; G.equipV += c; this.sync(G); Sim.relayout(); return c; } G.cash -= c; const d = this.price(o.t, o) - v0; G.equipV += d; if (G.open) G.m.evt += Math.max(0, c - Math.max(0, d)); if (o.t === 'hall') this.apply(G); this.sync(G); this.calc(G); return c; },
  sell(o) { const G = Sim.G, v = Math.round(this.price(o.t, o) * (G.open ? .4 : 1)); G.yard.o = G.yard.o.filter(q => q !== o); G.cash += v; G.equipV -= this.price(o.t, o); this.dockfix(G); this.sync(G); this.calc(G); return v; },
  /* 一個守衛每月要付給保全公司多少 */
  secW: G => Math.round(4e4 * W.ms * TW.wf(G.county) / 100) * 100,
  secCost(G) { return (G.sec || [1, 1]).reduce((a, b) => a + b, 0) * this.secW(G); },
  /* 開局要付的戶外設施（晾片區、丁烷區、加大的部分） */
  cost(G) { return G.yard.o.reduce((s, o) => s + this.price(o.t, o, G), 0); }
};
if (typeof module !== 'undefined') Object.assign(globalThis, { YD, Yard, YT, LOT, LOT0, HALL, DRYM, drym });
