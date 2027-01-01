'use strict';
/* 戶外鋪面：一格 4 公尺。G.yard.pv = { 'x,y': '種類材質' }，r 車道、w 人行道、z 人行道穿過車道（斑馬線） */
const PM = {
  asp: { n: '瀝青', p: 1200, tr: 1, d: '35 噸可以走', x: '停著裝卸會壓出車轍', y: '每 5 年補一次', f: '車道', mt: .05 },
  con: { n: '混凝土', p: 1800, tr: 1, d: '35 噸可以走、可以停', x: '最耐壓，裂縫要補', y: '每 10 年補一次', f: '碼頭前面', mt: .02 },
  brk: { n: '連鎖磚', p: 1500, tr: 0, d: '小客車以下', x: '好走，壞一塊換一塊', y: '每 8 年整平一次', f: '人行道', mt: .03 },
  grs: { n: '植草磚', p: 1100, tr: 0, d: '小客車以下', x: '會透水，也比較涼', y: '要定期除草', f: '停車格', mt: .07 },
  grv: { n: '碎石', p: 350, tr: 1, d: '35 噸可以走，速度慢', x: '灰塵飄進廠房，不良率上升', y: '每年補石頭', f: '臨時使用', mt: .3 }
}, PMK = Object.keys(PM);
const Pave = {
  im: {}, need() { return Promise.all(PMK.map(k => this.im[k] ? 0 : new Promise((ok, no) => { const i = new Image(); i.onload = () => { this.im[k] = i; ok(); }; i.onerror = no; i.src = 'img/rd_' + k + '.webp'; }))); },
  key: (x, y) => x + ',' + y, pv: G => G.yard.pv || (G.yard.pv = {}),
  road: v => v && (v[0] === 'r' || v[0] === 'z'), walk: v => v && (v[0] === 'w' || v[0] === 'z'), mat: v => v ? v.slice(1, 4) : '',
  /* 被建築蓋住的格子（大門和碼頭的地面車子會開上去，不算蓋住） */
  cov(G, dk) { const s = new Map(); for (const o of G.yard.o) { if (o.t === 'gate' || !dk && YD[o.t]) continue; const a = Yard.rect(o, G.site); for (let y = a[1]; y < a[3]; y++) for (let x = a[0]; x < a[2]; x++) s.set(x + ',' + y, o); } return s; },
  /* 沒有自己動過鋪面以前，照貨車路線鋪好 8 公尺寬的瀝青，碼頭前用混凝土；搬建築時跟著重鋪 */
  auto(G) {
    const Y = G.yard; if (Y.pv && !Y.pa) return; Y.pa = 1; Y.pv = {}; Yard.calc(G); const cv = this.cov(G, 1), pv = {}, [W, D] = LOT[G.site], put = (x, y, v) => { if (x >= 0 && y >= 0 && x < W && y < D && !cv.has(x + ',' + y)) pv[x + ',' + y] = v; };
    for (const [o, p] of Yard.F.route) { for (let i = 0; i < p.length; i++) { const [x, y] = p[i], n = p[i + 1] || p[i - 1] || p[i], v = n[0] === x; put(x, y, 'rasp'); if (v) put(cv.has((x + 1) + ',' + y) || x + 1 >= W ? x - 1 : x + 1, y, 'rasp'); else put(x, cv.has(x + ',' + (y - 1)) || y < 1 ? y + 1 : y - 1, 'rasp'); } }
    for (const o of Y.o) if (YD[o.t]) { const a = Yard.rect(o, G.site); for (let y = a[1]; y < a[3]; y++) for (let x = a[0]; x < a[2]; x++) pv[x + ',' + y] = 'rcon'; }
    Y.pv = pv; Yard.calc(G);
  },
  /* 走路能不能從每一棟走到廠房，不用踩到車道 */
  links(G) {
    const pv = this.pv(G), cv = this.cov(G, 1), [W, D] = LOT[G.site], P = { park: 1, off: 1, dorm: 1, dry: 1 }, H = Yard.hall(G), seen = new Set(), ob = new Set([H]), q = [], add = (x, y) => { const k = x + ',' + y; if (x < 0 || y < 0 || x >= W || y >= D || seen.has(k)) return; const o = cv.get(k); if (o) { if (ob.has(o)) return; if (!P[o.t] && !['wraw', 'wfg', 'guard', 'green'].includes(o.t)) return; ob.add(o); ring(o); return; } if (!this.walk(pv[k])) return; seen.add(k); q.push([x, y]); };
    const ring = o => { const a = Yard.rect(o, G.site); for (let x = a[0]; x < a[2]; x++) { add(x, a[1] - 1); add(x, a[3]); } for (let y = a[1]; y < a[3]; y++) { add(a[0] - 1, y); add(a[2], y); } }; ring(H); for (let i = 0; i < q.length; i++) { const [x, y] = q[i]; add(x + 1, y); add(x - 1, y); add(x, y + 1); add(x, y - 1); }
    return G.yard.o.filter(o => P[o.t] && !ob.has(o));
  },
  /* 沒有人行道的那一棟，員工現在怎麼走到廠房 */
  way(G, o) { const H = Yard.rect(Yard.hall(G), G.site), a = Yard.rect(o, G.site), cv = this.cov(G, 1), [W, D] = LOT[G.site], fr = new Map(), q = [], put = (x, y, f) => { const k = x + ',' + y; if (x < 0 || y < 0 || x >= W || y >= D || cv.has(k) || fr.has(k)) return; fr.set(k, f); q.push([x, y]); }; for (let x = a[0]; x < a[2]; x++) { put(x, a[1] - 1, 0); put(x, a[3], 0); } for (let y = a[1]; y < a[3]; y++) { put(a[0] - 1, y, 0); put(a[2], y, 0); } for (let i = 0; i < q.length; i++) { const [x, y] = q[i]; if (x >= H[0] - 1 && x <= H[2] && y >= H[1] - 1 && y <= H[3] && ((x >= H[0] && x < H[2]) || (y >= H[1] && y < H[3]))) { const l = []; let p = [x, y]; while (p) { l.push(p); p = fr.get(p[0] + ',' + p[1]); } return l.reverse(); } for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) put(x + u, y + v, q[i]); } return []; },
  /* 鋪面對經營的影響，寫進 Yard.F */
  calc(G, F) {
    F.dust = 0; F.pmt = 0; F.nowalk = []; F.pwarn = ''; const pv = G.yard.pv; if (!pv || !Object.keys(pv).length) return F; const cv = this.cov(G), U = new Set(); let n = 0, grv = 0, bad = 0, one = 0, none = 0;
    for (const [o, p] of F.route) for (const [x, y] of p) { const k = x + ',' + y; if (U.has(k)) continue; U.add(k); n++; const v = pv[k], m = this.mat(v); if (!this.road(v)) none++; else if (m === 'grv') grv++; else if (!PM[m].tr) bad++; if (this.road(v) && ![1, -1].some(a => [1, -1].some(b => this.road(pv[(x + a) + ',' + y]) && this.road(pv[x + ',' + (y + b)]) && this.road(pv[(x + a) + ',' + (y + b)])))) one++; }
    for (const k in pv) { if (cv.has(k)) continue; const m = PM[this.mat(pv[k])]; F.pmt += 16 * m.p * m.mt / 12 * (U.has(k) && !m.tr ? 5 : 1); } for (const o of G.yard.o) if (YD[o.t]) { const a = Yard.rect(o, G.site); for (let y = a[1]; y < a[3]; y++) for (let x = a[0]; x < a[2]; x++) if (this.mat(pv[x + ',' + y]) === 'asp') F.pmt += 16 * PM.asp.p * PM.asp.mt / 12 * 2; }
    F.pmt = Math.round(m$(F.pmt)); if (n) { F.dust = (grv + none) / n * .006; const slow = (grv + none * 1.3 + bad) / n; if (slow > .5 && F.tk > 1) F.tk--; if (one / n > .5 && F.route.length > 2 && F.tk > 1) { F.tk--; F.one = 1; } F.pwarn = bad ? '貨車會開過連鎖磚或植草磚，35 噸會把它壓壞，保養費變成五倍' : none / n > .15 ? '貨車有一段路沒有鋪，會揚塵，車也開得慢' : grv / n > .3 ? '貨車走碎石路，揚塵會飄進廠房，不良率多 ' + (F.dust * 100).toFixed(1) + '%' : F.one ? '車道只有 4 公尺寬，會車要等，每天少出一車' : ''; }
    F.nowalk = this.links(G); F.inj *= F.nowalk.length ? 1 + F.nowalk.length * .03 : .88; return F;
  },
  /* 一塊範圍鋪下去要多少錢，會改到哪些格子 */
  quote(G, tab, mat, r) {
    const pv = this.pv(G), cv = this.cov(G), L = []; let c = 0, zx = 0; for (let y = r[1]; y < r[3]; y++) for (let x = r[0]; x < r[2]; x++) { const k = x + ',' + y, o = pv[k]; if (cv.has(k)) continue; if (tab === 'x') { if (o) { L.push([k, null]); c += G.open ? 16 * 150 : -16 * PM[this.mat(o)].p * (G.yard.pa ? 0 : 1); } continue; } let v = (tab === 'w' ? 'w' : 'r') + mat, p = PM[mat].p; if (tab === 'w' && this.road(o)) { v = 'z' + this.mat(o); p = 120; zx++; } else if (tab === 'r' && this.walk(o)) { v = 'z' + mat; zx++; } if (v === o) continue; L.push([k, v]); c += 16 * p; }
    return { L, c: Math.round(m$(c) / 100) * 100, m2: L.length * 16, zx };
  },
  /* 同材質的格子併成長方形，畫起來才快 */
  runs(pv, f) { const s = new Map(Object.entries(pv).filter(([, v]) => f(v)).map(([k, v]) => [k, this.mat(v)])), out = []; for (const k of [...s.keys()].sort((a, b) => { const p = a.split(',').map(Number), q = b.split(',').map(Number); return p[1] - q[1] || p[0] - q[0]; })) { if (!s.has(k)) continue; const m = s.get(k), [x, y] = k.split(',').map(Number); let w = 1, h = 1; while (s.get((x + w) + ',' + y) === m) w++; for (;;) { let ok = 1; for (let i = 0; i < w; i++) if (s.get((x + i) + ',' + (y + h)) !== m) { ok = 0; break; } if (!ok) break; h++; } for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) s.delete((x + i) + ',' + (y + j)); out.push([m, x * 4, y * 4, (x + w) * 4, (y + h) * 4]); } return out; },
  /* 標線：車道邊線、中線、斑馬線。回傳 [種類, x0, y0, x1, y1]（公尺） */
  marks(G) {
    const pv = this.pv(G), cv = this.cov(G, 1), L = [], rd = (x, y) => this.road(pv[x + ',' + y]) && !cv.has(x + ',' + y), ks = Object.keys(pv).map(k => k.split(',').map(Number)).filter(([x, y]) => rd(x, y)), zb = (x, y) => (pv[x + ',' + y] || '')[0] === 'z';
    const run = (x, y, dx, dy) => { let a = 0, b = 0; while (rd(x - dx * (a + 1), y - dy * (a + 1))) a++; while (rd(x + dx * (b + 1), y + dy * (b + 1))) b++; return [a, b]; };
    for (const [x, y] of ks) { const X = x * 4, Y = y * 4; if (zb(x, y)) { const h = this.walk(pv[(x - 1) + ',' + y]) || this.walk(pv[(x + 1) + ',' + y]); for (let i = 0; i < 4; i++) L.push(h ? ['z', X, Y + .25 + i, X + 4, Y + .75 + i] : ['z', X + .25 + i, Y, X + .75 + i, Y + 4]); continue; }
      const H = run(x, y, 1, 0), V = run(x, y, 0, 1), w = H[0] + H[1] + 1, h = V[0] + V[1] + 1, vert = h > w; if (vert && w < 4) { if (H[0] === 0 && y) L.push(['e', X + .25, Y, X + .37, Y + 4]); if (H[1] === 0 && y) L.push(['e', X + 3.63, Y, X + 3.75, Y + 4]); if (w === 2 && H[0] === 1) L.push(['c', X - .07, Y + .6, X + .07, Y + 2.9]); } else if (!vert && h < 4) { if (V[0] === 0) L.push(['e', X, Y + .25, X + 4, Y + .37]); if (V[1] === 0) L.push(['e', X, Y + 3.63, X + 4, Y + 3.75]); if (h === 2 && V[0] === 1) L.push(['c', X + .6, Y - .07, X + 2.9, Y + .07]); } }
    for (const k in pv) if (pv[k][0] === 'w' && !cv.has(k)) { const [x, y] = k.split(',').map(Number), X = x * 4, Y = y * 4, w = (a, b) => this.walk(pv[a + ',' + b]); if (!w(x - 1, y)) L.push(['k', X, Y, X + .18, Y + 4]); if (!w(x + 1, y)) L.push(['k', X + 3.82, Y, X + 4, Y + 4]); if (!w(x, y - 1)) L.push(['k', X, Y, X + 4, Y + .18]); if (!w(x, y + 1)) L.push(['k', X, Y + 3.82, X + 4, Y + 4]); }
    return L;
  },
  /* 平面畫布：S 把公尺換成畫面位置 */
  tex(cx, S, k, x0, y0, x1, y1, al) { const o = S(0, 0), a = S(1, 0), b = S(0, 1), i = this.im[k]; if (!i) return; cx.save(); if (al) cx.globalAlpha = al; cx.beginPath(); [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].forEach((q, i) => i ? cx.lineTo(...S(...q)) : cx.moveTo(...S(...q))); cx.closePath(); cx.clip(); cx.transform((a[0] - o[0]) / 64, (a[1] - o[1]) / 64, (b[0] - o[0]) / 64, (b[1] - o[1]) / 64, o[0], o[1]); cx.fillStyle = cx.createPattern(i, 'repeat'); cx.fillRect(x0 * 64 - 4, y0 * 64 - 4, (x1 - x0) * 64 + 8, (y1 - y0) * 64 + 8); cx.restore(); },
  paint(cx, S, G) { const pv = this.pv(G); for (const r of this.runs(pv, v => 1)) this.tex(cx, S, ...r); const C = { z: '#E6E8E4', e: '#D9DCD8', c: '#E9B93A', k: '#B9B5A8' }; for (const [k, a, b, c, d] of this.marks(G)) { cx.beginPath(); [[a, b], [c, b], [c, d], [a, d]].forEach((q, i) => i ? cx.lineTo(...S(...q)) : cx.moveTo(...S(...q))); cx.closePath(); cx.fillStyle = C[k]; cx.fill(); } },
  sig: G => JSON.stringify(G.yard.pv || 0),
  /* 土地擴建時跟著建築一起移 */
  shift(G, a, dx, dy) { const pv = G.yard.pv; if (!pv || G.yard.pa || !dx && !dy) return; const n = {}; for (const k in pv) { const [x, y] = k.split(',').map(Number); n[(x >= a[2] ? x + dx : x) + ',' + (y >= a[3] ? y + dy : y)] = pv[k]; } G.yard.pv = n; }
};
if (typeof module !== 'undefined') Object.assign(globalThis, { PM, Pave });
