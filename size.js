'use strict';
/* 設備大小與進出料口。座標單位仍是 2 公尺，但可以放在半格（1 公尺）上。
   o.sz：1 小、2 中、3 大；o.q：1 公尺見方的走道格；o.pi、o.po：人工站自己選的進料邊、出料邊 */
const MS = {
  K: { 1: { n: '小', c: 1, kw: 1, p: 1, k: 1 }, 2: { n: '中', c: 1.6, kw: 1.4, p: 330 / 230, k: 13 / 11 }, 3: { n: '大', c: 2.4, kw: 1.8, p: 440 / 230, k: 15 / 11 } },
  /* 瘦下來的人工站和小設備（公尺） */
  SLIM: { qc: [1, 3], pack: [3, 6], comp: [2, 3], panel: [1, 1] }, FOAM: { weld: [4, 11], pell: [2, 9], silo: [4, 3], crush: [3, 4] },
  apply(I) {
    for (const t in EQ) { const e = EQ[t], own = I.eq && I.eq[t] && I.eq[t].w, s = I.k === 'foam' && this.FOAM[t] || !own && this.SLIM[t]; e.w0 = e.w; e.h0 = e.h; if (s && s[0] / 2 <= e.w && s[1] / 2 <= e.h) { e.w = s[0] / 2; e.h = s[1] / 2; } delete e.zs; }
    for (const t of ['saw', 'cnc', 'weld', 'imm', 'pell']) { const e = EQ[t]; if (!e || e.out || t !== 'imm' && t !== 'pell' && !(e.ops && e.ops.length && e.kw > 3)) continue; const r = v => Math.round(v * 2) / 2, h2 = Math.max(e.h + .5, r(e.h * 13 / 11)); e.zs = { 2: [e.w, h2], 3: [e.w + .5, Math.max(h2 + .5, r(e.h * 15 / 11))] }; }
    /* 進出料口：長條的機器一頭進、一頭出；方正的機器都在正面；組裝台是人工站 */
    this.PT = { ...this.P0 }; this.HAND = { ...this.H0 }; this.PN = { ...this.N0 }; for (const t of ['saw', 'cnc', 'weld']) { const e = EQ[t]; if (!e || e.out) { if (e) delete this.PT[t]; continue; } if (/(組裝台|修邊台)$/.test(e.n)) { this.HAND[t] = 1; this.PT[t] = ['b', 'd']; this.PN[t] = ['任一邊', '任一邊']; } else if (Math.max(e.w, e.h) <= 3) { this.PT[t] = ['b', 'b']; this.PN[t] = ['正面上料', '正面取件']; } }
  },
  can: t => !!(EQ[t] && EQ[t].zs), z: o => o.sz > 1 && EQ[o.t].zs ? o.sz : 1, nm(o) { return EQ[o.t].n + (this.can(o.t) ? '（' + this.K[this.z(o)].n + '）' : ''); },
  k(o) { return this.K[this.z(o)].k; }, cap(o) { return EQ[o.t].cap * this.K[this.z(o)].c; }, kw(o) { return (EQ[o.t].kw || 0) * this.K[this.z(o)].kw; }, mv(o) { return EQ[o.t].mv * (o.q ? .5 : this.K[this.z(o)].p); },
  price(o) { const e = EQ[o.t], z = this.z(o); return o.q ? e.price / 2 : z > 1 ? Math.round(e.price * this.K[z].p / 1e4) * 1e4 : e.price; },
  /* 大型的機器多一個人；位置接在最後一位旁邊 */
  ops(o) { const p = EQ[o.t].ops; if (!p || p.length < 2 || W.k === 'foam' && W.v > 1 || this.z(o) < 3) return p; if (!p.x3) { const a = p[p.length - 1], b = p[p.length - 2]; Object.defineProperty(p, 'x3', { value: p.concat([[-a[0] || b[0], a[1]]]), enumerable: false }); } return p.x3; },
  /* ---------- 進出料口 ---------- */
  /* a 前（y 小）、b 右、c 後（y 大）、d 左，都是設備沒有旋轉時的邊 */
  P0: { saw: ['a', 'c'], cnc: ['a', 'c'], weld: ['a', 'c'], qc: ['c', 'a'], pack: ['c', 'd'], rack: ['d', 'd'], crush: ['a', 'c'], silo: ['a', 'c'], pell: ['c', 'a'], imm: ['a', 'c'] }, PT: {}, H0: { qc: 1, pack: 1, rack: 1 }, HAND: {}, D: { a: [0, -1], b: [1, 0], c: [0, 1], d: [-1, 0] },
  side(o, io) { return this.HAND[o.t] && (io ? o.po : o.pi) || (this.PT[o.t] || [])[io]; },
  /* 某一邊貼著的 1 公尺格子（世界座標，1 公尺一格），還有口的中心點 */
  face(o, s, S) { let [dx, dy] = this.D[s]; for (let i = 0; i < (o.r || 0) % 4; i++) [dx, dy] = [-dy, dx]; const r = Layout.rq(o), l = []; if (dx) { const x = dx > 0 ? r.x1 : r.x0 - 1; for (let y = r.y0; y < r.y1; y++) l.push([x, y]); } else { const y = dy > 0 ? r.y1 : r.y0 - 1; for (let x = r.x0; x < r.x1; x++) l.push([x, y]); } return { d: [dx, dy], c: [dx ? dx > 0 ? r.x1 : r.x0 : (r.x0 + r.x1) / 2, dy ? dy > 0 ? r.y1 : r.y0 : (r.y0 + r.y1) / 2], l: l.filter(([x, y]) => x >= 0 && y >= 0 && x < S.w * 2 && y < S.h * 2), out: l.some(([x, y]) => x < 0 || y < 0 || x >= S.w * 2 || y >= S.h * 2) }; },
  PN: {}, N0: { rack: ['料進來上架', '拿去第一站'], saw: ['尾端加料', '前端出料'], qc: ['任一長邊', '對面那邊'], pack: ['任一邊', '任一邊'], crush: ['上方投料口', '下方出料管'], silo: ['頂部', '底部'], pell: ['料斗那頭', '切粒那頭'], imm: ['料管那頭', '取件那頭'] },
  /* 舊存檔：人工站變瘦，空出來的地方如果有走道就補上走道，原本接得到的還是接得到 */
  up(G) {
    if (G.g1) return; G.g1 = 1; const S = SITES[G.site], own = new Set(), add = [], has = G.objs.some(o => !o.f && o.t === 'aisle'), at = (x, y) => y * S.w * 2 + x; for (const o of G.objs) if (!o.f) { const r = Layout.rq(o); for (let y = r.y0; y < r.y1; y++) for (let x = r.x0; x < r.x1; x++) own.add(at(x, y)); }
    if (has) for (const o of G.objs.slice()) { const e = EQ[o.t]; if (o.f || !e || e.w === e.w0 && e.h === e.h0) continue; const [w, h] = o.r % 2 ? [e.h0, e.w0] : [e.w0, e.h0]; for (let y = o.y * 2; y < (o.y + h) * 2; y++) for (let x = o.x * 2; x < (o.x + w) * 2; x++) if (x < S.w * 2 && y < S.h * 2 && !own.has(at(x, y))) { own.add(at(x, y)); add.push([x, y]); } }
    /* 原本緊貼在一起的回收設備，變瘦後改用一小段送料管接著 */
    for (const [a, b] of [['crush', 'silo'], ['silo', 'pell']]) for (const p of G.objs) if (p.t === a && !p.f) for (const q of G.objs) if (q.t === b && !q.f) { const f = o => { const e = EQ[o.t], [w, h] = o.r % 2 ? [e.h0, e.w0] : [e.w0, e.h0]; return [o.x, o.y, o.x + w, o.y + h]; }, u = f(p), v = f(q); if (u[0] <= v[2] && u[2] >= v[0] && u[1] <= v[3] && u[3] >= v[1] && Rc.gap(p, q) > 0) { G.pp = G.pp || []; if (!G.pp.some(z => z[0] === p.id && z[1] === q.id)) G.pp.push([p.id, q.id]); } }
    for (const o of Layout.tiles(add, 'aisle', S)) G.objs.push({ id: G.nid++, ...o, cond: 100, tool: 0, down: 0, why: '', pd: 0, pv: 0, lv: 1 });
  }
};
if (typeof module !== 'undefined') globalThis.MS = MS;
