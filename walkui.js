'use strict';
/* 巡視模式的介面：搖桿、靠近時的說明、員工講的話 */
const WalkUI = U => {
  const { ic, nf, esc, toast } = U, $ = i => document.getElementById(i); let el = null, near = null, busy = false, goc = 0, seenOut = 0, bq = '', rest = 0;
  /* 員工說的話都來自他現在的狀況，不是隨機台詞 */
  function talk(p, a) {
    if (p.role === 'sec') { const d = Fac.guard(); return d.sl ? d.dy > 5 ? `老闆…不好意思，我連續站了 ${d.dy} 天，今天第 ${d.hr} 個小時，有點撐不住。` : '抱歉，剛才在回家裡的訊息，我馬上看著大門。' : d.w ? '早上有在看車牌，不過我已經站很久了，能不能排人換班？' : `車輛都有登記。${Yard.F.tk ? '貨車來的時候我先帶去碼頭。' : ''}`; }
    if (p.role === 'drv') return a && a.dk && a.dk.t === 'din' ? `${W.raw || '原料'}送到了，等倉庫卸完我就走。` : '等倉庫把貨裝好，今天要跑兩趟。'; if (p.role === 'dorm') return ['晚上住這裡，走路五分鐘就能上班。', '我是下一班的，先休息一下。', '宿舍很乾淨，就是熱水要排隊。'][-p.id % 3];
    const G = Sim.G, o = p.at && G.objs.find(o => o.id === p.at), st = o && EQ[o.t].st, cap = Sim.caps(), nk = Sim.neck(), r = Sim.rate(), L = [], up = st > 0 ? G.wip[st - 1] : 0, add = (w, s) => L.push([w, s]);
    if (p.slack) add(9, '剛剛休息一下，馬上回去做。'); if (p.role === 'tech') { const d = G.objs.find(o => o.down > 0); d ? add(8, EQ[d.t].n + '在修，大約還要 ' + Math.ceil(d.down) + ' 小時。') : add(3, '目前沒有機台停機。我在巡機況，太低的建議先保養。'); const w = G.objs.filter(o => EQ[o.t].st !== undefined && o.cond < 55); if (w.length) add(6, `有 ${w.length} 台機況不到 55，再拖下去容易故障。`); }
    if (p.fa > 55) add(8, '最近太累了，手會慢，也比較容易做錯。'); else if (p.fa > 38) add(4, '今天有點累，中間能多休息一下會好很多。');
    if (o && o.down > 0) add(9, `這台${o.why || '停機'}了，我先等維修。大概還要 ${Math.ceil(o.down)} 小時。`);
    if (o && st === nk && !(o.down > 0)) add(5, `這一站是全廠最慢的，我這裡停一小時，整條線就少做一小時。`);
    if (st > 0 && up < 1 && !(o.down > 0)) add(7, `前一站的東西還沒來，我在等料。`); if (st > 0 && up > r * .8 && up > 60) add(5, `前面堆了 ${nf(up)} 件等我做，消化不完。`);
    if (st === 0 && G.raw < r * 1.5) add(8, `${W.raw || '原料'}只剩 ${nf(G.raw)} 件份，再不進貨就要停了。`);
    if (p.role === 'qa') add(4, G.rep && G.rep.length ? `我這裡會把不良品攔下來。漏掉的會到客戶手上，賠得更多。` : '每一批都有抽檢，有問題會先隔離。');
    if (p.role === 'logi') { const T = Sim.trans(); add(5, T.max < Math.min(...cap) ? '搬運的路太遠，我一趟一趟跑不完。機台排近一點會差很多。' : '現在搬得過來，走道留寬一點就更順。'); }
    if (p.role === 'clean') { const v = Math.round(G.cl.v); add(6, v > 80 ? '今天掃得差不多了，地上很乾淨。' : Ops.crew().length < Ops.need() ? `廠這麼大，只有我們 ${Ops.crew().length} 個人，掃不完。` : '我照順序掃，先掃走道，再掃機台旁邊。'); } if (p.role === 'mgr') add(6, `現在最慢的是${STAGES[nk].n}，一天大約 ${nf(cap[nk])} 件。先改善這一站最有效。`); if (p.role === 'cook') add(6, '今天的菜都備好了，中午大家可以吃熱的。'); if (p.role === 'nurse') add(6, '急救箱和用品都有補。有人不舒服，先送來我這裡。');
    if (p.role === 'npc') return G.offers.length ? `有 ${G.offers.length} 位客戶在等報價，業務部在 2 樓。` : '早安。業務、人事和採購在 2 樓，你的辦公室在 3 樓。';
    if (p.role === 'sales') { const o = G.offers[0], bl = Sim.backlog(), lt = G.orders.filter(o => Sim.now() > o.due).length; if (Adm.have('sales') > Adm.desk('sales')) add(8, '我們有人沒有座位，要輪流用電腦，報價變慢了。'); if (lt) add(9, `有 ${lt} 張訂單遲交，客戶一直打來問。`); if (o) add(8, `${CLIENTS[o.c].n}想訂 ${nf(o.q)} ${W.unit}，${o.lead} 天內要出貨。產線趕得出來嗎？`); add(4, bl > 0 ? `手上還有 ${nf(bl)} ${W.unit}沒交，我在跟客戶對出貨日期。` : '最近沒有新訂單，我在打電話找客戶。'); }
    if (p.role === 'buy') { const S = Sim.sups()[G.set.sup || 0], d = G.raw / Math.max(1, r); if (d < 2) add(9, `${W.raw}只夠用 ${d.toFixed(1)} 天，要趕快下單。`); if (G.alu > 1.06) add(7, `${W.raw}最近漲了 ${Math.round((G.alu - 1) * 100)}%，我在找別家比價。`); add(4, `我正在跟${S.n}談價格，現在材料便宜了 ${((1 - Adm.buyK()) * 100).toFixed(1)}%。`); }
    if (p.role === 'adm') { const n = Wel.need().reduce((s, x) => s + x.miss, 0), b = G.box.filter(b => b.st === 'open').length; if (b) add(8, `意見信箱有 ${b} 封還沒回，大家在等。`); if (n) add(7, `現場還缺 ${n} 個人，我這裡有履歷可以看。`); add(4, G.m.quit ? `這個月走了 ${G.m.quit} 個人，我在了解原因。` : '這個月沒有人離職。薪水月底會準時發。'); }
    if (p.mo < 45) add(7, '最近覺得做得不太開心。有在考慮要不要換工作。'); if (p.mo > 84) add(3, '這裡氣氛不錯，同事都很好相處。'); if (G.set.ot && p.ot > 30) add(6, `這個月已經加班 ${p.ot} 小時了，家裡有點顧不到。`); if ((p.days || 0) < 10) { if (o) add(6, '我剛來沒幾天，還在熟悉這台機器。'); else if (p.role !== 'mgr') add(4, '我剛來沒幾天，還在認識環境。'); }
    if (!L.length) add(1, HR.desk(p.role) ? '今天的事都有照進度做。' : o ? `${EQ[o.t].n}目前正常，照進度在做。` : '現在沒有分配到機台，我先整理環境。'); L.sort((a, b) => b[0] - a[0]); const n = L.filter(x => x[0] >= L[0][0] - 2); return n[(p.id + G.day) % n.length][1];
  }
  const title = p => Crew.on(Sim.G) ? Org.title(p) : HR.title(p);
  /* 遇到廠長：打招呼，再問他四件事 */
  const boss = a => {
    const G = Sim.G, h = G.hour, hi = h < 11 ? '早' : h < 18 ? '好' : '晚上好', A = View.chief(), s = bq || (A && A.fol ? '老闆，我跟著你看。看到什麼你直接跟我說。' : a.mgr ? `老闆${hi}，我剛從廠房走過來。` : a.last && a.next && a.now ? `老闆${hi}，我剛看完${a.last}，現在看${a.now}，等一下去${a.next}。` : `老闆${hi}，我正要開始巡第一站。`), f = A && A.fol;
    return `<strong class="wq">「${s}」</strong><div class="g2 wb4"><button class="b2" data-a="bq:prob">今天有什麼問題</button><button class="b2" data-a="bq:fol">${f ? '你先去忙，不用跟' : '請你跟我一起看'}</button><button class="b2" data-a="bq:good">誰最近表現好</button><button class="b2" data-a="bq:bye">沒事，你忙</button></div>`;
  };
  function ask(k) {
    const G = Sim.G, A = View.chief(); if (k === 'prob') { const L = Ops.scan(), c = {}; for (const i of L) c[i.k] = (c[i.k] || 0) + 1; const lt = G.orders.filter(o => Sim.now() > o.due).length, t = []; if (lt) t.push(`有 ${lt} 張訂單遲交`); if (c.down) t.push(`${c.down} 台機台停著，沒有人修`); if (c.lack) t.push(`${c.lack} 台沒有人操作`); if (c.slack) t.push(`有 ${c.slack} 個人不專心`); if (c.lamp || c.leak) t.push(`${(c.lamp || 0) + (c.leak || 0)} 個地方要廠務課去修`); if (c.fire) t.push('有貨擋住逃生的門'); if (c.trash) t.push('地上有垃圾'); bq = t.length ? '今天' + t.slice(0, 3).join('，') + (Mg.late() ? '。最急的是趕訂單。' : '。我會照順序處理。') : `目前都順利。最慢的是${STAGES[Sim.neck()].n}，我會多看這一站。`; }
    if (k === 'good') { const l = G.staff.filter(p => p.role !== 'mgr' && !HR.desk(p.role) && (p.days || 0) > 5 && p.st === 'ok').sort((a, b) => b.sk * (60 + b.mo) - a.sk * (60 + a.mo)), p = l[0]; bq = p ? `${HR.title(p)}${p.n}最穩，熟練度 ${Math.round(p.sk * 100)}，士氣 ${Math.round(p.mo)}。${!p.rk ? '可以考慮讓他帶班。' : '他帶的人也比較少出錯。'}` : '大家都剛來，再觀察幾天。'; }
    if (k === 'fol') { if (A) { A.fol = A.fol ? 0 : 1; A.wait = 1; } bq = ''; if (A && A.fol) toast('good', '廠長會跟著你走'); } if (k === 'bye') { bq = ''; if (A) { A.fol = 0; A.wait = 1; A.stay = 0; } rest = performance.now() + 15000; near = null; } card();
  }
  /* 戶外可以走到哪裡 */
  const goCard = () => { const o = Walk.outside; return `<div class="row"><strong>${o ? '戶外可以走到哪裡' : '要去哪裡看'}</strong><button class="wcx" data-a="wgo" aria-label="關閉">${ic('x', 18)}</button></div><div class="g2 wb4">${(o || Walk.fl || Walk.room ? [['hall', '回廠房裡面']] : []).concat(YW.places().filter(([k]) => k !== 'off')).concat(Adm.on(Sim.G) ? [['off', '行政樓']] : []).map(([k, n]) => `<button class="b2" data-a="wto:${k}">${n}</button>`).join('')}</div><small style="display:block;margin-top:7px">點一下就走過去，也可以自己慢慢走。</small>`; };
  async function to(k) { goc = 0; near = null; bq = ''; if (k === 'hall') { if (Walk.outside) { if (!Walk.inHall()) Walk.hall(); } else Walk.hall(); } else if (k === 'off') return office(1); else if (!Walk.out(k)) toast('warn', '那裡現在走不過去'); if (Walk.outside) seenOut = 1; head(); card(); }
  let ch = ''; const put = h => { const c = el.querySelector('.wc'); c.hidden = false; if (ch !== h || !c.firstChild) { c.innerHTML = h; ch = h; } };
  function card() {
    const c = el.querySelector('.wc'), b = el.querySelector('.wb'), wc = Walk.on && !Walk.fl && Walk.room !== 'm' ? U.ops().wcard() : ''; c.className = 'wc'; if (goc) { b.hidden = true; c.classList.add('w2'); return put(goCard()); }
    if (near && near.p && (near.p.role === 'mgr' || near.a.mgr) && !Walk.fl && performance.now() > rest && !U.ops().busy) { b.hidden = true; c.classList.add('w2'); return put(boss(near.a)); } if (!near || !near.p || near.p.role !== 'mgr') bq = '';
    if (wc) { if (near && near.p && near.p.id > 0 && Sim.byId(near.p.id)) { b.hidden = false; b.innerHTML = `<b>${esc(title(near.p))}</b><p>${talk(near.p, near.a)}</p>`; } else b.hidden = true; c.classList.add('w2'); return put(wc); } ch = ''; if (!near) { c.hidden = true; b.hidden = true; return; }
    if (near.k) { b.hidden = true; c.hidden = false; c.innerHTML = spot(near.k); return; }
    if (near.p && near.p.id < 0) { b.hidden = false; b.innerHTML = `<b>${near.p.role === 'sec' ? '守衛 ' : ''}${near.p.n}</b><p>${talk(near.p, near.a)}</p>`; c.hidden = true; return; }
    if (near.p) { const p = Sim.byId(near.p.id); if (!p) { near = null; return card(); } b.hidden = false; b.innerHTML = `<b>${esc(title(p))}</b><p>${talk(p, near.a)}</p>`; c.hidden = false; c.innerHTML = `<div class="row"><strong>${esc(p.n)}</strong><span class="${p.mo < 45 ? 'lo' : 'ga'}">士氣 ${Math.round(p.mo)}</span></div><div class="row"><small>${esc(title(p))}</small><small>疲勞 ${Math.round(p.fa)}</small></div><button class="btn" data-a="who:${p.id}">看員工</button>`; }
    else { b.hidden = true; const o = near.o, e = EQ[o.t], m = Sim.isM(o), d = o.down > 0, no = m && !(o.ops || []).length && e.ops.length, s = !m ? '' : d ? o.why || '停機' : no ? '沒有人操作' : o._run ? '運轉中' : '待機'; c.hidden = false; c.innerHTML = `<div class="row"><strong>${e.n}</strong>${m && Sim.upCost ? `<b class="am">${o.lv || 1} 級</b>` : ''}</div>${m ? `<div class="row"><small>${e.cap ? '一天 ' + nf(Sim.machCap(o)) + ' 件' : '機況 ' + Math.round(o.cond)}</small><small class="${d || no ? 'lo' : 'ga'}">${s}</small></div>` : ''}<div class="${m && (o.ops || []).length ? 'g2' : ''}"><button class="btn" data-a="mach:${o.id}">看設備</button>${m && (o.ops || []).length ? `<button class="b2" data-a="who:${o.ops[0]}">問員工</button>` : ''}</div>`; }
  }
  /* 走到定點時的卡片 */
  const spot = k => {
    const G = Sim.G, f = Walk.fl, T = (n, s, h) => `<strong>${n}</strong><small style="display:block">${s}</small>${h || ''}`, go = (t, a) => `<button class="btn" data-a="${a}">${t}</button>`, mn = t => { const v = Math.max(.5, Math.round(Adm.min(Adm.dist(G.objs, t, 0)) * 2) / 2); return '從產線走過來，來回約 ' + v + ' 分鐘'; };
    if (k === 'core') return T('樓梯和電梯', '要去哪裡？', `<div class="g2">${[1, 2, 3].filter(i => i !== f).map(i => `<button class="b2" data-a="walkfl:${i}">${i} 樓</button>`).join('')}</div>${go(adj() ? '從門走進廠房' : '走去廠房', 'walkhall')}`);
    if (k === 'door') return T('往廠房的門', adj() ? '門後面就是廠房' : '出去走一小段路就到廠房', go('走進廠房', 'walkhall')); if (k === 'in') return T('行政樓的門', '後面是接待大廳', Adm.on(G) ? go('走進行政樓', 'walkfl:1') : '');
    if (k === 'yoff') return T('行政樓', '裡面是接待大廳', Adm.on(G) ? go('走進行政樓', 'walkfl:1') : ''); if (k === 'cant') return T('食堂', mn('cant')); if (k === 'wc') return T('廁所', mn('wc')); if (k === 'brk') return T('休息區', mn('brk')); if (k === 'boss') return T('老闆辦公室', esc(Corp.P.boss) + '，這是你的位子', go('看報表', 'walkoff;tab:fin'));
    if (k === 'plan') return T('生產計畫', '現在最慢的是' + STAGES[Sim.neck()].n, go('看產能', 'walkoff;line:flow')); if (k === 'docs') return T('品質文件', '良率 ' + ((1 - Sim.defect()) * 100).toFixed(1) + '%', go('看品質', 'walkoff;line:qual')); if (k === 'mgrm') return T('主管室', '部長、課長談事情和看報表的地方'); if (k === 'conf') return T('大會議室', '每月檢討和客戶簡報都在這裡'); return T('會議室', '業務和客戶談訂單的地方');
  };
  const adj = () => (Yard.F.ports || []).some(p => p.t === 'off'), FN = ['', '接待大廳', '辦公室', '主管樓層'];
  async function office(n) { near = null; goc = 0; card(); await Walk.office(n, U.adm().fac(), U.adm().crowd(n)); head(); near = null; card(); }
  const at = q => { const b = el && el.querySelector('.wb'); if (!b || b.hidden) return; if (!q) { b.style.opacity = 0; return; } b.style.opacity = 1; const w = Math.min(280, innerWidth - 32), L = innerWidth > innerHeight, rc = L && !el.querySelector('.wc').hidden ? 350 : L && Walk.outside ? 156 : 16, x = Math.max(16, Math.min(innerWidth - w - rc, q[0] - w / 2)), y = L ? Math.max(62, Math.min(innerHeight - b.offsetHeight - 24, q[1] - b.offsetHeight - 14)) : Math.max(96, Math.min(innerHeight - 400, q[1] - b.offsetHeight - 14)); b.style.transform = `translate(${x}px,${y}px)`; };
  function head() { const G = Sim.G; if (!el) return; const s = U.speed(); const H_ = `<button data-a="walkoff" class="wp">${ic('back', 20)}離開巡視</button><button data-a="wgo" class="wp wgo">${ic('walk', 20)}去哪裡</button>${bossAt()}${Walk.fl ? `<div class="wp"><span>${Walk.fl} 樓　${FN[Walk.fl]}</span></div>` : `${Walk.room ? `<div class="wp"><span>${{ w: '原料倉庫', f: '成品倉庫', o: '戶外', m: '員工宿舍' }[Walk.room]}</span></div>` : ''}<div class="wp"><span>${HR.clock(G.hour, G.set, G.hf ? 30 : -30 * (G.lu || 0))}</span><button data-a="walkrun" aria-label="${s ? '暫停' : '開始'}">${ic(s ? 'pause' : 'play', 20)}</button></div>`}`; const wt_ = el.querySelector('.wt'); if (wt_._h !== H_) { wt_._h = H_; wt_.innerHTML = H_; } }
  /* 廠長現在在哪裡 */
  const bossAt = () => { const a = !Walk.fl && !Walk.room && View.chief(); return a && a.now ? `<button class="wp wbs" data-a="wface">廠長在${a.fol ? '你旁邊' : a.now + '旁'}</button>` : ''; };
  const recard = () => { if (el && Walk.on) { ch = ''; card(); } };
  let mt = 0; function mini(n) { const m = el.querySelector('.wmap'); const yq = Walk.yardAt(); if (!Walk.outside && !yq) { if (m) m.remove(); return; } if (n - mt < 160 && m) return; mt = n; const e = m || el.appendChild(Object.assign(document.createElement('div'), { className: 'wmap' })); e.innerHTML = YW.map(yq || Walk.cam); if (!seenOut && !yq) { seenOut = 1; goc = 1; card(); } }
  async function open(fl) { for (let i = 0; busy && i < 60; i++) await new Promise(r => setTimeout(r, 100)); /* 樓層圖還在畫就等它畫完 */ goc = 0; bq = ''; seenOut = 0; View.settle(); { const a = View.chief(); if (a) a.fol = 0; }
    if (busy || Walk.on) return; busy = true; el = $('walk'); el.hidden = false; el.classList.add('ld'); el.querySelector('.wl').innerHTML = '<p>正在走進' + (+fl ? '行政樓' : '廠房') + '…</p><div class="bar"><i></i></div>'; near = null; card();
    const on = n => { near = n; card(); }; on.pos = at; U.ops().enter(); Walk.lobby(() => { if (!Adm.offs(Sim.G).length) return null; let c = [], f = {}; try { f = U.adm().fac(); c = U.adm().crowd(1); } catch (e) { } return [f, c]; }, () => { near = null; card(); head(); }, () => Adm.on(Sim.G) ? office(1) : 0);
    try { await Walk.open($('wcv'), k => { const i = el.querySelector('.wl i'); if (i) i.style.width = Math.min(100, k * 100) + '%'; }, on, k => { if (k.p) k.p.id > 0 && U.who(k.p.id); else if (k.o) U.mach(k.o.id); }); if (+fl) await office(+fl); el.classList.remove('ld'); head(); el.querySelector('.wh').classList.remove('off'); setTimeout(() => el && el.querySelector('.wh').classList.add('off'), 6000); }
    catch (e) { console.log(e); el.hidden = true; toast('bad', '這支裝置目前無法開啟巡視'); } busy = false;
  }
  /* 立體旋轉：跟巡視共用同一個 3D 畫面，墊在廠房畫面底下 */
  async function orbOn() {
    if (busy || Walk.on || Walk.orb) return; busy = true; el = $('walk'); el.hidden = false; el.classList.add('ld'); el.querySelector('.wl').innerHTML = '<p>正在準備立體畫面…</p><div class="bar"><i></i></div>'; near = null; card(); let ok = 0;
    try { await Walk.open($('wcv'), k => { const i = el.querySelector('.wl i'); if (i) i.style.width = Math.min(100, k * 100) + '%'; }, () => { }, () => { }); const D = SITES[Sim.G.site], o = { x: D.w, y: D.h, a: -1.05, e: .82, d: 60 }; Walk.orbit(o); View.orb = o; View.home(Sim.G.site); el.classList.add('orb'); ok = 1; } catch (e) { console.log(e); el.hidden = true; toast('bad', '這支裝置目前無法開啟立體畫面'); } el.classList.remove('ld'); busy = false; return ok;
  }
  /* 排辦公室：進到某一層，從空中看 */
  async function ofIn(n, o) { orbOff(); if (busy || Walk.on) return; busy = true; el = $('walk'); el.hidden = false; el.classList.add('ld'); el.querySelector('.wl').innerHTML = '<p>正在準備辦公室…</p><div class="bar"><i></i></div>'; near = null; card(); let ok = 0; try { await Walk.open($('wcv'), k => { const i = el.querySelector('.wl i'); if (i) i.style.width = Math.min(100, k * 100) + '%'; }, () => { }, () => { }); await Walk.office(n, U.adm().fac(), U.adm().crowd(n)); Walk.orbit(o); el.classList.add('orb'); ok = 1; } catch (e) { console.log(e); el.hidden = true; toast('bad', '這支裝置目前無法開啟立體畫面'); } el.classList.remove('ld'); busy = false; return ok; }
  async function snap(n) { if (Walk.on || Walk.orb || busy) return null; const ok = await ofIn(n, (([a, b]) => ({ x: a / 2, y: b / 2, a: 2.18, e: .84, d: 25.5 * Math.max(.72, (a + b) / 24 * .96 + .04) }))(Ofc.sz(n))); if (!ok) return null; const r = Walk.snap(780, 630); orbOff(); return r; }
  function orbOff() { if (!Walk.orb) return; Walk.orbit(null); Walk.close(); View.orb = null; const e = $('walk'); e.classList.remove('orb'); e.hidden = true; }
  function orbFrame(dt) { Walk.orbStep(dt); if (Walk.lost) { orbOff(); toast('warn', '立體畫面中斷了，已回到原本的畫面'); U.render(); return; } Walk.draw(); View.draw(); }
  function close() { if (!Walk.on) return; { const m = el && el.querySelector('.wmap'); if (m) m.remove(); const a = View.chief(); if (a) a.fol = 0; } Walk.close(); $('walk').hidden = true; near = null; }
  /* 電腦：F 跟面前的人、機台或門互動，再按一次關掉視窗 */
  addEventListener('keydown', e => {
    if (!Walk.on || busy || e.repeat || e.code !== 'KeyF' || e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA/.test(e.target.tagName)) return; e.preventDefault();
    const m = $('modal'); if (m.className) { const x = m.querySelector('[data-a="close"]'); if (x) x.click(); return; } const c = el.querySelector('.wc'), b = !c.hidden && (c.querySelector('.btn') || c.querySelector('button')); if (b) b.click();
  });
  /* 廠長走到了：畫面慢慢轉過去，看得到他 */
  let tw = null; const face = (x, y) => { tw = { x, y, t: 1.4 }; }; function turn(dt) { if (!tw) return; const c = Walk.cam; let d = Math.atan2(tw.y - c.y, tw.x - c.x) - c.a; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) < .45 || (tw.t -= dt) < 0) { tw = null; return; } c.a += d * Math.min(1, dt * 4); }
  let ht = 0; function frame(dt, n) { turn(dt); Walk.step(dt); if (Walk.lost) { close(); toast('warn', Walk.look ? '巡視畫面中斷了，請再進去一次' : '這支手機跑不動細緻畫面，已改用簡單畫面，請再進去一次'); return; } Walk.draw(); U.ops().tick(n); mini(n); if (n - ht > 700) { ht = n; head(); card(); Walk.fresh(); } }
  return { face, recard, ofIn, snap, orbOn, orbOff, orbFrame, open, close, frame, head, talk, ACT: { wgo: () => { goc = goc ? 0 : 1; YW.build(); recard(); }, wto: to, bq: ask, wface: () => { const a = View.chief(), c = Walk.cam; if (!a) return; c.a = Math.atan2(a.y - c.y, a.x - c.x); c.p = 0; }, walk: () => { orbOff(); open(); }, walkfl: n => office(+n), walkhall: () => { Walk.hall(); near = null; card(); head(); }, walkoff: () => { close(); U.render(); }, walkrun: () => { U.toggle(); head(); } } };
};
