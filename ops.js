'use strict';
/* 清潔工、巡視看到的事、開會檢討。G.cl 是地面乾淨，G.iss 是記下來要開會談的事，G.mtg 是開過的會，G.pol 是定下來的規矩 */
Object.assign(ROLES, { clean: { n: '清潔工', w: 32000, d: '掃地、倒垃圾、擦掉地上的水和油' } });
HR.DEPT.find(d => d[0] === 'ad')[2].push('clean');
HR.LAD.clean = [['清潔領班', '自己也打掃，同時分配每一區誰負責']];
IVR.clean = [['地上有一灘油，你怎麼處理', '「先放警示牌，用吸油棉吸乾，再用清潔劑拖，最後告訴維修可能漏油。」', '「先用抹布擦掉，再拖一次。」', '「撒一點水沖掉就好。」'], ['整個廠房你會怎麼排打掃順序', '「先掃走道和出入口，再掃機台旁邊，休息時間掃食堂和廁所。」', '「從頭掃到尾，一區一區來。」', '「看到髒的再掃。」']];
IVOT.clean = ['能不能配合夜班打掃', '「可以，晚上人少，反而好掃。」', '「晚上我要顧家裡，只能做白天。」'];
const Ops = {
  get G() { return Sim.G; }, NEED: { s: 1, m: 2, l: 3 },
  init(g) { g.cl = { v: 82, sp: [], h: [], dh: 0, sl: 0, sn: 0, lk: 0, ...g.cl }; g.iss = g.iss || []; g.mtg = g.mtg || []; g.pol = g.pol || {}; const a = (g.dept || []).find(d => d.id === 'ad'); if (a && !a.r.includes('clean')) a.r.push('clean'); if (Sim.G && !g.cands.some(c => c.role === 'clean')) Sim.reCand('clean'); },
  need() { return this.NEED[this.G.site] || 1; }, crew: f => Sim.G.staff.filter(p => p.role === 'clean' && (!f || f(p))),
  target() { const G = this.G, k = this.crew(Sim.here).reduce((s, p) => s + Sim.eff(p) * (p.rk ? 1.2 : 1), 0) / this.need(); return Math.min(98, 32 + 58 * Math.min(1.1, k) + (G.pol.s5 ? 13 : 0) + (G.pol.bin ? 6 : 0)); },
  /* 地面髒的影響：滑倒受傷、心情 */
  injK() { return Sim.clamp(1 + (72 - this.G.cl.v) / 110, .85, 1.45); }, mood() { return (this.G.cl.v - 65) * .09; },
  word(v = this.G.cl.v) { return v > 84 ? '很乾淨' : v > 66 ? '還可以' : v > 48 ? '有點髒' : '很髒'; },
  slackK() { return this.G.pol.phone ? .55 : 1; }, repK() { return this.G.pol.rep ? 1.2 : 1; }, effK() { return this.G.pol.s5 ? .985 : 1; },
  techs: () => Sim.G.staff.filter(p => p.role === 'tech' && Sim.on(p)), broken: () => Sim.G.objs.filter(o => o.down > 0 && o.why === '故障' && !o.f),
  /* 有沒有人在修：維修照停最久的先修，一個人顧一台 */
  fixing(o) { if (o.vend) return true; const l = this.broken().filter(q => !q.vend).sort((a, b) => (b.pri || 0) - (a.pri || 0) || (b.dh || 0) - (a.dh || 0)); return l.indexOf(o) < this.techs().length; },
  empty: () => Sim.G.objs.filter(o => !o.f && EQ[o.t].st !== undefined && EQ[o.t].ops.length && !(o.ops || []).length && !(o.down > 0) && !o._nl),
  hour() {
    const G = this.G, c = G.cl, br = this.broken(); for (const o of G.objs) if (o.down > 0 && o.why === '故障') o.dh = (o.dh || 0) + 1; else if (o.dh) { o.dh = 0; o.pri = 0; }
    c.dh += br.length; const on = G.staff.filter(p => Sim.on(p) && !HR.desk(p.role)); c.sn += on.length; c.sl += on.filter(p => p.slack).length; c.lk += this.empty().length; c.v += (this.target() - c.v) * .014; this.spots();
  },
  spots() {
    const c = this.G.cl, D = SITES[this.G.site], n = c.v >= 88 ? 0 : Math.min({ s: 7, m: 11, l: 16 }[this.G.site] || 8, Math.round((90 - c.v) / 4.5)); while (c.sp.length > n) c.sp.shift(); let t = 0;
    while (c.sp.length < n && t++ < 60) { const x = Math.floor(Math.random() * D.w), y = Math.floor(Math.random() * D.h), q = { x: x * 2 + .7 + Math.random() * .6, y: y * 2 + .7 + Math.random() * .6 }; if (this.G.objs.some(o => { if (o.f || FLR(o.t)) return false; const [w, h] = Layout.size(o); return x >= o.x && x < o.x + w && y >= o.y && y < o.y + h; }) || c.sp.some(s => Math.hypot(s.x - q.x, s.y - q.y) < 3)) continue; c.sp.push({ ...q, a: Math.random() * 6.3, k: Math.random() < .6 ? 1 : 2, id: this.G.nid++ }); }
  },
  sweep(id, v = 0) { const c = this.G.cl; c.sp = c.sp.filter(s => s.id !== id); c.v = Math.min(98, c.v + v); },
  day() {
    const G = this.G, c = G.cl; c.h.push({ d: G.day, dh: c.dh, sl: c.sn ? c.sl / c.sn : 0, v: c.v, lk: c.lk / Math.max(1, Sim.dayH()) }); if (c.h.length > 14) c.h.shift(); c.dh = c.sl = c.sn = c.lk = 0;
    G.iss = G.iss.filter(i => G.day - i.d < 15); for (const m of G.mtg) if (!m.res && G.day - m.d >= 7) { m.res = this.judge(m); G.mtR = (G.mtR || []).concat(m.id); }
    if (G.day > 12 && Sim.rnd() < .017 && G.day > (G.tour || 0) + 25) { G.tour = G.day; const l = CLIENTS.map((_, i) => i).filter(i => G.trust[i] > 30); if (l.length) Sim.fireEv('tour', { c: Sim.pick(l) }, 2); }
  },
  /* ---------- 檢討：四種問題，各有各的指標、原因和對策 ---------- */
  avg(k, n = 5) { const l = this.G.cl.h.slice(-n); return l.length ? l.reduce((s, x) => s + x[k], 0) / l.length : null; },
  M: {
    down: { n: '機台停機', dep: 'mt', k: 'dh', u: v => v.toFixed(1) + ' 小時', t: '每天停機', goal: b => Math.max(.5, b * .5), low: 1 }, slack: { n: '上班摸魚', dep: 'mfg', k: 'sl', u: v => (v * 100).toFixed(0) + '%', t: '摸魚的人', goal: b => Math.max(.02, b * .6), low: 1 },
    trash: { n: '地上有垃圾', dep: 'ad', k: 'v', u: v => Math.round(v) + ' 分', t: '地面乾淨', goal: b => Math.min(85, Math.max(75, b + 12)), low: 0 }, lack: { n: '機台沒人操作', dep: 'mfg', k: 'lk', u: v => v.toFixed(1) + ' 台', t: '平均空著', goal: b => Math.max(0, b * .3), low: 1 }
  },
  base(k) { const m = this.M[k], a = this.avg(m.k), c = this.G.cl, now = { dh: Math.max(1, this.broken().reduce((s, o) => s + Math.max(1, o.dh || 0), 0)), sl: .15, v: c.v, lk: Math.max(1, this.empty().length) }[m.k]; return a === null || m.low && a < now * .25 ? now : a; },
  dn(r) { const d = this.G.dept.find(d => d.r.includes(r)); return d ? d.n : ROLES[r].n; },
  /* 各部門怎麼說：都從現在的工廠算出來 */
  why(k) {
    const G = this.G, t = Sim.G.staff.filter(p => p.role === 'tech').length, br = this.broken().length, on = G.staff.filter(p => !HR.desk(p.role)), av = f => on.reduce((s, p) => s + f(p), 0) / Math.max(1, on.length), c = this.crew().length, q = [];
    if (k === 'down') { q.push([this.dn('tech'), !t ? '廠裡沒有維修，每次都要等外面的人來。' : br > t ? `${br} 台同時壞，我們只有 ${t} 個人，先修了另一台。` : !G.set.pm ? '平常沒有排保養，都是壞了才修，一修就要很久。' : G.objs.some(o => EQ[o.t].st !== undefined && o.cond < 55) ? '有幾台機況已經很差，修好也撐不久。' : '零件要等，修一次大約要 6 到 15 小時。']); q.push([this.dn('op'), G.pol.rep ? '一壞就通報班長了，後來一直在等零件。' : '沒有人通知，作業員不知道要找誰。']); }
    if (k === 'slack') { const mg = G.staff.some(p => p.role === 'mgr'); q.push([this.dn('op'), av(p => p.fa) > 38 ? '最近大家很累，撐不住就偷偷休息一下。' : av(p => p.mo) < 55 ? '大家覺得做多做少都一樣，提不起勁。' : !mg ? '現場沒有主管，沒有人安排下一步要做什麼。' : '等料的時候沒事做，就拿手機出來看。']); q.push([this.dn('mgr'), G.pol.phone ? '手機已經收起來了，剩下的要靠班長帶。' : '公司沒有講清楚上班能不能用手機。']); }
    if (k === 'trash') { q.push([this.dn('clean'), c ? c < this.need() ? `我們只有 ${c} 個人，這麼大的廠掃不完，建議 ${this.need()} 個。` : '掃完一個小時又髒了，要大家一起維持。' : '現在沒有清潔工，沒有人負責。']); q.push([this.dn('op'), G.pol.s5 ? '下班前都有整理，但白天來不及。' : '大家都以為有別人會掃。']); }
    if (k === 'lack') { const l = Sim.lack().reduce((s, x) => s + Math.max(0, x), 0); q.push([this.dn('op'), l ? `這幾班加起來還缺 ${l} 個操作員，只能先空著。` : '有人請假，調不出人來頂。']); q.push([this.dn('mgr'), G.cands.some(c => c.role === 'op') ? '有履歷在手上，等老闆決定要不要請。' : '最近比較難找人。']); } return q;
  },
  best(r) { return this.G.cands.filter(c => c.role === r).sort((a, b) => b.sk / b.w - a.sk / a.w)[0]; },
  hire(r) { if (!this.best(r)) Sim.reCand(r); const c = this.best(r); if (!c || this.G.staff.length >= Sim.staffCap()) return ''; c.nw = 1; c.days = 0; delete c.q; Sim.hire(c.id); if (!this.best(r)) Sim.reCand(r); return c.n; },
  /* 對策：[代號, 名稱, 花費說明, 做法]；做法回傳一句結果 */
  opts(k) {
    const G = this.G, P = G.pol, full = G.staff.length >= Sim.staffCap(), W_ = r => '每月約 ' + wan((this.best(r) || { w: HR.base(r) }).w * HR.bur), H = (r, n) => full ? null : ['h_' + r, `多請 1 位${n}`, W_(r), () => { const v = this.hire(r); return v ? v + '來上班了' : '找不到人'; }], R = (id, n, e, f) => P[id] ? null : [id, n, e, () => { P[id] = 1; f && f(); return ''; }]; let l = [];
    if (k === 'down') l = [H('tech', '維修'), R('rep', '壞了先通報班長', '不花錢，效果慢'), G.set.pm < 2 ? ['pm', '保養排密一點', '每次約 2,600 元，停 1.5 小時', () => { G.set.pm++; return ''; }] : null, ['ov', '最差的一台大修', '約 ' + wan(m$(9e4)) + '，停 8 小時', () => { const o = G.objs.filter(o => EQ[o.t].st !== undefined && !o.f).sort((a, b) => a.cond - b.cond)[0]; if (!o) return ''; const c = m$(9e4); G.cash -= c; G.m.maint += c; o.cond = 100; if (!(o.down > 0)) { o.down = 8; o.why = '大修'; } return EQ[o.t].n + '開始大修'; }]];
    if (k === 'slack') l = [R('phone', '上班手機放置物櫃', '不花錢，大家會有點不高興', () => { for (const p of G.staff) p.mo = Math.max(0, p.mo - 3); }), G.set.b2 < 25 ? ['br', '下午多休息 10 分鐘', '產量少約 2%，比較不會累', () => { G.set.b2 += 10; return ''; }] : null, (() => { const p = G.staff.filter(p => p.role === 'op' && !p.rk).sort((a, b) => b.sk * b.mo - a.sk * a.mo)[0]; return p && !G.pol.lead ? ['lead', `升${p.n}當班長`, '每月多約 ' + nf(Math.max(0, Math.round(HR.base('op') * 1.2 * (.86 + p.sk * .15) / 500) * 500 - p.w)) + ' 元', () => { Sim.promote(p); return p.n + '開始帶班'; }] : null; })(), G.staff.some(p => p.role === 'mgr') ? null : H('mgr', '廠長')];
    if (k === 'trash') l = [H('clean', '清潔工'), R('s5', '下班前 10 分鐘一起整理', '不花錢，產量少約 1.5%'), P.bin ? null : ['bin', '每一站放分類垃圾桶', '約 ' + wan(m$(12000)), () => { P.bin = 1; const c = m$(12000); G.cash -= c; G.m.evt += c; return ''; }]];
    if (k === 'lack') l = [H('op', '作業員'), ['cross', '教品管和物流也會操作', '每月約 ' + wan(m$(8000)) + '，效果慢', () => { P.cross = 1; for (const p of G.staff) if (p.role === 'op') p.sk = Math.min(1.35, p.sk + .02); const c = m$(8000); G.cash -= c; G.m.evt += c; return '先從最空的一站開始教'; }], G.set.shift > 1 ? ['shift', '先減一班', '不缺人了，但產量變少', () => { G.set.shift--; return '改成 ' + G.set.shift + ' 班'; }] : null];
    l = l.filter(Boolean); if (l.length < 2) l.push(['talk', '先公布數字，每天晨會講', '不花錢，看大家自己改善', () => '']); return l;
  },
  decide(i, id) { const G = this.G, o = this.opts(i.k).find(o => o[0] === id); if (!o) return null; const b = this.base(i.k), m = this.M[i.k], r = o[3](), e = { id: G.nid++, k: i.k, t: i.t, o: o[1], d: G.day, b, g: m.goal(b), dep: this.dn({ mt: 'tech', mfg: 'op', ad: 'clean' }[m.dep]) }; G.mtg.unshift(e); if (G.mtg.length > 20) G.mtg.pop(); G.iss = G.iss.filter(q => q.k !== i.k); return [e, r]; },
  judge(m) { const M = this.M[m.k], v = this.avg(M.k) ?? m.b, ok = M.low ? v <= m.g * 1.05 : v >= m.g - 1, up = M.low ? v < m.b * .92 : v > m.b + 2; return { v, r: ok ? 2 : up ? 1 : 0 }; },
  note(i) { const G = this.G; if (G.iss.some(q => q.k === i.k && q.ref === i.ref)) return 0; G.iss.push({ k: i.k, t: i.t, ref: i.ref, d: G.day }); return 1; },
  /* 巡視時看得到的事 */
  scan() {
    const G = this.G, l = []; for (const o of this.broken()) { if (this.fixing(o)) continue; const c = Layout.center(o); l.push({ k: 'down', ref: o.id, x: c[0], y: c[1], h: 2.4, n: `${EQ[o.t].n}停了 ${Math.max(1, o.dh || 0)} 小時`, s: '沒有人來修', t: `${EQ[o.t].n}停 ${Math.max(1, o.dh || 0)} 小時沒人修`, o }); }
    for (const a of View.people()) if (a.p.slack && !a.mv) l.push({ k: 'slack', ref: a.p.id, a, x: a.x, y: a.y, h: 2.05, n: a.p.n, s: '在滑手機', t: a.p.n + '上班滑手機', p: a.p }); for (const s of G.cl.sp) l.push({ k: 'trash', ref: s.id, x: s.x, y: s.y, h: .5, n: '地上有垃圾', s: '', t: '地上有垃圾沒人清', q: s });
    if (Sim.on && G.open) for (const o of this.empty()) { const c = Layout.center(o); l.push({ k: 'lack', ref: o.id, x: c[0], y: c[1], h: 2.2, n: EQ[o.t].n, s: '沒有人操作', t: EQ[o.t].n + '沒有人操作', o }); } return l;
  }
};
{ /* 客戶來看廠：看到的就是現在的樣子 */
  const C = i => CLIENTS[i].n, tr = (c, v) => { Sim.G.trust[c] = Sim.clamp(Sim.G.trust[c] + v, 0, 100); };
  Events.tour = { ic: 'cust', les: 'quality', title: d => C(d.c) + '明天要來看廠', text: (d, G) => `客戶會走一圈現場。地面現在 ${Math.round(G.cl.v)} 分，${Ops.word()}。`, math: (d, G) => `客戶下單前會看現場乾不乾淨、機台有沒有停著。信任每多 10 分，議價成功率約多 2.5%。`,
    opts: (d, G) => [{ n: '照平常的樣子給他看', e: G.cl.v > 75 ? '地面乾淨，印象會不錯' : G.cl.v > 55 ? '印象普通' : '地上很髒，會扣分', f: () => { const v = G.cl.v > 75 ? 6 : G.cl.v > 55 ? 0 : -6, b = Ops.broken().length ? -2 : 0; tr(d.c, v + b); return v + b > 0 ? C(d.c) + '說現場管得很好' : v + b < -2 ? C(d.c) + '擔心品質，回去要再考慮' : C(d.c) + '沒有多說什麼'; } }, { n: '全廠停 2 小時大掃除', e: '今天少做一點，地面加 20 分', f: () => { G.cl.v = Math.min(95, G.cl.v + 20); Ops.spots(); const c = Sim.rate() / 8 * 2 * Math.max(0, Sim.avgPrice() - Sim.unitVar()); G.cash -= Math.round(c); G.m.evt += Math.round(c); tr(d.c, G.cl.v > 75 ? 5 : 1); return '打掃完客戶才進來，不過平常就要維持'; } }, { n: '改約下個月', e: '信任小降', f: () => { tr(d.c, -2); return '客戶同意改期'; } }] };
}
/* ---------- 畫面 ---------- */
const OpsUI = U => {
  const { ic, nf, wan, esc, toast, show, head } = U, $ = i => document.getElementById(i), g = () => Sim.G; let seen = [], skip = new Set(), mt = 0, pickd = {}, on = false, lt = 0;
  /* 巡視時的標籤和「你看到幾件事」 */
  function tick(n) {
    const box = $('walk').querySelector('.wm'); if (!box) return; if (Walk.fl) { box.innerHTML = ''; return; } if (n - lt > 500) { lt = n; const c = Walk.cam, l = Ops.scan().filter(i => !skip.has(i.k + i.ref)); for (const i of l) { const dx = i.x - c.x, dy = i.y - c.y, d = Math.hypot(dx, dy); i.d = d; i.v = d < 13 && (dx * Math.cos(c.a) + dy * Math.sin(c.a)) / (d + .01) > .75; if (i.v && d < 10.5 && !seen.some(s => s.k === i.k && s.ref === i.ref) && (i.k !== 'trash' || seen.filter(s => s.k === 'trash').length < 1)) seen.push(i); } seen = seen.filter(s => l.some(i => i.k === s.k && i.ref === s.ref)); let tr = 0; tick.l = l.filter(i => i.v).sort((a, b) => a.d - b.d).filter(i => i.k !== 'trash' || tr++ < 1).slice(0, 3); box.innerHTML = tick.l.map(i => `<span class="${i.k === 'slack' ? 'am' : i.k === 'trash' ? '' : 'lo'}">${i.n}${i.s ? `<br><small>${i.s}</small>` : ''}</span>`).join('') + (seen.length ? `<button data-a="seen">${ic('warn', 20)}你看到 ${seen.length} 件事</button>` : g().iss.length ? `<button data-a="meet">${ic('ppl', 20)}開會檢討，${g().iss.length} 件</button>` : ''); }
    const s = box.querySelectorAll('span'), used = []; (tick.l || []).forEach((i, k) => { const e = s[k]; if (!e) return; const p = Walk.proj(i.a ? i.a.x : i.x, i.a ? i.a.y : i.y, i.h); if (!p || p[1] < 60) { e.style.opacity = 0; return; } const w = e.offsetWidth / 2, x = Math.max(w + 8, Math.min(innerWidth - w - 8, p[0])); let y = Math.max(178, Math.min(innerHeight - 330, p[1])); for (const u of used) if (Math.abs(u[0] - x) < u[2] + w && Math.abs(u[1] - y) < 52) y = u[1] + 54; used.push([x, y, w]); e.style.opacity = 1; e.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`; });
  }
  const enter = () => { seen = []; skip = new Set(); lt = 0; if (tick.l) tick.l = []; };
  const TX = { slack: i => ['問他怎麼了', p => p.fa > 45 ? '他看起來很累' : p.mo < 50 ? '他心情不太好' : '他可能在等料'], down: () => { const t = Ops.techs().length; return ['叫維修馬上來', t ? `維修有 ${t} 人，現在都在忙` : '現在沒有維修上班']; }, trash: () => ['請人先掃乾淨', Ops.crew(Sim.on).length ? '清潔工馬上過來' : '旁邊的作業員停 10 分鐘'], lack: () => ['找人來頂', '從別站調一個人過來'] };
  function list(msg) {
    if (!seen.length) { if (msg) show(`${head('處理好了')}<div class="st" style="margin-top:6px"><p>${msg}</p><div class="g2"><button class="b2" data-a="close">繼續巡視</button><button class="btn" data-a="close;meet" ${g().iss.length ? '' : 'disabled'}>去開會</button></div></div>`); return; }
    show(`${head(`你看到 ${seen.length}\u00a0件事`, 'warn')}<div class="st" style="margin-top:4px">${msg ? `<p class="ga" style="font-weight:600">${msg}</p>` : ''}${seen.map((i, n) => { const T = TX[i.k](i), s = typeof T[1] === 'function' ? T[1](i.p) : T[1]; return `<div class="pn"><strong>${i.k === 'slack' ? i.n + '在滑手機' : i.k === 'trash' ? '地上有垃圾' : i.n + (i.k === 'down' ? '，沒有人來修' : '沒有人操作')}</strong><div class="g2" style="margin-top:8px"><button class="op" data-a="seedo:${n}"><b>${T[0]}</b><small>${s}</small></button><button class="op" data-a="seenote:${n}"><b>記下來，開會談</b><small>找出真正的原因</small></button></div></div>`; }).join('')}${seen.length > 1 ? `<button class="btn" data-a="seenote:-1">${seen.length}\u00a0件都記下來，開會談</button>` : ''}<small>看到什麼跟你的管理有關：維修太少，機台就常沒人修；太累或心情不好的人，比較會偷懶；清潔工不夠，地上就有垃圾。</small></div>`, 'seen');
  }
  function act(n) {
    const i = seen[+n], G = g(); if (!i) return; let m = ''; if (i.k === 'slack') { const p = i.p; p.slack = false; const o = p.at && G.objs.find(o => o.id === p.at); m = p.n + '說：' + (o && o.down > 0 ? '「機台壞了，沒事做，也不知道要找誰。」' : p.fa > 45 ? '「最近太累了，我休息一下就回去。」' : p.mo < 50 ? '「做得再好也沒有人看到，有點沒力。」' : o && EQ[o.t].st > 0 && G.wip[EQ[o.t].st - 1] < 5 ? '「前一站的東西還沒來，我在等料。」' : '「不好意思，家裡傳訊息，我馬上回去做。」'); p.mo = Math.min(100, p.mo + (p.mo < 50 ? 4 : 0)); if (p.fa > 45) p.fa -= 4; }
    if (i.k === 'down') { const o = i.o; if (Ops.techs().length) { for (const q of G.objs) q.pri = 0; o.pri = 1; m = `維修先過來修${EQ[o.t].n}，別台會晚一點修好。`; } else { const c = m$(18000); G.cash -= c; G.m.maint += c; o.vend = 1; m = `沒有維修可以叫，先請外面的廠商，花 ${wan(c)}元。`; } }
    if (i.k === 'trash') { const c = Ops.crew(Sim.on).length; Ops.sweep(i.ref, 1.5); if (!c) { const o = G.staff.filter(p => p.role === 'op' && Sim.on(p)); G.wip[0] = Math.max(0, G.wip[0] - (o.length ? Sim.rate() / 48 / o.length : 0)); } m = c ? '清潔工過來掃乾淨了。' : '作業員放下工作先掃，機台停了 10 分鐘。天天這樣不划算。'; }
    if (i.k === 'lack') { const o = i.o, p = G.staff.find(p => p.role === 'op' && Sim.on(p) && !p.at) || G.staff.find(p => p.role === 'op' && Sim.on(p) && p.slack); if (p) { m = p.n + '過來頂，下一個小時開始生產。'; p.slack = false; } else m = '每個人都有工作，調走一個，另一站就會空著。要多請人才行。'; }
    skip.add(i.k + i.ref); seen.splice(+n, 1); View.rebuild && 0; list(m);
  }
  function note(n) { const l = +n < 0 ? seen.slice() : [seen[+n]]; let c = 0; for (const i of l) if (i) { c += Ops.note(i); skip.add(i.k + i.ref); } seen = seen.filter(s => !l.includes(s)); U.save(); toast('good', `記下來了，現在有 ${g().iss.length}\u00a0件要開會談`); seen.length ? list() : list('都記在會議清單裡了。離開巡視後，也可以從提醒卡片開會。'); }
  /* ---------- 開會 ---------- */
  const group = () => { const m = new Map(); for (const i of g().iss) { if (!m.has(i.k)) m.set(i.k, { ...i, n: 0 }); m.get(i.k).n++; } return [...m.values()]; };
  function open() { const G = g(); if (!group().length) return hist(); U.pause(); on = true; mt = 0; pickd = {}; draw(); }
  function close() { on = false; const e = $('meet'); e.hidden = true; e.innerHTML = ''; U.back(); }
  function draw() {
    const e = $('meet'), L = group(), G = g(); if (!on) return; if (!L.length) { close(); return; } const i = L[0], w = Ops.why(i.k), O = Ops.opts(i.k), sel = pickd.id && O.find(o => o[0] === pickd.id) ? pickd.id : O[0][0], M = Ops.M[i.k], b = Ops.base(i.k), room = Ofc.meet()[0]; e.hidden = false;
    e.innerHTML = `<div class="mv"><img src="img/meet.webp" alt="主管們坐在會議桌兩邊開會"><div class="mtv"><b>檢討會議</b>${L.map((x, n) => `<p><i>${n + 1 + mt}</i>${esc(x.t)}${x.n > 1 ? `，共 ${x.n}\u00a0件` : ''}</p>`).join('')}</div></div><div class="wt"><button data-a="meetx" class="wp">${ic('back', 20)}晚點再開</button><div class="wp"><span>檢討會議</span></div></div>
    <div class="mp"><h2>${mt + 1}　${esc(i.t)}</h2>${room ? '' : '<p class="am" style="font-size:14px;margin:0 0 6px">沒有會議室，大家站在走道開，聽不太清楚。</p>'}${w.map(([d, t]) => `<div class="mw"><div class="row"><b>${esc(d)}</b><small>原因</small></div><p>${t}</p></div>`).join('')}<small>你要怎麼做？</small><div class="g2" style="margin:7px 0 10px">${O.map(o => `<button class="op ${o[0] === sel ? 'on' : ''}" data-a="mpick:${o[0]}"><b>${o[1]}</b><small>${o[2]}</small></button>`).join('')}</div><div class="calc"><small class="am">7 天後看結果</small>目標：${M.t}從 ${M.u(b)}${M.low ? '降到' : '升到'} ${M.u(M.goal(b))}。負責：${esc(Ops.dn({ mt: 'tech', mfg: 'op', ad: 'clean' }[M.dep]))}。</div><button class="btn" style="margin-top:10px" data-a="mgo:${sel}">${L.length > 1 ? '決定，談下一件' : '決定，散會'}</button></div>`;
  }
  function go(id) { const L = group(), r = Ops.decide(L[0], id); if (!r) return; mt++; pickd = {}; Sim.relayout(); View.sync && View.sync(); U.save(); toast('good', r[0].o + (r[1] ? '。' + r[1] : '，開始做了')); if (L.length > 1) draw(); else close(); }
  /* 7 天後的結果 */
  function result() {
    const G = g(), id = (G.mtR || []).shift(), m = G.mtg.find(m => m.id === id); if (!m) return; const M = Ops.M[m.k], R = m.res, N = { down: ['機台停機少一小時，瓶頸站就多做一小時。', '先看是人不夠，還是機況太差。機況太差時，加人也只是修得比較快，要靠保養。'], slack: ['現場有人帶、休息夠，大家就比較專心。', '只禁止、不處理太累和等料，效果通常撐不久。看看疲勞和士氣。'], trash: ['地面乾淨，滑倒的人會變少，客戶來看廠也放心。', '掃的人不夠，或只靠清潔工，都很難維持。兩種方法可以一起用。'], lack: ['每台都有人，產線才會照計畫走。', '缺的人還沒補齊。先補最慢的那一站。'] }[m.k];
    show(`${head('檢討結果', 'check')}<div class="st" style="margin-top:4px"><p><b>${esc(m.t)}</b><br><small>7 天前決定：${m.o}。負責：${esc(m.dep)}</small></p><div class="pn li"><div class="row"><span>開會前</span><b>${M.t} ${M.u(m.b)}</b></div><div class="row"><span>目標</span><b>${M.u(m.g)}</b></div><div class="row"><span>現在</span><b class="${['lo', 'am', 'ga'][R.r]}">${M.u(R.v)}</b></div></div><p class="${['lo', 'am', 'ga'][R.r]}" style="font-weight:600">${['沒有改善，要換一個方法。', '有改善，還沒到目標。', '達到目標了。'][R.r]}</p><div class="calc"><small>學一招</small>${N[R.r === 2 ? 0 : 1]}</div>${R.r === 2 ? '<button class="btn" data-a="close">知道了</button>' : `<div class="g2"><button class="b2" data-a="close">先觀察</button><button class="btn" data-a="mre:${m.id}">再開一次會</button></div>`}</div>`, 'mres');
  }
  function hist() { const G = g(), S = [['沒有改善', 'lo'], ['有改善', 'am'], ['達到目標', 'ga']]; show(`${head('開會檢討', 'ppl')}<div class="st" style="margin-top:4px"><p>先去巡視，看到問題就按「記下來，開會談」。各部門會說原因，你選對策，7 天後看結果。</p>${G.mtg.length ? `<div class="pn li">${G.mtg.slice(0, 8).map(m => `<div class="row"><span><strong>${esc(m.t)}</strong><br><small>${m.o}</small></span><small class="${m.res ? S[m.res.r][1] : 'mu'}" style="flex:none">${m.res ? S[m.res.r][0] : `再 ${Math.max(1, 7 - G.day + m.d)} 天看結果`}</small></div>`).join('')}</div>` : ''}<button class="btn" data-a="close;walk">去現場巡視</button></div>`); }
  /* ---------- 清潔 ---------- */
  function clean() { const G = g(), c = G.cl, n = Ops.crew().length, nd = Ops.need() * 1, v = Math.round(c.v), k = Ops.injK(), t = Ops.target(), by = [0, 1, 2].map(s => Ops.crew(p => Math.min(p.sh || 0, G.set.shift - 1) === s).length); show(`${head('清潔', 'bin')}<div class="st" style="margin-top:4px"><div class="pn li"><div class="row"><span><strong>清潔工</strong><br><small>${G.set.shift > 1 ? HR.SHIFT.slice(0, G.set.shift).map((s, i) => s.n + ' ' + by[i] + ' 人').join('，') : '日班 ' + n + ' 人'}</small></span><b class="${n < nd ? 'am' : 'ga'}">建議 ${nd} 人</b></div><div class="row"><span><strong>月薪</strong><br><small>假設值，各地行情不同</small></span><b>約 ${wan(HR.base('clean'))}元</b></div><div class="row"><span><strong>地面乾淨</strong><br><small>${t > c.v + 2 ? '會慢慢變乾淨' : t < c.v - 2 ? '人不夠，會慢慢下降' : '大致維持這樣'}，最後約 ${Math.round(t)} 分</small></span><b class="${v > 72 ? 'ga' : v > 50 ? 'am' : 'lo'}">${v} 分</b></div><div class="row"><span><strong>滑倒受傷</strong></span><b class="${k > 1.05 ? 'lo' : 'ga'}">${k > 1.03 ? '多 ' + Math.round(k * 100 - 100) + '%' : k < .97 ? '少 ' + Math.round(100 - k * 100) + '%' : '正常'}</b></div><div class="row"><span><strong>員工氣氛</strong></span><b class="${Ops.mood() < 0 ? 'lo' : 'ga'}">${Ops.mood() < 0 ? '−' : '+'}${Math.abs(Ops.mood()).toFixed(1)}</b></div><div class="row"><span><strong>客戶來看廠</strong></span><b class="${v > 75 ? 'ga' : v > 55 ? 'am' : 'lo'}">${v > 75 ? '印象好' : v > 55 ? '印象普通' : '會扣分'}</b></div></div><button class="btn" data-a="close;hireof:clean">${n < nd ? '去招募清潔工' : '看清潔工履歷'}</button></div>`); }
  const card = () => { const G = g(); if (G.mtR && G.mtR.length) return ['check', '7 天前開會的結果出來了', (G.mtg.find(m => m.id === G.mtR[0]) || { t: '' }).t + '。看看有沒有改善。', '看結果', 'mres']; if (G.iss.length) return ['ppl', '有 ' + G.iss.length + '\u00a0件事等著開會', G.iss.slice(0, 2).map(i => i.t).join('、') + '。讓各部門說明原因，再決定怎麼做。', '開會檢討', 'meet']; if (G.cl.v < 55 && G.open && !G.pol.s5) return ['bin', '地面越來越髒', `現在 ${Math.round(G.cl.v)} 分，比較容易滑倒，客戶來看廠也會扣分。`, '看清潔', 'clean']; return null; };
  return { tick, enter, card, get on() { return on; }, ACT: { seen: () => list(), seedo: act, seenote: note, meet: open, meetx: close, mpick: id => { pickd.id = id; const y = $('meet').scrollTop; draw(); $('meet').scrollTop = y; }, mgo: go, mres: result, mre: id => { const m = g().mtg.find(m => m.id === +id); if (m) { g().iss.push({ k: m.k, t: m.t, ref: 'r' + m.id, d: g().day }); document.getElementById('modal').querySelector('[data-a="close"]').click(); open(); } }, mhist: hist, clean } };
};
if (typeof module !== 'undefined') Object.assign(globalThis, { Ops });
