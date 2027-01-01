'use strict';
/* 分配土地：平面圖，馬路在右邊。拉角落改大小，拖中間搬位置 */
const PlanUI = h => {
  const { ic, wan, nf, toast } = h, $ = i => document.getElementById(i), g = () => Sim.G, P2 = v => nf(v / 3.3058);
  const KIND = { hall: ['廠房', '#5AA9FF'], wraw: ['原料倉庫', '#E0A868'], wfg: ['成品倉庫', '#E8C07A'], off: ['行政樓', '#B4C0CC'], dry: ['晾片區', '#62CFB6', 1], gas: ['丁烷區', '#FF8A66', 1], din: ['進貨', '#8FC7DB'], dout: ['出貨', '#F4A622'], park: ['停車', '#8B9AA0'], guard: ['守衛', '#F4A622'], green: ['綠地', '#7DBB74'], dorm: ['宿舍', '#B4C0CC'], waste: ['廢水', '#8B9AA0'], trans: ['電站', '#8B9AA0'] };
  const ROW = ['hall', 'wraw', 'wfg', 'off', 'dry', 'gas'], UNIT = { raw: 1 };
  let sel = null, q = null, T = null, bad = '', mo = 0, left = 0, el = null, view = [0, 0, 1];
  const lot = () => LOT[g().site], K = o => KIND[o.t] || [YT[o.t].n, '#8B9AA0'], R = o => { const a = Yard.rect(o), [W, D] = lot(); return [(D - a[3]) * 4, (W - a[2]) * 4, (a[3] - a[1]) * 4, (a[2] - a[0]) * 4]; };
  const dimT = o => { const [w, d] = Yard.size(o); return `${w * 4} × ${d * 4} 公尺`; }, cur = o => q && q.id === o.id ? q : T && !bad && T.L.find(z => z.id === o.id) || o, can = o => YT[o.t].lim;
  const scale = () => { const [, D] = lot(), w = Math.min(560, innerWidth) - 32; return w / (D * 4 + 6); };
  function svg() {
    const [W, D] = lot(), k = scale(), X = D * 4, Y = W * 4, f = v => (v / k).toFixed(2), G = g(); let s = `<rect width="${X}" height="${Y}" fill="#1B2428" stroke="#7F9AA3" stroke-width="${f(2.5)}"/>`; let l = ''; for (let i = 1; i < D; i++) l += `M${i * 4} 0V${Y}`; for (let i = 1; i < W; i++) l += `M0 ${i * 4}H${X}`; s += `<path d="${l}" stroke="#26333A" stroke-width="${f(1)}" fill="none"/>`;
    if (!q) for (const [o, p] of Yard.F.route) s += `<path d="${p.map(([x, y], i) => (i ? 'L' : 'M' + X + ' ' + ((W - x) * 4 - 2) + 'L') + ((D - y) * 4 - 2) + ' ' + ((W - x) * 4 - 2)).join('')}" fill="none" stroke="${o.t === 'din' ? '#8FC7DB' : '#D8A23A'}" stroke-width="${f(2)}" stroke-dasharray="${f(6)} ${f(4)}" opacity=".75"/>`;
    const L = G.yard.o.filter(o => o.t !== 'gate').map(cur).sort((a, b) => (a.id === sel) - (b.id === sel)); for (const o of L) {
      const [x, y, w, d] = R(o), [n, c, out] = K(o), on = o.id === sel, b = on && bad, a = Yard.area(o), px = w * k, py = d * k, big = px > 62 && py > 40, fs = Math.min(15, px / n.length * .93, py * .8), nn = fs < 11 ? px > 23 ? n.slice(0, 2) : n[0] : n;
      s += `<rect x="${x}" y="${y}" width="${w}" height="${d}" rx="${f(2)}" fill="${b ? '#FF6B4A' : c}" fill-opacity="${b ? .5 : on ? .5 : .24}" stroke="${b ? '#FF6B4A' : on ? '#F4A622' : c}" stroke-width="${f(on ? 3 : 1.6)}" ${out && !on ? `stroke-dasharray="${f(5)} ${f(3)}"` : ''}/><text x="${x + w / 2}" y="${y + d / 2 - (big ? 3 / k : -5 / k)}" font-size="${f(Math.max(11, fs))}" font-weight="700" fill="#EEF3F2" text-anchor="middle">${nn}</text>`;
      if (big) s += `<text x="${x + w / 2}" y="${y + d / 2 + 14 / k}" font-size="${f(13)}" fill="#C9D3D4" text-anchor="middle">${nf(a)} ㎡</text>`;
    }
    if (!bad) s += doors(q && T ? T.F : Yard.F, W, D, k, f); const gt = cur(G.yard.o.find(o => o.t === 'gate')), gy = (W - gt.x - 3) * 4, on = gt.id === sel; s += `<rect x="${X - 1.6}" y="${gy}" width="3.200" height="12" fill="#F4A622" stroke="${on ? '#fff' : 'none'}" stroke-width="${f(2)}"/><text x="${X - 3}" y="${gy + 6 + 4 / k}" font-size="${f(13)}" font-weight="700" fill="#F4A622" stroke="#1B2428" stroke-width="${f(5)}" paint-order="stroke" text-anchor="end">大門</text>`;
    const so = sel && L.find(o => o.id === sel); if (so && can(so)) { const [x, y, w, d] = R(so); for (const [a, b] of [[x, y], [x + w, y], [x, y + d], [x + w, y + d]]) s += `<circle cx="${a}" cy="${b}" r="${f(8)}" fill="#F4A622" stroke="#14191B" stroke-width="${f(2)}"/>`; }
    return s;
  }
  /* 倉庫和廠房相通的門 */
  function doors(F, W, D, k, f) {
    return F.ports.map(p => { const P = (x, y) => [(D - y) * 4, (W - x) * 4], c = p.dir % 2 ? P(p.at, p.mid) : P(p.mid, p.at), v = p.dir % 2, a = Math.max(3.2, 18 / k), b = 7 / k; if (p.adj) return `<rect x="${c[0] - (v ? a : b) / 2}" y="${c[1] - (v ? b : a) / 2}" width="${v ? a : b}" height="${v ? b : a}" rx="${f(2)}" fill="#F4A622" stroke="#14191B" stroke-width="${f(2)}"/>`; const w = (T && !bad && T.L || g().yard.o).find(o => o.id === p.id); if (!w) return ''; const [x, y, ww, d] = R(w); return `<path d="M${x + ww / 2} ${y + d / 2}L${c[0]} ${c[1]}" stroke="#FF8A66" stroke-width="${f(2.5)}" stroke-dasharray="${f(7)} ${f(5)}"/>`; }).join('');
  }
  /* 每一區的白話說明 */
  function note(o) {
    const G = g(), S = SITES[G.site], a = Yard.area(o); switch (o.t) {
      case 'hall': return `${S.maxStaff} ${W.ms > 1 ? '組' : '人'}，月租 ${wan(Sim.rentOf())}`;
      case 'wraw': return `多放 ${nf(EQ.rack.store * 3 * a / 256)} ${W.unit}份材料，${link(o)}`; case 'wfg': return `多放 ${nf(EQ.store.fg * 10 * a / 256)} ${W.unit}成品，${link(o)}`;
      case 'dry': return `每天能晾 ${nf(a * DRYM * CURE[G.set.cure || 2])} ${W.unit}`; case 'gas': return `離廠房 ${Math.round(Yard.F.gasH)}、離晾片區 ${Math.round(Yard.F.gasD)} 公尺`; case 'park': { const s = Yard.spots(o); return `可以停 ${s.car} 台汽車、${s.moto} 台機車`; } case 'green': return '大家午休可以散步，越大心情越好'; case 'dorm': return '外地員工住這裡，越大越留得住人'; case 'off': return (() => { const r = Yard.rect(o, G.site), w = Math.max(8, Math.round((r[2] - r[0]) * 4)), d = Math.max(8, Math.round((r[3] - r[1]) * 4)), A = w * d, l = OfPlan(2, { c: 0, w: 0, b: 0 }, w, d).o, m = l.filter(q => q[0] === 'ofmeet').length; return `三層樓，每層 ${A} 平方公尺。2 樓坐 ${l.filter(q => q[0] === 'ofpod').length * 4} 人，${m ? m + ' 間會議室' : '沒有獨立會議室'}${l.some(q => q[0] === 'ofboss') ? '、主管室' : ''}，`; })() + ((Yard.F.ports.find(p => p.id === o.id) || {}).adj ? '有門直通廠房' : '貼著廠房就會開門');
    } return '';
  }
  const link = o => (Yard.F.ports.find(p => p.id === o.id) || {}).adj ? '有門直通廠房' : '沒貼著廠房，要走戶外';
  function tips() {
    const G = g(), F = Yard.F, l = []; if (F.warn.length) l.push(['lo', F.warn[0][1]]); if (left) l.push(['lo', `廠房放不下全部的建議設備，有 ${left} 台擺不進去`]); if (EQ.gas) { const y = t => G.yard.o.some(o => o.t === t); if (!y('dry')) l.push(['lo', '還沒有晾片區，片材沒地方晾']); if (!y('gas')) l.push(['lo', '還沒有丁烷區，片材機不能開']); if (y('gas') && F.gasH < 10) l.push(['am', `丁烷區離廠房只有 ${Math.round(F.gasH)} 公尺，10 公尺以上比較安全`]); else if (y('gas') && F.gasD < 10) l.push(['am', `丁烷區離晾片區只有 ${Math.round(F.gasD)} 公尺，10 公尺以上比較安全`]); }
    if (!l.length) l.push(['mu', '進貨卸到原料倉庫，成品從成品倉庫出貨。黃色小塊是通廠房的門']); const na = F.ports.find(p => !p.adj); if (na) l.push(['am', YT[na.t].n + '沒有緊貼廠房，每件都要走戶外。貼過去就會自動開門']); return l.slice(0, 2).map(([c, t]) => `<p class="${c}" style="font-size:14px;font-weight:600;margin:0">${t}</p>`).join('');
  }
  function top() { const C = Yard.cover(g()), [u] = [C.left]; return `<div class="g2 lnd"><div><small>土地總面積</small><b>${nf(C.land)}<i>㎡，${P2(C.land)} 坪</i></b></div><div><small>還沒分配</small><b class="${u < 0 ? 'lo' : 'ga'}">${nf(u)}<i>㎡，${P2(u)} 坪</i></b></div></div>`; }
  function rows() {
    const G = g(); return ROW.filter(t => !YT[t].foam || G.ind === 'foam').map(t => {
      const o = G.yard.o.find(o => o.t === t && o.id === sel) || G.yard.o.find(o => o.t === t), [n, c, out] = KIND[t]; if (!o) return `<div class="prw"><i style="background:${c}"></i><button data-a="padd:${t}"><b>${n}</b><small>還沒有，${wan(Yard.price(t))}起</small></button><button class="sq" data-a="padd:${t}" aria-label="增加${n}">+</button></div>`;
      const a = Yard.area(o), on = o.id === sel, sz = can(o); return `<div class="prw ${on ? 'on' : ''}"><i style="background:${c}"></i><button data-a="psel:${o.id}"><b>${n}${out ? '（戶外）' : ''}</b><small>${dimT(o)}</small>${on ? `<small>${note(o)}</small>` : ''}</button><span><b>${nf(a)} <em>㎡</em></b><small>${P2(a)} 坪</small></span>${on ? sz ? `<button class="sq" data-a="pgrow:-1" aria-label="縮小">−</button><button class="sq" data-a="pgrow:1" aria-label="加大">+</button>` : '<button class="sq" data-a="prot" aria-label="旋轉">↻</button>' : ''}</div>`;
    }).join('');
  }
  function calc() { const G = g(); Sim.relayout(); left = 0; try { Layout.preset(G.site); left = Layout.left || 0; } catch (e) { left = 0; } }
  function paint() { if (!el || !el.isConnected) return; el.innerHTML = svg(); }
  function draw() {
    const G = g(), [W, D] = lot(), y = $('start').hidden ? 0 : $('start').scrollTop, C = Yard.cover(G), C0 = Yard.cost(G), over = G.cash < 0, stop = Yard.F.warn.length > 0;
    const L = ROW.filter(t => !YT[t].foam || G.ind === 'foam'), so = G.yard.o.find(o => o.id === sel) || Yard.hall(G), [sn, sc, sout] = KIND[so.t] || K(so), sz = can(so), sa = Yard.area(so);
    h.start(`<div class="set"><div class="fx bx"><div class="hdr"><div class="hh"><button class="bk" data-a="pback" aria-label="返回">‹</button><h1>分配你的土地</h1></div>${h.flow(2)}</div><div class="gr plg"><div class="p np"><svg id="psvg" viewBox="-1 -1 ${D * 4 + 6} ${W * 4 + 2}" preserveAspectRatio="xMidYMid meet" style="touch-action:none;width:100%;height:100%;display:block" role="img" aria-label="土地平面圖"></svg></div><div class="cl"><div class="r nb lnw"><span><small>土地總面積</small><b>${nf(C.land)} ㎡，${P2(C.land)} 坪</b></span><span><small>還沒分配</small><b class="${C.left < 0 ? 'lo' : 'ga'}">${nf(C.left)} ㎡</b></span></div>
    <div class="pch">${L.map(t => { const o = G.yard.o.find(o => o.t === t && o.id === sel) || G.yard.o.find(o => o.t === t), [n, c] = KIND[t]; return o ? `<button class="${o.id === so.id ? 'on' : ''}" style="--c:${c}" data-a="psel:${o.id}"><b>${n}</b><small>${nf(Yard.area(o))} ㎡</small></button>` : `<button class="no" style="--c:${c}" data-a="padd:${t}"><b>＋${n}</b><small>${wan(Yard.price(t))}起</small></button>`; }).join('')}</div>
    <div class="p o"><div class="r nb"><span><strong>${sn}${sout ? '（戶外）' : ''}</strong><br><small>${dimT(so)}，${P2(sa)} 坪</small></span><span class="bts">${sz ? '<button class="b3" data-a="pgrow:-1" aria-label="縮小">－</button><button class="b3" data-a="pgrow:1" aria-label="加大">＋</button>' : '<button class="b3" data-a="prot">旋轉</button>'}</span></div>${note(so) ? `<small>${note(so)}</small>` : ''}</div><div class="ptp">${tips()}</div></div></div>
    <div class="r nb"><small>蓋屋頂 <b class="${C.cov > .66 ? 'am' : ''}">${Math.round(C.cov * 100)}%</b>，法規最多 70%。加大花費 <b>${C0 ? wan(C0) : '0'}</b>，帳戶剩 <b class="${over ? 'lo' : ''}">${wan(G.cash)}元</b></small><span class="bts"><button class="b3" data-a="preset">恢復建議配置</button><button class="bt" data-a="pnext" ${over || stop ? 'disabled' : ''}>${over ? '公司帳戶的錢不夠' : stop ? '先讓貨車開得到碼頭' : '下一步：看蓋好的樣子'}</button></span></div></div></div>`);
    $('start').scrollTop = y; el = $('psvg'); bind(); paint();
  }
  const pos = e => { const r = el.getBoundingClientRect(), [W, D] = lot(), vw = D * 4 + 6, vh = W * 4 + 2, k = Math.min(r.width / vw, r.height / vh); return [(e.clientX - r.left - (r.width - vw * k) / 2) / k - 1, (e.clientY - r.top - (r.height - vh * k) / 2) / k - 1, k]; };
  function bind() {
    let m = null; const [W, D] = lot(), toC = (X, Y) => [D - X / 4, W - Y / 4];
    el.addEventListener('pointerdown', e => {
      const [X, Y, k] = pos(e), G = g(), L = G.yard.o; e.preventDefault(); el.setPointerCapture(e.pointerId); const so = L.find(o => o.id === sel); if (so && can(so)) { const [x, y, w, d] = R(so); for (const [i, a, b] of [[0, x, y], [1, x + w, y], [2, x, y + d], [3, x + w, y + d]]) if (Math.hypot(X - a, Y - b) * k < 20) { m = { o: so, c: i, a: Yard.rect(so) }; return; } }
      const pad = 8 / k; let o = null; for (const p of [0, pad]) { o = o || L.find(o => { if (o.t === 'gate') { const y = (W - o.x - 3) * 4; return X > D * 4 - 9 - p && Y > y - p && Y < y + 12 + p; } const [x, y, w, d] = R(o); return X > x - p && X < x + w + p && Y > y - p && Y < y + d + p; }); } if (!o) return; const c = toC(X, Y); m = { o, dx: c[0] - o.y, dy: c[1] - o.x }; if (sel !== o.id) { sel = o.id; paint(); m.nw = 1; }
    });
    el.addEventListener('pointermove', e => {
      if (!m) return; const [X, Y] = pos(e), c = toC(X, Y), o = m.o; let n = { ...o };
      if (m.c === undefined) { const [w, d] = Yard.size(o); n.y = o.t === 'gate' ? 0 : Sim.clamp(Math.round(c[0] - m.dx), 0, D - d); n.x = Sim.clamp(Math.round(c[1] - m.dy), 0, W - w); }
      else { const a = [...m.a], lm = YT[o.t].lim, mn = Math.min(...lm), Mn = Math.max(...lm), y = Sim.clamp(Math.round(c[0]), 0, D), x = Sim.clamp(Math.round(c[1]), 0, W); /* 角落 0 左上=深處高 x，1 右上=靠路高 x，2 左下，3 右下 */ if (m.c % 2) a[1] = Math.min(y, a[3] - mn); else a[3] = Math.max(y, a[1] + mn); if (m.c < 2) a[2] = Math.max(x, a[0] + mn); else a[0] = Math.min(x, a[2] - mn); let w = a[2] - a[0], d = a[3] - a[1]; if (Math.max(w, d) < Mn) return; n.x = a[0]; n.y = a[1]; [n.w, n.h] = o.r % 2 ? [d, w] : [w, d]; }
      if (m.ln && m.ln.x === n.x && m.ln.y === n.y && m.ln.w === n.w && m.ln.h === n.h) return; m.ln = n; if (!q && n.x === o.x && n.y === o.y && n.w === o.w && n.h === o.h) return; T = Yard.trial(g(), n, o.id); bad = T.bad; q = bad ? n : { ...n, x: T.o.x, y: T.o.y, r: T.o.r }; paint();
    });
    const up = () => { if (!m) return; const o = m.o, n = q, b = bad; m = null; q = T = null; bad = ''; if (n && !b) { Yard.move(o, n); calc(); } else if (b) toast('warn', b); draw(); }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', () => { m = null; q = T = null; bad = ''; paint(); });
  }
  function grow(k) {
    const G = g(), o = G.yard.o.find(o => o.id === sel); if (!o) return; const a = Yard.rect(o), w = a[2] - a[0], d = a[3] - a[1], put = r => { const n = { ...o, x: r[0], y: r[1] }, W2 = r[2] - r[0], D2 = r[3] - r[1]; [n.w, n.h] = o.r % 2 ? [D2, W2] : [W2, D2]; return n; }, mn = Math.min(...YT[o.t].lim), Mn = Math.max(...YT[o.t].lim);
    if (k > 0) { const X = [[0, 0, 1, 0], [-1, 0, 0, 0]], Y_ = [[0, 0, 0, 1], [0, -1, 0, 0]], l = w * 1.35 <= d ? X.concat(Y_) : Y_.concat(X); let why = ''; for (const v of l) { const n = put(a.map((z, i) => z + v[i])), b = Yard.trial(G, n, o.id).bad; if (!b) { Yard.move(o, n); calc(); return draw(); } why = why || b; } return toast('warn', why.includes('70%') ? why : '四邊都沒有空位了，先把旁邊的移開'); }
    const cut = w * 1.35 > d && w > mn ? [w - 1, d] : [w, d - 1]; if (Math.min(...cut) < mn || Math.max(...cut) < Mn) { if (['wraw', 'wfg', 'off'].includes(o.t) && !Yard.canSell(G, o)) { Yard.sell(o); sel = null; calc(); draw(); return toast('info', '拆掉' + K(o)[0] + '，空出來的地可以做別的'); } return toast('warn', K(o)[0] + '不能再小了'); } let why = ''; for (const r of [[a[0], a[1]], [a[2] - cut[0], a[3] - cut[1]]]) { const n = put([r[0], r[1], r[0] + cut[0], r[1] + cut[1]]), b = Yard.trial(G, n, o.id).bad; if (!b) { Yard.move(o, n); calc(); return draw(); } why = why || b; } toast('warn', why);
  }
  function add(t) { const G = g(), h0 = Yard.hall(G), c = [h0.x, h0.y]; for (const [w, d] of [[YT[t].w, YT[t].h], [3, 3], [3, 2], [2, 2]]) { const s = Yard.free(G, { t, w, h: d, r: 0 }, c, t === 'gas' ? [0] : [0, 1, 3]); if (s && (t !== 'gas' || w === 2)) { Yard.buy(t, s.x, s.y, s.r, w, d); sel = G.yard.nid - 1; calc(); return draw(); } } toast('warn', '沒有空地了，先把別的區縮小'); }
  function open() { sel = Yard.hall(g()).id; q = null; calc(); draw(); $('start').scrollTop = 0; }
  const ACT = {
    psel: i => { sel = +i; draw(); }, pgrow: k => grow(+k), padd: add, prot: () => { const G = g(), o = G.yard.o.find(o => o.id === sel), n = { ...o, r: (o.r + 1) % 4 }, b = Yard.trial(G, n, o.id).bad; if (b) return toast('warn', b); Yard.move(o, n); calc(); draw(); },
    preset: () => { const G = g(), c = Yard.cost(G); G.yard = Yard.plan(G.ind, G.site); const d = Yard.cost(G) - c; G.cash -= d; G.equipV += d; Yard.apply(G); Yard.sync(G); sel = Yard.hall(G).id; calc(); draw(); }
  };
  return { open, ACT };
};
