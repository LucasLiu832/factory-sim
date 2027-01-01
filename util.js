'use strict';
/* 水電氣與照明、辦公室、維修部、二樓。線路存在 G.u，一格 2 公尺。 */
Object.assign(EQ, {
  panel: { n: '配電盤', w: 1, h: 1, price: 26e4, mv: 18000, d: '把台電的電分給各機台。沒有電線接過來，機台就不會動', src: 'e' },
  comp:  { n: '空壓機', w: 1, h: 2, price: 34e4, mv: 15000, kw: 22, d: '用電把空氣壓縮，再用氣管送到夾具、噴槍和氣缸', src: 'a', need: { e: 1 } },
  tower: { n: '冷卻水塔', w: 1, h: 1, price: 19e4, mv: 15000, kw: 4, d: '把機台帶走的熱散掉，水再流回去循環使用', src: 'w', need: { e: 1 } },
  office: { n: '辦公室', w: 3, h: 3, price: 46e4, mv: 30000, kw: 2, d: '業務、生管和主管辦公的地方。報價和排程比較快' },
  shop:  { n: '維修部', w: 3, h: 2, price: 52e4, mv: 25000, kw: 2, d: '工具和備品集中管理，機台故障修得比較快' }
});
FAC.push('office', 'shop'); Object.assign(MOOD, { office: 1, shop: 0 });
const SRC = { e: 'panel', a: 'comp', w: 'tower' }, UTN = { e: '電', a: '壓縮空氣', w: '冷卻水' }, UTU = { e: 'kW', a: 'm³／分', w: '公升／分' }, UTC = { e: 2600, a: 1500, w: 1900 }, UTK = { e: '#F4A622', a: '#7CC4F2', w: '#62CFB6' }, LAMPC = 6500;
/* 每種機台要的壓縮空氣（立方公尺／分）與冷卻水（公升／分），概略值 */
const UN_ = { saw: [.2, 6], cnc: [.4, 0], weld: [.5, 8], qc: [.05, 0], pack: [.4, 0], imm: [.3, 30], inj: [.3, 30], sheet: [.2, 60], dry: [0, 0], form: [1, 25], gas1: [0, 0], pell: [0, 20], pell1: [0, 20], crush: [0, 0], crush1: [0, 0], dryer: [.2, 0], trim: [.3, 0], brew: [.2, 50], fill: [1.4, 15], steri: [.2, 60], smt: [.6, 0], reflow: [.2, 10], asmb: [.3, 0], press: [.6, 12], asmbk: [.4, 0], cmm: [.3, 0], edm: [.2, 14], cyc: [0, 0], laser: [.2, 18], asmbt: [.3, 0], boothb: [1.6, 0], boothf: [1.6, 20], booths: [1.6, 0], asmlb: [.6, 0], asmlf: [.6, 0], asmls: [.6, 0], rollb: [.1, 0], rollf: [.1, 0], rolls: [.1, 0], pressl: [1.2, 20], bodyw: [1.6, 40], paintc: [2.4, 30], light: [.1, 0], final: [1, 0], fus: [1.2, 0], wing: [1.2, 0], join: [2, 10], avio: [.1, 0], deliv: [.2, 0] };
/* 二樓夾層的大小（格）與加蓋費用 */
const F2 = { s: [8, 5, 180e4], m: [10, 7, 320e4], l: [14, 9, 560e4], xl: [18, 12, 900e4] };
const Util = {
  U: null, cal: {},
  need(o) { const e = EQ[o.t], kw = MS.kw(o); if (e.need) return { e: kw }; if (e.st === undefined && !['imm', 'crush', 'pell', 'gas'].includes(o.t)) return null; const u = UN_[e.sp || o.t] || [.2, 0], r = {}; if (kw > .9) r.e = kw; if (u[0]) r.a = u[0]; if (u[1]) r.w = u[1]; return Object.keys(r).length ? r : null; },
  /* 一座能供應多少：讓建議佈局剛好需要小 1、中 2、大 3 座，再留兩成五餘裕 */
  sup(site) {
    const k = W.k + W.v + site; if (this.cal[k]) return this.cal[k]; const n = { s: 1, m: 2, l: 3, xl: 5 }[site], t = { e: 26 * n, a: 0, w: 0 }; for (const o of Layout.base(site)) { const q = this.need(o); if (q) for (const x in q) t[x] += q[x]; }
    if (t.w) t.e += 4 * n; const up = (v, s) => Math.ceil(v * 1.25 / n / s) * s; return this.cal[k] = { n, e: up(t.e, 10), a: Math.max(1, up(t.a, .5)), w: Math.max(40, up(t.w, 20)), hasW: t.w > 0, hasA: t.a > 0 };
  },
  supk(site) { const s = this.sup(site), k = SITES[site].kk || 1; return k > 1 ? { ...s, e: Math.ceil(s.e * k / 10) * 10 } : s; },
  cells(o, S, ring) { const a = Layout.rect(o), r = []; a.x0 = Math.floor(a.x0); a.y0 = Math.floor(a.y0); a.x1 = Math.ceil(a.x1); a.y1 = Math.ceil(a.y1); for (let y = a.y0; y < a.y1; y++) for (let x = a.x0; x < a.x1; x++) r.push(y * S.w + x); if (ring) { for (let x = a.x0; x < a.x1; x++) { if (a.y0) r.push((a.y0 - 1) * S.w + x); if (a.y1 < S.h) r.push(a.y1 * S.w + x); } for (let y = a.y0; y < a.y1; y++) { if (a.x0) r.push(y * S.w + a.x0 - 1); if (a.x1 < S.w) r.push(y * S.w + a.x1); } } return r; },
  nb(i, S) { const x = i % S.w, y = (i / S.w) | 0, r = []; if (x) r.push(i - 1); if (x < S.w - 1) r.push(i + 1); if (y) r.push(i - S.w); if (y < S.h - 1) r.push(i + S.w); return r; },
  /* 每一種線路：從來源沿著線走，走得到的機台才有供應；同一個網路的來源一起分擔 */
  calc(G) {
    const S = SITES[G.site], sp = this.supk(G.site), n = S.w * S.h, u = G.u, U = { net: {}, ok: {}, load: { e: 0, a: 0, w: 0 }, sup: { e: 0, a: 0, w: 0 }, r: { e: 1, a: 1, w: 1 }, miss: [], live: { e: new Set(), a: new Set(), w: new Set() } }, l = G.objs.filter(o => !o.f);
    for (const o of G.objs) { o._u = 1; o._um = []; }
    for (const t of ['e', 'a', 'w']) {
      const on = new Uint8Array(n); for (const i of u[t]) on[i] = 1; const srcs = l.filter(o => EQ[o.t].src === t && !(o.down > 0) && (t === 'e' || o._u > 0)), id = new Int32Array(n).fill(-1), nets = [];
      const comp = []; let kc = 0; const cid = new Int32Array(n).fill(-1); for (const i0 of u[t]) { if (cid[i0] >= 0) continue; const q = [i0]; cid[i0] = kc; while (q.length) for (const j of this.nb(q.pop(), S)) if (on[j] && cid[j] < 0) { cid[j] = kc; q.push(j); } comp.push(kc++); }
      const root = k => { while (comp[k] !== k) k = comp[k]; return k; }, touch = srcs.map(s => [...new Set(this.cells(s, S, 1).filter(i => cid[i] >= 0).map(i => cid[i]))]); for (const g of touch) for (const k of g) comp[root(k)] = root(g[0]);
      const live = {}; srcs.forEach((s, i) => { if (!touch[i].length) return; const k = root(touch[i][0]); if (live[k] === undefined) { live[k] = nets.length; nets.push({ sup: 0, load: 0, at: [] }); } nets[live[k]].sup += sp[t] * (t === 'e' ? 1 : Math.min(1, s._u)); }); cid.forEach((k, i) => { if (k >= 0) { const v = live[root(k)]; if (v !== undefined) id[i] = v; } });
      for (const o of l) { const q = this.need(o); if (!q || !q[t]) continue; const c = this.cells(o, S, 1).find(i => id[i] >= 0); U.load[t] += q[t]; if (c === undefined) { o._u = 0; o._um.push(t); U.miss.push([o, t]); continue; } const N = nets[id[c]]; N.load += q[t]; N.at.push(o); }
      for (const N of nets) { U.sup[t] += N.sup; const r = N.load > N.sup ? N.sup / N.load : 1; U.r[t] = Math.min(U.r[t], r); if (r < 1) for (const o of N.at) o._u *= r; }
      id.forEach((v, i) => { if (v >= 0) U.live[t].add(i); });
    }
    const L = U.lux = new Float32Array(n); const bl = G.lx || {}; for (const i of u.l) { if (bl[i]) continue; const x = i % S.w, y = (i / S.w) | 0; for (let Y = Math.max(0, y - 5); Y <= Math.min(S.h - 1, y + 5); Y++) for (let X = Math.max(0, x - 5); X <= Math.min(S.w - 1, x + 5); X++) { const d = Math.hypot(X - x, Y - y); if (d < 5.5) L[Y * S.w + X] += 340 / (1 + (d / 1.9) ** 2); } }
    let dk = 0, m = 0; U.dark = []; for (const o of l) if (MS.ops(o) && MS.ops(o).length) { const c = this.cells(o, S, 1), v = c.reduce((s, i) => s + L[i], 0) / c.length, w = o.t === 'qc' ? 500 : 300, k = Math.min(1, v / w); o._lx = v; m++; dk += 1 - k; if (k < .8) U.dark.push(o); if (o.t === 'qc') U.qc = Math.min(U.qc === undefined ? 1 : U.qc, k); }
    U.dk = m ? dk / m : 0; U.qc = U.qc === undefined ? 1 : U.qc; return this.U = U;
  },
  /* 自動接線：每台還沒接到的機台，沿最短路接回現有網路。回傳新增的格子 */
  wire(G, t) {
    const S = SITES[G.site], n = S.w * S.h, l = G.objs.filter(o => !o.f), src = l.filter(o => EQ[o.t].src === t), add = []; if (!src.length) return add; const on = new Uint8Array(n), body = new Uint8Array(n); for (const i of G.u[t]) on[i] = 1; for (const o of l) if (MS.ops(o) || EQ[o.t].src) for (const i of this.cells(o, S)) body[i] = 1;
    const net = new Set(), grow = c => { const q = []; for (const i of c) if (on[i] && !net.has(i)) { net.add(i); q.push(i); } while (q.length) for (const j of this.nb(q.pop(), S)) if (on[j] && !net.has(j)) { net.add(j); q.push(j); } };
    const seed = this.cells(src[0], S)[0]; if (!this.cells(src[0], S, 1).some(i => on[i])) { on[seed] = 1; add.push(seed); } grow(this.cells(src[0], S, 1));
    const ce = Layout.center(src[0]), far = o => { const p = Layout.center(o); return Math.hypot(p[0] - ce[0], p[1] - ce[1]); }, todo = src.slice(1).concat(l.filter(o => (this.need(o) || {})[t])).sort((a, b) => far(a) - far(b));
    for (const o of todo) {
      const goal = new Set(this.cells(o, S, 1)), isS = src.includes(o); if (![...goal].some(i => net.has(i))) {
        const d = new Float64Array(n).fill(1e9), fr = new Int32Array(n).fill(-1), B = []; const push = (i, v) => { d[i] = v; const k = Math.round(v * 10); (B[k] = B[k] || []).push(i); }; for (const i of net) push(i, 0); let e = -1;
        out: for (let k = 0; k < B.length; k++) for (const i of B[k] || []) { if (Math.round(d[i] * 10) !== k) continue; if (goal.has(i)) { e = i; break out; } for (const j of this.nb(i, S)) { const v = Math.round((k + (on[j] ? 3 : body[j] ? 17 : 10))) / 10; if (v < d[j] - .01) { push(j, v); fr[j] = i; } } }
        const p = []; while (e >= 0) { if (!on[e]) { on[e] = 1; add.push(e); } p.push(e); e = fr[e]; } grow(p);
      }
      if (isS) grow([...goal]);
    }
    return add;
  },
  lamps(G) {
    const S = SITES[G.site], add = [], has = new Set(G.u.l), test = () => { const k = G.u.l; G.u.l = [...has]; const U = this.calc(G); G.u.l = k; return U; }; let U = test(), g = 0;
    while (U.dark.length && g++ < 160) { const o = U.dark.sort((a, b) => a._lx - b._lx)[0], c = Layout.rect(o); let b = -1, bd = 1e9; const mx = (c.x0 + c.x1 - 1) / 2, my = (c.y0 + c.y1 - 1) / 2; for (let y = 0; y < S.h; y++) for (let x = 0; x < S.w; x++) { const i = y * S.w + x; if (has.has(i)) continue; const d = Math.hypot(x - mx, y - my) + ((x % 3 !== 1) + (y % 3 !== 1)) * .35; if (d < bd) { bd = d; b = i; } } has.add(b); add.push(b); U = test(); }
    this.calc(G); return add;
  },
  cost(t, n) { return n * m$(t === 'l' ? LAMPC : UTC[t]); },
  /* 全部一次接好；free 是建議佈局和舊存檔 */
  auto(G, ts, free) { let c = 0; for (const t of ts) { const a = t === 'l' ? this.lamps(G) : this.wire(G, t); G.u[t].push(...a); c += this.cost(t, a.length); } if (!free && c) { G.cash -= c; G.equipV += c; } this.calc(G); return c; },
  quote(G, ts) { const s = JSON.stringify(G.u); let c = 0; for (const t of ts) { const a = t === 'l' ? this.lamps(G) : this.wire(G, t); G.u[t].push(...a); c += this.cost(t, a.length); } G.u = JSON.parse(s); this.calc(G); return c; },
  paint(G, t, i, on) { const l = G.u[t], k = l.indexOf(i); if (on === (k >= 0)) return 0; const c = this.cost(t, 1); if (on) { if (G.cash < c) return -1; l.push(i); G.cash -= c; G.equipV += c; } else { l.splice(k, 1); G.cash += G.open ? 0 : c; G.equipV -= c; } this.calc(G); return c; },
  /* 在牆邊找不擋路的位置放來源 */
  place(site, list) {
    const S = SITES[site], sp = this.supk(site), out = list.map(o => ({ ...o })), ids = () => out.map((o, i) => ({ id: i + 1, ...o }));
    let A = Layout.analyze(site, ids()); const was = A.ok, use = new Set(); for (const l of A.legs) for (const p of l.paths) for (const i of p) use.add(((i / A.g.w | 0) >> 1) * S.w + (i % A.g.w >> 1));
    const spots = []; for (let y = S.h - 1; y >= 0; y--) spots.push([0, y], [S.w - 1, y]); for (let x = 1; x < S.w - 1; x++) spots.push([x, S.h - 1], [x, 0]); for (let y = S.h - 2; y > 0; y--) for (let x = 1; x < S.w - 1; x++) spots.push([x, y]);
    const need = []; for (let i = 0; i < sp.n; i++) { need.push('panel'); if (sp.hasA) need.push('comp'); if (sp.hasW) need.push('tower'); }
    for (const t of need) { let done = 0, tr = 0; for (const free of [1, 0]) { for (const [x, y] of spots) { for (const r of t === 'comp' ? [0, 1] : [x ? 2 : 0]) { const o = { t, x, y, r }; if (Layout.canPlace(site, ids(), o) || free && this.cells(o, S).some(i => use.has(i))) continue; if (tr++ > 40) break; const B = Layout.analyze(site, [...ids(), { id: -5, ...o }]); if (was && !B.ok) continue; out.push(o); done = 1; break; } if (done || tr > 40) break; } if (done) break; tr = 0; } }
    return out;
  },
  init(G) {
    if (G.u) { G.u.l = G.u.l || []; this.calc(G); return; } G.u = { e: [], a: [], w: [], l: [] }; const IN = G.objs.filter(o => !o.f); if (!IN.length) { this.calc(G); return; }
    const l = this.place(G.site, IN.map(({ t, x, y, r }) => ({ t, x, y, r }))).slice(IN.length); for (const o of l) G.objs.push({ id: G.nid++, ...o, cond: 100, tool: 0, down: 0, why: '', pd: 0, pv: 0, lv: 1 }); this.auto(G, ['e', 'a', 'w', 'l'], 1);
  },
  has: t => Sim.G.objs.some(o => o.t === t),
  /* 主管和員工看到的問題 */
  gripe() {
    const G = Sim.G, U = this.U, r = []; if (!U) return r; const by = {}; for (const [o, t] of U.miss) (by[t] = by[t] || []).push(o); for (const t in by) r.push(['bad', by[t].length + ' 台沒接到' + UTN[t], EQ[by[t][0].t].n + '沒有' + UTN[t] + '，不能動。到「調整佈局 > 水電」接線。']);
    for (const t of ['e', 'a', 'w']) if (U.r[t] < .995) r.push(['warn', { e: '供電不夠', a: '氣壓不夠', w: '冷卻水不夠' }[t], `需要 ${Util.f(U.load[t])} ${UTU[t]}，只供應 ${Util.f(U.sup[t])}。機台變慢到 ${Math.round(U.r[t] * 100)}%，要加${EQ[SRC[t]].n}。`]);
    if (U.dark.length) r.push(['warn', U.dark.length + ' 個工作區太暗', EQ[U.dark[0].t].n + '只有 ' + Math.round(U.dark[0]._lx) + ' 流明每平方公尺，容易看錯、受傷。到「水電 > 電燈」加裝。']); return r;
  },
  f: v => v >= 20 ? Math.round(v).toLocaleString() : (Math.round(v * 10) / 10).toString()
};
Object.assign(SUGS, {
  lux: { t: '這邊太暗了，想加燈', x: '檢查刮傷要拿手電筒照，眼睛很酸，也怕看漏。', ok: () => Util.U && Util.U.dark.length > 0, c: G => Util.quote(G, ['l']) / W.ms, f: G => { Util.auto(G, ['l'], 1); return '燈裝好了，現場變亮，漏檢會變少'; }, e: '自動補足照明，人員疏失和漏檢變少', p: 3 },
  airx: { t: '氣壓一直不夠', x: '夾具夾不緊，機台常常自己停下來等氣。', r: ['op', 'tech'], ok: () => Util.U && Util.U.r.a < .97, c: () => 0, f: () => '答應了。到「佈局 > 水電」加一台空壓機，再接上氣管', go: 'edit', e: '空壓機 34 萬，要自己選位置並接管', p: 3 },
  volt: { t: '電壓不穩，機台會跳機', x: '全部機台一起開的時候，燈會閃一下，機台就慢下來。', r: ['tech'], ok: () => Util.U && Util.U.r.e < .97, c: () => 0, f: () => '答應了。到「佈局 > 水電」加一座配電盤', go: 'edit', e: '配電盤 26 萬，要自己選位置並接線', p: 3 },
  shopx: { t: '想要一間維修室', x: '工具散在各處，要修機台先找半小時的扳手。', r: ['tech'], ok: G => !Util.has('shop') && G.day > 20, c: () => 0, f: () => '答應了。到「佈局 > 員工設施」設置維修部', go: 'edit', e: '維修部 52 萬，修機台的時間少三成', p: 1.2 }
});
if (typeof module !== 'undefined') Object.assign(globalThis, { Util, SRC, UTN, UTU, UTC, UTK, LAMPC, F2 });
