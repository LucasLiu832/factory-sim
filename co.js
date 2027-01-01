'use strict';
/* 公司：識別標誌、制服、防護具、供應商、品質原因。公司名稱與供應商都是虛構。 */
const SUPS = {
  metal: [
    { n: '高昇鋁業', d: '中型鋁材廠，價格和交期都中等', k: 1, lead: 4, late: .05, q: .010, moq: 2000 },
    { n: '北成鋁材', d: '大廠，每批附材質證明', k: 1.07, lead: 5, late: .02, q: .003, moq: 4000 },
    { n: '大里材料行', d: '在地材料行，少量也送', k: 1.13, lead: 2, late: .03, q: .012, moq: 1000 },
    { n: '順溪貿易', d: '進口料，便宜但船期不穩', k: .91, lead: 12, late: .17, q: .030, moq: 8000 }
  ],
  foam: [
    { n: '台石塑料', d: '石化大廠的經銷商，價格和交期都中等', k: 1, lead: 4, late: .05, q: .008, moq: 2000 },
    { n: '永聚化工', d: '大廠直供，每批附檢驗報告', k: 1.06, lead: 5, late: .02, q: .002, moq: 4000 },
    { n: '鹿港塑膠行', d: '在地盤商，少量也送', k: 1.12, lead: 2, late: .03, q: .010, moq: 1000 },
    { n: '海運原料行', d: '進口次級料，便宜但船期不穩', k: .90, lead: 12, late: .17, q: .032, moq: 8000 }
  ]
};
/* 不良的五個來源。sy 是客戶會看到的現象，fix 是對策 */
const CAUSE = {
  raw:  { n: '原料', sy: '加工面有砂孔，摸起來粗糙', fix: '要求供應商改善，加嚴進料檢驗', tip: '換穩定的供應商，或把進料檢驗調高。' },
  tool: { n: '刀具磨損', sy: '孔徑偏大，邊緣有毛邊', fix: '提早換刀，加首件檢查', tip: '把換刀時機調早。' },
  mach: { n: '機台狀況', sy: '同一批尺寸忽大忽小', fix: '校正機台精度', tip: '增加保養次數，機況低的先大修。' },
  man:  { n: '人員疏失', sy: '漏鑽一個孔，還混到別的料號', fix: '重新訓練，加防呆治具', tip: '減少加班、讓人休息、派熟手。' },
  proc: { n: '焊接製程', sy: '焊道有氣孔，受力會裂', fix: '重新設定焊接參數', tip: '第三位品管會負責製程巡檢，可以減少這一類。' }
};
const CAUSES = {
  foam: {
    raw:  { n: '原料與回收料', sy: '餐盒有黑點，一折就破', fix: '降低回收料比例，加強篩網過濾', tip: '回收料摻少一點，或換品質穩定的供應商。' },
    tool: { n: '模具磨損', sy: '盒邊有毛邊，扣不緊', fix: '重修沖切刀模', tip: '把保養模具的時機調早。' },
    mach: { n: '機台溫度', sy: '同一批有的厚有的薄', fix: '校正加熱爐溫度', tip: '增加保養次數，機況低的先大修。' },
    man:  { n: '人員疏失', sy: '數量不足，還混到別的尺寸', fix: '重新訓練，裝箱加秤重防呆', tip: '減少加班、讓人休息、派熟手。' },
    proc: { n: '片材晾曬', sy: '裝熱食後盒子變形、鼓起來', fix: '延長晾曬時間，先進先出', tip: '到「產線 > 材料」把晾曬天數加長。' }
  }
};
const PPE = {
  helm:  { n: '安全帽', c: 15, r: 1.35, d: '防掉落物、撞到頭' },
  gog:   { n: '護目鏡', c: 30, r: 1.5, d: '防碎屑飛進眼睛' },
  glove: { n: '防切割手套', c: 120, r: 1.6, d: '搬料、清料用。操作旋轉的機台時不能戴，會被捲入' },
  shoe:  { n: '安全鞋', c: 100, r: 1.35, d: '鋼頭，防重物砸腳' },
  ear:   { n: '耳塞', c: 40, r: 1, d: '長期噪音會傷聽力，也比較容易累' },
  mask:  { n: '防塵口罩', c: 150, r: 1, d: '現場粉塵和煙多，少生病' }
};
const PAL = ['#1F3A5F', '#0F5E57', '#3C4A52', '#6B2E2E', '#2F5D3A', '#5B4A86', '#8A5A1E', '#C9CED1'], HPAL = ['#F2F2EC', '#F4B41A', '#2467B3', '#C8321F', '#2E8B57', '#E8762C'], VPAL = ['#F26A1B', '#C6E02B', '#E03A2E', '#2E86DE', '#E0457B', '#8E63C7', '#1FA08A'];
const MARK = {
  shape: { round: '圓形', hex: '六角', shield: '盾形', square: '方形', none: '不加框' }, sym: { gear: '齒輪', bolt: '閃電', peak: '山形', arrow: '箭頭', leaf: '葉子', cube: '方塊', word: '文字' },
  P: {
    round: 'M50 4a46 46 0 100 92 46 46 0 000-92z', hex: 'M50 3l41 23.500v47L50 97 9 73.500v-47z', shield: 'M50 4l40 13v30c0 24-16 40-40 49C26 87 10 71 10 47V17z', square: 'M18 6h64a12 12 0 0112 12v64a12 12 0 01-12 12H18A12 12 0 016 82V18A12 12 0 0118 6z',
    gear: 'M45 22h10l2 8 6 2.500 7-4.500 7 7-4.500 7 2.500 6 8 2v10l-8 2-2.500 6 4.500 7-7 7-7-4.500-6 2.500-2 8H45l-2-8-6-2.500-7 4.500-7-7 4.500-7-2.500-6-8-2V50l8-2 2.500-6-4.500-7 7-7 7 4.500 6-2.500zM50 43a12 12 0 100 24 12 12 0 000-24z',
    bolt: 'M56 20L30 56h16l-4 26 28-38H54z', peak: 'M20 72l22-38 11 18 7-11 20 31z', arrow: 'M50 22l26 26H61v30H39V48H24z', leaf: 'M76 24c-34 0-52 14-52 34 0 5 1 9 3 12 7-15 18-25 33-31-13 8-23 19-29 35 4 2 8 3 12 3 24 0 34-22 33-53z', cube: 'M50 22l25 14v28L50 78 25 64V36zM50 29l-17 9.500L50 48l17-9.500zM31 44v17l16 9V53zM69 44l-16 9v17l16-9z'
  }
};
const CO = {
  /* 背心分部門，安全帽只分職級：作業員、班長、組長、課長、部長、廠長 */
  VD: { mfg: '#F26A1B', qa: '#C6E02B', mt: '#2E86DE', wh: '#E0457B', ad: '#8E63C7' }, HAT: ['#F2F2EC', '#F4B41A', '#2467B3', '#2E8B57', '#E8762C', '#C8321F'], RKN: ['作業員', '班長', '組長', '課長', '部長', '廠長'],
  dept: p => { const d = HR.DEPT.find(d => d[2].includes(p.role)); return d ? d[0] : 'ad'; }, vestOf: p => (Sim.G.brand.vd || CO.VD)[CO.dept(p)] || '#F26A1B', /* 每個部門自己決定穿不穿背心 */
  VN: ['mfg', 'qa', 'mt', 'wh', 'ad'], vstD: d => { const b = Sim.G.brand; return !!(b.vw ? b.vw[d] : b.vest); }, vst: p => CO.vstD(CO.dept(p)), vstK: g => { const b = g.brand, n = g.staff ? g.staff.length : 0; if (!b.vw) return b.vest ? 1 : 0; return n ? g.staff.filter(p => b.vw[CO.dept(p)]).length / n : CO.VN.filter(k => b.vw[k]).length / 5; },
  hatOf: p => (Sim.G.brand.hat || CO.HAT)[CO.rkOf(p)],
  fixB(b) { if (!b.vw) { b.vw = {}; for (const k of CO.VN) b.vw[k] = b.vest ? 1 : 0; } if (!b.vd) b.vd = { ...CO.VD, ...(b.vc ? { mfg: b.vc } : {}) }; if (!b.hat) { b.hat = CO.HAT.slice(); if (b.helm) { b.hat[0] = b.helm.op || b.hat[0]; if (b.helm.lead) b.hat[1] = b.helm.lead; if (b.helm.mgr) b.hat[5] = b.helm.mgr; } } return b; },
  /* 招牌上的公司名稱：太長就把字縮小，全部都要看得到。回傳寬度 */
  fit(c, s, px, max, min = .5) { const f = v => { c.font = `700 ${v}px "Noto Sans TC",sans-serif`; return c.measureText(s).width; }; let w = f(px); if (w > max) w = f(Math.max(px * min, px * max / w)); return Math.min(max, w); },
  brand: () => ({ n: '我的工廠', shape: 'hex', sym: 'gear', tx: '鋼', c1: '#F4A622', c2: '#14191B', uni: '#1F3A5F', pants: '#2A3036', vest: 1, vw: { mfg: 1, qa: 1, mt: 1, wh: 1, ad: 1 }, vd: { ...CO.VD }, hat: CO.HAT.slice(), glove: '#D9D3C4' }),
  ppe: () => ({ helm: 1, gog: 1, glove: 1, shoe: 1, ear: 0, mask: 0 }),
  sup: ind => (SUPS[ind] || SUPS.metal).map(() => ({ k: 1, n: 0, late: 0, bad: 0, q: 0, qn: 0 })),
  esc: t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'),
  svg(b, s = 64) { const w = b.sym === 'word', sh = b.shape !== 'none'; return `<svg width="${s}" height="${s}" viewBox="0 0 100 100" role="img" aria-label="公司標誌">${sh ? `<path d="${MARK.P[b.shape]}" fill="${b.c1}"/>` : ''}${w ? `<text x="50" y="${[...b.tx].length > 1 ? 63 : 70}" text-anchor="middle" font-family="Noto Sans TC,sans-serif" font-weight="700" font-size="${[...b.tx].length > 1 ? 36 : 56}" fill="${sh ? b.c2 : b.c1}">${CO.esc(b.tx)}</text>` : `<path fill-rule="evenodd" d="${MARK.P[b.sym]}" fill="${sh ? b.c2 : b.c1}"/>`}</svg>`; },
  /* 畫在 canvas 上，單位方塊 100 × 100 */
  draw(cx, b) { const sh = b.shape !== 'none'; if (sh) { cx.fillStyle = b.c1; cx.fill(new Path2D(MARK.P[b.shape])); } cx.fillStyle = sh ? b.c2 : b.c1; if (b.sym === 'word') { const k = [...b.tx].length > 1; cx.font = `700 ${k ? 36 : 56}px "Noto Sans TC",sans-serif`; cx.textAlign = 'center'; cx.textBaseline = 'alphabetic'; cx.fillText(b.tx, 50, k ? 63 : 70); } else cx.fill(new Path2D(MARK.P[b.sym]), 'evenodd'); },
  rkOf: p => p.role === 'mgr' ? 5 : Math.min(4, p.rk || 0),
  /* 沒戴的防護具讓受傷機率變成幾倍 */
  risk: g => Object.keys(PPE).reduce((s, k) => s * (g.ppe[k] ? 1 : PPE[k].r), 1),
  ppeCost: g => Object.keys(PPE).reduce((s, k) => s + (g.ppe[k] ? PPE[k].c : 0), 0) + Math.round(25 * CO.vstK(g)) + 180,
  LV: [0, 1, 1.25, 1.5], UPK: [0, .45, .7], UPD: [0, 16, 24], BDK: [0, 1, .7, .5]
};
if (typeof module !== 'undefined') Object.assign(globalThis, { SUPS, CAUSE, CAUSES, PPE, PAL, HPAL, VPAL, MARK, CO });
