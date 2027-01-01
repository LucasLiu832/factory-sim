'use strict';
/* 經營模擬。G 是可存檔的純資料；Sim.hour() 推進一小時。 */
const Sim = (() => {
  let G = null, A = null;               // A：目前佈局的分析結果（不存檔）
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rnd = () => { G.seed = (G.seed * 1664525 + 1013904223) >>> 0; return G.seed / 4294967296; };
  const pick = a => a[Math.floor(rnd() * a.length)];
  const rr = (a, b) => a + rnd() * (b - a);
  const round = (v, k = 1) => Math.round(v / k) * k;
  const P = p => rnd() < p * DIFFS[G.diff].p;
  const date = () => new Date(G.y, G.mo, G.d);
  const ymd = t => { const d = new Date(t); return (d.getMonth() + 1) + '/' + d.getDate(); };
  const now = () => date().getTime(), DAY = 864e5;
  const blankMonth = () => ({ rev: 0, mat: 0, wage: 0, ot: 0, rent: 0, elec: 0, ship: 0, maint: 0, dep: 0, int: 0, pen: 0, ret: 0, evt: 0, hire: 0, tax: 0, sold: 0, made: 0, scrap: 0, inp: 0, days: 0, onT: 0, late: 0, lost: {}, sick: 0, quit: 0, bd: 0, otH: 0, food: 0, night: 0, spec: 0, rew: 0, stq: [0, 0, 0, 0, 0], att: 0, attN: 0, inv: 0, plan: 0, clm: 0, trans: 0, oee: [0, 0, 0, 0], ship_n: 0, injR: 0, injQ: 0, rec: 0 });

  function fresh(o) {
    setInd(o.ind || 'metal', 2); Object.assign(LOT, LOT0);
    const S = SITES[o.site], D = DIFFS[o.diff];
    G = { v: 1, sz: 2, sc: tgtOf(o.site) / q$(640), /* 量大的客戶會要求比較低的單價 */ pk: W.k === 'foam' ? { s: 1, m: .92, l: .91, xl: .92 }[o.site] : { s: 1.03, m: 1.01, l: 1, xl: .99 }[o.site], ind: W.k, seed: (o.seed || Date.now()) >>> 0, site: o.site, diff: o.diff, y: 2027, mo: 2, d: 1, hour: 0, day: 0, open: false,
      cash: Math.round(S.own * D.cash) + S.loan, loan: S.loan, loan0: S.loan, rate: 2.9, nid: 1, objs: [], staff: [], cands: [],
      county: o.county || '台中市', boss: o.boss || '老闆', raw: 0, rawQ: 0, rawM: .01, po: [], wip: [0, 0, 0, 0, 0], bad: 0, fg: 0, fgBad: 0, orders: [], offers: [], ships: [], ar: [], rets: [],
      trust: CLIENTS.map(() => 55), dem: CLIENTS.map(() => 1), alu: 1, fuel: 1, comp: 0, fx: 1, mw: 30900,
      set: { ot: 0, rop: Math.round(q$(3000)), lot: Math.round(q$(5000)), auto: true, pm: 1, tool: 70, full: true, slow: false, shift: 1, rot: true, b1: 15, b2: 15, meal: 30, sat: false, hol: false, law: true, sup: 0, sup2: -1, iqc: 1, mix: 1, mixp: 30, cure: 2, det: 0, vent: 0 }, brand: CO.fixB({ ...CO.brand(), ...(o.brand && !o.brand.vd ? { vd: null, hat: null } : {}), ...o.brand }), ppe: CO.ppe(), sup: CO.sup(W.k), inj: [0, 0, 0, 0], scr: 0, claims: [], fixq: {}, poN: 0, dept: HR.depts(), dt: '', ev: [], log: [], news: [], dec: [],
      flags: {}, m: blankMonth(), hist: [], today: { made: 0, act: [0, 0, 0, 0, 0], cap: [0, 0, 0, 0, 0] }, dayHist: [], cashHist: [],
      learn: { done: {}, quiz: {}, cur: 'bottle', seen: {} }, aw: 1, g1: 2, red: 0, over: '', best: 0, streak: 0, equipV: 0 };
    if (o.yard) G.yard = JSON.parse(JSON.stringify(o.yard)); Yard.init(G); { const c = Yard.cost(G); G.cash -= c; G.equipV += c; } Wel.init(G); Ops.init(G); Mg.init(G); Rc.init(G); Adm.start(G); Org.init(G); Rev.init(G); Fac.init(G); Att.init(G); Util.init(G); relayout(); genCands(); return G;
  }
  const load = g => { G = g; if (!DIFFS[G.diff]) G.diff = 'real'; G.ind = IND[G.ind] ? G.ind : 'metal'; setInd(G.ind, G.sz > 1 ? 2 : 1); if (!G.sc) G.sc = { s: 1, m: 1.7, l: 4 }[G.site] || 1; for (const p of G.staff) if (HR.lv(p) > 2) p.sh = 0; /* 舊存檔下單就付清了：還沒到的貨退回來，改成到貨後再付 */ if (!G.ap) { G.ap = []; if (G.diff !== 'hard') for (const p of G.po || []) { const S = sups()[p.s || 0]; if (!S || S.lead > 8 || !p.v) continue; G.cash += p.v; G.ap.push({ s: p.s || 0, v: p.v, due: now() + Math.round((p.day - G.day) * 1.4 + (G.diff === 'easy' ? 45 : 30)) * DAY }); } } Yard.init(G); Wel.init(G); Ops.init(G); Mg.init(G); Rc.init(G); G.inj = G.inj || [0, 0, 0, 0]; G.set = { shift: 1, rot: true, b1: 15, b2: 15, meal: 30, sat: false, hol: false, law: true, sup: 0, sup2: -1, iqc: 1, mix: 1, cure: 2, det: 0, vent: 0, ...G.set }; G.brand = { ...CO.brand(), vd: null, hat: null, ...G.brand }; CO.fixB(G.brand); G.ppe = { ...CO.ppe(), ...G.ppe }; G.sup = G.sup || CO.sup(G.ind); G.claims = G.claims || []; G.fixq = G.fixq || {}; G.poN = G.poN || 0; if (G.rawM === undefined) G.rawM = .01 + G.rawQ * .06; for (const o of G.objs) o.lv = o.lv || 1; { const d = (G.dept || []).find(d => d.id === 'qa'); if (d && d.n === '品管部' && d.s.length === 1 && d.s[0] === '品檢課') { d.n = '品質部'; d.s = HR.DEPT.find(x => x[0] === 'qa')[3].slice(); } } Org.init(G); Rev.init(G); Fac.init(G); Att.init(G); G.dt = G.dt || ''; G.m = { ...blankMonth(), ...G.m }; G.county = G.county || '台中市'; MS.up(G); if (G.aw === undefined && !G.objs.some(o => o.t === 'aisle')) G.aw = 1; Util.init(G); relayout(); if (!G.aw && G.objs.some(o => o.t === 'aisle')) { G.aw = 1; relayout(); if (A.nl.size || A.blocked.length) { G.aw = 0; relayout(); } } if (G.scr === undefined) { silo0(); relayout(); } Adm.init(G); if (!(G.scr >= 0)) G.scr = 0; Crew.up(G); return G; };
  let hold = 0; const wipe = o => { if (o.f) return; const a = Layout.rq(o), out = [], cut = []; for (const q of G.objs) { if (q === o || q.f || !FLR(q.t)) continue; const r = Layout.rq(q); if (r.x0 >= a.x1 || r.x1 <= a.x0 || r.y0 >= a.y1 || r.y1 <= a.y0) continue; out.push(q); for (let y = r.y0; y < r.y1; y++) for (let x = r.x0; x < r.x1; x++) if (x < a.x0 || x >= a.x1 || y < a.y0 || y >= a.y1) cut.push({ t: q.t, x: x / 2, y: y / 2, r: 0, q: 1 }); } if (!out.length) return; const s = new Set(out); G.objs = G.objs.filter(q => !s.has(q)); for (const c of cut) G.objs.push({ id: G.nid++, ...c, cond: 100, tool: 0, down: 0, why: '', pd: 0, pv: 0, lv: 1 }); };
  const bulk = f => { hold++; try { f(); } finally { hold--; } return relayout(); };
  const relayout = () => { if (hold) return A; Yard.G_ = G; if (G.yard) Yard.calc(G); A = Layout.analyze(G.site, G.objs); if (Layout.pin(G, A)) A = Layout.analyze(G.site, G.objs); for (const o of G.objs) o._nl = A.nl.has(o.id) ? 1 : 0; if (G.u) Util.calc(G); return A; };

  /* ---------- 設備 ---------- */
  function buy(t, x, y, r, f, ex) {
    const e = EQ[t]; const o = { id: G.nid++, t, x, y, r, cond: 100, tool: 0, down: 0, why: '', pd: 0, pv: 0, lv: 1 }; if (f) o.f = 1; if (ex) for (const k of ['sz', 'q', 'pi', 'po']) if (ex[k]) o[k] = ex[k]; if (t === 'imm') o.pr = G.objs.filter(q => q.t === 'imm').length % 4;
    G.objs.push(o); wipe(o); const c = MS.price(o); G.cash -= c; G.equipV += c; relayout(); return o;
  }
  function sell(id) { const o = G.objs.find(o => o.id === id), e = EQ[o.t]; const c_ = MS.price(o), v = Math.round(c_ * (G.open ? .45 * o.cond / 100 + .1 : 1)); G.cash += v; G.equipV -= c_; if (G.open) G.m.evt += 0; G.objs = G.objs.filter(q => q !== o); relayout(); return v; }
  function move(id, x, y, r) {
    const o = G.objs.find(o => o.id === id); if (o.x === x && o.y === y && o.r === r) return 0; o.x = x; o.y = y; o.r = r; wipe(o); let c = 0;
    if (G.open) { c = MS.mv(o); G.cash -= c; G.m.evt += c; if (EQ[o.t].st !== undefined) { o.down = Math.max(o.down, 8); o.why = '搬遷安裝'; } }
    relayout(); return c;
  }

  /* 升級：花錢、停機兩三天，換來產能、少故障、少不良 */
  const isM = o => EQ[o.t].st !== undefined ? MS.ops(o).length > 0 || o.t === 'pack' : o.t === 'imm' || o.t === 'crush' || o.t === 'pell', has = t => G.objs.some(o => o.t === t), runs = t => G.objs.some(o => o.t === t && !(o.down > 0) && ((o.ops || []).length || MS.ops(o) && !MS.ops(o).length));
  const upCost = o => (o.lv || 1) < 3 && (EQ[o.t].st !== undefined || o.t === 'imm') ? round(MS.price(o) * CO.UPK[o.lv || 1], 1000) : 0;
  function upgrade(id) { const o = G.objs.find(o => o.id === id), c = upCost(o); if (!c) return 0; o.lv = (o.lv || 1) + 1; G.cash -= c; G.equipV += c; if (G.open) { o.down = Math.max(o.down, CO.UPD[o.lv - 1]); o.why = '升級安裝'; } o.cond = 100; o.tool = 0; return c; }
  /* 每台成型機配一位成品檢，大台的做得快，檢的速度也跟著它 */
  const qk = () => { const l = G.objs.filter(o => o.t === 'weld'); return l.length ? Math.max(1, l.reduce((s, o) => s + MS.cap(o), 0) / l.length / EQ.weld.cap) : 1; };
  const capOf = o => MS.cap(o) * (o.t === 'qc' && Crew.on(G) ? qk() : 1) * (o.k || 1) * CO.LV[o.lv || 1] * (W.k === 'foam' && o.t === 'cnc' ? [0, 1.7, 1, .72][G.set.cure] : 1);
  /* 回收料：破碎和造粒都有人顧，才能把邊料摻回去。成型邊料約三成 */
  const SCRC = 1500, scrCap = () => Math.max(G.siloF ? 1 : 0, G.objs.filter(o => o.t === 'silo').length) * SCRC, scrLv = () => { const c = scrCap(); return c && G.scr > 5 ? clamp(Math.ceil(G.scr / c * 3), 1, 3) : 0; };
  const mixOf = () => Rc.mix(G);
  /* 舊存檔已經有破碎機和造粒機：送一座廢料料倉，放在破碎機旁邊；真的沒空位就當作接在破碎機上 */
  function silo0() {
    if (W.k !== 'foam' || G.scr !== undefined) return; G.scr = 0; const c = G.objs.find(o => o.t === 'crush'), p = G.objs.find(o => o.t === 'pell'); if (!c || !p || has('silo')) return; const S = SITES[G.site], q = Layout.center(c), r = Layout.center(p), l = []; G.scr = 300;
    for (let y = 0; y + 2 <= S.h; y++) for (let x = 0; x + 2 <= S.w; x++) { const o = { t: 'silo', x, y, r: 0 }; if (!Layout.canPlace(G.site, G.objs, o)) l.push([Math.hypot(x * 2 + 2 - q[0], y * 2 + 2 - q[1]) + .5 * Math.hypot(x * 2 + 2 - r[0], y * 2 + 2 - r[1]), o]); }
    l.sort((a, b) => a[0] - b[0]); const A0 = Layout.analyze(G.site, G.objs); for (const [, o] of l.slice(0, 60)) { const n = { id: G.nid, ...o, cond: 100, tool: 0, down: 0, why: '', pd: 0, pv: 0, lv: 1 }, A = Layout.analyze(G.site, G.objs.concat([n])); if ((!A0.ok || A.ok) && A.doors.length >= A0.doors.length && A.eff < A0.eff * 1.08 + 1) { G.nid++; G.objs.push(n); return; } } G.siloF = 1;
  }
  /* 丁烷外洩的每日機率 */
  const gasRisk = () => !has('gas') ? 0 : .004 * (G.set.det ? .6 : 1) * (G.set.vent ? .45 : 1) * (A.gasD < 10 ? 2.2 : 1) * (A.dryD < 10 ? 1.5 : 1) * .7 * [0, 1, .7, .5][G.set.pm + 1];
  const sups = () => SUPS[G.ind] || SUPS.metal, supPrice = i => MAT * G.alu * sups()[i].k * G.sup[i].k * Corp.matK(G.ind) * Adm.buyK();

  /* ---------- 員工 ---------- */
  function person(role, boost = 0) {
    const gi = Math.floor(rnd() * GIV.length), tr = pick(Object.keys(TRAITS)), sk = clamp(rr(.78, 1.08) + boost + TW.pool(G.county), .7, 1.2), w = round(ROLES[role].w * TW.wf(G.county) * (.86 + sk * .15), 500);
    return { id: G.nid++, n: pick(SUR) + GIV[gi], role, sk, mo: rr(62, 82), fa: rr(5, 20), tr, w: Math.max(w, G.mw * W.ms), st: 'ok', left: 0, days: 0, fix: '', slack: false, ot: 0, v: gi % 2 ? 2 + 3 * Math.floor(rnd() * 4) : Math.floor(rnd() * 4) * 3 + (rnd() < .5 ? 0 : 1), rk: 0, sh: 0, sec: G.nid % 2, al: 0 };
  }
  const cand = r => Wel.cand(person(r)), reCand = r => { G.cands = G.cands.filter(c => c.role !== r).concat([cand(r), cand(r), cand(r)]); };
  function genCands() { G.cands = Object.keys(ROLES).flatMap(r => [cand(r), cand(r), cand(r)]); }
  function hire(id) { const c = G.cands.find(c => c.id === id); G.cands = G.cands.filter(q => q !== c); G.staff.push(c); if (G.open) { G.cash -= m$(12000); G.m.hire += m$(12000); } if (!c.u) Org.fix(); if (Crew.on(G)) Crew.fit(G); return c; }
  function fire(id) { const p = G.staff.find(p => p.id === id); if (!G.open) { G.staff = G.staff.filter(q => q !== p); return 0; } const c = Math.round(p.w * (.5 + p.days / 260 * .5) + p.w / 3); G.cash -= c; G.m.hire += c; G.staff = G.staff.filter(q => q !== p); for (const q of G.staff) q.mo -= 3; return c; }
  function needOps() { let n = 0; for (const o of G.objs) if (MS.ops(o)) n += MS.ops(o).length; const im = G.objs.filter(o => o.t === 'imm').length; return n + (Crew.on(G) ? im : Math.ceil(im / 3)); }
  function autoStaff() {
    if (Crew.on(G)) return Crew.start(G); const n = needOps(), qa = Math.max(1, Math.round(n / 12)), mk = (r, k) => { for (let i = 0; i < k; i++) G.staff.push(person(r)); };
    G.staff = []; const V = W.v > 1; if (V) { mk('op', n - Math.max(4, qa)); mk('qa', Math.max(4, qa)); const s = SITES[G.site].tier || G.site, z = SZK[s] || 1; mk('tech', Math.max(2, Math.round(G.objs.filter(isM).length / 12))); mk('logi', Math.max(2, (Wel.need().find(x => x.r === 'logi') || { need: 2 }).need)); mk('sales', salesN()); mk('mgr', 1); mk('adm', Math.round(1 + z * .7) + 1); mk('buy', Math.max(1, Math.round(z / 3))); mk('clean', Ops.need()); mk('op', Math.max(2, Math.round(n / 26))); mk('logi', z > 2 ? 2 : 0); let f = G.objs.filter(o => o.t === 'fork').length + 1; for (const p of G.staff) if (p.role === 'logi' && f-- > 0) p.fk = 1; Org.lead(G); for (let i = 0, a = Math.max(1, Math.floor(G.staff.length * W.ms / 50)); i < G.staff.length && a; i++) if (G.staff[i].rk) { G.staff[i].aid = 1; a--; } return; } mk('op', n - qa); mk('qa', qa); const cn = G.objs.filter(o => o.t === W.key).length * EQ[W.key].cap / q$(177); mk('tech', Math.max(1, Math.round(cn / 5))); mk('logi', Math.max(1, Math.round(cn / 3.4))); mk('sales', salesN()); mk('mgr', 1);
  }
  const salesN = () => W.v > 1 && W.ms === 1 ? { s: 2, m: 4, l: 6, xl: 9 }[SITES[G.site].tier || G.site] : { s: 1, m: 2, l: 3, xl: 4 }[G.site];
  const here = p => p.st === 'ok';
  /* 現在是第幾班、這個人現在有沒有在上班。守法排班時，加班滿 46 小時就回家 */
  const cur = () => Att.cur(), isOT = () => Att.isOT();
  const on = p => here(p) && Math.min(p.sh || 0, G.set.shift - 1) === cur() && !(isOT() && G.set.law && p.ot >= 46) && !(HR.desk(p.role) && Att.R() && Att.pos(G.hour) >= 8);
  const dayH = () => Att.dayH();
  const staffCap = () => Math.round(SITES[G.site].maxStaff * (Att.R() ? Att.heads(Att.R()) : G.set.shift));
  const brkF = () => (480 - G.set.b1 - G.set.b2) / 450 * (1 - Adm.wcLoss());                     // 以上下午各休 15 分鐘為基準
  const canteen = () => G.objs.some(o => o.t === 'cant');
  /* 幹部涵蓋率：這一班的幹部帶得動幾成的人 */
  function cover(sh) { const l = G.staff.filter(p => here(p) && HR.FLOOR.includes(p.role) && (sh === undefined ? on(p) : Math.min(p.sh || 0, G.set.shift - 1) === sh)), n = l.filter(p => !p.rk).length; return n ? clamp(l.reduce((s, p) => s + (p.rk ? HR.RANK[p.rk].cov : 0), 0) / n, 0, 1) : 1; }
  /* 各班還缺幾個操作員 */
  const lack = () => Crew.on(G) && !Att.R() ? Array.from({ length: G.set.shift }, (_, k) => Crew.gap(k)) : Att.R() ? [Math.max(0, Att.lack(needOps()) - G.staff.filter(p => (p.role === 'op' || p.role === 'qa') && (p.rk || 0) < 2).length), 0] : Array.from({ length: G.set.shift }, (_, k) => Math.max(0, needOps() - G.staff.filter(p => (p.role === 'op' || p.role === 'qa') && (p.rk || 0) < 2 && Math.min(p.sh || 0, G.set.shift - 1) === k).length));
  function crewShift(k) {
    if (Crew.on(G)) { const n = Crew.hire(k); const c = n * m$(12000); G.cash -= c; G.m.hire += c; return n; }
    const n = lack()[k], add = [], mk = (r, c) => { for (let i = 0; i < c && G.staff.length + add.length < staffCap(); i++) { const p = person(r); p.sh = k; add.push(p); } };
    const has = r => G.staff.some(p => p.role === r && (p.sh || 0) === k); if (!G.staff.some(p => p.role === 'qa' && p.sh === k)) mk('qa', Math.min(1, n)); mk('op', n - add.length); if (!has('logi')) mk('logi', Math.max(1, G.staff.filter(p => p.role === 'logi' && !p.sh).length));
    const l = add.find(p => p.role === 'op'); if (l) { l.rk = 1; l.w = HR.pay(l); } G.staff.push(...add); Org.fix(); const c = add.length * m$(12000); G.cash -= c; G.m.hire += c; return add.length;
  }
  function promote(p) { if ((p.rk || 0) >= HR.top(p.role)) return 0; const w0 = p.w; p.rk = (p.rk || 0) + 1; p.w = Math.max(p.w, HR.pay(p)); p.mo = clamp(p.mo + 14, 0, 100); p.ask = 0; for (const q of G.staff) if (q !== p && q.role === p.role) q.mo += q.sk > p.sk + .06 ? -5 : 1; return p.w - w0; }
  function eff(p) { return p.sk * (.72 + .36 * p.mo / 100) * (1 - p.fa * .0032) * (p.slack ? .3 : 1) * Ops.effK() * (p.nw && p.days < 10 ? DIFFS[G.diff].nw : 1) * (p.ct === G.day ? .6 : 1) * HR.EFF[Math.max(0, Math.min(p.sh || 0, G.set.shift - 1))]; }
  /* 指派：先讓每站至少一台能動，再補產能最低的站；品管優先檢驗 */
  function assign() {
    Att.roll();
    for (const o of G.objs) o.ops = []; for (const p of G.staff) p.at = 0;
    const free = new Set(G.staff.filter(p => on(p) && (p.role === 'op' || p.role === 'qa') && (p.rk || 0) < 2 && Crew.table(p))), ST = [0, 1, 2, 3, 4].map(st => G.objs.filter(o => EQ[o.t].st === st && MS.ops(o).length && o.down <= 0 && !o._nl)), N = o => MS.ops(o).length;
    /* 先把已經有人的那一台補滿，再開下一台 */
    const slot = st => { let e = null; if (Crew.on(G) && st === EQ.weld.st) { /* 成型機平均分人，不會有一台空著 */ for (const o of ST[st]) if (o.ops.length < N(o) && (!e || o.ops.length < e.ops.length)) e = o; return e; } for (const o of ST[st]) { const n = o.ops.length; if (n >= N(o)) continue; if (n) return o; e = e || o; } return e; };
    const put = (p, o) => { o.ops.push(p.id); p.at = o.id; free.delete(p); };
    for (const p of [...free]) if (p.fix !== '') { const o = slot(+p.fix); if (o) put(p, o); }
    for (const p of [...free]) if (p.role === 'qa') { const o = slot(EQ.qc.st); if (o) put(p, o); }
    const cap = st => G.objs.reduce((s, o) => s + (EQ[o.t].st !== st ? 0 : !N(o) ? capOf(o) : o.ops.length ? MS.cap(o) * o.ops.length / N(o) : 0), 0), C = [0, 1, 2, 3, 4].map(cap);
    const L = [...free].sort((a, b) => (Crew.on(G) ? (a.rk || 0) - (b.rk || 0) : 0) || b.sk - a.sk), US = new Map(Org.all(G).map(c => [c.id, c.st])), Q = new Map(); let i = 0; for (const p of L) { if (!Q.has(p.u)) Q.set(p.u, []); Q.get(p.u).push(p); }
    /* 先派負責這一站的課，沒有人了再跟別課借 */
    const who = st => { let a = null, b = null; for (const [u, q] of Q) { if (!q.length) continue; const s = US.get(u); if (s && s.includes(st)) { if (!a || q.length > a.length) a = q; } else if (!b || q.length > b.length) b = q; } return (a || b || []).shift(); };
    for (; i < L.length; i++) { let b = -1, bo = null; for (let st = 0; st < 5; st++) { const o = (b < 0 || C[st] < C[b]) && slot(st); if (o) { b = st; bo = o; } } if (!bo) break; const p = who(b); if (!p) break; put(p, bo); C[b] += MS.cap(bo) / N(bo); }
    const nx = o => { const p = who(-1); if (p) put(p, o); };
    for (const t of ['pell', 'crush']) for (const o of G.objs) if (o.t === t && N(o) && !(o.down > 0) && !o._nl) nx(o); G.objs.filter(o => o.t === 'imm').forEach((o, k) => { if (Crew.on(G) ? !(o.down > 0) && !o._nl : k % 3 === 0) nx(o); });
  }
  let idm = null; const byId = id => { if (!idm || idm.s !== G.staff || idm.n !== G.staff.length) { idm = { s: G.staff, n: G.staff.length, m: new Map(G.staff.map(p => [p.id, p])) }; } return idm.m.get(id); };
  function machCap(o) {
    const e = EQ[o.t], ep = MS.ops(o); if (o.down > 0 || o._nl) return 0; if (o.t === 'saw' && EQ.gas && !has('gas')) return 0; const u_ = o._u === undefined ? 1 : o._u; if (e.ops && !e.ops.length) return capOf(o) * u_; let s = 0; for (const id of o.ops || []) { const p = byId(id); if (p) s += eff(p); }
    return capOf(o) * u_ * s / ep.length * (o.cond < 40 ? .85 : 1) * (G.flags.power ? .6 : 1) * brkF();
  }
  /* 注塑機自動生產。泡沫廠每台 1 人 */
  const injOn = o => { if (Crew.on(G)) return !(o.down > 0) && !o._nl && (o.ops || []).length > 0; const l = G.objs.filter(q => q.t === 'imm'), k = l[Math.floor(l.indexOf(o) / 3) * 3]; return !(o.down > 0) && !o._nl && k && (k.ops || []).length > 0; };
  const injDem = p => INJ[p].dem * Math.min(8, .2 + .8 * G.sc) * SEASON[G.mo] ** .5;
  /* 各站目前每日產能；ideal 是全部機台、全員正常時 */
  function caps(ideal) { const c = [0, 0, 0, 0, 0]; for (const o of G.objs) { const s = EQ[o.t].st; if (s !== undefined) c[s] += ideal ? capOf(o) : machCap(o); } return c; }
  function neck() { const c = caps(); let k = 0; for (let i = 1; i < 5; i++) if (c[i] < c[k]) k = i; return k; }
  function trans() {
    /* 倉管能負擔多少搬運；需求隨距離、塞車增加 */
    const cw = Crew.on(G), L = G.staff.filter(p => p.role === 'logi' && on(p) && (!cw || (p.rk || 0) < 2)), fk = Fac.forks(L), n = A.legs.length; let cap = L.length ? 0 : q$(130), cf = 0;
    L.sort((a, b) => eff(b) - eff(a)).forEach((p, i) => { const v = q$(400) * eff(p); cap += v; if (i < fk) cf += v; }); /* 機台之間的半成品由作業員自己送，倉儲的人只管原料和成品 */ if (cw) cap += q$(400) * Crew.PUSH * G.staff.reduce((s, p) => s + (p.at && p.role === 'op' ? eff(p) : 0), 0);
    /* 每件分鐘：手推的段和堆高機的段分開算；堆高機快 2.6 倍，但只有開得到車的人能做 */
    const J = 1 + Math.min(.6, A.jam * .055); let ph = 0, pf = 0; A.legs.forEach((l, i) => { const m = (1.6 + l.e / 16.5) / 40; if (fk && Mv.is(G, Mv.seg(l.i, 8))) pf += m / Mv.F; else ph += m; }); if (n) { if (fk && Mv.is(G, 'raw')) pf += Yard.F.m / 1600 / Mv.F; else ph += Yard.F.m / 1600; } ph *= J; pf *= J; const per = n ? ph + pf : 1;
    const k = (1 + G.imp.tr) * (A.strict && A.blocked.length ? .35 : 1); cap *= k; cf *= k; /* 堆高機不夠用時，剩下的還是用手推，比較慢 */ const x0 = cap / per, max = !pf || !L.length || cf / pf >= x0 ? x0 : (cap - cf + cf * Mv.F) / (pf * Mv.F + ph); return { cap, per: cap / Math.max(1e-9, max), ph, pf, max, fk };
  }
  const rawCap = () => G.objs.filter(o => o.t === 'rack').length * EQ.rack.store + Yard.F.raw;
  const fgCap = () => q$(300) + G.objs.filter(o => o.t === 'store').length * EQ.store.fg + Yard.F.fg;
  const backlog = () => G.orders.reduce((s, o) => s + o.q - o.sent, 0);
  /* 不良率拆成五個來源，客訴追查也用這一組 */
  function causes() { const c = causes_(); c.proc += Yard.F.dust || 0; c.man *= 1 + Util.U.dk * .9; return c; }
  function causes_() {
    const cn = G.objs.filter(o => o.t === W.key), av = f => cn.length ? cn.reduce((s, o) => s + f(o), 0) / cn.length : 0, tw = av(o => Math.max(0, o.tool - 55) / 45), mc = av(o => Math.max(0, 74 - o.cond) / 74 + (o.lv > 1 ? -.02 * (o.lv - 1) : 0));
    const w = G.staff.filter(p => p.at), fa = w.length ? w.reduce((s, p) => s + p.fa, 0) / w.length : 0, sk = w.length ? w.reduce((s, p) => s + p.sk, 0) / w.length : .9, qn = G.staff.filter(p => p.role === 'qa' && on(p)).length;
    if (EQ.gas) { const mx = Rc.bad(mixOf()), cu = [0, .026, .005, .001][G.set.cure]; const c = { raw: G.rawM + mx, tool: tw * .05, mach: Math.max(0, .002 + mc * .05), man: .003 + fa * .0004 + Math.max(0, 1 - sk) * .06, proc: cu + (qn > 2 ? .003 : .006) + (Org.has('ipqc') ? 0 : .004) }; c.man *= Fac.trK(); c.man *= 1 - Math.min(.5, G.imp.q); for (const k in c) if (G.fixq[k] > G.day) c[k] *= .4; return c; }
    const c = { raw: G.rawM, tool: tw * .05, mach: Math.max(0, .002 + mc * .05), man: .003 + fa * .0004 + Math.max(0, 1 - sk) * .06, proc: (qn > 2 ? .007 : .011) + (Org.has('ipqc') ? 0 : .004) }; c.man *= Fac.trK(); c.man *= 1 - Math.min(.5, G.imp.q); for (const k in c) if (G.fixq[k] > G.day) c[k] *= .4; return c;
  }
  const defect = () => clamp(Object.values(causes()).reduce((a, b) => a + b, 0), .008, .3);
  /* 這批不良最可能的來源，依比重抽 */
  function topCause() { const c = causes(); let t = 0; for (const k in c) t += c[k] ** 1.6; let x = rnd() * t; for (const k in c) if ((x -= c[k] ** 1.6) <= 0) return k; return 'proc'; }
  function claim(d) { G.m.clm++; const e = { id: G.nid++, t: now(), c: d.c, q: d.q, k: d.k, st: 'open', n: 0 }; G.claims.unshift(e); if (G.claims.length > 24) G.claims.pop(); return e; }
  /* 追查客訴：選對原因，那一類不良 40 個工作天內少六成 */
  function probe(id, k) {
    const e = G.claims.find(e => e.id === id); if (!e || e.st === 'done') return null; e.n++; const ok = e.k === k, c = m$(ok ? 24000 : 9000); G.cash -= c; G.m.ret += c; e.tr = (e.tr || []).concat(k);
    if (ok) { e.st = 'done'; e.d = now(); G.fixq[k] = G.day + 40; G.trust[e.c] = clamp(G.trust[e.c] + (e.n === 1 ? 7 : 3), 0, 100); } else { G.trust[e.c] = clamp(G.trust[e.c] - 2, 0, 100); } return ok;
  }
  function catchRate() { const q = G.staff.filter(p => p.role === 'qa' && on(p)).length; return clamp((Org.has('fqc') ? .78 : .73) + Math.min(q, 2) * .065 - A.noise * .22 - (1 - Util.U.qc) * .16, .5, .97); }
  const unitVar = () => MAT * (1 - mixOf() * .8) * G.alu * sups()[G.set.sup || 0].k * Corp.matK(G.ind) / .965 + PACKC + 19 * W.ms / W.qs;     // 每件變動成本（材料、包材、運費、電）
  /* 原料漲跌會反映一部分到報價；大廠合約通常會約定調價 */
  const price0 = () => BASE_PRICE * (G.pk || 1) * SEASON[G.mo] ** .35 * (1 - G.comp) * (1 + (G.alu - 1) * MAT / BASE_PRICE * (W.stg ? .8 : .35));
  const fixedMonth = () => { const w = G.staff.reduce((s, p) => s + p.w, 0) * HR.bur + Yard.secCost(G); return { wage: w, rent: rentOf(), dep: G.equipV / 84, int: G.loan * G.rate / 1200, maint: maintMonth() }; };
  const rentOf = () => Math.round(SITES[G.site].rent * (G.rk0 || SITES[G.site].rk || 1) * TW.rent(G.county)) + (G.xrent || 0);
  const maintMonth = () => G.objs.filter(isM).length * m$([0, 2600, 5200][G.set.pm]) + G.objs.filter(o => o.t === W.key).length * m$(2600) * 70 / G.set.tool;
  function bep() { const f = fixedMonth(), t = f.wage + f.rent + f.dep + f.int + f.maint, p = avgPrice(), v = unitVar(); return { fix: t, price: p, v, q: t / Math.max(1, p - v) }; }
  function avgPrice() { let q = 0, s = 0; for (const o of G.orders) { q += o.q; s += o.q * o.p; } return q ? s / q : price0(); }
  /* 近 5 日平均產出 */
  const rate = () => { const h = G.dayHist.slice(-5); return h.length ? h.reduce((s, d) => s + d.made, 0) / h.length : Math.min(...caps()) * .96; };
  const off = d => Att.off(d);
  const workdays = t => { let n = 0; for (let d = now() + DAY; d <= t; d += DAY) { if (!off(new Date(d))) n++; } return n; };
  /* 可承諾量：這天到期、以及之後每一張已接的單，都要還做得完。產出抓九五折當緩衝。 */
  const atp = due => { const r = rate() * .95, free = d => G.fg + Math.max(0, workdays(d) - .5) * r - G.orders.filter(o => o.due <= d).reduce((s, o) => s + o.q - o.sent, 0); return Math.max(0, Math.min(free(due), ...G.orders.filter(o => o.due > due).map(o => free(o.due)))); };

  /* ---------- 訊息與決策 ---------- */
  const say = (k, s, c = 0) => { G.log.unshift({ t: now(), h: G.hour, k, s, c }); if (G.log.length > 60) G.log.pop(); if (Sim.onSay) Sim.onSay(k, s, c); };
  const fire_ = (k, d = {}, days = 2) => { if (G.ev.some(e => e.k === k && k !== 'quit') || G.ev.length > 4) return; const e = { id: G.nid++, k, d, exp: G.day + days }; G.ev.push(e); if (Sim.onEvent) Sim.onEvent(e); };
  /* 決策日誌：先記預期，過幾天寫入結果 */
  function decide(e, i) {
    const T = Events[e.k], L = T.opts(e.d, G), o = L[i] || L[0], ti = T.title(e.d, G); G.ev = G.ev.filter(q => q !== e);
    const res = o.f(); G.dec.unshift({ t: now(), ti, n: o.n, r: res || o.e, k: e.k }); if (G.dec.length > 30) G.dec.pop(); return res;
  }

  /* ---------- 訂單 ---------- */
  const qst = () => niceQ(q$(100));
  function offer(ci, rush) {
    const c = CLIENTS[ci], scale = G.sc, q = round(q$(rr(1500, 3600)) * c.sz * scale * G.dem[ci] * SEASON[G.mo] * (rush ? .3 : 1), qst());
    const lead = rush ? 6 : Math.round(rr(14, 28) * (W.lead || 1)); const p = round(price0() * c.pf * rr(.97, 1.04) * (rush ? 1.17 : 1) * (c.fx ? G.fx : 1));
    return { id: G.nid++, c: ci, q: Math.max(3 * qst(), q), p, lead, terms: c.terms, exp: G.day + (rush ? 2 : 5), pen: 3, rush: !!rush, neg: 0 };
  }
  function accept(o) { G.offers = G.offers.filter(q => q !== o); if (W.noship) G.cash += o.q * o.p * .1; G.orders.push({ id: o.id, c: o.c, q: o.q, p: o.p, due: now() + o.lead * DAY, terms: o.terms, sent: 0, late: 0, t: now(), rush: o.rush }); G.trust[o.c] = clamp(G.trust[o.c] + 1, 0, 100); }
  function reject(o) { G.offers = G.offers.filter(q => q !== o); G.trust[o.c] = clamp(G.trust[o.c] - (o.rush ? 2 : 1), 0, 100); }
  function haggle(o) {
    const s = Adm.work('sales'), ch = clamp(.32 + s * .12 + G.trust[o.c] / 400 - o.neg * .25, .08, .85); o.neg++;
    if (rnd() < ch) { const up = rr(.02, .05); o.p = Math.round(o.p * (1 + up)); return { ok: 1, ch }; }
    if (rnd() < .3) { G.offers = G.offers.filter(q => q !== o); return { ok: -1, ch }; } return { ok: 0, ch };
  }
  /* 困難模式才算營業稅：開發票先收 5%，進貨先付 5%，每兩個月結算 */
  const vt = () => DIFFS[G.diff].vat ? .05 : 0;
  const bill = (o, q) => { const v = q * o.p; G.m.rev += v; G.m.sold += q; G.vat += v * vt(); G.ar.push({ c: o.c, v: v * (W.noship ? .9 : 1) * (1 + vt()), due: now() + o.terms * DAY }); };
  function shipping() {
    if (G.flags.storm) return; let trucks = Math.max(1, Yard.F.tk - (Org.has('out') ? 0 : 1) - (G.exp ? 1 : 0)); const own = Corp.P ? Corp.P.fleet : 0; let ft = own; if (G.flags.driver) trucks = Math.max(1, own);
    for (const o of G.orders.slice().sort((a, b) => a.due - b.due)) {
      const c = CLIENTS[o.c];
      while (trucks > 0 && o.sent < o.q && G.fg > 0) {
        const rem = o.q - o.sent, load = Math.floor(Math.min(W.truck, rem, G.fg + 1e-6)); if (load < 1) break;
        const urgent = o.due - now() <= DAY * 2; if (load < Math.min(W.truck, rem) && !urgent) break; if (G.set.full && load < W.truck * .7 && load < rem && !urgent) break;
        const badShare = G.fg ? G.fgBad / G.fg : 0, bad = load * badShare; G.fg -= load; G.fgBad = Math.max(0, G.fgBad - bad); o.sent += load; trucks--;
        const jam = G.flags.jam ? .6 : 0, km = TW.km(G.county, c.at), cost = W.noship ? 0 : Math.round(TW.fee(km, TW.sea(G.county, c.at)) * G.fuel * (ft-- > 0 ? .38 : G.flags.driver ? 1.3 : 1) * (G.flags.alt ? 1.15 : 1));
        G.cash -= cost; G.m.ship += cost; G.m.ship_n++; G.ships.push({ o: o.id, c: o.c, q: load, eta: 1 + Math.round((km / 55 + (TW.sea(G.county, c.at) ? 10 : 0) + jam * (G.flags.alt ? .3 : 2)) * 1), h: 0, bad, p: o.p, terms: o.terms, due: o.due });
        if (Sim.onShip) Sim.onShip(o, load);
      }
    }
    for (const o of G.orders.filter(o => o.sent >= o.q)) {
      G.orders = G.orders.filter(q => q !== o); const on = !o.late; on ? G.m.onT++ : G.m.late++; G.streak = on ? G.streak + 1 : 0; G.trust[o.c] = clamp(G.trust[o.c] + (on ? 5 : -2), 0, 100);
      say(on ? 'good' : 'warn', CLIENTS[o.c].n + ' ' + o.q.toLocaleString() + ' 件' + (on ? '準時交完' : '交完，但遲到了'), o.c);
    }
  }
  function arrive() {
    for (const s of G.ships.slice()) {
      if (++s.h < s.eta) continue; G.ships = G.ships.filter(q => q !== s); let q = s.q;
      if (P(.012)) { const l = Math.round(q * rr(.05, .2)); q -= l; fire_('damage', { c: s.c, q: l, v: l * s.p }, 3); }
      bill({ c: s.c, p: s.p, terms: s.terms }, q); { const b = G.acc = G.acc || {}; b[s.c] = (b[s.c] || 0) + s.bad; if (b[s.c] >= q$(14)) { G.rets.push({ k: topCause(), c: s.c, q: b[s.c], p: s.p, day: G.day + Math.round(rr(3, 8)) }); b[s.c] = 0; } }
    }
  }

  /* ---------- 每小時 ---------- */
  const lose = (k, q) => { G.m.lost[k] = (G.m.lost[k] || 0) + q; };
  /* 早上的點名和幹部的安排，先跑完才開準備會議 */
  function morning() { if (G.hour === 0 && !G.ds && !G.over) { dayStart(); G.ds = 1; Mg.morning(); } }
  function hour() {
    if (G.over) return; morning(); if (G.over) return;
    const H = dayH(), storm = G.flags.storm, cv = cover();
    if (!storm) {
      for (const p of G.staff) if (!on(p)) p.slack = false; else { const mg = G.staff.some(q => q.role === 'mgr' && here(q)); const lz = (p.tr === 'lazy' ? .16 : .035) * (1.5 - p.mo / 100) * (mg ? .6 : 1.25) * (1.3 - .6 * cv) * DIFFS[G.diff].p * Ops.slackK() * (G.mg.eye === G.day ? .6 : 1); p.slack = p.role !== 'mgr' && rnd() < lz + (p.slack ? .25 : 0); }
      Ops.hour(); Mg.hour(); Fac.hour(); assign(); const c = caps(), id = caps(1), T = trans(), tmax = T.max / 8; const before = G.wip.slice(), act = [0, 0, 0, 0, 0], ks = EQ[W.key].st;
      let mix = mixOf(); const limit = [1, 1, 1, 1, 1].map(() => q$(1600) * (W.v > 1 ? Math.max(1, G.sc) : 1)); const dr = defect(), cr = catchRate(), RW = 22 * W.ms / W.qs, qi = EQ.qc.st;
      /* 由後往前算，避免同一小時一路流到底 */
      const fgRoom = Math.max(0, fgCap() - G.fg);
      let mv = tmax * 5.2;                                       // 五段搬運共用的人力
      for (let i = 4; i >= 0; i--) {
        const src = i ? G.wip[i - 1 + 0] : G.raw, room = i === 4 ? fgRoom : limit[i] - G.wip[i];
        let q = Math.min(c[i] / 8, src, Math.max(0, room), mv); if (q < 0) q = 0; mv -= q * 1; act[i] = q;
        if (i) G.wip[i - 1] -= q; else { if (q) mix = Math.min(mix, G.rec / q); if (mix) G.rec -= q * mix; G.raw -= q * (1 - mix); G.m.rec += q * mix; }
        if (i === qi) { const d = q * dr, caught = d * cr; const rw = caught * .35; G.m.rew += rw; G.cash -= rw * RW; G.m.maint += rw * RW; if (qi === 4) { const g = q - caught + rw; G.fg += g; G.fgBad += d - caught; G.m.made += g; G.today.made += g; } else { G.wip[i] += q - caught + rw; G.bad += d - caught; } G.m.scrap += caught - rw; G.m.inp += q; const cz = causes(); G.m.stq[0] += q * cz.raw; G.m.stq[1] += q * (cz.tool + cz.mach); G.m.stq[2] += q * cz.proc; G.m.stq[4] += q * cz.man; }
        else if (i === 4) { const b = G.wip[3] + q > 0 ? G.bad * q / (G.wip[3] + q) : 0; G.bad -= b; G.fg += q; G.fgBad += b; G.m.made += q; G.today.made += q; }
        else G.wip[i] += q;
      }
      /* 成型的邊料約三成，加上不良品，打碎後進料倉；滿了就載走 */
      if (Rc.on()) Rc.hour(act[EQ.weld.st] * .3);
      if (act[0]) { const u = MAT * G.alu * sups()[G.set.sup || 0].k * Corp.matK(G.ind); G.m.mat += act[0] * u * (1 - mix * .95); if (EQ.gas) { const g = act[0] * 3.2; G.cash -= g; G.m.mat += g; } }
      for (const o of G.objs) if (o.t === 'imm' && injOn(o)) { const x = INJ[o.pr || 0]; if (G.inj[o.pr || 0] > injDem(o.pr || 0) * 12) continue; const n = x.cap / 8 * CO.LV[o.lv || 1] * (G.flags.power ? .6 : 1) * (o.cond < 40 ? .85 : 1), v = n * x.mat * G.alu; G.inj[o.pr || 0] += n; G.m.injQ += n; G.cash -= v; G.m.mat += v; } G.m.mat += act[4] * PACKC;
      G.m.trans += T.per * act[4];
      for (let i = 0; i < 5; i++) { G.today.act[i] += act[i]; G.today.cap[i] += c[i] / 8; }
      /* 損失歸因：以理想瓶頸為基準 */
      let k = 0; for (let i = 1; i < 5; i++) if (id[i] < id[k]) k = i; const ideal = id[k] / 8, got = act[k]; let gap = ideal - got;
      if (gap > q$(.5) && G.open) {
        const take = (n, v) => { v = Math.min(gap, Math.max(0, v)); if (v > q$(.01)) { lose(n, v); gap -= v; } };
        let dn = 0, ab = 0, nl = 0; for (const o of G.objs) if (EQ[o.t].st === k) { const e = { ops: MS.ops(o) }; if (o._nl) nl += capOf(o) / 8; else if (o.down > 0) dn += capOf(o) / 8; else if ((o.ops || []).length < e.ops.length) ab += capOf(o) / 8 * (G.vv && (o.t === 'weld' || o.t === 'qc') && Crew.on(G) ? Math.max(0, 1 - o.ops.reduce((s, i) => s + (byId(i) ? eff(byId(i)) : 0), 0) / e.ops.length) : 1 - (o.ops || []).length / e.ops.length); }
        if (G.flags.power) take('限電', ideal * .4); take('走道沒接到', nl); take('停機', dn); take('缺人', ab);
        const src = k ? before[k - 1] : 0; if (k === 0 ? G.raw < 1 : src < c[k] / 8 && G.raw < 1) take('缺料', gap);
        if (fgRoom < c[4] / 8) take(backlog() > G.fg ? '等出貨' : '沒有訂單', gap); if (mv < 1) take('搬運來不及', gap);
        let sl = 0, lo = 0; for (const o of G.objs) if (EQ[o.t].st === k && !(o.down > 0)) for (const i of o.ops || []) { const p = byId(i); if (!p) continue; const u = capOf(o) / 8 / MS.ops(o).length; if (p.slack) sl += u * .65; else lo += u * Math.max(0, 1 - eff(p)); }
        take('偷懶', sl); take('效率不足', lo); take('前後站不平衡', gap);
      }
      /* OEE：可用、表現、品質（CNC） */
      const cn = G.objs.filter(o => o.t === W.key); if (cn.length) { G.m.oee[0] += cn.filter(o => !(o.down > 0) && (o.ops || []).length).length / cn.length; G.m.oee[1] += Math.min(1.1, act[ks] / Math.max(1, cn.filter(o => !(o.down > 0) && (o.ops || []).length).reduce((s, o) => s + capOf(o), 0) / 8)); G.m.oee[2] += 1 - dr; G.m.oee[3]++; }
      let kw = 6; for (const o of G.objs) if (EQ[o.t].kw && !(o.down > 0)) kw += MS.kw(o); kw += G.u.l.length * .15; const cost = kw * m$(KWH) * 1.15 * (1 - Math.min(.3, G.imp.e)) * Yard.F.kwf * (DIFFS[G.diff].heat && G.mo > 4 && G.mo < 9 ? 1.18 : 1); G.m.elec += cost; const over = kw - SITES[G.site].kw * Yard.F.cap; if (over > 0) G.m.elec += over * m$(12);
      for (const o of G.objs) {
        if (o.down > 0) { const t = G.staff.filter(p => p.role === 'tech' && on(p)); const sp = o.why === '故障' ? (o.vend ? 2.2 : t.length ? (Util.has('shop') ? 1.4 : 1) * Ops.repK() * (o.pri ? 1.5 : 1) * Math.min(1.6, t.reduce((s, p) => s + eff(p), 0) / Math.max(1, G.objs.filter(q => q.down > 0 && q.why === '故障' && !q.vend).length)) : .25) : 1; o.down -= sp; if (o.down <= 0) { o.down = 0; if (o.why === '故障') { o.cond = Math.max(o.cond, 82); say('good', EQ[o.t].n + '修好了，恢復生產'); } o.why = ''; o.vend = 0; } }
        else if (isM(o)) { o.cond = Math.max(5, o.cond - .055 * (isOT() ? 1.4 : 1)); if (o.t === W.key && act[ks]) { o.tool += .85; if (o.tool >= G.set.tool) { o.tool = 0; G.cash -= m$(2600); G.m.maint += m$(2600); } } }
      }
      if (G.hour === 3 || G.hour === 7 || G.hour === 11) shipping(); arrive();
      if (isOT()) for (const p of G.staff) if (on(p)) { const py = Att.pay(), w = p.w / 240 * py.k; p.ot = (p.ot || 0) + py.o; if (py.hol) G.m.spec++; G.cash -= w; G.m.wage += w; G.m.ot += w; G.m.otH++; if (G.dt) { p.fa = Math.min(100, p.fa + .3); p.mo -= p.nf ? .24 : .12; } else { p.fa = Math.min(100, p.fa + 1.5); p.mo -= p.nf ? .3 : .16; } }
    }
    G.hour++; if (G.hour >= H) dayEnd();
  }

  /* ---------- 每日 ---------- */
  const marks = () => ({ rev: G.m.rev, sold: G.m.sold, scrap: G.m.scrap, inp: G.m.inp, ship: G.m.ship_n, bd: G.m.bd, cash: G.cash + G.petty, onT: G.m.onT, late: G.m.late });
  function closeDay() {
    const a = G.d0 || marks(), b = marks(), k = G.staff.length; G.last = { t: now(), made: Math.round(G.today.made), plan: Math.round(Math.min(...caps(1)) * .85 * dayH() / 8), att: G.staff.filter(here).length, n: k, mo: k ? G.staff.reduce((s, p) => s + p.mo, 0) / k : 0, log: G.log.filter(l => l.t === now()).slice(0, 7).map(l => [l.k, l.s]) }; for (const x in b) G.last[x] = b[x] - a[x];
  }
  function dayStart() {
    G.d0 = marks();
    G.today = { made: 0, act: [0, 0, 0, 0, 0], cap: [0, 0, 0, 0, 0] }; const F = G.flags; for (const k in F) if (typeof F[k] === 'number' && --F[k] <= 0) delete F[k];
    for (const p of G.staff) {
      p.days++; p.slack = false;
      if (p.st !== 'ok') { if (--p.left <= 0) { p.al2 = 0; p.st = 'ok'; say('info', p.n + '回來上班了'); } else { if (p.st !== 'al') G.m.sick++; continue; } }
      { const q = p.days < 126 ? 0 : p.days < 252 ? 3 : p.days < 504 ? 7 : p.days < 756 ? 10 : 14; if (q > (p.al || 0) - (p.alb || 0) && rnd() < .035) { p.st = 'al'; p.left = 1; p.al = (p.al || 0) + 1; continue; } if (p.days % 252 === 0) p.alb = p.al || 0; }
      const pa = (.008 + p.fa * .00035 + Math.max(0, 60 - p.mo) * .0006) * (p.tr === 'frail' ? 2.4 : 1) * (G.ppe.mask ? .85 : 1) * [1, .95, .85][Wel.med()];
      if (P(pa * Yard.F.abs)) { p.st = 'sick'; p.ab = (p.ab || 0) + 1; p.left = 1 + Math.floor(rnd() * 3); G.m.sick++; if (p.role === 'op' || p.role === 'qa') fire_('sick', { id: p.id, d: p.left }, 1); else say('warn', p.n + '（' + ROLES[p.role].n + '）請假 ' + p.left + ' 天'); }
      else if (p.at && P(.00035 * (1 + p.fa / 30) * A.inj * (1 + A.jam * .08) * (F.safe ? .3 : 1) * (1 + Util.U.dk) * Yard.F.inj * CO.risk(G) * Ops.injK() * Fac.injK())) { p.st = 'hurt'; p.left = Math.max(2, Math.round((6 + rnd() * 10) * Wel.hurtK())); fire_('injury', { id: p.id, d: p.left }, 2); }
      p.sk = Math.min(1.25, p.sk + (p.tr === 'quick' ? .0022 : .0009));
    }
    for (const p of G.staff.slice()) if (p.quit && G.day >= p.quit) { G.staff = G.staff.filter(q => q !== p); G.m.quit++; say('bad', p.n + '（' + ROLES[p.role].n + '）離職了，記得補人'); for (const q of G.staff) q.mo -= 1; }
    G.m.attN += G.staff.length; G.m.att += G.staff.filter(here).length; G.m.inv += G.raw; G.m.plan += Math.min(...caps(1)) * .85 * dayH() / 8;
    machines(); supply(); market(); people(); G.day && G.day % 5 === 0 && genCands();
    assign();
  }
  function machines() {
    const cn = G.objs.filter(isM);
    for (const o of cn) {
      if (o.down > 0) continue; const w = (100 - o.cond) / 100;
      if (P((.0016 + w * w * .055) * CO.BDK[o.lv || 1]) && o.t !== 'qc') { o.down = Math.round(rr(6, 15)); o.why = '故障'; G.m.bd++; const parts = round(m$(rr(8000, 42000)), 1000); G.cash -= parts; G.m.maint += parts; fire_('break', { id: o.id, h: o.down, parts }, 2); say('bad', EQ[o.t].n + '故障停機', o.id); }
      const every = [0, 22, 11][G.set.pm]; if (every && (G.day + o.id) % every === 0 && G.day) { o.cond = Math.min(100, o.cond + 24); o.down = Math.max(o.down, 1.5); o.why = '保養'; G.cash -= m$(2600); G.m.maint += m$(2600); }
      if (o.cond < 45 && !o.asked && o.t === W.key) { o.asked = 1; fire_('old', { id: o.id }, 4); }
    }
  }
  /* 材料貨款：到貨後月結，不是下單就付。急買、進口和困難模式的前三張單要先付現 */
  const payD = (si, spot) => spot || sups()[si].lead > 8 || (DIFFS[G.diff].vat && G.poN < 3) ? 0 : G.diff === 'easy' ? 45 : 30;
  function payFor(v, si, spot, S) { const d = payD(si, spot); if (!d) { G.cash -= v; return; } (G.ap = G.ap || []).push({ s: si, v, due: now() + Math.round(S.lead * 1.4 + d) * DAY }); }
  /* 往後 n 天的帳戶餘額：已經知道什麼時候會進來、什麼時候要付的錢，逐日加減 */
  function cashF(n = 75) {
    const f = fixedMonth(), r = rate(), a = [], el = G.m.days ? G.m.elec / G.m.days : 0, sh = G.m.days ? (G.m.ship + (G.m.night || 0) + G.m.food) / G.m.days : 0, pr = Math.min(G.loan, G.loan0 / 84); let c = G.cash, e = G.m.elec, lo = c, at = 0, raw = G.raw + G.po.reduce((s, p) => s + p.q, 0), dd = payD(G.set.sup || 0); const t0 = now(), F = [], bl = backlog(), al = [...G.ar.map(x => [CLIENTS[x.c].terms, x.v]), ...G.orders.map(o => [o.terms, (o.q - o.sent) * o.p])], tv = al.reduce((s, x) => s + x[1], 0), T = tv ? Math.round(al.reduce((s, x) => s + x[0] * x[1], 0) / tv) : 45, sl = bl > r * 3 ? r * .94 * avgPrice() : Math.min(r, bl / 3) * avgPrice();
    for (let i = 1; i <= n; i++) {
      const t = t0 + i * DAY, d = new Date(t); for (const x of G.ar) if (Math.max(t0 + DAY, x.due) === t) c += x.v; for (const x of G.ap || []) if (Math.max(t0 + DAY, x.due) === t) c -= x.v; for (const x of F) if (x[0] === t) c -= x[1];
      if (!off(d)) { F.push([t + (T + 1) * DAY, -sl]); c -= sh; e += el; raw -= r; if (raw < G.set.rop) { raw += G.set.lot; const v = G.set.lot * supPrice(G.set.sup || 0); if (dd) F.push([t + dd * DAY, v]); else c -= v; } }
      if (new Date(t + DAY).getDate() === 1) { c -= f.wage + f.rent + f.int + pr + e; e = 0; } a.push(c); if (c < lo) { lo = c; at = i; }
    }
    return { a, lo, at, t: t0 + at * DAY, neg: a.findIndex(v => v < 0) + 1 };
  }
  /* 有備用供應商時，每三張單分一張給它，平常就保持往來 */
  function order(q, spot, si) {
    const main = G.set.sup || 0, bk = G.set.sup2; if (si === undefined) si = bk >= 0 && bk !== main && !spot && G.poN % 3 === 2 ? bk : main; const S = sups()[si];
    const room = rawCap() - G.raw - G.po.reduce((s, p) => s + p.q, 0); q = Math.min(spot ? q : Math.max(q, S.moq), round(room - q$(49), qst())); if (q < Math.min(q$(2000), S.moq) && !spot) return 0; if (q <= 0) return 0;
    const u = supPrice(si) * (spot ? 1.18 : q >= q$(6000) ? .97 : 1), v = Math.round(q * u); payFor(v * (1 + vt()), si, spot, S); G.vat -= v * vt(); G.poN++; G.po.push({ q, day: G.day + (spot ? 1 : S.lead), v, bad: 0, s: si }); return v;
  }
  function supply() {
    for (const p of G.po.slice()) if (G.day >= p.day) {
      const S = sups()[p.s || 0], R = G.sup[p.s || 0];
      if (!p.late && P(S.late)) { p.late = 1; p.d2 = S.lead > 8 ? 6 : 3; p.day += p.d2; R.late++; fire_('late', { q: p.q, s: p.s || 0, d: p.d2 }, 2); continue; }
      G.po = G.po.filter(q => q !== p); R.n++; let lq = S.q * rr(.6, 1.4); const bad = P(.012 + S.q * 2.2); if (bad) lq += .06;
      const c = m$([0, 2000, 7000][G.set.iqc]); G.cash -= c; G.m.maint += c; const seen = G.set.iqc && rnd() < (Org.has('iqc') ? 1 : .6) * [0, .35 + .1 * Math.min(3, G.staff.filter(x => x.role === 'qa' && here(x)).length), .95][G.set.iqc]; if (seen) { R.q += lq; R.qn++; if (bad) R.bad++; }
      const old = G.rawM; G.rawM = (G.rawM * G.raw + lq * p.q) / Math.max(1e-6, G.raw + p.q); G.raw += p.q; if (bad && seen) fire_('badlot', { q: p.q, v: p.v, s: p.s || 0, o: old }, 2); say('info', S.n + '到貨 ' + p.q.toLocaleString() + ' 件份');
    }
    const on = G.po.reduce((s, p) => s + p.q, 0); if (G.set.auto && G.raw + on < G.set.rop) { const v = order(G.set.lot); if (v) say('info', '自動採購 ' + G.po[G.po.length - 1].q.toLocaleString() + ' 件份'); }
    for (const x of G.sup) x.k = clamp(x.k + (rnd() - .5) * .008 + (1 - x.k) * .02, .93, 1.07);
    G.alu = clamp(G.alu * (1 + (rnd() - .497) * .012), .78, 1.4); G.fuel = clamp(G.fuel * (1 + (rnd() - .497) * .01), .8, 1.45); G.fx = clamp(G.fx * (1 + (rnd() - .5) * .008), .88, 1.12); G.comp *= .985;
  }
  function firstOffers() { G.offers = [offer(0), offer(1), offer(4)]; for (const o of G.offers) o.exp = 6; }
  function market() {
    const s = Adm.work('sales'); G.offers = G.offers.filter(o => { if (G.day < o.exp) return true; G.trust[o.c] -= .5; return false; });
    const p = clamp((.26 + s * .15) * SEASON[G.mo] * (1 - G.comp * 1.5) * Yard.F.off * (Adm.office() ? 1.1 : 1), .08, .85); if (rnd() < p && G.offers.length < 5) { let ci = 0, best = -1; for (let i = 0; i < CLIENTS.length; i++) { const v = rnd() * G.trust[i] * G.dem[i]; if (v > best) { best = v; ci = i; } } G.offers.push(offer(ci)); say('info', CLIENTS[ci].n + '來詢價', ci); if (Sim.onOffer) Sim.onOffer(); }
    for (const o of G.orders) if (now() > o.due) { const dl = Math.floor((now() - o.due) / (7 * DAY)) + 1; if (dl > o.late) { o.late = dl; const v = Math.round((o.q - o.sent) * o.p * .03); G.cash -= v; G.m.pen += v; G.trust[o.c] = clamp(G.trust[o.c] - 6, 0, 100); say('bad', CLIENTS[o.c].n + '遲交罰款 ' + v.toLocaleString() + ' 元', o.c); if (dl >= 3) fire_('cancel', { id: o.id }, 2); } }
    for (const r of G.rets.slice()) if (G.day >= r.day) { G.rets = G.rets.filter(q => q !== r); if (r.q >= q$(6)) fire_('return', { c: r.c, q: Math.round(r.q), p: r.p, k: r.k || 'proc' }, 3); }
    for (const a of G.ar.slice()) if (now() >= a.due) { if (!a.asked && P(Org.has('acc') ? .05 : .1)) { a.asked = 1; a.due += 20 * DAY; fire_('latepay', { c: a.c, v: a.v }, 3); continue; } G.ar = G.ar.filter(q => q !== a); G.cash += a.v; }
    if (G.ap) for (const a of G.ap.slice()) if (now() >= a.due) { G.ap = G.ap.filter(q => q !== a); G.cash -= a.v; }
    if (G.day > 3) {
      if (P(.03)) { const c = Math.floor(rnd() * CLIENTS.length); if (G.trust[c] > 40) fire_('rush', { o: offer(c, 1) }, 2); }
      if (P(.018)) { const c = Math.floor(rnd() * CLIENTS.length), up = rnd() < .5; G.dem[c] = clamp(G.dem[c] * (up ? 1.2 : .82), .5, 1.6); fire_('demand', { c, up }, 3); }
      if (P(.035) && G.orders.length && !G.flags.jam) fire_('jam', {}, 1);
      if (P(G.mo > 4 && G.mo < 10 ? .016 : .002)) fire_('storm', {}, 1);
      if (P(.012)) { G.fuel = Math.min(1.45, G.fuel * 1.09); fire_('fuel', {}, 3); } if (P(.01)) fire_('driver', {}, 2);
      if (P(.012)) { G.alu = Math.min(1.4, G.alu * 1.06); fire_('alu', {}, 2); } if (P(.01)) { G.comp = Math.min(.16, G.comp + .06); fire_('rival', {}, 3); }
      if (P(G.mo > 4 && G.mo < 9 ? .014 : .003)) fire_('power', {}, 1); if (P(.004)) { G.rate = clamp(G.rate + (rnd() < .65 ? .25 : -.25), 1.8, 5); fire_('rate', {}, 3); }
      if (P(.006)) fire_('fx', { up: G.fx > 1 }, 3); if (P(.01) && G.orders.length > 1) { const o = G.orders.find(o => o.sent < o.q * .4 && !o.late); if (o) fire_('cut', { id: o.id }, 2); }
    }
    if (G.mo === 0 && G.y > 2027 && !G.flags['mw' + G.y]) { G.flags['mw' + G.y] = true; G.mw = MIN_WAGE[Math.min(2, G.y - 2027)]; let n = 0; for (const p of G.staff) { const w = Math.max(p.w, G.mw); if (w > p.w) n++; p.w = w; } fire_('minwage', { n }, 3); }
  }
  function people() {
    const L = G.staff.filter(here); if (G.day < 4) return;
    for (const p of L) if (p.mo < 38 && !p.quit && !p.ask && P(.09 * Yard.F.quit * Adm.hrK() * (p.tr === 'loyal' ? .4 : 1))) { p.ask = 1; fire_('quit', { id: p.id }, 3); break; }
    const s = L.find(p => p.tr === 'lazy' && p.at && !p.warn); if (s && P(.05)) { s.warn = 1; fire_('slack', { id: s.id }, 3); }
    if (P(.014) && L.length > 6) { const a = L.find(p => p.tr === 'hot') || pick(L), b = pick(L.filter(p => p !== a && p.role === 'op')); if (b) fire_('fight', { a: a.id, b: b.id }, 2); }
    const ar = Att.R(), w = L.filter(p => p.ot > 46).length || (ar && Att.bad(ar).length ? L.length : 0); if (w && P(.05)) fire_('inspect', { n: w }, 2); if (CO.risk(G) > 1.3 && P(.012)) fire_('unsafe', {}, 2);
  }
  function dayEnd() {
    closeDay(); Wel.day(); Ops.day(); Mg.day(); Rev.day(); Fac.day(); Land.day(); G.ds = 0;
    if (EQ.imm) INJ.forEach((x, p) => { const q = Math.min(G.inj[p], injDem(p) * rr(.75, 1.2)); if (q < 1) return; const v = q * x.price * (1 - G.comp); G.inj[p] -= q; G.cash += v * (1 + vt()) - q * 6; G.vat += v * vt(); G.m.rev += v; G.m.injR += v; G.m.ship += q * 6; });
    if (EQ.gas && P(gasRisk())) fire_('gasleak', { det: G.set.det, nt: !G.set.det && G.sec && !G.sec[1] ? 1 : 0 }, 1); if (G.sec && P((G.sec[1] ? .0006 : .008) * (Fac.guard().sl ? 2 : 1))) fire_('theft', { v: Math.round(rr(3, 9)) * 1e4 }, 2); if (EQ.gas && (!G.set.det || !G.set.vent || A.gasD < 10) && P(.012)) fire_('firechk', {}, 2);
    const cK = Adm.cantK(), rest = A.rest, ml = Wel.meal(), cant = !!ml, own = ml === 'own', hp = (Wel.happy() - 55) * .2, hot = Wel.hot() * 1.6, mc = m$(own ? 42 : HR.MEAL), cvs = [0, 1, 2].map(k => cover(k)); for (const p of G.staff) {
      const wk = here(p) && !(p.sh < 0), sh = Math.max(0, Math.min(p.sh || 0, G.set.shift - 1)), rot = G.set.rot && G.set.shift > 1 && !HR.desk(p.role), SF = HR.sft(sh);
      const rec = (wk ? 7.5 + (cant ? .9 * cK : 0) + (G.set.b1 + G.set.b2 - 30) * .12 + (G.set.meal - 30) * .02 : 14) * (rest < 22 ? 1.25 : rest > 60 ? .8 : 1); p.fa = clamp(p.fa + (wk ? (p.role === 'logi' ? Mv.tire(G) : 0) + 7 + (rot ? 1 : SF.f) : 0) + (wk ? hot : 0) + (wk && G.vv && p.role === 'op' && !p.rk ? (G.vv.ld[sh] || 0) * 2.4 : 0) - rec, 0, 100);
      if (wk && sh) { G.cash -= m$(SF.a); G.m.wage += m$(SF.a); G.m.night += m$(SF.a); } if (wk && cant) { G.cash -= mc; G.m.food += mc; }
      const fair = (p.w / (HR.base(p.role) * HR.RANK[p.rk || 0].k) - (.86 + p.sk * .15)) * 40, mg = G.staff.some(q => q.role === 'mgr' && here(q)) ? 2 : -2, tg = clamp(66 + hp + fair + mg + (rest < 60 ? 3 : -6) + (cant ? 4 : 0) + (G.set.b1 + G.set.b2 - 30) * .25 + (G.set.meal - 30) * .08 + (cvs[sh] - .5) * 4 - (rot ? 2 : sh * 2.5) - p.fa * .5, 5, 95); p.mo = clamp(p.mo + (tg - p.mo) * .045, 0, 100);
    }
    G.dayHist.push({ made: Math.round(G.today.made), t: now(), wip: Math.round(G.wip.reduce((s, v) => s + v, 0)), act: G.today.act.map(Math.round) }); if (G.dayHist.length > 66) G.dayHist.shift();
    G.cashHist.push(Math.round(G.cash)); if (G.cashHist.length > 130) G.cashHist.shift(); G.m.days++; G.day++; G.hour = 0; G.ev = G.ev.filter(e => { if (G.day < e.exp) return true; const T = Events[e.k]; if (T.opts(e.d, G).length > 1) decide(e, T.def === undefined ? T.opts(e.d, G).length - 1 : T.def); return false; });
    let rep = null, gone = -1; const m0 = G.mo; do { gone++; const d = new Date(G.y, G.mo, G.d + 1); G.y = d.getFullYear(); G.mo = d.getMonth(); G.d = d.getDate(); if (G.mo !== m0 && !rep) rep = monthEnd(m0); } while (off(date())); Att.day(); G.dt = Att.kind(date()); G.hol = HR.hol(date());
    if (gone) for (const p of G.staff) p.fa = Math.max(0, p.fa - 4 * Math.min(3, gone)); if (gone && G.set.rot && G.set.shift > 1 && !Att.R()) for (const p of G.staff) if (!HR.desk(p.role) && HR.lv(p) < 3 && !Crew.day(p)) p.sh = ((p.sh || 0) + 1) % G.set.shift;
    if (G.cash < 0) { G.red++; if (G.red === 1) fire_('broke', {}, 6); if (G.red > 12) { G.over = 'broke'; } } else G.red = 0;
    if (Sim.onDay) Sim.onDay(rep);
  }
  function monthEnd(mo) {
    const m = G.m, S = SITES[G.site], b = G.staff.reduce((s, p) => s + p.w, 0) * HR.bur; m.wage += b; G.cash -= b; const pc_ = m$(CO.ppeCost(G)) * G.staff.length; G.cash -= pc_; m.evt += pc_; const mvc = Mv.cost(G) + (Yard.F.pmt || 0); G.cash -= mvc; m.maint += mvc; const gd = Yard.secCost(G); G.cash -= gd; m.wage += gd; m.evt += Yard.F.fee; G.cash -= Yard.F.fee; m.rent = rentOf(); G.cash -= m.rent; G.cash -= m.elec; m.dep = G.equipV / 84; m.int = G.loan * G.rate / 1200; G.cash -= m.int;
    const pr = Math.min(G.loan, G.loan0 / 84); G.loan -= pr; G.cash -= pr; m.prin = pr; if (vt() && mo % 2 && G.vat > 0) { m.vat = G.vat; G.cash -= G.vat; G.vat = 0; }
    const cost = m.mat + m.wage + m.rent + m.elec + m.ship + m.maint + m.dep + m.int + m.pen + m.ret + m.evt + m.hire + m.food, pre = m.rev - cost; m.tax = Math.max(0, pre * .2); { /* 營所稅：每月先記著，隔年 5 月才繳；9 月先暫繳去年的一半 */ const T = G.tx = G.tx || {}, y = mo === 11 ? G.y - 1 : G.y; T[y] = (T[y] || 0) + m.tax; if (mo === 4 && T[y - 1]) { m.taxP = T[y - 1]; G.cash -= m.taxP; T.p = (T.p0 && T.p0[0] === y - 1 ? T.p0[1] : 0) + m.taxP; delete T[y - 1]; } if (mo === 8 && T.p) { const v = T.p / 2; G.cash -= v; m.taxP = v; T[y] -= v; T.p0 = [y, v]; } } m.net = pre - m.tax; m.pre = pre; m.food = m.food || 0; m.mo = mo; m.y = mo === 11 ? G.y - 1 : G.y; m.cash = G.cash; m.bep = bep(); m.unit = unitVar(); m.price = m.sold ? (m.rev - (m.injR || 0)) / m.sold : avgPrice();
    m.mor = G.staff.length ? G.staff.reduce((s, p) => s + p.mo, 0) / G.staff.length : 0; m.dist = A.total; m.back = backlog(); m.tr = G.tr ? G.tr.c : 0;
    G.hist.push(m); if (G.hist.length > 36) G.hist.shift(); G.m = blankMonth(); if (G.tr) G.tr.c = G.tr.n = 0; if (mo % 3 === 2) Rev.make(mo); m.hap = Wel.happy(); for (const p of G.staff) p.ot = 0; G.ot0 = 0; G.best = Math.max(G.best, m.net); return m;
  }
  /* 本月到目前的損益預估 */
  function forecast() {
    const m = G.m, f = fixedMonth(), wd = Att.wd(), fr = clamp((m.days + G.hour / dayH()) / wd, .02, 1); const v = m.mat + m.elec + m.ship + m.pen + m.ret + m.evt + m.hire + m.ot + m.maint;
    if (fr < .12) { const q = rate() * wd * (backlog() > 0 ? 1 : 0), pre = q * (avgPrice() - unitVar()) - f.wage - f.rent - f.dep - f.int - f.maint; return pre > 0 ? pre * .8 : pre; }
    const pre = (m.rev - m.mat - m.elec - m.ship - m.ot - m.maint - m.night - m.food) / fr - m.pen - m.ret - m.evt - m.hire - f.wage - f.rent - f.dep - f.int; return pre > 0 ? pre * .8 : pre;
  }
  /* 帳面在途：已做好但還沒開票的，不算進營收 */
  return { person, salesN, bulk, scrCap, scrLv, reCand, isM, has, runs, mixOf, gasRisk, injOn, injDem, upCost, upgrade, capOf, sups, supPrice, causes, topCause, claim, probe, on, cur, isOT, dayH, brkF, canteen, cover, lack, crewShift, promote, off, date, firstOffers, get G() { return G; }, get A() { return A; }, fresh, load, relayout, buy, sell, move, hire, fire, autoStaff, genCands, needOps, staffCap, assign, eff, here, byId, caps, neck, morning, trans, rawCap, fgCap, backlog, defect, catchRate, unitVar, price0, avgPrice, bep, fixedMonth, rentOf, cashF, payD, km: i => TW.km(G.county, CLIENTS[i].at), qst, rate, atp, workdays, decide, accept, reject, haggle, order, offer, hour, forecast, say, rnd, rr, round, clamp, pick, now, ymd, DAY, machCap, fireEv: fire_, loan(v) { G.loan += v; G.loan0 += v; G.cash += v; } };
})();
if (typeof module !== 'undefined') globalThis.Sim = Sim;
