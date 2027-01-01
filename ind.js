'use strict';
/* 產業：同一套五站骨架，換成各產業的設備、材料、客戶和用語。設備代號 saw/cnc/weld/qc/pack 代表第 1 到第 5 站。 */
let W = null;
const m$ = v => v * W.ms, q$ = v => v * W.qs, niceQ = v => { const p = 10 ** Math.floor(Math.log10(v)), r = v / p; return Math.max(1, Math.round((r < 1.5 ? 1 : r < 3.5 ? 2 : r < 7.5 ? 5 : 10) * p)); };
/* 數量少的產業保留一位小數 */
const fq = v => W && W.qs < .1 && Math.abs(v) < 30 && Math.abs(v - Math.round(v)) > .04 ? v.toFixed(1) : Math.round(v).toLocaleString('en-US');
const EQ0 = JSON.parse(JSON.stringify(EQ)), CLIENTS0 = CLIENTS.slice(), SITES0 = JSON.parse(JSON.stringify(SITES)), ROLES0 = JSON.parse(JSON.stringify(ROLES)), STQ = STAGES.map(s => s.eq);
const IND = {
  metal: {
    stg: 0, ms: 1, qs: 1, truck: 600, n: '金屬加工', risk: '機台故障、鋁價波動', prod: '鋁合金支架', unit: '件', raw: '鋁材', part: '支架', key: 'cnc', kn: 'CNC', tool: '刀具', chg: '換刀', price: 245, mat: 98, packc: 4, rawUp: '鋁價上漲', st: ['下料', 'CNC 加工', '機器人焊接', '品質檢驗', '包裝'], sn: ['下料', 'CNC', '焊接', '檢驗', '包裝'], causes: ['原料與下料', 'CNC 加工', '焊接', '', '人員與包裝'],
    help: ['conv', 'aisle', 'fork'], flow: '下料、CNC 加工、焊接、檢驗、包裝', make: '鋁材照著 1 到 7 的順序，一站一站做成支架。', noise: '檢驗台離 CNC 遠一點，比較不會漏檢。', big: 'CNC', sup: 'metal'
  },
  foam: {
    t0: 3450, tkk: 1.7, cap2: { saw: 1850, qc: 870, pack: 1850 }, crew: { weld: 3 }, stg: 0, ms: 1, qs: 1, truck: 600, n: '免洗餐具', risk: '丁烷易燃、回收料比例、原油價格', prod: '泡沫餐盒', unit: '箱', raw: '塑膠粒子', part: '餐盒', key: 'weld', kn: '成型機', tool: '模具', chg: '保養模具', price: 236, mat: 104, packc: 5, rawUp: '塑膠粒子漲價', st: ['片材押出', '片材晾曬', '餐盒成型', '外觀檢驗', '裝箱'], sn: ['片材', '晾曬', '成型', '檢驗', '裝箱'], causes: ['原料與片材', '晾曬', '成型', '', '人員與裝箱'],
    help: ['crush', 'silo', 'pell', 'imm', 'conv', 'aisle', 'fork'], flow: '片材押出、片材晾曬、餐盒成型、外觀檢驗、裝箱', make: '塑膠粒子加丁烷發泡成片材，晾曬後加熱成型，再檢驗裝箱。', noise: '檢驗台離成型機遠一點，比較不會漏檢。', big: '成型機', sup: 'foam',
    eq: {
      saw: { n: '片材機', w: 2, h: 8, price: 480e4, cap: 1280, ops: [[1.75, 5.2], [1.75, -3.4]], kw: 95, mv: 120000, d: '塑膠粒子熔化、加丁烷發泡，拉成泡沫片材捲', sp: 'sheet' },
      cnc: { n: '片材晾曬區', out: 1, w: 2, h: 3, price: 0, cap: 480, ops: [], kw: .5, mv: 8000, d: '新片材要晾曬，讓丁烷散掉、厚度穩定', sp: 'dry' },
      weld: { n: '成型機', w: 2, h: 6, price: 230e4, cap: 690, ops: [[1.9, .9]], kw: 60, mv: 80000, d: '片材加熱後壓成餐盒，再沖切分開', sp: 'form' },
      qc: { n: '檢驗台', cap: 400, d: '挑出破洞、變形、厚薄不均的餐盒' },
      pack: { n: '裝箱線', cap: 1300, price: 36e4, d: '套袋、裝箱、封箱，由成型機的作業員負責' },
      rack: { n: '粒子料架', d: '放塑膠粒子，每座 3,000 箱份', sp: 'bag' },
      gas: { n: '丁烷區', out: 1, w: 2, h: 2, price: 0, mv: 90000, kw: 1, d: '發泡用的丁烷鋼瓶。易燃，要通風、離熱源遠', sp: 'gas1' },
      crush: { n: '破碎機', w: 2, h: 2, price: 22e4, mv: 12000, kw: 15, ops: [[1.35, .1]], d: '把成型剩下的邊料和不良品打碎', sp: 'crush1' },
      silo: { n: '料斗', w: 2, h: 2, price: 12e4, mv: 15000, d: '存放破碎後的碎料。前面接破碎機，後面接造粒機', sp: 'silo' },
      pell: { n: '造粒機', w: 1, h: 5, price: 88e4, mv: 40000, kw: 45, ops: [[1.0, 1.2]], d: '把碎料熔化、拉條、切成粒子，摻回原料', sp: 'pell1' },
      imm: { n: '注塑機', w: 2, h: 4, price: 210e4, mv: 60000, kw: 32, d: '自動做杯子、叉子、湯匙、蓋子並自動包裝，每台 1 人顧', sp: 'inj' }
    },
    body: { saw: [-1.5, -7.6, 1.5, 7.2], cnc: [-1.9, -2.9, 1.9, 2.9], weld: [-1.2, -5.8, 1.2, 5.6], gas: [-1.9, -1.9, 1.9, 1.9], crush: [-1.2, -1.2, 1.2, 1.2], silo: [-1.6, -1.6, 1.7, 1.5], pell: [-.5, -4.6, .5, 4.7], imm: [-1.4, -3.8, 1.5, 3.6] },
    lamp: { saw: [-.95, 3.7, 2.6], weld: [-.9, .55, 2.75] }, hgt: { saw: 2.5, cnc: 2, weld: 2.7, gas: 2.9, crush: 2.1, silo: 4.6, pell: 1.6, imm: 2.4 },
    clients: [
      { n: '便當連鎖店', at: '台北市', sz: 1.2, pf: .96, terms: 45, ph: 0 }, { n: '餐具批發商', at: '彰化縣', sz: 1.1, pf: .94, terms: 30, ph: 2 }, { n: '夜市攤商聯盟', at: '台中市', sz: .5, pf: 1.09, terms: 15, ph: 4 },
      { n: '團膳公司', at: '桃園市', sz: 1.3, pf: .97, terms: 75, ph: 6 }, { n: '早餐加盟總部', at: '新北市', sz: .8, pf: 1.02, terms: 60, ph: 8 }, { n: '東南亞外銷商（高雄港）', at: '高雄市', sz: 1.2, pf: 1.06, terms: 60, ph: 10, fx: 1 }
    ],
    guide: {
      rack: { spr: 'bag3_0', in: '進貨門', i: '塑膠粒子', o: '塑膠粒子', do: '存放一包一包的塑膠粒子。斷料時片材機要停機清料，重開很浪費。', who: '不用操作員，由倉管搬料', tip: ['放在進貨門和片材機之間。', '太少會斷料，太多會占空間、壓住現金。'] },
      saw: { spr: 'sheet1_0', i: '塑膠粒子', o: '泡沫片材捲', do: '兩支螺桿把粒子熔化，注入丁烷發泡，吹成圓筒再剖開，捲成片材。', who: '每台 1 位作業員，顧溫度、壓力和換捲', tip: ['戶外要有丁烷區才能生產。', '一台可以供應約 2 台成型機。', '機身長 16 公尺，先決定它的位置再排其他站。'] },
      cnc: { spr: 'dry1_0', i: '新片材捲', o: '晾曬好的片材', do: '剛做好的片材裡還有丁烷，厚度也不穩。放在戶外遮雨棚下晾曬，讓氣體散掉、空氣進去。', who: '不用操作員，倉管負責搬進搬出', tip: ['晾越久品質越穩，但同一塊地能放的量就變少。', '一定在戶外，四面通風。離廠房近，搬運就省。', '面積越大，每天能晾越多。到「戶外廠區」改大小。', '晾曬是用空間換品質，常常是這種工廠的隱形瓶頸。'] },
      weld: { spr: 'form1_0', i: '晾曬好的片材', o: '餐盒', do: '片材進加熱爐變軟，用模具壓成餐盒，再沖切分開。剩下的邊料約占三成。', who: '每台 4 位作業員，取件、堆疊、套袋和裝箱都由他們做', tip: ['通常是全廠最慢的一站，停機的影響最大。', '模具會磨損，太晚保養會做出破邊。', '邊料送去破碎、造粒，可以省下大筆材料費。'] },
      qc: { spr: 'qc1_0', i: '餐盒', o: '合格品', do: '看有沒有破洞、變形、厚薄不均，把不良品擋在廠內。', who: '每台成型機配 1 位成品檢，品管比作業員抓得準', tip: ['一台約能配半台成型機。', '離片材機和成型機遠一點，比較專心。'] },
      pack: { spr: 'pack1_0', i: '合格品', o: '裝箱成品', do: '套塑膠袋、裝箱、封箱，準備出貨。泡沫餐盒很輕但很占空間。', who: '不用另外配人，由成型機的作業員裝箱', tip: ['一台就能應付約 2 台成型機。', '放在檢驗台和成品區中間。'] },
      gas: { spr: 'gas1_0', do: '存放發泡用的丁烷鋼瓶，用管線送到片材機。沒有它，片材機不能開。', who: '不用操作員，維修技師負責檢查', tip: ['丁烷比空氣重，漏出來會積在地面，一定要通風。', '放在戶外，離廠房和晾片區 10 公尺以上比較安全。', '到「產線 > 安全」裝氣體偵測器和防爆排風。'] },
      crush: { spr: 'crush1_0', do: '把成型剩的邊料和不良品打成碎片，體積變小才好處理。', who: '不用另外配人，由片機的作業員順便顧', tip: ['旁邊放廢料料倉，碎料吹進料倉存著，再送造粒機。', '噪音大，離檢驗台遠一點。'] },
      silo: { spr: 'silo2_0', do: '破碎機把碎料用風管吹進來存著，造粒機要用時從底下送出去。從側面的觀察窗可以看到還剩多少。', who: '不用操作員', tip: ['放在破碎機和造粒機中間，風管最短。', '造粒機停機時，料倉可以先接住兩天多的碎料。', '滿了以後多的廢料只能請人載走，就省不到材料費。'] },
      pell: { spr: 'pell1_0', do: '碎料熔化後拉成細條，冷卻、切成粒子，摻回新料再用。', who: '不用另外配人，由片機的作業員順便顧', tip: ['回收料越多，材料費越低，但片材容易破。', '到「產線 > 材料」調整摻入比例。'] },
      imm: { spr: 'inj1_0', do: '塑膠粒子射進模具，做成杯子、叉子、湯匙、蓋子，自動取出、自動包裝。', who: '每台 1 位作業員', tip: ['和餐盒的主流程分開，自己一條線。', '換產品要換模具，停機半天。', '四種產品都有每日銷量上限，分散生產比較好賣。'] }
    }
  }
};
/* 注塑品：price 每箱售價、mat 每箱材料、cap 每台每天箱數、dem 每天市場需求（小型廠房） */
const INJ = [
  { n: '塑膠杯', price: 510, mat: 300, cap: 42, dem: 60, e: 'cup' }, { n: '叉子', price: 430, mat: 235, cap: 40, dem: 38 }, { n: '湯匙', price: 430, mat: 238, cap: 40, dem: 48 }, { n: '杯蓋', price: 395, mat: 205, cap: 44, dem: 55 }
];
/* 建議佈局的設備總價，用來推算需要多少資金 */
const utilCost = z => { const u = Util.sup(z); return u.n * (EQ.panel.price + (u.hasA ? EQ.comp.price : 0) + (u.hasW ? EQ.tower.price : 0)) + ({ s: 34, m: 80, l: 210, xl: 420 }[z] * (UTC.e + UTC.a + (u.hasW ? UTC.w : 0)) + { s: 14, m: 34, l: 85, xl: 170 }[z] * LAMPC) * W.ms; };
const presetCost = (k, z) => Layout.auto(z).reduce((s, o) => s + EQ[o.t].price, 0) + utilCost(z) + (k === 'foam' ? Yard.cost({ site: z, yard: Yard.plan(k, z) }) : 0);
let FLOW = ['rack', 'saw', 'cnc', 'weld', 'qc', 'pack', 'store'], HELP = IND.metal.help, GUIDE0 = null, CAUSEB = null;
const IW = () => W; /* 目前的產業；畫面程式裡的 W 是寬度，要用這個 */
/* v：1 是 2026 年底以前開的工廠（人少、產量小），2 是照真實人數和面積重新算過的工廠 */
const TGT1 = { s: 640, m: 1250, l: 2400, xl: 4200 }, tgtOf = z => q$(W.v < 2 || W.ms > 1 ? TGT1[z] : (W.t0 || 1500) * SZK[z]);
/* 人數照真實的一班人數算以後，材料佔售價的比例要跟著調，淨利才會落在合理的範圍 */
const MK = { metal: .86, mold: .8, drink: .92, plastic: .96, brake: .96, foam: .98, bike: .94, car: .94, scooter: .96, fridge: .96, pcb: .98 };
function setInd(k, v = 2) {
  const I = IND[k] || IND.metal; if (W === I && I.v === v) return I; W = I; I.k = k; I.v = v; I.o0 = I.o0 || { mat: I.mat, truck: I.truck };
  for (const t in EQ) if (!EQ0[t]) delete EQ[t]; for (const t in EQ0) { for (const q in EQ[t]) delete EQ[t][q]; Object.assign(EQ[t], JSON.parse(JSON.stringify(EQ0[t]))); }
  for (const t in I.eq || {}) EQ[t] = Object.assign(EQ[t] || {}, JSON.parse(JSON.stringify(I.eq[t])));
  I.mat = I.o0.mat * (v > 1 ? MK[k] || 1 : 1); I.truck = I.o0.truck; if (v > 1 && I.ms === 1) {  I.truck = Math.round(I.truck * (I.tkk || 1)); const cw = I.crew || { cnc: 2, weld: 2 }; for (const t in cw) { const e = EQ[t], p = e.ops[e.ops.length - 1], b = (I.body || {})[t]; for (let i = 0; i < cw[t]; i++) { const y = -e.h + 1 + (e.h * 2 - 2) * (i + .5) / cw[t]; e.ops.push([-Math.max(e.w * .72, p ? Math.abs(p[0]) : 0), +y.toFixed(2)]); } } const dn = (I.t0 || 1500) / 640; if (k === 'foam') { EQ.pack.p0 = EQ.pack.ops; EQ.saw.ops = EQ.saw.ops.slice(0, 1); EQ.qc.ops = EQ.qc.ops.slice(0, 1); EQ.pack.ops = []; EQ.crush.ops = []; EQ.pell.ops = []; } EQ.rack.store *= dn; EQ.store.fg *= dn; for (const t in I.cap2 || {}) EQ[t].cap = I.cap2[t]; }
  MS.apply(I); if (I.stg) for (const t in EQ) for (const q of ['price', 'mv']) if (EQ[t][q]) EQ[t][q] *= I.ms;
  (I.swap ? ['saw', 'cnc', 'weld', 'pack', 'qc'] : STQ).forEach((t, i) => { STAGES[i].eq = t; EQ[t].st = i; }); FLOW = ['rack', ...STAGES.map(s => s.eq), 'store'];
  for (const r in ROLES0) ROLES[r].w = ROLES0[r].w * I.ms;
  for (const z in SITES0) { Object.assign(SITES[z], SITES0[z]); LOT[z] = LOT0[z]; if (I.stg || I.own || v > 1) { const c = SITES[z], p = presetCost(k, z); c.rent = SITES0[z].rent * I.ms * (I.stg > 2 ? .8 : 1); c.ping = SITES0[z].ping * 1; c.own = Math.ceil((p * .42 + 2.8 * 21 * I.price * tgtOf(z) * .8) / 1e6) * 1e6; c.loan = Math.ceil(p * .62 / 1e6) * 1e6; } else SITES[z].own += Math.ceil(utilCost(z) * .8 / 1e5) * 1e5; }
  I.st.forEach((n, i) => STAGES[i].n = n); BASE_PRICE = I.price; MAT = I.mat; PACKC = I.packc; CLIENTS.splice(0, 99, ...(I.clients || CLIENTS0)); for (const c of CLIENTS) if (c.at && !Object.getOwnPropertyDescriptor(c, 'km')) Object.defineProperty(c, 'km', { get() { return TW.km(Sim.G && Sim.G.county, this.at); }, enumerable: false });
  HELP = I.help.filter(t => t !== 'brk' && t !== 'cant').flatMap(t => t === 'aisle' ? ['aisle', 'lane'] : [t]);
  if (typeof CAUSES !== 'undefined') { CAUSEB = CAUSEB || { ...CAUSE }; Object.assign(CAUSE, CAUSEB, CAUSES[k] || {}); }
  if (typeof GUIDE !== 'undefined') { GUIDE0 = GUIDE0 || { ...GUIDE }; for (const t in GUIDE) delete GUIDE[t]; Object.assign(GUIDE, GUIDE0, I.guide || {}); } return I;
}
if (typeof module !== 'undefined') { Object.assign(globalThis, { IND, INJ, setInd, tgtOf, TGT1, m$, q$, niceQ, fq, SITES0 }); Object.defineProperty(globalThis, 'FLOW', { get: () => FLOW }); void ({}); Object.defineProperty(globalThis, 'W', { get: () => W }); Object.defineProperty(globalThis, 'HELP', { get: () => HELP }); }
