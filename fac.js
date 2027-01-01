'use strict';
/* 廠務：電燈和漏水、消防、教育訓練；還有土地擴建。G.lx 是壞掉的燈（格子編號），G.fq 是待修清單，G.fire 是消防，G.tn 是訓練 */
const Fac = {
  init(g) {
    g.lx = g.lx || {}; g.fq = g.fq || []; if (!g.fire) { const n = this.needs(g); g.fire = { ext: n[0].n, hyd: n[1].n, alm: n[2].n, eml: g.sz > 1 ? 0 : n[3].n, spk: 0, chk: 0, drill: g.sz > 1 ? -60 : 0, team: g.sz > 1 ? 0 : 1, blk: null }; }
    if (!g.tn) { g.tn = { l: [], his: [], au: 1 }; if (!(g.sz > 1)) for (const p of g.staff) { p.sf = 1; if (p.role === 'logi') p.fk = 1; if (p.rk) p.ld = 1; } } if (!g.tr) g.tr = { c: 0, n: 0 }; Sim.G && this.fk0(g);
  },
  fk0(g) { if (g.open && g.objs.some(o => o.t === 'fork') && !g.staff.some(p => p.fk)) for (const p of g.staff) if (p.role === 'logi') p.fk = 1; },
  area: (g = Sim.G) => SITES[g.site].w * SITES[g.site].h * 4,
  /* 壞了會自己發現：廠務課每週巡一次。沒有廠務課，就要等廠長或老闆看到 */
  crew: () => { const u = Org.all().find(c => c.w === 'fac'); return u ? Sim.G.staff.filter(p => p.u === u.id && Sim.here(p)) : []; },
  hour() {
    const G = Sim.G, c = this.crew(), n = G.u && G.u.l ? G.u.l.length : 0; if (n && Sim.rnd() < Math.min(.05, n * .00022) && G.fq.length < 6) { const l = G.u.l.filter(i => !G.lx[i]), i = l[Math.floor(Sim.rnd() * l.length)]; if (i !== undefined) this.brk('lamp', i); }
    if (G.day > 4 && Sim.rnd() < .0011 && G.fq.length < 6) { const S = SITES[G.site]; for (let t = 0; t < 30; t++) { const x = Math.floor(Sim.rnd() * S.w), y = Math.floor(Sim.rnd() * S.h); if (!this.at(x, y)) { this.brk('leak', y * S.w + x); break; } } }
    for (const f of G.fq.slice()) { if (!f.k2 && Sim.rnd() < (c.length ? G.pol.frep ? .06 : .022 : .006)) f.k2 = 1; if (f.k2 && (c.length || f.b || f.x)) { f.h = (f.h === undefined ? f.x ? 4 : 2 : f.h) - 1; if (f.h <= 0) this.done(f); } }
    const F = G.fire; if (!F.blk && Sim.rnd() < .0035 * (G.pol.s5 ? .4 : 1) * (G.pol.route ? .15 : 1)) this.block(); else if (F.blk && c.length && Sim.rnd() < .03) F.blk = null;
  },
  at(x, y) { return Sim.G.objs.some(o => { if (o.f || FLR(o.t)) return false; const [w, h] = Layout.size(o); return x + 1 > o.x && x < o.x + w && y + 1 > o.y && y < o.y + h; }); },
  brk(k, i) { const G = Sim.G, w = SITES[G.site].w; G.fq.push({ id: G.nid++, k, x: i % w * 2 + 1, y: Math.floor(i / w) * 2 + 1, i, d: G.day }); if (k === 'lamp') { G.lx[i] = 1; Util.calc(G); } },
  done(f) { const G = Sim.G, c = m$(f.k === 'lamp' ? 1200 : 3500) * (f.x ? 3 : 1); G.fq = G.fq.filter(q => q !== f); if (f.k === 'lamp') { delete G.lx[f.i]; Util.calc(G); } G.cash -= c; G.m.maint += c; Sim.say('info', f.k === 'lamp' ? '壞掉的燈換好了' : '漏水修好了'); },
  /* 老闆通知廠務課：馬上去 */
  call(f) { const c = this.crew().length; f.k2 = 1; f.b = 1; f.h = 1; if (!c) f.x = 1; return c ? '廠務課過去修，約 1 小時好' : '沒有廠務課的人，先請外面的水電來，費用是三倍'; },
  /* 大門守衛：一個人站太多天、太多小時就會分心。G.gd.ok 是排好換班的到期日 */
  GN: ['周大年', '林永福', '許國棟', '蔡明輝'],
  guard() {
    const G = Sim.G, h = G.hour, nt = h >= 19 || h < 7, n = G.sec ? G.sec[nt ? 1 : 0] : 0, d = G.gd = G.gd || { ok: 0, s: G.day }; if (!n) return { n: 0 }; const ok = d.ok > G.day || G.pol.gdr, dy = ok ? 1 + G.day % 3 : 1 + (G.day - d.s) % 13, hr = Math.max(1, Math.floor(nt ? (h + 5) % 24 + 1 : h - 6)), k = Math.floor(h / 2) + G.day * 12, r = Math.abs(Math.sin(k * 91.7 + 3.1) * 9301) % 1, w = !ok && (dy > 5 || hr > 9), sl = r < (ok ? .05 : (.14 + (dy > 5 ? .24 : 0) + (hr > 9 ? .2 : 0)) * Ops.slackK()) ? 1 : 0;
    return { n, sl, dy, hr, w, nt, name: this.GN[(nt ? 2 : 0) + (ok ? 1 : 0)], name2: this.GN[nt ? 3 : ok ? 0 : 1] };
  },
  gdFix() { const G = Sim.G; G.gd.ok = G.day + 20; G.gd.s = G.day + 20; },
  dark: () => Object.keys(Sim.G.lx || {}).length,
  block() { const G = Sim.G, d = (Sim.A && Sim.A.doors || [])[0]; if (!d) return; const S = SITES[G.site], c = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1]].map(([a, b]) => [d.x + a, d.y + b]).find(([x, y]) => x >= 0 && y >= 0 && x < S.w && y < S.h && !this.at(x, y)); if (c) G.fire.blk = { x: c[0] * 2 + 1, y: c[1] * 2 + 1, d: G.day }; },
  /* ---------- 消防：依廠房面積該有多少 ---------- */
  needs(g = Sim.G) {
    const a = this.area(g), L = [{ k: 'ext', n: Math.max(2, Math.ceil(a / 200)), t: '滅火器', u: '支', c: 1500, d: '約每 200 平方公尺一支，走 20 公尺內拿得到' }, { k: 'hyd', n: a >= 500 ? Math.max(2, Math.ceil(a / 900)) : 0, t: '室內消防栓', u: '座', c: 45000, d: '500 平方公尺以上要有' }, { k: 'alm', n: a >= 500 ? Math.max(1, Math.ceil(a / 600)) : 0, t: '火警警報', u: '區', c: 30000, d: '500 平方公尺以上要有' }, { k: 'eml', n: a >= 1000 ? Math.ceil(a / 126) : 0, t: '緊急照明', u: '盞', c: 15000, d: '1,000 平方公尺以上要有，停電時看得到路' }];
    return L;
  },
  list(g = Sim.G) { const F = g.fire, l = this.needs(g).filter(x => x.n).map(x => ({ ...x, have: Math.min(x.n, F[x.k] || 0), miss: Math.max(0, x.n - (F[x.k] || 0)), v: Math.max(0, x.n - (F[x.k] || 0)) * m$(x.c) / W.ms })); if (g.ind === 'foam') l.push({ k: 'det', n: 1, t: '丁烷偵測', u: '組', have: g.set.det ? 1 : 0, miss: g.set.det ? 0 : 1, v: 12e4, d: '濃度很低時就會叫' }, { k: 'vent', n: 1, t: '防爆排風', u: '組', have: g.set.vent ? 1 : 0, miss: g.set.vent ? 0 : 1, v: 18e4, d: '把積在地面的丁烷排掉' }); return l; },
  gap: () => Fac.list().filter(x => x.miss), gapV: () => Math.round(Fac.gap().reduce((s, x) => s + x.v, 0)), spkV: () => Math.round(Fac.area() * 1400 / 1e4) * 1e4,
  buyAll() { const G = Sim.G, v = this.gapV(); for (const x of this.gap()) if (x.k === 'det' || x.k === 'vent') G.set[x.k] = 1; else G.fire[x.k] = x.n; G.cash -= v; G.equipV += v; return v; },
  /* 起火以後會燒多大：設備、練習過沒有、路通不通 */
  lossK() { const G = Sim.G, F = G.fire, m = k => { const x = this.needs().find(x => x.k === k); return !x.n ? 1 : Math.min(1, (F[k] || 0) / x.n); }; return (1 - .45 * m('ext')) * (1 - .25 * m('hyd')) * (1 - .3 * m('alm')) * (F.spk ? .4 : 1) * (G.day - F.drill < 130 ? .75 : 1) * (F.team ? .9 : 1) * (F.blk ? 1.3 : 1); },
  risk: () => .00035 * (W.k === 'foam' ? 1.6 : 1) * (Sim.G.set.pm ? 1 : 1.6) * (Sim.G.cl.v < 55 ? 1.4 : 1),
  injK() { const l = Sim.G.staff.filter(p => p.role === 'op' || p.role === 'logi' || p.role === 'tech'); return l.length ? 1.25 - .32 * l.filter(p => p.sf).length / l.length : 1; },
  trK() { const l = Sim.G.staff.filter(p => p.role === 'op'); return l.length ? 1 - .22 * l.filter(p => p.pc && Sim.G.day - p.pc < 250).length / l.length : 1; },
  /* 沒有證照的人不能開堆高機。L 是現在上班的倉管 */
  forks(L) { const n = Sim.G.objs.filter(o => o.t === 'fork').length; return Math.min(n, L.filter(p => p.fk).length); },
  /* ---------- 教育訓練：[代號, 名稱, 時數, 每人費用, 誰安排, 職級, 說明] ---------- */
  TR: [
    { k: 'sf', n: '新人安全訓練', h: 6, c: 600, w: '各課課長', d: '一般 3 小時，操作機台再加 3 小時。沒上課的新人比較容易受傷', q: G => G.staff.filter(p => !p.sf && p.role !== 'sales'), f: p => { p.sf = 1; } },
    { k: 'fk', n: '堆高機操作', h: 18, c: 8000, w: '進料課長', d: '載重 1 噸以上的堆高機，要受過特殊訓練才能開。時數依最新規定', q: G => { const n = G.objs.filter(o => o.t === 'fork').length * G.set.shift + (G.objs.some(o => o.t === 'fork') ? 1 : 0), l = G.staff.filter(p => p.role === 'logi' && HR.lv(p) < 3), h = l.filter(p => p.fk).length; return l.filter(p => !p.fk).slice(0, Math.max(0, n - h)); }, f: p => { p.fk = 1; } },
    { k: 'aid', n: '急救人員', h: 16, c: 3000, w: '人事課', d: '每一班滿 50 人要有 1 位。有人受傷時，前幾分鐘最重要', q: G => { const o = []; for (let k = 0; k < G.set.shift; k++) { const l = G.staff.filter(p => Math.min(p.sh || 0, G.set.shift - 1) === k), n = Math.max(1, Math.ceil(l.length * W.ms / 50 / W.ms)); o.push(...l.filter(p => !p.aid).sort((a, b) => (b.rk || 0) - (a.rk || 0)).slice(0, Math.max(0, n - l.filter(p => p.aid).length))); } return o; }, f: p => { p.aid = 1; } },
    { k: 'dr', n: '消防編組和演練', h: 4, c: 60, w: '廠務課', d: '每半年至少一次，每次 4 小時以上。練過的人知道誰滅火、誰通報、誰帶大家出去', q: G => G.day - G.fire.drill > 115 ? G.staff : [], all: 1, f: () => { Sim.G.fire.drill = Sim.G.day; Sim.G.fire.team = 1; } },
    { k: 'ld', n: '幹部管理課', h: 6, c: 2500, w: '部長', d: '新升的幹部學排班、帶人和處理狀況，判斷會準一點', q: G => G.staff.filter(p => p.rk && !p.ld), f: p => { p.ld = 1; p.sk = Math.min(1.25, p.sk + .03); } },
    { k: 'pc', n: '製程品質控制', h: 2, c: 300, w: '製造部的課長', d: '學怎麼看尺寸、溫度和外觀，人員造成的不良會變少。大約一年要複習一次', q: G => G.staff.filter(p => p.role === 'op' && (!p.pc || G.day - p.pc > 250)), f: p => { p.pc = Sim.G.day; } }
  ],
  /* 誰有空安排：對應的課長以上在，就自己排 */
  can(k) { const f = w => Org.all().some(c => w.includes(c.w) && Org.head(c)), m = Sim.G.staff.some(p => p.role === 'mgr' && Sim.here(p)); return { sf: f(['op', 'hr', 'in']), fk: f(['in', 'out']), aid: f(['hr']) || Org.has('hr') && m, dr: f(['fac']) || m, ld: Sim.G.staff.some(p => HR.lv(p) === 4) || m, pc: f(['op']) }[k]; },
  /* 上一堂課：這些人今天半天不在線上 */
  go(k, l) { const G = Sim.G, T = this.TR.find(t => t.k === k), who = l || T.q(G); if (!who.length) return 0; const c = Math.round(m$(T.c) * who.length), days = Math.max(1, Math.round(T.h / 6)); G.cash -= c; G.m.evt += c; G.tr.c += c; G.tr.n += who.length * T.h; for (const p of who) { p.ct = G.day; p.ctn = days; T.f(p); } G.tn.his.unshift({ k, d: G.day, t: Sim.now(), n: who.length, c }); if (G.tn.his.length > 24) G.tn.his.pop(); return c; },
  /* 每天最多排一堂，分批上，才不會整條線停下來 */
  auto() { const G = Sim.G; if (!G.open || !G.tn.au || G.cash < Sim.fixedMonth().wage * .6) return; for (const T of this.TR) { if (T.k === 'pc' && G.day % 5) continue; if (!this.can(T.k)) continue; let l = T.q(G).filter(Sim.here); if (!l.length) continue; if (T.k === 'dr' && G.day < 12) continue; if (!T.all) l = l.slice(0, Math.max(2, Math.ceil(G.staff.length * .06))); this.go(T.k, l); Sim.say('info', `${T.n}：${l.length} 人上課`); return; } },
  day() {
    const G = Sim.G; this.auto(); for (const p of G.staff) if (p.ctn > 1) { p.ctn--; p.ct = G.day + 1; } const F = G.fire; if (G.day - (F.chk || 0) > 250 && Org.has('fac')) { F.chk = G.day; const c = Math.round(this.area() * 12); G.cash -= c; G.m.maint += c; }
    if (G.day > 8 && Sim.rnd() < this.risk()) Sim.fireEv('fire', { k: Math.round(this.lossK() * 100) / 100, r: Math.round(Sim.rnd() * 100) / 100 }, 1); if (G.day > 40 && Sim.rnd() < .006 && (this.gap().length || G.day - F.drill > 150 || G.day - F.chk > 280)) Sim.fireEv('firein', {}, 2);
    if (G.fire.blk && G.day - G.fire.blk.d > 6) G.fire.blk = null;
  }
};
/* ---------- 擴建土地：地和廠房變大，設備、人、訂單都留著 ---------- */
const Land = {
  NX: { s: 'm', m: 'l', l: 'xl' }, DAYS: { m: 90, l: 120, xl: 150 }, LAND: 4300, tier: () => SITES[Sim.G.site].tier || Sim.G.site, next: () => Land.NX[Land.tier()] || '',
  /* 試算：[買地或租地] */
  quote(k) {
    const G = Sim.G, z = this.next(); if (!z) return null; const st = G.site, h = Yard.rect(Yard.hall(G), st), r = Yard.hall(G).r % 2, T = HALL[z], w = h[2] - h[0], d = h[3] - h[1], W1 = Math.max(w, r ? T[1] : T[0]), D1 = Math.max(d, r ? T[0] : T[1]), dx = W1 - w, dy = D1 - d, L = LOT[st], lot = [Math.max(L[0] + dx, LOT0[z][0]), Math.max(L[1] + dy, LOT0[z][1])], hv = (W1 * D1 - w * d) * 16, lv = (lot[0] * lot[1] - L[0] * L[1]) * 16, f = TW.rent(G.county), R = v => Math.round(v / 1e5) * 1e5;
    const land = k === 'buy' ? R(m$(lv * this.LAND * f) / W.ms * Math.min(3, W.ms ** .3)) : 0, bld = R(hv * WIDEN), v = land + bld, own = Math.round(v * .3), loan = v - own, S = SITES[st], B = SITES0[z], rent = k === 'rent' ? Math.round((B.rent * TW.rent(G.county) - Math.min(Sim.rentOf(), B.rent * TW.rent(G.county) * .8)) / 1e3) * 1e3 : 0;
    return { k, z, v, land, bld, own, loan, rent, pay: Math.round(loan / 84 + loan * G.rate / 1200), days: this.DAYS[z], dx, dy, lot, area: W1 * D1 * 16, a0: w * d * 16, cap0: Math.round(S.maxStaff), cap: Math.round(SITES0[st].maxStaff * Math.max(1, Math.min(12, W1 * D1 * 16 / HB[st]))), left: G.cash - own, hv };
  },
  months() { const f = Sim.fixedMonth(); return f.wage + f.rent + f.int + f.maint; },
  start(k) { const G = Sim.G, q = this.quote(k); if (!q || G.exp || G.cash < q.own) return null; G.cash -= q.own; Sim.loan(q.loan); G.cash -= q.loan; G.equipV += q.v; G.exp = { k, z: q.z, v: q.v, rent: q.rent, t0: Sim.now(), t1: Sim.now() + q.days * Sim.DAY }; Sim.say('info', '擴建開工，預計 ' + q.days + ' 天'); return q; },
  left: () => Sim.G.exp ? Math.max(0, Math.ceil((Sim.G.exp.t1 - Sim.now()) / Sim.DAY)) : 0,
  day() { const G = Sim.G; if (G.exp && Sim.now() >= G.exp.t1) this.finish(); if (G.scT && G.sc < G.scT) G.sc = Math.min(G.scT, G.sc + (G.scT - (G.sc0 || 1)) / 60); },
  finish() {
    const G = Sim.G, e = G.exp, st = G.site, q = this.quote(e.k), H = Yard.hall(G), a = Yard.rect(H, st), r = H.r % 4, ow = SITES[st].w, od = SITES[st].h, rk = G.rk0 || SITES[st].rk || 1; G.exp = null; if (!q) return;
    for (const o of G.yard.o) { if (o === H || o.t === 'gate') continue; if (o.x >= a[2]) o.x += q.dx; if (o.y >= a[3]) o.y += q.dy; } const [w, h] = [a[2] - a[0] + q.dx, a[3] - a[1] + q.dy]; H.w = r % 2 ? h : w; H.h = r % 2 ? w : h; Pave.shift(G, a, q.dx, q.dy); G.yard.lot = q.lot; LOT[st] = q.lot; if (e.k === 'buy') G.rk0 = rk; else if (G.rk0) G.xrent = (G.xrent || 0) + e.rent; this.reg(G, ow, od); G.sc0 = G.sc; G.scT = Math.max(G.sc, tgtOf(q.z) / q$(640)); Yard.sync(G); Yard.calc(G); Sim.relayout(); G.flags.grown = 9; G.expd = q.z; Sim.say('good', '擴建完成，現在是' + SITES0[q.z].n + '工廠'); if (Sim.onGrow) Sim.onGrow(q);
  },
  /* 廠房變寬以後，水電燈的格子編號要重算 */
  reg(G, ow, od) { Yard.apply(G); const nw = SITES[G.site].w; if (nw === ow) return; const f = i => Math.floor(i / ow) * nw + i % ow; if (G.u) for (const k of ['e', 'a', 'w', 'l']) if (G.u[k]) G.u[k] = G.u[k].map(f); const l = {}; for (const i in G.lx) l[f(+i)] = 1; G.lx = l; for (const q of G.fq) q.i = f(q.i); }
};
{ const wan = v => (v / 1e4).toFixed(1).replace(/\.0$/, '') + ' 萬';
Object.assign(Events, {
  fire: { ic: 'warn', les: 'people', def: 0, title: () => '廠房起火了', text: (d, G) => { const F = G.fire; return (F.alm ? '警報馬上響了，' : '沒有警報，過了一陣子才有人發現，') + (G.day - F.drill < 130 ? '大家照練習過的路線離開，' : '大家不太知道要往哪裡走，') + (F.blk ? '逃生路線又被棧板擋住。' : '人都平安出來。'); }, math: d => `燒多大跟設備和練習有關。這次的損失大約是什麼都沒準備時的 ${Math.round(d.k * 100)}%。`, opts: (d, G) => { const v = Math.round(9e5 * Math.min(6, Math.sqrt(G.sc || 1) * 1.4) * W.ms ** .5 * d.k * (.5 + d.r) / 1e4) * 1e4; return [{ n: '先滅火、清點人數，再復工', e: '損失約 ' + wan(v) + '，停一站', f: () => { G.cash -= v; G.m.evt += v; const o = G.objs.filter(o => Sim.isM(o) && !o.f)[Math.floor(Sim.rnd() * 5)]; if (o) { o.down = Math.round(8 + d.k * 30); o.why = '火災'; } for (const p of G.staff) p.mo = Math.max(0, p.mo - 4); return '損失 ' + wan(v) + '，' + (d.k < .35 ? '設備齊全又練過，火很快就滅了' : '把消防設備補齊、排演練，下次才不會燒這麼大'); } }]; } },
  firein: { ic: 'warn', les: 'people', def: 0, title: () => '消防安全檢查沒過', text: (d, G) => '檢查員指出：' + (Fac.gap().map(x => `${x.t}少 ${x.miss} ${x.u}`).concat(G.day - G.fire.drill > 150 ? ['超過半年沒有演練'] : []).join('、') || '紀錄沒有更新') + '。', math: () => `補齊大約 ${wan(Fac.gapV())}元。沒有補的話，會被罰款，也會再來檢查。罰款金額是遊戲的假設值。`, opts: () => { const v = Fac.gapV(); return [{ n: '請廠務課補齊', e: v ? '約 ' + wan(v) + '元' : '排一次演練', f: () => { if (v) Fac.buyAll(); if (Sim.G.day - Sim.G.fire.drill > 115) Fac.go('dr'); return '設備補齊了，複查通過'; } }, { n: '先繳罰款', e: '6 萬元，還會再來', f: () => { Sim.G.cash -= 6e4; Sim.G.m.evt += 6e4; return '問題還在，下次還會再罰'; } }]; } }
}); }
if (typeof module !== 'undefined') Object.assign(globalThis, { Fac, Land });
