'use strict';
/* 運輸公司：35 噸貨櫃聯結車。獨立的一家公司，一天一天經營。S 是整份進度。
   查證過的：總重 35 噸、長 18 公尺、寬 2.5 公尺、拖車每年驗車一次（道路交通安全規則）；一天駕車 10 小時、連續 4 小時休 30 分、兩天之間休 10 小時、罰 9,000 到 9 萬（2026/5/8 起）；
   延滯費照一家船公司的公告（40 呎第 1 到 5 天每天 1,000 元，之後 2,400 元）；超載罰 1 萬元起，每多 1 噸再加。油錢、過路費、薪水、車價、輪胎是假設值。 */
const Haul = {
  S: null, MAXT: 35, TR: 12.5, BOX: 3.75, TICK: .25,
  PL: { tc: { n: '台中港', km: 0, x: 160, y: 158, port: 1 }, tz: { n: '台中', km: 24, x: 176, y: 172 }, ch: { n: '彰化', km: 32, x: 166, y: 192 }, yl: { n: '雲林', km: 72, x: 156, y: 240 }, cy: { n: '嘉義', km: 102, x: 152, y: 270 }, tn: { n: '台南', km: 158, x: 130, y: 324 }, gs: { n: '岡山', km: 190, x: 130, y: 366 }, kh: { n: '高雄港', km: 210, x: 133, y: 396, port: 1 } },
  LINES: ['海藍航運', '東岸航運', '北極星航運'], CARGO: [['家具', 9, 14], ['塑膠粒', 15, 19.5], ['食品罐頭', 14, 19], ['腳踏車零件', 10, 16], ['紙捲', 14, 19], ['磁磚', 16, 20], ['電器', 7, 12], ['螺絲扣件', 16, 20.5], ['布料', 8, 14], ['飼料原料', 15, 19]],
  CHK: [['air', '煞車氣壓', '管路漏氣，煞車會變慢', 2200], ['lock', '四角鎖', '鎖頭卡住，貨櫃會晃', 3500], ['lamp', '燈號', '方向燈或尾燈不亮，會被開單', 900], ['tire', '輪胎胎紋', '胎紋太淺，雨天煞車會變長', 11000], ['oil', '機油和水箱', '缺油缺水，引擎會過熱', 3800], ['line', '氣管和電線', '磨破了，板架煞車會失靈', 1800], ['refl', '反光條', '掉了，晚上後車看不到', 400], ['cam', '行車視野輔助', '鏡頭壞了，看不到內側死角', 3200]],
  r: Math.random, rr: (a, b) => a + (b - a) * Math.random(), pick: l => l[Math.floor(Math.random() * l.length)], cl: (v, a, b) => Math.max(a, Math.min(b, v)),
  dist(a, b) { const d = Math.abs(this.PL[a].km - this.PL[b].km); return Math.max(a === b ? 0 : 12, d); }, hrs: km => km / 60,
  fee(j) { return Math.round((3650 + 41 * this.dist(j.port, j.city)) / 100) * 100; }, fuel(km) { return km / 2.6 * this.S.oil; }, toll: km => km > 20 ? km * 1.67 : 0,
  date(d = this.S.d) { const t = new Date(2027, 0, 4); t.setDate(t.getDate() + d); return t; }, ymd(d) { const t = this.date(d); return `${t.getMonth() + 1} 月 ${t.getDate()} 日`; },
  hm: h => String(Math.floor(h + .001) % 24).padStart(2, '0') + ':' + String(Math.round((h % 1) * 60) % 60).padStart(2, '0'),
  plate(n) { return 'KL' + 'CDBEFGHJ'[n % 8] + '-' + String(835 + n * 1375 % 9000).padStart(4, '0'); },
  truck(o) { const S = this.S; return { id: S.nid++, pl: this.plate(S.pn++), km: 0, tr: 9, f: {}, insp: S.d + 300, sv: 0, st: 0, loc: 'tc', used: 0, ...o }; },
  person() { const S = this.S, sn = '陳林黃張李王吳劉蔡楊許鄭謝郭洪', gn = ['國雄', '志明', '文彬', '俊宏', '建良', '家豪', '淑惠', '明德', '進財', '雅玲', '信宏', '榮華'], y = Math.round(this.rr(2, 22)), a = Math.min(62, 26 + y + Math.round(this.rr(0, 10))), sk = this.cl(.62 + y * .014 + this.rr(-.08, .1), .55, 1); return { id: S.nid++, n: this.pick([...sn]) + this.pick(gn), a, y, sk, w: Math.round((50000 + sk * 20000 + this.rr(-2500, 2500)) / 500) * 500, fa: 10, mo: 72, h: 0, c: 0, now: 6, tl: [], end: 0, st: 0, viol: 0 }; },
  fresh(name) {
    this.S = { v: 1, t: Date.now(), n: name, nid: 1, pn: 0, d: 0, cash: 220e4, loan: 330e4, oil: 28, rep: 50, tk: [], dr: [], ch: 2, jobs: [], act: [], left: [], cand: [], m: this.blank(), hist: [], log: [], seen: {}, sum: null, over: 0, best: 0 }; const S = this.S;
    S.tk.push(this.truck({ km: 182000, tr: 5.2, used: 1, f: { tire: 0 } })); const d = this.person(); d.y = 9; d.a = 38; d.sk = .82; d.w = 64000; S.dr.push(d); this.offers(5); this.wear(S.tk[0], 1); this.cands(); return S;
  },
  blank: () => ({ rev: 0, fuel: 0, toll: 0, wage: 0, fix: 0, rep: 0, fine: 0, det: 0, int: 0, oth: 0, km: 0, emp: 0, trip: 0, day: 0, late: 0, net: 0 }), cands() { this.S.cand = [this.person(), this.person(), this.person()]; }, say(k, s) { this.S.log.unshift({ k, s, d: this.S.d }); if (this.S.log.length > 30) this.S.log.pop(); },
  /* ---------- 接單 ---------- */
  mk(o = {}) {
    const S = this.S, port = o.port || (this.r() < .68 ? 'tc' : 'kh'), cs = Object.keys(this.PL).filter(k => !this.PL[k].port), w = cs.map(k => 1 / (30 + this.dist(port, k))), far = this.r() < .28; let x = this.r() * w.reduce((a, b) => a + b, 0), city = far ? (port === 'tc' ? this.pick(['tn', 'gs', 'cy']) : this.pick(['ch', 'tz', 'yl'])) : cs[0]; if (!far) for (let i = 0; i < cs.length; i++) { x -= w[i]; if (x <= 0) { city = cs[i]; break; } }
    const c = this.pick(this.CARGO), t = +this.rr(c[1], c[2]).toFixed(1), k = o.k || (this.r() < .66 ? 'imp' : 'exp'), j = { id: S.nid++, k, port, city, sz: this.r() < .82 || t > 17 ? 40 : 20, cg: c[0], t: Math.min(t, 18.6), real: t + (this.r() < .16 ? this.rr(.8, 2.6) : this.rr(-.2, .1)), line: Math.floor(this.r() * 3), dl: S.d + 1 + Math.floor(this.r() * 3), due: S.d + 2 + Math.floor(this.r() * 6), exp: S.d + 1 + Math.floor(this.r() * 2), no: 'CTNU ' + Math.floor(this.rr(100000, 999999)) + '-' + Math.floor(this.r() * 10), ...o }; j.p = Math.round(this.fee(j) * this.rr(.93, 1.1) * (j.sz === 20 ? .86 : 1) / 100) * 100; return j;
  },
  offers(n) { for (let i = 0; i < n; i++) this.S.jobs.push(this.mk()); },
  /* 回程可以順便載的：同一個港、工廠在回去的路上，而且是同一家船公司，空櫃可以直接拿去裝 */
  backs(j) { if (j.k !== 'imp') return []; return this.S.jobs.filter(q => q !== j && q.k === 'exp' && q.port === j.port && q.line === j.line && q.sz === j.sz && this.dist(j.city, q.city) <= 60); },
  /* ---------- 行程 ---------- */
  route(j, b, from) {
    const L = [], P = this.PL, dr = (a, z, e, n) => { const km = this.dist(a, z); if (km) L.push({ k: 'd', n, a, z, km, h: this.hrs(km), e }); }; if (j.k === 'ret') { dr(from, j.city, 1, '空車去拖櫃'); L.push({ k: 'w', n: '接空櫃', h: .4, id: 'hook' }); dr(j.city, j.port, 1, '拖空櫃回港'); L.push({ k: 'w', n: '還空櫃', h: .5, id: 'ret' }); return L; }
    if (from !== j.port) dr(from, j.port, 1, '空車去' + P[j.port].n); if (j.k === 'imp') { L.push({ k: 'w', n: '領重櫃', h: .9, id: 'get' }); dr(j.port, j.city, 0, '載重櫃到' + P[j.city].n); L.push({ k: 'w', n: '工廠卸貨', h: 1.5, id: 'drop' }); if (b) { dr(j.city, b.city, 1, '拖空櫃去' + P[b.city].n); L.push({ k: 'w', n: '工廠裝貨', h: 1.5, id: 'load' }); dr(b.city, b.port, 0, '載出口櫃回' + P[b.port].n); L.push({ k: 'w', n: '交重櫃', h: .7, id: 'give' }); } else { dr(j.city, j.port, 1, '拖空櫃回港'); L.push({ k: 'w', n: '還空櫃', h: .5, id: 'ret' }); } }
    else { L.push({ k: 'w', n: '領空櫃', h: .6, id: 'geto' }); dr(j.port, j.city, 1, '拖空櫃到' + P[j.city].n); L.push({ k: 'w', n: '工廠裝貨', h: 1.5, id: 'load' }); dr(j.city, j.port, 0, '載出口櫃回' + P[j.port].n); L.push({ k: 'w', n: '交重櫃', h: .7, id: 'give' }); } return L;
  },
  /* 出發前先估：公里、時數、油錢、會不會超時 */
  quote(j, b, t, d) {
    const L = this.route(j, b, t.loc), km = L.reduce((s, l) => s + (l.km || 0), 0), em = L.reduce((s, l) => s + (l.e ? l.km : 0), 0), dh = L.reduce((s, l) => s + (l.k === 'd' ? l.h : 0), 0), wh = L.reduce((s, l) => s + (l.k === 'w' ? l.h : 0), 0); let c = d.c, rs = 0; for (const l of L) if (l.k === 'd') { let h = l.h; while (c + h > 4.001) { h -= 4 - c; c = 0; rs += .5; } c += h; }
    const rev = (j.p || 0) + (b ? b.p : 0), fu = this.fuel(km) * (b ? 1.06 : 1), to = this.toll(km), bo = Math.round(rev * .07); return { L, km, em, dh, wh, rs, rev, fu, to, bo, net: rev - fu - to - bo, tot: d.h + dh, end: d.now + dh + wh + rs, over: d.h + dh > 10.001, late: d.now + dh + wh + rs > 21 };
  },
  /* 開始一趟；trip 會一步一步走 */
  go(jid, bid, tid, did, own) { const S = this.S, j = S.jobs.find(x => x.id === jid) || S.left.find(x => x.id === jid), b = bid ? S.jobs.find(x => x.id === bid) : null, t = S.tk.find(x => x.id === tid), d = S.dr.find(x => x.id === did); if (!j || !t || !d) return null; const q = this.quote(j, b, t, d); S.jobs = S.jobs.filter(x => x !== j && x !== b); S.left = S.left.filter(x => x !== j); const T = { j, b, tid, did, L: q.L, i: 0, t0: d.now, own, km: 0, em: 0, cost: 0, rev: 0, det: 0, lk: 0, note: [], unlock: 0, x: 0 }; if (!own) { this.auto(T); return T; } S.trip = T; return T; },
  T(t) { return this.S.tk.find(x => x.id === t.tid); }, D(t) { return this.S.dr.find(x => x.id === t.did); },
  seg(d, k, h, n) { const l = d.tl[d.tl.length - 1]; if (l && l.k === k && l.n === n) l.h += h; else d.tl.push({ k, h, n }); d.now += h; }, pay(k, v) { const S = this.S; S.cash -= v; S.m[k] += v; },
  /* 開一段路。連續 4 小時會自動休息 30 分 */
  drive(T, l) {
    const S = this.S, t = this.T(T), d = this.D(T), out = []; let h = l.h * (S.rain ? 1.12 : 1) * (this.r() < .16 ? this.rr(1.1, 1.35) : this.rr(.97, 1.05)); const jam = h > l.h * 1.2; while (d.c + h > 4.001 && !T.norest) { const a = Math.max(0, 4 - d.c); if (a) { this.seg(d, 'd', a, '開車'); d.h += a; h -= a; } this.seg(d, 'r', .5, '休息'); d.c = 0; out.push('連續開了 4 小時，先休息 30 分。'); } this.seg(d, 'd', h, '開車'); d.h += h; d.c += h;
    const f = this.fuel(l.km) * (l.e ? .92 : 1.08) * (t.f.oil ? 1.08 : 1), to = this.toll(l.km); this.pay('fuel', f); this.pay('toll', to); T.cost += f + to; T.km += l.km; if (l.e) { T.em += l.km; S.m.emp += l.km; } S.m.km += l.km; t.km += l.km; t.tr = Math.max(0, t.tr - l.km * .00042); t.sv += l.km; t.loc = l.z; if (jam) out.push('路上塞車，多花了一點時間。');
    /* 風險：每一項沒修好的、太累、下雨都會加上去 */
    let p = .00000075 * l.km * (1 + d.fa / 40) * (S.rain ? 1.6 : 1) * (1.35 - d.sk * .4); p *= (t.f.air ? 2.5 : 1) * (t.f.line ? 2.2 : 1) * (t.tr < 3 ? 2 : 1) * (T.unlock ? 6 : 1) * (d.h > 10 ? 3 : 1) * (T.over ? 1.8 : 1) * (t.f.cam ? 1.4 : 1); if (this.r() < p * 10) { const v = Math.round(this.rr(6, 22)) * 1e4; this.pay('rep', v); T.cost += v; t.st = 4; S.rep = this.cl(S.rep - 8, 0, 100); d.mo -= 10; T.x = 1; out.push(`出事了，車頭受損，沒有人重傷。修車花 ${wan(v)}元，要停 4 天。`); S.act.push(['bad', '出車禍']); }
    if (t.tr < 2.4 && this.r() < .12) { this.pay('rep', 13500); T.cost += 13500; t.tr = Math.min(9, t.tr + 2.5); this.seg(d, 'w', 1.5, '換胎'); out.push('右後內輪爆胎，叫道路救援換胎，花 1.35 萬元，等了 1.5 小時。'); } if (t.f.oil && this.r() < .06) { this.pay('rep', 26000); T.cost += 26000; t.f.oil = 0; this.seg(d, 'w', 2.5, '拋錨'); out.push('引擎過熱停在路肩，拖吊加修理花 2.6 萬元。'); }
    if (t.f.lamp || t.f.refl) if (this.r() < .10) { this.pay('fine', 2400); T.cost += 2400; out.push((t.f.lamp ? '燈不亮' : '反光條掉了') + '，被攔下來開單 2,400 元。'); } if (T.over && !l.e && this.r() < .38) { const v = this.ovFine(T.gw); this.pay('fine', v); T.cost += v; d.mo -= 4; T.over = 0; out.push(`路上被攔下過磅，總重 ${T.gw.toFixed(1)} 噸，罰 ${nf(v)} 元。`); }
    if (d.h > 10.01 && !T.vi && this.r() < .30) { T.vi = 1; const v = Math.round(this.cl(9000 + (d.h - 10) * 14000, 9000, 90000) / 1000) * 1000; this.pay('fine', v); T.cost += v; S.rep = this.cl(S.rep - 3, 0, 100); out.push(`行車紀錄被抽查，一天開了 ${d.h.toFixed(1)} 小時，公司被罰 ${nf(v)} 元。`); } return out;
  },
  gross(j) { return this.TR + (j.sz === 20 ? 2.3 : this.BOX) + j.real; }, ovFine: g => { const x = Math.ceil(g - 35 - .001); return 10000 + Math.max(0, x) * 1000; },
  /* 完成運送，收錢、算延滯費 */
  deliver(T, j) { const S = this.S; let v = j.p; if (S.d > j.dl) { const n = S.d - j.dl; v = Math.round(v * (1 - .08 * n)); S.m.late++; S.rep = this.cl(S.rep - 3 * n, 0, 100); T.note.push(`比客戶要的日期晚 ${n} 天，運費少收 ${8 * n}%。`); } else S.rep = this.cl(S.rep + 1.1, 0, 100); S.cash += v; S.m.rev += v; T.rev += v; },
  det(j) { const n = this.S.d - j.due; return n <= 0 ? 0 : (j.sz === 20 ? .5 : 1) * (Math.min(n, 5) * 1000 + Math.max(0, n - 5) * 2400); },
  give(T, j) { const v = this.det(j); if (v) { this.pay('det', v); T.cost += v; T.det += v; T.note.push(`空櫃晚還 ${this.S.d - j.due} 天，延滯費 ${nf(v)} 元。`); } },
  finish(T) { const S = this.S, d = this.D(T); if (T.j.k !== 'ret') S.m.trip++; const bo = Math.round(T.rev * .07); if (bo) { this.pay('wage', bo); T.cost += bo; } d.fa = this.cl(d.fa + (d.h > 10 ? 9 : d.h > 8 ? 4 : 2), 0, 100); if (d.h > 10) d.mo -= 5; T.end = d.now; T.done = 1; S.act.push([T.rev - T.cost > 0 ? 'good' : 'warn', `${this.T(T).pl} ${T.j.k === 'ret' ? '還空櫃' : this.PL[T.j.port].n + '到' + this.PL[T.j.city].n}`, T.rev - T.cost]); S.trip = null; S.t = Date.now(); return T; },
  /* 交給司機：熟練的司機比較會先檢查、過磅、鎖好 */
  auto(T) {
    const t = this.T(T), d = this.D(T), ok = this.r() < d.sk; if (ok) for (const c of this.CHK) if (this.bad(t, c[0]) && (c[3] < 4000 || c[0] === 'tire' && t.tr < 2.6)) { this.fix(t, c[0]); T.cost += c[3]; T.note.push(d.n + '出車前發現' + c[1] + '有問題，先修好了。'); } if (!ok && this.r() < .12) T.unlock = 1; let g = 0; for (; T.i < T.L.length; T.i++) { const l = T.L[T.i]; if (l.k === 'd') { T.note.push(...this.drive(T, l)); continue; } const w = this.wait(T, l); if (l.id === 'get' || l.id === 'load') { const j = l.id === 'get' ? T.j : T.b || T.j; T.gw = this.gross(j); if (T.gw > 35) { if (this.r() < d.sk) { this.seg(d, 'w', 1.5, '減載'); T.note.push(`過磅 ${T.gw.toFixed(1)} 噸，超過 35 噸，退回去減載。`); j.real = 18.2; T.gw = this.gross(j); } else { T.over = 1; T.note.push(`過磅 ${T.gw.toFixed(1)} 噸，司機覺得應該沒關係，就開走了。`); } } } this.seg(d, 'w', w, l.n); if (l.id === 'drop') { this.deliver(T, T.j); if (w > 2.2) { const v = Math.round((w - 2) * 800 / 100) * 100; if (this.r() < d.sk * .7) { this.S.cash += v; this.S.m.rev += v; T.rev += v; T.note.push(`等了 ${w.toFixed(1)} 小時，收到等候費 ${nf(v)} 元。`); } } } if (l.id === 'give') { T.over = 0; this.deliver(T, T.b || T.j); } if (l.id === 'ret') this.give(T, T.j); if (l.id === 'load' && T.b) this.give(T, T.j); if (T.x) break; } if (T.x) { this.T(T).loc = 'tc'; if (!T.rev) this.S.rep = this.cl(this.S.rep - 4, 0, 100); } return this.finish(T);
  },
  wait(T, l) { return l.id === 'get' ? this.rr(.4, 1.7) : l.id === 'drop' ? (this.r() < .22 ? this.rr(2.4, 4) : this.rr(.8, 1.9)) : l.id === 'load' ? this.rr(.9, 2.1) : l.h * this.rr(.7, 1.5); },
  bad(t, k) { return k === 'tire' ? t.tr < 3 : !!t.f[k]; }, fix(t, k) { const c = this.CHK.find(c => c[0] === k); this.pay('rep', c[3]); if (k === 'tire') t.tr = Math.min(9, t.tr + 3); t.f[k] = 0; if (k === 'oil') t.sv = 0; },
  wear(t, n = 1) { for (const c of this.CHK) if (c[0] !== 'tire' && this.r() < (.018 + (t.used ? .014 : 0)) * n * (c[0] === 'oil' ? .4 + t.sv / 9000 : 1)) t.f[c[0]] = 1; },
  /* ---------- 收工 ---------- */
  open() { return !this.S.shut && this.date().getDay() !== 0; }, port() { return this.S.shut ? '颱風' : this.date().getDay() === 0 ? '星期日' : ''; },
  payroll() { const S = this.S; return S.dr.reduce((s, d) => s + d.w * 1.17, 0); }, fixed() { const S = this.S; return 36000 + S.tk.length * 21000 + S.ch * 1200; }, inst() { const S = this.S; return S.loan > 0 ? Math.min(S.loan, Math.max(38000, S.loan0 ? S.loan0 / 72 : 330e4 / 72)) : 0; }, int() { return this.S.loan * .032 / 12; },
  endDay() {
    const S = this.S, m = S.m, a = S.act.slice(), c0 = S.c0 ?? 220e4, dr = S.dr.map(d => ({ n: d.n, h: d.h, tl: d.tl, end: d.now })); S.act = []; const lost = S.jobs.filter(j => j.exp <= S.d).length; S.sum = { d: S.d, a, dc: S.cash - c0, dr, lost, idle: S.tk.filter(t => !t.st).length - new Set(a.map(x => x[1].split(' ')[0])).size, tr: '' };
    for (const d of S.dr) { const e = d.now; d.end = d.tl.length ? e : 0; d.now = Math.max(6, d.end ? d.end + 10 - 24 : 6); d.fa = this.cl(d.fa - (d.h < 1 ? 16 : d.h > 9.5 ? 1 : 5) - (e < 18 ? 3 : 0), 0, 100); d.mo = this.cl(d.mo + (d.fa > 45 ? -1.5 : .3) + (d.w < 50000 + d.sk * 14000 ? -.35 : .15), 0, 100); d.yh = d.h; d.h = 0; d.c = 0; d.tl = []; if (d.mo < 32 && this.r() < .06) d.quit = 1; } const q = S.dr.filter(d => d.quit); for (const d of q) { this.say('bad', d.n + '離職了，覺得太累或薪水太少'); S.sum.quit = d.n; } S.dr = S.dr.filter(d => !d.quit);
    for (const t of S.tk) { if (t.st > 0 && --t.st === 0) this.say('good', t.pl + '修好了'); this.wear(t, 1); if (S.d > t.insp && !t.ex) { t.ex = 1; this.say('bad', t.pl + '板架驗車過期，不能上路'); } } for (const j of S.left) j.w = 1; if (this.r() < .05) S.oil = +this.cl(S.oil + this.rr(-1.2, 1.4), 25, 33).toFixed(1); m.day++;
    const mo = this.date().getMonth(); do { S.d++; if (this.date().getMonth() !== mo && !S.sum.mon) this.month(mo); } while (this.date().getDay() === 0); S.shut = 0; const M = this.date().getMonth(); S.rain = this.r() < (M > 3 && M < 9 ? .3 : .14) ? 1 : 0; if (M > 5 && M < 10 && this.r() < .022) { S.shut = 1; this.say('warn', '颱風來了，今天港口不作業'); }
    S.jobs = S.jobs.filter(j => j.exp >= S.d); const want = 3 + S.tk.length * 2.2 * (.55 + S.rep / 90); while (S.jobs.length < want && S.jobs.length < 22) S.jobs.push(this.mk()); if (this.r() < .4) { const j = this.pick(S.jobs.filter(j => j.k === 'imp')); if (j) S.jobs.push(this.mk({ k: 'exp', port: j.port, line: j.line, sz: j.sz })); } if (S.d % 6 === 0) this.cands(); S.c0 = S.cash; if (S.cash < -60e4) { if (++S.red > 5) S.over = 1; } else S.red = 0; S.t = Date.now(); return S.sum;
  },
  month(mo) { const S = this.S, m = S.m, w = this.payroll(), f = this.fixed(), i = this.int(), p = this.inst(); m.wage += w; m.fix += f; m.int += i; S.cash -= w + f + i + p; S.loan -= p; m.net = m.rev - m.fuel - m.toll - m.wage - m.fix - m.rep - m.fine - m.det - m.int - m.oth; m.mo = mo; m.p = p; S.hist.push(m); if (S.hist.length > 24) S.hist.shift(); S.sum.mon = m; S.best = Math.max(S.best, m.net / Math.max(1, m.rev)); S.m = this.blank(); },
  /* 本月過了多少：薪水、固定開銷、利息按天數分攤 */
  part() { const d = this.date(); return d.getDate() / new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); },
  soFar() { const m = this.S.m, k = this.part(); return { ...m, wage: m.wage + this.payroll() * k, fix: m.fix + this.fixed() * k, int: m.int + this.int() * k }; },
  net() { const m = this.soFar(); return m.rev - m.fuel - m.toll - m.wage - m.fix - m.int - m.rep - m.fine - m.det - m.oth; },
  /* ---------- 車隊 ---------- */
  BUY: { used: { n: '中古車', p: 210e4, d: '已開 40 萬公里，比較常要修', o: () => ({ km: 400000, tr: 5, used: 1 }) }, neu: { n: '新車', p: 480e4, d: '車頭加板架，前幾年很少修', o: () => ({ km: 0, tr: 9, used: 0 }) } },
  buy(k) { const S = this.S, B = this.BUY[k], dn = B.p * .3; if (S.cash < dn || S.tk.length >= 10) return 0; S.cash -= dn; S.loan += B.p - dn; S.loan0 = S.loan; S.tk.push(this.truck(B.o())); S.ch++; return 1; },
  value: t => t.used ? 150e4 : Math.max(180e4, 430e4 - t.km * 4), sell(id) { const S = this.S, t = S.tk.find(x => x.id === id); if (!t || S.tk.length < 2) return 0; const v = this.value(t); S.cash += v; S.tk = S.tk.filter(x => x !== t); S.ch = Math.max(S.tk.length, S.ch - 1); return v; },
  hire(id) { const S = this.S, c = S.cand.find(x => x.id === id); if (!c) return 0; S.cand = S.cand.filter(x => x !== c); c.now = 6; S.dr.push(c); this.pay('oth', 12000); return 1; },
  /* 建議派車：先挑一趟下來賺最多、又不會超時的 */
  sug(t, d) { let b = null; for (const j of [...this.S.jobs, ...this.S.left]) { for (const k of [null, ...this.backs(j)]) { const q = this.quote(j, k, t, d); if (q.over || q.end > 20.5) continue; const v = j.k === 'ret' ? 2500 + this.det({ ...j, due: j.due - 2 }) - q.fu : q.net / Math.max(3, q.dh + q.wh) * 6 + (j.dl <= this.S.d ? 900 : 0); if (!b || v > b.v) b = { j, b: k, q, v }; } } return b && b.v > 300 ? b : null; },
  free() { const S = this.S; return S.tk.filter(t => !t.st && !(S.d > t.insp)); }, pairs() { const S = this.S, T = this.free(), D = S.dr.slice().sort((a, b) => a.now - b.now); return T.map((t, i) => [t, S.dr.find(d => d.tk === t.id) || D[i]]).filter(p => p[1]); },
  /* 指標 */
  empR(m = this.S.m) { return m.km ? m.emp / m.km : 0; }, perKm(m = this.S.m) { return m.km ? (m.fuel + m.toll + m.rep + m.wage + m.fix + m.int) / m.km : 0; }
};
if (typeof module !== 'undefined') Object.assign(globalThis, { Haul });
