'use strict';
/* 靜態資料：場地、設備、站別、客戶、職務。格子 1 格 = 2 公尺。 */
const CELL = 2;
const SITES = {
  s: { n: '小型', ping: 305, w: 14, h: 18, rent: 130000, kw: 400, maxStaff: 99, lo: 50, own: 1150e4, loan: 1200e4 },
  m: { n: '中型', ping: 929, w: 24, h: 32, rent: 430000, kw: 900, maxStaff: 299, lo: 100, own: 1700e4, loan: 2000e4 },
  l: { n: '大型', ping: 1810, w: 34, h: 44, rent: 860000, kw: 1800, maxStaff: 500, lo: 300, own: 3800e4, loan: 4600e4 },
  xl: { n: '超級', ping: 3088, w: 44, h: 58, rent: 1450000, kw: 3000, maxStaff: 900, lo: 500, own: 8000e4, loan: 9000e4 }
};
/* 各種大小跟小型比是幾倍；數量少的地方用 KS 取整 */
const SZK = { s: 1, m: 3, l: 6, xl: 10 }, SZ = ['s', 'm', 'l', 'xl'];
/* 依廠房面積判斷現在算哪一種大小（擴建以後會升級） */
const tierOf = m2 => m2 >= 8200 ? 'xl' : m2 >= 4600 ? 'l' : m2 >= 2100 ? 'm' : 's';
/* w,h：旋轉 0 時佔的格數；ops：操作員站的位置（公尺，相對中心） */
const EQ = {
  saw:  { n: '鋸床', st: 0, w: 2, h: 2, price: 60e4, cap: 1180, ops: [[1.35, -.45], [1.35, .55]], kw: 8, mv: 15000, d: '把鋁材切成胚料，2 人操作' },
  cnc:  { n: 'CNC', st: 1, w: 2, h: 3, price: 280e4, cap: 177, ops: [[1.35, .9]], kw: 22, mv: 45000, d: '精密切削，通常是全廠最慢的一站' },
  weld: { n: '焊接手臂', st: 2, w: 2, h: 2, price: 160e4, cap: 380, ops: [[1.6, 0]], kw: 14, mv: 30000, d: '機器人焊接，1 人上下料' },
  qc:   { n: '檢驗台', st: 3, w: 1, h: 2, price: 9e4, cap: 334, ops: [[.72, -.3]], kw: 1, mv: 3000, d: '把不良品擋在廠內，怕吵' },
  pack: { n: '包裝線', st: 4, w: 2, h: 3, price: 40e4, cap: 1240, ops: [[.95, .1], [-.95, .3]], kw: 5, mv: 12000, d: '裝箱封箱，2 人操作' },
  conv: { n: '輸送帶', w: 1, h: 1, price: 2.5e4, kw: .3, mv: 1000, d: '物料走在上面幾乎不花人力，但人不能穿越' },
  rack: { n: '料架', w: 1, h: 2, price: 6e4, mv: 3000, store: 3000, d: '放鋁材，每座 3,000 件份' },
  store:{ n: '成品區', w: 1, h: 1, price: 0, mv: 0, fg: 500, d: '放成品，每格 500 件' },
  brk:  { n: '休息室', w: 3, h: 3, price: 35e4, mv: 40000, d: '離產線近，員工恢復比較快' },
  cant: { n: '食堂', w: 4, h: 3, price: 95e4, mv: 60000, d: '員工在廠內吃飯，下午比較有精神' },
  fork: { n: '堆高機', w: 1, h: 2, price: 65e4, mv: 0, d: '1 名倉管可以搬 2.2 倍的貨' },
  aisle:{ n: '走道', w: 1, h: 1, price: 0, mv: 0, d: '人和手推車走的路，走得快又比較安全' },
  lane: { n: '堆高機路線', w: 1, h: 1, price: 0, mv: 0, d: '只給堆高機走。人要過去，只能走斑馬線' }
};
/* 畫在地上的東西，不占空間 */
const FLR = t => t === 'aisle' || t === 'lane';
const STAGES = [
  { n: '下料', eq: 'saw' }, { n: 'CNC 加工', eq: 'cnc' }, { n: '機器人焊接', eq: 'weld' }, { n: '品質檢驗', eq: 'qc' }, { n: '包裝', eq: 'pack' }
];
const ROLES = {
  op:   { n: '作業員', w: 34000, d: '操作機台' },
  tech: { n: '維修技師', w: 52000, d: '修機台、做保養' },
  qa:   { n: '品管', w: 42000, d: '檢驗，抓不良品比較準' },
  logi: { n: '倉管物流', w: 38000, d: '搬料、上貨' },
  sales:{ n: '業務', w: 48000, d: '帶來詢價，議價成功率較高' },
  mgr:  { n: '廠長', w: 78000, d: '減少偷懶，提升士氣' }
};
const MIN_WAGE = [30900, 32100, 33300];
/* 客戶：at 所在縣市（里程由 tw.js 算）、sz 訂單大小、pf 價格係數、terms 收款天數 */
const CLIENTS = [
  { n: '機車零件廠', at: '台中市', sz: 1.2, pf: .955, terms: 60, ph: 0 },
  { n: '工具機廠', at: '彰化縣', sz: .8, pf: 1.02, terms: 60, ph: 2 },
  { n: '五金通路', at: '新北市', sz: .6, pf: 1.08, terms: 30, ph: 4 },
  { n: '電動機車廠', at: '桃園市', sz: 1.4, pf: .95, terms: 90, ph: 6 },
  { n: '自行車廠', at: '苗栗縣', sz: .7, pf: 1.0, terms: 45, ph: 8 },
  { n: '日本外銷商（高雄港）', at: '高雄市', sz: 1.0, pf: 1.12, terms: 60, ph: 10, fx: 1 }
];
let BASE_PRICE = 245, MAT = 98, PACKC = 4; const KWH = 4.2, TRUCK = 600;
const SEASON = [.96, .82, 1.05, 1.04, 1.0, .96, .94, .97, 1.06, 1.1, 1.08, 1.02];
const SUR = '陳林黃張李王吳劉蔡楊許鄭謝郭洪邱曾廖賴徐周葉蘇莊江何蕭羅高簡'.split('');
const GIV = '建宏 淑芬 志強 雅婷 俊傑 美玲 家豪 怡君 冠宇 佩珊 文雄 秀英 明哲 欣怡 承恩 惠雯 宗翰 詩涵 柏翰 麗華 信宏 玉珍 國華 思妤 嘉偉 靜宜 志明 婉婷 永福 曉雯'.split(' ');
const TRAITS = { steady: '穩定', lazy: '愛摸魚', quick: '學得快', frail: '容易請假', loyal: '忠誠', hot: '脾氣急' };
/* 越困難越接近真實：要管的規則變多，不是只有意外變多。
   iv 面試可以問幾題、nw 新人前十天的效率、heat 夏天悶熱與夏月電價、vat 營業稅與客戶稽核、th 各階段解鎖下一階段要的淨利率 */
const DIFFS = {
  easy: { n: '簡單', p: .55, cash: 1.25, iv: 4, nw: 1, heat: 0, vat: 0, th: [.03, .05, .06, .07], d: '先學會基本流程', r: ['意外比較少，資金多 25%', '面試 4 題都能問', '零用金自動補足'] },
  real: { n: '普通', p: 1, cash: 1, iv: 3, nw: .85, heat: 1, vat: 0, th: [.05, .07, .09, .1], d: '接近一般工廠的情況', r: ['意外照現實的頻率發生', '新人前兩週比較慢，要有人帶', '夏天悶熱會累，6 到 9 月電費較高', '面試只能問 3 題'] },
  hard: { n: '困難', p: 1.35, cash: .92, iv: 2, nw: .7, heat: 1, vat: 1, th: [.06, .09, .11, .13], d: '最接近真實經營', r: ['包含普通的全部規則', '每兩個月要繳營業稅，錢沒收到也要先繳', '客戶會來廠稽核，沒過會少訂單', '零用金要自己撥款', '面試只能問 2 題，新人更慢上手'] }
};
if (typeof module !== 'undefined') Object.assign(globalThis, { SZK, SZ, tierOf, FLR, CELL, SITES, EQ, STAGES, ROLES, MIN_WAGE, CLIENTS, BASE_PRICE, MAT, PACKC, KWH, TRUCK, SEASON, SUR, GIV, TRAITS, DIFFS });
