'use strict';
/* 佈局：占格、走道搜尋、搬運距離、塞車點 */
const Layout = {
  size(o) { const e = EQ[o.t]; if (o.q) return [.5, .5]; const z = o.sz > 1 && e.zs && e.zs[o.sz] || [e.w, e.h]; return o.r % 2 ? [z[1], z[0]] : z; },
  /* 1 公尺格的範圍 */
  rq(o) { const [w, h] = this.size(o), x0 = Math.round(o.x * 2), y0 = Math.round(o.y * 2); return { x0, y0, x1: x0 + Math.round(w * 2), y1: y0 + Math.round(h * 2) }; },
  /* 一堆 1 公尺格併成走道：湊得滿 2 公尺見方就用大格，其餘用小格 */
  tiles(l, t, S) { const s = new Set(l.map(([x, y]) => y * S.w * 2 + x)), W_ = S.w * 2, out = []; for (const [x, y] of l) { if (x % 2 || y % 2) continue; const q = [y * W_ + x, y * W_ + x + 1, (y + 1) * W_ + x, (y + 1) * W_ + x + 1]; if (q.every(i => s.has(i))) { q.forEach(i => s.delete(i)); out.push({ t, x: x / 2, y: y / 2, r: 0 }); } } for (const i of s) out.push({ t, x: i % W_ / 2, y: ((i / W_) | 0) / 2, r: 0, q: 1 }); return out; },
  rect(o) { const [w, h] = this.size(o); return { x0: o.x, y0: o.y, x1: o.x + w, y1: o.y + h }; },
  center(o) { const [w, h] = this.size(o); return [(o.x + w / 2) * CELL, (o.y + h / 2) * CELL]; },
  /* 本地座標轉世界座標（公尺） */
  local(o, p) { const k = o.sz > 1 ? MS.k(o) : 1; let x = p[0] * k, y = p[1] * k; for (let i = 0; i < o.r; i++)[x, y] = [-y, x]; const c = this.center(o); return [c[0] + x, c[1] + y]; },
  /* soft：設備可以直接壓在走道上，壓到的走道會自動擦掉；走道和堆高機路線可以互相取代 */
  canPlace(site, objs, o, ignore, soft) {
    if (o.f) { if (o.f === 9) return ''; const M = F2[site], a = this.rect(o); if (a.x0 < 0 || a.y0 < 0 || a.x1 > M[0] || a.y1 > M[1]) return '超出二樓'; for (const b of objs) { if (b.f !== 1 || b.id === ignore) continue; const q = this.rect(b); if (a.x0 < q.x1 && a.x1 > q.x0 && a.y0 < q.y1 && a.y1 > q.y0) return '跟' + EQ[b.t].n + '重疊'; } return ''; }
    const S = SITES[site], a = this.rect(o); objs = objs.filter(q => !q.f);
    if (a.x0 < 0 || a.y0 < 0 || a.x1 > S.w || a.y1 > S.h) return '超出廠房';
    if (o.t !== 'store' && !FLR(o.t)) for (const d of this.doors(site, objs, ignore)) if (d.x + 1 > a.x0 && d.x < a.x1 && d.y + 1 > a.y0 && d.y < a.y1) return '會擋住通' + YT[d.t].n + '的門';
    if (o.t !== 'store' && !FLR(o.t)) for (const d of this.sides(site, objs.filter(b => b.id !== ignore))) { if (d.x + 1 > a.x0 && d.x < a.x1 && d.y + 1 > a.y0 && d.y < a.y1) return '會擋住往晾片區的門'; }
    for (const b of objs) { if (b.id === ignore || soft && FLR(b.t) && b.t !== o.t) continue; const q = this.rect(b); if (a.x0 < q.x1 && a.x1 > q.x0 && a.y0 < q.y1 && a.y1 > q.y0) return '跟' + EQ[b.t].n + '重疊'; }
    return '';
  },
  ROOMS: ['store', 'brk', 'wc', 'cant', 'fork', 'clinic', 'kitchen', 'office', 'shop'],
  /* 走道規則：畫了走道、又打開規則，人就只能走走道 */
  strict: objs => !!(Yard.G_ && Yard.G_.aw && objs.some(o => o.t === 'aisle' && !o.f)),
  /* 斑馬線：堆高機路線兩邊都接著走道的地方 */
  cross(S, A, L) {
    const c = new Set(), run = (dx, dy) => { const got = []; for (const i of L) { const x = i % S.w, y = (i / S.w) | 0, go = s => { let X = x, Y = y; for (let k = 0; k < 8; k++) { X += dx * s; Y += dy * s; if (X < 0 || Y < 0 || X >= S.w || Y >= S.h) return 0; const j = Y * S.w + X; if (A.has(j)) return 1; if (!L.has(j)) return 0; } return 0; }; if (go(1) && go(-1)) got.push(i); }
      /* 走道和路線並排很長時，不要整條都畫成斑馬線 */
      const st = dx ? S.w : 1, g = new Set(got); for (const i of got) { let k = 0, j = i; while (g.has(j - st) && (st > 1 || j % S.w)) { j -= st; k++; } let n = k + 1; j = i; while (g.has(j + st) && (st > 1 || (j + 1) % S.w)) { j += st; n++; } n = (n + 1) >> 1; k >>= 1; if (n < 3 || k % 5 === (n < 6 ? n >> 1 : 1)) c.add(i); } };
    run(1, 0); run(0, 1); return c;
  },
  /* 輸送帶要兩頭都接到設備才會動。回傳還沒接好的那幾格 */
  belts(S, objs, doors) {
    const at = new Map(), own = new Map(), bad = new Set(); for (const o of objs) if (!FLR(o.t)) { const a = this.rq(o); for (let y = a.y0; y < a.y1; y++) for (let x = a.x0; x < a.x1; x++) (o.t === 'conv' ? at : own).set(y * S.w + x, o); } for (const d of doors || []) for (const i of d.c) if (!own.has(i)) own.set(i, { id: 'd' + d.i, door: 1 });
    const seen = new Set(); for (const [i0] of at) { if (seen.has(i0)) continue; const q = [i0], comp = [], ends = new Set(); seen.add(i0); while (q.length) { const i = q.pop(); comp.push(at.get(i)); const x = i % S.w, y = (i / S.w) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= S.w || Y >= S.h) continue; const j = Y * S.w + X; if (at.has(j)) { if (!seen.has(j)) { seen.add(j); q.push(j); } } else { const o = own.get(j); if (o && (o.door || EQ[o.t].st !== undefined || o.t === 'rack' || o.t === 'store')) ends.add(o.t === 'store' ? 'store' : o.id); } } } if (ends.size < 2) for (const o of comp) bad.add(o.id); }
    return bad;
  },
  grid(site, objs, side) {
    const S = { w: SITES[site].w * 2, h: SITES[site].h * 2 }, n = S.w * S.h, strict = this.strict(objs), cs = t => { const s = new Set(); for (const o of objs) if (o.t === t) { const a = this.rq(o); for (let y = a.y0; y < a.y1; y++) for (let x = a.x0; x < a.x1; x++) s.add(y * S.w + x); } return s; }, A = cs('aisle'), L = cs('lane'), cx = L.size ? this.cross(S, A, L) : new Set(), cl = L.size ? this.cross(S, L, A) : cx, hasF = objs.some(o => o.t === 'fork'), doors = this.doors(site, objs), bad = objs.some(o => o.t === 'conv') ? this.belts(S, objs, doors) : new Set();
    /* walk：人；mat：手推車；fk：堆高機。數字是走一格的代價，0 不能走 */
    const dr_ = new Set(doors.flatMap(d => d.c)); const walk = new Float32Array(n).fill(strict ? 40 : 1), mat = new Float32Array(n).fill(strict ? 0 : 1), fk = new Float32Array(n).fill(strict || hasF && L.size ? 0 : 1), only = hasF && L.size; /* 畫了堆高機路線，堆高機就只能走路線 */
    if (strict) { /* 沒鋪走道的空地不能穿越，只有設備旁邊站得到 */ walk.fill(0); for (const o of objs) if (!FLR(o.t)) { const a = this.rq(o); for (let y = Math.max(0, a.y0 - 1); y <= Math.min(S.h - 1, a.y1); y++) for (let x = Math.max(0, a.x0 - 1); x <= Math.min(S.w - 1, a.x1); x++) walk[y * S.w + x] = 40; } }
    for (const i of [...dr_, ...side ? [].concat(side).flatMap(d => d.c) : []]) { if (strict) walk[i] = mat[i] = 1.1; if (strict || only) fk[i] = 1.1; }
    for (const o of objs) {
      const a = this.rq(o);
      for (let y = a.y0; y < a.y1; y++) for (let x = a.x0; x < a.x1; x++) {
        const i = y * S.w + x;
        if (o.t === 'aisle') { walk[i] = mat[i] = .72; fk[i] = only ? cl.has(i) ? .9 : 0 : L.size ? 1.5 : .72; if (only && dr_.has(i)) fk[i] = 1.1; }
        else if (o.t === 'lane') { fk[i] = .5; if (cx.has(i)) walk[i] = mat[i] = .8; else if (!hasF) walk[i] = mat[i] = .72; else { walk[i] = strict ? 60 : 4; mat[i] = strict ? 0 : 4; } }
        else if (o.t === 'conv') { walk[i] = 0; mat[i] = fk[i] = bad.has(o.id) ? strict ? 0 : 1.4 : .15; }
        else if (this.ROOMS.includes(o.t)) { const go = o.t === 'store' || o.t === 'fork'; walk[i] = 1.5; mat[i] = strict && !go ? 0 : 1.6; fk[i] = (strict || only) && !go ? 0 : 1.6; }
        else walk[i] = mat[i] = fk[i] = 0;
      }
    }
    /* 堆高機要 3 公尺寬才開得過去：照牆和設備之間實際的空間算。新的工廠太窄就不進去，舊存檔照原本的路線走 */
    const nar = new Set(); if (hasF) { const ob = new Uint8Array(n); for (const o of objs) if (!FLR(o.t) && o.t !== 'store' && o.t !== 'fork') { const a = this.rq(o); for (let y = a.y0; y < a.y1; y++) for (let x = a.x0; x < a.x1; x++) ob[y * S.w + x] = 1; } const ok = new Uint8Array(n); for (let y = 0; y + 3 <= S.h; y++) for (let x = 0; x + 3 <= S.w; x++) { let f = 1; for (let j = 0; f && j < 3; j++) for (let i = 0; i < 3; i++) if (ob[(y + j) * S.w + x + i]) { f = 0; break; } if (f) for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) ok[(y + j) * S.w + x + i] = 1; } const g2 = Yard.G_ && Yard.G_.g1 > 1; if (L.size) for (const i of L) { if (ok[i] || dr_.has(i)) continue; nar.add(i); if (g2) fk[i] = 0; } else if (g2) for (let i = 0; i < n; i++) if (!ok[i] && fk[i] > .2 && !dr_.has(i)) fk[i] *= 1.6; if (!g2) nar.clear(); }
    /* 接不到走道的設備：以連到最多設備的那一片走道為準 */
    const nl = new Set(); let comps = 0; if (strict) {
      const ok = i => walk[i] > 0 && walk[i] < 2, id = new Int16Array(n).fill(-1), nb = i => { const x = i % S.w, y = (i / S.w) | 0, r = []; if (x) r.push(i - 1); if (x < S.w - 1) r.push(i + 1); if (y) r.push(i - S.w); if (y < S.h - 1) r.push(i + S.w); return r; }; let k = 0; const real = [];
      for (let i = 0; i < n; i++) if (ok(i) && id[i] < 0) { const q = [i]; id[i] = k; let a = 0; while (q.length) { const j = q.pop(); if (A.has(j)) a = 1; for (const m of nb(j)) if (ok(m) && id[m] < 0) { id[m] = k; q.push(m); } } real[k++] = a; } comps = real.filter(Boolean).length;
      const ms = objs.filter(o => EQ[o.t].ops || EQ[o.t].st !== undefined || o.t === 'rack' || o.t === 'store'), hit = o => { const a = this.rq(o), s = new Set(); let lane = 0; if (ok(a.y0 * S.w + a.x0)) s.add(id[a.y0 * S.w + a.x0]); else for (let y = a.y0 - 1; y <= a.y1; y++) for (let x = a.x0 - 1; x <= a.x1; x++) { if ((x < a.x0 || x >= a.x1) === (y < a.y0 || y >= a.y1) || x < 0 || y < 0 || x >= S.w || y >= S.h) continue; const j = y * S.w + x; if (ok(j)) s.add(id[j]); if (L.has(j)) lane = 1; } return { s, lane }; }, H = ms.map(o => ({ o, ...hit(o) })), cnt = new Array(k).fill(0); for (const h of H) for (const i of h.s) if (real[i]) cnt[i]++; let m = 0; for (let i = 1; i < k; i++) if (cnt[i] > cnt[m]) m = i;
      for (const { o, s, lane } of H) if (!s.has(m) && !(lane && hasF && (o.t === 'rack' || o.t === 'store'))) nl.add(o.id);
    }
    return { w: S.w, h: S.h, nar, walk, mat, fk, only, strict, cx, bad, nl, comps, hasF, lanes: L.size, aisles: A.size };
  },
  /* 從一組格子出發的最短路（Dijkstra，格數小，用簡單佇列即可） */
  field(g, cost, starts, init) {
    const n = g.w * g.h, d = new Float64Array(n).fill(1e9), from = new Int32Array(n).fill(-1), hv = [], hi = [];
    const push = (i, v) => { let k = hv.length; hv.push(v); hi.push(i); while (k) { const p = (k - 1) >> 1; if (hv[p] <= v) break; hv[k] = hv[p]; hi[k] = hi[p]; k = p; } hv[k] = v; hi[k] = i; };
    const pop = () => { const r = hi[0], v = hv.pop(), i = hi.pop(), m = hv.length; if (m) { let k = 0; for (;;) { let c = k * 2 + 1; if (c >= m) break; if (c + 1 < m && hv[c + 1] < hv[c]) c++; if (hv[c] >= v) break; hv[k] = hv[c]; hi[k] = hi[c]; k = c; } hv[k] = v; hi[k] = i; } return r; };
    starts.forEach((s, k) => { const v = init ? init[k] : 0; if (v < d[s]) { d[s] = v; push(s, v); } });
    while (hv.length) {
      const v = hv[0], i = pop(); if (v > d[i] + 1e-3) continue; const x = i % g.w, y = (i / g.w) | 0;
      for (let k = 0; k < 4; k++) { if (k === 0 ? x >= g.w - 1 : k === 1 ? !x : k === 2 ? y >= g.h - 1 : !y) continue; const j = i + (k === 0 ? 1 : k === 1 ? -1 : k === 2 ? g.w : -g.w); if (!cost[j]) continue; const nv = v + cost[j]; if (nv < d[j] - 1e-6) { d[j] = nv; from[j] = i; push(j, nv); } }
    }
    return { d, from };
  },
  /* 一個設備周圍可以站人的格子 */
  around(g, o, cost) {
    const a = this.rq(o), r = []; const add = (x, y) => { if (x >= 0 && y >= 0 && x < g.w && y < g.h && cost[y * g.w + x]) r.push(y * g.w + x); };
    if (cost[a.y0 * g.w + a.x0]) return [a.y0 * g.w + a.x0];
    for (let x = a.x0; x < a.x1; x++) { add(x, a.y0 - 1); add(x, a.y1); }
    for (let y = a.y0; y < a.y1; y++) { add(a.x0 - 1, y); add(a.x1, y); }
    return r;
  },
  /* 通往倉庫的門：第一次在共用的牆上從中間找沒被設備擋住的格子，之後就固定在 G.dr，走道鋪到門口也不會動 */
  doors(site, objs, ig) {
    const S = SITES[site], R = objs.filter(o => !o.f && o.id !== ig).map(o => ({ t: o.t, r: this.rect(o) })), out = [], K = Yard.G_ && Yard.G_.dr || {}, on = (x, y, soft) => R.some(({ t, r }) => x + 1 > r.x0 && x < r.x1 && y + 1 > r.y0 && y < r.y1 && !FLR(t) && !(soft && t === 'store'));
    for (const p of Yard.F.ports || []) { const ok = p.cells.filter(([x, y]) => x >= 0 && y >= 0 && x < S.w && y < S.h && !out.some(o => o.x === x && o.y === y)), k = K[p.id], c = k && ok.find(c => c[0] === k[0] && c[1] === k[1] && !on(c[0], c[1], 1)) || ok.find(c => !on(c[0], c[1])) || ok.find(c => !on(c[0], c[1], 1)); if (c) out.push({ ...p, x: c[0], y: c[1], ...this.dc(c[0], c[1], S) }); } return out;
  },
  /* 一扇 2 公尺的門佔四個 1 公尺格 */
  dc(x, y, S) { const w = S.w * 2, i = y * 2 * w + x * 2; return { i, c: [i, i + 1, i + w, i + w + 1] }; },
  /* 分析整條物流：原料倉庫的門→料架→五站→成品區→成品倉庫的門 */
  analyze(site, all) {
    const objs = all.filter(o => !o.f);
    const S = SITES[site], out = all.filter(o => o.f === 9 && o.t === 'cnc'), doors = this.doors(site, objs), sds = out.length ? this.sides(site, objs, doors) : [], side = sds[0] || null, side2 = sds[1] || null, g = this.grid(site, objs, sds), by = t => EQ[t] && EQ[t].out ? (t === 'cnc' ? out.map(o => ({ dock: 1, d: side, sd: 1, cells: side ? side.c : [] })) : all.filter(o => o.t === t)) : objs.filter(o => o.t === t);
    const pt = t => { const l = doors.filter(d => d.t === t).map(d => ({ dock: 1, d, cells: d.c })); return l.length || !(Yard.F.ports || []).some(p => p.t === t) ? l : [{ dock: 1, cells: [] }]; };
    const cellsOf = (o, c) => o.dock ? o.cells : this.around(g, o, c);
    /* 進出料口：走到口前面那幾格不用多走，從別邊進去要繞過機身。pb 記下被牆或設備頂住的口 */
    const SU = SITES[site], pb = [], pbk = new Set(), own = new Uint8Array(g.w * g.h); for (const o of objs) if (!FLR(o.t) && !this.ROOMS.includes(o.t)) { const a = this.rq(o); for (let y = a.y0; y < a.y1; y++) for (let x = a.x0; x < a.x1; x++) own[y * g.w + x] = 1; }
    const PF = new Map(), ext = (o, io, L) => { const s = !o.dock && MS.side(o, io); if (!s) return L.map(() => 0); const key = o.id + '_' + io; let f = PF.get(key); if (!f) { f = MS.face(o, s, SU); f.set = new Set(f.l.map(([x, y]) => y * g.w + x)); f.bad = !f.l.some(([x, y]) => !own[y * g.w + x]); PF.set(key, f); } if (f.bad && !pbk.has(key)) { pbk.add(key); pb.push({ o, io, s }); } return L.map(i => f.set.has(i) ? 0 : Math.abs(i % g.w + .5 - f.c[0]) + Math.abs(((i / g.w) | 0) + .5 - f.c[1]) + (f.bad ? 8 : 0)); };
    const chain = [['原料倉庫', pt('wraw')], [EQ.rack.n, by('rack')], ...STAGES.map((s, i) => [W.sn[i], by(s.eq)]), ['成品區', by('store')], ['成品倉庫', pt('wfg')]];
    for (const c of chain) { if (!c[1].length || !g.nl.size) continue; const k = c[1].filter(o => !g.nl.has(o.id)); if (k.length) c[1] = k; else c.nl = 1; }
    const UW = SU.w, use = new Float32Array(UW * SU.h), uc = i => ((i / g.w | 0) >> 1) * UW + (i % g.w >> 1), legs = [], miss = [], FK = i => g.hasF && Yard.G_ && Mv.is(Yard.G_, Mv.seg(i, chain.length - 1)); let mixA = 0, mixN = 0; let total = 0, eff = 0, blocked = []; const lk = [], fn = new Set(), nm = o => o.dock ? o.sd ? o.sd > 1 ? '晾好回廠的門' : '往晾片區的門' : '通' + YT[o.d.t].n + '的門' : EQ[o.t].n, say = (o, s, l) => { const p = o.dock ? o.d : null; if (o.dock && !p) return; const k = o.dock ? 'd' + p.i : o.id; if (!lk.some(q => q.k === k)) lk.push({ k, o: o.dock ? { t: 'store', x: p.x, y: p.y, r: 0 } : o, n: nm(o), s, l }); }, alone = (o, l) => { if (o.dock) { const X = o.d.x * 2, Y = o.d.y * 2, M = l ? g.fk : g.mat, c = (x, y) => x >= 0 && y >= 0 && x < g.w && y < g.h && M[y * g.w + x]; for (const k of [0, 1]) if (c(X - 1, Y + k) || c(X + 2, Y + k) || c(X + k, Y - 1) || c(X + k, Y + 2)) return false; return true; } return !this.around(g, o, l ? g.fk : g.mat).length; }, gap_ = (a, b, l) => { const w = l ? '缺堆高機路線' : '沒接到走道', p = alone(a, l), q = alone(b, l); if (p) say(a, w, l); if (q) say(b, w, l); if (!p && !q) say(b, l ? '堆高機路線中斷' : '走道中斷', l); };
    for (const [n, l] of chain) if (!l.length) miss.push(n); if (EQ.gas && !by('gas').length) miss.push(EQ.gas.n); const ex = side ? Yard.F.dryH + 10 : 0;
    /* 晾片區一進一出：片材從進的門出去，晾好從另一扇門回來；回來的門走不到時先共用一扇 */
    const back = side2 ? out.map(() => ({ dock: 1, d: side2, sd: 2, cells: side2.c })) : null; let s2x = 0;
    for (let i = 0; i + 1 < chain.length; i++) {
      const [na, A_] = chain[i], [nb, B] = chain[i + 1], M = FK(i) ? g.fk : g.mat; let A = A_;
      if (back && A.length && A[0].sd) { const ok = B.every(b => { const bc = cellsOf(b, M); if (!bc.length) return 1; const f = this.field(g, M, bc), r = c => f.d[c] < 1e8; return side2.c.some(r) || !side.c.some(r); }); if (ok) A = back; else if (!chain[i + 1].nl) { s2x = 1; say(back[0], FK(i) ? '缺堆高機路線' : '沒接到走道', FK(i) ? 1 : 0); } } if (!A.length || !B.length) continue; if (chain[i].nl || chain[i + 1].nl) { blocked.push((chain[i].nl ? na : nb) + '旁邊沒有走道，'); continue; }
      let sum = 0, sumE = 0, cnt = 0, hand = 0; const pr = [], paths = [], fp = [], hp = [], ln = FK(i) && g.only;
      if (FK(i)) for (const o of A.concat(B)) fn.add(o);
      for (const b of B) {
        const bc = cellsOf(b, M), f = bc.length ? this.field(g, M, bc, ext(b, 0, bc)) : null; let f2 = null;
        /* 每個來源對每個目的地平均；這樣把同站機台擺得太散會被反映出來 */
        for (const a of A) {
          let xa = 0; const pick = (f, M) => { let b = -1, bv = 1e9; if (f) { const l = cellsOf(a, M), x = ext(a, 1, l); l.forEach((c, i) => { if (f.d[c] + x[i] < bv) { bv = f.d[c] + x[i]; b = c; xa = x[i]; } }); } return bv > 1e8 ? -1 : b; };
          let F = f, best = pick(f, M), h = 0; if (best < 0 && ln) { /* 堆高機開不到，先用人工推車 */ gap_(a, b, 1); if (!f2) { const l = cellsOf(b, g.mat); f2 = this.field(g, g.mat, l, ext(b, 0, l)); } F = f2; best = pick(f2, g.mat); h = 1; }
          if (best < 0) { blocked.push(na + '到' + nb); if (!ln) gap_(a, b, 0); continue; }
          const path = [best]; let c = best, k = 0; while (F.from[c] >= 0 && k++ < 500) { c = F.from[c]; path.push(c); }
          const e0 = F.d[c], m_ = path.length + e0 + xa; pr.push({ a: a.dock ? 0 : a.id, b: b.dock ? 0 : b.id, m: m_, p: path }); sum += m_; sumE += F.d[best] + xa; cnt++; hand += h; paths.push(path); (h || !FK(i) ? hp : fp).push(path);
        }
      }
      if (cnt) {
        const xo = ex && (STAGES[i - 1] && STAGES[i - 1].eq === 'cnc' || STAGES[i] && STAGES[i].eq === 'cnc') && (chain[i][1] === chain[2 + 1][1] || chain[i + 1][1] === chain[2 + 1][1]) ? ex : 0, L = { a: na, b: nb, m: sum / cnt + xo, e: sumE / cnt * (xo ? .4 : 1) + xo * .15, paths, pr, i, fp, hp, hand: hand / cnt }; legs.push(L); total += L.m; eff += L.e;
        for (const p of paths) { let lu = -1; for (const c of p) { const u = uc(c); if (u !== lu) use[u] += 1 / cnt; lu = u; if (FK(i)) { mixN++; if (g.walk[c] > 0 && g.walk[c] < 1.2 && !g.cx.has(c)) mixA++; } } }
      }
    }
    /* 塞車：多段動線共用、又不是輸送帶的格子 */
    const jams = []; let jam = 0;
    const um = (M, x, y, lo, hi) => { let b = 0; for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) { const v = M[(y * 2 + j) * g.w + x * 2 + k]; if (v > lo && v <= hi && v > b) b = v; } return b; };
    for (let i = 0; i < use.length; i++) {
      if (use[i] < 1.35) continue; const x = i % UW, y = (i / UW) | 0, mt = um(g.mat, x, y, 0, 1e3); if (mt < .5) continue; let open = 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < UW && Y < SU.h && um(g.walk, X, Y, 0, g.strict ? 9 : 1e3)) open++; }
      const v = g.strict ? Math.max(0, use[i] - 2) * (open <= 2 ? .8 : open === 3 ? .4 : .2) * .6 : Math.max(0, use[i] - 1.35) * (open <= 2 ? 1.6 : 1) * (mt < 1 ? .6 : 1);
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
    /* 受傷的機率：有走道少四成；堆高機和人分開走再少，混在一起走就多 */
    const mix = mixN ? mixA / mixN : 0, inj = (g.aisles ? .6 : 1) * (g.hasF ? g.lanes && g.aisles ? .55 + .6 * mix : 1.12 : 1);
    return { inj, mix, pb, PF, nar: g.nar, nl: g.nl, badBelt: g.bad, comps: g.comps, strict: g.strict, side, side2, s2x, doors, gasD, dryD, g, legs, total, eff, miss, blocked: [...new Set(blocked)], lk, fn: [...fn], jam, jams: jams.slice(0, 4), jamAll: jams, noise, rest, wc, ok: !miss.length && !blocked.length };
  },
  /* 通往戶外晾片區的門：離晾片區最近、沒被擋住的邊格 */
  /* 晾片區那扇門開在哪面牆：轉角的格子選面向晾片區的那一面 */
  sideE(x, y, S, p) { const l = []; if (x < 1) l.push([0, -p[0]]); if (x >= S.w - 1) l.push([1, p[0] - S.w]); if (y >= S.h - 1) l.push([2, p[1] - S.h]); if (y < 1) l.push([3, -p[1]]); return l.sort((a, b) => b[1] - a[1])[0][0]; },
  side(site, objs, ds) {
    const S = SITES[site], G = Yard.G_, d = Yard.F.dry && Yard.F.dry[0]; if (!G || !d) return null; ds = ds || this.doors(site, objs); const a = Yard.rect(d, G.site), p = Yard.inHall(G, (a[0] + a[2]) / 2, (a[1] + a[3]) / 2), k = G.dr && G.dr.side, own = new Uint8Array(S.w * S.h); for (const o of objs) if (!o.f && !FLR(o.t)) { const r = this.rect(o); for (let y = Math.floor(r.y0); y < r.y1; y++) for (let x = Math.floor(r.x0); x < r.x1; x++) own[y * S.w + x] = o.t === 'store' ? 1 : 2; } const ai = this.strict(objs) ? new Set(objs.filter(o => o.t === 'aisle').map(o => Math.floor(o.y) * S.w + Math.floor(o.x))) : null; /* 舊存檔第一次開：沿用原本接在走道上的那扇門 */
    if (k && k[2] === Math.round(p[0]) && k[3] === Math.round(p[1]) && k[0] < S.w && k[1] < S.h && own[k[1] * S.w + k[0]] < 2) return { ...this.dc(k[0], k[1], S), x: k[0], y: k[1], p }; let b = null, bd = 1e9;
    /* 開在面向晾片區的那面牆：離晾片區邊緣最近的格子優先，再挑靠中間的 */
    const q0 = Yard.inHall(G, a[0], a[1]), q1 = Yard.inHall(G, a[2], a[3]), lo = [Math.min(q0[0], q1[0]), Math.min(q0[1], q1[1])], hi = [Math.max(q0[0], q1[0]), Math.max(q0[1], q1[1])], far = (v, k) => Math.max(0, lo[k] - v, v - hi[k]);
    for (let y = 0; y < S.h; y++) for (let x = 0; x < S.w; x++) { if (x && x < S.w - 1 && y && y < S.h - 1) continue; const i = y * S.w + x; if (own[i] || ds.some(d => Math.abs(d.x - x) + Math.abs(d.y - y) < 2)) continue; const e = this.sideE(x, y, S, p), w = [[0, y + .5], [S.w, y + .5], [x + .5, S.h], [x + .5, 0]][e], v = Math.hypot(far(w[0], 0), far(w[1], 1)) + Math.hypot(w[0] - p[0], w[1] - p[1]) * .2 + (ai && !ai.has(i) ? 500 : 0); if (v < bd) { bd = v; b = { ...this.dc(x, y, S), x, y, p }; } } return b;
  },
  /* 第二扇門：晾好的片材從這裡回廠。跟進的門至少隔 3 格，走得到走道的格子優先 */
  sides(site, objs, ds) { ds = ds || this.doors(site, objs); const a = this.side(site, objs, ds); if (!a) return []; const b = this.sideC(site, objs, ds, a, 1)[0]; return b ? [a, b] : [a]; },
  sideC(site, objs, ds, a, n) {
    const S = SITES[site], G = Yard.G_, p = a.p, k = G.dr && G.dr.side2, own = new Uint8Array(S.w * S.h); for (const o of objs) if (!o.f && !FLR(o.t)) { const r = this.rect(o); for (let y = Math.floor(r.y0); y < r.y1; y++) for (let x = Math.floor(r.x0); x < r.x1; x++) own[y * S.w + x] = o.t === 'store' ? 1 : 2; }
    if (n === 1 && k && k[2] === Math.round(p[0]) && k[3] === Math.round(p[1]) && k[0] < S.w && k[1] < S.h && own[k[1] * S.w + k[0]] < 2 && Math.abs(k[0] - a.x) + Math.abs(k[1] - a.y) > 1) return [{ ...this.dc(k[0], k[1], S), x: k[0], y: k[1], p }];
    const ai = this.strict(objs) ? new Set(objs.filter(o => o.t === 'aisle').map(o => Math.floor(o.y) * S.w + Math.floor(o.x))) : null, l = []; for (let y = 0; y < S.h; y++) for (let x = 0; x < S.w; x++) { if (x && x < S.w - 1 && y && y < S.h - 1) continue; const i = y * S.w + x, g = Math.abs(x - a.x) + Math.abs(y - a.y); if (own[i] || g < 3 || ds.some(d => Math.abs(d.x - x) + Math.abs(d.y - y) < 2)) continue; const e = this.sideE(x, y, S, p), w = [[0, y + .5], [S.w, y + .5], [x + .5, S.h], [x + .5, 0]][e]; l.push([Math.hypot(w[0] - p[0], w[1] - p[1]) + (e === this.sideE(a.x, a.y, S, p) ? 0 : 4) + (ai && !ai.has(i) ? 500 : 0), x, y]); }
    return l.sort((a, b) => a[0] - b[0]).slice(0, n).map(([, x, y]) => ({ ...this.dc(x, y, S), x, y, p }));
  },
  /* 還沒決定回來的門：試最近的幾格，也試兩扇門對調，挑最不塞、走最短的 */
  sideP(G, A) {
    const objs = G.objs.filter(o => !o.f), d = G.dr, p = A.side.p, v = (x, y) => [x, y, Math.round(p[0]), Math.round(p[1])], s0 = d.side, L = this.sideC(G.site, objs, A.doors, A.side, 200), T = L.filter((_, i) => i < 8 || i % 3 === 0).slice(0, 14); let b = null, bv = 1e9;
    for (const c of T) for (const w of [0, 1]) { const a = v(A.side.x, A.side.y), q = v(c.x, c.y); d.side = w ? q : a; d.side2 = w ? a : q; const R = this.analyze(G.site, G.objs), z = R.total + R.jam * 25 + (R.ok ? 0 : 1e4) + (R.s2x ? 1e3 : 0) + w * 3; if (z < bv) { bv = z; b = [d.side, d.side2]; } }
    if (b) [d.side, d.side2] = b; else { d.side = s0; delete d.side2; } return !!b;
  },
  /* 記住每扇門的位置，只有玩家搬建築或改門才會變 */
  pin(G, A) { if (!G.objs.some(o => !o.f && !FLR(o.t))) { G.dr = { ...G.dru }; return; } if (!A.ok && !(G.dr && Object.keys(G.dr).length)) return; const d = G.dr = G.dr || {}; for (const o of A.doors) d[o.id] = [o.x, o.y]; if (A.side) d.side = [A.side.x, A.side.y, Math.round(A.side.p[0]), Math.round(A.side.p[1])]; if (A.side2) { const k = d.side2; if (A.ok && !(k && k[2] === d.side[2] && k[3] === d.side[3] && k[0] === A.side2.x && k[1] === A.side2.y)) return this.sideP(G, A); } },
  /* 自動排：依流程順序，料架靠後牆，成品區靠近通往成品倉庫的門 */
  auto(site) { if (!(W.v > 1 && W.ms === 1)) return this.auto_(site, 1); let l; for (let k = 1; k > .6; k -= .06) { l = this.auto_(site, k); if (!this.left) break; } return l; },
  auto_(site, kT) {
    const S = SITES[site], T = tgtOf(site) * kT, V = W.v > 1, out = [], occ = new Uint8Array(S.w * S.h * 4), free = (x, y, w, h) => { if (x < 0 || y < 0 || x + w > S.w || y + h > S.h) return 0; for (let j = y * 2; j < (y + h) * 2; j++) for (let i = x * 2; i < (x + w) * 2; i++) if (occ[j * S.w * 2 + i] || keep.has((j >> 1) * S.w + (i >> 1))) return 0; return 1; };
    const want = (Yard.F.ports || []).filter(p => p.cells[0] && p.cells[0][0] < S.w && p.cells[0][1] < S.h), keep = new Set(), door = t => { const p = want.find(p => p.t === t); return p ? p.cells[0] : [t === 'wraw' ? 0 : S.w >> 1, 0]; }; for (const p of want) { const [x, y] = p.cells[0], [dx, dy] = [[1, 0], [-1, 0], [0, -1], [0, 1]][p.e]; keep.add(y * S.w + x); if (x + dx >= 0 && x + dx < S.w && y + dy >= 0 && y + dy < S.h) keep.add((y + dy) * S.w + x + dx); }
    const put = (t, x, y, r) => { const e = EQ[t], [w, h] = r % 2 ? [e.h, e.w] : [e.w, e.h]; for (let j = y * 2; j < (y + h) * 2; j++) for (let i = x * 2; i < (x + w) * 2; i++) occ[j * S.w * 2 + i] = 1; out.push({ t, x, y, r }); };
    const nk = (V ? { s: 3, m: 6, l: 9, xl: 12 } : { s: 2, m: 3, l: 6, xl: 8 })[site], L = [], RC = { w: 5, h: 5 }, E = t => t === 'RC' ? RC : EQ[t]; STAGES.forEach(s => { const e = EQ[s.eq]; if (e.out) return; const n = Math.max(1, s.eq === W.key ? Math.round(T / e.cap) : Math.ceil(T * (e.w * e.h > 40 ? .8 : 1.04) / e.cap)); for (let i = 0; i < n; i++) L.push(s.eq); if (V && W.k === 'foam' && s.eq === 'weld') for (let i = 0; i < Math.ceil(SZK[site] / 2); i++) L.push('RC'); });
    { const d = door('wraw'), c = []; for (let X = 0; X + 1 < S.w; X += 2) if (free(X, S.h - 1, 2, 1)) c.push(X); c.sort((a, b) => Math.abs(a + 1 - d[0]) - Math.abs(b + 1 - d[0])); for (const X of c.slice(0, nk)) put('rack', X, S.h - 1, 1); } let bot = S.h - 2, x = 0, h = 0, row = []; const wide = L.reduce((s, t) => s + (E(t).w + 1) * (E(t).h + 1), 0) / S.w > S.h - 5;
    this.left = 0; const flush = () => { if (!row.length) return; if (bot - h < 1) { this.left += row.length; row = []; x = 0; h = 0; return; } let up = 0; while (bot - h - up >= 1 && row.some(([t, X]) => !free(X, bot - E(t).h - up, E(t).w, E(t).h))) up++; if (bot - h - up < 1) up = 0; for (const [t, X] of row) if (t === 'RC') { const Y = bot - 5 - up; put('crush', X, Y, 0); put('silo', X + EQ.crush.w, Y, 0); put('pell', X + EQ.crush.w + EQ.silo.w, Y, 0); } else put(t, X, bot - E(t).h - up, 0); bot -= up; bot -= h + 1; row = []; x = 0; h = 0; };
    if (V && W.ms === 1) { /* 照流程從後牆往前排：兩台背靠背，每兩台中間留一條走道，每排之間也留一條 */
      const q = L.slice(), PT = (t, X, Y) => { if (t === 'RC') { put('crush', X, Y, 0); put('silo', X + EQ.crush.w, Y, 0); put('pell', X + EQ.crush.w + EQ.silo.w, Y, 0); } else put(t, X, Y, 0); }; let b = S.h - 2; bot = S.h - 2;
      while (q.length) {
        const H = Math.max(...q.slice(0, Math.max(3, Math.floor(S.w / 4))).filter((t, i, a) => t === a[0] || E(t).h <= E(a[0]).h).map(t => E(t).h)), Y0 = b - H; if (Y0 < 1) { const h2 = E(q[0]).h; if (b - h2 < 1) break; }
        const HH = Math.min(H, b - 1); let X = 0, pr = 0, n = 0; while (X < S.w && q.length) {
          const k = q.findIndex(t => E(t).h <= HH && X + E(t).w <= S.w); if (k < 0) break; const t = q[k], e = E(t), m = Math.floor(HH / e.h); let c = 0; const fb = (MS.PT[t] || [])[0] === 'b' && !MS.HAND[t]; if ((m > 2 || fb) && pr && X + e.w === S.w) break; if ((m > 2 || fb) && !X) pr = 1; for (let j = 0; j < m; j++) { const z = q.indexOf(t); if (z < 0) break; const Y = b - (j + 1) * e.h; if (!free(X, Y, e.w, e.h)) continue; PT(t, X, Y); q.splice(z, 1); c++; } if (!c) { X++; pr = 0; continue; } n += c; X += e.w; pr++; if (pr > 1 || t === 'RC') { X++; pr = 0; }
        } if (!n) break; bot = b - HH; b -= HH + 1; }
      this.left += q.length;
    } else for (const t of L) { const e = E(t); if (x + e.w > S.w - (wide ? 0 : e.w > 3 ? 0 : 1)) flush(); row.push([t, x]); x += e.w + 1; h = Math.max(h, e.h); } flush();
    let k = { s: 3, m: 6, l: 12, xl: 20 }[site]; { const d = door('wfg'), c = []; for (let y = 0; y < S.h; y++) for (let X = 0; X < S.w; X++) if (free(X, y, 1, 1)) c.push([Math.hypot(X - d[0], y - d[1]) + (V && W.ms === 1 ? 0 : y < Math.max(1, bot) ? 0 : 6), X, y]); c.sort((a, b) => a[0] - b[0]); for (const [, X, y] of c.slice(0, k)) put('store', X, y, 0); }
    b: for (let i = 0; i < { s: 1, m: 1, l: 2, xl: 3 }[site]; i++) for (let y = S.h - 4; y >= 1; y--) if (free(S.w - 3, y, 3, 3) && free(S.w - 4, y, 1, 3)) { put('brk', S.w - 3, y, 0); continue b; }
    if (V || site === 'l') { let n = V ? { s: 1, m: 2, l: 4, xl: 7 }[site] : 2; for (let Y = 1; Y < S.h - 3 && n; Y++) for (let X = 1; X < S.w && n; X++) if (free(X, Y, 1, 2)) { put('fork', X, Y, 0); n--; X++; } } return out;
  },
  /* 進出料口被隔壁頂住時：大機器轉 180 度，人工站換一邊 */
  free_(site, l) {
    const S = SITES[site], W_ = S.w * 2, own = new Uint8Array(W_ * S.h * 2); for (const o of l) if (!FLR(o.t) && !this.ROOMS.includes(o.t)) { const a = this.rq(o); for (let y = a.y0; y < a.y1; y++) for (let x = a.x0; x < a.x1; x++) own[y * W_ + x] = 1; } const op = (o, s) => this.cnt_(MS.face(o, s, S).l, own, W_);
    for (const o of l) { if (o.f || !MS.PT[o.t]) continue; const P = MS.PT[o.t]; if (MS.HAND[o.t]) { const ok = [...'abcd'].map(s => [s, op(o, s)]).filter(q => q[1] > 0).sort((a, b) => b[1] - a[1]).map(q => q[0]); for (const io of [0, 1]) if (ok.length && !ok.includes(P[io])) o[io ? 'po' : 'pi'] = ok.find(s => s !== (io ? o.pi || P[0] : P[1])) || ok[0]; } else { const q = { ...o, r: (o.r + 2) % 4 }, v = z => Math.min(op(z, P[0]), op(z, P[1])); if (!v(o) && v(q)) o.r = q.r; } } return l;
  },
  cnt_: (l, own, w) => l.reduce((s, [x, y]) => s + (own[y * w + x] ? 0 : 1), 0),
  /* 建議佈局：能用，但留有改善空間 */
  preset(site) {
    const S = SITES[site], k = W.k + W.v + site + S.w + '_' + S.h + (Yard.F.ports || []).map(p => p.t + p.cells[0]).join('_'); let m = this.memo[k];
    if (!m) { this.left = 0; let l0 = 0; const ok = l => Layout.analyze(site, l.map((o, i) => ({ id: i + 1, ...o })).concat(this.extra())).ok; let l = this.base(site); l0 = this.left; l = Util.place(site, l); if (!ok(l)) { const a = Util.place(site, this.auto(site)); if (ok(a)) l = a; else this.left = 0; } this.free_(site, l); m = this.memo[k] = { l, left: W.v > 1 ? l0 : this.left }; } this.left = m.left; return m.l.map(o => ({ ...o }));
  },
  /* 自動補走道：從最大的一片走道開始，一台一台接過去。回傳要新增的格子，stuck 是真的接不到的設備 */
  fix(site, all) {
    const S = SITES[site], W_ = S.w * 2, H_ = S.h * 2, G = Yard.G_, aw = G.aw, at = l => this.tiles(l.map(i => [i % W_, (i / W_) | 0]), 'aisle', S), full = l => all.concat(at(l).map((o, k) => ({ id: -100 - k, ...o }))), an = (l, w) => { G.aw = w; const A = this.analyze(site, full(l)); G.aw = aw; return A; };
    const taken = new Uint8Array(W_ * H_); for (const o of all) if (!o.f) { const a = this.rq(o); for (let y = a.y0; y < a.y1; y++) for (let x = a.x0; x < a.x1; x++) taken[y * W_ + x] = 1; }
    /* 先照東西走的路線畫，每一段都走最短，再把其他設備接上來；放得下就鋪滿 2 公尺寬 */
    const seed = new Set(), put = i => { const x = (i % W_) & ~1, y = ((i / W_) | 0) & ~1; for (const k of [0, 1]) for (const m of [0, 1]) { const j = (y + k) * W_ + x + m; if (!taken[j]) seed.add(j); } }, A0 = an([], 0); for (const l of A0.legs) { const by = {}; for (const p of l.paths) { const e = p[p.length - 1], s = p[0]; for (const k of ['a' + e, 'b' + s]) if (!by[k] || by[k].length > p.length) by[k] = p; } for (const k in by) for (const i of by[k]) if (!taken[i]) put(i); }
    let l = [...seed], R = this.fix1(site, full(l)); l = [...new Set(l.concat(R.cells))]; for (const i of l) taken[i] = 1;
    /* 最擠的地方加寬 */
    for (let k = 0; k < 4; k++) { const A = an(l, 1); if (A.jam < 1) break; let n = 0; for (const [x, y] of A.jamAll.slice(0, 24)) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const X = (x + dx) * 2 + a, Y = (y + dy) * 2 + b, i = Y * W_ + X; if (X < 0 || Y < 0 || X >= W_ || Y >= H_ || taken[i]) continue; taken[i] = 1; l.push(i); n++; } if (!n) break; }
    return { add: at(l), stuck: R.stuck };
  },
  /* 堆高機路線：把門、料架、成品區、停車位接成一片 */
  fixL(site, all) { const A = this.analyze(site, all), ids = new Set(A.fn.filter(o => !o.dock).map(o => o.id)), ds = new Set(A.fn.filter(o => o.dock && !o.sd).map(o => o.d.i)); return this.fix1(site, all, 'lane', o => o.door ? ds.has(o.i) : ids.has(o.id) || o.t === 'fork'); },
  fix1(site, all, K = 'aisle', want) {
    const U_ = SITES[site], S = { w: U_.w * 2, h: U_.h * 2 }, n = S.w * S.h, objs = all.filter(o => !o.f), add = [], cost = new Float32Array(n).fill(1); const own = new Uint8Array(n), A = new Set();
    for (const o of objs) { const a = this.rq(o); for (let y = a.y0; y < a.y1; y++) for (let x = a.x0; x < a.x1; x++) { const i = y * S.w + x; if (o.t === K) { cost[i] = .05; A.add(i); } else if (FLR(o.t)) cost[i] = K === 'lane' ? 1.8 : 1.1; else if (K === 'lane' && o.t === 'store') { cost[i] = 1.6; own[i] = 1; } else { cost[i] = 0; own[i] = 1; } } }
    /* 只剩一兩格走道可以靠近的設備，路線盡量不要壓掉那幾格 */
    if (K === 'lane') for (const o of objs) { if (!EQ[o.t].ops || o.t === 'store' || o.t === 'rack') continue; const a = this.rq(o), l = []; for (let y = a.y0 - 1; y <= a.y1; y++) for (let x = a.x0 - 1; x <= a.x1; x++) if ((x < a.x0 || x >= a.x1) !== (y < a.y0 || y >= a.y1) && x >= 0 && y >= 0 && x < S.w && y < S.h && cost[y * S.w + x] > .1) l.push(y * S.w + x); if (l.length < 9) for (const i of l) cost[i] = 14; }
    const nb = (i, f) => { const x = i % S.w, y = (i / S.w) | 0; if (x) f(i - 1); if (x < S.w - 1) f(i + 1); if (y) f(i - S.w); if (y < S.h - 1) f(i + S.w); };
    const T = []; for (const d of this.doors(site, objs)) if (!want || want({ door: 1, i: d.i })) T.push({ door: 1, c: d.c.filter(i => cost[i]) }); if (!want) for (const d of all.some(o => o.f === 9 && o.t === 'cnc') ? this.sides(site, objs) : []) { if (d.c.some(i => cost[i])) T.push({ door: 1, c: d.c.filter(i => cost[i]) }); } for (const o of objs) { if (want && !want(o)) continue; if (FLR(o.t) || !(EQ[o.t].ops || EQ[o.t].st !== undefined || o.t === 'rack' || o.t === 'store' || ['brk', 'cant', 'wc', 'clinic', 'fork'].includes(o.t))) continue; const a = this.rq(o), c = []; for (let y = a.y0 - 1; y <= a.y1; y++) for (let x = a.x0 - 1; x <= a.x1; x++) { if ((x < a.x0 || x >= a.x1) === (y < a.y0 || y >= a.y1) || x < 0 || y < 0 || x >= S.w || y >= S.h) continue; const i = y * S.w + x; if (cost[i]) c.push(i); } T.push({ o, c }); }
    /* 目前最大的一片 */
    const comp = i0 => { const s = new Set([i0]), q = [i0]; while (q.length) nb(q.pop(), j => { if (A.has(j) && !s.has(j)) { s.add(j); q.push(j); } }); return s; }; let net = new Set(); const seen = new Set(); for (const i of A) if (!seen.has(i)) { const s = comp(i); for (const j of s) seen.add(j); if (s.size > net.size) net = s; }
    if (!net.size) { const d = T.find(t => t.c.length); if (!d) return { add, cells: [], stuck: T.map(t => t.o).filter(Boolean) }; const i = d.c[0]; net.add(i); if (!A.has(i)) { A.add(i); add.push(i); cost[i] = .05; } }
    const stuck = [], left = T.filter(t => t.c.length); for (const t of T) if (!t.c.length && t.o && t.o.t !== 'store') stuck.push(t.o);
    const g = { w: S.w, h: S.h }; while (left.length) {
      const f = this.field(g, cost, [...net]); let bi = -1, bc = -1, bd = 1e8; left.forEach((t, k) => { for (const c of t.c) if (f.d[c] < bd) { bd = f.d[c]; bi = k; bc = c; } }); if (bi < 0) { for (const t of left) if (t.o && t.o.t !== 'store') stuck.push(t.o); break; }
      left.splice(bi, 1); for (let c = bc, k = 0; c >= 0 && k++ < 999; c = f.from[c]) { if (!net.has(c)) { net.add(c); if (!A.has(c)) { A.add(c); if (cost[c] < 1.05 || K === 'lane' && !own[c]) { add.push(c); cost[c] = .05; } } for (const j of comp(c)) net.add(j); } }
    }
    /* 沒有接起來的零星走道也接上，避免留下孤島 */
    const all_ = new Set(add); for (const i of add) { const x = i % S.w, y = (i / S.w) | 0; for (const [a, b] of K === 'lane' ? [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]] : [[x % 2 ? -1 : 1, 0], [0, y % 2 ? -1 : 1], [x % 2 ? -1 : 1, y % 2 ? -1 : 1]]) { const X = x + a, Y = y + b, j = Y * S.w + X; if (X >= 0 && Y >= 0 && X < S.w && Y < S.h && !own[j] && !A.has(j) && (cost[j] === 1 || K === 'lane' && cost[j] === 1.8 && 0)) all_.add(j); } }
    const cells = [...all_]; return { add: this.tiles(cells.map(i => [i % S.w, (i / S.w) | 0]), K, U_), cells, stuck };
  },
  extra: () => (Yard.G_ && Yard.G_.objs || []).filter(o => o.f === 9), memo: {},
  base(site) {
    const S = SITES[site], B = SITES0[site]; if (site === 'xl' || Yard.G_ && Yard.G_.dru && Object.keys(Yard.G_.dru).length || W.v > 1 && (W.k !== 'foam' || site !== 's') || W.k !== 'metal' && W.k !== 'foam' || S.w < B.w || S.h < B.h || (Yard.F.ports || []).some(p => p.t !== 'off' && p.e !== (p.t === 'wraw' ? 0 : 3))) return this.auto(site);
    if (W.v > 1) return [['fork', 12, 17, 1], ['weld', 2, 4], ['weld', 4.5, 4], ['weld', 7, 4], ['weld', 9.5, 4], ['weld', 12, 4], ['saw', 2, 13.5, 1], ['saw', 2, 11, 1], ['rack', 0, 17, 1], ['rack', 2, 17, 1], ['rack', 4, 17, 1], ['pell', 10.5, 12], ['silo', 11.5, 12], ['crush', 11.5, 10], ['qc', 1.5, 2], ['qc', 3.5, 2], ['qc', 5, 2], ['qc', 6.5, 2], ['pack', 8.5, .5], ['pack', 11, .5], ['store', 2, 0], ['store', 3, 0], ['store', 4, 0], ['store', 5, 0], ['store', 6, 0]].map(([t, x, y, r]) => ({ t, x, y, r: r || 0 }));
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
