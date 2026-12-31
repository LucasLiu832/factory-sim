'use strict';
/* 組織：部 → 課 → 組 → 班。G.dept = [{ id, n, c: [{ id, n, w, st }] }]；每個人用 p.u 記自己在哪一課。r、s 是給舊畫面用的職務和名稱清單 */
const WK = {
  op: { n: '操作機台', r: ['op'], x: '機台沒有人操作，產線會停下來。' }, tech: { n: '修機台、保養', r: ['tech'], x: '機台壞了會沒有人修，只能請外面的廠商，每次約 1.8 萬元，還要等。' },
  in: { n: '進料、管原料倉庫', r: ['logi'], x: '進貨沒有專人管，叫料會慢一天發現。' }, out: { n: '出貨、管成品倉庫', r: ['logi'], x: '出貨沒有專人排車，每天少出一車。' },
  hr: { n: '招募、薪資、訓練', r: ['adm'], x: '沒有人辦招募和訓練，每天只能找一個新人。' }, acc: { n: '帳務、收付款', r: ['adm'], x: '沒有人催款，客戶會比較晚付錢。' },
  fac: { n: '電燈水電、清潔、食堂', r: ['clean', 'cook', 'nurse'], x: '電燈壞了沒人修，消防設備沒人檢查。' }, sales: { n: '報價、接單', r: ['sales'], x: '沒有人找訂單，詢價會變少。' }, buy: { n: '比價、下單', r: ['buy'], x: '沒有人比價，材料會買得比較貴。' },
  iqc: { n: '檢查進來的原料', r: ['qa'], x: '不良的原料比較容易混進來。' }, ipqc: { n: '生產中抽查', r: ['qa'], x: '做到一半出錯，比較晚才發現。' }, fqc: { n: '出貨前檢查成品', r: ['qa'], x: '不良品比較容易流到客戶手上。' }, cs: { n: '處理客戶反映的問題', r: ['qa'], x: '客訴沒有人追，客戶的信任掉得比較快。' }
};
HR.DEPT = [
  ['mfg', '製造部', [['一課', 'op', 0], ['二課', 'op', 1], ['維修課', 'tech']]], ['wh', '倉儲部', [['進料課', 'in'], ['出貨課', 'out']]],
  ['ad', '行政部', [['人事課', 'hr'], ['財務課', 'acc'], ['廠務課', 'fac'], ['業務課', 'sales'], ['採購課', 'buy']]], ['qa', '品質部', [['進料檢', 'iqc'], ['製程檢驗', 'ipqc'], ['成品檢驗', 'fqc'], ['客戶端', 'cs']]]
];
/* 每一種職務的升遷路線：[職稱, 說明, 職級]。職級 1 班長、2 組長、3 課長、4 部長 */
HR.LAD = {
  op: [['班長', HR.RANK[1].d, 1], ['組長', HR.RANK[2].d, 2], ['課長', HR.RANK[3].d, 3], ['製造部長', HR.RANK[4].d, 4]],
  qa: [['品管班長', '自己也檢驗，同時帶一班品管', 1], ['品管組長', '不顧檢驗台，專心帶兩三個班', 2], ['品保課長', '管檢驗標準和客訴處理', 3], ['品質部長', '管整個品質部', 4]],
  tech: [['維修班長', '自己也修機台，同時帶一班技師', 1], ['維修組長', '安排保養和搶修的順序', 2], ['維修課長', '管全廠機台的保養和備品', 3]],
  logi: [['倉管班長', '自己也搬運，同時帶一班人', 1], ['倉管組長', '安排進出貨和堆高機的順序', 2], ['倉管課長', '管倉庫、庫存和搬運', 3], ['倉儲部長', '管整個倉儲部', 4]],
  sales: [['業務組長', '帶業務報價和跟單，議價成功率較高', 2], ['業務課長', '管重要客戶和價格', 3]], buy: [['採購組長', '帶採購比價，材料可以再便宜一點', 2], ['採購課長', '管供應商和採購合約', 3]],
  adm: [['行政組長', '帶人事、薪資和帳務，離職會再少一點', 2], ['行政課長', '管一個課的事務', 3], ['行政部長', '管整個行政部', 4]],
  clean: [['清潔班長', '自己也打掃，同時分配每一區誰負責', 1], ['廠務組長', '安排清潔、換燈和水電巡查', 2], ['廠務課長', '管電燈、水電、清潔、守衛和消防', 3]], cook: [['廚師長', '開菜單、管食材和廚房衛生，可以多做 30 份餐', 1]], nurse: [['護理長', '管醫護室、健康檢查和急救訓練，受傷的人復原更快', 1]]
};
/* 職級：0 員工、1 班長、2 組長、3 課長、4 部長、5 廠長 */
HR.lv = p => p.role === 'mgr' ? 5 : p.rk ? (HR.LAD[p.role] || [])[Math.min(p.rk, HR.top(p.role)) - 1]?.[2] || 0 : 0;
CO.rkOf = HR.lv; CO.dept = p => p.role === 'op' ? 'mfg' : p.role === 'tech' ? 'mt' : p.role === 'logi' ? 'wh' : p.role === 'qa' ? 'qa' : 'ad';
HR.depts = () => { let id = 1; const v = foam => foam ? [[2, 4], [0, 1]] : [[0, 1], [2, 4]]; return HR.DEPT.map(([k, n, c]) => ({ id: k, n, r: [], s: [], c: c.map(([n, w, g]) => ({ id: id++, n, w, ...(w === 'op' ? { st: v(W && W.k === 'foam')[g] } : {}) })) })).map(d => { d.r = [...new Set(d.c.flatMap(c => WK[c.w].r))]; d.s = d.c.map(c => c.n); return d; }); };
const Org = {
  get G() { return Sim.G; },
  sync(G = this.G) { for (const d of G.dept) { d.r = [...new Set(d.c.flatMap(c => WK[c.w].r))]; if (d.id === 'ad') d.r.push('mgr'); d.s = d.c.map(c => c.n); } this.m = null; },
  init(G) {
    if (!G.dept || !G.dept[0] || !G.dept[0].c) { const old = G.dept || []; G.dept = HR.depts(); for (const d of G.dept) { const o = old.find(o => o.id === d.id); if (o && !['製造部', '品管部', '品質部', '倉儲部', '管理部'].includes(o.n)) d.n = o.n; } const o = old.find(o => o.id === 'mfg'); if (o && o.s && o.s.length > 1 && (o.s[0] !== '一課' || o.s[1] !== '二課')) { G.dept[0].c[0].n = o.s[0]; G.dept[0].c[1].n = o.s[1]; } }
    G.onid = Math.max(20, G.onid || 0, ...G.dept.flatMap(d => d.c.map(c => c.id + 1))); for (const p of G.staff) if (p.rk > HR.top(p.role)) p.rk = HR.top(p.role); this.sync(G); this.fix(G);
  },
  all(G = this.G) { return G.dept.flatMap(d => d.c); }, unit(id, G = this.G) { for (const d of G.dept) { const c = d.c.find(c => c.id === id); if (c) return { d, c }; } return null; }, of(p, G) { return this.unit(p.u, G); },
  has(w, G = this.G) { return !G || !G.dept || !G.dept[0] || !G.dept[0].c || this.all(G).some(c => c.w === w); },
  can: (c, r) => WK[c.w].r.includes(r),
  /* 沒有單位、或單位不收這個職務的人，放到最缺人的那一課 */
  fix(G = this.G) {
    const U = this.all(G), ids = new Map(U.map(c => [c.id, c])), n = {}; for (const p of G.staff) { const c = ids.get(p.u); if (c && this.can(c, p.role)) n[p.u] = (n[p.u] || 0) + 1; else p.u = 0; } const dm = c => c.w === 'op' && c.st ? Math.max(1, (G.objs || []).reduce((s, o) => s + (EQ[o.t].ops && c.st.includes(EQ[o.t].st) ? EQ[o.t].ops.length : 0), 0)) : 1;
    const D = new Map(U.map(c => [c.id, dm(c)])); for (const p of G.staff) { if (p.u || p.role === 'mgr') continue; const L = U.filter(c => this.can(c, p.role)); if (!L.length) continue; const b = L.sort((a, b) => (n[a.id] || 0) / D.get(a.id) - (n[b.id] || 0) / D.get(b.id))[0]; p.u = b.id; n[b.id] = (n[b.id] || 0) + 1; }
  },
  ppl(c, G = this.G) { return G.staff.filter(p => p.u === c.id); }, count(d, G = this.G) { const s = new Set(d.c.map(c => c.id)); return G.staff.filter(p => s.has(p.u)).length; },
  chief(d, G = this.G) { const s = new Set(d.c.map(c => c.id)); return G.staff.find(p => s.has(p.u) && HR.lv(p) === 4) || null; }, head(c, G = this.G) { return G.staff.filter(p => p.u === c.id && HR.lv(p) === 3).sort((a, b) => b.sk - a.sk)[0] || null; },
  /* 職稱加上單位：一課長、維修課長、製造部長 */
  title(p) { const v = HR.lv(p), u = this.of(p); if (!u) return HR.title(p); return v === 4 ? u.d.n + '長' : v === 3 ? (/課$/.test(u.c.n) ? u.c.n + '長' : u.c.n + '課長') : HR.title(p); },
  where(p) { const u = this.of(p); return u ? u.d.n + (HR.lv(p) === 4 ? '' : u.c.n) : '廠長室'; },
  /* 一課裡面：課長 → 組長 → 班長 → 組員。班長帶不完的人直接跟組長 */
  tree(c) {
    const P = this.ppl(c), h = this.head(c), g = P.filter(p => HR.lv(p) === 2), s = P.filter(p => HR.lv(p) === 1), m = P.filter(p => !HR.lv(p)), ns = Math.max(s.length, Math.ceil(m.length / 14), 0), sq = Array.from({ length: ns }, (_, i) => ({ p: s[i] || null, m: [] })); m.forEach((p, i) => ns && sq[i % ns].m.push(p));
    const ng = Math.max(g.length, ns > 4 ? Math.ceil(ns / 4) : 0), gr = Array.from({ length: ng }, (_, i) => ({ p: g[i] || null, s: [] })); if (ng) sq.forEach((q, i) => gr[i % ng].s.push(q)); return { h, x: P.filter(p => HR.lv(p) === 3 && p !== h), g: gr, s: ng ? [] : sq, n: P.length };
  },
  /* 這個人的主管 */
  sup(p, G = this.G) { const v = HR.lv(p), u = this.of(p, G), m = G.staff.find(q => q.role === 'mgr'); if (v === 5 || !u) return null; if (v === 4) return m || null; const hd = this.chief(u.d, G); if (v === 3) return hd || m || null; return this.head(u.c, G) || hd || m || null; },
  add(d, n, w) { const c = { id: this.G.onid++, n, w, ...(w === 'op' ? { st: [0, 1, 2, 4] } : {}) }; d.c.push(c); this.sync(); return c; }, addD(n) { const d = { id: 'd' + this.G.onid++, n, c: [], r: [], s: [] }; this.G.dept.push(d); this.sync(); return d; },
  last(c) { return this.all().filter(x => x.w === c.w).length < 2; },
  /* 刪掉一個課：人調到別課；工作不一樣，要重新學，熟練度少一成五 */
  del(c, to) { const G = this.G, L = this.ppl(c), T = to.map(id => this.unit(id).c); L.forEach((p, i) => { const t = T[i % T.length], r = WK[t.w].r; p.u = t.id; if (!r.includes(p.role)) { p.role = r[0]; p.rk = 0; p.sk = Math.max(.6, p.sk * .85); p.mo = Math.max(0, p.mo - 8); p.fix = ''; } }); for (const d of G.dept) d.c = d.c.filter(x => x !== c); this.sync(); this.fix(); Sim.assign(); },
  /* 開工時先排好幹部。課長、部長不顧機台 */
  lead(G) {
    this.sync(G); this.fix(G); const up = (p, v) => { const k = (HR.LAD[p.role] || []).findIndex(x => x[2] === v); if (k < 0) return 0; p.rk = k + 1; p.w = Math.max(p.w, HR.pay(p)); p.sk = Math.min(1.2, p.sk + v * .02); return 1; }, best = (L, s = {}) => L.filter(p => !p.rk).sort((a, b) => b.sk * b.mo - a.sk * a.mo)[0];
    for (const c of this.all(G)) { const L = this.ppl(c, G), n = L.length, big = n >= 6 || c.w === 'tech' && n > 1 || c.w === 'in'; if (big) { const p = best(L); if (p) up(p, 3); } if (n > 44) for (let i = 0; i < Math.round(n / 48); i++) { const p = best(L); if (p) up(p, 2); } for (let i = 0; i < Math.round((n - 1) / 14); i++) { const p = best(L); if (p && WK[c.w].r[0] !== 'adm') up(p, 1); } }
    if (G.staff.length > 90) for (const d of G.dept) { const s = new Set(d.c.map(c => c.id)), p = best(G.staff.filter(p => s.has(p.u) && (HR.LAD[p.role] || []).some(x => x[2] === 4))); if (p) up(p, 4); }
  }
};
HR.top = r => r === 'mgr' ? 0 : HR.LAD[r] ? HR.LAD[r].length : 4;
if (typeof module !== 'undefined') Object.assign(globalThis, { WK, Org });
