'use strict';
/* VAVE：員工效率夠，同樣的產量用比較少的人。只減成型作業員和成品檢。G.vv = { h: 每班最近 20 天的效率, op, qa: 每班減幾人, q: 1 離職不補, ld: 每班多出來的負擔 } */
const Vave = {
  MAX: 1.25, N: 20,
  st(G = Sim.G) { return G.vv = G.vv || { h: [], op: [], qa: [], q: 0, ld: [], no: 0, tr: -99 }; },
  who(G, r, k) { return G.staff.filter(p => p.role === r && !p.rk && Crew.sh(p, G) === k && (r === 'op' ? true : Crew.table(p))); },
  eff(G, r, k) { const L = this.who(G, r, k); return L.length ? L.reduce((s, p) => s + Sim.eff(p) / (p.slack ? .3 : 1), 0) / L.length : 0; },
  base(G, r, k) { return Crew.posts(G, 1).filter(x => x.sh === k && !x.lv && (r === 'op' ? x.sc === 'weld' : x.w === 'fqc')).reduce((s, x) => s + x.c, 0); },
  avg(G, r, k, n = this.N) { const h = (this.st(G).h[k] || []).slice(-n).map(x => x[r === 'op' ? 0 : 1]).filter(x => x > 0); return h.length ? h.reduce((a, b) => a + b, 0) / h.length : this.eff(G, r, k); },
  need: (b, e, r) => Math.max(r === 'op' ? Math.ceil(b * .75) : 1, Math.min(b, Math.ceil(b / Math.min(Vave.MAX, Math.max(.01, e)) - 1e-6))),
  rows(G = Sim.G) { const v = this.st(G), l = []; for (let k = 0; k < Crew.S(G); k++) for (const r of ['op', 'qa']) { const b = this.base(G, r, k); if (!b) continue; const e = this.avg(G, r, k), n = this.need(b, e, r); l.push({ k, r, b, e, n, c: Math.min(b, v[r][k] || 0), d: Math.max(0, b - n - (v[r][k] || 0)) }); } return l; },
  wage(G = Sim.G) { const L = G.staff.filter(p => p.role === 'op' && !p.rk); return L.length ? L.reduce((s, p) => s + p.w, 0) / L.length * HR.bur : 0; },
  /* 這幾個人是誰：每班熟練度、士氣比較低的先 */
  pick(G = Sim.G) { const l = []; for (const x of this.rows(G)) { const L = this.who(G, x.r, x.k).sort((a, b) => a.sk * a.mo - b.sk * b.mo), n = Math.max(0, L.length - (x.b - x.c - x.d)); l.push(...L.slice(0, Math.min(x.d, n))); } return l; },
  sev: L => L.reduce((s, p) => s + Math.round(p.w * (.5 + p.days / 260 * .5) + p.w / 3), 0),
  /* 別的課還缺的人數 */
  open(G = Sim.G) { const t = Crew.tot(G), l = []; for (const r of ['logi', 'tech']) for (let i = Crew.ppl(G, r).length; i < t[r]; i++) l.push(r); return l; },
  apply(m, G = Sim.G) {
    const v = this.st(G), R = this.rows(G), P = this.pick(G), to = this.open(G), n = R.reduce((s, x) => s + x.d, 0); for (const x of R) v[x.r][x.k] = x.c + x.d; v.q = m === 'f' ? v.q : 1; v.no = G.day + 10; let a = 0;
    if (m === 'm') for (const p of P) { if (!to.length) break; Crew.move(p, to.shift()); a++; } if (m === 'f') { Crew.fire(P, G); a = P.length; }
    Org.fix(G); Crew.fit(G, 99); Sim.assign(); this.load(G); return { n, a };
  },
  load(G = Sim.G) { const v = this.st(G); v.ld = []; for (let k = 0; k < Crew.S(G); k++) { const b = this.base(G, 'op', k), c = v.op[k] || 0; v.ld[k] = b && c ? Sim.clamp(1 - this.who(G, 'op', k).length / (b + Crew.posts(G, 1).filter(x => x.sh === k && x.r === 'op' && !x.lv && x.sc !== 'weld').reduce((s, x) => s + x.c, 0)), 0, .25) : 0; } },
  /* 減了以後，每天會比現在少幾成 */
  drop(G = Sim.G) { const C = Sim.caps(1), w = EQ.weld.st, o = Math.min(...C.filter((_, i) => i !== w)) / Math.max(1, C[w]); let a = 0, b = 0; for (const x of this.rows(G)) if (x.r === 'op') { const h = x.b - x.c; a += Math.min(o, h * x.e / x.b); b += Math.min(o, (h - x.d) * x.e / x.b); } return a ? Math.max(0, 1 - b / a) : 0; },
  /* 每天早上記一次效率 */
  day(G = Sim.G) { if (!Crew.on(G)) return; const v = this.st(G); for (let k = 0; k < Crew.S(G); k++) { const h = v.h[k] = v.h[k] || []; h.push(['op', 'qa'].map(r => +this.eff(G, r, k).toFixed(3))); if (h.length > this.N) h.shift(); } v.h.length = Crew.S(G); this.load(G); },
  /* 減太多：最近 5 天的效率撐不住現在的人數 */
  check(G = Sim.G) {
    if (!Crew.on(G) || !G.vv) return null; const v = G.vv; if (v.no > G.day) return null; let w = null; for (let k = 0; k < Crew.S(G); k++) { if (!(v.op[k] || v.qa[k])) continue; const g = ['op', 'qa'].map(r => { const b = this.base(G, r, k), c = Math.min(b, v[r][k] || 0), e = this.avg(G, r, k, 5), n = this.need(b, e, r); return { r, b, h: b - c, e, n, s: Math.max(0, n - (b - c)) }; }), s = g[0].s + g[1].s, l = Math.max(...g.map(x => x.b ? 1 - Math.min(1, x.h * x.e / x.b) / Math.min(1, Math.max(.01, x.e)) : 0)); if (s > 0 && l > .03 && (!w || s > w.s)) w = { k, g, s, l, e: g[0].e }; }
    if (!w) return null; const L = this.who(G, 'op', w.k), f = L.reduce((s, p) => s + p.fa, 0) / Math.max(1, L.length), m = L.reduce((s, p) => s + p.mo, 0) / Math.max(1, L.length), nw = L.filter(p => p.days < 20).length, sk = L.reduce((s, p) => s + p.sk, 0) / Math.max(1, L.length); w.why = [f > 15 ? '疲勞升高' : '', m < 60 ? '士氣偏低' : '', nw ? nw + ' 個新人還不熟' : '', sk < 1 ? '熟練度不夠' : ''].filter(Boolean).slice(0, 2).join('、') || '換班後這一班的人不一樣'; return w;
  },
  back(G = Sim.G) { const w = this.check(G); if (!w) return 0; for (const x of w.g) G.vv[x.r][w.k] = Math.max(0, x.b - x.n); G.vv.no = G.day + 5; Crew.fit(G); Sim.assign(); this.load(G); return w.s; },
  cost: (G = Sim.G) => Math.round(G.staff.filter(p => p.role === 'op' || p.role === 'qa').length * 1500 / 1000) * 1000,
  train(G = Sim.G) { const c = this.cost(G); G.cash -= c; G.m.evt += c; for (const p of G.staff) if (p.role === 'op' || p.role === 'qa') p.sk = Math.min(1.35, p.sk + .03); const v = this.st(G); v.tr = G.day; v.no = Math.max(v.no || 0, G.day + 10); if (G.set.b2 < 25) G.set.b2 += 10; return c; },
  n: (G = Sim.G) => G.vv ? G.vv.op.concat(G.vv.qa).reduce((s, x) => s + (x || 0), 0) : 0
};
const VaveU = (() => {
  let U, step = 0, md = 'q'; const g = () => Sim.G, pc = x => Math.round(x * 100) + '%', wan = x => U.wan(x) + '元', nm = k => Crew.nm(k) || '日班';
  const op = (k, b, s, off = 0) => `<button class="op ${md === k && !off ? 'on' : ''}" style="text-align:left;margin-top:7px" ${off ? 'disabled' : `data-a="vvm:${k}"`}><b>${b}</b><small>${s}</small></button>`, row = (a, b, c = '') => `<div class="r"><span>${a}</span><b class="${c}">${b}</b></div>`;
  function warn(w) {
    const t = w.g[0].h + w.g[1].h, q = w.g[0].n + w.g[1].n, e0 = Vave.avg(g(), 'op', w.k); return `<div class="gr c2 gw"><div class="p" style="overflow:auto"><h3>${nm(w.k)}減太多了</h3><small>最近 5 天的效率只有 ${pc(w.e)}，現在的 ${t} 人做不完。</small><div style="margin-top:6px">${row('最近 20 天的效率', pc(e0))}${row('最近 5 天的效率', pc(w.e), 'lo')}${row('成型加成品檢現在', t + ' 人')}${row('照效率需要', q + ' 人', 'lo')}${row('每天少做', '約 ' + pc(w.l), 'lo')}</div><small style="display:block;margin-top:6px">主要原因：${w.why}。</small></div><div class="p" style="overflow:auto"><h3>你可以這樣做</h3><button class="op" style="text-align:left;margin-top:7px" data-a="vvb"><b>補回 ${w.s} 人</b><small>主管會先從人多的班調，沒有多的人才招募。</small></button><button class="op" style="text-align:left;margin-top:7px" data-a="vvt"><b>先提高效率</b><small>安排訓練${g().set.b2 < 25 ? '，下午多休息 10 分鐘' : ''}。花 ${wan(Vave.cost())}，過兩週再看。</small></button><button class="op" style="text-align:left;margin-top:7px" data-a="vvn"><b>先不處理</b><small>產量會少，10 天後還沒改善會再提醒。</small></button></div></div>`;
  }
  function pick(R, n) {
    const G = g(), P = Vave.pick(), to = Vave.open(), h = G.hist.slice(-3), q = h.length ? h.reduce((s, m) => s + (m.quit || 0), 0) / h.length : 0, d = Vave.drop(), sv = wan(Math.round(n * Vave.wage())); return `<div class="gr c2 gw"><div class="p" style="overflow:auto"><h3>減下來的 ${n} 人怎麼安排</h3>${op('q', '離職不補', `有人離職就不再請。不用花錢，士氣不受影響。${q >= .3 ? `照最近的離職速度，大約 ${Math.max(1, Math.ceil(n / q))} 個月減完。` : '最近很少人離職，會減得比較慢。'}`)}${op('m', '轉去缺人的課', to.length ? `倉儲和維修現在缺 ${to.length} 人，馬上轉過去${to.length < n ? '，其他的等離職不補' : ''}。要重新學，熟練度先少一到兩成。` : '現在沒有課缺人。', !to.length)}${op('f', '資遣', `馬上減完。要付約 ${wan(Vave.sev(P))}，其他人士氣會下降。`)}</div><div class="cl"><div class="p"><h3>減了以後會怎樣</h3>${row('每月薪資', '約省 ' + sv, 'ga')}${row('每天產量', d > .01 ? '最多少 ' + pc(d) : '不變')}${row('每個人的疲勞', '增加', 'am')}${row('有人請假時', '比較容易缺人', 'am')}</div><div style="display:flex;gap:8px"><button class="b2" style="flex:1" data-a="vvs:0">返回</button><button class="btn" style="flex:2" data-a="vvo">就這樣做</button></div></div></div>`;
  }
  function page() {
    const G = g(), w = Vave.check(); if (w) return warn(w); const R = Vave.rows(), n = R.reduce((s, x) => s + x.d, 0), c = Vave.n(); if (step && n) return pick(R, n); step = 0; const all = Object.values(Crew.tot()).reduce((a, b) => a + b, 0) + G.staff.filter(p => !Crew.R4.includes(p.role) || p.rk === 4).length, left = Math.max(0, G.day - Vave.st().tr), ok = left >= 20;
    return `<div class="gr gw" style="grid-template-columns:1.5fr 1fr"><div class="p" style="overflow:auto"><div class="r"><h3>每一班可以減幾個人</h3><button class="lk2" data-a="term:VAVE">什麼是 VAVE</button></div><table class="vt"><tr><th>職位</th><th>編制</th><th>效率</th><th>需要</th>${c ? '<th>已減</th>' : ''}<th>可減</th></tr>${R.map(x => `<tr><td>${nm(x.k)}${x.r === 'op' ? '成型' : '成品檢'}</td><td>${x.b}</td><td class="${x.e > 1 ? 'ga' : ''}">${pc(x.e)}</td><td>${x.n}</td>${c ? `<td>${x.c}</td>` : ''}<td class="${x.d ? 'ga' : 'mu'}">${x.d}</td></tr>`).join('')}</table><small style="display:block;margin-top:6px">需要的人數 = 編制 ÷ 效率，有小數就進位。效率是這一班最近 20 個工作天的平均，最多算到 125%。</small></div><div class="cl"><div class="p"><small>照編制</small><div class="num">${all + c} 人</div>${c ? `<small>已經減 ${c} 人，現在需要</small><div class="num">${all} 人</div>` : ''}${n ? `<small>${c ? '再減' : '做完 VAVE'}</small><div class="num ga">${all - n} 人</div><small>少 ${n} 人，每月約省 ${wan(Math.round(n * Vave.wage()))}薪資</small>` : `<small style="display:block;margin-top:4px">${R.some(x => x.e > 1.0) ? '現在沒有可以再減的人。' : '現在還不能減。平均效率要超過 100%，才有多的人力。'}</small>`}</div>${n ? '<button class="btn" data-a="vvs:1">選擇怎麼減</button>' : `<button class="b2" data-a="vvt" ${ok ? '' : 'disabled'}>${ok ? `安排訓練提高效率，${wan(Vave.cost())}` : `剛訓練過，${20 - left} 天後可以再辦`}</button>`}<div class="p"><small>幹部、片機、注塑、維修、倉儲、行政不減。員工做越久越熟，效率會慢慢提高。</small></div></div></div>`;
  }
  const after = m => { Sim.assign(); View.sync(); U.render(); U.save(); if (m) U.toast('good', m); };
  const ACT = { vvs: k => { step = +k; U.render(); }, vvm: k => { md = k; U.render(); }, vvo: () => { if (md === 'm' && !Vave.open().length) md = 'q'; const m = md, r = Vave.apply(m); step = 0; after(m === 'f' ? `資遣了 ${r.a} 人` : m === 'm' ? `轉調了 ${r.a} 人` : `之後有人離職就不補，一共減 ${r.n} 人`); }, vvb: () => { const n = Vave.back(); after(`編制加回 ${n} 人，主管會補齊`); }, vvt: () => { if (g().day - Vave.st().tr < 20) return U.toast('warn', '最近訓練過了，過一陣子再辦'); const c = Vave.train(); after(`訓練辦好了，花 ${wan(c)}`); }, vvn: () => { Vave.st().no = g().day + 10; after('先看著，10 天後沒改善會再提醒'); } };
  return { init: u => { U = u; }, page, ACT };
})();
if (typeof module !== 'undefined') Object.assign(globalThis, { Vave });
