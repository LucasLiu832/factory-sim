'use strict';
/* 公司與集團：老闆、多間工廠、解鎖階段、內部供應、運輸車隊、上市。P 是整家公司的存檔。 */
const Corp = {
  P: null,
  blank(o = {}) { return { v: 2, brand: { ...CO.brand(), ...o.brand }, boss: o.boss || '老闆', diff: o.diff || 'real', un: { easy: 0, real: 0, hard: 0, ...o.un }, fac: [], cur: 0, fleet: 0, src: {}, ipo: null, hold: 0, mt: 0, ev: [] }; },
  /* 舊存檔只有一間工廠，包成公司 */
  wrap(g) { const P = this.blank({ brand: g.brand, boss: g.boss, diff: DIFFS[g.diff] ? g.diff : 'real' }); P.fac = [g]; return P; },
  get G() { return Sim.G; },
  name: g => g.nm || IND[g.ind].n + '廠',
  open(o) {
    const P = this.P, old = P.fac.length && Sim.G && P.fac[P.cur], g = Sim.fresh({ ...o, diff: P.diff, brand: P.brand, boss: P.boss }); g.nm = IND[g.ind].n + (P.fac.filter(f => f.ind === g.ind).length ? '二廠' : '廠'); if (old && old !== g) { g.y = old.y; g.mo = old.mo; g.d = old.d; g.mw = old.mw; old.pk = this.time(old); const c = this.put(old, o.site); P.back = c > 0 ? c : 0; if (c > 0) old.cash -= c; }
    P.fac.push(g); P.cur = P.fac.length - 1; return g;
  },
  time: g => new Date(g.y, g.mo, g.d).getTime(),
  /* 開新廠時，原本的工廠拿得出多少錢（留三個月固定支出） */
  put(g, site) { const S = SITES[site], f = g.objs && g.hist.length ? g.hist[g.hist.length - 1] : null, keep = f ? (f.wage + f.rent + f.int) * 3 : g.cash; return Math.max(0, Math.min(S.own * .5, g.cash - keep)); },
  /* 切換要親自經營的工廠：時間對齊，訂單與收款日順延 */
  go(i) {
    const P = this.P, a = P.fac[P.cur], b = P.fac[i]; if (!b || a === b) return b; const t = this.time(a), t0 = b.pk || this.time(b), dt = t - t0; a.pk = t;
    for (const o of b.orders) { o.due += dt; o.t += dt; } for (const o of b.ar) o.due += dt; for (const c of b.claims) c.t += dt; b.y = a.y; b.mo = a.mo; b.d = a.d; b.mw = a.mw; b.brand = a.brand; b.boss = P.boss; b.pk = 0; P.cur = i; Sim.load(b); G_dt(b); return Sim.G;
  },
  /* 近三個月平均淨利率 */
  margin(g) { const h = g.hist.slice(-3); if (h.length < 3) return null; const r = h.reduce((s, m) => s + m.rev, 0); return r ? h.reduce((s, m) => s + m.net, 0) / r : null; },
  need(st) { return DIFFS[this.P.diff].th[st - 1]; },
  top() { return this.P.un[this.P.diff]; },
  /* 月底：看能不能解鎖，並結算沒有親自經營的工廠 */
  month(r) {
    const P = this.P, G = Sim.G, out = {}; P.mt++; const s = IND[G.ind].stg, m = this.margin(G); if (m !== null && s < 4 && P.un[P.diff] === s && m >= this.need(s + 1)) { P.un[P.diff] = s + 1; out.un = s + 1; }
    P.fac.forEach((f, i) => { if (i === P.cur || !f.open || f.over) return; const h = f.hist.filter(m => !m.pas).slice(-3); const l = f.hist[f.hist.length - 1]; if (!l) return; const n = h.length || 1, av = k => h.reduce((s, m) => s + (m[k] || 0), 0) / n, k = Sim.rr(.82, 1.08) * (1 - Math.min(.35, (f.idle || 0) * .02)); f.idle = (f.idle || 0) + 1; const rev = av('rev') * k, net = av('net') - av('rev') * (1 - k) * .35; f.cash += net; f.hist.push({ ...l, y: r.y, mo: r.mo, rev, net, sold: av('sold') * k, made: av('made') * k, cash: f.cash, pas: 1, lost: {} }); if (f.hist.length > 36) f.hist.shift(); });
    if (P.fleet) { const c = P.fleet * 86000; G.cash -= c; r.ship += c; r.net -= c; const w = this.fleetIn(); G.cash += w; r.net += w; r.flt = w - c; }
    if (P.ipo) this.stock(r); return out;
  },
  /* 自己的工廠可以供應誰 */
  LINK: { plastic: ['drink', 'fridge', 'scooter'], foam: ['pcb'], metal: ['brake', 'bike', 'scooter', 'plane'], pcb: ['fridge', 'battery', 'scooter', 'car'], mold: ['plastic', 'fridge'], brake: ['bike', 'scooter', 'car'], battery: ['scooter', 'car'], drink: [], bike: [], fridge: [], scooter: [], car: [], plane: [] },
  PART: { plastic: '塑膠件', foam: '緩衝材', metal: '鋁合金件', pcb: '控制板', mold: '模具', brake: '煞車總成', battery: '電池' },
  feeders(ind) { return this.P ? this.P.fac.filter((f, i) => i !== this.P.cur && f.open && this.LINK[f.ind].includes(ind)) : []; },
  /* 自製比例：每個內部供應廠可以替代一部分材料，成本少 11%，品質和交期也比較好 */
  inner(ind) { const l = this.feeders(ind).filter(f => this.P.src[f.ind + '>' + ind] !== 0); return Math.min(.6, l.length * .22); },
  matK(ind) { return 1 - this.inner(ind) * .11; },
  /* 運輸：自己的車隊固定要付司機和保養，多的運力去接外面的貨 */
  fleetUse() { const G = Sim.G, l = G.hist.slice(-1)[0]; return l ? Math.min(this.P.fleet * 26, l.ship_n) : 0; },
  fleetIn() { return Math.max(0, this.P.fleet * 26 - this.fleetUse()) * .55 * 4300; },
  /* ---------- 集團數字 ---------- */
  equity(g) { return g.cash + (g.ar || []).reduce((s, a) => s + a.v, 0) + g.equipV * .75 - g.loan; },
  capital() { return this.P.fac.filter(f => f.open).reduce((s, f) => s + Math.max(0, this.equity(f)), 0); },
  net(k = 1) { return this.P.fac.reduce((s, f) => s + f.hist.slice(-k).reduce((a, m) => a + m.net, 0), 0); },
  years() { return this.P.mt / 12; },
  /* 一般上市條件：設立滿 3 年、實收資本額 6 億、獲利占股本 6%、記名股東 1,000 人。簡單難度縮短年數，方便體驗。 */
  cond() { const P = this.P, y = { easy: 1, real: 2, hard: 3 }[P.diff], c = this.capital(), pre = this.net(12) / .8, r = c ? pre / c : 0; P.sh = P.sh || 12; return [['公司成立滿 ' + y + ' 年', this.years() >= y, this.years().toFixed(1) + ' 年', y < 3 ? '現實要滿 3 年，這個難度縮短了' : ''], ['資本額 6 億元以上', c >= 6e8, c], ['近一年稅前淨利占資本 6% 以上', r >= .06 && P.mt >= 12, (r * 100).toFixed(1) + '%'], ['股東 1,000 人以上', P.sh >= 1000, P.sh.toLocaleString() + ' 人']]; },
  ready() { return this.cond().every(c => c[1]); },
  value() { return Math.max(1e7, this.net(12) * 14 * .6 + this.capital() * .5); },
  list(pct) { const P = this.P, v = this.value(), get = v * pct / 100; P.ipo = { t: P.mt, pct, sh: 1e8, p0: v / 1e8, p: v / 1e8, base: this.net(3) / 3, hist: [v / 1e8], own: 100 - pct }; Sim.G.cash += get * .97; return get * .97; },
  stock(r) { const I = this.P.ipo, n = this.net(1), k = I.base > 0 ? n / I.base : 1; I.p = Math.max(.1, I.p * Sim.clamp(1 + (k - 1) * .06 + (Sim.rnd() - .5) * .08, .82, 1.18)); I.base = I.base * .85 + n * .15; I.hist.push(I.p); if (I.hist.length > 36) I.hist.shift(); if (r.mo === 11) { const d = Math.max(0, this.net(12) * .4 * I.pct / 100); I.div = d; Sim.G.cash -= d; } }
};
const G_dt = g => { g.dt = HR.kind(Sim.date()); g.hol = HR.hol(Sim.date()); };
if (typeof module !== 'undefined') globalThis.Corp = Corp;
