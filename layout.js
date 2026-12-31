'use strict';
/* 佈局：占格、走道搜尋、搬運距離、塞車點 */
const Layout = {
  size(o) { const e = EQ[o.t]; return o.r % 2 ? [e.h, e.w] : [e.w, e.h]; },
  rect(o) { const [w, h] = this.size(o); return { x0: o.x, y0: o.y, x1: o.x + w, y1: o.y + h }; },
  center(o) { const [w, h] = this.size(o); return [(o.x + w / 2) * CELL, (o.y + h / 2) * CELL]; },
  /* 本地座標轉世界座標（公尺） */
  local(o, p) { let [x, y] = p; for (let i = 0; i < o.r; i++)[x, y] = [-y, x]; const c = this.center(o); return [c[0] + x, c[1] + y]; },
  canPlace(site, objs, o, ignore) {
    if (o.f) { if (o.f === 9) return ''; const M = F2[site], a = this.rect(o); if (a.x0 < 0 || a.y0 < 0 || a.x1 > M[0] || a.y1 > M[1]) return '超出二樓'; for (const b of objs) { if (b.f !== 1 || b.id === ignore) continue; const q = this.rect(b); if (a.x0 < q.x1 && a.x1 > q.x0 && a.y0 < q.y1 && a.y1 > q.y0) return '跟' + EQ[b.t].n + '重疊'; } return ''; }
    const S = SITES[site], a = this.rect(o); objs = objs.filter(q => !q.f);
    if (a.x0 < 0 || a.y0 < 0 || a.x1 > S.w || a.y1 > S.h) return '超出廠房';
    if (o.t !== 'store' && o.t !== 'aisle') for (const d of this.doors(site, objs, ignore)) if (d.x >= a.x0 && d.x < a.x1 && d.y >= a.y0 && d.y < a.y1) return '會擋住通' + YT[d.t].n + '的門';
    for (const b of objs) { if (b.id === ignore) continue; const q = this.rect(b); if (a.x0 < q.x1 && a.x1 > q.x0 && a.y0 < q.y1 && a.y1 > q.y0) return '跟' + EQ[b.t].n + '重疊'; }
    return '';
  },
  grid(site, objs) {
    const S = SITES[site], n = S.w * S.h, walk = new Float32Array(n).fill(1), mat = new Float32Array(n).fill(1);
    for (const o of objs) {
      const a = this.rect(o);
      for (let y = a.y0; y < a.y1; y++) for (let x = a.x0; x < a.x1; x++) {
        const i = y * S.w + x;
        if (o.t === 'aisle') walk[i] = mat[i] = .72;
        else if (o.t === 'conv') { walk[i] = 0; mat[i] = .15; }
        else if (o.t === 'store' || o.t === 'brk' || o.t === 'wc' || o.t === 'cant' || o.t === 'fork' || o.t === 'clinic' || o.t === 'kitchen' || o.t === 'office' || o.t === 'shop') { walk[i] = 1.5; mat[i] = 1.6; }
        else walk[i] = mat[i] = 0;
      }
    }
    return { w: S.w, h: S.h, walk, mat };
  },
  /* 從一組格子出發的最短路（Dijkstra，格數小，用簡單佇列即可） */
  field(g, cost, starts) {
    const n = g.w * g.h, d = new Float64Array(n).fill(1e9), from = new Int32Array(n).fill(-1), q = [];
    const push = (i, v) => { let a = 0, b = q.length; while (a < b) { const m = (a + b) >> 1; q[m][0] > v ? a = m + 1 : b = m; } q.splice(a, 0, [v, i]); };
    for (const s of starts) { d[s] = 0; push(s, 0); }
    while (q.length) {
      const [v, i] = q.pop(); if (v > d[i] + 1e-3) continue;
      const x = i % g.w, y = (i / g.w) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= g.w || Y >= g.h) continue;
        const j = Y * g.w + X; if (!cost[j]) continue;
        const nv = v + cost[j]; if (nv < d[j] - 1e-6) { d[j] = nv; from[j] = i; push(j, nv); }
      }
    }
    return { d, from };
  },
  /* 一個設備周圍可以站人的格子 */
  around(g, o, cost) {
    const a = this.rect(o), r = []; const add = (x, y) => { if (x >= 0 && y >= 0 && x < g.w && y < g.h && cost[y * g.w + x]) r.push(y * g.w + x); };
    if (cost[a.y0 * g.w + a.x0]) return [a.y0 * g.w + a.x0];
    for (let x = a.x0; x < a.x1; x++) { add(x, a.y0 - 1); add(x, a.y1); }
    for (let y = a.y0; y < a.y1; y++) { add(a.x0 - 1, y); add(a.x1, y); }
    return r;
  },
  /* 通往倉庫的門：共用的那面牆上，從中間開始找第一個沒被設備擋住的格子 */
  doors(site, objs, ig) {
    const S = SITES[site], R = objs.filter(o => !o.f && o.id !== ig).map(o => ({ t: o.t, r: this.rect(o) })), out = [], on = (x, y, soft) => R.some(({ t, r }) => x >= r.x0 && x < r.x1 && y >= r.y0 && y < r.y1 && !(soft && (t === 'store' || t === 'aisle')));
    for (const p of Yard.F.ports || []) { const ok = p.cells.filter(([x, y]) => x >= 0 && y >= 0 && x < S.w && y < S.h && !out.some(o => o.x === x && o.y === y)), c = ok.find(c => !on(c[0], c[1])) || ok.find(c => !on(c[0], c[1], 1)); if (c) out.push({ ...p, x: c[0], y: c[1], i: c[1] * S.w + c[0] }); } return out;
  },
  /* 分析整條物流：原料倉庫的門→料架→五站→成品區→成品倉庫的門 */
  analyze(site, all) {
    const objs = all.filter(o => !o.f);
    const g = this.grid(site, objs), S = SITES[site];
    const out = all.filter(o => o.f === 9 && o.t === 'cnc'), doors = this.doors(site, objs), side = out.length ? this.side(g, doors) : null, by = t => EQ[t] && EQ[t].out ? (t === 'cnc' ? out.map(o => ({ dock: 1, cells: side ? [side.i] : [] })) : all.filter(o => o.t === t)) : objs.filter(o => o.t === t);
    const pt = t => { const l = doors.filter(d => d.t === t).map(d => ({ dock: 1, cells: [d.i] })); return l.length || !(Yard.F.ports || []).some(p => p.t === t) ? l : [{ dock: 1, cells: [] }]; };
    const cellsOf = (o, c) => o.dock ? o.cells : this.around(g, o, c);
    const chain = [['原料倉庫', pt('wraw')], [EQ.rack.n, by('rack')], ...STAGES.map((s, i) => [W.sn[i], by(s.eq)]), ['成品區', by('store')], ['成品倉庫', pt('wfg')]];
    const use = new Float32Array(g.w * g.h), legs = [], miss = []; let total = 0, eff = 0, blocked = [];
    for (const [n, l] of chain) if (!l.length) miss.push(n); if (EQ.gas && !by('gas').length) miss.push(EQ.gas.n); const ex = side ? Yard.F.dryH + 10 : 0;
    for (let i = 0; i + 1 < chain.length; i++) {
      const [na, A] = chain[i], [nb, B] = chain[i + 1]; if (!A.length || !B.length) continue;
      let sum = 0, sumE = 0, cnt = 0; const paths = [];
      for (const b of B) {
        const bc = cellsOf(b, g.mat); if (!bc.length) { blocked.push(nb); continue; }
        const f = this.field(g, g.mat, bc);
        /* 每個來源對每個目的地平均；這樣把同站機台擺得太散會被反映出來 */
        for (const a of A) {
          let best = -1; for (const c of cellsOf(a, g.mat)) if (best < 0 || f.d[c] < f.d[best]) best = c;
          if (best < 0 || f.d[best] > 1e8) { blocked.push(na + '到' + nb); continue; }
          const path = [best]; let c = best, k = 0; while (f.from[c] >= 0 && k++ < 500) { c = f.from[c]; path.push(c); }
          sum += path.length * CELL; sumE += f.d[best] * CELL; cnt++; paths.push(path);
        }
      }
      if (cnt) {
        const xo = ex && (STAGES[i - 1] && STAGES[i - 1].eq === 'cnc' || STAGES[i] && STAGES[i].eq === 'cnc') && (chain[i][1] === chain[2 + 1][1] || chain[i + 1][1] === chain[2 + 1][1]) ? ex : 0, L = { a: na, b: nb, m: sum / cnt + xo, e: sumE / cnt * (xo ? .4 : 1) + xo * .15, paths }; legs.push(L); total += L.m; eff += L.e;
        for (const p of paths) for (const c of p) use[c] += 1 / cnt;
      }
    }
    /* 塞車：多段動線共用、又不是輸送帶的格子 */
    const jams = []; let jam = 0;
    for (let i = 0; i < use.length; i++) {
      if (g.mat[i] < .5) continue; const x = i % g.w, y = (i / g.w) | 0; let open = 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < g.w && Y < g.h && g.walk[Y * g.w + X]) open++; }
      const v = Math.max(0, use[i] - 1.35) * (open <= 2 ? 1.6 : 1) * (g.mat[i] < 1 ? .6 : 1);
      if (v > .25) { jam += v; jams.push([x, y, v]); }
    }
    jams.sort((a, b) => b[2] - a[2]);
    /* 噪音：檢驗台離 CNC 太近 */
    const c = o => this.center(o); let noise = 0; const qs = by('qc'), ns = by(W.key).concat(by('saw'), by('crush'));
    for (const q of qs) { let m = 1e9; for (const k of ns) m = Math.min(m, Math.hypot(c(q)[0] - c(k)[0], c(q)[1] - c(k)[1])); if (m < 7) noise += (7 - m) / 7; }
    noise = qs.length ? noise / qs.length : 0;
    let rest = 99; for (const b of by('brk')) { let s = 0, n = 0; for (const k of objs) if (EQ[k.t].st !== undefined) { s += Math.hypot(c(b)[0] - c(k)[0], c(b)[1] - c(k)[1]); n++; } if (n) rest = Math.min(rest, s / n); }
    if (all.some(o => o.f === 1 && o.t === 'brk')) rest = Math.min(rest, 18); if (all.some(o => o.f === 8 && o.t === 'brk')) rest = Math.min(rest, Adm.dist(all, 'brk', 99)); const wc = Adm.dist(all, 'wc', 20);
    /* 兩組設備外緣最近的距離（公尺） */
    const gap = (A, B) => { let m = 99; for (const a of A) for (const b of B) { const p = this.rect(a), q = this.rect(b), dx = Math.max(0, p.x0 - q.x1, q.x0 - p.x1), dy = Math.max(0, p.y0 - q.y1, q.y0 - p.y1); m = Math.min(m, Math.hypot(dx, dy) * CELL); } return m; };
    const gasD = EQ.gas ? Yard.F.gasH : 99, dryD = EQ.gas ? Yard.F.gasD : 99;
    return { side, doors, gasD, dryD, g, legs, total, eff, miss, blocked: [...new Set(blocked)], jam, jams: jams.slice(0, 4), noise, rest, wc, ok: !miss.length && !blocked.length };
  },
  /* 通往戶外晾片區的門：離晾片區最近、沒被擋住的邊格 */
  side(g, ds = []) {
    const G = Yard.G_, d = Yard.F.dry && Yard.F.dry[0]; if (!G || !d) return null; const a = Yard.rect(d, G.site), p = Yard.inHall(G, (a[0] + a[2]) / 2, (a[1] + a[3]) / 2); let b = null, bd = 1e9;
    for (let y = 1; y < g.h; y++) for (let x = 0; x < g.w; x++) { if (x && x < g.w - 1 && y < g.h - 1) continue; const i = y * g.w + x; if (!g.mat[i] || ds.some(d => Math.abs(d.x - x) + Math.abs(d.y - y) < 2)) continue; const v = Math.hypot(x + .5 - p[0], y + .5 - p[1]) + (x < g.w - 1 ? 3 : 0); if (v < bd) { bd = v; b = { i, x, y }; } } return b;
  },
  /* 自動排：依流程順序，料架靠後牆，成品區靠近通往成品倉庫的門 */
  auto(site) {
    const S = SITES[site], T = q$({ s: 640, m: 1250, l: 2400 }[site]), out = [], occ = new Uint8Array(S.w * S.h), free = (x, y, w, h) => { if (x < 0 || y < 0 || x + w > S.w || y + h > S.h) return 0; for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (occ[j * S.w + i] || keep.has(j * S.w + i)) return 0; return 1; };
    const want = (Yard.F.ports || []).filter(p => p.cells[0] && p.cells[0][0] < S.w && p.cells[0][1] < S.h), keep = new Set(), door = t => { const p = want.find(p => p.t === t); return p ? p.cells[0] : [t === 'wraw' ? 0 : S.w >> 1, 0]; }; for (const p of want) { const [x, y] = p.cells[0], [dx, dy] = [[1, 0], [-1, 0], [0, -1], [0, 1]][p.e]; keep.add(y * S.w + x); if (x + dx >= 0 && x + dx < S.w && y + dy >= 0 && y + dy < S.h) keep.add((y + dy) * S.w + x + dx); }
    const put = (t, x, y, r) => { const e = EQ[t], [w, h] = r % 2 ? [e.h, e.w] : [e.w, e.h]; for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) occ[j * S.w + i] = 1; out.push({ t, x, y, r }); };
    const nk = { s: 2, m: 3, l: 6 }[site], L = []; STAGES.forEach(s => { const e = EQ[s.eq]; if (e.out) return; const n = Math.max(1, s.eq === W.key ? Math.round(T / e.cap) : Math.ceil(T * (e.w * e.h > 40 ? .8 : 1.04) / e.cap)); for (let i = 0; i < n; i++) L.push(s.eq); });
    { const d = door('wraw'), c = []; for (let X = 0; X + 1 < S.w; X += 2) if (free(X, S.h - 1, 2, 1)) c.push(X); c.sort((a, b) => Math.abs(a + 1 - d[0]) - Math.abs(b + 1 - d[0])); for (const X of c.slice(0, nk)) put('rack', X, S.h - 1, 1); } let bot = S.h - 2, x = 0, h = 0, row = []; const wide = L.reduce((s, t) => s + (EQ[t].w + 1) * (EQ[t].h + 1), 0) / S.w > S.h - 5;
    this.left = 0; const flush = () => { if (!row.length) return; if (bot - h < 1) { this.left += row.length; row = []; x = 0; h = 0; return; } let up = 0; while (bot - h - up >= 1 && row.some(([t, X]) => !free(X, bot - EQ[t].h - up, EQ[t].w, EQ[t].h))) up++; if (bot - h - up < 1) up = 0; for (const [t, X] of row) put(t, X, bot - EQ[t].h - up, 0); bot -= up; bot -= h + 1; row = []; x = 0; h = 0; };
    for (const t of L) { const e = EQ[t]; if (x + e.w > S.w - (wide ? 0 : e.w > 3 ? 0 : 1)) flush(); row.push([t, x]); x += e.w + 1; h = Math.max(h, e.h); } flush();
    let k = { s: 3, m: 6, l: 12 }[site]; { const d = door('wfg'), c = []; for (let y = 0; y < S.h; y++) for (let X = 0; X < S.w; X++) if (free(X, y, 1, 1)) c.push([Math.hypot(X - d[0], y - d[1]) + (y < Math.max(1, bot) ? 0 : 6), X, y]); c.sort((a, b) => a[0] - b[0]); for (const [, X, y] of c.slice(0, k)) put('store', X, y, 0); }
    b: for (let i = 0; i < (site === 'l' ? 2 : 1); i++) for (let y = S.h - 4; y >= 1; y--) if (free(S.w - 3, y, 3, 3) && free(S.w - 4, y, 1, 3)) { put('brk', S.w - 3, y, 0); continue b; }
    if (site === 'l') for (const X of [1, 3]) if (free(X, 1, 1, 2)) put('fork', X, 1, 0); return out;
  },
  /* 建議佈局：能用，但留有改善空間 */
  preset(site) {
    const S = SITES[site], k = W.k + site + S.w + '_' + S.h + (Yard.F.ports || []).map(p => p.t + p.cells[0]).join('_'); let m = this.memo[k];
    if (!m) { this.left = 0; const ok = l => Layout.analyze(site, l.map((o, i) => ({ id: i + 1, ...o })).concat(this.extra())).ok; let l = Util.place(site, this.base(site)); if (!ok(l)) { const a = Util.place(site, this.auto(site)); if (ok(a)) l = a; else this.left = 0; } m = this.memo[k] = { l, left: this.left }; } this.left = m.left; return m.l.map(o => ({ ...o }));
  },
  extra: () => (Yard.G_ && Yard.G_.objs || []).filter(o => o.f === 9), memo: {},
  base(site) {
    const S = SITES[site], B = SITES0[site]; if (W.k !== 'metal' && W.k !== 'foam' || S.w < B.w || S.h < B.h || (Yard.F.ports || []).some(p => p.t !== 'off' && p.e !== (p.t === 'wraw' ? 0 : 3))) return this.auto(site);
    if (W.k === 'foam') {
      const P = { s: [['rack', 0, 15, 1], ['rack', 2, 15, 1], ['saw', 8, 6, 0], ['weld', 4, 6, 0], ['qc', 2, 7, 0], ['qc', 2, 4, 0], ['pack', 2, 1, 0], ['store', 6, 0, 0], ['store', 7, 0, 0], ['store', 3, 0, 0], ['crush', 9, 2, 0], ['brk', 0, 10, 0]] };
      P.m = [['rack', 0, 23, 1], ['rack', 2, 23, 1], ['rack', 4, 23, 1], ['saw', 0, 14, 0], ['gas', 15, 22, 0], ['cnc', 3, 18, 0], ['cnc', 3, 14, 0], ['cnc', 5, 18, 0], ['cnc', 5, 14, 0], ['weld', 8, 13, 0], ['weld', 11, 13, 0], ['qc', 9, 8, 0], ['qc', 11, 8, 0], ['qc', 13, 8, 0], ['pack', 9, 3, 1], ['store', 13, 2, 0], ['store', 14, 2, 0], ['store', 13, 3, 0], ['store', 14, 3, 0], ['store', 15, 2, 0], ['store', 15, 3, 0], ['crush', 0, 10, 0], ['silo', 0, 8, 0], ['pell', 3, 8, 0], ['imm', 0, 1, 0], ['brk', 14, 12, 0]];
      P.l = []; for (let i = 0; i < 6; i++) P.l.push(['rack', i * 2, 37, 1]); P.l.push(['saw', 0, 27, 0], ['saw', 4, 27, 0], ['gas', 23, 35, 0]); for (let i = 0; i < 8; i++) P.l.push(['cnc', 8 + (i % 4) * 2, 31 - ((i / 4) | 0) * 4, 0]); for (let i = 0; i < 4; i++) P.l.push(['weld', 8 + i * 3, 19, 0]);
      for (let i = 0; i < 7; i++) P.l.push(['qc', 8 + i * 2, 14, 0]); P.l.push(['pack', 10, 7, 1], ['pack', 15, 7, 1]); for (let i = 0; i < 12; i++) P.l.push(['store', 14 + (i % 4), 1 + ((i / 4) | 0), 0]); P.l.push(['crush', 21, 26, 0], ['silo', 21, 24, 0], ['pell', 24, 25, 0], ['imm', 0, 20, 0], ['imm', 0, 15, 0], ['imm', 0, 10, 0], ['brk', 22, 14, 0], ['fork', 1, 1, 0], ['fork', 3, 1, 0]);
      return P[site].filter(q => !EQ[q[0]].out).map(([t, x, y, r]) => ({ t, x, y, r }));
    }
    const L = { s: [['rack', 0, 13, 1], ['rack', 2, 13, 1], ['saw', 5, 12, 1], ['cnc', 0, 9, 0], ['cnc', 0, 6, 0], ['cnc', 0, 3, 0], ['cnc', 4, 8, 0], ['weld', 8, 7, 0], ['weld', 8, 4, 0], ['qc', 4, 5, 0], ['qc', 6, 5, 0], ['qc', 4, 2, 0], ['pack', 8, 1, 0], ['store', 7, 0, 0], ['store', 7, 1, 0], ['store', 3, 0, 0], ['brk', 8, 12, 0]] };
    L.m = [['rack', 0, 22, 1], ['rack', 2, 22, 1], ['rack', 4, 22, 1], ['saw', 8, 20, 1], ['cnc', 0, 17, 0], ['cnc', 0, 14, 0], ['cnc', 0, 11, 0], ['cnc', 0, 8, 0], ['cnc', 5, 15, 2], ['cnc', 5, 12, 2], ['weld', 10, 15, 0], ['weld', 13, 15, 0], ['weld', 10, 12, 0], ['qc', 9, 8, 0], ['qc', 11, 8, 0], ['qc', 13, 8, 0], ['qc', 15, 8, 0], ['pack', 9, 3, 1], ['store', 13, 1, 0], ['store', 14, 1, 0], ['store', 13, 3, 0], ['store', 14, 3, 0], ['store', 15, 1, 0], ['store', 15, 3, 0], ['brk', 14, 20, 0]];
    L.l = [];
    for (let i = 0; i < 6; i++) L.l.push(['rack', i * 2, 36, 1]);
    L.l.push(['saw', 14, 34, 1], ['saw', 18, 34, 1]);
    for (let i = 0; i < 6; i++) L.l.push(['cnc', 0, 15 + i * 3, 0], ['cnc', 5, 15 + i * 3, 2]);
    L.l.push(['cnc', 10, 30, 0], ['cnc', 10, 27, 0]);
    for (let i = 0; i < 6; i++) L.l.push(['weld', 14 + (i % 2) * 4, 27 - ((i / 2) | 0) * 4, 0]);
    for (let i = 0; i < 8; i++) L.l.push(['qc', 10 + i * 2 - (i > 3 ? 8 : 0), i > 3 ? 11 : 14, 0]);
    L.l.push(['pack', 10, 6, 1], ['pack', 15, 6, 1]);
    for (let i = 0; i < 12; i++) L.l.push(['store', 14 + (i % 4), 1 + ((i / 4) | 0), 0]);
    L.l.push(['brk', 22, 30, 0], ['brk', 22, 14, 0], ['fork', 1, 1, 0], ['fork', 3, 1, 0]);
    return L[site].map(([t, x, y, r]) => ({ t, x, y, r }));
  }
};
if (typeof module !== 'undefined') globalThis.Layout = Layout;
