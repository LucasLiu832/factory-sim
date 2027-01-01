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
    const U = this.all(G), ids = new Map(U.map(c => [c.id, c])), n = {}; for (const p of G.staff) { const c = ids.get(p.u); if (c && this.can(c, p.role)) n[p.u] = (n[p.u] || 0) + 1; else p.u = 0; } const dm = c => c.w === 'op' && c.st ? Math.max(1, (G.objs || []).reduce((s, o) => s + (MS.ops(o) && c.st.includes(EQ[o.t].st) ? MS.ops(o).length : o.t === 'imm' && c.st.includes(0) && Crew.on(G) ? 1 : 0), 0)) : 1;
    const D = new Map(U.map(c => [c.id, dm(c)])); for (const p of G.staff) { if (p.u || p.role === 'mgr') continue; const L = U.filter(c => this.can(c, p.role)); if (!L.length) continue; const b = L.sort((a, b) => (n[a.id] || 0) / D.get(a.id) - (n[b.id] || 0) / D.get(b.id))[0]; p.u = b.id; n[b.id] = (n[b.id] || 0) + 1; }
  },
  ppl(c, G = this.G) { return G.staff.filter(p => p.u === c.id); }, count(d, G = this.G) { const s = new Set(d.c.map(c => c.id)); return G.staff.filter(p => s.has(p.u)).length; },
  chief(d, G = this.G) { const s = new Set(d.c.map(c => c.id)); return G.staff.find(p => s.has(p.u) && HR.lv(p) === 4) || null; }, head(c, G = this.G) { if (Crew.on(G) && Crew.R4.includes(WK[c.w].r[0])) return Crew.head(c, G); return G.staff.filter(p => p.u === c.id && HR.lv(p) === 3).sort((a, b) => b.sk - a.sk)[0] || null; },
  /* 職稱加上單位：一課長、維修課長、製造部長 */
  title(p) { const v = HR.lv(p), u = this.of(p), tn = u && u.c.g && v && v < 3 && Team.name(u.c, p); if (tn) return tn; if (u && v < 4 && Crew.on(this.G)) { const t = Crew.title(p, u, v); if (t) return t; } if (!u) return HR.title(p); return v === 4 ? u.d.n + '長' : v === 3 ? (/課$/.test(u.c.n) ? u.c.n + '長' : u.c.n + '課長') : HR.title(p); },
  where(p) { const u = this.of(p); return u ? u.d.n + (HR.lv(p) === 4 ? '' : u.c.n) : '廠長室'; },
  /* 一課裡面：課長 → 組長 → 班長 → 組員。班長帶不完的人直接跟組長 */
  tree(c) {
    if (Crew.on(this.G) && Crew.R4.includes(WK[c.w].r[0])) return Crew.tree(c, this.G);
    if (c.g) return Team.tree(c, this.G);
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
    this.sync(G); this.fix(G); if (Crew.on(G)) return Crew.fit(G, 999); const up = (p, v) => { const k = (HR.LAD[p.role] || []).findIndex(x => x[2] === v); if (k < 0) return 0; p.rk = k + 1; p.w = Math.max(p.w, HR.pay(p)); p.sk = Math.min(1.2, p.sk + v * .02); return 1; }, best = (L, s = {}) => L.filter(p => !p.rk).sort((a, b) => b.sk * b.mo - a.sk * a.mo)[0];
    for (const c of this.all(G)) { const L = this.ppl(c, G), n = L.length, big = n >= 6 || c.w === 'tech' && n > 1 || c.w === 'in'; if (big) { const p = best(L); if (p) up(p, 3); } if (n > 44) for (let i = 0; i < Math.round(n / 48); i++) { const p = best(L); if (p) up(p, 2); } for (let i = 0; i < Math.round((n - 1) / 14); i++) { const p = best(L); if (p && WK[c.w].r[0] !== 'adm') up(p, 1); } }
    if (G.staff.length > 90) for (const d of G.dept) { const s = new Set(d.c.map(c => c.id)), p = best(G.staff.filter(p => s.has(p.u) && (HR.LAD[p.role] || []).some(x => x[2] === 4))); if (p) up(p, 4); }
  }
};
/* 玩家自己排的組和班。c.g = [{ id, n, k 班別, sc 機台, x 直屬課長, s: [{ id, n }] }]；c.gk 是已經自己排過的班別。人用 p.gb 記自己在哪一組或哪一班 */
const Team = {
  lv: (c, v) => WK[c.w].r.some(r => (HR.LAD[r] || []).some(x => x[2] === v)),
  L: n => n + '長', num: '一二三四五六七八九十',
  seat(c, p) { for (const q of c.g || []) { if (q.id === p.gb) return { q }; const s = q.s.find(s => s.id === p.gb); if (s) return { q, s }; } return null; },
  name(c, p) { const x = this.seat(c, p), v = HR.lv(p); return x && (v === 2 && !x.s ? this.L(x.q.n) : v === 1 && x.s ? this.L(x.s.n) : ''); },
  /* 第一次改的時候，把現在的樣子記下來 */
  own(c, G = Sim.G, t = null) {
    if (c.g) return c.g; t = t || Org.tree(c); const cr = Crew.on(G) && Crew.R4.includes(WK[c.w].r[0]), nid = () => G.onid++, used = {}, nm = (n, tot) => { used[n] = (used[n] || 0) + 1; return tot[n] > 1 ? n.replace(/班$/, '') + (this.num[used[n] - 1] || used[n]) + '班' : n; }, out = [];
    if (!cr) { const sq = (s, i) => { const x = { id: nid(), n: `第${this.num[i] || i + 1}班` }; s.id = x.id; if (s.p) s.p.gb = x.id; return x; }; let i = 0; for (const [j, q] of t.g.entries()) { const x = { id: nid(), n: `第${this.num[j] || j + 1}組`, s: [] }; q.id = x.id; if (q.p) q.p.gb = x.id; x.s = q.s.map(s => sq(s, i++)); out.push(x); } if (t.s.length) out.push({ id: nid(), n: '', x: 1, s: t.s.filter(s => s.p || s.m.length > 7).map(s => sq(s, i++)) }); }
    else if (!(c.w === 'in' && Org.all(G).some(o => o.w === 'out'))) for (const q of t.g) { const L = q.s.filter(s => s.v), tot = {}; if (!q.v && !L.length) continue; for (const s of L) { const n = s.n.replace(/長$/, ''); tot[n] = (tot[n] || 0) + 1; } const x = { id: nid(), n: q.v ? q.n.replace(/長$/, '') : '', k: q.k, sc: q.sc || (q.v ? '' : (L[0] || {}).sc || ''), ...(q.v ? {} : { x: 1 }), s: [] }; q.id = x.id; if (q.p) q.p.gb = x.id; x.s = L.map(s => { const y = { id: nid(), n: nm(s.n.replace(/長$/, ''), tot) }; s.id = y.id; if (s.p) s.p.gb = y.id; return y; }); out.push(x); }
    c.g = out; c.gk = [0, 1, 2, 3]; if (cr) c.gk = Array.from({ length: Crew.S(G) }, (_, k) => k); return c.g;
  },
  /* 把幹部和組員放進組和班 */
  fillin(Q, ld, m, sc, loose) {
    const A = Q.map(q => ({ p: null, n: q.x ? '' : this.L(q.n), nm: q.n, id: q.id, k: q.k, sc: q.sc, v: q.x ? 0 : 1, s: q.s.map(s => ({ p: null, n: this.L(s.n), nm: s.n, id: s.id, k: q.k, sc: q.sc, m: [], v: loose ? 1 : 2 })) })), S = A.flatMap(q => q.s), F = new Set(ld), sit = (L, v) => { for (const x of L) for (const p of F) if (HR.lv(p) === v && p.gb === x.id) { x.p = p; F.delete(p); break; } for (const t of [(p, x) => (p.sc || '') === (x.sc || ''), () => true]) for (const x of L) if (!x.p) for (const p of F) if (HR.lv(p) === v && t(p, x)) { x.p = p; p.gb = x.id; F.delete(p); break; } };
    sit(A.filter(q => q.v), 2); sit(S, 1); for (const s of S) if (s.v === 2) s.v = s.p ? 1 : 0;
    const R = [...F]; if ((m.length || R.length) && !S.length) { const b = { p: null, n: '組員', m: [], v: 0 }; if (!A.length) A.push({ p: null, n: '直屬課長', nm: '', s: [], v: 0 }); A[0].s.push(b); S.push(b); } const at = new Map(S.map(s => [s.id, s])), L = m.slice(), rest = []; for (const p of L) { const s = p.gb && at.get(p.gb); s ? s.m.push(p) : rest.push(p); } for (const p of R) S[0].m.push(p);
    for (const p of rest) { const t = sc(p), Z0 = S.filter(s => !s.sc || s.sc === t), Z = Z0.length ? Z0 : S; Z.reduce((a, b) => b.m.length < a.m.length ? b : a).m.push(p); } return A.filter(q => q.v || q.s.length);
  },
  shift(c, k, ld, m, G, t) { const at = new Map(G.objs.map(o => [o.id, o.t])), Q = c.g.filter(q => q.k === k); if (!Q.length && !m.length && !ld.length) return []; const A = this.fillin(Q, ld, m, p => at.get(p.at), 1); for (const q of A) if (!q.v && !q.nm) q.n = t || '日班'; return A; },
  tree(c, G) {
    const P = Org.ppl(c, G), h = Org.head(c, G), A = this.fillin(c.g, P.filter(p => HR.lv(p) === 1 || HR.lv(p) === 2), P.filter(p => !HR.lv(p)), () => '', this.lv(c, 1)), one = A.every(q => !q.v); for (const q of A) if (!q.n) q.n = '直屬課長';
    return { h, x: P.filter(p => HR.lv(p) === 3 && p !== h), g: one ? [] : A, s: one ? A.flatMap(q => q.s) : [], n: P.length };
  },
  sync(G = Sim.G) { for (const c of Org.all(G)) if (c.g) Org.tree(c); },
  addG(c, n, k, sc) { const G = Sim.G; this.own(c); const q = { id: G.onid++, n, k, sc, s: [] }; c.g.push(q); if (c.gk && !c.gk.includes(k)) c.gk.push(k); return q; },
  addS(c, gid, n) { this.own(c); const q = c.g.find(q => q.id === gid), s = { id: Sim.G.onid++, n }; q.s.push(s); return s; },
  down(p) { p.rk = 0; p.gb = 0; p.sc = ''; },
  delS(c, sid) { const q = c.g.find(q => q.s.some(s => s.id === sid)), ld = Sim.G.staff.find(p => p.gb === sid && HR.lv(p) === 1); q.s = q.s.filter(s => s.id !== sid); for (const p of Sim.G.staff) if (p.gb === sid) { p.gb = 0; } if (ld) this.down(ld); if (q.x && !q.s.length) c.g = c.g.filter(x => x !== q); this.done(); },
  delG(c, gid) { const q = c.g.find(q => q.id === gid), ld = Sim.G.staff.find(p => p.gb === gid && HR.lv(p) === 2), o = c.g.find(x => x !== q && !x.x && x.k === q.k && (x.sc || '') === (q.sc || '')) || c.g.find(x => x !== q && x.x && x.k === q.k && (x.sc || '') === (q.sc || '')); if (ld) this.down(ld); if (o) { o.s.push(...q.s); c.g = c.g.filter(x => x !== q); } else if (q.s.length) { q.x = 1; q.n = ''; } else c.g = c.g.filter(x => x !== q); this.done(); },
  /* 從別班調人過來 */
  move(c, from, to, n) { const G = Sim.G, L = Org.tree(c), A = (L.g.length ? L.g.flatMap(q => q.s) : L.s), a = A.find(s => s.id === from), b = A.find(s => s.id === to); if (!a || !b) return 0; const P = a.m.filter(p => !HR.lv(p)).slice(0, n); for (const p of b.m) p.gb = p.gb || to; for (const s of A) if (s.id) for (const p of s.m) p.gb = s.id; for (const p of P) { p.gb = to; if (b.k !== undefined && b.k !== a.k) { if (G.att && Att.R()) p.cr = b.k; else p.sh = b.k; p.hold = 1; } } this.done(); return P.length; },
  done() { const G = Sim.G; if (Crew.on(G)) Crew.fit(G); this.sync(G); Sim.assign(); }
};
/* 泡沫廠的編制。製造、維修、倉儲各一位課長管三班；每一班的組長、班長、作業員照機台數排。進料、進貨、客戶端只上日班 */
const Crew = {
  R4: ['op', 'tech', 'logi', 'qa'], DAY: ['in', 'iqc', 'cs'], PUSH: .3, SC: { weld: '成型', saw: '片機', imm: '注塑' },
  on: G => !!(G && W && W.k === 'foam' && W.v > 1),
  S: G => typeof Att !== 'undefined' && Sim.G === G && G.att && Att.R() ? Att.rota(Att.R()).K : G.set.shift,
  sh(p, G = Sim.G) { const S = this.S(G); return G.att && Att.R() ? p.cr || 0 : Math.max(0, Math.min(p.sh || 0, S - 1)); },
  day(p) { const u = this.on(Sim.G) && Org.of(p); return !!u && this.DAY.includes(u.c.w); },
  nm: (k, G = Sim.G) => G.att && Att.R() ? ['甲班', '乙班', '丙班', '丁班'][k] || `第 ${k + 1} 班` : G.set.shift > 1 || k ? HR.sft(k).n : '',
  /* 每個崗位：職務、課、職級、班別、組別、人數 */
  posts(G = Sim.G, raw = 0) {
    const U = Org.all(G), R = G.att && Att.R(), per = R ? Att.rota(R).per : 1, f = w => U.find(c => c.w === w), ops = U.filter(c => c.w === 'op'), by = st => ops.find(c => c.st && c.st.includes(st)) || ops[0], n = t => G.objs.filter(o => o.t === t).length, L = [], S = this.S(G), m = { weld: n('weld'), saw: n('saw'), imm: n('imm') };
    const V = !raw && G.vv, cut = (r, k) => V && V[r] && V[r][k] || 0; const add = (r, c, lv, sh, k, sc = '') => { if ((lv === 1 || lv === 2) && c && c.g && c.gk.includes(sh)) return; if (c && k > 0) L.push({ r, u: c.id, w: c.w, lv, sh, c: Math.ceil(k / (lv < 3 && !this.DAY.includes(c.w) ? per : 1)) - (sc === 'weld' && !lv ? cut('op', sh) : c.w === 'fqc' && !lv ? cut('qa', sh) : 0), sc }); }, A = by(2), B = by(0), N = ops.find(c => c !== A && c !== B) || B, TK = U.filter(c => c.w === 'tech'), T = TK[0], TS = k => TK[k % TK.length], I = f('in'), O = f('out') || I, Q = w => f(w) || (w === 'fqc' ? U.find(c => WK[c.w].r[0] === 'qa') : null);
    add('op', A, 3, 0, 1); add('tech', T, 3, 0, 1); add('logi', I || O, 3, 0, 1); add('logi', I, 0, 0, 3); add('qa', Q('iqc'), 0, 0, 2); add('qa', Q('cs'), 0, 0, 2);
    for (let k = 0; k < S; k++) {
      if (m.weld) { add('op', A, 2, k, 1, 'weld'); add('op', A, 1, k, 2, 'weld'); add('op', A, 0, k, m.weld * 4, 'weld'); } if (m.imm) { add('op', N, 2, k, 1, 'imm'); add('op', N, 1, k, 2, 'imm'); add('op', N, 0, k, m.imm, 'imm'); } if (m.saw) { add('op', B, 1, k, 2, 'saw'); add('op', B, 0, k, m.saw, 'saw'); }
      add('tech', TS(k), 2, k, 1); add('tech', TS(k), 1, k, 1); add('tech', TS(k), 0, k, 2); add('logi', O, 2, k, 1); add('logi', O, 1, k, 1); add('logi', O, 0, k, 3); add('qa', Q('ipqc'), 0, k, Math.ceil((m.weld + m.saw + m.imm) / 5)); add('qa', Q('fqc'), 0, k, m.weld + m.imm);
    }
    /* 玩家自己排的組和班：每一組一位組長，每一班一位班長 */
    for (const c of U) if (c.g && this.R4.includes(WK[c.w].r[0])) for (const q of c.g) if (q.k < S) { const b = { r: WK[c.w].r[0], u: c.id, w: c.w, sh: q.k, c: 1, sc: q.sc }; if (!q.x) L.push({ ...b, lv: 2 }); for (const s of q.s) L.push({ ...b, lv: 1 }); } return L;
  },
  /* 成品檢才站檢驗台 */
  table(p) { if (p.role !== 'qa' || !this.on(Sim.G)) return true; const u = Org.of(p); return !u || u.c.w === 'fqc' || !Org.has('fqc'); },
  ppl: (G, r) => G.staff.filter(p => p.role === r && p.rk !== 4),
  tot(G = Sim.G) { const t = {}; for (const r of this.R4) t[r] = 0; for (const x of this.posts(G)) t[x.r] += x.c; return t; },
  /* 把人排到崗位上。up：最多升幾位；hard：多出來的幹部改回作業員，薪水不變 */
  fit(G = Sim.G, up = 0, hard = 0) {
    const P = this.posts(G), set = (p, x) => { const R = G.att && Att.R(); if (R) p.cr = x.sh; else if (p.sh !== x.sh) p.sh = x.sh; const c = Org.unit(p.u, G); if (p.u !== x.u && !(c && WK[c.c.w].r[0] === x.r && !P.some(q => q.u === p.u))) p.u = x.u; p.sc = x.lv ? x.sc : ''; };
    for (const r of this.R4) {
      const L = this.ppl(G, r), F = new Set(L), take = (x, t) => { for (const p of F) if (t(p)) { F.delete(p); set(p, x); return p; } return null; }, W0 = P.filter(x => x.r === r && !x.lv), nw = W0.reduce((s, x) => s + x.c, 0), loose = p => !p.hold; let w0 = L.filter(p => !p.rk).length;
      for (const lv of [3, 2, 1]) {
        let Q = P.filter(x => x.r === r && x.lv === lv).flatMap(x => Array.from({ length: x.c }, () => x)); const run = t => { Q = Q.filter(x => !take(x, p => p.rk === lv && t(p, x))); };
        run((p, x) => this.sh(p, G) === x.sh && p.u === x.u && p.sc === x.sc); run((p, x) => this.sh(p, G) === x.sh && loose(p)); run(loose); if (hard) Q = Q.filter(x => { const p = take(x, p => p.rk > lv); if (p) p.rk = lv; return !p; });
        for (const x of Q) { if (up < 1 || up < 99 && w0 <= nw * .6) break; const c = [...F].filter(p => (p.rk || 0) < lv && (up > 99 || Sim.here(p))).sort((a, b) => (this.sh(b, G) === x.sh) - (this.sh(a, G) === x.sh) || (b.rk || 0) - (a.rk || 0) || b.sk * b.mo - a.sk * a.mo)[0]; if (!c) break; if (!c.rk) w0--; F.delete(c); c.rk = lv; c.w = Math.max(c.w, HR.pay(c)); c.mo = Math.min(100, c.mo + 8); set(c, x); up--; }
      }
      if (hard) for (const p of F) if (p.rk) { p.rk = 0; p.sc = ''; } for (const p of [...F]) if (p.rk) F.delete(p);
      const own = W0.map(x => ({ x, n: x.c })), fill = t => { for (const o of own) while (o.n > 0 && take(o.x, p => t(p, o.x))) o.n--; }; fill((p, x) => this.sh(p, G) === x.sh && p.u === x.u); fill((p, x) => this.sh(p, G) === x.sh && (loose(p) || !P.some(q => q.u === p.u))); fill(loose);
    } this.v = (this.v || 0) + 1;
  },
  /* 某一班還缺幾個人，機台才開得滿 */
  gap(k, G = Sim.G) { const P = this.posts(G).filter(x => x.sh === k && !x.lv), c = (r, f) => G.staff.filter(p => p.role === r && f(p) && this.sh(p, G) === k).length, a = P.filter(x => x.r === 'op').reduce((s, x) => s + x.c, 0), b = P.filter(x => x.w === 'fqc').reduce((s, x) => s + x.c, 0); return Math.max(0, a - c('op', p => (p.rk || 0) < 2)) + Math.max(0, Math.min(b, G.objs.filter(o => o.t === 'qc').length) - c('qa', p => this.table(p))); },
  make(G, r, n, k = 0) { const a = []; for (let i = 0; i < n && G.staff.length < Sim.staffCap(); i++) { const p = Sim.person(r); p.sh = k; G.staff.push(p); a.push(p); } return a; },
  /* 整班招募：補齊這一班所有崗位 */
  hire(k, G = Sim.G) { this.fit(G, 999); let n = 0; const P = this.posts(G); for (const r of this.R4) { const q = P.filter(x => x.r === r && x.sh === k).reduce((s, x) => s + x.c, 0) - this.ppl(G, r).filter(p => this.sh(p, G) === k).length; n += this.make(G, r, q, k).length; } Org.fix(G); this.fit(G, 999); return n; },
  /* 新工廠開工時的人 */
  start(G) {
    G.staff = []; G.crw = 1; const t = this.tot(G), s = SITES[G.site].tier || G.site, z = { s: 1, m: 3, l: 6, xl: 10 }[s] || 1; for (const r of this.R4) for (let i = 0; i < t[r]; i++) G.staff.push(Sim.person(r)); const mk = (r, n) => { for (let i = 0; i < n; i++) G.staff.push(Sim.person(r)); };
    mk('sales', Sim.salesN()); mk('mgr', 1); mk('adm', Math.round(1 + z * .7) + 1); mk('buy', Math.max(1, Math.round(z / 3))); mk('clean', Ops.need()); this.done(G);
  },
  done(G) { Org.sync(G); Org.fix(G); for (const p of G.staff) if (this.R4.includes(p.role)) p.rk = 0; this.fit(G, 999); const f = G.objs.filter(o => o.t === 'fork').length + 1, L = G.staff.filter(p => p.role === 'logi'); for (let k = 0; k < this.S(G); k++) L.filter(p => p.sh === k && p.rk < 2).slice(0, f).forEach(p => { p.fk = 1; }); let a = Math.max(1, Math.floor(G.staff.length / 50)) - G.staff.filter(p => p.aid).length; for (const p of G.staff) if (a > 0 && p.rk && !p.aid) { p.aid = 1; a--; } },
  /* 照編制要加誰、減誰。多的作業員先轉去缺人的課 */
  plan(G = Sim.G) { const t = this.tot(G), add = {}, cut = [], mv = []; const ex = {}, V = G.vv && G.vv.q ? G.vv : null; for (const r of this.R4) { const L = this.ppl(G, r).sort((a, b) => (a.rk || 0) - (b.rk || 0) || a.sk * a.mo - b.sk * b.mo), d = t[r] - L.length; if (d > 0) add[r] = d; else if (d < 0) { /* 離職不補：多的人先留著 */ const k = V && V[r] ? V[r].reduce((s, x) => s + (x || 0), 0) : 0; if (-d > k) ex[r] = L.slice(0, -d - k); } } for (const r of ['logi', 'qa', 'tech']) while (add[r] && ex.op && ex.op.length) { mv.push([ex.op.pop(), r]); add[r]--; } for (const r in ex) cut.push(...ex[r]); const sev = cut.reduce((s, p) => s + Math.round(p.w * (.5 + p.days / 260 * .5) + p.w / 3), 0); return { add, n: Object.values(add).reduce((s, v) => s + v, 0), mv, cut, sev }; },
  /* 一次資遣一批：士氣只受一次打擊，人越多影響越大，最多 15 */
  fire(L, G = Sim.G) { const X = new Set(L), h = Math.min(15, 3 * Math.sqrt(L.length)); let c = 0; for (const p of L) c += Math.round(p.w * (.5 + p.days / 260 * .5) + p.w / 3); G.cash -= c; G.m.hire += c; G.staff = G.staff.filter(p => !X.has(p)); if (L.length) for (const p of G.staff) p.mo = Math.max(0, p.mo - h); return c; },
  move(p, r) { p.role = r; p.rk = 0; p.u = 0; p.fix = ''; p.sc = ''; p.sk = Math.max(.6, p.sk * (r === 'tech' ? .8 : .9)); },
  apply(G = Sim.G, free = 0) { const q = this.plan(G); for (const [p, r] of q.mv) this.move(p, r); const X = new Set(q.cut); if (free) G.staff = G.staff.filter(p => !X.has(p)); else this.fire(q.cut, G); let n = 0; for (const r in q.add) n += this.make(G, r, q.add[r]).length; if (free) { for (const p of G.staff) if (this.R4.includes(p.role)) { if (p.rk === 4) p.rk = 0; p.w = HR.pay({ ...p, rk: 0 }); } this.done(G); } else { const c = Math.round(n * 12000 * (W.ms || 1)); G.cash -= c; G.m.hire += c; Org.fix(G); this.fit(G, 999, 1); } return q; },
  /* 舊存檔：還沒開工就直接照新編制；已經在生產，只重排班別和幹部 */
  up(G) { if (G.crw || !this.on(G)) return; G.crw = 1; if (!G.staff.length) return; const d0 = !G.day; if (d0) { for (const p of G.staff) if (p.rk === 4) p.rk = 0; this.apply(G, 1); } else { this.fit(G, 0, 1); this.fit(G, 99); } G.crn = d0 ? 2 : 1; },
  /* 每天早上：主管補幹部的缺、把多的作業員轉到缺人的課 */
  daily(w, G = Sim.G) { if (!this.on(G)) return; const q = this.plan(G); let n = 0, to = ''; if (w) for (const [p, r] of q.mv.slice(0, 3)) { this.move(p, r); n++; to = r; } if (n) { Org.fix(G); Mg.say(w, `把 ${n} 位多的作業員轉到${({ qa: '品質部', logi: '倉儲部', tech: '維修' })[to]}`, '不用另外請人', 0, 'crew'); } this.fit(G, w ? 2 : 0); },
  rows(posts) {
    const G = Sim.G, P = this.posts(G), S = this.S(G), N = ['', '班長', '組長', '課長'], row = (r, why, x = {}) => { const L = this.ppl(G, r), M = P.filter(x => x.r === r), lv = [3, 2, 1].map(v => [N[v], L.filter(p => p.rk === v).length, M.filter(x => x.lv === v).reduce((s, x) => s + x.c, 0)]).filter(x => x[2] || x[1]); const wn = { in: '進貨', out: '出貨', iqc: '進料檢', ipqc: '製程檢', fqc: '成品檢', cs: '客戶端' }, by = {}; for (const x of M) if (!x.lv) { const k = wn[x.w] || (r === 'tech' ? '維修人員' : '作業員'); by[k] = by[k] || [0, 0]; by[k][1] += x.c; } for (const p of L) if (!p.rk) { const u = Org.of(p, G), k = u && wn[u.c.w] || (r === 'tech' ? '維修人員' : '作業員'); if (by[k]) by[k][0]++; } for (const k in by) lv.push([k, ...by[k]]); return { r, need: M.reduce((s, x) => s + x.c, 0), have: L.length, lv, why, ...x }; }, n = S > 1 ? `，${S} 個班` : '';
    return [row('op', '成型機每台 4 人，片材機、注塑機每台 1 人' + n, { posts: posts.filter(p => p.n !== EQ.qc.n) }), row('qa', '進料檢 2、客戶端 2，只上日班。每班：製程檢每 5 台機 1 位，成品檢每台 1 位'), row('tech', '一位課長，每班組長、班長各 1 位，維修人員 2 位'), row('logi', '進貨 3 位只上日班；出貨每班 3 位')];
  },
  head(c, G) { const r = WK[c.w].r[0]; return G.staff.find(p => p.role === r && p.rk === 3 && p.u === c.id) || G.staff.find(p => p.role === r && p.rk === 3) || null; },
  title(p, u, v) { const r = p.role, s = this.SC[p.sc] || ''; if (r === 'op') return v === 3 ? '製造課長' : v ? s + ['', '班長', '組長'][v] : ''; if (r === 'logi') return v ? '倉儲' + ['', '班長', '組長', '課長'][v] : u.c.w === 'in' ? '進貨作業員' : '出貨作業員'; if (r === 'tech') return v === 3 ? '維修課長' : v ? '' : '維修人員'; if (r === 'qa' && !v) return { iqc: '進料檢驗員', ipqc: '製程檢驗員', fqc: '成品檢驗員', cs: '客戶端專員' }[u.c.w] || ''; return ''; },
  /* 組織圖：課長 → 每班的組長 → 班長 → 組員 */
  tree(c, G) {
    const r = WK[c.w].r[0], P = Org.ppl(c, G), h = this.head(c, G), all = this.ppl(G, r), U = r === 'logi' && !c.g ? null : c.id, ld = all.filter(p => p.rk && p.rk < 3 && (U === null ? p.u === c.id || !(Org.unit(p.u, G) || { c: {} }).c.g : p.u === U)), m = P.filter(p => !p.rk), X = this.posts(G).filter(x => x.r === r && x.lv && x.lv < 3 && (U === null ? x.u === c.id || !(Org.unit(x.u, G) || { c: {} }).c.g : x.u === U)), g = [], used = new Set(), pick = x => { const p = ld.find(p => !used.has(p) && p.rk === x.lv && this.sh(p, G) === x.sh && (p.sc || '') === x.sc); if (p) used.add(p); return p || null; };
    if (c.g) for (const p of ld) if (p.gb && !Team.seat(c, p)) p.gb = 0;
    for (let k = 0; k < (c.w === 'in' && !c.g ? 1 : this.S(G)); k++) {
      if (c.g && c.gk.includes(k)) { g.push(...Team.shift(c, k, ld.filter(p => this.sh(p, G) === k), m.filter(p => this.sh(p, G) === k), G, this.nm(k, G))); continue; }
      const a = X.filter(x => x.sh === k), t = this.nm(k, G), t2 = t.replace('大夜班', '大夜'), A = a.filter(x => x.lv === 2).map(x => ({ p: pick(x), n: (x.sc ? t2 : t) + (this.SC[x.sc] || '') + '組長', s: [], v: 1, k, sc: x.sc })), mk = m.filter(p => this.sh(p, G) === k); if (!A.length) { if (!a.length && !mk.length) continue; A.push({ p: null, n: t || '日班', s: [], v: 0, k }); }
      const sq = a.filter(x => x.lv === 1).flatMap(x => Array.from({ length: x.c }, () => ({ p: pick(x), n: t + (this.SC[x.sc] || '') + '班長', m: [], v: 1, k, sc: x.sc }))); for (const p of ld) if (!used.has(p) && this.sh(p, G) === k) { used.add(p); p.rk === 2 ? A.push({ p, n: t + '組長', s: [], v: 1, k }) : sq.push({ p, n: t + '班長', m: [], v: 1, k, sc: p.sc }); } if (!sq.length) sq.push({ p: null, n: t || '組員', m: [], v: 0, k });
      for (const q of sq) (A.find(x => x.sc === q.sc) || A[0]).s.push(q); const at = new Map(G.objs.map(o => [o.id, o.t])); for (const p of mk) { const s = at.get(p.at), L = sq.filter(q => q.sc === s), Z = L.length ? L : sq; Z.reduce((a, b) => b.m.length < a.m.length ? b : a).m.push(p); } g.push(...A);
    } return { h, x: [], g, s: [], n: P.length };
  }
};
HR.top = r => r === 'mgr' ? 0 : HR.LAD[r] ? HR.LAD[r].length : 4;
if (typeof module !== 'undefined') Object.assign(globalThis, { WK, Org, Crew, Team });
