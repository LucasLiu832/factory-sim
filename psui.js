'use strict';
/* 佈局畫面的三個檢視：進出料口（port、one）、這間有多大（big）、面積怎麼用掉的（use） */
const PS = (() => {
  let U, base = null, ck = '', cv = null, court = 0; const g = () => Sim.G, E = () => View.edit, nf = n => Math.round(n).toLocaleString('en-US');
  const no = o => g().objs.filter(q => q.t === o.t && (q.f || 0) === (o.f || 0)).sort((a, b) => a.id - b.id).findIndex(q => q.id === o.id) + 1, nm = o => `${EQ[o.t].n} ${no(o)} 號`, cur = () => g().objs.find(o => o.id === E().pid), same = o => g().objs.filter(q => q.t === o.t && !q.f);
  /* 這一台的上一段和下一段：平均幾公尺、最近的一條路線 */
  const legs = (A, id) => [0, 1].map(io => { let s = 0, n = 0, b = null, L = null; for (const l of A.legs) for (const p of l.pr) if (p[io ? 'a' : 'b'] === id) { s += p.m; n++; L = L || l; if (!b || p.m < b.m) b = p; } return n ? { m: s / n, p: b.p, l: L } : null; });
  const withT = (f, l) => { const o = l.map(o => ({ ...o })); f(o); return Layout.analyze(g().site, o); };
  const eqOf = i => i < 1 ? 'rack' : i <= STAGES.length ? STAGES[i - 1].eq : 'store';
  /* 最該改的一段：先試把兩頭的機器轉 180 度，看哪個省最多 */
  function best() {
    const G = g(), A = Sim.A, k = A.total.toFixed(2) + G.objs.filter(o => MS.side(o, 0)).map(o => [o.id, o.x, o.y, o.r, o.pi, o.po]).join(); if (k === ck) return cv; ck = k; cv = null; let d = 3;
    for (const t of Object.keys(MS.PT)) { if (MS.HAND[t] || !EQ[t] || EQ[t].out || !G.objs.some(o => o.t === t && !o.f) || !(EQ[t].st >= 0)) continue; const B = withT(l => l.forEach(o => { if (o.t === t && !o.f) o.r = (o.r + 2) % 4; }), G.objs); if (B.ok && A.total - B.total > d) { d = A.total - B.total; cv = { t, d, i: STAGES.findIndex(s => s.eq === t) }; } } return cv;
  }
  /* 要標紅的那一段：最該轉的那種機器前後兩段裡比較長的，沒有的話就是最長的一段 */
  function redL() { const A = Sim.A, c = best(), l = A.legs; if (!l.length) return -1; const k = c ? [c.i + 1, c.i + 2].map(i => l.findIndex(x => x.i === i)).filter(i => i >= 0) : l.map((_, i) => i); return k.length ? k.reduce((a, b) => l[b].m > l[a].m ? b : a) : -1; }
  const dirn = d => { const a = View.S(0, 0), b = View.S(...d); return (b[0] < a[0] ? '左' : '右') + (b[1] < a[1] ? '上' : '下'); };
  /* 人工站的四個邊：哪個被擋住、哪個最近 */
  function sides(o, io) { const A = Sim.A, l = []; for (const s of 'abcd') { const f = MS.face(o, s, SITES[g().site]), full = f.l.every(([x, y]) => g().objs.some(q => { if (q.f || FLR(q.t) || Layout.ROOMS.includes(q.t)) return 0; const r = Layout.rq(q); return x >= r.x0 && x < r.x1 && y >= r.y0 && y < r.y1; })); const B = full ? null : withT(k => { k.find(q => q.id === o.id)[io ? 'po' : 'pi'] = s; }, g().objs); l.push({ s, n: dirn(f.d), d: f.d, bad: full ? f.l.length ? '有設備' : '有牆' : '', m: B ? B.total : 1e9 }); } const m = Math.min(...l.map(x => x.m)); for (const x of l) x.near = x.m < m + .05; return l.sort((a, b) => (View.S(...a.d)[0] - View.S(...b.d)[0])); }
  const head = () => { const e = E(), S = SITES[g().site], o = e.pm === 'one' && cur(); return o ? [nm(o), '點別台可以看別台'] : e.pm === 'port' ? ['進料口和出料口', '從上一台的出料口，量到下一台的進料口'] : [e.pm === 'big' ? court ? '疊上籃球場' : '這間有多大' : '面積用在哪裡', `${S.w * 2} × ${S.h * 2} m，${nf(S.w * S.h * 4)} ㎡`]; };
  const row = (a, b, c = '') => `<div class="row"><span>${a}</span><b class="${c}">${b}</b></div>`, bt = (a, t, c = 'b2', x = '') => `<button class="${c}" data-a="ps:${a}" ${x}>${t}</button>`;
  const two = (a, b) => `<div class="g2 psb">${a}${b}</div>`;
  function bars(l) { const M = Math.max(1, ...l.map(x => x[1])); return `<div class="pn psl">${l.map(([n, m, c]) => `<div class="${c || ''}"><span>${n}</span><i><u style="width:${Math.max(3, m / M * 100)}%"></u></i><b>${Math.round(m)} m</b></div>`).join('')}</div>`; }
  function panel() {
    const e = E(), G = g(), A = Sim.A, S = SITES[G.site], ar = S.w * S.h * 4;
    if (e.pm === 'one' && !cur()) e.pm = 'port';
    if (e.pm === 'port') {
      const t = Math.round(A.total), B = base && base.map, w = A.legs.reduce((a, l) => !a || l.m > a.m ? l : a, null), c = best(), red = redL(), dd = base ? Math.round(base.t) - t : 0;
      const why = A.pb.length ? `<p class="lo">${nm(A.pb[0].o)}的${A.pb[0].io ? '出' : '進'}料口被擋住，要繞過去。${A.pb.length > 1 ? `還有 ${A.pb.length - 1} 處。` : ''}</p>` : base && dd > 0 ? `<p>${base.n || '只轉方向'}，每件少搬 ${Math.round(dd / base.t * 100)}%。</p>` : c ? `<p class="lo">${EQ[c.t].n}轉 180 度，每件少搬 ${Math.round(c.d)} m。</p>` : w ? `<p>最長的是${w.a}到${w.b}。把兩站排近一點就會縮短。</p>` : '<p>設備放好以後，這裡會列出每一段的距離。</p>';
      const q = A.pb[0] ? A.pb[0].o.id : c ? (G.objs.find(o => o.t === c.t && !o.f) || {}).id : 0;
      return `<div class="row"><div><small>每件搬運</small><b class="psn">${t} m</b></div>${dd ? `<b class="${dd > 0 ? 'ga' : 'lo'}" style="font-size:18px">${dd > 0 ? '少' : '多'} ${Math.abs(dd)} m</b>` : `<button class="pslg" data-a="ps:tab"><i class="g"></i>進料口<i></i>出料口</button>`}</div>${bars(A.legs.map((l, i) => [`${l.a} → ${l.b}`, l.m, B && B[i] && B[i] - l.m > 1 ? 'ga' : B && B[i] && l.m - B[i] > 1 || !base && i === red ? 'lo' : '']))}${why}${two(base && dd > 0 ? bt('undo', '復原') : q ? bt('go:' + q, A.pb[0] ? '看這一台' : '看這幾台') : bt('tab', '每種設備的口'), bt('x', '完成', 'btn'))}`;
    }
    if (e.pm === 'one') {
      const o = cur(), L = legs(A, o.id), pb = A.pb.filter(p => p.o.id === o.id), hand = MS.HAND[o.t], n = same(o).length, B = hand ? null : withT(l => { const q = l.find(q => q.id === o.id); q.r = (q.r + 2) % 4; }, G.objs), d = B ? A.total - B.total : 0, D2 = !hand && n > 1 ? A.total - withT(l => l.forEach(q => { if (q.t === o.t && !q.f) q.r = (q.r + 2) % 4; }), G.objs).total : 0, al = d > .4 || D2 > 2; const pay = G.open && !hand ? nf(MS.mv(o)) + ' 元，停 1 天' : '';
      const say = pb.length ? `<p class="lo">${pb.map(p => (p.io ? '出' : '進') + '料口').join('和')}被擋住，${pb[0].io ? '做好的東西' : '材料'}要繞過去。</p>` : hand ? `<p>${EQ[o.t].n}是人工站，進出口可以自己選邊，不用錢。</p>` : al ? `<p>現在的方向要繞過機器。<b class="ga">轉 180 度${n > 1 && D2 > d ? `，${n} 台一起轉，每件少搬 ${Math.round(D2)} m` : '就會靠近'}。</b></p>` : '<p>方向是對的，轉過去反而比較遠。進出口由機器構造決定，只能轉方向。</p>';
      const sd = hand ? [0, 1].map(io => `<div class="pssd"><small>${io ? '出料口' : '進料口'}放哪一邊</small><div>${sides(o, io).map(x => `<button data-a="ps:sd:${io}:${x.s}" class="${MS.side(o, io) === x.s ? 'on' : ''} ${x.bad ? 'bad' : ''}" ${x.bad ? 'disabled' : ''}>${x.n}<small>${x.bad || (x.near ? '最近' : '可以用')}</small></button>`).join('')}</div></div>`).join('') : '';
      return `${bars([[`${L[0] ? L[0].l.a : '上一站'} → 進料口`, L[0] ? L[0].m : 0, 'ga'], [`出料口 → ${L[1] ? L[1].l.b : '下一站'}`, L[1] ? L[1].m : 0, 'am']])}${sd}${say}${hand ? two(bt('mv', '移動'), bt('back', '好了', 'btn')) : `${two(bt('rot', `轉方向${pay ? `<small>${pay}</small>` : ''}`, al ? 'btn' : 'b2'), bt('mv', '移動'))}${n > 1 ? bt('all', `同款的 ${n} 台一起轉`, 'b2 psw') : ''}`}`;
    }
    if (e.pm === 'big') {
      const mx = t => { const q = G.objs.filter(o => o.t === t && !o.f), z = q.length ? Layout.size(q[0]) : [EQ[t].w, EQ[t].h]; return Math.max(...z) * 2; }, key = [...new Set(STAGES.map(s => s.eq))].filter(t => !EQ[t].out && !MS.HAND[t]).sort((a, b) => mx(b) - mx(a)).slice(0, 2), L = mx(key[0]), r = L / Math.max(S.w, S.h) / 2;
      return `<b class="psn">${nf(ar)} ㎡</b><div class="pn psk">${row('標準籃球場 28 × 15 m', (ar / 420).toFixed(1) + ' 座', 'am')}${row('停車格 2.5 × 5.5 m', Math.floor(ar / 13.75) + ' 格', 'am')}${key.map(t => row(EQ[t].n, `長 ${mx(t)} m`)).join('')}${row('堆高機', '長 3.3 m')}${row('員工', '高 1.7 m')}</div><p>${r > .3 ? `看起來小，是因為機器本身就很長。一台${EQ[key[0]].n}就佔掉長邊的${r > .45 ? '將近一半' : '三分之一左右'}。` : '人和堆高機站在裡面，比對一下就知道多大。'}</p><button class="b2 psw" data-a="ps:use">面積用在哪裡</button>${two(bt('court', court ? '收起籃球場' : '疊上籃球場'), bt('x', '完成', 'btn'))}`;
    }
    let eq = 0, st = 0, a = 0, l = 0; for (const o of G.objs) { if (o.f) continue; const q = Layout.rq(o), n = (q.x1 - q.x0) * (q.y1 - q.y0); if (o.t === 'aisle') a += n; else if (o.t === 'lane') l += n; else if (o.t === 'store' || WEL_.includes(o.t)) st += n; else eq += n; } const fr = Math.max(0, ar - eq - st - a - l), p = n => `${nf(n)} ㎡，${Math.round(n / ar * 100)}%`, C = [['設備', eq, '#7FA0A8'], ['成品區和員工設施', st, '#B7C3C6'], ['人走道', a, '#5E9EDB'], ['堆高機路線', l, '#F4A622'], ['還空著', fr, '#35504F']];
    return `<div class="psu">${C.map(c => `<i style="flex:${c[1]};background:${c[2]}"></i>`).join('')}</div><div class="pn psk">${C.map(c => `<div class="row"><span><i class="dt" style="background:${c[2]}"></i>${c[0]}</span><b>${p(c[1])}</b></div>`).join('')}</div><div class="pn psk">${row('人走道最少', '1 m')}${row('堆高機單向', '3 m')}${row('堆高機雙向', '4 m')}</div><p>${fr / ar < .1 ? '快滿了。再放設備會擠到走道。' : fr / ar > .4 ? '空地還很多。設備靠近一點，搬運會更短。' : '設備和走道的比例正常，還留有一點空間。'}</p>${two(bt('big', '這間有多大'), bt('x', '完成', 'btn'))}`;
  }
  const WEL_ = ['brk', 'wc', 'cant', 'clinic', 'kitchen', 'office', 'shop', 'fork', 'vend', 'snack', 'water', 'pot', 'sofa'];
  /* 每種設備的進出料口 */
  function table() { const l = FLOW.concat(HELP).filter(t => MS.PT[t] && !EQ[t].out && EQ[t]); U.show(`${U.head('每種設備的進料口和出料口')}<div class="pst">${l.map(t => { const P = MS.PN[t] || ['材料那頭', '成品那頭']; return `<div class="pn">${U.thumb(t, 62)}<div><h3>${EQ[t].n}</h3><p><i class="g">進</i>${P[0]}</p><p><i>出</i>${P[1]}</p><small>${MS.HAND[t] ? '人工站，可以換邊' : '只能轉方向'}</small></div></div>`; }).join('')}</div><button class="btn" style="margin-top:10px" data-a="close">知道了</button>`, 'pst'); U.paint(); }
  function act(v) {
    const [k, a, b] = String(v).split(':'), e = E(), G = g(); if (k === 'tab') return table(); if (!e) return; const o = cur(), snap = () => { base = { t: Sim.A.total, map: Sim.A.legs.map(l => l.m) }; };
    if (k === 'port' || k === 'big' || k === 'use') { if (k === 'port' && e.pm !== 'one') base = null; if (k === 'big' && e.pm !== 'use') court = 0; e.pm = k; e.ut = 0; }
    else if (k === 'x') { e.pm = 0; base = null; }
    else if (k === 'back') e.pm = e.pm === 'one' ? 'port' : 0;
    else if (k === 'go') { e.pm = 'one'; e.pid = +a; }
    else if (k === 'court') court = court ? 0 : 1;
    else if (k === 'undo') { base = null; U.ACT.undo(); if (E()) E().pm = 'port'; }
    else if (k === 'mv' && o) { e.pm = 0; return U.hold(o); }
    else if (k === 'sd' && o) { U.mark(); snap(); o[+a ? 'po' : 'pi'] = b; Sim.relayout(); base.n = EQ[o.t].n + '換邊'; }
    else if ((k === 'rot' || k === 'all') && o) { const l = k === 'all' ? same(o) : [o], t0 = Sim.A.total; const c = G.open ? l.reduce((s, q) => s + MS.mv(q), 0) : 0; if (c > G.cash) return U.toast('bad', '現金不夠'); U.mark(); snap(); Sim.bulk(() => { for (const q of l) Sim.move(q.id, q.x, q.y, (q.r + 2) % 4); }); const d = Math.round(t0 - Sim.A.total); base.n = `${l.length} 台${EQ[o.t].n}轉好了`; U.toast(d >= 0 ? 'good' : 'warn', `${l.length} 台${EQ[o.t].n}轉好了，每件${d > 0 ? '少搬 ' + d : d < 0 ? '多搬 ' + -d : '搬運沒變，都是 ' + Math.round(t0)} m${c ? '，花 ' + nf(c) + ' 元' : ''}`); if (k === 'all') e.pm = 'port'; U.save(); }
    View.sort(); U.render(); Power.wake(600);
  }
  /* 點到設備 */
  const tap = o => { const e = E(); if (e.pm === 'big' || e.pm === 'use') return; if (o && MS.side(o, 0)) { e.pm = 'one'; e.pid = o.id; } else if (o) return U.toast('info', EQ[o.t].n + '沒有進出料口'); else e.pm = 'port'; U.render(); };
  /* 新設備選大小 */
  const sizes = e => { const q = EQ[e.t]; return `<div class="pss">${[1, 2, 3].map(z => { const o = { t: e.t, sz: z, r: 0 }, s = Layout.size(o), K = MS.K[z]; return `<button data-a="ps2:${z}" class="${MS.z(e) === z ? 'on' : ''}"><b>${K.n}</b><span><strong>${s[0] * 2} × ${s[1] * 2} m</strong><strong>${U.wan(MS.price(o))}</strong></span><span><small>${q.cap ? `產能 ${K.c} 倍` : ''}　${Math.round(MS.kw(o))} kW</small><small>${(MS.ops(o) || []).length} 人</small></span></button>`; }).join('')}</div>`; };
  const tipz = e => { const s = z => { const q = Layout.size({ t: e.t, sz: z, r: 0 }); return MS.K[z].c / (q[0] * q[1]); }, z = MS.z(e); return z === 1 ? '小台壞一台還有別台，換模具也快，適合款式多的訂單。' : `每平方公尺的產能是小台的 ${(s(z) / s(1)).toFixed(2)} 倍，人力也省。但是停一台，少掉的也更多。`; };
  function setz(z) { const e = E(); e.sz = z > 1 ? z : undefined; const [w, h] = Layout.size(e), S = SITES[g().site]; e.x = Sim.clamp(e.x, 0, S.w - w); e.y = Sim.clamp(e.y, 0, S.h - h); }
  return { init: u => U = u, head, panel, act, tap, sizes, tipz, setz, legs, cur, redL: () => base ? -1 : redL(), get court() { return court; }, off() { base = null; } };
})();
