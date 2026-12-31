'use strict';
/* 行政樓的畫面：各樓層、設施放哪裡、排座位、舊工廠搬家 */
const AdmUI = U => {
  const { ic, nf, wan, esc, toast, show, head } = U, g = () => Sim.G, D = Adm.D; let el = null, on = false, view = 'fl', fl = 2, sel = null, Q = null, im = {}, from = 0;
  /* 樓層圖的投影：和算圖時的鏡頭相同，回傳圖上的百分比 */
  const pr = (x, y, z = 0) => [50 + ((x - 6) * .8192 + (y - 6) * .5736) / 19.2 * 100, 50 - ((x - 6) * -.3838 + (y - 6) * .5481 + (z - .6) * .7431) / 19.2 * 100 * 1170 / 945];
  const tag = (p, n, c, s, a) => `<button class="atg" style="left:${p[0].toFixed(1)}%;top:${p[1].toFixed(1)}%;--c:${c}" ${a ? `data-a="${a}"` : 'tabindex="-1"'}>${n}${s ? `<small>${s}</small>` : ''}</button>`;
  const key = s => { const k = ['cant', 'wc', 'brk'].filter(t => s[t][1]).map(t => t[0]).join(''); return k || 'n'; };
  const load = n => im[n] || (im[n] = new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => { im[n] = 0; r(null); }; i.src = 'img/' + n + '.webp'; }));
  const pic = (n, alt) => `<img src="img/${n}.webp" alt="${alt}">`;
  /* 二樓 16 個座位照部門分：業務先坐，採購坐最後面 */
  const seats = () => { const d = g().adm.d, o = []; let left = 16; const b = Math.min(d[2], 4 + Math.max(0, 16 - d[0] - d[1] - d[2])), s = Math.min(d[0], 16); for (let i = 0; i < 16; i++) o.push(i < s ? 0 : i >= 16 - Math.min(b, d[2]) ? 2 : i < s + d[1] ? 1 : -1); return o; };
  const sit = () => { const o = seats(), n = D.map(d => g().staff.filter(p => p.role === d[0] && Sim.here(p))), k = [0, 0, 0]; return o.map(q => q < 0 ? null : n[q][k[q]++] || null); };
  const SX = i => { const P = [[2.6, 1.6], [2.6, 6.6], [6.2, 6.6], [6.2, 1.6]][i >> 2], j = i & 3; return [P[0] + (j & 1 ? .42 : -.42), P[1] + (j >> 1) * 1.56, j & 1 ? 180 : 0]; };
  async function paint() {
    const c = el && el.querySelector('canvas.fl2'); if (!c) return; const [a, b] = await Promise.all([load('of2_n'), load('of2_p')]); if (!a || !b || !c.isConnected) return; const x = c.getContext('2d'); c.width = a.width; c.height = a.height; x.drawImage(a, 0, 0); const s = sit(); s.forEach((p, i) => { if (!p) return; const q = OF2[i]; x.drawImage(b, q[0], q[1], q[2], q[3], q[4], q[5], q[2], q[3]); });
  }
  const top = (t, s, b = 'admback') => `<div class="ah"><button data-a="${b}" aria-label="返回">${ic('back', 24)}</button><div><h1>${t}</h1><p>${s}</p></div></div>`;
  const near = d => Math.max(.5, Math.round(Adm.min(d) * 2) / 2), mins = v => v === Math.floor(v) ? v : v.toFixed(1);
  function floors() {
    const G = g(), a = G.adm, n = Adm.now(G), H = top('行政樓裡面', '行政部門都在這裡上班，一層一層看') + `<div class="seg" style="margin:0 14px">${[1, 2, 3].map(i => `<button class="${i === fl ? 'on' : ''}" data-a="admf:${i}">${i} 樓</button>`).join('')}</div>`, go = `<button class="btn" data-a="admwalk:${fl}">走進去巡視</button>`; let s, p;
    if (fl === 1) {
      const N = { cant: ['食堂', [9.3, 10.6, 1.9]], wc: ['廁所', [1.2, 10.8, 1.9]], brk: ['休息區', [1.4, 1.4, 2.2]] }, dd = { cant: '中午在這裡吃飯', wc: '每人一天大約去三次', brk: '上下午各休息一次' }; s = pic('of1_' + key(n), '行政樓一樓剖開的樣子') + tag(pr(8.6, 1.6, 1.6), '大廳', '#EFF2F0') + Adm.T.filter(t => n[t][1]).map(t => tag(pr(...N[t][1]), N[t][0], { cant: '#F4A622', wc: '#62CFB6', brk: '#7FBBFF' }[t])).join('');
      p = `<div class="row"><h3>1 樓的設施</h3><small>用了 ${Adm.used(G)}／${Math.floor(Adm.room(G))} ㎡</small></div><div class="li">${Adm.T.map(t => `<div class="row"><span><strong>${EQ[t].n}</strong><br><small>${dd[t]}</small></span><b class="${n[t][0] || n[t][1] ? '' : 'mu'}" style="font-size:15px">${n[t][0] && n[t][1] ? '兩邊都有' : n[t][1] ? '行政樓' : n[t][0] ? '廠房' : '還沒有'}</b></div>`).join('')}</div><div class="g2 ab"><button class="b2" data-a="admw">改放哪裡</button>${go}</div>`;
    } else if (fl === 2) {
      const o = seats(), cap = Adm.cap(G), C = [0, 1, 2].map(k => { const l = o.map((q, i) => q === k ? SX(i) : 0).filter(Boolean); return l.length ? [l.reduce((s, q) => s + q[0], 0) / l.length, l.reduce((s, q) => s + q[1], 0) / l.length] : null; });
      const full = D.map((d, i) => [d, Adm.have(d[0]), a.d[i]]), bad = full.find(x => x[1] > x[2]), tight = full.find(x => x[1] && x[1] === x[2]);
      s = `<canvas class="fl2" role="img" aria-label="行政樓二樓剖開的樣子，每張桌子坐著現在的員工"></canvas>` + D.map((d, i) => C[i] ? tag(pr(C[i][0], C[i][1], 2.7), esc((G.dept.find(q => q.r.includes(d[0])) || { n: d[1] }).n), d[2], '', 'crew:org;admoff') : '').join('') + tag(pr(10.2, 9.7, 2.6), '會議室', '#EFF2F0');
      p = `<div class="row"><h3>2 樓的部門</h3><small>共 ${cap} 個座位</small></div><div class="li">${full.map(([d, h, k]) => `<button data-a="admoff;hireof:${d[0]}"><div class="row"><span style="display:flex;gap:10px;align-items:center"><i class="dot" style="background:${d[2]}"></i><span><strong>${esc((G.dept.find(q => q.r.includes(d[0])) || { n: d[1] }).n)}</strong><br><small>${d[3]}</small></span></span><span class="r"><b class="${h > k ? 'lo' : h && h === k ? 'am' : ''}" style="font-size:18px">${h}／${k}</b><br><small class="${h > k ? 'lo' : h && h === k ? 'am' : ''}">${h > k ? h - k + ' 人沒座位' : h === k ? '坐滿了' : h ? '還有 ' + (k - h) + ' 個' : '還沒請人'}</small></span></div></button>`).join('')}</div><p class="${bad ? 'lo' : 'mu'}" style="font-size:14px;margin:4px 0 0">${bad ? `${ROLES[bad[0][0]].n}有人沒座位，做事只剩一半效率。到「排座位」多分幾張桌子。` : tight ? `${ROLES[tight[0][0]].n}坐滿了。再請人之前，先多分座位，或把行政樓蓋大。` : !Adm.have('buy') ? `還沒有採購。第一位採購大約能讓材料便宜 1.2%。` : `採購讓材料便宜 ${((1 - Adm.buyK()) * 100).toFixed(1)}%。`}</p><div class="g2 ab"><button class="b2" data-a="admseat">排座位</button>${go}</div>`;
    } else {
      const m = G.staff.filter(p => p.role === 'mgr'); s = pic('of3', '行政樓三樓剖開的樣子') + tag(pr(2.9, 10.2, 2.6), '老闆辦公室', '#F4A622') + tag(pr(9.6, 9.4, 2.5), '生產計畫', '#62CFB6') + tag(pr(2.2, 2.6, 2.7), '品質文件', '#7FBBFF') + tag(pr(9.3, 2.4, 2.4), '大會議室', '#EFF2F0');
      p = `<h3>3 樓的空間</h3><div class="li"><div class="row"><span><strong>老闆辦公室</strong><br><small>${esc(Corp.P.boss)}，也就是你</small></span><button class="b2 sm" data-a="admoff;tab:fin">看報表</button></div><div class="row"><span><strong>生產計畫</strong><br><small>${m.length ? m.map(p => p.n).join('、') + '在這裡排生產順序，平常在現場' : '還沒有廠長'}</small></span><button class="b2 sm" data-a="admoff;line:flow">看產能</button></div><div class="row"><span><strong>品質文件</strong><br><small>檢驗紀錄和客戶投訴都收在這裡</small></span><button class="b2 sm" data-a="admoff;line:qual">看品質</button></div></div><div class="ab">${go}</div>`;
    }
    return H + `<div class="as">${s}</div><div class="ap">${p}</div>`;
  }
  /* 每一項選了之後會怎樣，都用現在的工廠算 */
  function effect(t, s) {
    const G = g(), [h, o] = s[t], L = G.objs.filter(q => q.t !== t), add = Q && Q.add.find(a => a[0] === t && !a[1]), H = h ? [add && add[3] ? { id: -7, ...add[3] } : G.objs.find(q => q.t === t && q.f !== 8)].filter(q => q && q.t) : [], d = Adm.dist(L.concat(H, o ? [{ t, f: 8 }] : []), t, 0), m = near(d), a = EQ[t].w * EQ[t].h * 4;
    if (!h && !o) return t === 'wc' ? ['至少要有一處', 'lo'] : t === 'cant' ? ['員工要自己出去買飯，下午比較沒精神', 'lo'] : ['沒有地方休息，疲勞會累積得比較快', 'lo'];
    if (h && !H.length) return ['廠房裡沒有位置放', 'lo']; const w = `來回約 ${mins(m)} 分鐘`;
    if (t === 'cant') return h ? [`${w}，占廠房 ${a} 平方公尺`, ''] : [`${w}，廠房不用留 ${a} 平方公尺給食堂`, 'ga'];
    if (t === 'wc') return m > 1.5 ? [`${w}，每人一天三次，機台少做 ${mins(Math.round((d - 20) / 10 * 2) / 2 || .5)} 分鐘`, 'am'] : [`${w}，機台很快就有人回來顧`, 'ga'];
    return d < 22 ? [`${w}，休息最有效`, 'ga'] : d > 60 ? [`${w}，休息時間被走路用掉，疲勞消得慢`, 'lo'] : [`${w}，15 分鐘裡真正休息 ${mins(15 - m)} 分鐘`, 'am'];
  }
  function where() {
    const G = g(), n = Adm.now(G); if (!sel) sel = JSON.parse(JSON.stringify(n)); const same = JSON.stringify(sel) === JSON.stringify(n); Q = same ? { c: 0, add: [], cut: [], bad: '' } : Adm.quote(G, sel); const N = { cant: [9.3, 10.6, 1.9], wc: [1.2, 10.8, 1.9], brk: [1.4, 1.4, 2.2] };
    const s = pic('of1_' + key(sel), '行政樓一樓剖開的樣子') + tag(pr(8.6, 1.6, 1.6), '大廳', '#EFF2F0') + Adm.T.filter(t => sel[t][1]).map(t => tag(pr(...N[t]), EQ[t].n === '休息室' ? '休息區' : EQ[t].n, { cant: '#F4A622', wc: '#62CFB6', brk: '#7FBBFF' }[t])).join('');
    const rows = Adm.T.map(t => { const e = effect(t, sel); return `<div class="awr"><div><strong>${t === 'brk' ? '休息區' : EQ[t].n}</strong>${['廠房', '行政樓'].map((q, i) => `<button class="${sel[t][i] ? 'on' : ''}" aria-pressed="${!!sel[t][i]}" data-a="admt:${t}:${i}">${q}</button>`).join('')}</div><small class="${e[1]}">${e[0]}</small></div>`; }).join('');
    const d = Adm.dist(G.objs, 'brk', 0), k = Sim.brkF ? (Adm.wcLoss() * 100) : 0, nt = `行政樓 1 樓放得下 ${Math.floor(Adm.room(G))} 平方公尺，現在選了 ${Adm.T.reduce((s, t) => s + (sel[t][1] ? Adm.M2[t] : 0), 0)}。${same ? (k > .05 ? `上廁所走的路，讓全廠每天少做約 ${(k).toFixed(1)}%。` : '廁所夠近，不影響產量。') : Q.c > 0 ? `這次要付 ${wan(Q.c)}元。` : Q.c < 0 ? `拆掉的設備可以拿回 ${wan(-Q.c)}元。` : '開工前搬動都免費。'}`;
    return top('員工設施放哪裡', '每一項都可以選廠房或行政樓，也可以兩邊都放', from ? 'admoff' : 'admf:1') + `<div class="as">${s}</div><div class="ap">${rows}<div class="calc" style="margin:4px 0 10px"><small>算給你看</small>${nt}</div>${Q.bad ? `<p class="lo" style="font-size:14px;font-weight:600;margin:0 0 9px">${Q.bad}</p>` : ''}<button class="btn" data-a="admok" ${same || Q.bad ? 'disabled' : ''}>${same ? '現在就是這樣放' : '照這樣放'}</button></div>`;
  }
  function moving() {
    const G = g(), P = Adm.plan(G), r = (n, d, v, c) => `<div class="row"><span><strong>${n}</strong><br><small>${d}</small></span><b class="${c}" style="flex:none;font-size:15px">${v}</b></div>`, n = Adm.now(G), in_ = ['cant', 'brk'].filter(t => n[t][0]).map(t => t === 'brk' ? '休息區' : '食堂').join('、');
    const L = [P.nw ? r('行政樓', `送一棟 ${P.nw.w * 4} × ${P.nw.h * 4} 公尺的，放在廠房附近的空地`, '免費蓋', 'ga') : '', P.l.length ? r('辦公室', P.m2 ? `從廠房搬到行政樓 2 樓，空出 ${P.m2} 平方公尺` : '從廠房二樓搬到行政樓 2 樓', '免費搬', 'ga') : r('行政部門', '業務、管理和採購都有自己的座位', '新增', 'ga'), r('廁所', '行政樓 1 樓附一間。離產線遠的話，可以再加一間在廠房', '免費', 'ga'), in_ ? r(in_, '先留在廠房，你想搬再搬', '不動', 'mu') : '', r('維修部、醫護室', '要靠近機台，留在廠房', '不動', 'mu')].join('');
    return top('行政部門搬進行政樓', '你原本的工廠，進度和錢都不會變', 'admlater') + `<div class="as">${pic('of3', '行政樓三樓剖開的樣子')}${tag(pr(2.9, 10.2, 2.6), '老闆辦公室', '#F4A622')}${tag(pr(9.6, 9.4, 2.5), '生產計畫', '#62CFB6')}${tag(pr(2.2, 2.6, 2.7), '品質文件', '#7FBBFF')}${tag(pr(9.3, 2.4, 2.4), '大會議室', '#EFF2F0')}</div><div class="ap"><h3>這次會改變什麼</h3><div class="li">${L}</div>${P.none ? '<p class="lo" style="font-size:14px;margin:4px 0 9px">土地上沒有空位蓋行政樓。先到戶外廠區挪出 8 × 8 公尺，再回來搬。</p>' : ''}<div class="g2 ab"><button class="b2" data-a="admlater">之後再搬</button>${P.none ? '<button class="btn" data-a="admoff;yard">去戶外廠區</button>' : '<button class="btn" data-a="admmove">照這樣搬</button>'}</div></div>`;
  }
  function seat() {
    const G = g(), a = G.adm, cap = Adm.cap(G), left = cap - a.d.reduce((s, v) => s + v, 0); show(`${head('排座位', 'ppl')}<div class="st" style="margin-top:4px"><div class="pn li"><div class="row"><span class="mu">還能分配</span><b>${left} 個座位</b></div>${D.map((d, i) => `<div class="row"><span><strong>${d[1]}</strong><br><small>現在 ${Adm.have(d[0])} 人</small></span><span style="display:flex;align-items:center;gap:10px"><button class="sq" data-a="admsn:${i}:-1" ${a.d[i] < 1 ? 'disabled' : ''} aria-label="減少">−</button><b style="font-size:20px;min-width:28px;text-align:center">${a.d[i]}</b><button class="sq" data-a="admsn:${i}:1" ${left < 1 ? 'disabled' : ''} aria-label="增加">+</button></span></div>`).join('')}</div><small>一個人要一張桌子。沒座位的人只剩一半效率。${left < 1 ? '座位用完了，把行政樓蓋大，每 9 平方公尺多一個。' : ''}</small><button class="btn" data-a="close;admre">排好了</button></div>`, 'seat');
  }
  function render() { if (!on) return; const y = el.scrollTop; el.innerHTML = `<div>${view === 'mv' ? moving() : view === 'wh' ? where() : floors()}</div>`; el.scrollTop = y; paint(); }
  function open(v = 'fl', f) { const G = g(); el = document.getElementById('adm'); if (!Adm.on(G)) v = 'mv'; U.pause(); on = true; view = v; from = v === 'wh'; sel = null; if (f) fl = +f; el.hidden = false; el.scrollTop = 0; render(); }
  function close() { if (!on) return; on = false; el.hidden = true; el.innerHTML = ''; }
  const ACT = {
    adm: f => open('fl', f), admback: () => { close(); U.back(); }, admoff: () => { close(); U.back(); }, admf: f => { fl = +f; view = 'fl'; sel = null; from = 0; render(); }, admw: () => { if (on) { view = 'wh'; sel = null; el.scrollTop = 0; render(); } else open('wh'); }, admre: render,
    admt: (t, i) => { sel[t][+i] ^= 1; render(); }, admok: () => { if (!Q || Q.bad) return; const G = g(), hall = Q.add.some(a => !a[1]); Adm.apply(G, Q); U.moved(); toast('good', '搬好了' + (hall ? '。想換位置，到「調整佈局」拖曳' : '')); sel = null; render(); },
    admmove: () => { if (!Adm.move(g())) return render(); U.moved(); toast('good', '行政部門搬好了'); view = 'fl'; fl = 2; render(); }, admlater: () => { g().admL = 1; close(); U.back(); }, admseat: seat, admsn: (i, d) => { const a = g().adm; a.d[+i] = Math.max(0, a.d[+i] + +d); seat(); render(); }, admwalk: f => { close(); U.walk(+f); }
  };
  /* 巡視時這一層有誰、有哪些設施 */
  const crowd = n => { const G = g(), l = [], C = ['#C9D3DC', '#DAD6CC', '#B7C5CF'], who = (p, x, y, a, s, f, h) => l.push({ p, x, y, an: a * Math.PI / 180, m: '@' + (p.role === 'mgr' ? 'g1' : ['m1', 'm2', 'f1'][p.v % 3]) , act: s ? (p.id % 3 === 1 ? 'call' : 'type') : 'idle', h, c: p.role === 'mgr' ? null : p.role === 'cook' ? ['#F2F2EE', '#E4E4DE'] : [C[p.id % 3 < 0 ? 0 : p.id % 3], '#2B3138'] });
    if (n === 2) sit().forEach((p, i) => { if (!p) return; const q = SX(i); who(p, q[0] + (q[2] ? .74 : -.74), q[1], q[2], 1, 0, 1.5); }); if (n === 1) { who({ id: -1, n: '接待人員', role: 'npc', v: 2 }, 5.8, 5.25, -90, 0, 8, 1.95); if (Adm.up(G, 'cant')) { const c = G.staff.find(p => p.role === 'cook' && Sim.here(p)); if (c) who(c, 6.4, 10.25, 90, 0, 0, 1.95); } } return l; };
  const fac = () => { const G = g(); return { c: Adm.up(G, 'cant'), w: Adm.up(G, 'wc'), b: Adm.up(G, 'brk') }; };
  return { open, close, render, sit, crowd, fac, ACT, get on() { return on; } };
};
const OF2 = [[0,0,71,76,184,478],[73,0,75,83,277,514],[150,0,63,58,236,422],[215,0,66,68,340,478],[283,0,73,97,359,313],[358,0,97,84,430,346],[457,0,66,59,410,254],[525,0,66,68,515,310],[593,0,86,99,526,395],[681,0,120,91,609,430],[803,0,73,60,581,337],[878,0,94,117,695,395],[0,119,83,72,352,561],[85,119,95,90,459,597],[182,119,75,60,406,504],[259,119,98,118,519,561]];
