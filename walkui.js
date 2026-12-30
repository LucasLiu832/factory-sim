'use strict';
/* 巡視模式的介面：搖桿、靠近時的說明、員工講的話 */
const WalkUI = U => {
  const { ic, nf, esc, toast } = U, $ = i => document.getElementById(i); let el = null, near = null, busy = false;
  /* 員工說的話都來自他現在的狀況，不是隨機台詞 */
  function talk(p, a) {
    const G = Sim.G, o = p.at && G.objs.find(o => o.id === p.at), st = o && EQ[o.t].st, cap = Sim.caps(), nk = Sim.neck(), r = Sim.rate(), L = [], up = st > 0 ? G.wip[st - 1] : 0, add = (w, s) => L.push([w, s]);
    if (p.slack) add(9, '剛剛休息一下，馬上回去做。'); if (p.role === 'tech') { const d = G.objs.find(o => o.down > 0); d ? add(8, EQ[d.t].n + '在修，大約還要 ' + Math.ceil(d.down) + ' 小時。') : add(3, '目前沒有機台停機。我在巡機況，太低的建議先保養。'); const w = G.objs.filter(o => EQ[o.t].st !== undefined && o.cond < 55); if (w.length) add(6, `有 ${w.length} 台機況不到 55，再拖下去容易故障。`); }
    if (p.fa > 55) add(8, '最近太累了，手會慢，也比較容易做錯。'); else if (p.fa > 38) add(4, '今天有點累，中間能多休息一下會好很多。');
    if (o && o.down > 0) add(9, `這台${o.why || '停機'}了，我先等維修。大概還要 ${Math.ceil(o.down)} 小時。`);
    if (o && st === nk && !(o.down > 0)) add(5, `這一站是全廠最慢的，我這裡停一小時，整條線就少做一小時。`);
    if (st > 0 && up < 1 && !(o.down > 0)) add(7, `前一站的東西還沒來，我在等料。`); if (st > 0 && up > r * .8 && up > 60) add(5, `前面堆了 ${nf(up)} 件等我做，消化不完。`);
    if (st === 0 && G.raw < r * 1.5) add(8, `${W.raw || '原料'}只剩 ${nf(G.raw)} 件份，再不進貨就要停了。`);
    if (p.role === 'qa') add(4, G.rep && G.rep.length ? `我這裡會把不良品攔下來。漏掉的會到客戶手上，賠得更多。` : '每一批都有抽檢，有問題會先隔離。');
    if (p.role === 'logi') { const T = Sim.trans(); add(5, T.max < Math.min(...cap) ? '搬運的路太遠，我一趟一趟跑不完。機台排近一點會差很多。' : '現在搬得過來，走道留寬一點就更順。'); }
    if (p.role === 'mgr') add(6, `現在最慢的是${STAGES[nk].n}，一天大約 ${nf(cap[nk])} 件。先改善這一站最有效。`); if (p.role === 'cook') add(6, '今天的菜都備好了，中午大家可以吃熱的。'); if (p.role === 'nurse') add(6, '急救箱和用品都有補。有人不舒服，先送來我這裡。');
    if (p.mo < 45) add(7, '最近覺得做得不太開心。有在考慮要不要換工作。'); if (p.mo > 84) add(3, '這裡氣氛不錯，同事都很好相處。'); if (G.set.ot && p.ot > 30) add(6, `這個月已經加班 ${p.ot} 小時了，家裡有點顧不到。`); if ((p.days || 0) < 10) { if (o) add(6, '我剛來沒幾天，還在熟悉這台機器。'); else if (p.role !== 'mgr') add(4, '我剛來沒幾天，還在認識環境。'); }
    if (!L.length) add(1, o ? `${EQ[o.t].n}目前正常，照進度在做。` : '現在沒有分配到機台，我先整理環境。'); L.sort((a, b) => b[0] - a[0]); const n = L.filter(x => x[0] >= L[0][0] - 2); return n[(p.id + G.day) % n.length][1];
  }
  const title = p => HR.title(p);
  function card() {
    const c = el.querySelector('.wc'), b = el.querySelector('.wb'); if (!near) { c.hidden = true; b.hidden = true; return; }
    if (near.p) { const p = Sim.byId(near.p.id); if (!p) { near = null; return card(); } b.hidden = false; b.innerHTML = `<b>${esc(title(p))}</b><p>${talk(p, near.a)}</p>`; c.hidden = false; c.innerHTML = `<div class="row"><strong>${esc(p.n)}</strong><span class="${p.mo < 45 ? 'lo' : 'ga'}">士氣 ${Math.round(p.mo)}</span></div><div class="row"><small>${esc(title(p))}</small><small>疲勞 ${Math.round(p.fa)}</small></div><button class="btn" data-a="who:${p.id}">看員工</button>`; }
    else { b.hidden = true; const o = near.o, e = EQ[o.t], m = Sim.isM(o), d = o.down > 0, no = m && !(o.ops || []).length && e.ops.length, s = !m ? '' : d ? o.why || '停機' : no ? '沒有人操作' : o._run ? '運轉中' : '待機'; c.hidden = false; c.innerHTML = `<div class="row"><strong>${e.n}</strong>${m && Sim.upCost ? `<b class="am">${o.lv || 1} 級</b>` : ''}</div>${m ? `<div class="row"><small>${e.cap ? '一天 ' + nf(Sim.machCap(o)) + ' 件' : '機況 ' + Math.round(o.cond)}</small><small class="${d || no ? 'lo' : 'ga'}">${s}</small></div>` : ''}<div class="${m && (o.ops || []).length ? 'g2' : ''}"><button class="btn" data-a="mach:${o.id}">看設備</button>${m && (o.ops || []).length ? `<button class="b2" data-a="who:${o.ops[0]}">問員工</button>` : ''}</div>`; }
  }
  const at = q => { const b = el && el.querySelector('.wb'); if (!b || b.hidden) return; if (!q) { b.style.opacity = 0; return; } b.style.opacity = 1; const w = Math.min(280, innerWidth - 32), x = Math.max(16, Math.min(innerWidth - w - 16, q[0] - w / 2)), y = Math.max(96, Math.min(innerHeight - 400, q[1] - b.offsetHeight - 14)); b.style.transform = `translate(${x}px,${y}px)`; };
  function head() { const G = Sim.G; if (!el) return; const s = U.speed(); el.querySelector('.wt').innerHTML = `<button data-a="walkoff" class="wp">${ic('back', 20)}離開巡視</button><div class="wp"><span>${HR.clock(G.hour, G.set)}</span><button data-a="walkrun" aria-label="${s ? '暫停' : '開始'}">${ic(s ? 'pause' : 'play', 20)}</button></div>`; }
  async function open() {
    if (busy || Walk.on) return; busy = true; el = $('walk'); el.hidden = false; el.classList.add('ld'); el.querySelector('.wl').innerHTML = '<p>正在走進廠房…</p><div class="bar"><i></i></div>'; near = null; card();
    const on = n => { near = n; card(); }; on.pos = at;
    try { await Walk.open($('wcv'), k => { const i = el.querySelector('.wl i'); if (i) i.style.width = Math.min(100, k * 100) + '%'; }, on, k => { if (k.p) U.who(k.p.id); else U.mach(k.o.id); }); el.classList.remove('ld'); head(); el.querySelector('.wh').classList.remove('off'); setTimeout(() => el && el.querySelector('.wh').classList.add('off'), 6000); }
    catch (e) { console.log(e); el.hidden = true; toast('bad', '這支裝置目前無法開啟巡視'); } busy = false;
  }
  function close() { if (!Walk.on) return; Walk.close(); $('walk').hidden = true; near = null; }
  let ht = 0; function frame(dt, n) { Walk.step(dt); if (Walk.lost) { close(); toast('warn', '巡視畫面中斷了，請再進去一次'); return; } Walk.draw(); if (n - ht > 700) { ht = n; head(); card(); Walk.fresh(); } }
  return { open, close, frame, head, talk, ACT: { walk: open, walkoff: () => { close(); U.render(); }, walkrun: () => { U.toggle(); head(); } } };
};
