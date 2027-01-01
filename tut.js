'use strict';
/* 新手教學的引擎：每一步只亮一個地方，可以請它代按，隨時能停、下次接著學。關卡內容在 tutl.js */
const Tut = U => {
  const KEY = 'factory-tut', $ = i => document.getElementById(i), q = (s, r = document) => [...r.querySelectorAll(s)]; let el, st = { on: 0, m: 'f', l: 0, s: 0, df: {}, dh: {} }, L, cur = null, tm = 0, t0 = 0, seen = '', bad = 0, stuck = 0, keep = null, demo = 0, busy = 0, wrong = -1, went = 0, off = 1, asked = 0;
  try { st = { ...st, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { }
  const put = () => { if (demo) return; try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { } }, set = () => st.m === 'h' ? L.h : L.f, dn = () => demo ? {} : st.m === 'h' ? st.dh : st.df, val = v => typeof v === 'function' ? v() : v;
  const vis = e => { const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2; }, modal = () => { const m = $('modal'); return m && m.classList.contains('on') ? m : null; };
  /* 找要亮起來的東西；在別的分頁時先翻過去 */
  function find(s) {
    s = val(s); if (!s) return []; const N = s.nodeType, all = N ? [s] : q(s).filter(e => !el.contains(e)); let l = all.filter(vis); if (!l.length && all.length) { const c = all.map(e => e.closest('.wcl')).find(c => c && c.hidden), b = c && c.closest('#modal,#sheet,#haul,#start,#hud') && q('.pgr', c.closest('#modal,#sheet,#haul,#start,#hud'))[0]; if (b) { const n = b.children[2], p = b.children[0]; const v = [...c.parentNode.children].find(z => !z.hidden), back = v && c.compareDocumentPosition(v) & 4; for (let i = 0; i < 9 && c.isConnected && c.hidden; i++) (back ? p : n).click(); l = (N ? [s] : q(s)).filter(vis); } } return l;
  }
  const box = (l, p = 5) => { const r = l.map(e => e.getBoundingClientRect()), W = innerWidth, H = innerHeight; return [Math.max(3, Math.min(...r.map(r => r.left)) - p), Math.max(3, Math.min(...r.map(r => r.top)) - p), Math.min(W - 3, Math.max(...r.map(r => r.right)) + p), Math.min(H - 3, Math.max(...r.map(r => r.bottom)) + p)]; };
  function boot() { el = document.createElement('div'); el.id = 'tut'; el.hidden = true; document.body.append(el); L = TutL(U, api); el.addEventListener('click', tap); document.addEventListener('click', e => { if (!st.on || off || !cur || el.contains(e.target) || !cur.press) return; let hit = cur.els.some(x => x.contains(e.target)); if (!hit) { const l = find(cur.x.s); hit = (cur.x.all ? l : l.slice(-1)).some(x => x.contains(e.target)); } if (hit) { const k = st.l + ':' + st.s; setTimeout(() => { if (st.l + ':' + st.s === k && st.on && !cur?.x.ok) next(); }, 60); } }, true); addEventListener('resize', () => { seen = ''; }); }
  const loop = () => { clearInterval(tm); tm = setInterval(tick, 180); tick(); }, halt = () => { clearInterval(tm); tm = 0; off = 1; el.hidden = true; el.innerHTML = ''; cur = null; seen = ''; };
  function enter() { t0 = Date.now(); bad = 0; stuck = 0; wrong = -1; went = 0; seen = ''; const l = set()[st.l], x = l.s[st.s]; if (x.re && x.go) x.go(); if (x.on) x.on(); }
  function play(m, l, s = 0) { st.m = m; st.l = l; st.s = s; st.on = 1; off = 0; put(); el.hidden = false; const z = set()[l]; if (z.go) z.go(); enter(); loop(); }
  function next() {
    const l = set()[st.l]; if (l.s[st.s].off) l.s[st.s].off(); st.s++; if (st.s >= l.s.length) { dn()[st.l] = 1; if (!demo) put(); st.s = 0; st.l++; if (st.l >= set().length) { st.on = 0; st.l = 0; put(); return grad(); } const z = set()[st.l]; if (z.go) z.go(); } put(); enter(); tick();
  }
  function pause() { off = 1; put(); halt(); if (demo) return endDemo(); U.toast('info', '教學先停在這裡。到「學習」可以接著學'); }
  function tick() {
    if (off || busy) return; const l = set()[st.l], x = l.s[st.s]; if (x.ok && x.ok()) return next();
    const m = modal(), els = find(x.s), rr = x.r && x.r(), want = x.s || x.r, foreign = m && !els.some(e => m.contains(e)) || document.querySelector('.boot') || x.hide && x.hide(); if (foreign) { el.style.visibility = 'hidden'; seen = ''; return; } el.style.visibility = '';
    if (want && !els.length && !rr) { bad += 180; if (bad > 900 && !went) { went = 1; const g = x.go || l.go; if (g) g(); } if (bad < 3600) { if (bad > 500) el.style.visibility = 'hidden'; return; } } else bad = 0;
    const press = els.length && !x.b && !x.q && !x.type && !x.free, r = rr || els.length && box(x.all ? els : [els[els.length - 1]], x.pad), idle = Date.now() - t0 > 20000 && (press || x.d); cur = { x, press, els: x.all ? els : els.slice(-1) };
    const v = x.type && els[0] ? els[0].value.trim() : '', T = val(x.t), P = val(x.p), X = val(x.ex), k = [st.m, st.l, st.s, r ? r.map(Math.round) : '', idle, wrong, T, P, X, !!v, innerWidth, innerHeight].join(); if (k === seen) return; seen = k; draw(l, x, r, press, idle, v, T, P, X);
  }
  function draw(l, x, r, press, idle, v, T, P, X) {
    const W = innerWidth, H = innerHeight, n = l.s.length, pn = (a, b, c, d, z = '') => c - a > 0 && d - b > 0 ? `<div class="pn_ ${z}" data-t="miss" style="left:${a}px;top:${b}px;width:${c - a}px;height:${d - b}px"></div>` : ''; let h = '';
    if (!x.free) h += r ? pn(0, 0, W, r[1]) + pn(0, r[3], W, H) + pn(0, r[1], r[0], r[3]) + pn(r[2], r[1], W, r[3]) + (press || x.type || x.open ? '' : pn(...r, 'c')) : pn(0, 0, W, H, x.clear ? 'c' : ''); if (r) h += `<div class="rg" style="left:${r[0]}px;top:${r[1]}px;width:${r[2] - r[0]}px;height:${r[3] - r[1]}px"></div>`;
    const tg = val(x.tg) || (press ? '按這裡' : ''); if (r && tg) h += `<div class="tg" style="${r[0] > W * .55 ? 'right:' + (W - r[2]) : 'left:' + (r[0] + 2)}px;top:${r[1] > 40 ? r[1] - 35 : r[3] + 8}px">${tg}</div>`;
    const B = x.q ? `<div class="b_ v">${x.q[0].map((o, i) => `<button data-t="q:${i}" class="${wrong === i ? 'no' : ''}">${o}</button>`).join('')}</div>` : `<div class="b_">${x.type ? `<button data-t="do">${x.dl || '幫我填'}</button><button class="p" data-t="next" ${v ? '' : 'disabled'}>下一步</button>` : press || x.d ? `<button data-t="do" class="${x.b || !press ? 'p' : ''}">${x.dl || '幫我做這一步'}</button>${x.b ? `<button data-t="next">${x.b}</button>` : ''}` : `<button class="p" data-t="next">${x.b || '我懂了'}</button>`}</div>`;
    const tip = wrong >= 0 ? `<div class="ex">${x.q[2]}</div>` : stuck || idle ? `<div class="ex"><b>卡住了嗎？</b>先按亮起來的地方。其他按鈕還沒輪到，先不用管。</div>` : X ? `<div class="ex">${X}</div>` : '';
    h += `<div class="cd" id="tutc"><div class="k"><span>${st.m === 'h' ? '運輸' : ''}第 ${st.l + 1} 關　${l.n}</span><span>${st.s + 1}／${n} 步</span><button data-t="pause">${demo ? '結束示範' : '先休息'}</button></div><div class="bar_"><i style="width:${(st.s + 1) / n * 100}%"></i></div><h4>${T}</h4>${P ? `<p>${P}</p>` : ''}${tip}${B}</div>`; el.innerHTML = h; place(r, tg);
  }
  /* 說明卡放在擋不到亮框的位置 */
  function place(r, tg) {
    const c = $('tutc'), W = innerWidth, H = innerHeight, cs = getComputedStyle(document.documentElement), S = k => parseFloat(cs.getPropertyValue(k)) || 0, w = c.offsetWidth, h = c.offsetHeight, x0 = 10 + S('--sl'), x1 = W - w - 10 - S('--sr'), y0 = 10, y1 = Math.max(10, H - h - 10); let b = null, bs = 1e9; if (r && (r[2] - r[0]) * (r[3] - r[1]) > W * H * .5) r = null; if (r) r = [r[0] - 8, r[1] - (tg && r[1] > 40 ? 40 : 8), r[2] + 8, r[3] + (tg && r[1] <= 40 ? 42 : 8)];
    const xs = [x0, x1, (W - w) / 2], ys = [y1, y0, (y0 + y1) / 2]; if (r) { xs.push(r[0] - w - 4, r[2] + 4); ys.push(r[1] - h - 4, r[3] + 4); } const T = tg && el.querySelector('.tg'), tr = T && T.getBoundingClientRect(); for (const x of xs) for (const y of ys) { if (x < x0 - 1 || x > x1 + 1 || y < y0 - 1 || y > y1 + 1) continue; let s = 0; if (r) { const ox = Math.max(0, Math.min(x + w, r[2]) - Math.max(x, r[0])), oy = Math.max(0, Math.min(y + h, r[3]) - Math.max(y, r[1])); s = ox * oy * 9 + Math.hypot(x + w / 2 - (r[0] + r[2]) / 2, y + h / 2 - (r[1] + r[3]) / 2); if (tr) s += Math.max(0, Math.min(x + w, tr.right + 6) - Math.max(x, tr.left - 6)) * Math.max(0, Math.min(y + h, tr.bottom + 6) - Math.max(y, tr.top - 6)) * 12; } else s = Math.abs(x - x1) + Math.abs(y - y1); if (s < bs) { bs = s; b = [x, y]; } }
    if (!b) b = [x1, y0]; c.style.left = b[0] + 'px'; c.style.top = b[1] + 'px';
  }
  function tap(e) {
    const b = e.target.closest('[data-t]'); if (!b || b.disabled) return; e.stopPropagation(); const [k, a, c] = b.dataset.t.split(':'), x = cur && cur.x;
    if (k === 'miss') { stuck = 1; seen = ''; tick(); } else if (k === 'next') next(); else if (k === 'pause') pause();
    else if (k === 'q') { if (+a === x.q[1]) next(); else { wrong = +a; seen = ''; tick(); } }
    else if (k === 'do') { if (x.d) { const r = x.d(cur.els[cur.els.length - 1]); if (r && r.then) { busy = 1; el.style.visibility = 'hidden'; r.catch(e => console.log('tut error', e)).then(() => { busy = 0; seen = ''; tick(); }); } else { seen = ''; tick(); } } else if (cur.els.length) { const l = x.s ? find(x.s) : []; (l[l.length - 1] || cur.els[cur.els.length - 1]).click(); } }
    else if (k === 'ask') { asked = 0; st.on = 0; halt(); if (+a) { st.df = {}; if (!demo) { st.df[0] = 1; } play('f', 1); } }
    else if (k === 'les') { if (a === 'f' && +c < 3) return demoStart(); if (a === 'f' && !U.G) return U.toast('info', '先開一間工廠，或按「示範給別人看」'); if (a === 'f' && +c < 6 && U.G.open) return U.toast('info', '這一關是開工前的。想再看一次，按「示範給別人看」'); if (a === 'f' && +c > 5 && !U.G.open) return U.toast('info', '先完成前面幾關、開工以後就能學'); el.innerHTML = ''; play(a, +c); }
    else if (k === 'close') { el.innerHTML = ''; halt(); } else if (k === 'demo') demoStart(); else if (k === 'fin') { halt(); if (demo) endDemo(); } else if (k === 'later') { st.on = 0; put(); halt(); } else if (k === 'cont') { el.innerHTML = ''; play(st.m, st.l, st.s); }
  }
  /* 選了「簡單」：問要不要帶 */
  function ask() { if (demo || st.on && !off) return; asked = 1; off = 1; el.hidden = false; el.style.visibility = ''; const r = box(find('[data-a="diff:easy"]')), W = innerWidth, H = innerHeight; el.innerHTML = `<div class="pn_" style="inset:0"></div><div class="rg" style="left:${r[0]}px;top:${r[1]}px;width:${r[2] - r[0]}px;height:${r[3] - r[1]}px"></div><div class="cd" id="tutc"><div class="k"><span>新手教學</span><span>約 25 分鐘</span></div><h4>選「簡單」，會有人一步一步帶你</h4><p>從開公司到看懂報表，一共 14 關。每次只亮一個按鈕，照著按就好。隨時可以停，下次從停的地方繼續。</p><div class="b_"><button data-t="ask:0">我會玩，不用教</button><button class="p" data-t="ask:1">開始教學</button></div></div>`; place(r); }
  /* 運輸公司第一次開 */
  function askH() { if (st.on && !off || st.nh || Object.keys(st.dh).length) return; st.nh = 1; put(); off = 1; el.hidden = false; el.style.visibility = ''; el.innerHTML = `<div class="pn_" style="inset:0"></div><div class="cd" id="tutc"><div class="k"><span>運輸教學</span><span>約 8 分鐘</span></div><h4>第一次開車隊，要不要帶你跑一趟？</h4><p>一共 6 關：接單、檢查車子、領櫃、上路、交貨，最後看懂帳目。</p><div class="b_"><button data-t="later">我自己來</button><button class="p" data-t="les:h:0">帶我跑一趟</button></div></div>`; const c = $('tutc'); c.style.left = (innerWidth - c.offsetWidth) / 2 + 'px'; c.style.top = (innerHeight - c.offsetHeight) / 2 + 'px'; }
  /* 繼續遊戲時，教學停在半路就問一次 */
  function resume() { if (!st.on || !off || demo || st.m !== 'f') return; const l = L.f[st.l]; if (!l || st.l < 3) { st.on = 0; return; } el.hidden = false; el.style.visibility = ''; el.innerHTML = `<div class="pn_" style="inset:0"></div><div class="cd" id="tutc"><div class="k"><span>新手教學</span><span>完成 ${Object.keys(st.df).length}／${L.f.length} 關</span></div><h4>上次停在第 ${st.l + 1} 關「${l.n}」</h4><p>要接著學嗎？之後也可以到「學習」打開。</p><div class="b_"><button data-t="later">先不要</button><button class="p" data-t="cont">接著學</button></div></div>`; const c = $('tutc'); c.style.left = (innerWidth - c.offsetWidth) / 2 + 'px'; c.style.top = (innerHeight - c.offsetHeight) / 2 + 'px'; }
  const li = (m, l, i, d) => { const now = st.m === m && st.l === i && st.on; return `<button class="lx ${d[i] ? 'd' : now ? 'n' : ''}" data-t="les:${m}:${i}"><i>${d[i] ? '✓' : i + 1}</i>${l.n}</button>`; };
  /* 課表 */
  function menu(m = 'f') {
    off = 1; clearInterval(tm); el.hidden = false; el.style.visibility = ''; const l = m === 'h' ? L.h : L.f, d = m === 'h' ? st.dh : st.df, n = l.filter((_, i) => d[i]).length, G = m === 'h' ? [['跑一趟', 0, 3], ['交貨和算帳', 3, 6]] : [['一、開公司', 0, 3], ['二、排工廠', 3, 6], ['三、開始做生意', 6, 10], ['四、管好工廠', 10, 14]], nx = l.findIndex((_, i) => !d[i]), pl = m === 'h' ? 1 : U.G && (U.G.open ? nx > 5 : nx > 2 && nx < 6);
    el.innerHTML = `<div class="pg"><header><h1>${m === 'h' ? '運輸教學' : '新手教學'}</h1><p class="s">完成 ${n} 關，還有 ${l.length - n} 關。遊戲會記住你停在哪裡</p></header><div class="cols">${G.map(([t, a, b]) => `<div><p class="gp">${t}</p>${l.slice(a, b).map((x, i) => li(m, x, a + i, d)).join('')}</div>`).join('')}</div><div class="fo"><button data-t="close">關閉</button>${m === 'f' ? '<button data-t="demo">示範給別人看</button>' : ''}${nx >= 0 && pl ? `<button class="p" data-t="les:${m}:${nx}">從第 ${nx + 1} 關開始</button>` : ''}</div></div>`;
  }
  /* 畢業 */
  function grad() {
    off = 1; clearInterval(tm); U.speed(0); el.hidden = false; el.style.visibility = ''; const h = st.m === 'h', ck = t => `<div class="lx d"><i>✓</i>${t}</div>`; el.innerHTML = `<div class="pg"><header><h1>${h ? '你會帶車隊了' : '你會經營工廠了'}</h1><p class="s">${h ? '6 關全部完成' : `14 關全部完成，${U.name()}正式交給你`}</p></header><div class="cols"><div><p class="gp">你學會的事</p>${(h ? ['接單先想回程載什麼', '出車前檢查，鎖好四個角', '開 4 小時要休息 30 分鐘', '空車越少，賺得越多'] : ['照順序排機台，少走冤枉路', '先救最慢的那一站', '接單前看：做得完、賺多少、多久收錢', '材料提早買，機台提早保養', '看月報，找出錢花在哪裡']).map(ck).join('')}</div>${h ? '' : `<div><p class="gp">接下來</p><div class="lx"><i>1</i>近三個月平均淨利率達標，就能開下一種工廠</div><div class="lx"><i>2</i>想更像真的，改玩「普通」</div><p class="gp" style="margin-top:12px">要教客戶或同事？</p><p class="s">按「示範給別人看」，會用另外一間示範工廠，不會動到你自己的存檔。</p></div>`}</div><div class="fo">${h || demo ? '' : '<button data-t="demo">示範給別人看</button>'}<button class="p" data-t="fin">${demo ? '結束示範' : h ? '繼續經營車隊' : '繼續經營我的工廠'}</button></div></div>`;
  }
  /* 示範：另外開一間，不存檔，結束後回到原本的 */
  function demoStart() { halt(); keep = { r: U.stash(), st: JSON.parse(JSON.stringify(st)) }; demo = 1; st = { ...st, df: {}, dh: {} }; U.demoOn(); play('f', 0); U.toast('info', '這是示範工廠，不會存檔'); }
  function endDemo() { demo = 0; st = keep.st; halt(); U.demoOff(keep.r); keep = null; }
  const api = { next, get st() { return st; }, find };
  return { boot, ask, askH, resume, menu, pause, get on() { return st.on && !off; }, get demo() { return demo; }, get st() { return st; }, start: play, get cur() { return cur; } };
};
