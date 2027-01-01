'use strict';
/* 行政樓內部：部門座位、食堂／廁所／休息區放哪裡、舊工廠搬家。放在行政樓的設施是 G.objs 裡 f = 8 的物件，沒有座標。 */
Object.assign(EQ, { wc: { n: '廁所', w: 2, h: 2, price: 28e4, mv: 20000, kw: .2, d: '離產線越近，機台沒人顧的時間越短' } });
FAC.splice(2, 0, 'wc'); MOOD.wc = 0;
Object.assign(ROLES, { adm: { n: '行政人員', w: 38000, d: '處理人事、薪資和帳務，有人在顧，離職會少一點' }, buy: { n: '採購', w: 43000, d: '比價、議價、催貨，材料可以買得便宜一點' } });
HR.DEPT.find(d => d[0] === 'ad')[2].push('adm'); HR.DEPT.push(['pu', '採購部', ['buy'], ['採購課']]);
HR.desk = r => r === 'mgr' || r === 'sales' || r === 'adm' || r === 'buy';
const Adm = {
  T: ['cant', 'wc', 'brk'], M2: { cant: 48, wc: 16, brk: 36 }, D: [['sales', '業務部', '#62CFB6', '報價、接單、跟客戶聯絡'], ['adm', '管理部', '#7FBBFF', '人事、薪資和帳務'], ['buy', '採購部', '#F4A622', '找供應商、比價、下單']],
  get G() { return Sim.G; },
  offs: G => G.yard ? G.yard.o.filter(o => o.t === 'off') : [],
  on(G = this.G) { return !!(G && G.adm && G.adm.v && this.offs(G).length); },
  area(G = this.G) { return this.offs(G).reduce((s, o) => s + Yard.area(o, G.site), 0); },
  /* 一樓扣掉大廳和樓梯，剩下八成能放設施 */
  room(G = this.G) { return this.area(G) * .82; },
  used(G = this.G) { return G.objs.reduce((s, o) => s + (o.f === 8 ? this.M2[o.t] || 0 : 0), 0); },
  obj(G, t, fr) { return { id: G.nid++, t, x: -20, y: -20, r: 0, f: 8, cond: 100, tool: 0, down: 0, why: '', pd: 0, pv: 0, lv: 1, ...(fr ? { fr: 1 } : {}) }; },
  up: (G, t) => G.objs.some(o => o.t === t && o.f === 8), dn: (G, t) => G.objs.some(o => o.t === t && o.f !== 8),
  start(G) { G.adm = { v: 1, d: [4, 8, 4] }; if (!G.objs.some(o => o.t === 'wc')) G.objs.push(this.obj(G, 'wc', 1)); },
  init(G) {
    const a = (G.dept || []).find(d => d.id === 'ad'); if (a && !a.r.includes('adm')) a.r.push('adm'); if (G.dept && !G.dept[0].c && !G.dept.some(d => d.r.includes('buy'))) { const d = HR.DEPT.find(d => d[0] === 'pu'); G.dept.push({ id: d[0], n: d[1], r: d[2], s: d[3].slice() }); }
    for (const r of ['adm', 'buy']) if (!G.cands.some(c => c.role === r)) Sim.reCand(r); if (!G.open && !G.adm) this.start(G);
  },
  /* ---------- 座位 ---------- */
  cap(G = this.G) { return Ofc.cu(1, G) || Ofc.cu(2, G) || Ofc.cu(3, G) ? Ofc.desks() : Math.max(16, Ofc.desks()); },
  have: r => Sim.G.staff.filter(p => p.role === r).length,
  desk(r) { const G = this.G, i = this.D.findIndex(d => d[0] === r); return this.on(G) ? G.adm.d[i] : 99; },
  /* 有座位、今天有來的人；沒座位的只有一半效果 */
  work(r) { const l = Sim.G.staff.filter(p => p.role === r && Sim.here(p)), n = l.length, k = Math.min(n, this.desk(r)); return k + (n - k) * .5 + Math.min(.6, l.reduce((s, p) => s + (p.rk || 0) * .3, 0)); },
  buyK() { const n = this.on() ? this.work('buy') : 0; return 1 - (n > 0 ? .012 * Math.min(1, n) + .007 * Sim.clamp(n - 1, 0, 1) + .004 * Sim.clamp(n - 2, 0, 2) : 0); },
  hrK() { const n = this.on() ? this.work('adm') : 0; return 1 - .1 * Math.min(1, n) - .04 * Sim.clamp(n - 1, 0, 2); },
  office() { return this.on() || Sim.G.objs.some(o => o.t === 'office'); },
  /* ---------- 走路 ---------- */
  /* 從廠房走到行政樓設施：廠房裡的門口位置（公尺）和門外還要走的距離 */
  door(G) {
    const o = this.offs(G)[0]; if (!o) return null; const p = (Yard.F.ports || []).find(p => p.t === 'off' && p.cells[0]); if (p) return [p.cells[0][0] * 2 + 1, p.cells[0][1] * 2 + 1, 8];
    const h = Yard.hall(G), a = Yard.rect(o, G.site), b = Yard.rect(h, G.site), c = Yard.inHall(G, Sim.clamp((a[0] + a[2]) / 2, b[0], b[2]), Sim.clamp((a[1] + a[3]) / 2, b[1], b[3])); return [c[0] * 2, c[1] * 2, 12 + Yard.gap(o, h, G.site)];
  },
  /* 每一站走到最近一處的平均距離 */
  dist(all, t, none) {
    const G = Yard.G_, st = all.filter(o => !o.f && EQ[o.t].st !== undefined).map(o => Layout.center(o)), P = []; if (!st.length) return none; for (const o of all) { if (o.t !== t) continue; if (o.f === 8) { const d = G && this.door(G); if (d) P.push(d); } else if (o.f === 1) P.push([-1, 0, 18]); else P.push([...Layout.center(o), 0]); }
    return P.length ? Math.min(...P.map(p => p[0] < -.5 ? p[2] : st.reduce((s, c) => s + Math.hypot(p[0] - c[0], p[1] - c[1]), 0) / st.length + p[2])) : none;
  },
  min: d => d * 2 / 60,                                       // 來回幾分鐘
  /* 一天上三次廁所，比 20 公尺遠的部分算停工 */
  wcLoss: () => { const d = Sim.A && Sim.A.wc; return d === undefined ? 0 : Sim.clamp((d - 20) * 6 / 60 / 480, 0, .03); },
  cantK() { const G = Sim.G; if (this.dn(G, 'cant') || !this.up(G, 'cant')) return 1; return Math.max(.5, 1 - this.min(this.dist(G.objs, 'cant', 0)) / G.set.meal * 1.5); },
  /* ---------- 設施搬移 ---------- */
  /* 找離產線最近、不擋動線的位置 */
  spot(G, t, objs = G.objs) {
    const S = SITES[G.site], st = objs.filter(o => !o.f && EQ[o.t].st !== undefined).map(o => Layout.center(o)), l = []; for (const r of [0, 1, 2, 3]) for (let y = 0; y < S.h; y++) for (let x = 0; x < S.w; x++) { const o = { t, x, y, r }; if (Layout.canPlace(G.site, objs, o)) continue; const c = Layout.center(o); l.push([st.reduce((s, p) => s + Math.hypot(p[0] - c[0], p[1] - c[1]), 0) / Math.max(1, st.length) + r * .3, o]); }
    l.sort((a, b) => a[0] - b[0]); const A0 = Layout.analyze(G.site, objs); for (const [, o] of l.filter((_, i) => i < 24 || i % 9 === 0).slice(0, 48)) { const A = Layout.analyze(G.site, objs.concat([{ id: -7, ...o }])); if ((!A0.ok || A.ok) && A.doors.length >= A0.doors.length && A.eff < A0.eff * 1.1 + 1) return o; } return null;
  },
  now(G = this.G) { const s = {}; for (const t of this.T) s[t] = [this.dn(G, t) ? 1 : 0, this.up(G, t) ? 1 : 0]; return s; },
  /* 選好之後要做的事、費用，以及不行的原因 */
  quote(G, s) {
    const n = this.now(G), R = { c: 0, bad: '', add: [], cut: [] }, L = G.objs.slice(); let u = 0;
    for (const t of this.T) { const [h0, o0] = n[t], [h, o] = s[t], mv = h !== h0 && o !== o0 && h + o === h0 + o0; if (o) u += this.M2[t]; if (mv) R.c += G.open ? EQ[t].mv : 0; else { if (h > h0 || o > o0) R.c += EQ[t].price * ((h > h0) + (o > o0)); for (const q of G.objs) if (q.t === t && (q.f === 8 ? !o : !h)) R.c -= q.fr ? 0 : Math.round(EQ[t].price * (G.open ? .45 : 1)); } if (h > h0) R.add.push([t, 0, mv]); if (o > o0) R.add.push([t, 8, mv]); if (h < h0) R.cut.push([t, 0, mv]); if (o < o0) R.cut.push([t, 8, mv]); }
    if (!s.wc[0] && !s.wc[1]) R.bad = '至少要有一處廁所'; else if (u > this.room(G)) R.bad = `行政樓 1 樓只能放 ${Math.floor(this.room(G))} 平方公尺，這樣要 ${u}。把其中一項放廠房，或把行政樓蓋大`;
    if (!R.bad) for (const a of R.add) if (!a[1]) { const L2 = L.filter(q => !R.cut.some(c => c[0] === q.t && (c[1] === 8) === (q.f === 8))), o = this.spot(G, a[0], L2); if (!o) { R.bad = '廠房裡沒有位置放' + EQ[a[0]].n + '，先挪出 ' + EQ[a[0]].w * 2 + ' × ' + EQ[a[0]].h * 2 + ' 公尺'; break; } a[3] = o; L.push({ id: -9, ...o }); }
    if (!R.bad && R.c > G.cash) R.bad = '公司帳戶的錢不夠'; return R;
  },
  apply(G, R) {
    for (const [t, f, mv] of R.cut) { const l = G.objs.filter(o => o.t === t && (o.f === 8) === (f === 8)); if (!mv) for (const o of l) if (!o.fr) G.equipV -= EQ[t].price; G.objs = G.objs.filter(o => !l.includes(o)); }
    for (const [t, f, mv, p] of R.add) { const o = this.obj(G, t); if (!f) { Object.assign(o, p); delete o.f; } G.objs.push(o); if (!mv) G.equipV += EQ[t].price; } G.cash -= R.c; if (G.open && R.c > 0 && R.add.every(a => a[2])) G.m.evt += R.c; Sim.relayout();
  },
  /* ---------- 舊工廠搬家 ---------- */
  plan(G) {
    const off = this.offs(G)[0], l = G.objs.filter(o => o.t === 'office'), m2 = l.filter(o => !o.f).length * 36; if (off) return { off, l, m2 }; const h = Yard.hall(G), a = Yard.rect(h, G.site);
    for (const [w, d] of [[3, 3], [2, 3], [3, 2], [2, 2]]) { const s = Yard.free(G, { t: 'off', w, h: d }, [(a[0] + a[2]) / 2, a[1]]); if (s) return { nw: { t: 'off', ...s, w, h: d, fr: w * d }, l, m2 }; } return { none: 1, l, m2 };
  },
  move(G) { const P = this.plan(G); if (P.none) return 0; if (P.nw) { G.yard.o.push({ id: G.yard.nid++, ...P.nw }); Yard.calc(G); } G.objs = G.objs.filter(o => o.t !== 'office'); this.start(G); Sim.relayout(); return 1; }
};
if (typeof module !== 'undefined') Object.assign(globalThis, { Adm });
