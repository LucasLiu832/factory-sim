'use strict';
/* 每季考核、當面談、降職和申訴。p.rv 是最近一次的分數 [產量, 品質, 出勤, 配合, 總分]，p.r0 是上一次的總分 */
const Rev = {
  LOW: 70, N: ['產量', '品質', '出勤', '配合'],
  init(g) { g.rv = { q: null, ap: [], rule: g.sz > 1 ? 1 : 0, his: [], ...g.rv }; },
  /* 主管打分：從這一季真的發生的事算出來 */
  score(p, G, B) {
    const c = Sim.clamp, v = HR.lv(p), u = B.u[p.u], tm = u && v > 0 ? (u.sk - .93) * 60 : 0, r = ((p.id * 9301 + (G.rv.n || 0) * 4973) % 97) / 97 - .5;
    const pr = c(80 + (p.sk - .93) * 62 + (B.at - .8) * 45 + tm - p.fa * .12 + r * 7, 30, 99), ql = c(84 - (B.bad - .035) * 330 + (p.sk - .93) * 42 + (B.er[p.id] || 0) * -5 + r * 5, 30, 99), at = c(98 - (p.ab || 0) * 7 - (p.tr === 'frail' ? 3 : 0), 30, 99), co = c(64 + (p.mo - 50) * .55 - (p.tr === 'lazy' ? 12 : p.tr === 'hot' ? 6 : 0) - (p.warn ? 4 : 0) + (p.tk && G.day - p.tk < 70 ? 7 : 0) - r * 6, 30, 99);
    const l = [pr, ql, at, co].map(Math.round); return [...l, Math.round(l[0] * .35 + l[1] * .25 + l[2] * .2 + l[3] * .2)];
  },
  adv(p) { const t = p.rv ? p.rv[4] : 75, v = HR.lv(p), nx = (p.rk || 0) < HR.top(p.role); return t < this.LOW ? v > 0 && v < 5 ? ['降為' + this.down(p).n, 'lo'] : ['先找他談', 'lo'] : t >= 91 && nx ? ['升' + HR.step(p.role, (p.rk || 0) + 1).n, 'ga'] : t >= 88 ? ['加薪', 'ga'] : ['維持', 'mu']; },
  make(mo) {
    const G = Sim.G, R = G.rv, H = G.hist.slice(-3), S = f => H.reduce((s, m) => s + (f(m) || 0), 0), B = { at: Sim.clamp(S(m => m.made) / Math.max(1, S(m => m.plan)), .4, 1.1), bad: S(m => m.scrap) / Math.max(1, S(m => m.inp)), u: {}, er: {} };
    for (const c of Org.all()) { const l = Org.ppl(c); B.u[c.id] = { sk: l.length ? l.reduce((s, p) => s + p.sk, 0) / l.length : .93 }; } for (const x of G.mg.log) if (x.b) B.er[x.p] = (B.er[x.p] || 0) + 1; R.n = (R.n || 0) + 1;
    for (const p of G.staff) { p.r0 = p.rv ? p.rv[4] : 0; p.rv = this.score(p, G, B); p.nt = this.note_(p, B); p.ab = 0; if (p.rv[4] < this.LOW) { p.w1 = (p.w1 || 0) + 1; p.wd = p.wd || G.day; } else { p.w1 = 0; p.wd = 0; } }
    R.q = { y: mo === 11 ? G.y - 1 : G.y, k: Math.floor(mo / 3) + 1, d: G.day }; R.nw = 1;
  },
  note_(p, B) { const v = p.rv, l = []; if (v[2] < 80) l.push(`這一季請假 ${p.ab || 0} 次`); if (v[0] < 72) l.push('做的量比同事少'); if (v[1] < 72) l.push(B.er[p.id] ? `判斷出錯 ${B.er[p.id]} 次` : '做壞的比別人多'); if (v[3] < 62) l.push('交代的事常常拖著沒做'); if (p.fa > 48) l.push('看起來很累'); return l.length ? l.join('，') + '。' : v[4] > 87 ? '做得又快又好，也會幫忙帶新人。' : '該做的都有做到。'; },
  name: q => q ? `${q.y} 年第${'一二三四'[q.k - 1]}季` : '', low: d => Sim.G.staff.filter(p => p.rv && p.rv[4] < Rev.LOW && (!d || d.c.some(c => c.id === p.u))),
  /* 降一級以後是什麼 */
  down(p) { const k = Math.min(p.rk || 0, HR.top(p.role)) - 1; return HR.step(p.role, Math.max(0, k)); },
  who(p) { const s = Org.sup(p); return s ? Org.title(s) + ' ' + s.n : '老闆'; },
  /* 五個理由：少一個，申訴就比較容易成功 */
  why(p) { const G = Sim.G; return [['考核低於 ' + this.LOW + ' 分', !!(p.rv && p.rv[4] < this.LOW)], ['提醒過，也給過改善時間', !!(p.tk && G.day - p.tk >= 10 || (p.w1 || 0) > 1)], ['工作規則寫清楚會降職', !!G.rv.rule], ['新工作他做得來', true], ['有當面說明，讓他回應', !!(p.ex && G.day - p.ex < 30)]]; },
  odds(p) { const n = this.why(p).filter(x => !x[1]).length, c = v => Sim.clamp(v, .03, .92), t = p.ex && Sim.G.day - p.ex < 30; return { n, ap: c((t ? .12 : .22) + (n - (t ? 0 : 1)) * .16 + .13 * !t), q: c(.08 + n * .06 + (p.mo < 45 ? .1 : 0)) }; },
  cut(p) { const k = p.rk || 0, a = HR.base(p.role) * (HR.RANK[k].k - HR.RANK[Math.max(0, k - 1)].k); return Math.min(p.w - Math.round(HR.base(p.role) * .86 / 500) * 500, Math.max(1000, Math.min(6000 * W.ms, Math.round(a * .6 / 500) * 500))); },
  /* 找他談：知道原因，心情和配合會好一點。同一個人一個月談一次 */
  talk(p) {
    const G = Sim.G; if (p.tk && G.day - p.tk < 20) return null; p.tk = G.day; p.ex = G.day; const a = p.fa > 48 ? ['「最近常加班，回家倒頭就睡，早上爬不起來。」', '先讓他少加一點班'] : p.mo < 48 ? ['「我覺得做多做少都一樣，沒有人在看。」', '他想知道做得好會有什麼'] : p.sk < .9 ? ['「有些地方我還不太會，不好意思一直問。」', '安排他上課會有用'] : p.tr === 'lazy' ? ['「我知道，我會改。」', '下個月再看他有沒有做到'] : ['「我會注意，謝謝老闆直接跟我說。」', '他有聽進去']; p.mo = Sim.clamp(p.mo + 6, 0, 100); p.fa = Math.max(0, p.fa - 6); if (p.sk < .9) p.sk += .02; return a;
  },
  demote(p) {
    const G = Sim.G, o = this.odds(p), ti = Org.title(p), c = Math.max(0, this.cut(p)), e = { p: p.id, n: p.n, d: G.day, w: c, rk: p.rk, m: o.n, t: ti, r: '' }; p.rk = Math.max(0, (p.rk || 0) - 1); p.w -= c; p.mo = Math.max(0, p.mo - 18); for (const q of G.staff) if (q.u === p.u && q !== p) q.mo += o.n > 1 ? -2 : .5; if (Sim.rnd() < o.ap) { e.at = G.day + 5; G.rv.ap.push(e); } else if (Sim.rnd() < o.q) p.quit = G.day + 8; G.rv.his.unshift(e); if (G.rv.his.length > 12) G.rv.his.pop(); Sim.assign(); return e;
  },
  /* 申訴：人事課拿考核表和提醒紀錄來看 */
  day() {
    const G = Sim.G; for (const e of G.rv.ap.filter(e => G.day >= e.at)) { G.rv.ap = G.rv.ap.filter(x => x !== e); const p = Sim.byId(e.p); if (!p) continue; if (e.m < 1) { e.r = '紀錄齊全，維持降職'; e.k = 'ga'; } else if (e.m < 3) { p.w += e.w; G.cash -= e.w; G.m.wage += e.w; p.mo += 5; e.r = '紀錄少一部分，薪水恢復，職位照新的'; e.k = 'am'; } else { p.w += e.w; p.rk = e.rk; const c = e.w + m$(2e4); G.cash -= c; G.m.evt += c; p.mo += 8; for (const q of G.staff) q.mo -= 2; e.r = '理由不足，恢復原職，補薪水和處理費'; e.k = 'lo'; } G.rv.ms = e; Sim.say(e.k === 'ga' ? 'good' : 'warn', `${e.n}的申訴結果：${e.r}`); }
  },
  next: c => Sim.G.staff.filter(p => p.u === c.id && HR.lv(p) < 3).sort((a, b) => HR.lv(b) - HR.lv(a) || (b.rv ? b.rv[4] : b.sk * 80) - (a.rv ? a.rv[4] : a.sk * 80))[0] || null,
  /* 補一個空缺：從底下最好的人升上來；v 是要補的職級 */
  fill(L, v) { const p = L.filter(p => HR.lv(p) < v && (HR.LAD[p.role] || []).some(x => x[2] === v)).sort((a, b) => HR.lv(b) - HR.lv(a) || b.sk * b.mo - a.sk * a.mo)[0]; if (!p) return null; p.rk = HR.LAD[p.role].findIndex(x => x[2] === v) + 1; p.w = Math.max(p.w, HR.pay(p)); p.mo = Math.min(100, p.mo + 12); Sim.assign(); return p; }
};
if (typeof module !== 'undefined') Object.assign(globalThis, { Rev });
