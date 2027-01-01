'use strict';
/* 員工福利、裝飾、活動、意見信箱、零用金、面試與人力需求。資料存在 G 裡，邏輯放這裡。 */
Object.assign(EQ, {
  vend:   { n: '飲料販賣機', w: 1, h: 1, price: 7e4, mv: 1500, kw: .4, d: '員工買飲料方便，投幣收入會進零用金' },
  snack:  { n: '零食販賣機', w: 1, h: 1, price: 8e4, mv: 1500, kw: .4, d: '加班時可以墊肚子，投幣收入會進零用金' },
  water:  { n: '飲水機', w: 1, h: 1, price: 2.8e4, mv: 1500, kw: .6, d: '冰溫熱水，夏天特別需要' },
  fan:    { n: '工業風扇', w: 1, h: 1, price: 1.2e4, mv: 500, kw: .5, d: '夏天廠房悶熱，吹風比較不累' },
  pot:    { n: '盆栽', w: 1, h: 1, price: 9000, mv: 500, d: '綠化現場，看了心情比較好' },
  sofa:   { n: '沙發休息區', w: 1, h: 2, price: 4.8e4, mv: 2000, d: '坐下來聊天、滑手機的地方' },
  fish:   { n: '魚缸', w: 1, h: 1, price: 5.5e4, mv: 3000, kw: .2, d: '休息時看魚，也給訪客好印象' },
  board:  { n: '榮譽榜公布欄', w: 1, h: 1, price: 1.5e4, mv: 500, d: '公開表揚好表現，大家看得到' },
  clinic: { n: '醫護室', w: 3, h: 3, price: 68e4, mv: 40000, kw: 1, d: '受傷先在廠內處理，復工比較快' },
  kitchen:{ n: '廚房', w: 3, h: 2, price: 120e4, mv: 60000, kw: 12, d: '自己煮員工餐。要有食堂，也要聘廚師' }
});
Object.assign(ROLES, {
  cook:  { n: '廚師', w: 42000, d: '在廚房煮員工餐，一位最多做 60 份' },
  nurse: { n: '護理師', w: 50000, d: '在醫護室處理受傷、追蹤員工健康' }
});
{ const a = HR.DEPT.find(d => d[0] === 'ad'); a[2].push('cook', 'nurse'); }
const FAC = ['brk', 'cant', 'kitchen', 'clinic', 'vend', 'snack', 'water', 'fan'], DECO = ['pot', 'sofa', 'fish', 'board'];
/* 氣氛分數：第一個給滿分，第二個一半，之後兩成 */
const MOOD = { pot: 3, fish: 4, board: 4, sofa: 4, vend: 3, snack: 3, water: 4, brk: 7, cant: 6, clinic: 4, fan: 2 };
/* 活動：c 每人花費（假設值）、f 氣氛加分、w 至少隔幾個工作天 */
const ACTS = {
  tea:   { n: '下午茶', c: 120, f: 4, w: 10, d: '訂飲料和點心，停工 20 分鐘' },
  bday:  { n: '慶生會', c: 90, f: 3, w: 20, d: '每個月幫壽星切蛋糕' },
  dinner:{ n: '部門聚餐', c: 650, f: 8, w: 40, d: '下班後一起吃熱炒' },
  sport: { n: '運動會', c: 900, f: 10, w: 110, d: '趣味競賽加摸彩，放在假日' },
  family:{ n: '家庭日', c: 1100, f: 11, w: 110, d: '家人來參觀工廠，中午吃外燴' },
  trip:  { n: '員工旅遊', c: 4200, f: 16, w: 230, d: '兩天一夜，花費最高，記得最久' },
  party: { n: '尾牙', c: 1800, f: 14, w: 230, d: '辦桌和抽獎，只在 12 月到 2 月舉辦', m: [11, 0, 1] }
};
const IVQ = { op: ['請他實際操作一次', '看得出手藝'], why: ['為什麼離開上一份工作', '看得出個性'], ot: ['能不能配合加班和輪班', '避免錄取後才發現不行'], pay: ['最低可以接受多少薪水', '知道底線，才好談'] };
/* 專業題依職務出：[題目, 熟練的回答, 普通的回答, 生疏的回答]，每位應徵者固定抽到其中一題 */
const IVR = {
  op: [['請他實際操作一次', '動作很熟，速度和品質都好。', '做得順，偶爾停下來想。', '動作生疏，要人帶一陣子。'],
    ['機台聲音突然變得不一樣，怎麼辦', '「先停機，掛上牌子，再叫維修來看，不會自己把手伸進去。」', '「我會停下來，去問班長。」', '「先做完這一批再說吧。」']],
  tech: [['機台突然停了，你先檢查什麼', '「先斷電上鎖，看故障代碼，再從電源、感測器查到機械。」', '「先看故障代碼，查不到再翻手冊。」', '「重開機看看，不行就叫原廠。」'],
    ['每個月的保養你會怎麼安排', '「照運轉時數排，先做瓶頸機台，換下來的零件都記錄。」', '「照保養表做，忙的時候會往後延。」', '「壞了再修比較快。」']],
  qa: [['量到一件超出公差，你怎麼做', '「先隔離那一批，往前追到上一次合格的時候，再通知產線。」', '「把不良的挑出來，再多抽幾件。」', '「差一點點，應該還好吧。」'],
    ['客戶說收到不良品，第一步做什麼', '「先請客戶留樣拍照，查批號，把同批庫存先擋下來。」', '「先道歉，再請產線查原因。」', '「換一批給客戶就好。」']],
  logi: [['倉庫裡兩批料，先發哪一批', '「先進先出，先看批號和日期，發完馬上改帳。」', '「先發放比較久的，帳晚一點再補。」', '「哪個好拿就先發哪個。」'],
    ['開堆高機轉彎前，你會注意什麼', '「放低貨叉、減速、按喇叭，看清楚有沒有人才轉。」', '「會慢一點，看一下旁邊。」', '「習慣了，直接轉就好。」']],
  sales: [['客戶要你降價一成，你怎麼回', '「先問數量和交期，用大單或早付款來換，不會直接降。」', '「我會回來算成本，再跟客戶談。」', '「先答應，怕單子跑掉。」'],
    ['交期趕不上了，你怎麼跟客戶說', '「提早講，說明原因，給新的日期，先出一部分。」', '「快到期的時候再打給客戶。」', '「等客戶問了再說。」']],
  buy: [['兩家供應商，一家便宜但常晚到，選哪家', '「算進停線的損失再比，主要的量給穩的，便宜的當備用。」', '「看庫存夠不夠，夠就買便宜的。」', '「當然買便宜的。」'],
    ['材料要漲價了，你會怎麼做', '「先問原因和幅度，找別家報價，再談分批或長約。」', '「先多買一點放著。」', '「漲了也沒辦法，照買。」']],
  adm: [['算薪水時，加班費怎麼算', '「平日前兩小時加三分之一，再來兩小時加三分之二，假日另外算。」', '「我知道要加成，細節會查勞基法。」', '「都用一樣的時薪算就好吧。」'],
    ['新人第一天報到，你要準備什麼', '「當天加保勞健保，簽合約，排安全衛生訓練。」', '「準備合約和制服，保險過幾天再辦。」', '「帶去產線就可以上班了。」']],
  mgr: [['產線趕不上交期，你先做什麼', '「先找出最慢的那一站，加人或加班，再跟業務喬出貨順序。」', '「先安排全廠加班。」', '「叫大家做快一點。」'],
    ['有人受傷，你怎麼處理', '「先送醫、停機保留現場，查原因，改好才復工。」', '「先送醫，再找人補位置。」', '「提醒大家小心一點。」']],
  cook: [['一次要做 60 份午餐，你怎麼安排', '「前一天備料，先煮耐放的，生熟食分開，出餐前量中心溫度。」', '「早上早點來，一樣一樣煮。」', '「我以前最多煮過十幾份。」'],
    ['廚房的衛生你怎麼顧', '「生熟砧板分開，食材標日期，每餐留樣放冰箱 48 小時。」', '「每天收工會清理，過期的會丟。」', '「看起來乾淨就好。」']],
  nurse: [['有人的手被割傷流血，你怎麼處理', '「戴手套，用乾淨紗布直接加壓止血，看深度決定要不要送醫縫合，最後做紀錄。」', '「先止血包紮，再看要不要送醫。」', '「先擦藥，貼個 OK 繃。」'],
    ['有人在高溫的地方頭暈，你怎麼做', '「移到陰涼處，鬆開衣服降溫，清醒才給水。意識不清馬上叫救護車。」', '「扶去休息，給他喝水。」', '「請他坐一下，等會就好了。」'],
    ['化學品噴到眼睛，第一步做什麼', '「馬上用大量清水沖 15 分鐘以上，再送醫，順便帶上安全資料表。」', '「先沖水，再送醫院。」', '「先幫他點眼藥水。」'],
    ['員工健康檢查有紅字，你會怎麼追蹤', '「照結果分級，安排複檢，請醫師看要不要調整工作。」', '「通知本人去複檢。」', '「報告發給他自己看。」']]
};
const IVOT = { cook: ['能不能配合早到備料', '「可以，早上六點到沒問題。」', '「我要送小孩上學，沒辦法太早到。」'], nurse: ['能不能配合輪班和假日值班', '「可以，值班我以前在醫院就習慣了。」', '「我要接小孩，晚上和假日比較不行。」'], adm: ['月底結帳能不能加班', '「可以，結帳那幾天我會留下來。」'], buy: ['臨時缺料時，下班後能不能處理', '「可以，電話我都會接。」'], sales: ['下班後客戶打來，能不能處理', '「可以，客戶急的時候我都會接。」'], tech: ['半夜機台壞了，能不能趕來', '「可以，我住附近，隨叫隨到。」'], mgr: ['有急事時，假日能不能到廠', '「可以，廠裡有事我一定到。」'] };
const ivq = (c, k) => k === 'op' ? [IVR[c.role][c.id % IVR[c.role].length][0], '看得出專業能力'] : k === 'ot' && IVOT[c.role] ? [IVOT[c.role][0], IVQ.ot[1]] : IVQ[k];
const Wel = {
  get G() { return Sim.G; },
  init(g) { const D = DIFFS[g.diff]; g.petty = g.petty === undefined ? m$(5e4) : g.petty; g.fun = g.fun || 0; g.sour = g.sour || 0; g.acts = g.acts || {}; g.box = g.box || []; g.sug = g.sug || {}; g.imp = { tr: 0, q: 0, e: 0, ...g.imp }; g.ref = g.ref || { d: -1, n: 0 }; g.vat = g.vat || 0; g.set = { med: 0, food: 'out', petA: !D.vat, sum: 'd', ...g.set }; const a = (g.dept || []).find(d => d.id === 'ad'); if (a && !a.r.includes('cook')) a.r.push('cook', 'nurse'); if (Sim.G) for (const c of g.cands || []) if (!c.q) this.cand(c); },
  cnt: t => Sim.G.objs.filter(o => o.t === t).length,
  staff: r => Sim.G.staff.filter(p => p.role === r),
  /* 供餐：'' 沒有食堂、'out' 外包、'own' 自己煮 */
  meal() { const G = this.G; if (!this.cnt('cant')) return ''; return G.set.food === 'own' && this.cnt('kitchen') && this.staff('cook').some(Sim.here) ? 'own' : 'out'; },
  /* 醫護：2 有護理師駐廠、1 特約到廠、0 沒有 */
  med() { return this.cnt('clinic') && this.staff('nurse').some(Sim.here) ? 2 : this.G.set.med; },
  aidOk() { const G = this.G; for (let k = 0; k < G.set.shift; k++) { const l = G.staff.filter(p => Math.min(p.sh || 0, G.set.shift - 1) === k); if (l.length && l.filter(p => p.aid).length < Math.max(1, Math.floor(l.length * W.ms / 50))) return false; } return true; },
  hurtK() { return [1.15, 1, this.staff('nurse').some(p => p.rk && Sim.here(p)) ? .72 : .8][this.med()] * (this.cnt('clinic') ? .85 : 1) * (this.aidOk() ? 1 : 1.2); },
  hot() { const G = this.G; return DIFFS[G.diff].heat && G.mo > 4 && G.mo < 9 ? Math.max(0, 1 - this.cnt('fan') / Math.max(2, Math.round(SITES[G.site].w * SITES[G.site].h * 4 / 700)) * .7 - (this.cnt('water') ? .3 : 0)) : 0; },
  parts() {
    const G = this.G, l = [], n = Math.max(1, G.staff.length); const add = (k, v) => Math.abs(v) >= .5 && l.push([k, v]); let d = 0, f = 0;
    f += Yard.F.mood; for (const t in MOOD) { const c = this.cnt(t), v = c ? MOOD[t] * (1 + (c > 1 ? .5 : 0) + Math.min(3, Math.max(0, c - 2)) * .2) : 0; DECO.includes(t) ? d += v : f += v; }
    add('員工設施', f); add('裝飾', d); if (this.meal() === 'own') add('自己煮的員工餐', 5); add('最近的活動', G.fun);
    const ot = G.staff.reduce((s, p) => s + p.ot, 0) / n; add('加班太多', -Math.max(0, ot - 12) * .5); add('意見沒人理', -G.sour); if (this.hot() > .3) add('廠房悶熱', -this.hot() * 7); const r = CO.risk(G); add('地面乾淨', Ops.mood()); add('防護具不足', -Math.min(12, (r - 1) * 6)); return l;
  },
  happy() { return Sim.clamp(42 + this.parts().reduce((s, x) => s + x[1], 0), 0, 100); },
  /* ---------- 人力需求 ---------- */
  need() {
    const G = this.G, S = Att.R() ? Att.heads(Att.R()) : G.set.shift, L = [], have = (r, f = () => true) => G.staff.filter(p => p.role === r && f(p)).length, by = {}; let qs = 0;
    for (const o of G.objs) { const e = { st: EQ[o.t].st, ops: MS.ops(o) }; if (e.st === 3) { qs += e.ops.length; continue; } if (e.ops && e.ops.length) (by[o.t] = by[o.t] || [0, 0])[0]++, by[o.t][1] += e.ops.length; }
    const im = this.cnt('imm'); if (im) by.imm = [im, Crew.on(G) ? im : Math.ceil(im / 3)]; let on = 0; const at = {}; for (const p of G.staff) if (p.at) { const o = G.objs.find(o => o.id === p.at); if (o) at[o.t] = (at[o.t] || 0) + 1; }
    const posts = Object.keys(by).map(t => { on += by[t][1]; return { n: EQ[t].n, c: by[t][0], need: Math.ceil(by[t][1] * S), at: at[t] || 0, per: by[t][1] }; });
    const op = have('op', p => (p.rk || 0) < 2), T = Sim.trans(), bn = Math.min(...Sim.caps(1)), lg = have('logi'), fk = this.cnt('fork'), mc = G.objs.filter(Sim.isM).length;
    let ln = Math.max(1, Math.ceil(bn * Math.max(.05, T.per) / q$(400) / .92 - .15)); ln = Math.min(160, ln);
    if (Crew.on(G)) { L.push(...Crew.rows(posts)); } else {
    L.push({ r: 'op', need: Math.ceil(on * S), have: op, posts, why: '每台機器要有人操作，' + (Att.R() ? '輪休的組別也要排滿' : S > 1 ? S + ' 個班都要排滿' : '一班') });
    L.push({ r: 'qa', need: Math.ceil(qs * S), have: have('qa', p => (p.rk || 0) < 2), why: '每張檢驗台一人。人不夠時，會調作業員來頂' });
    L.push({ r: 'tech', need: Math.max(1, Math.ceil(mc / 14)) + (S > 1 ? 1 : 0), have: have('tech'), why: '大約 14 台機器配一位' }); L.push({ r: 'logi', need: Math.ceil(Math.max(1, ln) * S), have: lg, why: '依目前的搬運距離，要這麼多人才跟得上產線' }); }
    L.push({ r: 'sales', need: Math.max(Sim.salesN(), G.set.shift), have: have('sales'), why: '產能越大，越需要業務去找訂單' }); L.push({ r: 'mgr', need: 1, have: have('mgr'), why: '一間廠一位廠長' });
    L.push({ r: 'clean', need: Ops.need(), have: have('clean'), why: `地面現在 ${Math.round(G.cl ? G.cl.v : 80)} 分。人不夠會慢慢變髒，比較容易滑倒` }); if (this.cnt('kitchen')) L.push({ r: 'cook', need: Math.max(1, Math.ceil((G.staff.length - (this.staff('cook').some(p => p.rk) ? 30 : 0)) / 60)), have: have('cook'), why: '一位廚師最多煮 60 份，有廚師長可以多做 30 份' }); if (this.cnt('clinic')) L.push({ r: 'nurse', need: 1, have: have('nurse'), why: '醫護室要有護理師才能發揮作用' }); const a = L[0], b = L.find(x => x.r === 'qa') || L[1], k = Crew.on(G) ? 0 : Math.max(0, Math.min(a.have - a.need, b.need - b.have)); if (k) { a.have -= 0; a.lend = k; b.cov = k; } for (const x of L) x.miss = Math.max(0, x.need - x.have - (x.cov || 0)); return L;
  },
  /* ---------- 面試 ---------- */
  cand(p) { p.exp = Sim.clamp(Math.round((p.sk - .78) * 24 + Sim.rr(-2, 3)), 0, 18); p.nf = Sim.rnd() < .3 ? 1 : 0; p.min = Math.max(this.G.mw, Sim.round(p.w * Sim.rr(.9, 1), 500)); p.q = {}; return p; },
  refresh(r) { const G = this.G; if (G.ref.d !== G.day) G.ref = { d: G.day, n: 0 }; if (G.open) { if (G.ref.n >= 5) return 0; G.ref.n++; } Sim.reCand(r); return 1; },
  left() { const G = this.G; return G.ref.d === G.day ? 5 - G.ref.n : 5; },
  ask(c, k) { if (c.q[k] || Object.keys(c.q).length >= DIFFS[this.G.diff].iv) return; c.q[k] = 1; },
  ans(c, k) {
    if (k === 'op') { const e = Math.round(c.sk * 100); const q = IVR[c.role][c.id % IVR[c.role].length]; return q[e >= 105 ? 1 : e >= 92 ? 2 : 3] + `　評估熟練度 ${e}`; }
    if (k === 'why') return { steady: '「公司搬遠了，我想找離家近的，做久一點。」', lazy: '「上一間管太嚴，一直盯著我，很煩。」', quick: '「原本的工作學不到新東西，' + ({ op: '我想多學幾種機台。', tech: '我想多修幾種機台。', cook: '我想學做大量的餐。', nurse: '我想多學職場的健康管理。' }[c.role] || '我想多接觸一點不一樣的工作。') + '」', frail: '「前陣子身體不太好，請了不少假。」', loyal: '「老闆退休收掉了，我在那裡做了很多年。」', hot: '「跟主管吵了一架，我就不做了。」' }[c.tr] + `　研判：${TRAITS[c.tr]}`;
    if (k === 'ot') return c.nf ? '' + ((IVOT[c.role] || [])[2] || '「我要接小孩，沒辦法常加班。」') + '加班時士氣會掉比較快' : (IVOT[c.role] || [])[1] || '「可以，趕貨的時候我都能配合。」';
    return `最低 ${nf(c.min)} 元，他希望 ${nf(c.w)} 元`;
  },
  /* 低於期望薪水的邀約，不一定會來 */
  offer(id, w) { const G = this.G, c = G.cands.find(c => c.id === id); if (!c) return -1; if (w < c.min) { G.cands = G.cands.filter(q => q !== c); return 0; } const k = w / c.w, ok = w >= c.w || Sim.rnd() < 1 - (1 - k) * 5; if (!ok) { G.cands = G.cands.filter(q => q !== c); return 0; } c.w = w; if (k < 1) c.mo -= 6; c.nw = 1; c.days = 0; delete c.q; Sim.hire(id); return 1; },
  /* ---------- 活動 ---------- */
  actOk(k) { const G = this.G, A = ACTS[k], l = G.acts[k]; if (A.m && !A.m.includes(G.mo)) return '12 月到 2 月才能舉辦'; if (l !== undefined && G.day - l < A.w) return `再過 ${A.w - G.day + l} 個工作天才適合再辦`; if (G.cash < A.c * G.staff.length) return '公司帳戶的錢不夠'; return ''; },
  hold(k) { const G = this.G, A = ACTS[k], c = m$(A.c) * G.staff.length; G.cash -= c; G.m.evt += c; G.acts[k] = G.day; G.fun = Math.min(26, G.fun + A.f); for (const p of G.staff) { p.mo = Math.min(100, p.mo + A.f * .7); p.fa = Math.max(0, p.fa - A.f * .8); } Sim.say('good', '舉辦' + A.n + '，花了 ' + wan(c)); return c; },
  bonus(m) { const G = this.G, c = Math.round(G.staff.reduce((s, p) => s + p.w, 0) * m); G.cash -= c; G.m.wage += c; G.fun = Sim.clamp(G.fun + (m ? 3 + m * 7 : -4), 0, 26); if (!m) G.sour = Math.min(16, G.sour + 6); for (const p of G.staff) p.mo = Sim.clamp(p.mo + (m ? 5 + m * 5 : -10), 0, 100); return c; },
  /* ---------- 每天 ---------- */
  day() {
    const G = this.G, D = DIFFS[G.diff], n = G.staff.length; G.fun *= .985; G.sour *= .985; const vs = this.cnt('vend') + this.cnt('snack'), v = Math.round(m$(Math.min(vs * 260, n * 9 * Math.min(2, vs)))); if (v) { G.petty += v; G.m.evt -= v; }
    let c = Math.round(m$(200 + n * Sim.rr(12, 34))); if (G.petty < c + m$(1000) && G.set.petA) this.fill(); if (G.petty < c) { if (G.petty > 0) Sim.say('warn', '零用金用完了，茶水和五金小東西沒辦法買'); c = Math.max(0, G.petty); G.sour = Math.min(16, G.sour + .8); } G.petty -= c; G.m.evt += c;
    if (G.d === 1 || G.m.days === 0) { if (G.set.med === 1 && this.med() < 2) { G.cash -= m$(12000); G.m.evt += m$(12000); } }
    if (n * W.ms >= 50 && !this.med() && Sim.rnd() < .02 * D.p) Sim.fireEv('medchk', { n: n * W.ms }, 2); if (D.vat && G.day > 20 && Sim.rnd() < .009) Sim.fireEv('audit', { c: Math.floor(Sim.rnd() * CLIENTS.length) }, 3);
    this.mail();
  },
  fill() { const G = this.G, v = Math.max(0, m$(5e4) - G.petty); G.cash -= v; G.petty += v; return v; },
  mail() {
    const G = this.G; for (const b of G.box) if (b.st === 'open' && G.day - b.d >= 10) { b.st = 'late'; G.sour = Math.min(16, G.sour + 2.5); const p = Sim.byId(b.by); if (p) p.mo -= 7; Sim.say('warn', b.n + '的意見「' + SUGS[b.k].t + '」十天沒有回覆'); }
    if (G.day < 3 || G.box.filter(b => b.st === 'open').length >= 5 || Sim.rnd() > .16) return; const l = Object.keys(SUGS).filter(k => !(G.sug[k] > G.day) && SUGS[k].ok(G)); if (!l.length) return; l.sort((a, b) => (SUGS[b].p || 1) * Sim.rr(.5, 1.5) - (SUGS[a].p || 1)); const k = l[0], S = SUGS[k], c = G.staff.filter(p => (!S.r || S.r.includes(p.role)) && Sim.here(p)), p = Sim.pick(c.length ? c : G.staff); if (!p) return;
    G.sug[k] = G.day + 75; G.box.unshift({ id: G.nid++, k, by: p.id, n: p.n, r: HR.title(p), v: p.v, rl: p.role, d: G.day, t: Sim.now(), st: 'open' }); if (G.box.length > 24) G.box.pop(); Sim.say('info', p.n + '投了一封意見：' + S.t);
  },
  reply(id, yes) {
    const G = this.G, b = G.box.find(b => b.id === id); if (!b || b.st !== 'open') return ''; const S = SUGS[b.k], p = Sim.byId(b.by); b.st = yes ? 'done' : 'no'; b.e = G.day; if (!yes) { if (p) p.mo -= 2; G.sour = Math.min(16, G.sour + .6); return ''; }
    const c = m$(S.c(G)); G.cash -= c; G.m.evt += c; if (p) p.mo = Math.min(100, p.mo + 7); G.sour = Math.max(0, G.sour - 1.5); return b.res = S.f(G) || '';
  }
};
/* 意見：ok 什麼時候會有人提、c 花費、f 實施後的效果、go 需要玩家自己動手的頁面 */
const all_ = (G, f) => G.staff.forEach(f), pay_ = () => 0;
const SUGS = {
  water: { t: '想要一台飲水機', x: '現在要走到廠外裝水，來回就好幾分鐘。', ok: G => !Wel.cnt('water'), c: pay_, f: () => '答應了。到「佈局」買一台放在產線附近', go: 'edit', e: '要自己到佈局購買，約 2.8 萬', p: 1.6 },
  fan: { t: '廠房太熱，想要大風扇', x: '下午站在機台旁邊，衣服都濕了，有人頭暈。', ok: G => Wel.hot() > .3, c: pay_, f: () => '答應了。到「佈局」把風扇放在人多的地方', go: 'edit', e: '要自己到佈局購買，每台 1.2 萬', p: 3 },
  brk: { t: '休息的地方太遠', x: '休息 15 分鐘，光走路就用掉一半。', ok: () => Sim.A.rest > 45, c: pay_, f: () => '答應了。到「佈局」把休息室搬近一點', go: 'edit', e: '要自己到佈局搬動或加蓋', p: 1.4 },
  tea: { t: '休息時間太短', x: '連續站四個小時，腳很痠，後面就容易做錯。', ok: G => G.set.b1 + G.set.b2 < 30, c: pay_, f: G => { G.set.b1 = Math.max(15, G.set.b1); G.set.b2 = Math.max(15, G.set.b2); return '上下午都改成休息 15 分鐘'; }, e: '產量會少約 3%，但比較不會累', p: 3 },
  ot: { t: '最近加班太多了', x: '這個月幾乎天天加班，家人都在抱怨。', ok: G => (G.set.ot > 0 || Att.R()) && G.staff.reduce((s, p) => s + p.ot, 0) / G.staff.length > 24, c: pay_, f: G => { Att.safe(); return '先停止加班，記得重新看訂單交期'; }, e: '停止加班。趕不上的訂單要另外想辦法', p: 3 },
  tools: { t: '工具要有固定位置', x: '每次找扳手要找五分鐘。做工具板、畫線定位，大家都省時間。', r: ['op', 'tech'], ok: G => G.imp.q < .2, c: () => 18000, f: G => { G.imp.q += .1; return '人員疏失造成的不良少一成'; }, e: '人員疏失造成的不良，大約少一成' },
  proof: { t: '加一個防呆治具', x: '有人把工件放反，做完才發現。加兩根定位銷，放反就裝不進去。', r: ['op', 'qa'], ok: G => G.imp.q < .3, c: () => 26000, f: G => { G.imp.q += .15; return '放錯、漏做的不良少一成半'; }, e: '放錯、漏做的不良，大約少一成半', p: 1.3 },
  cart: { t: '換好推的推車', x: '現在的推車輪子卡卡的，一趟要兩個人推。', r: ['logi'], ok: G => G.imp.tr < .2, c: () => 32000, f: G => { G.imp.tr += .1; return '倉管每天可以多搬一成'; }, e: '倉管每天可以多搬一成', p: 1.3 },
  label: { t: '貨架貼清楚的標籤', x: '新人常常拿錯箱子，貼上顏色和編號就不會。', r: ['logi', 'op'], ok: G => G.imp.tr < .25, c: () => 6000, f: G => { G.imp.tr += .05; return '找貨變快，搬運多半成'; }, e: '找貨變快，搬運量約多 5%' },
  led: { t: '燈換成省電的 LED', x: '現在的燈又暗又耗電，檢驗看不清楚。', r: ['qa', 'tech'], ok: G => !G.imp.led, c: G => SITES[G.site].w * SITES[G.site].h * 330, f: G => { G.imp.led = 1; G.imp.e += .06; G.imp.q += .05; return '電費少 6%，檢驗也看得更清楚'; }, e: '電費少約 6%，大約一年多回本' },
  leak: { t: '修好漏氣的氣管', x: '晚上停工都聽得到嘶嘶聲，空壓機一直在跑。', r: ['tech', 'op'], ok: G => !G.imp.leak, c: () => 22000, f: G => { G.imp.leak = 1; G.imp.e += .05; return '空壓機不用一直跑，電費少 5%'; }, e: '電費少約 5%', p: 1.2 },
  vend: { t: '想要販賣機', x: '最近的便利商店走路要十分鐘，加班的時候特別不方便。', ok: () => !Wel.cnt('vend') && !Wel.cnt('snack'), c: pay_, f: () => '答應了。到「佈局」買一台放在休息室旁邊', go: 'edit', e: '要自己到佈局購買，投幣收入會進零用金' },
  meal: { t: '想要員工食堂', x: '午休出去買飯要排隊，回來只剩十分鐘能休息。', ok: G => !Wel.cnt('cant') && G.staff.length > 14, c: pay_, f: () => '答應了。到「佈局」設置食堂', go: 'edit', e: '食堂 95 萬，每人每餐補貼 65 元' },
  food: { t: '便當吃膩了', x: '外包的菜色每週都一樣，又偏油。可以自己請廚師嗎？', ok: () => Wel.meal() === 'out' && Wel.cnt('cant'), c: pay_, f: () => '答應了。先到「佈局」買廚房，再招募廚師', go: 'edit', e: '要買廚房、聘廚師，再到福利頁改成自己煮' },
  raise: { t: '薪水比同業低', x: '隔壁工廠在徵人，薪水比我們多一成，有人在考慮。', ok: G => G.staff.length > 3 && G.staff.reduce((s, p) => s + p.w / (HR.base(p.role) * HR.RANK[p.rk || 0].k * (.86 + p.sk * .15)), 0) / G.staff.length < .985, c: pay_, f: G => { all_(G, p => { p.w = Math.round(p.w * 1.03 / 100) * 100; p.mo += 4; }); return '全員加薪 3%'; }, e: '全員加薪 3%，每個月都會多這筆支出', p: 2 },
  ear: { t: '機台太吵，想要耳塞', x: '下班以後耳朵還在嗡嗡叫。', ok: G => !G.ppe.ear, c: pay_, f: G => { G.ppe.ear = 1; return '開始配發耳塞'; }, e: '每人每月約 40 元' },
  mask: { t: '粉塵多，想要口罩', x: '收工的時候鼻孔都是黑的。', ok: G => !G.ppe.mask, c: pay_, f: G => { G.ppe.mask = 1; return '開始配發防塵口罩'; }, e: '每人每月約 150 元，生病會變少' },
  boardx: { t: '做得好也該被看到', x: '出錯都會被罵，做得好卻沒有人知道。', ok: () => !Wel.cnt('board'), c: pay_, f: () => '答應了。到「佈局」放一面榮譽榜', go: 'edit', e: '榮譽榜 1.5 萬' },
  party: { t: '好久沒有一起吃飯了', x: '新來的人都還不認識，想找個機會聚一聚。', ok: G => G.day > 25 && !(G.day - G.acts.dinner < 80), c: G => ACTS.dinner.c * G.staff.length, f: G => { G.acts.dinner = G.day; G.fun = Math.min(26, G.fun + 8); all_(G, p => p.mo = Math.min(100, p.mo + 5)); return '辦了一次部門聚餐'; }, e: '每人約 650 元，大家會熟一點' },
  aid: { t: '現場沒有人會急救', x: '上次有人割傷，大家都不知道怎麼處理。', ok: () => !Wel.aidOk(), c: pay_, f: () => '答應了。到「福利 > 健康」派人受訓', go: 'crew:wel', e: '每人受訓 3,000 元。法規規定每一班至少 1 位', p: 2.5 }
};
if (typeof module !== 'undefined') Object.assign(globalThis, { Wel, SUGS, ACTS, MOOD, IVQ, IVR, ivq, FAC, DECO, nf: v => Math.round(v).toLocaleString(), wan: v => (v / 1e4).toFixed(1) + ' 萬' });
