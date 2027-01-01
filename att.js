'use strict';
/* 出勤方式：每一天上幾小時。單日設定 > 做幾休幾 > 每週排法 > 整體規則；守法時每月加班到 46 小時就自動減少 */
const Att = (() => {
  const DAY = 864e5, CAP = 46, g = () => Sim.G, sr = d => Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) / DAY), dt = n => { const u = new Date(n * DAY); return new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate()); };
  const today = () => { const G = g(); return sr(new Date(G.y, G.mo, G.d)); }, gcd = (a, b) => b ? gcd(b, a % b) : a;
  const init = G => { G.att = G.att || { ov: {}, wk: null, rot: null, nx: null, v: 0 }; if (G.ot0 === undefined) G.ot0 = Math.max(0, ...G.staff.map(p => p.ot || 0)); };
  /* 這一天用哪一套規則 */
  const cfg = n => { const G = g(), A = G.att, N = A.nx; return N && n >= N.at ? N : { sat: G.set.sat, ot: G.set.ot, rot: A.rot, wk: A.wk }; };
  const R = n => { const G = g(); return G && G.att ? cfg(n === undefined ? today() : n).rot : null; };
  /* 做幾休幾：需要幾組人、每組怎麼輪日夜班 */
  function rota(r) { const L = r.on + r.off, even = r.on % 2 === 0, P = even ? L : 2 * L, half = even ? r.on / 2 : r.on, s = gcd(P, half); return { L, P, half, s, K: P / s, per: half / s, even }; }
  const slot = (r, n, c) => { const q = rota(r), k = ((n + c * q.s) % q.P + q.P) % q.P; if (q.even) return k < r.on ? (k < q.half ? 0 : 1) : -1; const j = k % q.L; return j < r.on ? (k < q.L ? 0 : 1) : -1; };
  const heads = r => 2 * (r.on + r.off) / r.on;
  /* 每個上班日有幾小時算加班：每天超過 10 小時，或平均每週超過 40 小時的部分 */
  const otd = r => Math.max(0, r.h - 10, r.h - 40 * (r.on + r.off) / (7 * r.on)), otm = r => otd(r) * 30.4 * r.on / (r.on + r.off);
  const bad = r => { const b = []; if (r.on > 6) b.push('連續上班超過 6 天，每 7 天至少要有 1 天例假'); if (r.h > 12) b.push('一天連加班不能超過 12 小時'); if (otm(r) > CAP) b.push(`每月加班約 ${Math.round(otm(r))} 小時，上限 ${CAP} 小時`); return b; };
  /* 還沒考慮上限時，這天排幾小時（輪班時是一班幾小時） */
  function raw(n) {
    const G = g(), A = G.att, d = dt(n), k = HR.kind(d), c = cfg(n), ov = A.ov[n]; if (c.rot) return ov === 0 ? 0 : c.rot.h;
    if (k === 'sun') return 0; if (ov !== undefined) return G.set.shift > 1 ? Math.min(8, ov) : ov; if (k === 'hol') return G.set.hol ? 8 : 0;
    const w = c.wk; if (w && n >= w.from && (!w.to || n <= w.to) && G.set.shift === 1) return w.h[d.getDay()];
    return k === 'sat' ? c.sat ? 8 : 0 : 8 + (G.set.shift === 1 ? c.ot : 0);
  }
  const use = (n, h) => { const k = HR.kind(dt(n)); return k === 'sat' ? h : Math.max(0, h - 8); };
  let memo = { s: '', m: new Map() };
  function month(y, mo) {
    const G = g(), S = G.set, sig = `${S.sat}|${S.hol}|${S.ot}|${S.law}|${S.shift}|${G.att.v}|${G.day}|${G.ot0}|${G.y}|${G.mo}|${G.d}`; if (memo.s !== sig || memo.g !== G) memo = { s: sig, g: G, m: new Map() }; const key = y * 12 + mo; if (memo.m.has(key)) return memo.m.get(key);
    const nd = new Date(y, mo + 1, 0).getDate(), n0 = sr(new Date(y, mo, 1)), t = today(), cur = y === G.y && mo === G.mo, M = { h: [0], cut: {}, ot: cur ? G.ot0 : 0 };
    for (let d = 1; d <= nd; d++) { const n = n0 + d - 1; let h = raw(n); if (!R(n)) { const past = cur && n < t; let u = use(n, h); if (!past) { if (S.law && u > 0 && M.ot + u > CAP) { const left = Math.max(0, CAP - M.ot), z = Math.floor(left), k = HR.kind(dt(n)); M.cut[d] = h; h = k === 'sat' ? z : 8 + z; u = use(n, h); } M.ot += u; } } else if (h) { const r = R(n); M.ot += otd(r) * r.on / (r.on + r.off); } M.h.push(h); } memo.m.set(key, M); return M;
  }
  const hrs = d => { const G = g(); return G.att ? month(d.getFullYear(), d.getMonth()).h[d.getDate()] : 8; };
  const len = () => { const r = R(); return r ? r.h : 8; }, now_ = () => dt(today());
  /* 今天總共開幾小時 */
  const dayH = () => { const G = g(), S = G.set, r = R(); if (r) return 2 * r.h; const h = hrs(now_()) || 8; return S.shift > 1 ? 8 * S.shift : h; };
  const cur = () => { const G = g(); return Math.min(G.set.shift - 1, Math.floor(G.hour / len())); }, pos = h => { const i = Math.min(g().set.shift - 1, Math.floor(h / len())); return h - i * len(); };
  const kind = d => { const k = HR.kind(d); return R(sr(d)) ? (HR.hol(d) ? 'hol' : '') : k; };
  const isOT = () => { const G = g(), r = R(); if (r) return !!G.dt || pos(G.hour) + 1 > r.h - otd(r) + 1e-6; return !!G.dt || G.set.shift === 1 && G.hour >= 8; };
  /* 這個小時要多付幾倍時薪、算幾小時加班 */
  function pay() {
    const G = g(), r = R(), k = pos(G.hour), t = i => i < 2 ? 4 / 3 : 5 / 3; if (r) { const o = otd(r), i = k - (r.h - o), f = Math.max(0, Math.min(1, i + 1)); return { k: (f ? t(Math.max(0, i)) * f : 0) + (G.dt === 'hol' && k < 8 ? 1 : 0), o: f, hol: G.dt === 'hol' && k < 8 }; }
    if (G.dt === 'hol') return k < 8 ? { k: 1, o: 0, hol: 1 } : { k: t(k - 8), o: 1 }; if (G.dt) return { k: k < 8 ? t(k) : 8 / 3, o: 1 }; return { k: t(G.hour - 8), o: 1 };
  }
  /* 輪休：把人平均分到各組，今天輪到休息的人 sh 是 -1 */
  function roll() {
    const G = g(), r = R(); if (!r) { for (const p of G.staff) if (p.sh < 0 || p.cr !== undefined) { if (p.sh < 0) p.sh = 0; delete p.cr; } return; } const q = rota(r), n = today(), wd = !HR.kind(now_()), by = {}; if (G.set.shift !== 2) G.set.shift = 2;
    for (const p of G.staff) if (!HR.desk(p.role) && p.cr >= 0 && p.cr < q.K) { const k = p.role + (p.rk ? 1 : 0); (by[k] = by[k] || Array(q.K).fill(0))[p.cr]++; }
    for (const p of G.staff) { if (HR.desk(p.role)) { p.sh = wd ? 0 : -1; continue; } if (!(p.cr >= 0 && p.cr < q.K)) { const k = p.role + (p.rk ? 1 : 0), b = by[k] = by[k] || Array(q.K).fill(0), i = b.indexOf(Math.min(...b)); p.cr = i; b[i]++; } p.sh = slot(r, n, p.cr); }
  }
  /* 換日：到了實施日就換規則 */
  function day() {
    const G = g(), A = G.att, t = today(), N = A.nx; if (N && t >= N.at) { G.set.sat = N.sat; G.set.ot = N.ot; A.rot = N.rot; A.wk = N.wk; G.set.shift = N.rot ? 2 : N.sh || (A.sh0 || 1); if (!N.rot) for (const p of G.staff) { delete p.cr; if (p.sh < 0) p.sh = 0; p.sh = Math.min(p.sh, G.set.shift - 1); } A.nx = null; A.v++; Sim.say('info', '新的出勤方式從今天開始'); }
    for (const k in A.ov) if (+k < t - 40) delete A.ov[k]; G.ot0 = Math.max(0, ...G.staff.filter(p => !HR.desk(p.role)).map(p => p.ot || 0)); roll();
  }
  const put = (c, at) => { const G = g(), A = G.att; if (c.rot && !A.rot) A.sh0 = G.set.shift; A.nx = { sat: false, ot: 0, rot: null, wk: null, ...c, at }; A.v++; if (!G.open && !G.day) { A.nx.at = today(); day(); } };
  /* 勞檢要求改善：回到合法的排法 */
  const safe = () => { const G = g(), A = G.att; G.set.ot = 0; G.set.law = true; if (A.rot && bad(A.rot).length) { A.rot = { ...A.rot, on: Math.min(6, A.rot.on), h: Math.min(10, A.rot.h) }; while (bad(A.rot).length && A.rot.h > 8) A.rot.h--; } A.v++; };
  const wd = () => { const r = R(); return r ? 30.4 : 21.7; };
  return { init, R, rota, slot, heads, otd, otm, bad, month, hrs, raw, len, dayH, cur, pos, kind, isOT, pay, roll, day, put, safe, wd, sr, dt, today, CAP, lack: (n, r = R()) => { const q = rota(r); return Math.ceil(n / q.per) * q.K; }, off: d => hrs(d) === 0 };
})();
if (typeof module !== 'undefined') module.exports = Att;
