'use strict';
/* 幹部自己做決定：老闆只看結果。G.mg 是紀錄，G.mv 是每一段用什麼搬。沒有人擔任的那一級，就由老闆自己代理 */
HR.RANK = [
  { n: '作業員', k: 1, d: '操作機台' }, { n: '班長', k: 1.2, d: '顧這一班的人和即時狀況。機台缺人時自己頂上去，看到偷懶會提醒，機台壞了馬上叫修', cov: 8 },
  { n: '組長', k: 1.35, d: '跨班調人和交接。不顧機台，哪一班缺人就從別班調過來', cov: 14 }, { n: '課長', k: 1.65, d: '管一個課的產量、品質和排班。決定要不要加班', cov: 22 },
  { n: '部長', k: 2.1, d: '管部門的目標、預算和改善。缺人時自己面試錄用', cov: 34 }
];
ROLES.mgr.d = '統籌各部門。每天主持準備會議、在現場巡視，也處理老闆指出的問題';
const Mg = {
  get G() { return Sim.G; },
  /* 五級的工作：[代號, 最低職級, 名稱, 沒有人做時老闆要做什麼] */
  JOB: { watch: ['op', 1, '顧這一班的人和機台'], crew: ['op', 2, '各班之間調人'], plan: ['op', 3, '排加班、追產量'], pm: ['tech', 3, '排保養'], mat: ['logi', 3, '補原料'], dept: ['op', 4, '缺人時面試'], run: ['mgr', 0, '統籌、突發狀況'] },
  init(g) { g.mg = { log: [], res: [], cl: [], n: 0, pre: 'd', ...g.mg }; g.mv = { raw: 'f', wip: 'h', fg: 'f', ...g.mv }; },
  /* 誰負責：剛好那一級的優先，沒有就由更高的主管或廠長兼著做，判斷會差一點 */
  who(j) {
    const [r, k] = this.JOB[j], L = this.G.staff.filter(p => Sim.here(p)), m = L.filter(p => p.role === 'mgr').sort((a, b) => b.sk - a.sk)[0];
    if (r === 'mgr') return m ? { p: m, k: this.q(m), t: '廠長' } : null; const l = L.filter(p => p.role === r && (p.rk || 0) >= k).sort((a, b) => a.rk - b.rk || b.sk - a.sk)[0]; if (l) return { p: l, k: this.q(l), t: HR.title(l) };
    return m ? { p: m, k: this.q(m) * .78, t: '廠長', x: 1 } : null;
  },
  q(p) { return Sim.clamp(.34 + (p.sk - .8) * 1.15 + p.mo * .0018 - p.fa * .002 - (p.role === 'mgr' && this.G.mg.n > 3 ? .2 : 0), .15, .97); },
  say(w, s, r = '', bad = 0, j = '') { const l = this.G.mg.log; l.unshift({ d: this.G.day, h: this.G.hour, p: w.p.id, n: w.p.n, t: w.t, s, r, b: bad, j }); if (l.length > 60) l.pop(); },
  late() { const G = this.G, r = Sim.rate(); return G.orders.find(o => (o.q - o.sent - G.fg) > Sim.workdays(o.due) * r && o.due - Sim.now() < 12 * Sim.DAY); },
  /* ---------- 上工前：各級自己定案。沒有人做的，放進 todo 讓老闆決定 ---------- */
  morning() {
    const G = this.G, D = []; if (!G.open) return; const M = G.mg; M.n0 = M.n; const poor = w => Sim.rnd() > w.k; let w;
    /* 調人 */
    const lk = Sim.lack(), a = lk.findIndex(x => x > 0), sp = G.set.shift > 1 && a >= 0 && !Att.R() ? G.staff.filter(p => p.role === 'op' && !p.rk && lk[Math.min(p.sh || 0, G.set.shift - 1)] === 0 && this.spare(Math.min(p.sh || 0, G.set.shift - 1)) > 0)[0] : null;
    if (a >= 0) { w = this.who('crew'); if (sp) { const f = () => { sp.sh = a; Sim.assign(); return ''; }, s = `從${HR.SHIFT[Math.min(sp.sh || 0, 2)].n}調${sp.n}到${HR.sft(a).n}`; if (w) { if (poor(w)) this.say(w, HR.sft(a).n + '缺人，沒有發現可以從別班調人', '機台空著', 1, 'crew'); else { f(); this.say(w, s, '', 0, 'crew'); } } else D.push({ id: 'crew', n: s, e: '那一班的機台就有人顧', f }); } }
    /* 加班 */
    const lt = this.late(), H = ['', '加班 1 小時', '加班 2 小時'][2]; w = this.who('plan');
    if (lt && !G.set.ot && G.set.shift < 3 && !Att.R() && !G.att.wk) { const C = CLIENTS[lt.c].n, f = () => { G.set.ot = 2; M.ot = 1; return ''; }; if (w) { if (poor(w)) this.say(w, `${C}的訂單快來不及，沒有安排加班`, '可能遲交', 1, 'plan'); else { f(); this.say(w, `${H}，趕${C}的訂單`, '', 0, 'plan'); } } else D.push({ id: 'ot', n: H, e: `${C}的訂單快來不及`, f }); }
    else if (!lt && G.set.ot && M.ot && w) { G.set.ot = 0; M.ot = 0; this.say(w, '訂單趕上了，今天不加班', '', 0, 'plan'); }
    /* 保養 */
    const kc = G.objs.filter(o => Sim.isM(o)), av = kc.reduce((s, o) => s + o.cond, 0) / Math.max(1, kc.length); w = this.who('pm');
    if (av < 64 && G.set.pm < 2) { const f = () => { G.set.pm++; return ''; }; if (w) { if (!poor(w)) { f(); this.say(w, `機況平均只剩 ${Math.round(av)}，把保養排密一點`, '', 0, 'pm'); } else if (av < 55) this.say(w, `機況平均只剩 ${Math.round(av)}，還沒有加排保養`, '容易故障', 1, 'pm'); } else D.push({ id: 'pm', n: '保養排密一點', e: `機況平均 ${Math.round(av)}`, f }); }
    /* 補料 */
    const r = Math.max(1, Sim.rate(), Math.min(...Sim.caps(1)) * .8 * (Att.R() ? 1 : G.set.shift)), L = Sim.sups()[G.set.sup || 0].lead, on = G.po.reduce((s, p) => s + p.q, 0), dy = (G.raw + on) / r; w = this.who('mat');
    /* 負責的人會跟著實際用量調補貨點，不等到快斷料才叫 */
    if (w && G.set.auto && G.set.rop < r * (L + 2) && !poor(w)) { const a = G.set.rop, t = Math.min(Sim.rawCap() * .8, r * (L + 3)); if (t > a * 1.05) { G.set.rop = Sim.round(t, Sim.qst()); G.set.lot = Math.max(G.set.lot, Sim.round(r * 3, Sim.qst())); this.say(w, `${W.raw}用得比較快，補貨點從 ${a.toLocaleString()} 調到 ${G.set.rop.toLocaleString()}`, '', 0, 'mat'); } }
    if (dy < L + 1) { const f = () => { const v = Sim.order(G.set.lot); if (v && G.set.rop < r * (L + 2)) G.set.rop = Sim.round(r * (L + 3), Sim.qst()); return v; }; if (w) { if (poor(w)) this.say(w, `${W.raw}只夠 ${dy.toFixed(1)} 天，還沒叫貨`, '可能斷料', 1, 'mat'); else if (f()) this.say(w, `${W.raw}只夠 ${dy.toFixed(1)} 天，先叫一批`, '', 0, 'mat'); } else D.push({ id: 'mat', n: '叫一批' + W.raw, e: `只夠 ${dy.toFixed(1)} 天，到貨要 ${L} 天`, f }); }
    /* 補人 */ if (typeof Vave !== 'undefined') Vave.day(G); Crew.daily(this.who('dept'));
    if (G.day > 2) { const ND = Wel.need(), ms = ND.find(x => x.miss > 0 && ['op', 'qa', 'tech', 'logi', 'clean'].includes(x.r)), big = G.staff.length > 90; w = this.who('dept'); if (ms && G.staff.length < Sim.staffCap() && !(Crew.on(G) && Crew.plan().mv.length)) { const c = Ops.best(ms.r), n = big ? Math.max(1, Math.min(ms.miss, Math.ceil(ms.miss * (w ? w.k : .5) / 2))) : 1, f = () => { let s = ''; for (let i = 0; i < n; i++) { const v = Ops.hire(ms.r); if (!v) break; s = s || v; if (ms.r === 'op' || ms.r === 'qa') { const lk = Sim.lack(), k = lk.indexOf(Math.max(...lk)); if (k > 0 && !Crew.on(G)) G.staff[G.staff.length - 1].sh = k; } } return s; }; if (w) { if ((big || G.day % 2 === 0) && G.cash > Sim.fixedMonth().wage * 1.2 && c) { if (!big && poor(w) && Sim.rnd() < .5) { const z = G.cands.filter(x => x.role === ms.r).sort((p, q) => p.sk - q.sk)[0]; z.nw = 1; z.days = 0; Sim.hire(z.id); this.say(w, `錄用${ROLES[ms.r].n}${z.n}`, z.sk < .92 ? '能力普通，要多帶' : '', z.sk < .92 ? 1 : 0, 'dept'); } else { const v = f(); if (v) this.say(w, n > 1 ? `錄用${ROLES[ms.r].n} ${n} 位` : `錄用${ROLES[ms.r].n}${v}`, '月薪約 ' + Math.round(c.w).toLocaleString() + ' 元', 0, 'dept'); } } } else if (c) D.push({ id: 'hire', n: `請 ${n} 位${ROLES[ms.r].n}`, e: `還缺 ${ms.miss} 位，月薪約 ${Math.round(c.w).toLocaleString()} 元`, f }); } }
    Sim.assign(); M.n = 0; M.todo = D; M.tg = Math.round(Math.min(...Sim.caps(1)) * .85 * Sim.dayH() / 8); M.lt = lt ? lt.id : 0;
  },
  spare(k) { const G = this.G; if (Crew.on(G)) return 0; return G.staff.filter(p => (p.role === 'op' || p.role === 'qa') && (p.rk || 0) < 2 && Math.min(p.sh || 0, G.set.shift - 1) === k).length - Sim.needOps(); },
  /* 每小時：班長提醒偷懶的人、把最要緊的機台排到第一個修 */
  hour() {
    const G = this.G, M = G.mg, w = this.who('watch'); if (!w) return; let n = 0; for (const p of G.staff) if (p.slack && Sim.rnd() < w.k * .45) { p.slack = false; n++; } if (n) M.sn = (M.sn || 0) + n;
    const br = Ops.broken().filter(o => !o.vend), nk = Sim.neck(), o = br.find(o => EQ[o.t].st === nk); if (br.length > 1 && o && !o.pri && Sim.rnd() < w.k) { for (const q of G.objs) q.pri = 0; o.pri = 1; this.say(w, `叫維修先修${EQ[o.t].n}`, '這一站最慢，停了全廠都少做', 0, 'watch'); }
  },
  /* 突發狀況：廠長自己選一個做法。回傳 1 就不用問老闆 */
  EV: { sick: G => 1, slack: () => 0, fight: () => 0, break: (G, e) => { const o = G.objs.find(o => o.id === e.d.id); return o && EQ[o.t].st === Sim.neck() ? 0 : 1; }, jam: () => Mg.late() ? 0 : 1, late: G => G.raw / Math.max(1, Sim.rate()) < 3 ? 0 : 1, driver: G => Mg.late() ? 0 : 1, badlot: () => 0, power: () => 0, storm: () => 0, fuel: () => 0, old: () => 0, alu: () => 9 },
  take(e) {
    const f = this.EV[e.k], w = f && this.who('run'); if (!w || !this.G.open) return 0; const T = Events[e.k], O = T.opts(e.d, this.G); if (O.length < 2) return 0; const bad = Sim.rnd() > w.k + .12, i = bad ? O.length - 1 : Math.min(O.length - 1, f(this.G, e)), t = T.title(e.d, this.G), n = O[i].n, r = Sim.decide(e, i); this.say(w, `${t}：${n}`, typeof r === 'string' ? r : '', bad && i !== Math.min(O.length - 1, f(this.G, e)) ? 1 : 0, 'run'); return 1;
  },
  /* 收工：把今天的結果記下來 */
  day() {
    const G = this.G, M = G.mg, L = G.last, w = this.who('watch'); if (M.sn && w) this.say(w, `提醒偷懶的人 ${M.sn} 次`, '', 0, 'watch'); M.sn = 0;
    const lost = { ...G.m.lost }, p = M.l0 || {}, d = {}; for (const k in lost) { const v = lost[k] - (lost[k] >= (p[k] || 0) ? p[k] || 0 : 0); if (v > 0) d[k] = v; } M.l0 = lost;
    M.res.push({ d: G.day, t: L.t, m: L.made, p: L.plan, s: L.inp ? L.scrap / L.inp : 0, k: (Object.entries(d).sort((a, b) => b[1] - a[1])[0] || [''])[0], ...this.pl(L) }); if (M.res.length > 70) M.res.shift(); M.cl = M.cl.filter(c => G.day - c.d < 15);
  },
  /* 今天大概賺多少：做好的東西能賣的錢，扣掉一天的固定支出；o、l 是準時和遲交的張數 */
  pl(L) { const G = this.G, M = G.mg, f = Sim.fixedMonth(), fx = (f.wage + f.rent + f.int + f.maint + (f.dep || 0)) / Att.wd(), a = G.m.onT, b = G.m.late, o = Math.max(0, a - (a >= (M.o0 || 0) ? M.o0 || 0 : 0)), l = Math.max(0, b - (b >= (M.o1 || 0) ? M.o1 || 0 : 0)); M.o0 = a; M.o1 = b; return { v: Math.round(L.made * Math.max(0, Sim.avgPrice() - Sim.unitVar()) - fx), o, l }; },
  /* 老闆該不該介入：[標題, 說明, 按鈕, 動作, 人] */
  flags() {
    const G = this.G, M = G.mg, l = [], r = M.res.slice(-3), K = { 停機: 'down', 偷懶: 'slack', 缺人: 'lack' }; 
    if (r.length > 2 && r.every(x => x.m < x.p * .85)) { const v = Math.round(r.reduce((s, x) => s + x.m, 0) / Math.max(1, r.reduce((s, x) => s + x.p, 0)) * 100), k = r[2].k; l.push(['產量連續 3 天沒達標', `平均只做到目標的 ${v}%${k ? `，損失最多的是「${k}」` : ''}`, K[k] ? '開會檢討' : '看產線', K[k] ? 'mgmeet:' + K[k] : 'close;line:flow']); }
    const s5 = M.res.slice(-5); if (s5.length > 2 && s5.reduce((s, x) => s + x.s, 0) / s5.length > .06) l.push(['做壞的比平常多', `最近 ${s5.length} 天平均 ${(s5.reduce((s, x) => s + x.s, 0) / s5.length * 100).toFixed(1)}%`, '看品質', 'close;line:qual']);
    const by = {}, al = {}; for (const x of M.log) if (G.day - x.d < 6) { al[x.p] = (al[x.p] || 0) + 1; if (x.b) by[x.p] = (by[x.p] || 0) + 1; } for (const id in by) { const p = Sim.byId(+id); if (p && by[id] > 2 && by[id] / al[id] > .4) l.push([`${HR.title(p)}${p.n}判斷常出錯`, `最近 5 天錯了 ${by[id]} 次`, '看這個人', 'who:' + id]); }
    const nl = G.orders.filter(o => Sim.now() > o.due).length; if (nl) l.push([`${nl} 張訂單已經遲交`, '每拖一週再罰 3%', '看訂單', 'close;sale:ord']); { const c = Sim.cashF(); if (c.neg) l.push([`照現在的樣子，${Sim.ymd(Sim.now() + c.neg * Sim.DAY)}帳戶會變成負的`, `最低會到 ${(c.lo / 1e4).toFixed(0)} 萬。先收款、借錢，或少接要等很久才付錢的單`, '看現金', 'close;fin:cash']); else if (G.cash < Sim.fixedMonth().wage * .5) l.push(['現金不夠付半個月薪水', '這件事只有老闆能決定', '看現金', 'close;fin:cash']); } return l;
  },
  /* ---------- 巡視：請廠長過來處理 ---------- */
  fix(i) {
    const G = this.G, w = this.who('run'), M = G.mg; if (!w) return null; M.n++; M.cl.push({ d: G.day, k: i.k }); const n = M.cl.filter(c => c.k === i.k).length; let a = '', b = '';
    if (i.k === 'down') { const o = i.o, t = Ops.techs().length, q = Ops.broken().filter(x => x !== o && Ops.fixing(x))[0]; if (t) { for (const x of G.objs) x.pri = 0; o.pri = 1; a = q ? `維修只有 ${t} 個人，正在修另一台${EQ[q.t].n}，所以這台還沒輪到。` : '維修剛才在別的地方，還沒過來。'; b = `維修先過來修${EQ[o.t].n}`; } else { const c = m$(18000); G.cash -= c; G.m.maint += c; o.vend = 1; a = '這一班沒有維修人員，沒有人會修。'; b = `請外面的廠商來修，花 ${(c / 1e4).toFixed(1)} 萬元`; } }
    if (i.k === 'slack') { const p = i.p, o = p.at && G.objs.find(o => o.id === p.at); p.slack = false; M.eye = G.day; a = o && o.down > 0 ? '他的機台壞了，沒有人告訴他先去做什麼。' : p.fa > 45 ? '他最近太累，撐不住才停下來。' : p.mo < 50 ? '他覺得做多做少都一樣。' : '他在等前一站的東西。'; b = p.n + '已經回去工作，今天我會多走這一區'; p.mo = Math.max(0, p.mo - 1); }
    if (i.k === 'trash') { const c = Ops.crew(Sim.on).length; for (const s of G.cl.sp.slice().sort((p, q) => Math.hypot(p.x - i.x, p.y - i.y) - Math.hypot(q.x - i.x, q.y - i.y)).slice(0, 3)) Ops.sweep(s.id, .8); a = c ? '清潔工還在掃另一頭，這裡還沒掃到。' : '這一班沒有清潔工，大家都以為別人會掃。'; b = c ? '清潔工先過來掃這一區' : '旁邊的作業員先掃乾淨'; }
    if (i.k === 'lack') { const o = i.o, p = G.staff.find(p => p.role === 'op' && Sim.on(p) && !p.at && (p.rk || 0) < 2) || G.staff.find(p => p.role === 'op' && Sim.on(p) && p.slack); a = Sim.lack().some(x => x > 0) ? '這一班本來就少人，排不滿每一台。' : '有人請假，還沒調人過來。'; if (p) { p.slack = false; p.fix = String(EQ[o.t].st); b = p.n + '先過來頂這一台'; } else b = '現在每個人都有工作，調走一個，另一站就會空著。先維持這樣'; }
    if (i.k === 'fire') { G.fire.blk = null; a = '出貨趕的時候，貨先放在門口，後來沒有人搬走。'; b = '已經請人搬開，門口兩公尺內不再放東西'; }
    if (i.k === 'guard') { a = i.gd.dy > 5 ? '他連續上太多天班，沒有人排輪休。' : '大門只有他一個人，沒有人可以換。'; b = '先換另一位守衛來站，班表也跟廠務課調好了'; Fac.gdFix(); }
    this.say(w, `老闆在現場指出：${i.t}`, b, 0, 'run'); return { w, a, b, n, busy: M.n > 3 };
  }
};
/* 每一段搬運用什麼：raw 原料倉庫到第一站、wip 機台之間、fg 包裝到成品倉庫 */
const Mv = {
  SEG: [['raw', '原料倉庫到第一站', '一次搬整棧板的原料，最重'], ['wip', '機台到機台', '次數最多，旁邊都是操作的人'], ['fg', '包裝到成品倉庫', '整箱、整棧板的成品']],
  F: 2.6, seg: (i, n) => i < 2 ? 'raw' : i >= n - 2 ? 'fg' : 'wip', any: g => Object.values(g.mv || {}).includes('f'), is: (g, k) => (g.mv || {})[k] === 'f',
  RUN: 6500, LIC: 8000,
  /* 換一種搬法會怎樣：先試算，再換回來 */
  quote(k, v) { const G = Sim.G, o = G.mv[k]; G.mv[k] = v; Sim.relayout(); const T = Sim.trans(), r = { max: T.max, inj: Sim.A.inj, need: (Wel.need().find(x => x.r === 'logi') || {}).need }; G.mv[k] = o; Sim.relayout(); return r; },
  /* 堆高機每月的充電和保養；手推的人每天多累一點 */
  cost(g) { return this.any(g) ? g.objs.filter(o => o.t === 'fork').length * m$(this.RUN) : 0; }, tire(g) { const f = g.objs.some(o => o.t === 'fork'); return (this.is(g, 'raw') && f ? 0 : .9) + (this.is(g, 'fg') && f ? 0 : .7); }
};
/* 免洗餐具的回收：破碎機 → 料斗 → 造粒機 → 原料倉庫，一段一段接起來才會動 */
const Rc = {
  on: () => W.k === 'foam', PIPE: 3200, MAX: 40, RATE: 160, LOSS: .04,
  init(g) { if (g.rec === undefined) g.rec = 0; if (!this.on()) return; if (g.set.mixp === undefined) g.set.mixp = [0, 15, 30][g.set.mix === undefined ? 1 : g.set.mix]; if (!g.pp) { g.pp = []; for (const [a, b] of [['crush', 'silo'], ['silo', 'pell']]) { const p = this.pair(g, a, b); if (p && p.d > 0 && p.d <= this.MAX) g.pp.push([p.a.id, p.b.id]); } } },
  gap(a, b) { const p = Layout.rect(a), q = Layout.rect(b), dx = Math.max(0, p.x0 - q.x1, q.x0 - p.x1), dy = Math.max(0, p.y0 - q.y1, q.y0 - p.y1); return dx || dy ? (dx + dy) * 2 : 0; },
  pair(g, a, b) { let r = null; for (const x of g.objs) if (x.t === a && !x.f) for (const y of g.objs) if (y.t === b && !y.f) { const d = this.gap(x, y), on = d === 0 || (g.pp || []).some(p => p[0] === x.id && p[1] === y.id); if (!r || on && !r.on || on === r.on && d < r.d) r = { a: x, b: y, d, on }; } return r; },
  /* 四段：[名稱, 接好了沒, 缺什麼, 怎麼補] */
  chain(g = Sim.G) {
    const has = t => g.objs.some(o => o.t === t && !o.f), nm = t => EQ[t].n, L = [], link = (a, b, s) => { if (!has(a) || !has(b)) return { s, ok: 0, w: '還沒有' + (!has(a) ? nm(a) : nm(b)), b: '去擺設備', x: 'close;edit' }; const p = this.pair(g, a, b); return p.on ? { s, ok: 1, w: p.d ? `送料管 ${p.d} 公尺` : '緊貼在一起' } : p.d > this.MAX ? { s, ok: 0, w: `相隔 ${p.d} 公尺，太遠了接不到`, b: '移近一點', x: 'close;edit' } : { s, ok: 0, w: `相隔 ${p.d} 公尺，還沒接送料管`, b: `接管 ${(this.price(p.d) / 1e4).toFixed(1)} 萬`, x: `pipe:${a}:${b}` }; };
    L.push(link('crush', 'silo', '破碎機到料斗'), link('silo', 'pell', '料斗到造粒機')); const p = g.objs.filter(o => o.t === 'pell' && !o.f), wr = (Yard.F.ports || []).some(p => p.t === 'wraw'); L.push(!p.length ? { s: '造粒機到原料倉庫', ok: 0, w: '還沒有造粒機', b: '去擺設備', x: 'close;edit' } : !wr ? { s: '造粒機到原料倉庫', ok: 0, w: '沒有原料倉庫' } : p.every(o => o._nl) ? { s: '造粒機到原料倉庫', ok: 0, w: '造粒機旁邊沒有走道，運不回去', b: '接走道', x: 'close;edit;fixa' } : { s: '造粒機到原料倉庫', ok: 1, w: '倉管運回去，跟新料放在一起' }); return L;
  },
  price: d => Math.round(d * m$(3200)), ok: g => Rc.chain(g).every(x => x.ok),
  pipe(a, b) { const g = Sim.G, p = this.pair(g, a, b); if (!p || p.on) return 0; const c = this.price(p.d); if (g.cash < c) return -1; g.pp.push([p.a.id, p.b.id]); g.cash -= c; g.equipV += c; return c; },
  /* 每小時：片材邊料打碎進料斗，造粒後送回原料倉庫 */
  hour(v) {
    const g = Sim.G, C = this.chain(); if (C[0].ok && Sim.runs('crush')) { const c = Sim.scrCap(); g.scr = Math.max(g.scr, Math.min(c, g.scr + v)); g.today.scr = (g.today.scr || 0) + v; }
    if (C[1].ok && C[2].ok && Sim.runs('pell')) { const n = g.objs.filter(o => o.t === 'pell' && !(o.down > 0) && ((o.ops || []).length || Crew.on(g))).length, q = Math.min(g.scr, n * this.RATE, Math.max(0, Sim.rawCap() * .4 - g.rec)); g.scr -= q; g.rec += q * (1 - this.LOSS); g.today.rec = (g.today.rec || 0) + q; }
  },
  /* 摻得越多越便宜，但超過一成五以後，破洞和黑點增加得很快 */
  bad: m => m <= .15 ? .02 * m : .003 + (m - .15) ** 2 * .55, mix: g => Rc.on() && g.rec > 5 ? (g.set.mixp || 0) / 100 : 0, clean() { const g = Sim.G; if (g.pp) g.pp = g.pp.filter(p => p.every(i => g.objs.some(o => o.id === i))); }
};
if (typeof module !== 'undefined') Object.assign(globalThis, { Mg, Mv, Rc });
