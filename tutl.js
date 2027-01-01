'use strict';
/* 新手教學的內容：工廠 14 關、運輸 6 關。s 要亮起來的地方；沒有 b 或 q 就是「按下去才往下」 */
const TutL = (U, api) => {
  const A = a => `[data-a="${a}"]`, g = () => U.G, ACT = U.ACT, $ = i => document.getElementById(i), fill = v => e => { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }, wait = ms => new Promise(r => setTimeout(r, ms)), n0 = v => Math.round(v).toLocaleString();
  const shut = () => { if ($('modal').classList.contains('on')) ACT.close(); }, page = (t, s) => () => { shut(); if (Walk.on) ACT.walkoff(); if (View.edit) ACT.edone(); U.speed(0); if (s !== undefined) ACT.sub(t, s); ACT.tab(t); }, ed = c => () => { shut(); if (!View.edit) U.edit(); ACT.tl('mv'); ACT.pcat(c); };
  let mark = 0;
  /* 找一對前後站，中間可以鋪輸送帶 */
  const scr = o => { const c = Layout.center(o); return View.S(c[0], c[1]); };
  function pair() {
    const G = g(), F = [['saw', 'cnc'], ['cnc', 'weld'], ['weld', 'qc'], ['qc', 'pack']], L = []; let b = null, bs = 1e9; for (const [p, q] of F) for (const x of G.objs.filter(o => o.t === p && !o.f)) for (const y of G.objs.filter(o => o.t === q && !o.f)) { const c = Layout.center(x), d = Layout.center(y); L.push([Math.hypot(c[0] - d[0], c[1] - d[1]), x, y]); }
    /* 挑鋪了以後真的能少搬一段路、又不太長的那一對 */
    for (const [, x, y] of L.sort((a, b) => a[0] - b[0]).slice(0, 44)) { drag(x, y); const e = View.edit, v = e && e.pv; if (v && v.ok && v.a === x && v.b === y && v.out.length > 1) { const k = e.A.total + v.out.length * .4 + Math.max(0, v.cut) * 6; if (k < bs) { bs = k; b = [x, y]; } } U.TL.up(0); } return b;
  }
  const drag = (x, y) => { const a = scr(x), b = scr(y); U.TL.down(...a); U.TL.move(...b); };
  /* 快轉：平常的事讓幹部照規矩處理 */
  async function fast(stop) {
    const S = Sim; U.quiet(1); let n = 0; const G = g(); while (!stop(G) && !G.over && n++ < 1500) { S.hour(); for (const e of [...G.ev]) S.decide(e, 0); if (G.hour === 1) for (const o of G.offers.slice()) if (S.atp(S.now() + o.lead * S.DAY) > o.q) S.accept(o); if (n % 24 === 0) { U.toastT(`快轉中，${S.ymd(S.now())}`); await wait(12); } } U.quiet(0); View.sync(); U.render();
  }
  const pre = k => () => { if (g().open) return; shut(); if (!Pre.G.crw || View.edit) PreU.go(); ACT.sub('crew', k); };
  const slow = () => { const c = Sim.caps(1), i = c.indexOf(Math.min(...c)); return W.sn[i]; };
  const f = [
    { n: '開公司', go: () => { U.step(1); }, s: [
      { s: '#con', type: 1, tg: '在這裡打字', dl: '幫我取一個', d: fill('宏達精密'), t: '先幫公司取個名字', p: '這個名字會掛在廠房外面，也會印在貨車上。之後可以再改。' },
      { s: '#cob', type: 1, tg: '在這裡打字', dl: '幫我填', d: fill('王老闆'), t: '你要怎麼稱呼？', p: '員工會這樣叫你。你是老闆，下面有廠長、部長、課長幫你管。' },
      { s: A('cook'), t: '成立公司', p: '標誌可以之後再慢慢選，先往下走。' }] },
    { n: '選產業和土地', go: () => { U.step(2); ACT.diff('easy', 1); }, s: [
      { s: A('step:3'), t: '難度是「簡單」，往下走', p: '意外比較少，錢也比較多。先把道理學會，之後再改玩更難的。' },
      { s: A('ind:metal'), go: () => U.step(3), t: '第一間工廠，建議做金屬加工', p: '把鋁材切開、加工、焊起來，變成支架。流程最好懂，之後其他產業也是同一套道理。' },
      { s: A('step:4'), t: '就做這個', p: '左邊鎖起來的是更大的產業，工廠賺錢之後會打開。' },
      { s: A('site:s'), go: () => U.step(4), t: '從小型開始', p: '一班 50 到 99 個人，管得過來。', ex: '面積怎麼算？大約<b>一個人 15 平方公尺</b>，機台和走道都算在裡面。' },
      { s: A('step:5'), t: '選好大小，去挑地點' },
      { s: A('found'), go: () => U.step(5), t: '地點就用台中', p: '租金便宜的地方，通常離客戶比較遠，運費就貴。台中在中間，第一次開最穩。' }] },
    { n: '分配土地、蓋廠房', go: () => { if (!YU_on()) ACT.toplan(); }, s: [
      { s: A('pgrow:1'), b: '就用這個大小', tg: '按這裡可以加大', t: '廠房要多大？', p: '太小，機台放不下。太大，租金白白付。', ex: () => { const S = SITES[g().site]; return `現在 ${n0(S.w * S.h * 4)} 平方公尺，月租 <b>${Math.round(S.rent / 1e4)} 萬</b>，最多 ${S.maxStaff} 個人。第一次玩這樣剛好。`; } },
      { s: A('pnext'), t: '看看蓋好的樣子', p: '倉庫、行政樓都先幫你排好位置了。' },
      { s: '[data-y="flow"]', b: '我看懂了', t: '材料從哪裡進、成品從哪裡出', p: '<b>藍線</b>是貨車送材料到原料倉庫，<b>橘線</b>是成品從成品倉庫出貨。兩個倉庫都要緊貼廠房，中間才有門可以拉貨。' },
      { s: '[data-y="next"]', t: '廠區好了，進去擺設備' }] },
    { n: '照順序擺機台', go: () => { }, s: [
      { s: A('begin:1'), t: '先用建議的擺法', p: '機台、水電都先排好，你邊看邊學，之後再自己改。' },
      { s: '#modal .mb', m: 1, b: '我看懂了', off: () => ACT.close(), t: '東西照 1 到 7 的順序走', p: '鋁材從 1 進來，一站做完送到下一站，到 7 變成成品。' },
      { t: '小問題', clear: 1, go: ed('main'), p: '鋸床（2）做完，東西要送去哪裡？', q: [['去 3，CNC', '去 5，檢驗台'], 0, '再看一次數字：2 的下一站是 3。照順序走，東西才不會來回跑。'] },
      { s: '#hud .g3 .pn', go: ed('main'), first: 1, b: '我懂了', tg: '越短越好', t: '兩站離越近，搬運越省', p: '這個數字是每件產品在廠裡要搬多遠。搬得遠，就要多請人搬。' }] },
    { n: '輸送帶、走道、堆高機', go: ed('main'), s: [
      { s: A('tl:line'), t: '先按「整排放」', p: '輸送帶、走道都用這個，一次鋪一排，不用一格一格放。' },
      { s: A('lt:conv'), go: () => ACT.tl('line'), t: '選「輸送帶」' },
      { free: 1, go: () => { ACT.tl('line'); ACT.lt('conv'); }, on: () => { mark = pair(); }, r: () => { if (!mark) return null; const a = scr(mark[0]), b = scr(mark[1]); return [Math.min(a[0], b[0]) - 34, Math.min(a[1], b[1]) - 34, Math.max(a[0], b[0]) + 34, Math.max(a[1], b[1]) + 26]; }, tg: () => mark ? `從 ${EQ[mark[0].t].n} 拖到 ${EQ[mark[1].t].n}` : '', d: () => { if (mark) { drag(...mark); U.TL.up(1); } else api.next(); }, ok: () => View.edit && View.edit.pv && View.edit.pv.ok && !U.TL.dragging, t: '輸送帶要接成一條才有用', p: '按住前一站，手指拖到下一站再放開，中間會自動鋪滿。只放一段不會動。' },
      { s: A('lay'), t: '買下這條輸送帶', p: '鋪好以後，這一段就不用人搬，人可以去做別的事。' },
      { s: A('lt:aisle'), go: () => ACT.tl('line'), t: '再來是走道', p: '畫了走道，人和車才有固定的路走，比較不會撞到。' },
      { s: A('fixa'), go: () => { ACT.tl('line'); ACT.lt('aisle'); }, t: '第一次先讓它幫你畫', p: '之後想改，再自己用手指拖。' },
      { s: A('fixok'), go: () => ACT.fixa(), t: '綠色就是要鋪的走道', p: '每台機台旁邊都要有走道，人才走得到。接不到的，畫面會標紅色。' },
      { s: A('lt:lane'), go: () => ACT.tl('line'), b: '我懂了', t: '黃色是堆高機專用路線', p: '堆高機只能走你畫的黃色路線。沒有畫，就先用人推車，比較慢但不用花錢。' }] },
    { n: '接水電、請人', go: ed('main'), s: [
      { s: A('pcat:util'), t: '機台沒接電，買了也不會動', p: '電給機台、水給冷卻、壓縮空氣給手臂。' },
      { s: '[data-a^="uauto"]', go: ed('util'), b: '下一步', on: () => { for (const k of ['e', 'a', 'w', 'l']) Util.auto(g(), [k]); Sim.relayout(); U.render(); }, t: '這裡可以自動全部接好', p: '第一次先讓系統接就可以，現在都接好了。之後想省錢，再自己拉線。' },
      { s: A('uk:l'), go: ed('util'), t: '按「電燈」看哪裡太暗', p: '燈太暗，不良品會變多，人也容易受傷。' },
      { s: A('open'), go: ed('main'), t: '機台好了，接下來請人', p: '廠裡現在一個員工都沒有，要由你自己招募。' },
      { s: '[data-a^="prr:"]', all: 1, go: pre('pre'), b: '我懂了', t: '左邊是每種工作要幾個人', p: '紅色是還不夠的。作業員開機台，品管檢查，倉管搬東西，業務找客人，廠長管全部。' },
      { s: A('prt:1'), go: () => { pre('pre')(); ACT.prr('op'); }, t: '先請作業員，選「一般」就好', p: '熟手做得快，但薪水高、人也難找。新手便宜，要教一陣子。' },
      { s: '[data-a^="prgo:"]', go: () => { pre('pre')(); ACT.prr('op'); }, t: '按一下，缺的人一次錄取', p: '想一個一個挑，就用下面的「面試」。' },
      { s: '[data-a^="prgo:"]', go: pre('pre'), b: '幫我請其他職務', on: () => { }, off: () => { for (const x of Pre.need()) if (x.miss) Pre.make(x.r, 1, x.miss); U.render(); }, t: '其他職務也一樣', p: '這次先幫你把剩下的職務請好，之後你可以自己慢慢挑。' },
      { s: A('sub:crew:ld'), go: pre('pre'), t: '人到齊了，再選幹部', p: '課長、班長是從員工裡面挑出來的。' },
      { s: '.prs .v', go: pre('ld'), t: '點一個空位', p: '虛線框就是還沒有人當。' },
      { s: '#modal [data-a^="bup:"]', t: '挑一位升上來', p: '看熟練和士氣。他原本的位置會空出來。' },
      { s: A('propen'), go: pre('ld'), on: () => { Pre.auto(); for (const x of Pre.need()) if (x.miss) Pre.make(x.r, 1, x.miss); Sim.assign(); U.render(); }, t: '都好了，把工廠開起來', p: '其他幹部先請廠長挑好了。先不用怕，開工後時間是停著的，等你按播放才會走。' }] },
    { n: '認識組織、排班', go: page('fac'), s: [
      { s: A('tab:crew'), t: '看看你有哪些人' },
      { s: '#sheet', go: page('crew', 'org'), re: 1, b: '我懂了', t: '最上面是你，下面一層一層管', p: '廠長管部長，部長管課長，課長管班長。平常的事他們自己決定，你看結果就好。' },
      { s: A('sub:crew:hire'), go: page('crew', 'org'), t: '按「招募」看哪裡缺人' },
      { s: '[data-a^="role:"]', all: 1, go: page('crew', 'hire'), b: '我懂了', t: '每台機台都要有人顧', p: '左邊是現在幾個人，右邊是需要幾個。機台沒人顧就不會做，但人請太多，薪水照付。', ex: '少一個 CNC 作業員，就等於少一台 CNC。' },
      { s: A('sub:crew:duty'), go: page('crew', 'hire'), t: '再看「班表」' },
      { s: '[data-a^="shift:"]', all: 1, go: page('crew', 'duty'), b: '我懂了', t: '先開一班就好', p: '訂單多到做不完，才改兩班。多一班，就要多請一批人。' }] },
    { n: '接第一張訂單', go: page('fac'), s: [
      { s: A('tab:sale'), t: '有客戶來問價了' },
      { s: '.ofs', go: page('sale', 'off'), re: 1, first: 1, b: '我懂了', t: '接單前先看三件事', ex: '一、<b>做得完嗎？</b>來不及交會被罰錢。<br>二、<b>賺多少？</b>扣掉材料還剩多少。<br>三、<b>多久收到錢？</b>還沒收到以前，你要先墊。' },
      { s: () => { const l = [...document.querySelectorAll('#sheet [data-a^="acc:"]')], ok = l.filter(e => /前做得完/.test((e.closest('.pn') || e).textContent)); return ok[0] || l[0] || '#none_'; }, go: () => { if (!g().offers.length) Sim.offer && Sim.offer(); page('sale', 'off')(); }, tg: '這張可以接', t: '這張做得完，接下來', p: '三個條件都可以，就接。' },
      { s: A('sub:sale:ord'), t: '接了的單，在「訂單」裡看' },
      { s: '#sheet .pn', go: page('sale', 'ord'), first: 1, b: '我懂了', t: '記得看交貨日期', p: '每天來看一眼，快到期的先做。準時交，客戶才會一直來。' }] },
    { n: '買材料', go: page('fac'), s: [
      { s: A('tab:more'), t: '材料在「更多」裡面' },
      { s: '#sheet [data-a*="tab:line"]', go: page('more', ''), re: 1, first: 1, t: '打開「產線與設備」' },
      { s: A('sub:line:mat'), go: page('line', 'flow'), t: '按「材料」' },
      { s: '[data-a^="rop:"]', all: 1, go: page('line', 'mat'), b: '我懂了', tg: '低於這個數就補貨', t: '材料要在用完之前就下單', p: '供應商要好幾天才會送到。等到沒料才買，全廠的人都會站著等。', ex: '<b>怎麼算：</b>每天用多少，乘上送貨天數，再多留一點。' },
      { s: A('auto'), go: page('line', 'mat'), b: '我懂了', t: '自動補貨先開著', p: '低於那個數，採購課就會自己下單，不用你每天盯。' }] },
    { n: '開工，找出最慢的一站', go: page('fac'), s: [
      { s: A('speed:1'), go: page('fac'), on: () => { mark = Sim.now(); }, t: '按播放，讓工廠動起來' },
      { free: 1, go: page('fac'), on: () => { mark = Sim.now(); U.speed(1); }, off: () => U.speed(0), b: '看夠了，下一步', t: '看他們做事', p: '一格是 30 分鐘。東西從右邊一站一站往左走，做好的會堆到成品區。中間跳出來的事，照你的想法選就好。' },
      { s: A('tab:more'), go: page('fac'), t: '去看哪一站最慢' },
      { s: '#sheet [data-a*="tab:line"]', go: page('more', ''), re: 1, first: 1, t: '打開「產線與設備」' },
      { s: '#sheet .pn', go: page('line', 'flow'), re: 1, first: 1, b: '我懂了', t: '最慢的那一站，決定整間工廠做多少', p: () => `現在最慢的是<b>${slow()}</b>。就像幾個人排隊過橋，走最慢的人決定全隊多快。` },
      { go: page('line', 'flow'), t: '小問題', p: '手上有一筆錢，想多做一點，先花在哪裡？', q: [['最慢的那一站', '最快的那一站，讓它更快'], 0, '最快的那站再快，東西還是卡在最慢的那站前面。先救最慢的。'] }] },
    { n: '巡視、清潔、開會', go: page('fac'), s: [
      { s: A('walk'), t: '老闆要自己到現場走一趟', p: '走進去，才看得到報表上沒有的事。' },
      { free: 1, go: () => { shut(); if (!Walk.on) { ACT.tab('fac'); ACT.walk(); } }, hide: () => !Walk.on || $('walk').classList.contains('ld'), on: () => { mark = 0; }, ok: () => { if (!Walk.on) return 0; const c = Walk.cam; if (!mark) mark = [c.x, c.y]; return Math.hypot(c.x - mark[0], c.y - mark[1]) > 2.4; }, dl: '帶我走過去', d: async () => { const c = Walk.cam; let b = 0, bd = -1; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; let k = 0; while (k < 8 && Walk.free(c.x + Math.cos(a) * (k + .5) * .6, c.y + Math.sin(a) * (k + .5) * .6)) k++; if (k > bd) { bd = k; b = a; } } c.a = b; const t0 = Date.now(), p = [c.x, c.y]; let k = 0; while (k < 1) { k = Math.min(1, (Date.now() - t0) / 1300); const x = p[0] + Math.cos(b) * 2.8 * k, y = p[1] + Math.sin(b) * 2.8 * k; if (!Walk.free(x, y)) break; c.x = x; c.y = y; await wait(16); } mark = [c.x - 9, c.y]; }, t: '走幾步看看', p: '左邊的搖桿走路，右邊滑動可以轉頭、抬頭。用電腦就按 W A S D。', ex: '走近員工，就能問他話。' },
      { free: 1, s: '[data-a="wgo"]', b: '我懂了', t: '看到問題，有兩個選擇', p: '地上有垃圾、機台壞了、有人在滑手機，靠近就會跳出卡片。', ex: '<b>請廠長過來</b>：當場處理。<br><b>記下來，開會指出</b>：回去開會時，請負責的部門說怎麼改。' },
      { s: A('walkoff'), t: '回辦公室', p: '「去哪裡」可以直接到大門、停車場、宿舍，不用一直走。' },
      { s: A('tab:mt'), go: page('fac'), t: '記下來的事，在「會議」談' },
      { s: '#sheet', go: page('mt'), b: '我懂了', t: '開會只做三件事', ex: '一、部門說<b>為什麼</b>會這樣。<br>二、你選<b>怎麼改</b>。<br>三、幾天後回來看<b>有沒有變好</b>。' }] },
    { n: '品質和機台保養', go: page('line', 'mach'), s: [
      { s: A('pm:1'), go: page('line', 'mach'), t: '花小錢保養，省下大錢維修', p: '就像車子要換機油。拖著不保養，機台會在最忙的時候壞掉。' },
      { s: '[data-a^="mach:"]', go: page('line', 'mach'), first: 1, b: '我懂了', t: '每台機台都有「機況」', p: '低於一半就快壞了。保養排在休假日，不會影響出貨。' },
      { s: A('sub:line:qual'), go: page('line', 'mach'), t: '再看「品質」' },
      { s: '[data-a^="iqc:"]', all: 1, go: page('line', 'qual'), b: '我懂了', t: '品質要守三道關', p: '材料進來先檢查、做的時候再檢查、出貨前最後檢查。', ex: '越早抓到越便宜。做壞了賣出去，要退錢，還會丟掉客戶。' }] },
    { n: '看懂月報：賺還是賠', go: page('fac'), s: [
      { t: '先把時間快轉到下個月', p: '月報要做滿一個月才有。中間的事，廠長會照規矩處理。', dl: '快轉到下個月', d: async () => { const h = g().hist.length, d0 = g().day; await fast(G => G.hist.length > h && G.d > 9 || G.day > d0 + 60); }, ok: () => g().hist.length > 0 && Sim.date().getDate() > 8 && g().m.rev > 0 || g().over },
      { s: '#sheet .pn', go: page('fin', 'pl'), re: 1, first: 1, b: '我懂了', t: '月報只有一個道理：賣的，減掉花的', p: '最上面的大字是這個月賺或賠多少。下面每一行，都是錢去了哪裡。' },
      { s: '#sheet .pn', go: page('fin', 'pl'), first: 1, b: '我看好了', t: '先找金額最大的那一行', p: '通常是材料，再來是薪水。問自己：這筆錢花得值得嗎？', ex: '材料便宜 1%，常常比辛苦多賣 1% 還賺。' },
      { s: A('sub:fin:cash'), go: page('fin', 'pl'), t: '再看「現金」', p: '有賺錢，不代表帳戶裡有錢。' },
      { s: '#sheet .pn', go: page('fin', 'cash'), first: 1, b: '我懂了', t: '客戶還沒付的錢，不能拿來發薪水', p: '帳戶的錢要撐得過最少一個月。很多工廠不是沒賺錢，是錢還沒收回來就先倒了。' }] },
    { n: '擴廠、升級', go: page('fac'), s: [
      { s: A('tab:more'), t: '生意變好，地方不夠用了' },
      { s: '#sheet [data-a*="more:land"]', go: page('more', ''), re: 1, t: '打開「擴建土地」' },
      { s: '#sheet', go: page('more', 'land'), b: '我懂了', t: '擴建前先算三個數字', ex: '一、<b>要花多少</b>，貸款每月還多少。<br>二、<b>要蓋多久</b>，這段時間會少出貨。<br>三、<b>多出來的產量</b>，賣得掉嗎？', p: '現在先不用買。設備、員工和訂單，擴建後都會留著。' },
      { s: '#sheet [data-a*="tab:grp"]', go: page('more', ''), re: 1, t: '再看「集團與升級」' },
      { s: A('sub:grp:up'), go: page('grp', 'all'), t: '按「升級」' },
      { s: '#sheet', go: page('grp', 'up'), b: '完成教學', t: '淨利率達標，就能開更大的工廠', p: '從小型加工，一路到零件廠、組裝大廠、汽車、飛機。每一種都用到你今天學的這幾件事。' }] }
  ];
  function YU_on() { return U.yard(); }
  for (const l of f) for (const x of l.s) if (x.first && typeof x.s === 'string') { const s = x.s; x.s = () => { const l = api.find(s); return l[0] || s; }; }
  /* ---------- 運輸 ---------- */
  const H = Haul, hp = t => () => { shut(); if (!U.haul.on) ACT.haul(); if (!H.S.trip) ACT.ht(t); }, nav = t => `#haul .hnav [data-a="ht:${t}"]`, ph = () => U.haul.ph, vis = s => api.find(s)[0];
  /* 跟車途中：看現在到哪一步，亮對應的按鈕 */
  const has = s => document.querySelector(s) && s, now = () => ({ chk: has('#haul [data-a^="hfix:"]') || has('#haul [data-a="hn"]'), drive: has('#haul [data-a="hdrv:0"]'), lock: [...document.querySelectorAll('#haul [data-a^="hlk:"]')].find(e => !e.classList.contains('on')) || has('#haul [data-a="hlkok"]'), weigh: has('#haul [data-a="hov:1"]') || has('#haul [data-a="hn"]'), work: has('#haul .btn[data-a^="hget"]') || has('#haul [data-a="hdp:wait"]') || has('#haul [data-a="hn"]'), end: has('#haul [data-a="hfin"]') }[ph()] || '#none_');
  const leg = () => { const T = H.S && H.S.trip, l = T && T.L[T.i]; return l ? l.id || l.k : ''; }, TX = {
    chk: () => has('#haul [data-a^="hfix:"]') ? ['這一項有問題，先修', '現在修，花一點錢。路上壞掉，要叫拖車，貨也會遲到。'] : ['出車前，繞車子看一圈', '煞車氣管、燈、輪胎、油，都沒問題才出門。被攔下來開罰單，比檢查花的時間多得多。'],
    lock: () => has('#haul [data-a="hlkok"]') && ![...document.querySelectorAll('#haul [data-a^="hlk:"]')].some(e => !e.classList.contains('on')) ? ['四個角都鎖好了', '可以走了。'] : ['四個角都要鎖', '貨櫃放在板架上，靠四個角的鎖固定。少鎖一個，轉彎時櫃子會翻下去。'],
    weigh: () => has('#haul [data-a="hov:1"]') ? ['超過 35 噸，先減載', '超重上路會被罰，煞車距離也會變長。退一些貨回去，比較划算。'] : ['過磅沒有超過 35 噸，出站', '車頭、板架、櫃子、貨加起來，最重 35 噸。'],
    drive: () => ['照規定休息，再往前開', '連續開 4 小時，要休息 30 分鐘。一天最多開 10 小時。'],
    work: () => ({ get: ['領櫃前，核對三樣東西', '櫃號、封條、外觀。現在沒說清楚，之後的損壞會算到你頭上。'], geto: ['領空櫃，看裡面乾不乾淨', '有破洞或有味道，工廠會拒收，等於白跑。'], drop: ['到工廠了，等他們卸貨', '等太久可以跟工廠要等候費。等的時間，也算司機的工時。'], load: ['在工廠裝貨', '裝完要上封條、鎖門。'], ret: ['把空櫃還回去', '太晚還，船公司會收延滯費，一天一天算。'], give: ['重櫃交進港口', '要趕在船公司的收櫃時間以前到。'], hook: ['接上空櫃', '拖回來還，或直接拿去裝下一家的貨。'] }[leg()] || ['照著做', '']), end: () => ['這一趟跑完了', '運費扣掉油錢、過路費和司機薪水，才是真的賺到的。'] };
  const dyn = (ok, on) => ({ s: now, ok, on, dyn: 1, t: () => (TX[ph()] || TX.work)()[0], p: () => (TX[ph()] || TX.work)()[1] });
  const trip = () => { shut(); if (!U.haul.on) ACT.haul(); if (!H.S.trip) { ACT.ht('job'); const b = document.querySelector('#haul [data-a^="hj:"]'); b && b.click(); ACT.how(1); ACT.hgo(); } };
  const h = [
    { n: '看看你的車隊', go: () => { shut(); if (!U.haul.on) ACT.haul(); }, s: [
      { s: '#haul .hhero, #haul .pn', go: hp('home'), first: 1, b: '我懂了', t: '你有一台 35 噸的貨櫃聯結車', p: '前面是曳引車，後面是板架，上面放貨櫃。整台最重 35 噸，超過就會被罰。' },
      { s: '#haul .g3', go: hp('home'), first: 1, b: '我懂了', t: '每天先看這三個數字', p: '帳戶還有多少錢、這個月賺多少、客戶信不信任你。遲到會掉信任，好的單就不會來。' }] },
    { n: '接單、派車', go: hp('home'), s: [
      { s: nav('job'), t: '按「派車」看今天有哪些單' },
      { s: '#haul [data-a^="hj:"]', go: hp('job'), first: 1, tg: '第一趟先挑這張', t: '去程有貨，回程也要有貨', p: '車子空著跑，油錢和司機薪水照樣花。接單時先想好：回來那一趟載什麼？', ex: '<b>接單前看：</b>櫃子有多重、幾點要到、回程附近有沒有貨。' },
      { s: '#haul [data-a="how:1"]', go: hp('job'), t: '這一趟先跟車', p: '跟著走一次，就知道司機每天遇到什麼。之後再交給司機自己跑。' },
      { s: '#haul [data-a="hgo"]', go: hp('job'), t: '派車出門' }] },
    { n: '出車前檢查、領櫃上鎖', go: trip, s: [dyn(() => H.S.trip && ph() !== 'chk'), dyn(() => !H.S.trip || ph() === 'end' || ph() === 'drive' && H.S.trip.i > 0 || ['drop', 'load', 'ret', 'give'].includes(leg()) && ph() === 'work')] },
    { n: '上路，記得休息', go: trip, s: [dyn(() => !H.S.trip || ph() !== 'drive'), { t: '小問題', p: '司機已經連續開了 4 小時，客戶在催，怎麼辦？', q: [['先休息 30 分鐘，打電話跟客戶說', '快到了，繼續開'], 0, '超時被抓到會罰公司，人累了也容易出事。先休息，再跟客戶說明。'] }] },
    { n: '交貨、還空櫃', go: trip, s: [dyn(() => !H.S.trip || ph() === 'end'), dyn(() => !H.S.trip)] },
    { n: '看懂帳目', go: hp('job'), s: [
      { s: nav('book'), go: hp('home'), t: '按「帳目」' },
      { s: '#haul .pn', go: hp('book'), first: 1, b: '我懂了', t: '跑一趟，先扣掉哪些錢？', p: '運費收進來，先扣油錢、過路費、輪胎、司機薪水和車貸，剩下的才是你的。' },
      { t: '空車率越低，賺越多', go: hp('book'), b: '完成教學', p: '沒載貨跑的里程占多少，就是空車率。', ex: '回程找得到貨，空車率就會掉下來。這是車隊賺不賺錢最大的差別。' }] }
  ];
  for (const l of h) for (const x of l.s) if (x.first && typeof x.s === 'string') { const s = x.s; x.s = () => { const l = api.find(s); return l[0] || s; }; }
  return { f, h };
};
