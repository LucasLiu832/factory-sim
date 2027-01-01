'use strict';
/* 開工前招募：新工廠從 0 人開始，老闆自己錄取每一個職務的人，再挑幹部 */
const Pre = {
  r: 'op', n: 0, t: 1, c: 0,
  /* 三種人選：熟手比較貴也比較難找，新手便宜但要學 */
  T: [['新手', '要教一陣子', -.1, .94], ['一般', '做過類似的工作', 0, 1], ['熟手', '馬上上手，人數有限', .11, 1.12]],
  get G() { return Sim.G; },
  seats(c) {
    const G = this.G, t = Org.tree(c), cr = Crew.on(G) && Crew.R4.includes(WK[c.w].r[0]), P = Org.ppl(c).length, L = [], h = Org.head(c), g = t.g.length ? t.g : [{ v: 0, s: t.s }];
    if (cr ? Crew.posts(G).some(x => x.lv === 3 && x.u === c.id) : (Team.lv(c, 3) && (P >= 6 || c.w === 'tech' && P > 1 || c.w === 'in' && P > 1) || h && h.u === c.id)) L.push({ c, lv: 3, p: h, n: /課$/.test(c.n) ? c.n + '長' : c.n + '課長' });
    g.forEach((q, i) => { if (t.g.length && q.v !== 0 && !(cr && c.w === 'in' && !c.g) && Team.lv(c, 2)) L.push({ c, lv: 2, i, p: q.p, n: q.n || `第 ${i + 1} 組組長` }); q.s.forEach((s, j) => { if (cr && c.w === 'in' && !c.g) return; if (s.p || s.v || s.v === undefined && s.m.length > 7) { if (Team.lv(c, 1) && c.w !== 'hr' && c.w !== 'acc') L.push({ c, lv: 1, i, j, p: s.p, n: s.n || `第 ${j + 1} 班班長`, s: s.m.length }); } }); });
    return L;
  },
  all() { return Org.all().map(c => ({ c, l: this.seats(c) })).filter(x => x.l.length); },
  need() {
    const G = this.G, L = Wel.need().map(x => ({ ...x, have: Wel.staff(x.r).length })), cr = Crew.on(G), z = { s: 1, m: 3, l: 6, xl: 10 }[SITES[G.site].tier || G.site] || 1;
    /* 課長、組長不顧機台，要多算 */
    if (!cr) for (const x of L) if (x.r === 'op' || x.r === 'qa') { const U = Org.all().filter(c => Org.can(c, x.r)).length || 1, q = x.need / U; x.need += Math.max(Math.round(U * ((q >= 6 ? 1 : 0) + (q > 44 ? Math.round(q / 48) : 0))), Wel.staff(x.r).filter(p => p.rk > 1).length); }
    if (W.v > 1) { const i = L.findIndex(x => x.r === 'clean'), a = { r: 'adm', need: Math.round(1 + z * .7) + 1, why: '招募、薪資、帳務' }, b = { r: 'buy', need: Math.max(1, Math.round(z / 3)), why: '比價、下單、催貨' }; for (const x of [a, b]) x.have = Wel.staff(x.r).length; L.splice(i < 0 ? L.length : i, 0, a, b); }
    for (const x of L) x.miss = Math.max(0, x.need - x.have); return L;
  },
  /* 熟手最多只找得到編制的四分之一 */
  left(r) { const x = this.need().find(x => x.r === r), k = this.G.prs || {}; return Math.max(0, Math.max(1, Math.ceil((x ? x.need : 1) * .25)) - (k[r] || 0)); },
  make(r, t, n) {
    const G = this.G, T = this.T[t], a = []; if (t === 2) { n = Math.min(n, this.left(r)); G.prs = { ...G.prs, [r]: (G.prs && G.prs[r] || 0) + n }; }
    for (let i = 0; i < n && G.staff.length < Sim.staffCap(); i++) { const p = Sim.person(r, T[2]); p.w = Math.max(G.mw * W.ms, Math.round(p.w * T[3] / 500) * 500); G.staff.push(p); a.push(p); } this.seat(a); return a.length;
  },
  /* 平均排到每一班 */
  seat(a) { const G = this.G, S = G.set.shift; if (S > 1) for (const p of a) if (HR.FLOOR.includes(p.role)) { const n = Array(S).fill(0); for (const q of G.staff) if (q !== p && q.role === p.role) n[Math.min(q.sh || 0, S - 1)]++; p.sh = n.indexOf(Math.min(...n)); } Org.fix(G); if (Crew.on(G)) Crew.fit(G); Team.sync(G); Sim.assign(); },
  /* 剩下的幹部交給廠長挑 */
  auto() { const G = this.G, cr = Crew.on(G), a = G.staff.filter(p => p.rk).length; let n = 0; if (cr) { Crew.fit(G, 999); Team.sync(G); n = G.staff.filter(p => p.rk).length - a; } for (let k = 0; k < 400; k++) { const s = this.all().filter(x => !cr || !Crew.R4.includes(WK[x.c.w].r[0])).flatMap(x => x.l).find(s => !s.p); if (!s) break; const p = Rev.fill(Org.ppl(s.c).filter(p => !p.rk), s.lv); if (!p) break; n++; } return n; },
  /* 開工時：堆高機證照、急救人員 */
  ready() { const G = this.G; G.crw = 1; delete G.prs; const L = G.staff.filter(p => p.role === 'logi'), S = G.set.shift, f = G.objs.filter(o => o.t === 'fork').length + 1; if (!L.some(p => p.fk)) for (let k = 0; k < S; k++) L.filter(p => (p.sh || 0) === k && p.rk < 2).slice(0, f).forEach(p => { p.fk = 1; }); let a = Math.max(1, Math.floor(G.staff.length * W.ms / 50)) - G.staff.filter(p => p.aid).length; for (const p of G.staff) if (a > 0 && p.rk && !p.aid) { p.aid = 1; a--; } for (const p of G.staff) if (a > 0 && !p.aid) { p.aid = 1; a--; } }
};
const PreU = (() => {
  let U; const g = () => Sim.G, esc = v => U.esc(v), nf = v => U.nf(v), CT = [['pre', '招募'], ['ld', '幹部'], ['org', '樹狀圖'], ['st', '名單']];
  const tabs = (s, r = '') => { const v = Pre.all().reduce((a, x) => a + x.l.filter(s => !s.p).length, 0), n = Pre.need().reduce((a, x) => a + x.miss, 0); return `<div class="hdr"><div class="hh"><button class="bk" data-a="prback" aria-label="回到佈局">‹</button><h1>開工前招募</h1></div><div class="hq"><div class="tbs">${CT.map(([k, t]) => `<button data-a="sub:crew:${k}" class="${s === k ? 'on' : ''}">${t}${k === 'pre' && n || k === 'ld' && v && g().staff.length ? '<u></u>' : ''}</button>`).join('')}</div>${r}<button class="bt" data-a="propen">開工</button></div></div>`; };
  const fx = h => `<div class="fx bx">${h}</div>`;
  const lim = x => { const t = Pre.t, room = Math.max(0, Sim.staffCap() - g().staff.length), m = t === 2 ? Pre.left(x.r) : room; return Math.min(room, m); };
  function hire() {
    const G = g(), N = Pre.need(), x = N.find(x => x.r === Pre.r) || N[0]; Pre.r = x.r; const mx = lim(x), n = Math.max(mx ? 1 : 0, Math.min(mx, Pre.n || x.miss || 1)), l = G.cands.filter(c => c.role === x.r), b = HR.base ? HR.base(x.r) : ROLES[x.r].w, tot = N.reduce((a, x) => a + x.need, 0), miss = N.reduce((a, x) => a + x.miss, 0), big = innerHeight > 620;
    return tabs('pre') + `<div class="r nb"><small>現在 <b class="am">${G.staff.length}</b> 人，建議 ${tot} 人${miss ? `，還缺 <b class="lo">${miss}</b> 人` : '，<span class="ga">都到齊了</span>'}。開工前錄取不收招募費。</small><span class="bts" style="align-items:center"><small>開幾班</small><span class="tbs">${[1, 2, 3].map(k => `<button data-a="prsh:${k}" class="${G.set.shift === k ? 'on' : ''}">${'一兩三'[k - 1]}班</button>`).join('')}</span></span></div>
    <div class="gr prg"><div class="prl">${N.map(y => `<button class="p ${y === x ? 'o' : ''}" data-a="prr:${y.r}"><span><strong>${ROLES[y.r].n}</strong></span><b class="${y.miss ? 'lo' : 'ga'}">${y.have}<small>／${y.need}</small></b></button>`).join('')}</div>
    <div class="p gw2"><div class="r"><span><strong style="font-size:16px">${ROLES[x.r].n}</strong>　<small>${ROLES[x.r].d}</small></span><b class="${x.miss ? 'lo' : 'ga'}">${x.miss ? '還缺 ' + x.miss + ' 人' : '到齊了'}</b></div>${x.why ? `<small class="prw">${x.why}</small>` : ''}
    <div class="prt">${Pre.T.map((t, i) => `<button class="${i === Pre.t ? 'on' : ''}" data-a="prt:${i}"><strong>${t[0]}</strong><small>熟練約 ${Math.round((.93 + t[2] + TW.pool(G.county)) * 100)}，月薪約 ${nf(Math.round(Math.max(G.mw * W.ms, ROLES[x.r].w * TW.wf(G.county) * t[3]) / 500) * 500)}</small><small>${i === 2 ? `只找得到 ${Pre.left(x.r)} 位` : t[1]}</small></button>`).join('')}</div>
    <div class="r nb prn"><span class="bts"><button class="b3" data-a="prn:-10">−10</button><button class="b3" data-a="prn:-1" aria-label="少一位">−</button><b class="num">${n}</b><button class="b3" data-a="prn:1" aria-label="多一位">＋</button><button class="b3" data-a="prn:10">＋10</button></span><button class="bt" style="flex:1" data-a="prgo:${n}" ${n ? '' : 'disabled'}>${mx ? `錄取 ${n} 位${ROLES[x.r].n}（${Pre.T[Pre.t][0]}）` : Pre.t === 2 ? '熟手都找完了' : '人數到上限了'}</button></div>
    <div class="r" style="margin-top:9px;border-top:1px solid var(--ln);padding-top:7px"><span><strong>一位一位面試</strong>　<small>想挑人就用這個</small></span><button class="b3 sm3" data-a="refc">換一批</button></div><div class="prc">${l.map(c => `<button data-a="iv:${c.id}">${Face.img(c, 'av', 38)}<span><strong>${esc(c.n)}</strong><small>${c.exp ? c.exp + ' 年經驗' : '沒有經驗'}，${nf(c.w)}</small></span></button>`).join('') || '<small>這批都談過了，可以換一批。</small>'}</div></div></div>`;
  }
  function lead() {
    const A = Pre.all(), v = A.reduce((a, x) => a + x.l.filter(s => !s.p).length, 0), x = A.find(x => x.c.id === Pre.c) || A.find(x => x.l.some(s => !s.p)) || A[0], m = g().staff.some(p => p.role === 'mgr'); if (!x) return tabs('ld') + '<div class="p">還沒有人可以當幹部。先到「招募」錄取員工，再回來選班長、組長和課長。</div>'; Pre.c = x.c.id;
    return tabs('ld') + `<div class="r nb"><small>${v ? `還有 <b class="lo">${v}</b> 個幹部位置空著。點空位，從底下的人挑一位。` : '<span class="ga">幹部都選好了。</span>'}</small>${v ? `<button class="b3 sm3" data-a="prauto" ${m ? '' : 'disabled'}>${m ? '剩下的交給廠長挑' : '要先有廠長，才能交給他挑'}</button>` : ''}</div><div class="gr prg"><div class="prl">${A.map(y => { const k = y.l.filter(s => s.p).length; return `<button class="p ${y === x ? 'o' : ''}" data-a="prc:${y.c.id}"><span><strong>${esc(y.c.n)}</strong></span><b class="${k < y.l.length ? 'lo' : 'ga'}">${k}<small>／${y.l.length}</small></b></button>`; }).join('')}</div><div class="p gw2"><div class="r"><h3>${esc(x.c.n)}的幹部</h3><button class="b3 sm3" data-a="crew:edit">改組和班</button></div><div class="prs">${x.l.map(s => `<button class="${s.p ? '' : 'v'}" data-a="bfill:c:${s.c.id}:${s.lv}${s.i === undefined ? '' : ':' + s.i}${s.j === undefined ? '' : ':' + s.j}">${Boss.av(s.p, 36)}<span><strong>${s.p ? esc(s.p.n) : '空缺，點這裡選人'}</strong><small>${Boss.hat(s.lv)} ${esc(s.n)}</small></span></button>`).join('')}</div></div></div>`;
  }
  const page = s => s === 'pre' ? fx(hire()) : s === 'ld' ? fx(lead()) : null;
  function go() { const G = g(); G.crw = 1; View.edit = null; if (!G.cands.length) Sim.genCands(); U.set('crew', 'pre'); U.setTab('crew'); U.render(); U.save(); }
  function open() {
    const G = g(), L = Pre.need(), miss = L.filter(x => x.miss), v = Pre.all().reduce((a, x) => a + x.l.filter(s => !s.p).length, 0); if (!Wel.staff('op').length) return U.toast('bad', '還沒有作業員，機台沒有人開');
    if (!miss.length && !v) return U.act('openok'); U.show(`${U.head('還沒有到齊，要先開工嗎？')}<div class="st" style="margin-top:4px">${miss.length ? `<div class="pn"><div class="li">${miss.map(x => `<div class="row"><span>${ROLES[x.r].n}</span><b class="lo">缺 ${x.miss} 人</b></div>`).join('')}</div></div>` : ''}${v ? `<div class="pn">還有 ${v} 個幹部位置空著。沒有人帶，比較容易摸魚。</div>` : ''}<small>先開工也可以，之後到「組織 > 招募」再補。開工後每錄取一位，要付招募費 ${U.wan(12000 * (W.ms || 1))}元。</small><div class="g2"><button class="b2" data-a="close;openok">先開工</button><button class="btn" data-a="close">回去補人</button></div></div>`);
  }
  const ACT = {
    prback: () => U.act('edit'), propen: open, prr: r => { Pre.r = r; Pre.n = 0; U.render(); }, prt: t => { Pre.t = +t; Pre.n = 0; U.render(); }, prc: i => { Pre.c = +i; U.render(); },
    prn: d => { const x = Pre.need().find(x => x.r === Pre.r), m = lim(x), c = Math.min(m, Pre.n || x.miss || 1); Pre.n = Math.max(1, Math.min(m, c + +d)); U.render(); },
    prgo: n => { const k = Pre.make(Pre.r, Pre.t, +n), N = Pre.need(), x = N.find(x => x.r === Pre.r); Pre.n = 0; U.toast('good', `錄取了 ${k} 位${ROLES[Pre.r].n}`); if (!x.miss) { const y = N.find(y => y.miss); if (y) Pre.r = y.r; } View.sync(); U.render(); U.save(); },
    prsh: k => { const G = g(); G.set.shift = +k; for (const p of G.staff) { p.sh = 0; } const L = G.staff.slice(); G.staff = []; for (const p of L) { G.staff.push(p); } const S = +k, n = {}; for (const p of L) if (HR.FLOOR.includes(p.role)) { const q = p.role + (p.rk || 0); p.sh = (n[q] = (n[q] || 0) + 1) % S; } Pre.n = 0; Pre.seat([]); U.render(); U.save(); },
    prauto: () => { const n = Pre.auto(); Sim.assign(); U.toast(n ? 'good' : 'warn', n ? `廠長挑了 ${n} 位幹部` : '人還不夠，先去招募'); U.render(); U.save(); },
    /* 第一天還沒開始生產：把系統配的人清掉，自己重新招募 */
    prre: ok => { const G = g(); if (G.day || G.hour) return; if (!ok) return U.show(`${U.head('要自己重新招募嗎？')}<div class="st" style="margin-top:4px"><p>現在這 ${G.staff.length} 位是系統配的。按下去會全部清掉，回到開工前，從 0 人開始由你招募。佈局、設備和錢都不變。</p><div class="g2"><button class="b2" data-a="close">先不要</button><button class="btn" data-a="prre:1">自己招募</button></div></div>`); G.staff = []; G.open = false; G.ev = []; U.unres(); U.close(); for (const o of G.objs) o.ops = []; View.sync(); go(); }
  };
  return { init(u) { U = u; }, page, go, tabs, ACT };
})();
if (typeof module !== 'undefined') Object.assign(globalThis, { Pre });
