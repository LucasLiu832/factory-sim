'use strict';
/* 廠區畫面：把算好圖的素材依前後順序畫在 canvas 上 */
const View = (() => {
  const RX = [.8192, .5736], UP = [-.3838, .5481, .7431];
  const BODY = { saw: [-.8, -1.7, .85, 1.8], cnc: [-1.7, -2.3, .55, 2], weld: [-1.9, -1.9, 1.5, 1.9], qc: [-.7, -1.55, .35, 1.55], pack: [-.5, -2.9, .5, 2.9], rack: [-.6, -1.9, .6, 1.9], brk: [-2.9, -2.9, 2.9, 2.9], wc: [-1.95, -1.95, 1.95, 1.95], cant: [-3.9, -2.9, 3.9, 2.9], conv: [-.5, -1, .5, 1], store: [-.6, -.6, .6, .6], fork: [-.6, 1.4, .6, 1.9], office: [-2.95, -2.95, 2.95, 2.95], clinic: [-2.95, -2.95, 2.95, 2.95], kitchen: [-2.95, -1.95, 2.95, 1.95], shop: [-2.95, -1.95, 2.95, 1.95], vend: [-.45, -.5, .45, .5], snack: [-.45, -.5, .45, .5], water: [-.35, -.4, .35, .4], fan: [-.4, -.45, .4, .45], pot: [-.35, -.35, .35, .35], sofa: [-.8, -1.8, .8, 1.8], fish: [-.4, -.7, .4, .7], board: [-.3, -.8, .3, .8], panel: [-.35, -.8, .65, .8], comp: [-.65, -1.3, .65, 1.6], tower: [-.8, -.8, .8, .8] }, ROOM = ['brk', 'wc', 'cant', 'clinic', 'kitchen', 'office', 'shop'];
  const LAMP = { cnc: [-.74, 1.46, 2.95], saw: [-.45, .35, 2.15], weld: [1.8, 1.8, 2.2] };
  const HGT = { cnc: 2.6, saw: 1.8, weld: 1.9, qc: 1.7, pack: 1.6, rack: 3.6, brk: 1.2, wc: 1.9, cant: 1.2, conv: .9, store: 1.2, fork: 1.3, office: 1.2, clinic: 1.2, kitchen: 1.2, shop: 1.2, vend: 1.9, snack: 1.9, water: 1.3, fan: 1.8, pot: 1.4, sofa: .9, fish: 1.4, board: 1.8, panel: 2.1, comp: 1.7, tower: 1.7 };
  const body = t => { const I = IW(); return I.body && I.body[t] || BODY[t]; }, lamp = t => { const I = IW(); return I.eq ? I.lamp[t] : LAMP[t]; }, hgt = t => { const I = IW(); return I.hgt && I.hgt[t] || HGT[t]; };
  const IMMP = [[1.55, 2.9]];
  let floor = 0, cv, cx, W, H, dpr, z = 24, ox = 0, oy = 0, sheets = [], order = [], agents = new Map(), trucks = [], t = 0, sparks = 0, flow = false, edit = null, grade = null, fk = [];
  let orb = null, dt3 = 0;                                       // 立體旋轉時的鏡頭 { x, y, a, e, d }
  const S = (x, y, h = 0) => orb ? Walk.oS(x, y, h) : [ox + (x * RX[0] + y * RX[1]) * z, oy - (x * UP[0] + y * UP[1] + h * UP[2]) * z];
  const inv = (sx, sy, h = 0) => { if (orb) return Walk.oInv(sx, sy, h); const a = (sx - ox) / z, b = -(sy - oy) / z - h * UP[2], D = RX[0] * UP[1] - RX[1] * UP[0]; return [(a * UP[1] - RX[1] * b) / D, (RX[0] * b - a * UP[0]) / D]; };
  const depth = (x, y) => x * .5736 - y * .8192;

  /* 這個產業用得到的素材圖，其他產業的不載入 */
  const indSprites = () => { const p = new Set(); for (const t in EQ) if (EQ[t].sp) p.add(EQ[t].sp.replace(/\d$/, '')); return Object.keys(ATLAS).filter(k => { const m = k.match(/^([a-z]+)\d?_/); return m && p.has(m[1]); }); };
  function need(ks) { const s = new Set(ks.map(k => ATLAS[k][0])), l = []; for (const i of s) if (!sheets[i]) l.push(new Promise((ok, no) => { const m = new Image(); m.onload = () => { sheets[i] = m; ok(); }; m.onerror = () => no(new Error(m.src)); m.src = `img/a${i}.webp`; })); return Promise.all(l); }
  function spriteTo(g, n, p, zz, al = 1) { const a = ATLAS[n]; if (!a || !sheets[a[0]]) return; const k = zz / PPM / a[7]; if (al !== 1) g.globalAlpha = al; g.drawImage(sheets[a[0]], a[1], a[2], a[3], a[4], p[0] - a[5] * k, p[1] - a[6] * k, a[3] * k, a[4] * k); if (al !== 1) g.globalAlpha = 1; }
  async function load(site, prog) {
    const get = (src, k) => new Promise((ok, no) => { const i = new Image(); i.onload = () => { prog && prog(k); ok(i); }; i.onerror = () => no(new Error(src)); i.src = src; });
    const l = [need(indSprites())]; for (let i = 0; i < ATLAS_N; i++) if (!sheets[i]) l.push(get(`img/a${i}.webp`, 'a').then(m => { sheets[i] = m; if (i >= ATLAS_P) raws[i] = m; })); for (let i = ATLAS_P; i < ATLAS_N; i++) if (!masks[i]) l.push(get(`img/m${i}.webp`, 'm').then(m => masks[i] = m)); l.push(Slice.load(['plate_0', 'tree_0'].concat(Object.keys(SLC).filter(k => /^port/.test(k))))); await Promise.all(l); wear();
  }
  function init(c) { cv = c; cx = c.getContext('2d'); size(); addEventListener('resize', size); }
  function size() { const r = cv.getBoundingClientRect(); dpr = Math.min(Power.m.dpr, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; grade = null; }
  const dim = s => floor ? { w: F2[s][0], h: F2[s][1] } : SITES[s];
  /* 左邊選單和右邊面板蓋住的地方不算，廠房放在看得到的中間 */
  let PD = [0, 0, 0, 0]; const midX = () => (PD[0] + W - PD[1]) / 2;
  function home(site, full) {
    const bottom = 0; if (typeof Wide !== 'undefined') PD = Wide.pad(!!edit); const VW = Math.max(200, W - PD[0] - PD[1]), VH = H - 70;
    if (orb) { const D = SITES[site], w = D.w * 2, h = D.h * 2; orb.x = w / 2; orb.y = h / 2; const c = Math.abs(Math.cos(orb.a)), k = Math.abs(Math.sin(orb.a)), across = w * k + h * c, deep = w * c + h * k, q = Math.tan(.31); orb.d = Math.max(across / 2 / q / (VW / H) * .92, deep * .5 / q) + deep * .22; orb.lf = 0; orb.sh = (W / 2 - midX()) * 2 * q / H; return; }
    const G = dim(site), w = G.w * 2, h = G.h * 2; const pw = (w * RX[0] + h * RX[1]), ph = (w * .3838 + h * .5481); 
    z = Math.min(VW * .97 / pw, (full ? VH : H * 1.12) / ph); if (!full && H < 520) z = Math.max(z, Math.min(17, VW * 1.15 / pw));
    const os = !full && Sim.G && Sim.G.objs ? Sim.G.objs.filter(o => o.t !== 'dock' && (o.f || 0) === floor && EQ[o.t] && EQ[o.t].cap) : [];
    if (os.length > 3) { const X = os.map(o => { const e = EQ[o.t], r = o.r % 2; return [o.x * 2 + (r ? e.h : e.w), o.y * 2 + (r ? e.w : e.h)]; }), m = i => { const v = X.map(p => p[i]); return [Math.min(...v), Math.max(...v)]; }, a = m(0), b = m(1); return look((a[0] + a[1]) / 2, (b[0] + b[1]) / 2, 40 + H / 2); }
    look(w * .5, h * .5, (full ? 34 : 26) + H / 2);
  }
  function look(x, y, sy = H * .45) { if (orb) { orb.x = x; orb.y = y; return; } ox = oy = 0; const p = S(x, y); ox = midX() - p[0]; oy = sy - p[1]; }
  const clampPan = () => { const G = SITES[Sim.G.site], c = S(G.w, G.h); ox += Math.max(0, W * .1 - c[0]) - Math.max(0, c[0] - W * .9) ; oy += Math.max(0, H * .15 - c[1]) - Math.max(0, c[1] - H * .8); const p = S(G.w, G.h); };
  function pan(dx, dy) { if (orb) { const k = 1 / Walk.oZ(), D = SITES[Sim.G.site], c = Math.cos(orb.a), s = Math.sin(orb.a), v = dy * k / Math.sin(orb.e); orb.x = Sim.clamp(orb.x + c * v - s * dx * k, 0, D.w * 2); orb.y = Sim.clamp(orb.y + s * v + c * dx * k, 0, D.h * 2); return; } ox += dx; oy += dy; const G = dim(Sim.G.site), a = inv(midX(), H / 2); const x = Sim.clamp(a[0], -2, G.w * 2 + 2), y = Sim.clamp(a[1], -4, G.h * 2 + 2); if (x !== a[0] || y !== a[1]) look(x, y, H / 2); }
  function zoom(k, sx, sy) { if (orb) { orb.d = Sim.clamp(orb.d / k, 12, 170); return; } const a = inv(sx, sy), n = Sim.clamp(z * k, 5, 64); z = n; const p = S(a[0], a[1]); ox += sx - p[0]; oy += sy - p[1]; }

  /* ---------- 制服上色：遮罩 紅=上衣 綠=褲子 藍=手；配件圖集 紅=背心 綠=安全帽 ---------- */
  let masks = [], raws = [], hats = {}, bigs = {};
  const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  function tint(im, mk, cs, ref) {
    const w = im.width, h = im.height, a = document.createElement('canvas'), b = document.createElement('canvas'); a.width = b.width = w; a.height = b.height = h; const g = a.getContext('2d'), q = b.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); q.drawImage(mk, 0, 0, w, h);
    const D = g.getImageData(0, 0, w, h), d = D.data, m = q.getImageData(0, 0, w, h).data, k = cs.map(c => c && hex(c));
    for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 4) continue; const l = d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11; for (let j = 0; j < 3; j++) { const v = m[i + j]; if (v < 24 || !k[j]) continue; const f = v / 255, e = l / ref[j]; for (let c = 0; c < 3; c++) { const o = e <= 1 ? k[j][c] * e : k[j][c] + (255 - k[j][c]) * Math.min(1, (e - 1) * .55); d[i + c] = d[i + c] * (1 - f) + o * f; } } }
    g.putImageData(D, 0, 0); b.width = 0; return a;
  }
  const REF = [128, 100, 165], REFO = [165, 214, 200];
  function wear() {
    const G = Sim.G; if (!G || !raws.length) return; const b = G.brand, P = G.ppe;
    raws.forEach((im, i) => { if (i < ATLAS_Q) sheets[i] = tint(im, masks[i], [b.uni, b.pants, P.glove ? b.glove : null], REF); });
    hats = {};
  }
  /* 背心和安全帽依部門、職級上色：一小張一小張染，用到才做 */
  function gear(n, col, hat) { const k = n + col; let m = hats[k]; if (m === undefined) { const a = ATLAS[n]; if (!a || !raws[a[0]] || !masks[a[0]]) return null; const cut = (im, q = im.width / raws[a[0]].width) => { const c = document.createElement('canvas'); c.width = a[3]; c.height = a[4]; c.getContext('2d').drawImage(im, a[1] * q, a[2] * q, a[3] * q, a[4] * q, 0, 0, a[3], a[4]); return c; }; m = hats[k] = tint(cut(raws[a[0]]), cut(masks[a[0]]), hat ? [null, col, null] : [col, null, null], REFO); } return m; }
  function wearOn(n, x, y, col, hat) { const m = gear(n, col, hat), a = ATLAS[n]; if (!m) return; const k = z / PPM, p = S(x, y); cx.drawImage(m, p[0] - a[5] * k, p[1] - a[6] * k, a[3] * k, a[4] * k); }
  /* 識別頁的大圖 */
  async function dress(c, w, vd = 'mfg') {
    const N = ['', '_m', '_v', '_vm', '_h', '_g'], B = bigs[w] = bigs[w] || await Promise.all(N.map(n => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = `img/who_${w}${n}.webp`; }))), G = Sim.G; if (!G || !c.isConnected) return; const b = G.brand, P = G.ppe, g = c.getContext('2d'); c.width = B[0].width; c.height = B[0].height; const full = v => { const k = document.createElement('canvas'); k.width = k.height = 2; const q = k.getContext('2d'); q.fillStyle = v; q.fillRect(0, 0, 2, 2); return k; };
    g.drawImage(tint(B[0], B[1], [b.uni, b.pants, P.glove ? b.glove : null], REF), 0, 0); if (CO.vstD(vd)) g.drawImage(tint(B[2], B[3], [b.vd[vd], null, null], REFO), 0, 0); if (P.gog) g.drawImage(B[5], 0, 0); if (P.helm) g.drawImage(tint(B[4], full('#0f0'), [null, b.hat[0], null], REFO), 0, 0);
    g.save(); g.translate(...(w === 'm' ? LOGO_M : LOGO_F)); g.scale(.3, .3); CO.draw(g, b); g.restore();
  }
  const LOGO_M = [330, 255], LOGO_F = [325, 270];
  /* 牆上的招牌、貨車側面 */
  function sign() {
    const G = Sim.G, D = SITES[G.site], b = G.brand, x = D.w - 4.4, y = D.h * 2, p = S(x, y, 3.05), k = z / 100; cx.save(); cx.transform(RX[0] * k, -UP[0] * k, 0, UP[2] * k, p[0], p[1]);
    const w = CO.fit(cx, b.n, 86, 860), T = 150 + w + 60; cx.translate((880 - T) / 2, 0); cx.fillStyle = 'rgba(16,21,24,.95)'; cx.fillRect(0, 0, T, 150); cx.fillStyle = b.c1; cx.fillRect(0, 144, T, 6); cx.save(); cx.translate(22, 14); cx.scale(1.2, 1.2); CO.draw(cx, b); cx.restore(); cx.fillStyle = '#F2F2EC'; CO.fit(cx, b.n, 86, 860); cx.textAlign = 'left'; cx.textBaseline = 'middle'; cx.fillText(b.n, 165, 76, 860); cx.restore();
  }
  /* 牆上的門：通原料倉庫、成品倉庫和戶外晾片區。左牆和後牆畫門框和門後的樣子，右邊和前面畫門外的地面 */
  let dg = null, gl = []; const gates = () => { const A = edit && edit.A || Sim.A, l = []; if (!A) return l; const D = SITES[Sim.G.site]; for (const d of A.doors) l.push({ id: d.id, x: d.x, y: d.y, e: d.e, k: d.t === 'off' ? 'a' : d.adj ? d.t === 'wraw' ? 'w' : 'f' : 'o', s: '通' + YT[d.t].n + (d.adj ? '' : '，要走戶外') }); const s = A.side; if (s) l.push({ id: 'side', x: s.x, y: s.y, e: Layout.sideE(s.x, s.y, D, s.p), k: 'd', s: A.side2 ? '進晾片區' : '往戶外晾片區' }); if (s && A.side2) l.push({ id: 'side2', x: A.side2.x, y: A.side2.y, e: Layout.sideE(A.side2.x, A.side2.y, D, s.p), k: 'd', s: '晾好回廠' }); if (dg) for (const g of l) if (g.id === dg.id) Object.assign(g, { x: dg.x, y: dg.y, e: dg.e, bad: dg.bad }); return l; };
  /* 選門的位置：門牌可以按住拖，綠線是能開門的牆 */
  const wallP = (D, x, y, e) => [[0, y * 2 + 1], [D.w * 2, y * 2 + 1], [x * 2 + 1, D.h * 2], [x * 2 + 1, 0]][e], hitGate = (x, y) => { let b = null, bd = 1e9; for (const g of gl) { const r = g.r; if (x < r[0] - 8 || x > r[0] + r[2] + 8 || y < r[1] - 11 || y > r[1] + r[3] + 11) continue; const d = Math.hypot(r[0] + r[2] / 2 - x, r[1] + r[3] / 2 - y); if (d < bd) { bd = d; b = g.g; } } return b; };
  function strip(D) { if (!dg) return; cx.lineCap = 'round'; cx.lineWidth = 7; cx.strokeStyle = 'rgba(98,207,182,.85)'; cx.beginPath(); for (const [x, y, e] of dg.cells) { const c = wallP(D, x, y, e), v = e < 2 ? [0, 1] : [1, 0]; cx.moveTo(...S(c[0] - v[0], c[1] - v[1], .05)); cx.lineTo(...S(c[0] + v[0], c[1] + v[1], .05)); } cx.stroke(); cx.lineCap = 'butt'; }
  function opening(D, lb) {
    if (lb) { gl = []; strip(D); }
    for (const g of gates()) {
      const x = g.x * 2 + 1, y = g.y * 2 + 1, c = [[0, y], [D.w * 2, y], [x, D.h * 2], [x, 0]][g.e];
      if (!lb) {
        const n = `port_${g.k}_${'lrbq'[g.e]}`, p = S(c[0], c[1]); if (g.e === 1 || g.e === 3) { Slice.spr(cx, n, p, z); continue; }
        const at = (t, o, h) => g.e ? S(c[0] + t, c[1] - o, h) : S(c[0] + o, c[1] + t, h); for (const q of [[at(-1.82, 0, 0), at(1.82, 0, 0), at(1.82, 0, 3.64), at(-1.82, 0, 3.64)], [at(-1.8, .5, 0), at(1.8, .5, 0), at(1.8, .1, 1.1), at(-1.8, .1, 1.1)]]) { cx.save(); cx.beginPath(); q.forEach((a, i) => i ? cx.lineTo(...a) : cx.moveTo(...a)); cx.closePath(); cx.clip(); Slice.spr(cx, n, p, z); cx.restore(); } continue;
      }
      const p = S(c[0] + (g.e === 1 ? 2.6 : 0), c[1] - (g.e === 3 ? 2.6 : 0), g.e % 2 ? .2 : 4.3); if (p[0] < -40 || p[0] > W + 40) continue; cx.font = '700 13px "Noto Sans TC",sans-serif'; const mv = edit && !orb && !edit.ut && !edit.mk && !edit.t, tx = (mv ? '↔ ' : '') + g.s, w = cx.measureText(tx).width + 14, X = Sim.clamp(p[0], w / 2 + 6, W - w / 2 - 6); if (mv) gl.push({ g, r: [X - w / 2, p[1] - 11, w, 22] }); const cl = g.bad ? '#FF6B4A' : '#F4A622'; cx.beginPath(); cx.roundRect ? cx.roundRect(X - w / 2, p[1] - 11, w, 22, 7) : cx.rect(X - w / 2, p[1] - 11, w, 22); cx.fillStyle = 'rgba(14,18,20,.92)'; cx.fill(); cx.lineWidth = 1.2; cx.strokeStyle = cl; cx.stroke(); cx.fillStyle = cl; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(tx, X, p[1] + .5);
    }
  }
  function decal(k) { const b = Sim.G.brand, p = S(k.x + 1.21, k.y - 1.0, 2.35), q = z / 100; cx.save(); cx.transform(RX[1] * q, -UP[1] * q, 0, UP[2] * q, p[0], p[1]); cx.save(); cx.scale(1.25, 1.25); CO.draw(cx, b); cx.restore(); cx.fillStyle = b.c1.toUpperCase() === '#EDEDE6' ? '#33393C' : '#2B3236'; CO.fit(cx, b.n, 62, 300); cx.textAlign = 'left'; cx.textBaseline = 'middle'; cx.fillText(b.n, 145, 64, 300); cx.restore(); }

  /* ---------- 素材 ---------- */
  let SK = 1; /* 中型、大型設備放大畫 */
  function spr(n, x, y, h = 0, al = 1, set = sheets) {
    const a = ATLAS[n]; if (!a || !set[a[0]]) return; const k = z / PPM / a[7] * SK, p = S(x, y, h), X = p[0] - a[5] * k, Y = p[1] - a[6] * k, w = a[3] * k, hh = a[4] * k; if (X > W || Y > H || X + w < 0 || Y + hh < 0) return;
    if (al !== 1) cx.globalAlpha = al; cx.drawImage(set[a[0]], a[1], a[2], a[3], a[4], X, Y, w, hh); if (al !== 1) cx.globalAlpha = 1;
  }
  /* 機台動作：開動時換成影格，圖檔用到才下載；還沒好就先用靜止的圖 */
  const an_ = {}, hole = {}, ani = i => { const m = an_[i]; if (m === undefined) { an_[i] = 0; const q = new Image(); q.onload = () => { an_[i] = q; Power.wake(200); }; q.onerror = () => { an_[i] = undefined; }; q.src = `img/n_${ANIS[i]}.webp`; } return m || 0; };
  function mach(o, c) { if (!(o.sz > 1)) return mach_(o, c); SK = MS.k(o); mach_(o, c); SK = 1; }
  function mach_(o, c) {
    const n = name(o), A = ANI[n], a = ATLAS[n]; if (!A || o._mt === undefined || !a || !sheets[a[0]]) return spr(n, c[0], c[1]);
    const k = z / PPM * SK, p = S(c[0], c[1]), X = p[0] - a[5] * k, Y = p[1] - a[6] * k; if (X > W || Y > H || X + a[3] * k < 0 || Y + a[4] * k < 0) return; const f = Math.floor((o._mt / A[0] % 1) * 16), q = A[1];
    for (const g of A[2]) for (const e of [g[4][f], g[5], g[6]]) if (e && !ani(e[0])) return spr(n, c[0], c[1]);
    let h = hole[n]; if (!h) { h = hole[n] = document.createElement('canvas'); h.width = a[3]; h.height = a[4]; const x = h.getContext('2d'); x.drawImage(sheets[a[0]], a[1], a[2], a[3], a[4], 0, 0, a[3], a[4]); x.globalCompositeOperation = 'destination-out'; for (const g of A[2]) { const e = g[5]; x.drawImage(ani(e[0]), e[1], e[2], Math.round(g[2] * q), Math.round(g[3] * q), a[5] + g[0], a[6] + g[1], g[2], g[3]); } }
    cx.drawImage(h, X, Y, a[3] * k, a[4] * k); for (const g of A[2]) for (const e of [g[4][f], g[6]]) if (e) cx.drawImage(ani(e[0]), e[1], e[2], Math.round(g[2] * q), Math.round(g[3] * q), p[0] + g[0] * k, p[1] + g[1] * k, g[2] * k, g[3] * k);
  }
  let puff = null; function fxs(o, add) {
    if (!o._run || o._mt === undefined) return; if (!puff) { puff = document.createElement('canvas'); puff.width = puff.height = 64; const x = puff.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(240,244,247,1)'); g.addColorStop(.5, 'rgba(240,244,247,.5)'); g.addColorStop(1, 'rgba(240,244,247,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }
    Mot.fx((EQ[o.t].sp || o.t).replace(/\d$/, ''), o._mt, o.id, (x, y, h, r, cl, a, ad) => { if (ad !== add) return; const w = Layout.local(o, [x, y]); if (ad) return glow(w[0], w[1], h, `rgba(${cl.map(v => Math.round(v * 255)).join()},${a.toFixed(2)})`, r * 2); const p = S(w[0], w[1], h), R = r * z; cx.globalAlpha = a; cx.drawImage(puff, p[0] - R, p[1] - R, R * 2, R * 2); cx.globalAlpha = 1; });
  }
  function name(o) {
    const G = Sim.G; switch (o.t) {
      case 'saw': case 'cnc': case 'qc': case 'pack': case 'weld': case 'imm': return (EQ[o.t].sp || o.t) + (o.lv || 1) + '_' + o.r;
      case 'gas': case 'crush': case 'pell': return EQ[o.t].sp + '_' + o.r;
      case 'silo': return 'silo' + Sim.scrLv() + '_' + o.r;
      case 'rack': { const n = G.objs.filter(q => q.t === 'rack'), i = n.indexOf(o), f = Sim.clamp(G.raw / EQ.rack.store - i, 0, 1); const c = Math.ceil(f * 3); return (c ? EQ.rack.sp || 'rack' : 'rack') + c + '_' + o.r; }
      case 'store': { const n = G.objs.filter(q => q.t === 'store'), i = n.indexOf(o), f = Sim.clamp(G.fg / EQ.store.fg - i, 0, 1); return 'store' + Math.ceil(f * 3) + '_0'; }
      case 'brk': return 'break_' + o.r; case 'conv': return convKind(o); case 'fork': return 'charger_' + o.r; case 'cant': return 'cant_' + o.r; default: return o.t + '_' + o.r;
    }
  }
  function convKind(o) { const has = (dx, dy) => Sim.G.objs.some(q => q.t === 'conv' && Math.abs(q.x - o.x - dx * (o.q ? .5 : 1)) < .3 && Math.abs(q.y - o.y - dy * (o.q ? .5 : 1)) < .3); const v = has(0, 1) || has(0, -1), h = has(1, 0) || has(-1, 0); o._ax = v && h ? 'x' : h ? 'h' : v ? 'v' : o.r % 2 ? 'h' : 'v'; return o._ax === 'x' ? 'convx_0' : o._ax === 'h' ? 'conv_1' : 'conv_0'; }
  function wrect(o) { const q = EQ[o.t], b = body(o.t) || [-q.w * .9, -q.h * .9, q.w * .9, q.h * .9]; const k_ = o.sz > 1 ? MS.k(o) : 1; let [a, c, d, e] = b.map(v => v * k_); for (let i = 0; i < o.r; i++)[a, c, d, e] = [-e, a, -c, d]; const m = Layout.center(o); return [m[0] + a, m[1] + c, m[0] + d, m[1] + e]; }
  const front = (a, b) => a[0] >= b[2] - .01 || a[3] <= b[1] + .01, back = (a, b) => a[2] <= b[0] + .01 || a[1] >= b[3] - .01;
  /* a 要不要畫在 b 後面（比較靠近鏡頭） */
  const after = (a, b) => { const f = front(a, b), k = back(a, b); if (f && !k) return 1; if (k && !f) return -1; const d = depth((a[0] + a[2]) / 2, (a[1] + a[3]) / 2) - depth((b[0] + b[2]) / 2, (b[1] + b[3]) / 2); return d > 0 ? 1 : -1; };
  function sort() {
    const l = Sim.G.objs.filter(o => body(o.t) && (o.f || 0) === floor).map(o => ({ o, r: wrect(o) })), done = new Set(), out = [];
    l.sort((a, b) => depth(a.r[0], a.r[1]) - depth(b.r[0], b.r[1]));
    const vis = (n, st) => { if (done.has(n)) return; done.add(n); for (const m of l) if (m !== n && !done.has(m) && front(n.r, m.r) && !back(n.r, m.r) && Math.abs(depth(n.r[0], n.r[1]) - depth(m.r[0], m.r[1])) < 14) vis(m); out.push(n); };
    for (const n of l) vis(n); order = out;
  }

  /* ---------- 會動的人 ---------- */
  const cell = (x, y) => { const G = SITES[Sim.G.site]; return Sim.clamp(Math.floor(y), 0, G.h * 2 - 1) * G.w * 2 + Sim.clamp(Math.floor(x), 0, G.w * 2 - 1); };
  const cxy = i => { const w = SITES[Sim.G.site].w * 2; return [(i % w) + .5, Math.floor(i / w) + .5]; };
  function near(i, M) { const g = Sim.A.g; M = M || g.walk; if (M[i]) return i; let b = -1, bd = 1e9; const x = i % g.w, y = (i / g.w) | 0; for (let j = 0; j < M.length; j++) if (M[j]) { const d = Math.abs(j % g.w - x) + Math.abs(((j / g.w) | 0) - y); if (d < bd) { bd = d; b = j; } } return b; }
  /* 走路不能穿過機台：直線會碰到機台，就多繞機台的角落 */
  const WALKIN = t => RoomG.has(t) || t === 'store' || t === 'fork' || t === 'conv', bods = () => Sim.G.objs.filter(o => !o.f && body(o.t) && !WALKIN(o.t) && !FLR(o.t)).map(o => wrect(o)), cutR = (r, p, q, m) => { let a = 0, b = 1; for (const k of [0, 1]) { const d = q[k] - p[k], lo = r[k] - m, hi = r[k + 2] + m; if (Math.abs(d) < 1e-6) { if (p[k] <= lo || p[k] >= hi) return 0; continue; } let s = (lo - p[k]) / d, t = (hi - p[k]) / d; if (s > t) [s, t] = [t, s]; a = Math.max(a, s); b = Math.min(b, t); if (a >= b) return 0; } return 1; };
  function round_(a, g) { const B = bods(), out = []; let p = [a.x, a.y]; for (const q of a.path) { let n = 0, s = p; while (n++ < 3) { const r = B.find(r => cutR(r, s, q, -.02)); if (!r) break; const C = [[r[0] - .3, r[1] - .3], [r[2] + .3, r[1] - .3], [r[2] + .3, r[3] + .3], [r[0] - .3, r[3] + .3]].filter(c => c[0] > .2 && c[1] > .2 && c[0] < g.w - .2 && c[1] < g.h - .2 && !B.some(b => c[0] > b[0] && c[0] < b[2] && c[1] > b[1] && c[1] < b[3])), L = (u, v) => Math.hypot(u[0] - v[0], u[1] - v[1]), ok = C.filter(c => !cutR(r, s, c, -.02)).sort((u, v) => L(s, u) + L(u, q) + (cutR(r, u, q, -.02) ? 6 : 0) - L(s, v) - L(v, q) - (cutR(r, v, q, -.02) ? 6 : 0)); if (!ok.length) break; out.push(ok[0]); s = ok[0]; } out.push(q); p = q; } a.path = out; }
  /* 保險：人還是卡進機台時，從最近的一邊推出來 */
  let bodK = 0, bodL = []; function unstick(a) { if (a.fork) return; for (const r of bodL) if (a.x > r[0] && a.x < r[2] && a.y > r[1] && a.y < r[3]) { const d = [a.x - r[0], r[2] - a.x, a.y - r[1], r[3] - a.y], k = d.indexOf(Math.min(...d)); if (k === 0) a.x = r[0] - .02; else if (k === 1) a.x = r[2] + .02; else if (k === 2) a.y = r[1] - .02; else a.y = r[3] + .02; } }
  function go(a, x, y, exact) {
    const g = Sim.A.g; let W_ = a.fork ? g.fk : a.cart && a.job ? g.mat : g.walk; const e = near(cell(x, y), W_), s = near(cell(a.x, a.y), W_); if (e < 0 || s < 0) return; const av = typeof Walk !== "undefined" && Walk.avoid; if (av) { W_ = Float32Array.from(W_); for (const i of av) if (W_[i]) W_[i] += 30; } const f = Layout.field(g, W_, [e]); a.path = []; if (f.d[s] > 1e8) { if (!a.fork && !g.strict) { a.x = x; a.y = y; } return; } let c = s, k = 0; while (c !== e && k++ < 600) { const p = cxy(c); a.path.push([p[0] + a.jx, p[1] + a.jy]); c = f.from[c]; if (c < 0) break; } const p = cxy(e); a.path.push([p[0] + a.jx, p[1] + a.jy]); if (exact) a.path.push([x, y]); if (a.path.length > 1) a.path.shift(); if (!a.fork) round_(a, g);
    if (a.fresh && exact) { a.fresh = 0; const n = 4 + Math.floor(Math.random() * 7); if (a.path.length > n + 6) { const q = a.path[a.path.length - n]; a.path = a.path.slice(-n); a.x = q[0]; a.y = q[1]; } } /* 大廠房走路太久，新上班的人從附近走過來 */
  }
  function sync() {
    const G = Sim.G, live = new Set(); let li = 0; const nf = G.objs.filter(o => o.t === 'fork'); fk = nf.map(o => ({ o, used: false }));
    for (const p of G.staff) {
      if (!Sim.on(p) || p.role === 'sales' || p.role === 'adm' || p.role === 'buy' || G.flags.storm || !G.open) continue; live.add(p.id); let a = agents.get(p.id);
      if (!a) { const d = Sim.A.doors[0] || { x: SITES[G.site].w >> 1, y: 0 }; a = { p, x: d.x * 2 + 1, y: d.y * 2 + 1, path: [], dir: 2, ph: Math.random() * 6, jx: (Math.random() - .5) * .7, jy: (Math.random() - .5) * .7, wait: 0, goal: '', fresh: 1 }; agents.set(p.id, a); }
      a.p = p; a.fork = p.role === 'logi' && li < nf.length; if (p.role === 'logi') { if (a.fork) fk[li].used = true; li++; }
      if (p.role === 'op' || p.role === 'qa') {
        let o = p.at && G.objs.find(o => o.id === p.at), i = o ? (o.ops || []).indexOf(p.id) : 0, pk = o && o.t === 'weld' && i > 1 && i === o.ops.length - 1 && EQ.pack.p0 && !EQ.pack.ops.length ? packOf(o) : null; if (pk) o = pk; if (o) { const q = Layout.local(o, pk ? EQ.pack.p0[0] : (MS.ops(o) || IMMP)[Math.max(0, i)] || IMMP[0]), k = o.id + ',' + i + ',' + o.x + ',' + o.y + ',' + o.r; if (a.goal !== k) { a.goal = k; a.obj = o; go(a, q[0], q[1], 1); } } else if (a.goal !== 'idle') { a.goal = 'idle'; a.obj = null; roam(a); }
      } else if (p.role === 'tech') { const o = G.objs.find(o => !o.f && o.down > 0 && o.why !== '搬遷安裝'); if (o) { const k = 'fix' + o.id; if (a.goal !== k) { a.goal = k; a.obj = o; const h = (MS.ops(o) && MS.ops(o)[0]) || IMMP[0], q = Layout.local(o, [h[0], h[1] - .8]); go(a, q[0], q[1], 1); } } else if (a.goal.startsWith('fix') || !a.goal) { a.goal = 'roam'; a.obj = null; } }
    }
    for (const k of agents.keys()) if (!live.has(k)) agents.delete(k);
    for (const o of G.objs) if (EQ[o.t].st !== undefined) o._run = G.open && !o._nl && !(o.down > 0) && o._u !== 0 && ((o.ops || []).length > 0 || !MS.ops(o).length) && !G.flags.storm && (EQ[o.t].st ? G.wip[EQ[o.t].st - 1] > 0 || G.today.act[EQ[o.t].st] > 0 : G.raw > 0);
    const on_ = G.objs.some(o => o._run && EQ[o.t].st !== undefined); for (const o of G.objs) if (o.t === 'crush' || o.t === 'pell') o._run = on_ && G.open && !(o.down > 0);
  }
  function roam(a) { const g = Sim.A.g; if (a.p.role === 'clean') { const l = Sim.G.cl.sp; if (a.sp && l.some(s => s.id === a.sp)) Ops.sweep(a.sp); a.sp = 0; const q = l.filter(s => ![...agents.values()].some(b => b !== a && b.sp === s.id)).sort((p, q) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(q.x - a.x, q.y - a.y))[0]; if (q) { a.sp = q.id; go(a, q.x, q.y, 1); a.wait = 9; if (a.path.length) { const p = a.path[a.path.length - 1], b = a.path.length > 1 ? a.path[a.path.length - 2] : [a.x, a.y], d = Math.hypot(p[0] - b[0], p[1] - b[1]) || 1; p[0] -= (p[0] - b[0]) / d * Math.min(d, 1.3); p[1] -= (p[1] - b[1]) / d * Math.min(d, 1.3); } return; } } for (let k = 0; k < 20; k++) { const i = Math.floor(Math.random() * g.walk.length); if (g.walk[i] === 1 || g.walk[i] === Math.fround(.72)) { const p = cxy(i); go(a, p[0] + a.jx, p[1] + a.jy); return; } } }
  /* 搬運：每一趟都有起點和終點。原料倉庫→料架→第一站，包裝→成品區→成品倉庫；卸完貨先接附近的下一趟，沒有才空車回去 */
  let drops = [], cnt = {}; const VX = [[-1, 0], [1, 0], [0, -1], [0, 1]], inHall = a => { const D = SITES[Sim.G.site]; return a.x > .2 && a.y > .2 && a.x < D.w * 2 - .2 && a.y < D.h * 2 - .2; };
  const legKind = (i, n) => i < 2 ? 'raw' : i >= n - 2 ? 'fg' : 'wip';
  function haul(a) {
    const G = Sim.G, L = Sim.A.legs, n = L.length; if (!n) return roam(a); const any = fk.some(f => f.used), c = [], lo = Math.min(...L.map((l, i) => cnt[i] || 0));
    L.forEach((l, i) => { const k = legKind(i, n), P = !Sim.A.g.only || !any ? l.paths : a.fork ? l.fp : l.hp; if (!P.length || (a.fork ? k === 'wip' : any && k !== 'wip' && !(Sim.A.g.only && l.hp.length)) && n > 4) return; if (k === 'raw' && G.raw < 1 || k === 'fg' && (l.a === '成品區' ? G.fg < 1 : !G.objs.some(o => o.t === 'pack' && o._run)) || k === 'wip' && !G.objs.some(o => o._run)) return; const p = P[Math.floor(Math.random() * P.length)], q = cxy(p[0]); c.push({ l, k, p, d: Math.hypot(q[0] - a.x, q[1] - a.y) + 9 * ((cnt[i] || 0) - lo) + Math.random() * 5, i }); });
    if (!c.length) return a.fork ? park(a) : roam(a); c.sort((x, y) => x.d - y.d); const j = c[0]; cnt[j.i] = Math.max(cnt[j.i] || 0, Math.max(...c.map(x => cnt[x.i] || 0)) - 2) + 1; a.job = { k: j.k, s: door(j.l.a, j.p[0]) || cxy(j.p[0]), e: door(j.l.b, j.p[j.p.length - 1]) || cxy(j.p[j.p.length - 1]), st: 0 }; a.job.so = a.job.s.o; a.job.eo = a.job.e.o; a.idle = 0; a.job.si = cxy(j.p[0]); a.job.ei = cxy(j.p[j.p.length - 1]); leg_(a, a.job.si, a.job.so && a.job.s);
  }
  /* 倉庫門：車子真的開過門，進到倉庫裡面裝卸 */
  function door(n, i) { const t = n === '原料倉庫' ? 'wraw' : n === '成品倉庫' ? 'wfg' : 0; if (!t) return null; const d = Sim.A.doors.find(d => d.t === t && d.i === i) || Sim.A.doors.find(d => d.t === t); if (!d || d.e === undefined) return null; const v = VX[d.e], p = [d.x * 2 + 1 + v[0] * 4.2, d.y * 2 + 1 + v[1] * 4.2]; p.o = 1; return p; }
  function leg_(a, inside, out) { if (!inHall(a)) { const D = SITES[Sim.G.site], q = [Sim.clamp(a.x, 1, D.w * 2 - 1), Sim.clamp(a.y, 1, D.h * 2 - 1)], x = a.x, y = a.y; a.x = q[0]; a.y = q[1]; go(a, inside[0], inside[1]); a.x = x; a.y = y; a.path.unshift(q); } else go(a, inside[0], inside[1]); if (out) { a.path[a.path.length - 1] = inside.slice(); a.path.push([out[0], out[1]]); } }
  function park(a) { const f = fk.find(f => f.used) || fk[0]; if (!f || a.idle) return; a.idle = 1; const c = Layout.center(f.o); go(a, c[0], c[1]); a.wait = 6; }
  function work(a, dt) {
    const j = a.job; a.jt = (a.jt || 0) + dt; const T = a.fork ? 2.6 : 1.8, f = a.dir * Math.PI / 4, u = Math.min(1, a.jt / T);
    if (j.st === 0) { if (a.jt > T * .4) { a.load = j.k; a.lz = Math.min(.12, (u - .4) / .5 * .12); } if (u < 1) return; a.lz = .12; j.st = 1; a.jt = 0; leg_(a, j.ei, j.eo && j.e); }
    else { a.lz = .12 * (1 - Math.min(1, u / .6)); if (u < .7) return; if (inHall(a) && a.fork) { drops.push({ k: j.k, x: a.x + 1.05 * Math.cos(f), y: a.y + 1.05 * Math.sin(f), a: f, t: 16 }); if (drops.length > 8) drops.shift(); } a.load = 0; a.jt = 0; a.job = null; a.wait = .3; if (a.fork) a.rev = inHall(a) ? 1.1 : 0; }
  }
  /* 廠長：照製程順序一站一站看，站一下、記錄，再去下一站。老闆叫他，就先過來 */
  function tour(a) {
    const G = Sim.G, L = G.objs.filter(o => !o.f && EQ[o.t].st !== undefined && MS.ops(o).length), by = [...new Set(L.map(o => EQ[o.t].st))].sort((p, q) => p - q); if (!by.length) return roam(a);
    a.ti = ((a.ti ?? -1) + 1) % by.length; const c = L.filter(o => EQ[o.t].st === by[a.ti]), o = c.find(o => o.down > 0) || c[Math.floor(Math.random() * c.length)], nx = L.find(o => EQ[o.t].st === by[(a.ti + 1) % by.length]); a.vis = o; a.last = a.now; a.now = EQ[o.t].n; a.next = nx ? EQ[nx.t].n : '';
    const p = MS.ops(o)[0], q = Layout.local(o, [p[0] + (p[0] < 0 ? -.9 : .9), p[1] - 1.1]), x0 = a.x, y0 = a.y; go(a, q[0], q[1]); if (!a.path.length && Math.hypot(q[0] - x0, q[1] - y0) > 2) roam(a);
  }
  /* 進去巡視時，已經上工的人就在自己的位置，不要全擠在門口 */
  const settle = () => { for (const a of agents.values()) if (a.path.length > 5 && (a.p.role === 'op' || a.p.role === 'qa') && !a.call) { const q = a.path[a.path.length - 1]; a.x = q[0]; a.y = q[1]; a.path = []; a.fresh = 0; } else if (a.path.length > 5 && !a.fork && !a.job) { const n = 2 + Math.floor(Math.random() * (a.path.length - 3)), q = a.path[n]; a.x = q[0]; a.y = q[1]; a.path = a.path.slice(n + 1); } };
  const chief = () => [...agents.values()].find(a => a.p.role === 'mgr') || null;
  /* 請他過來：回傳大約幾秒 */
  function call(x, y, cb) {
    const a = chief(); if (!a) return 0; const d0 = Math.hypot(a.x - x, a.y - y); a.path = []; if (d0 > 2.2) go(a, x, y); let l = 0, p = [a.x, a.y]; for (const q of a.path) { l += Math.hypot(q[0] - p[0], q[1] - p[1]); p = q; }
    while (a.path.length > 1 && Math.hypot(a.path[a.path.length - 1][0] - x, a.path[a.path.length - 1][1] - y) < .9) a.path.pop(); a.act = ''; const s = Math.min(15, Math.max(2, l / 3.4)); a.call = { x, y, cb, t: s + 2, v: Math.max(3.4, l / 13) }; return Math.round(s);
  }
  function called(a, dt) { const c = a.call; c.t -= dt; if (a.path.length && c.t > 0) return; if (a.path.length) { const q = a.path[a.path.length - 1]; a.x = q[0]; a.y = q[1]; a.path = []; } a.call = null; a.stay = 9; a.act = 'tablet'; const w = typeof Walk !== 'undefined' && Walk.on ? Walk.cam : c; a.dir = ((Math.round(Math.atan2(w.y - a.y, w.x - a.x) / (Math.PI / 4)) % 8) + 8) % 8; c.cb && c.cb(); }
  /* 沒有固定機台的人，站在最近的設備旁邊記錄 */
  function face(a) { if (a.p.role === 'clean') { a.act = 'sweep'; const q = a.sp && Sim.G.cl.sp.find(s => s.id === a.sp); if (q) { a.an = Math.atan2(q.y - a.y, q.x - a.x); a.dir = ((Math.round(a.an / (Math.PI / 4)) % 8) + 8) % 8; } return; } let b = null, bd = 6; for (const o of Sim.G.objs) if (!o.f && EQ[o.t].st !== undefined) { const c = Layout.center(o), d = Math.hypot(c[0] - a.x, c[1] - a.y); if (d < bd) { bd = d; b = c; } } if (b) { a.dir = ((Math.round(Math.atan2(b[1] - a.y, b[0] - a.x) / (Math.PI / 4)) % 8) + 8) % 8; a.act = a.p.role === 'tech' || a.p.role === 'mgr' || a.p.role === 'qa' ? 'tablet' : 'idle'; } else a.act = 'idle'; if (a.p.slack) a.act = 'phone'; }
  /* 操作員偶爾沿著機台走幾步去看一眼，再走回來 */
  /* 泡沫廠：每台成型機的第四位在裝箱線裝箱 */
  const packOf = o => { const G = Sim.G, w = G.objs.filter(x => x.t === 'weld'), k = G.objs.filter(x => x.t === 'pack' && !x._nl); return k.length ? k[w.indexOf(o) % k.length] : null; };
  function stroll(a, o) { const q = Layout.local(o, MS.ops(o)[Math.max(0, (o.ops || []).indexOf(a.p.id))] || [0, 0]), r = wrect(o), s = (Math.random() < .5 ? -1 : 1) * (.9 + Math.random() * 1.3), v = o.r % 2 ? [s, 0] : [0, s], x = a.x + v[0], y = a.y + v[1], g = Sim.A.g; if (!inHall({ x, y }) || !g.walk[cell(x, y)] || o.r % 2 && (x < r[0] || x > r[2]) || !(o.r % 2) && (y < r[1] || y > r[3])) return; for (const p of order) if (p.o !== o && x > p.r[0] - .25 && x < p.r[2] + .25 && y > p.r[1] - .25 && y < p.r[3] + .25) return; a.home = [a.x, a.y]; a.path = [[x, y]]; a.away = 5 + Math.random() * 5; }
  function step(dt, sp) {
    if (sp && Sim.G) { const q = dt * Math.min(1.7, Math.sqrt(sp)); for (const o of Sim.G.objs) if (o._run) o._mt = (o._mt ?? o.id * 1.37 % 7) + q; }
    t += dt * Math.min(1, sp ? 1 : 0); if (!sp) return; const v = 1.55 * Math.min(2.6, .7 + sp * .5); for (const d of drops) d.t -= dt; if (drops.length && drops[0].t <= 0) drops.shift();
    if (--bodK < 0) { bodK = 20; bodL = bods(); } if (bodL.length) for (const a of agents.values()) unstick(a);
    for (const a of agents.values()) {
      if (a.call) called(a, dt); else if (a.fol && a.p.role === 'mgr' && typeof Walk !== 'undefined' && Walk.on && !Walk.fl && !Walk.room) { const w = Walk.cam, d = Math.hypot(a.x - w.x, a.y - w.y); if (d > 3 && (a.fw = (a.fw || 0) - dt) <= 0) { a.fw = .8; const y = w.a + 2.5; go(a, w.x + Math.cos(y) * 1.4, w.y + Math.sin(y) * 1.4); } else if (d < 1.7) a.path = []; }
      if (a.rev > 0) { const f = a.dir * Math.PI / 4, m = v * dt; a.rev -= m; a.x -= Math.cos(f) * m; a.y -= Math.sin(f) * m; a.mv = 1; continue; }
      a.cart = !a.fork && a.p.role === 'logi' ? 1 : 0;
      if (a.path.length) {
        const [x, y] = a.path[0], dx = x - a.x, dy = y - a.y, d = Math.hypot(dx, dy), m = a.call ? a.call.v * dt : v * dt * (a.fork ? 1.7 : a.fol ? 1.5 : 1); if (d <= m) { a.x = x; a.y = y; a.path.shift(); } else { a.x += dx / d * m; a.y += dy / d * m; a.an = Math.atan2(dy, dx); a.dir = ((Math.round(a.an / (Math.PI / 4)) % 8) + 8) % 8; } a.ph += dt * v * 4.2; a.mv = 1; a.act = ''; continue;
      }
      a.mv = 0; if (a.obj && (a.p.at === a.obj.id || a.goal.startsWith('fix'))) {
        const o = a.obj, fx = a.goal.startsWith('fix'), k = fx ? 0 : (o.ops || []).indexOf(a.p.id), f = o.t === 'pack' && k === 1 ? 0 : 4; a.dir = (f + o.r * 2) % 8;
        if (a.home && (a.away -= dt) <= 0) { a.path = [a.home]; a.home = null; a.tk = 16 + Math.random() * 20; continue; }
        a.act = fx ? 'fix' : a.p.slack ? 'phone' : !o._run ? 'idle' : a.home ? 'tablet' : o.t === 'pack' ? 'pack' : o.t === 'qc' ? 'qc' : (a.p.id + Math.floor(t / 26)) % 2 ? 'panel' : 'tend';
        if (!fx && !a.home && o._run && o.t !== 'pack' && o.t !== 'qc') { a.tk = (a.tk ?? 6 + Math.random() * 18) - dt; if (a.tk <= 0) { a.tk = 14; stroll(a, o); } } continue;
      }
      if (a.home) a.home = null; if (a.p.role === 'logi') { a.act = a.cart ? 'push' : ''; if (a.job) work(a, dt); else if ((a.wait -= dt) <= 0) { a.wait = .4; haul(a); } } else if (a.p.role === 'mgr') { if (!a.act) { face(a); if (a.vis) { const c = Layout.center(a.vis); a.dir = ((Math.round(Math.atan2(c[1] - a.y, c[0] - a.x) / (Math.PI / 4)) % 8) + 8) % 8; } } if (a.stay > 0) a.stay -= dt; else if (!a.fol && !a.call && (a.wait -= dt) <= 0) { a.wait = 9 + Math.random() * 8; a.act = ''; tour(a); } } else { if (!a.act) face(a); if ((a.wait -= dt) <= 0) { a.wait = 5 + Math.random() * 9; roam(a); } }
    }
    for (const k of trucks) { if (k.leave) { k.v = Math.min(9, k.v + dt * 5); k.y -= k.v * dt; if (k.y < -34) { k.leave = 0; k.y = -34; k.v = 9; k.in = 1; } } else if (k.in) { const d = -5.4 - k.y; k.y += Math.max(.5, Math.min(9, d * .9)) * dt; if (d < .1) { k.y = -5.4; k.in = 0; } } }
  }
  function depart() { const k = trucks.find(k => !k.leave && !k.in); if (k) { k.leave = 1; k.v = 0; } }
  function reset() { agents.clear(); trucks = []; drops = []; cnt = {}; rebuild(); }
  function rebuild() { Sim.relayout(); sort(); for (const a of agents.values()) { if (a.obj && a.obj.f === 9) a.obj = null; a.goal = ''; a.path = []; a.job = null; a.load = 0; a.home = null; a.rev = 0; if (!inHall(a)) { const D = SITES[Sim.G.site]; a.x = Sim.clamp(a.x, 1, D.w * 2 - 1); a.y = Sim.clamp(a.y, 1, D.h * 2 - 1); } } if (Sim.G.open) Sim.assign(); sync(); }

  /* ---------- 繪製 ---------- */
  function quad(x0, y0, x1, y1, fill, line) { const p = [S(x0, y0), S(x1, y0), S(x1, y1), S(x0, y1)]; cx.beginPath(); p.forEach((q, i) => i ? cx.lineTo(...q) : cx.moveTo(...q)); cx.closePath(); if (fill) { cx.fillStyle = fill; cx.fill(); } if (line) { cx.strokeStyle = line; cx.stroke(); } }
  function glow(x, y, h, c, r) { const p = S(x, y, h), R = r * z, g = cx.createRadialGradient(p[0], p[1], 0, p[0], p[1], R); g.addColorStop(0, c); g.addColorStop(.25, c.replace(/[\d.]+\)$/, '.35)')); g.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); cx.fillStyle = g; cx.fillRect(p[0] - R, p[1] - R, R * 2, R * 2); }
  const orbit = (a, e) => { if (orb) { const v = orb.lf || 0; orb.x += v * (Math.cos(orb.a) - Math.cos(orb.a + a)); orb.y += v * (Math.sin(orb.a) - Math.sin(orb.a + a)); orb.a += a; orb.e = Sim.clamp(orb.e + (e || 0), .32, 1.45); } };
  /* 立體畫面裡要畫在地上的色塊：[範圍, 顏色, 透明度, 高度] */
  const RG = {}, rgba = s => RG[s] || (RG[s] = (m => m ? { c: [m[1] / 255, m[2] / 255, m[3] / 255].map(v => v ** 1.6), a: +(m[4] ?? 1) } : null)(s.match(/([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/)) || { c: [1, 1, 1], a: .1 });
  function marks3() {
    const l = [], G = Sim.G, q = (x, y, w, h) => [x * 2 + .05, y * 2 + .05, (x + w) * 2 - .05, (y + h) * 2 - .05]; if (!edit) return l; for (const m of edit.mk || []) if (m.c) l.push({ q: q(m.x, m.y, m.w || 1, m.h || 1), ...rgba(m.c) }); if (edit.t) { const [w, h] = Layout.size(edit); l.push({ q: q(edit.x, edit.y, w, h), ...rgba(edit.bad ? 'rgba(240,90,50,.6)' : 'rgba(40,205,165,.55)') }); }
    const A = edit.A || Sim.A; if (!edit.fx && !edit.ut) for (const o of G.objs) if (!o.f && o.id !== edit.id && (A.nl.has(o.id) || A.badBelt.has(o.id))) { const [w, h] = Layout.size(o); l.push({ q: q(o.x, o.y, w, h), ...rgba('rgba(240,50,26,.5)'), h: hgt(o.t) || 1 }); } if (!edit.fx && !edit.ut) for (const k of A.lk) { const [w, h] = Layout.size(k.o); l.push({ q: q(k.o.x, k.o.y, w, h), ...rgba('rgba(240,50,26,.5)'), h: hgt(k.o.t) || 1 }); } return l;
  }
  const ghosts = () => edit ? edit.t ? [edit] : edit.gh || [] : [];
  function draw3() {
    const G = Sim.G, D = SITES[G.site]; cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H); z = Walk.oZ(); cx.lineWidth = 1;
    if (edit) { grid_(D, 1); }
    if (flow || edit && edit.flow) drawFlow(); if (!edit) badges(); if (edit && edit.ut) utils(edit.ut); else { if (flow || edit && edit.flow) marks(); if (edit && !edit.mk && !edit.pm) stations(); if (edit) warns(); if (edit || z > 13) opening(D, 1); ports(); }
  }
  function draw() {
    const G = Sim.G; if (!G) return; if (orb) return draw3(); cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.fillStyle = '#0c1012'; cx.fillRect(0, 0, W, H); cx.imageSmoothingQuality = 'high';
    const D = dim(G.site); if (floor) deck(D); else if (Slice.im.plate_0) { Slice.blit(cx, Slice.plate(D.w, D.h, []), S(0, 0), z); sign(); opening(D, 0); }
    cx.lineWidth = 1; if (!floor) floorPaint(G);
    if (edit) { grid_(D, floor ? 2 : 1); cx.beginPath(); cx.stroke(); }
    const hid = edit && edit.id; for (const { o } of order) { if (o.id === hid) continue; const c = Layout.center(o), n = name(o); if (ATLAS[n + '_s'] && !(o.q && o.t === 'conv')) { SK = o.sz > 1 ? MS.k(o) : 1; spr(n + '_s', c[0], c[1], 0, .62); SK = 1; } }
    if (!floor) for (const k of trucks) spr('truck_s', k.x, k.y, -.65, .6);
    if (flow || edit && edit.flow) drawFlow();
    if (edit && edit.t) { const [w, h] = Layout.size(edit); for (let i = 0; i < w * 2; i++) for (let j = 0; j < h * 2; j++) quad(edit.x * 2 + i + .04, edit.y * 2 + j + .04, edit.x * 2 + i + .96, edit.y * 2 + j + .96, edit.bad ? 'rgba(240,90,50,.5)' : 'rgba(40,205,165,.42)'); if (edit.from) { const f = edit.from, [a, b] = Layout.size(f); cx.setLineDash([6, 5]); cx.lineWidth = 2; quad(f.x * 2 + .1, f.y * 2 + .1, (f.x + a) * 2 - .1, (f.y + b) * 2 - .1, null, '#FF8A66'); cx.setLineDash([]); } }
    if (edit) for (const m of edit.mk || []) { cx.lineWidth = 2; quad(m.x * 2 + .06, m.y * 2 + .06, (m.x + (m.w || 1)) * 2 - .06, (m.y + (m.h || 1)) * 2 - .06, m.c, m.l); }
    /* 人和車插入固定物件之間 */
    const mv = []; if (!floor) for (const a of agents.values()) if (inHall(a)) mv.push({ a, r: [a.x - .28, a.y - .28, a.x + .28, a.y + .28], d: depth(a.x, a.y) }); if (!floor) for (const f of fk) if (!f.used) { const c = Layout.center(f.o); mv.push({ f, c, r: [c[0] - .8, c[1] - 1.4, c[0] + .8, c[1] + 1.2], d: depth(c[0], c[1]) }); }
    for (const q of edit ? edit.t ? [edit] : edit.gh || [] : []) if (body(q.t)) { const r = wrect(q); mv.push({ g: q, r, d: depth((r[0] + r[2]) / 2, (r[1] + r[3]) / 2) }); }
    const slots = order.map(() => []), end = []; for (const m of mv) { let i = 0; for (; i < order.length; i++) { const q = order[i]; if (q.o.id === hid) continue; if (ROOM.includes(q.o.t) && !m.g) { if (after(m.r, q.r) < 0 && !(m.r[0] > q.r[0] && m.r[2] < q.r[2] && m.r[1] > q.r[1] && m.r[3] < q.r[3])) break; continue; } if (after(m.r, q.r) < 0) break; } (i < order.length ? slots[i] : end).push(m); }
    const mo = l => { l.sort((a, b) => a.d - b.d); for (const m of l) m.g ? (() => { const c = Layout.center(m.g); SK = m.g.sz > 1 ? MS.k(m.g) : 1; spr(name(m.g), c[0], c[1], .12, .85); SK = 1; })() : m.f ? spr('fk0' + (m.f.o.r * 2 + 6) % 8, m.c[0], m.c[1] - .1) : man(m.a); };
    for (let i = 0; i < order.length; i++) { if (slots[i].length) mo(slots[i]); const o = order[i].o; if (o.id === hid) continue; const c = Layout.center(o); if (o.t === 'conv' && o.q) { conv1(o); continue; } mach(o, c); if (isW(o)) spr('wr' + (o._run ? Math.floor(t * 5 + o.id * 3) % 8 : 0) + '_' + o.r, c[0], c[1]); if (o.t === 'conv') belt(o, c); } mo(end);
    if (!floor) for (const k of trucks) { spr('truck', k.x, k.y, -.65); decal(k); }
    /* 蒸氣、燈號與火花 */
    for (const { o } of order) if (o.id !== hid) fxs(o, 0);
    cx.globalCompositeOperation = 'lighter'; for (const { o } of order) { if (o.id !== hid) fxs(o, 1); const L = lamp(o.t); if (!L || o.id === hid) continue; const p = Layout.local(o, L), c = !G.open ? 'rgba(120,120,120,.5)' : o.down > 0 ? 'rgba(255,60,30,.95)' : o._run ? 'rgba(60,255,120,.8)' : 'rgba(255,170,30,.9)'; glow(p[0], p[1], L[2], c, o.down > 0 ? .75 + .25 * Math.sin(t * 6) : .42); if (isW(o) && o._run && Math.sin(t * 23 + o.id * 5) + Math.sin(t * 7.3 + o.id) > .9) { const q = Layout.local(o, [.45, .1]); glow(q[0], q[1], 1.05, 'rgba(170,215,255,.95)', 1.1); } } cx.globalCompositeOperation = 'source-over';
    if (!edit && !floor) badges(); if (!grade) { grade = cx.createRadialGradient(W / 2, H * .42, Math.min(W, H) * .25, W / 2, H * .45, Math.max(W, H) * .75); grade.addColorStop(0, 'rgba(255,236,205,1)'); grade.addColorStop(1, 'rgba(118,122,140,1)'); }
    cx.globalCompositeOperation = 'multiply'; cx.fillStyle = grade; cx.fillRect(0, 0, W, H); if (G.hour >= 9 && G.open) { cx.fillStyle = 'rgba(176,182,215,1)'; cx.fillRect(0, 0, W, H); } cx.globalCompositeOperation = 'source-over';
    if (G.flags.storm) { cx.strokeStyle = 'rgba(190,210,230,.35)'; cx.lineWidth = 1; cx.beginPath(); for (let i = 0; i < 90; i++) { const x = (i * 97 + t * 400) % (W + 80) - 40, y = (i * 211 + t * 900) % H; cx.moveTo(x, y); cx.lineTo(x - 6, y + 22); } cx.stroke(); }
    if (edit && edit.ut) utils(edit.ut); else { if (flow || edit && edit.flow) marks(); if (edit && !floor && !edit.mk && !(edit.pm && edit.pm !== 'port')) stations(); if (edit && !floor) warns(); if (!floor && (edit || z > 13)) opening(D, 1); if (!floor) ports(); }
  }
  /* 地上的線：藍色是人走的走道，黃色是堆高機路線，交會的地方畫斑馬線 */
  function floorPaint(G) {
    const D = SITES[G.site], A_ = edit && edit.A || Sim.A, cr = A_.g.cx, W_ = D.w * 2; for (const T of ['aisle', 'lane']) {
      const l = G.objs.filter(o => o.t === T), has = new Set(), am = T === 'lane', ln = am ? 'rgba(236,170,40,.9)' : 'rgba(225,232,232,.82)', e = (a, b, c, d) => { cx.moveTo(...S(a, b)); cx.lineTo(...S(c, d)); }; for (const o of l) { const a = Layout.rq(o); for (let y = a.y0; y < a.y1; y++) for (let x = a.x0; x < a.x1; x++) has.add(y * W_ + x); }
      const vis = l.filter(o => { const p = S(o.x * 2 + 1, o.y * 2 + 1); return !(p[0] < -z * 3 || p[0] > W + z * 3 || p[1] < -z * 3 || p[1] > H + z * 3); }); for (const o of vis) { const s = o.q ? 1 : 2, x = o.x * 2, y = o.y * 2; quad(x, y, x + s, y + s, am ? 'rgba(228,162,36,.30)' : 'rgba(52,120,190,.36)'); }
      cx.strokeStyle = ln; cx.lineWidth = Math.max(1.2, z * .09); cx.beginPath(); for (const o of vis) { const s = o.q ? 1 : 2, x = o.x * 2, y = o.y * 2; for (let k = 0; k < s; k++) { const a = y + k, b = x + k; if (!x || !has.has(a * W_ + x - 1)) e(x + .06, a, x + .06, a + 1); if (x + s >= W_ || !has.has(a * W_ + x + s)) e(x + s - .06, a, x + s - .06, a + 1); if (!has.has((y - 1) * W_ + b)) e(b, y + .06, b + 1, y + .06); if (!has.has((y + s) * W_ + b)) e(b, y + s - .06, b + 1, y + s - .06); } } cx.stroke();
      if (am) for (const i of cr) { const x = i % W_, y = (i / W_) | 0; if (!has.has(i)) continue; const v = has.has(i - W_) || has.has(i + W_); for (const k of [.1, .6]) v ? quad(x + k, y + .04, x + k + .3, y + .96, 'rgba(236,240,238,.88)') : quad(x + .04, y + k, x + .96, y + k + .3, 'rgba(236,240,238,.88)'); }
      if (am && A_.nar && A_.nar.size) for (const i of A_.nar) { const x = i % W_, y = (i / W_) | 0; quad(x, y, x + 1, y + 1, 'rgba(240,60,36,.42)'); }
    }
  }
  /* ---------- 進出料口、尺寸線、籃球場 ---------- */
  const PG = '#2FD0A6', PO = '#F4A622', PR = '#FF5A4D';
  function poly_(l, f, s, w) { cx.beginPath(); l.forEach((p, i) => i ? cx.lineTo(...S(...p)) : cx.moveTo(...S(...p))); if (f) { cx.closePath(); cx.fillStyle = f; cx.fill(); } if (s) { cx.strokeStyle = s; cx.lineWidth = w || 2; cx.stroke(); } }
  function pill(x, y, s, c, big) { const f = big ? 15 : 13; cx.font = `700 ${f}px Barlow,"Noto Sans TC",sans-serif`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; const w = cx.measureText(s).width + 16, h = f + 9; x = Math.max(w / 2 + 4, Math.min(W - w / 2 - 4, x)); cx.beginPath(); cx.roundRect(x - w / 2, y - h / 2, w, h, h / 2); cx.fillStyle = c; cx.fill(); cx.lineWidth = 2; cx.strokeStyle = '#0B1013'; cx.stroke(); cx.fillStyle = '#0B1013'; cx.fillText(s, x, y + .5); cx.textAlign = 'start'; cx.textBaseline = 'alphabetic'; }
  function arrow_(o, io, c, k) { const s = MS.side(o, io); if (!s) return null; const f = MS.face(o, s, SITES[Sim.G.site]), [dx, dy] = f.d, sh = s === MS.side(o, 1 - io) ? io ? .55 : -.55 : 0, X = f.c[0] + dy * sh, Y = f.c[1] + dx * sh, L = 1.5 * k, w = .28 * k, b = .62 * k, n = .68 * k, P = (u, v) => [X + dx * u - dy * v, Y + dy * u + dx * v], a = io ? .12 : .12 + L, e = io ? .12 + L : .12, q = io ? e - n : e + n; poly_([P(a, w), P(q, w), P(q, b), P(e, 0), P(q, -b), P(q, -w), P(a, -w)], c, null); cx.closePath(); cx.strokeStyle = '#0B1013'; cx.lineWidth = Math.max(1, z * .07); cx.stroke(); const e_ = S(X + dx * (.8 + L), Y + dy * (.8 + L)); return sh ? [e_[0], e_[1] + (io ? -11 : 11)] : e_; }
  function line_(p, c) { if (!p) return; const q = p.map(cxy), A_ = edit && edit.A || Sim.A; for (const [s, w] of [['#0B1013', 6], [c, 3]]) { cx.beginPath(); q.forEach((v, i) => i ? cx.lineTo(...S(...v)) : cx.moveTo(...S(...v))); cx.strokeStyle = s; cx.lineWidth = w; cx.lineJoin = cx.lineCap = 'round'; cx.stroke(); } }
  function dimL(a, b, s, off) { const A = S(...a), B = S(...b); for (const [c, w] of [['#0B1013', 5], ['#FFB93B', 2.4]]) { cx.beginPath(); cx.moveTo(...A); cx.lineTo(...B); cx.strokeStyle = c; cx.lineWidth = w; cx.stroke(); } for (const q of [A, B]) { cx.beginPath(); cx.arc(q[0], q[1], 4, 0, 7); cx.fillStyle = '#FFB93B'; cx.fill(); } pill((A[0] + B[0]) / 2 + off[0], (A[1] + B[1]) / 2 + off[1], s, '#FFB93B', 1); }
  function courts(D) { const w = D.w * 2, h = D.h * 2, n0 = Math.floor(w / 28) * Math.floor(h / 15), n1 = Math.floor(w / 15) * Math.floor(h / 28), rt = n1 > n0, c = 'rgba(255,255,255,.95)'; let k = 0; const cw = rt ? 15 : 28, ch = rt ? 28 : 15, nx = Math.floor(w / cw), ny = Math.floor(h / ch); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const ox = i * cw, oy = j * ch, T = (x, y) => rt ? [ox + y, oy + x] : [ox + x, oy + y], R = (a, b, e, d, f, lw) => poly_([T(a, b), T(e, b), T(e, d), T(a, d), T(a, b)], f, c, lw), C = (x, y, r, a = 0, b = 6.29) => poly_([...Array(33)].map((_, t) => { const u = a + (b - a) * t / 32; return T(x + r * Math.cos(u), y + r * Math.sin(u)); }), null, c, 1.6); R(0, 0, 28, 15, 'rgba(214,120,52,.55)', 2); poly_([T(14, 0), T(14, 15)], null, c, 2); C(14, 7.5, 1.8); R(0, 5.05, 5.8, 9.95, 'rgba(120,50,20,.35)', 1.6); R(22.2, 5.05, 28, 9.95, 'rgba(120,50,20,.35)', 1.6); C(1.6, 7.5, 6.75, -1.33, 1.33); C(26.4, 7.5, 6.75, 1.81, 4.47); k++; if (k <= 12) { const p = S(...T(14, 5)); pill(p[0], p[1], nx * ny > 6 ? '' + k : `第 ${k} 座籃球場`, '#fff'); } } const r = h - ny * ch; if (r >= 3) { const p = S(w / 2, h - r / 2); pill(p[0], p[1], `還剩 ${r} m 深`, '#fff'); } }
  function ports() {
    if (!edit || edit.mk || edit.ut) return; const G = Sim.G, D = SITES[G.site], pm = edit.pm, A = edit.A || Sim.A, k = Math.max(1, 11 / z); if (pm === 'big') { if (PS.court) courts(D); dimL([0, -.9], [D.w * 2, -.9], `寬 ${D.w * 2} m`, [-6, 14]); dimL([1, .3], [1, D.h * 2 - .3], `深 ${D.h * 2} m`, [-30, 10]); return; }
    if (edit.t && !edit.f) { const [w, h] = Layout.size(edit); if (edit.isNew && MS.can(edit.t)) { dimL([edit.x * 2, edit.y * 2], [(edit.x + w) * 2, edit.y * 2], w * 2 + ' m', [-22, 8]); dimL([(edit.x + w) * 2, edit.y * 2], [(edit.x + w) * 2, (edit.y + h) * 2], h * 2 + ' m', [16, 10]); } const pb = A.pb.filter(p => p.o.id === (edit.id || -9)).map(p => p.io); for (const io of [0, 1]) { const p = arrow_(edit, io, pb.includes(io) ? PR : io ? PO : PG, k); if (p && body(edit.t)) pill(p[0], p[1], pb.includes(io) ? (io ? '出' : '進') + '料口被擋住' : io ? '出' : '進', pb.includes(io) ? PR : io ? PO : PG); } return; }
    if (pm !== 'port' && pm !== 'one') return; const o = pm === 'one' && PS.cur(), bad = new Set(A.pb.map(p => p.o.id + '_' + p.io));
    if (o) { const L = PS.legs(A, o.id); box(o, PO, 'rgba(244,166,34,.24)'); L.forEach((l, io) => l && line_(l.p, io ? PO : PG)); for (const io of [0, 1]) { const b = bad.has(o.id + '_' + io), p = arrow_(o, io, b ? PR : io ? PO : PG, k * 1.15), g_ = GUIDE[o.t]; if (p) pill(p[0], p[1], b ? (io ? '出' : '進') + '料口被擋住' : (io ? '出 ' : '進 ') + (g_ && (io ? g_.o : g_.i) || '').slice(0, 7), b ? PR : io ? PO : PG); } L.forEach((l, io) => { if (!l || l.m < 6) return; const c = cxy(l.p[l.p.length >> 1]), p = S(...c); pill(p[0], p[1], Math.round(l.m) + ' m', io ? PO : PG, 1); }); return; }
    for (const l of A.legs) { const p = l.paths.reduce((a, b) => a.length <= b.length ? a : b); cx.setLineDash([]); line_(p, 'rgba(225,232,232,.85)'); } const w = A.legs[PS.redL()]; if (w) { line_(w.paths.reduce((a, b) => a.length <= b.length ? a : b), PR); }
    for (const o of G.objs) if (!o.f) for (const io of [0, 1]) arrow_(o, io, bad.has(o.id + '_' + io) ? PR : io ? PO : PG, k); for (const p of A.pb) { const c = Layout.center(p.o), q = S(c[0], c[1]); pill(q[0], q[1], (p.io ? '出' : '進') + '料口被擋住', PR); }
  }
  /* 格線：一格 1 公尺，每 5 公尺粗一點 */
  function grid_(D, st) { const w = D.w * 2, h = D.h * 2; for (const big of [0, 1]) { if (!big && z * st < 5) continue; cx.strokeStyle = big ? 'rgba(200,232,232,.30)' : 'rgba(190,225,225,.15)'; cx.lineWidth = 1; cx.beginPath(); for (let x = 0; x <= w; x += st) if ((x % (st > 1 ? 4 : 5) === 0) == big) { cx.moveTo(...S(x, 0)); cx.lineTo(...S(x, h)); } for (let y = 0; y <= h; y += st) if ((y % (st > 1 ? 4 : 5) === 0) == big) { cx.moveTo(...S(0, y)); cx.lineTo(...S(w, y)); } cx.stroke(); } }
  /* 二樓的樓板與欄杆 */
  function deck(D) {
    const w = D.w * 2, h = D.h * 2, P = (x, y, k) => S(x, y, k), face = (a, c) => { cx.fillStyle = c; cx.beginPath(); a.forEach((q, i) => i ? cx.lineTo(...q) : cx.moveTo(...q)); cx.closePath(); cx.fill(); };
    face([P(0, 0, 0), P(w, 0, 0), P(w, 0, -.7), P(0, 0, -.7)], '#23292c'); face([P(w, 0, 0), P(w, h, 0), P(w, h, -.7), P(w, 0, -.7)], '#2e363a'); const g = cx.createLinearGradient(...P(0, h), ...P(w, 0)); g.addColorStop(0, '#5f6a6c'); g.addColorStop(1, '#7b8583'); face([P(0, 0), P(w, 0), P(w, h), P(0, h)], g);
    cx.strokeStyle = 'rgba(30,38,40,.35)'; cx.lineWidth = 1; cx.beginPath(); for (let x = 0; x <= w; x += 4) { cx.moveTo(...P(x, 0)); cx.lineTo(...P(x, h)); } for (let y = 0; y <= h; y += 4) { cx.moveTo(...P(0, y)); cx.lineTo(...P(w, y)); } cx.stroke();
    cx.strokeStyle = '#c9a24a'; cx.lineWidth = Math.max(1.5, z * .06); const rail = (a, b, c, d) => { for (const k of [.55, 1.1]) { cx.beginPath(); cx.moveTo(...P(a, b, k)); cx.lineTo(...P(c, d, k)); cx.stroke(); } const n = Math.round(Math.hypot(c - a, d - b) / 2); cx.beginPath(); for (let i = 0; i <= n; i++) { const x = a + (c - a) * i / n, y = b + (d - b) * i / n; cx.moveTo(...P(x, y, 0)); cx.lineTo(...P(x, y, 1.1)); } cx.stroke(); }; rail(0, 0, 0, h); rail(0, h, w, h);
  }
  /* 水電氣線路與照度 */
  function utils(k) {
    const G = Sim.G, U = Util.U, D = SITES[G.site], cc = i => [(i % D.w) * 2 + 1, Math.floor(i / D.w) * 2 + 1]; cx.fillStyle = orb ? 'rgba(9,14,17,.3)' : 'rgba(9,14,17,.5)'; cx.fillRect(0, 0, W, H);
    if (k === 'l') {
      for (let y = 0; y < D.h; y++) for (let x = 0; x < D.w; x++) { const v = Math.min(1, U.lux[y * D.w + x] / 500); quad(x * 2, y * 2, x * 2 + 2, y * 2 + 2, `rgba(255,214,120,${(.05 + v * .5).toFixed(3)})`); }
      cx.globalCompositeOperation = 'lighter'; for (const i of G.u.l) { const c = cc(i); glow(c[0], c[1], 0, 'rgba(255,230,170,.9)', .9); } cx.globalCompositeOperation = 'source-over'; for (const i of G.u.l) { const p = S(...cc(i)); cx.fillStyle = '#FFF3CF'; cx.beginPath(); cx.arc(p[0], p[1], Math.max(3, z * .22), 0, 7); cx.fill(); }
      for (const o of U.dark) { box(o, '#FF8A66', 'rgba(255,110,70,.16)'); tag(o, '太暗', '#FF8A66'); } return;
    }
    const L = G.u[k], on = new Set(L), live = U.live[k], col = UTK[k]; cx.lineCap = 'round'; cx.lineJoin = 'round';
    for (const o of G.objs) { if (o.f) continue; if (EQ[o.t].src === k) box(o, col, 'rgba(255,255,255,.14)'); else { const q = Util.need(o); if (q && q[k]) { const bad = (o._um || []).includes(k); box(o, bad ? '#FF8A66' : 'rgba(255,255,255,.35)', bad ? 'rgba(255,110,70,.18)' : null); } } }
    for (const pass of [0, 1]) for (const i of L) { const c = cc(i), p = S(...c), a = live.has(i); cx.strokeStyle = pass ? (a ? col : '#FF8A66') : 'rgba(6,9,11,.85)'; cx.lineWidth = Math.max(pass ? 2.5 : 5, z * (pass ? .2 : .36)); cx.setLineDash(pass && !a ? [5, 5] : []); let n = 0; for (const [d, w] of [[1, i % D.w < D.w - 1], [D.w, 1]]) if (w && on.has(i + d)) { const q = S(...cc(i + d)); cx.beginPath(); cx.moveTo(...p); cx.lineTo(...q); cx.stroke(); n = 1; } cx.setLineDash([]); if (pass) { cx.fillStyle = a ? col : '#FF8A66'; cx.beginPath(); cx.arc(p[0], p[1], Math.max(2, z * .14), 0, 7); cx.fill(); } }
    for (const o of G.objs) { if (o.f) continue; if (EQ[o.t].src === k) tag(o, EQ[o.t].n, col, 1); else if ((o._um || []).includes(k)) tag(o, '沒' + { e: '電', a: '氣', w: '水' }[k], '#FF8A66', 1); }
  }
  const box = (o, c, f) => { const [w, h] = Layout.size(o); cx.lineWidth = 2; quad(o.x * 2 + .1, o.y * 2 + .1, (o.x + w) * 2 - .1, (o.y + h) * 2 - .1, f, c); };
  const isW = o => (EQ[o.t].sp || o.t) === 'weld';
  function man(a) {
    const p = a.p; if (a.fork) { spr('fk' + (a.load ? 1 : 0) + a.dir + '_s', a.x, a.y, 0, .55); return spr('fk' + (a.load ? 1 : 0) + a.dir, a.x, a.y); }
    const c = S(a.x, a.y); cx.fillStyle = 'rgba(0,0,0,.33)'; cx.beginPath(); cx.ellipse(c[0] + z * .12, c[1], z * .34, z * .17, 0, 0, 7); cx.fill(); const v = p.role === 'mgr' && !CO.vst(p) ? 3 : p.v % 3, n = 'p' + v + (a.mv ? (a.load && p.role === 'logi' ? 'c' : 'w') + a.dir + '_' + Math.floor(a.ph) % 6 : (p.slack ? 't' : a.obj ? (a.obj.t === 'cnc' || a.obj.t === 'weld' ? 'a' : 'b') : 's') + a.dir), B = Sim.G.brand, P = Sim.G.ppe;
    spr(n, a.x, a.y); if (v < 3 && CO.vst(p)) wearOn(n + '_v', a.x, a.y, CO.vestOf(p)); if (P.gog && v < 3) spr(n + '_g', a.x, a.y); if (P.helm) wearOn(n + '_h', a.x, a.y, CO.hatOf(p), 1);
  }
  /* 1 公尺長的輸送帶 */
  function conv1(o) { const x = o.x * 2, y = o.y * 2, f = (p, c) => { cx.beginPath(); p.forEach((q, i) => i ? cx.lineTo(...S(...q)) : cx.moveTo(...S(...q))); cx.closePath(); cx.fillStyle = c; cx.fill(); }; quad(x, y, x + 1.15, y + 1.1, 'rgba(6,10,12,.35)'); f([[x, y + .1, .5], [x + 1, y + .1, .5], [x + 1, y + .1, .82], [x, y + .1, .82]], '#8C979A'); f([[x + .98, y, .5], [x + .98, y + 1, .5], [x + .98, y + 1, .82], [x + .98, y, .82]], '#A9B2B3'); f([[x, y, .83], [x + 1, y, .83], [x + 1, y + 1, .83], [x, y + 1, .83]], '#3A4346'); for (const [a, b] of [[.08, .12], [.9, .12], [.9, .88]]) f([[x + a, y + b, 0], [x + a + .07, y + b, 0], [x + a + .07, y + b, .5], [x + a, y + b, .5]], '#79858A'); }
  function belt(o, c) { if (Sim.A.badBelt.has(o.id)) return; if (!Sim.G.open || o._ax === 'x') { if (o._ax === 'x' && Sim.G.today.made > 0) spr('part', c[0], c[1], .82); return; } const f = (t * .35 + o.id * .37) % 1; if (Sim.G.wip[0] + Sim.G.wip[1] < 1) return; for (const k of [0, .5]) { const q = ((f + k) % 1) * 2 - 1; spr('part', c[0] + (o._ax === 'h' ? q : 0), c[1] + (o._ax === 'h' ? 0 : -q), .86); } }
  function badges() {
    const G = Sim.G; if (!G.open) return; if (!edit && !floor) lost(Sim.A); for (const { o } of order) { if (EQ[o.t].st === undefined) continue; let s = '', c = '#FF8A66'; if (o._nl) s = '走道沒接到'; else if (o.down > 0) s = o.why || '停機'; else if (MS.ops(o).length && !(o.ops || []).length && !G.flags.storm) { s = '缺人'; c = '#F4A622'; } if (!s && o._um && o._um.length) s = '沒' + o._um.map(t => ({ e: '電', a: '氣', w: '水' }[t])).join(''); if (!s) continue; const m = Layout.center(o), p = S(m[0], m[1], hgt(o.t) + .9); if (z < 13) { cx.fillStyle = c; cx.strokeStyle = 'rgba(14,18,20,.95)'; cx.lineWidth = 2; cx.beginPath(); cx.arc(p[0], p[1], 5, 0, 7); cx.fill(); cx.stroke(); continue; } cx.font = '600 13px "Noto Sans TC",sans-serif'; const w = cx.measureText(s).width + 16; cx.fillStyle = 'rgba(14,18,20,.92)'; cx.strokeStyle = c; cx.lineWidth = 1.2; cx.beginPath(); cx.roundRect ? cx.roundRect(p[0] - w / 2, p[1] - 12, w, 24, 7) : cx.rect(p[0] - w / 2, p[1] - 12, w, 24); cx.fill(); cx.stroke(); cx.fillStyle = c; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(s, p[0], p[1] + .5); }
  }
  const LEGC = ['#8FB6C4', '#8FB6C4', '#F4A622', '#F4A622', '#F4A622', '#F4A622', '#62CFB6', '#62CFB6'];
  function drawFlow() { const A = edit && edit.A || Sim.A; cx.lineCap = 'round'; cx.lineJoin = 'round'; A.legs.forEach((l, i) => { const p = l.paths.reduce((a, b) => a.length <= b.length ? a : b), seen = new Set(); for (const q of l.paths.slice(0, 14)) { const k = q.join(); if (seen.has(k)) continue; seen.add(k); cx.beginPath(); q.forEach((c, j) => { const [x, y] = cxy(c), s = S(x + (i % 3 - 1) * .22, y + (i % 3 - 1) * .22); j ? cx.lineTo(...s) : cx.moveTo(...s); }); cx.strokeStyle = LEGC[i]; cx.globalAlpha = q === p ? .95 : .3; cx.lineWidth = q === p ? Math.max(2.5, z * .16) : 1.5; if (q === p) { cx.setLineDash([z * .7, z * .35]); cx.lineDashOffset = -performance.now() / 1000 * z * 1.4; } cx.stroke(); cx.setLineDash([]); } }); cx.globalAlpha = 1; }
  function marks() { const A = edit && edit.A || Sim.A, seen = []; for (const [x, y, v] of A.jams) { const p = S(x * 2 + 1, y * 2 + 1), r = z * (1.1 + Math.min(1.2, v * .4)); cx.fillStyle = 'rgba(255,70,40,.28)'; cx.strokeStyle = 'rgba(255,110,70,.95)'; cx.lineWidth = 2; cx.beginPath(); cx.ellipse(p[0], p[1], r, r * .66, 0, 0, 7); cx.fill(); cx.stroke(); if (seen.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 46)) continue; seen.push(p); cx.font = '700 12px "Noto Sans TC",sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.lineWidth = 4; cx.strokeStyle = 'rgba(14,18,20,.9)'; cx.strokeText('塞車點', p[0], p[1]); cx.fillStyle = '#FFD9CC'; cx.fillText('塞車點', p[0], p[1]); } }
  function hitJam(sx, sy) { const A = edit && edit.A || Sim.A; if (floor || !A || !(edit ? edit.flow && !edit.ut : flow)) return null; for (const j of A.jams) { const p = S(j[0] * 2 + 1, j[1] * 2 + 1), r = Math.max(22, z * (1.1 + Math.min(1.2, j[2] * .4))); if (Math.hypot(p[0] - sx, (p[1] - sy) / .66) < r) return j; } return null; }
  /* 走不到的地方：紅色標出哪扇門、哪台設備缺哪一種路 */
  function lost(A) { const sn = {}; for (const k of A.lk) if (edit && k.o.id && k.o.id === edit.id || A.nl.has(k.o.id)) continue; else { box(k.o, '#FF5A3C', 'rgba(240,60,36,.42)'); if (sn[k.n + k.s]) continue; sn[k.n + k.s] = 1; const c = A.lk.filter(q => q.n + q.s === k.n + k.s).length; tag(k.o, k.n + k.s + (c > 1 ? ' ' + c + ' 處' : ''), '#FF8A66', 0, k.o.id ? 0 : 4.6); } }
  /* 佈局時的提醒：走道接不到的設備、兩頭沒接好的輸送帶，還有工具的文字 */
  function warns() {
    const A = edit.A || Sim.A, G = Sim.G; let n = 0, k = 0; if (!edit.fx) for (const o of G.objs) { if (o.f || o.id === edit.id) continue; if (A.nl.has(o.id)) { box(o, '#FF5A3C', 'rgba(240,60,36,.30)'); if (!n++) tag(o, A.nl.size > 1 ? A.nl.size + ' 台走道沒接到' : '走道沒接到', '#FF8A66'); } else if (A.badBelt.has(o.id)) { box(o, '#FF5A3C', 'rgba(240,60,36,.34)'); if (!k++) tag(o, '這條還沒接上', '#FF8A66'); } }
    if (!edit.fx && !edit.ut) lost(A);
    for (const l of edit.lb || []) { const p = S(l.x, l.y, l.h || 0); cx.font = '700 14px "Barlow Semi Condensed","Noto Sans TC",sans-serif'; const w = cx.measureText(l.s).width + 18, X = Sim.clamp(p[0], w / 2 + 6, W - w / 2 - 6), Y = Math.max(W > H ? 74 : 150, p[1]); cx.beginPath(); cx.roundRect ? cx.roundRect(X - w / 2, Y - 14, w, 28, 8) : cx.rect(X - w / 2, Y - 14, w, 28); cx.fillStyle = 'rgba(14,18,20,.94)'; cx.fill(); cx.lineWidth = 1.4; cx.strokeStyle = l.c; cx.stroke(); cx.fillStyle = l.c; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(l.s, X, Y + .5); }
  }
  /* 佈局模式的站別標籤：平常顯示順序，拿起設備時標出上一站和下一站 */
  function tag(o, s, c, solid, up) { const m = Layout.center(o), p = S(m[0], m[1], (hgt(o.t) || .5) + .5 + (up || 0)); cx.font = '700 13px "Barlow Semi Condensed","Noto Sans TC",sans-serif'; const w = Math.max(22, cx.measureText(s).width + 12); cx.beginPath(); cx.roundRect ? cx.roundRect(p[0] - w / 2, p[1] - 11, w, 22, 7) : cx.rect(p[0] - w / 2, p[1] - 11, w, 22); cx.fillStyle = solid ? c : 'rgba(14,18,20,.92)'; cx.fill(); cx.lineWidth = 1.3; cx.strokeStyle = c; cx.stroke(); cx.fillStyle = solid ? '#17120A' : c; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(s, p[0], p[1] + .5); }
  function stations() {
    const L = Sim.G.objs.filter(o => (o.f || 0) === floor), t = edit.t, prev = t && flowPrev(t), next = t && flowNext(t);
    if (!t) { for (const o of L) { const i = FLOW.indexOf(o.t); if (o.t === 'store' && L.some(q => q !== o && q.t === 'store' && (o.y - q.y) * 99 + o.x - q.x > 0 && Math.abs(q.x - o.x) <= EQ.store.w + 1 && Math.abs(q.y - o.y) <= EQ.store.h + 1)) continue; /* 成品區連在一起時只標一次 */ if (i >= 0) tag(o, String(i + 1), '#F4A622', 1); } return; }
    if (FLOW.indexOf(t) < 0) return; const d = (edit.A || Sim.A).doors; let a = 0, b = 0;
    for (const o of L) { if (o.id === edit.id) continue; if (o.t === prev) { box(o, '#8FC7DB', 'rgba(110,190,220,.16)'); tag(o, a++ ? EQ[prev].n : '上一站 ' + EQ[prev].n, '#8FC7DB', 1); } else if (o.t === next) { box(o, '#F4A622', 'rgba(244,166,34,.16)'); tag(o, b++ ? EQ[next].n : '下一站 ' + EQ[next].n, '#F4A622', 1); } }
    if (t === 'rack' || t === 'store') d.filter(p => p.t === (t === 'rack' ? 'wraw' : 'wfg')).forEach((p, i) => { if (!i) tag({ t: 'store', x: p.x, y: p.y, r: 0 }, t === 'rack' ? '材料從這裡進來' : '成品從這裡出去', t === 'rack' ? '#8FC7DB' : '#F4A622', 1); });
  }
  function thumb(c, n) { const a = ATLAS[n]; if (!a) return; if (!sheets[a[0]]) { need([n]).then(() => c.isConnected && thumb(c, n)).catch(() => {}); return; } const r = Math.min(3, devicePixelRatio || 1), w = c.clientWidth * r, h = c.clientHeight * r; c.width = w; c.height = h; const g = c.getContext('2d'), k = Math.min(w * .92 / a[3], h * .92 / a[4]); g.imageSmoothingQuality = 'high'; g.drawImage(sheets[a[0]], a[1], a[2], a[3], a[4], (w - a[3] * k) / 2, (h - a[4] * k) / 2, a[3] * k, a[4] * k); }
  function hit(sx, sy) { for (let i = order.length - 1; i >= 0; i--) { const { o, r } = order[i]; for (let h = 0; h <= hgt(o.t); h += .35) { const p = inv(sx, sy, h); if (p[0] > r[0] - .1 && p[0] < r[2] + .1 && p[1] > r[1] - .1 && p[1] < r[3] + .1) return o; } } const p = inv(sx, sy), x = p[0] / 2, y = p[1] / 2; return Sim.G.objs.find(o => { if ((o.f || 0) !== floor) return 0; const r = Layout.rect(o); return x >= r.x0 && x < r.x1 && y >= r.y0 && y < r.y1; }); }
  function hitMan(sx, sy) { let b = null, bd = 20; for (const a of agents.values()) { const p = S(a.x, a.y, .9), d = Math.hypot(p[0] - sx, p[1] - sy); if (d < bd) { bd = d; b = a.p; } } return b; }
  const people = () => [...agents.values()], forks = () => fk.filter(f => !f.used).map(f => { const c = Layout.center(f.o); return [c[0], c[1] - .1, (f.o.r * 2 + 6) * Math.PI / 4]; });
  return { hitGate, wallP, set dg(v) { dg = v; }, get dg() { return dg; }, settle, chief, call, marks3, ghosts, orbit, get orb() { return orb; }, set orb(v) { orb = v; if (v) floor = 0; }, drops: () => drops, gates, need, spriteTo, people, forks, trucks: () => trucks, name, rect: wrect, solid: o => !!body(o.t), high: o => hgt(o.t) || 1.2, wear, dress, thumb, init, load, home, look, pan, zoom, S, inv, draw, step, sync, sort, reset, rebuild, depart, hit, hitMan, hitJam, get W() { return W; }, get H() { return H; }, get z() { return z; }, set flow(v) { flow = v; }, get flow() { return flow; }, get floor() { return floor; }, set floor(v) { floor = v; if (Sim.G) sort(); }, get edit() { return edit; }, set edit(v) { edit = v; }, size };
})();
