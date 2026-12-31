'use strict';
/* 佈局工具：整排放、複製、框選刪除、上一步、接好走道 */
const Tools = h => {
  const { ic, nf, wan, segs, stepr, toast, hud, render, show, close } = h, g = () => Sim.G, E = () => View.edit, S = () => SITES[g().site];
  const LINE = ['aisle', 'lane', 'conv', 'rack', 'store'], GRN = 'rgba(40,205,165,.50)', RED = 'rgba(240,70,40,.42)', AMB = 'rgba(244,166,34,.42)', LG = '#62CFB6', LR = '#FF8A66', LA = '#F4A622';
  let tool = 'mv', lt = 'aisle', wd = 1, un = [], re = [], st = null;                 // st：正在拖的起點
  /* ---------- 上一步、下一步 ---------- */
  const snap = () => { const G = g(); return JSON.stringify({ o: G.objs, c: G.cash, e: G.equipV, n: G.nid, v: G.m.evt, u: G.u, w: G.aw }); };
  const mark = () => { un.push(snap()); if (un.length > 40) un.shift(); re = []; };
  const back = s => { const G = g(), d = JSON.parse(s); G.objs = d.o; G.cash = d.c; G.equipV = d.e; G.nid = d.n; G.m.evt = d.v; G.u = d.u; G.aw = d.w; Sim.relayout(); View.edit = { flow: E().flow, ut: E().ut }; View.sort(); render(); };
  const undo = () => { if (!un.length) return; re.push(snap()); back(un.pop()); toast('info', '回到上一步'); }, redo = () => { if (!re.length) return; un.push(snap()); back(re.pop()); };
  const reset = () => { un = []; re = []; tool = 'mv'; st = null; };
  /* ---------- 共用 ---------- */
  const cell = (x, y) => { const p = View.inv(x, y), D = S(); return [Sim.clamp(Math.floor(p[0] / 2), 0, D.w - 1), Sim.clamp(Math.floor(p[1] / 2), 0, D.h - 1)]; };
  const occ = () => { const m = new Map(); for (const o of g().objs) if (!o.f) { const a = Layout.rect(o); for (let y = a.y0; y < a.y1; y++) for (let x = a.x0; x < a.x1; x++) { const k = y * S().w + x; if (!m.has(k) || FLR(m.get(k).t)) m.set(k, o); } } return m; };
  const clean = () => { const e = E(); e.mk = tool === 'mv' ? null : []; e.gh = []; e.lb = []; e.pv = null; e.cp = null; e.sel = null; e.fx = null; e.A = null; };
  const set = k => { tool = k; View.edit = { flow: E().flow, ut: 0 }; st = null; clean(); if (k === 'line') hintLine(); render(); };
  const hintLine = () => { };
  /* 換成 ghost 後的動線 */
  const look = add => { const e = E(), G = g(), cut = new Set(add.filter(o => FLR(o.t)).map(o => o.x + ',' + o.y)); e.A = Layout.analyze(G.site, G.objs.filter(o => o.f || !FLR(o.t) || !cut.has(o.x + ',' + o.y)).concat(add.map((o, i) => ({ id: -20 - i, ...o })))); };

  /* ---------- 整排放 ---------- */
  function line(a, b) {
    const D = S(), t = lt, e = E(), m = occ(), out = [], bad = []; clean();
    if (t === 'conv') return belt(a, b);
    const dx = b[0] - a[0], dy = b[1] - a[1], hz = Math.abs(dx) >= Math.abs(dy);
    if (FLR(t)) {
      const l = new Map(), add = (x, y) => { if (x >= 0 && y >= 0 && x < D.w && y < D.h) l.set(y * D.w + x, [x, y]); }, sg = v => Math.sign(v) || 1, o0 = -((wd - 1) >> 1), w = [...Array(wd)].map((_, i) => i + o0);
      if (hz) { for (let x = a[0]; ; x += sg(dx)) { for (const k of w) add(x, a[1] + k); if (x === b[0]) break; } if (dy) for (let y = a[1]; ; y += sg(dy)) { for (const k of w) add(b[0] + k, y); if (y === b[1]) break; } }
      else { for (let y = a[1]; ; y += sg(dy)) { for (const k of w) add(a[0] + k, y); if (y === b[1]) break; } if (dx) for (let x = a[0]; ; x += sg(dx)) { for (const k of w) add(x, b[1] + k); if (x === b[0]) break; } }
      for (const [k, [x, y]] of l) { const o = m.get(k); if (o && o.t === t) continue; o && !FLR(o.t) ? bad.push([x, y]) : out.push({ t, x, y, r: 0 }); }
    } else {
      const r = hz ? 0 : t === 'rack' ? 1 : 0, [w, hh] = Layout.size({ t, r }), n = Math.floor(Math.abs(hz ? dx : dy) / (hz ? w : hh)) + 1; for (let i = 0; i < n; i++) { const x = hz ? a[0] + (dx < 0 ? -i * w : i * w) : a[0], y = hz ? a[1] : a[1] + (dy < 0 ? -i * hh : i * hh), o = { t, x, y, r }; if (Layout.canPlace(g().site, g().objs.concat(out.map((q, i) => ({ ...q, id: -50 - i }))), o, 0, 1)) { if (x >= 0 && y >= 0 && x < D.w && y < D.h) bad.push([x, y]); } else out.push(o); }
    }
    for (const o of out) { const [w, hh] = Layout.size(o); e.mk.push({ x: o.x, y: o.y, w, h: hh, c: GRN }); } for (const [x, y] of bad) e.mk.push({ x, y, c: RED }); e.gh = out.filter(o => !FLR(o.t)); e.pv = { t, out, bad, cost: out.reduce((s, o) => s + EQ[o.t].price, 0) };
    e.lb = [{ x: b[0] * 2 + 1, y: b[1] * 2 + 1, h: 1.6, s: FLR(t) ? `${out.length} 格，放開就鋪好` : `${out.length} ${t === 'store' ? '格' : '座'}`, c: LG }];
  }
  /* 輸送帶：從這一站找路到下一站 */
  function belt(a, b) {
    const D = S(), e = E(), m = occ(), G = g(), at = p => m.get(p[1] * D.w + p[0]), oa = at(a), ob = at(b), A = Sim.A, cost = new Float32Array(D.w * D.h).fill(1); for (const [k, o] of m) cost[k] = o.t === 'conv' ? .4 : FLR(o.t) ? 7 : 0; const G_ = { w: D.w, h: D.h };
    const free = (o, p) => { if (!o || FLR(o.t) || o.t === 'conv') return [p[1] * D.w + p[0]]; const r = Layout.rect(o), l = []; for (let y = r.y0 - 1; y <= r.y1; y++) for (let x = r.x0 - 1; x <= r.x1; x++) if ((x < r.x0 || x >= r.x1) !== (y < r.y0 || y >= r.y1) && x >= 0 && y >= 0 && x < D.w && y < D.h && cost[y * D.w + x]) l.push(y * D.w + x); return l; };
    const sa = free(oa, a), sb = free(ob, b), pv = e.pv = { t: 'conv', out: [], bad: [], cost: 0, a: oa && !FLR(oa.t) && oa.t !== 'conv' ? oa : null, b: ob && !FLR(ob.t) && ob.t !== 'conv' ? ob : null };
    for (const o of [pv.a, pv.b]) if (o) { const [w, hh] = Layout.size(o); e.mk.push({ x: o.x, y: o.y, w, h: hh, l: LG }); }
    if (!sa.length || !sb.length || oa && oa === ob) return; const f = Layout.field(G_, cost, sb); let c = -1; for (const i of sa) if (f.d[i] < 1e8 && (c < 0 || f.d[i] < f.d[c])) c = i; if (c < 0) { pv.no = 1; e.lb = [{ x: b[0] * 2 + 1, y: b[1] * 2 + 1, h: 1.5, s: '中間被擋住，接不過去', c: LR }]; return; }
    const path = []; for (let k = 0; c >= 0 && k++ < 400; c = f.from[c]) path.push(c); for (const i of path) { const x = i % D.w, y = (i / D.w) | 0, o = m.get(i); if (o && o.t === 'conv') continue; pv.out.push({ t: 'conv', x, y, r: 0 }); } pv.cost = pv.out.length * EQ.conv.price; look(pv.out); pv.cut = e.A.nl.size - A.nl.size; pv.ok = !pv.out.some((o, i) => e.A.badBelt.has(-20 - i)) && pv.out.length > 0;
    for (const o of pv.out) e.mk.push({ x: o.x, y: o.y, c: pv.ok ? GRN : RED }); e.gh = pv.out;
    const lab = (o, s, p) => { const c = o ? Layout.center(o) : [p[0] * 2 + 1, p[1] * 2 + 1]; e.lb.push({ x: c[0], y: c[1], h: o ? View.high(o) + .8 : 1.4, s: o ? s + ' ' + EQ[o.t].n : s + '沒接到設備', c: o ? LG : LR }); }; lab(pv.a, '起點', a); lab(pv.b, '終點', b);
  }
  function lay() {
    const e = E(), p = e.pv; if (!p || !p.out.length) return; if (p.cost > g().cash) return toast('bad', '公司帳戶的錢不夠'); mark(); Sim.bulk(() => { for (const o of p.out) Sim.buy(o.t, o.x, o.y, o.r); }); const n = p.out.length; if (p.cut > 0) { const D = S(), f = Layout.fix1(g().site, g().objs); if (f.add.length) { Sim.bulk(() => { for (const i of f.add) Sim.buy('aisle', i % D.w, (i / D.w) | 0, 0); }); if (Sim.A.nl.size < p.cut) toast('info', '輸送帶切斷的走道，已經幫你繞過去接好'); } } clean(); View.sort(); if (p.cost) toast('good', `放好了，花費 ${wan(p.cost)}`); else if (p.bad.length) toast('info', `鋪好 ${n} 格，有 ${p.bad.length} 格被設備擋住`); render();
  }
  /* ---------- 複製 ---------- */
  const lvc = o => { let c = EQ[o.t].price; for (let l = 1; l < (o.lv || 1); l++) c += Sim.round(EQ[o.t].price * CO.UPK[l], 1000); return c; };
  function copyOf(l) {
    clean(); const e = E(); l = l.filter(o => !o.f); if (!l.length) return; const x0 = Math.min(...l.map(o => o.x)), y0 = Math.min(...l.map(o => o.y)), x1 = Math.max(...l.map(o => Layout.rect(o).x1)), y1 = Math.max(...l.map(o => Layout.rect(o).y1)), w = x1 - x0, hh = y1 - y0; e.cp = { l, x0, y0, w, h: hh, dx: w, dy: 0, n: 1 };
    /* 找最近、放得下的地方，優先留一格走道 */
    let b = null, bs = 1e9; const D = S(); for (let y = 0; y + hh <= D.h; y++) for (let x = 0; x + w <= D.w; x++) { const dx = x - x0, dy = y - y0; if (!dx && !dy) continue; let s = Math.abs(dx) + Math.abs(dy) + (dx && dy ? 3 : 0) + (Math.abs(dx) === w || Math.abs(dy) === hh ? l.length === 1 && !EQ[l[0].t].ops ? 0 : 1.5 : 0); if (s >= bs) continue; if (l.every(o => !Layout.canPlace(g().site, g().objs, { ...o, id: 0, x: o.x + dx, y: o.y + dy }, 0, 1))) { bs = s; b = [dx, dy]; } } if (b) [e.cp.dx, e.cp.dy] = b; cpDraw();
  }
  function cpDraw() {
    const e = E(), c = e.cp; e.mk = []; e.gh = []; e.lb = []; c.out = []; c.bad = 0; for (const o of c.l) { const [w, hh] = Layout.size(o); e.mk.push({ x: o.x, y: o.y, w, h: hh, c: AMB, l: LA }); }
    for (let k = 1; k <= c.n; k++) for (const o of c.l) { const q = { t: o.t, x: o.x + c.dx * k, y: o.y + c.dy * k, r: o.r, lv: o.lv || 1, pr: o.pr }, no = Layout.canPlace(g().site, g().objs.concat(c.out.map((o, i) => ({ ...o, id: -50 - i }))), q, 0, 1), [w, hh] = Layout.size(q); if (no) { c.bad++; c.why = no; } else c.out.push(q); e.mk.push({ x: q.x, y: q.y, w, h: hh, c: no ? RED : GRN, l: no ? LR : LG }); if (!no) e.gh.push(q); }
    c.cost = c.out.reduce((s, o) => s + lvc(o), 0); e.lb = [{ x: (c.x0 + c.w / 2) * 2, y: (c.y0 + c.h / 2) * 2, h: 2.4, s: '原本的', c: LA }, { x: (c.x0 + c.dx + c.w / 2) * 2, y: (c.y0 + c.dy + c.h / 2) * 2, h: 2.4, s: c.bad ? c.why : '新的，可以放', c: c.bad ? LR : LG }];
  }
  function paste() {
    const e = E(), c = e.cp; if (!c || c.bad || !c.out.length) return; if (c.cost > g().cash) return toast('bad', '公司帳戶的錢不夠'); mark(); Sim.bulk(() => { for (const o of c.out) { const n = Sim.buy(o.t, o.x, o.y, o.r), x = lvc(o) - EQ[o.t].price; n.lv = o.lv; if (o.pr !== undefined) n.pr = o.pr; g().cash -= x; g().equipV += x; } }); toast('good', `多了 ${c.out.length} 樣` + (c.cost ? `，花費 ${wan(c.cost)}` : '')); clean(); View.sort(); render();
  }
  /* ---------- 框選刪除 ---------- */
  const inBox = (a, b) => { const x0 = Math.min(a[0], b[0]), x1 = Math.max(a[0], b[0]) + 1, y0 = Math.min(a[1], b[1]), y1 = Math.max(a[1], b[1]) + 1; return g().objs.filter(o => { if (o.f) return 0; const r = Layout.rect(o); return r.x0 < x1 && r.x1 > x0 && r.y0 < y1 && r.y1 > y0; }); };
  const boxMk = (a, b, l) => ({ x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]), w: Math.abs(a[0] - b[0]) + 1, h: Math.abs(a[1] - b[1]) + 1, c: 'rgba(255,255,255,.07)', l });
  function selDraw(bx) { const e = E(), s = e.sel; e.mk = bx ? [bx] : []; for (const o of s) { const [w, hh] = Layout.size(o); e.mk.push({ x: o.x, y: o.y, w, h: hh, c: RED, l: LR }); } e.lb = s.length ? [{ x: s.reduce((a, o) => a + Layout.center(o)[0], 0) / s.length, y: s.reduce((a, o) => a + Layout.center(o)[1], 0) / s.length, h: 1.6, s: `選到 ${s.length} 件`, c: LR }] : []; }
  const worth = o => Math.round(EQ[o.t].price * (g().open ? .45 * o.cond / 100 + .1 : 1));
  function del() { const e = E(), s = e.sel; if (!s || !s.length) return; mark(); let v = 0; Sim.bulk(() => { for (const o of s) v += Sim.sell(o.id); }); toast('info', `刪掉 ${s.length} 樣` + (v ? `，拿回 ${wan(v)}` : '') + '。按上一步可以全部回來'); clean(); View.sort(); render(); }
  /* ---------- 接好走道 ---------- */
  function fix() {
    if (E() && E().t) return; const G = g(), A = Sim.A, D = S(), aw = G.aw, li = G.objs.some(o => o.t === 'lane') && A.lk.some(k => k.l) ? Layout.fixL(G.site, G.objs).add : [], cut = new Set(li), base = G.objs.filter(o => !(FLR(o.t) && !o.f && cut.has(o.y * D.w + o.x))).concat(li.map((i, k) => ({ id: -900 - k, t: 'lane', x: i % D.w, y: (i / D.w) | 0, r: 0 }))), F = Layout.fix(G.site, base); tool = 'line'; lt = 'aisle'; clean(); const e = E(), old = G.objs.filter(o => o.t === 'aisle'); G.aw = 1; const now = Layout.analyze(G.site, G.objs); G.aw = aw; const add = li.map(i => ({ t: 'lane', x: i % D.w, y: (i / D.w) | 0, r: 0 })).concat(F.add.map(i => ({ t: 'aisle', x: i % D.w, y: (i / D.w) | 0, r: 0 })));
    e.fx = { add, stuck: F.stuck, comps: now.comps, nl: old.length ? now.nl.size + now.lk.length : 0, old: old.length }; for (const o of old) e.mk.push({ x: o.x, y: o.y, c: 'rgba(244,190,60,.42)' }); for (const o of add) e.mk.push({ x: o.x, y: o.y, c: GRN }); const mid = l => l[l.length >> 1]; if (add.length) { const m = mid(add); e.lb.push({ x: m.x * 2 + 1, y: m.y * 2 + 1, h: 1.6, s: old.length ? '幫你補上的' : '幫你畫的', c: LG }); } if (old.length) { const m = mid(old); e.lb.push({ x: m.x * 2 + 1, y: m.y * 2 + 1, h: 1.6, s: '原本的', c: LA }); } render();
  }
  function fixok() { const G = g(), f = E().fx; if (!f) return; mark(); G.aw = 1; Sim.bulk(() => { for (const o of f.add) Sim.buy(o.t, o.x, o.y, 0); }); clean(); tool = 'mv'; clean(); View.sort(); { const n = Math.max(f.stuck.length, Sim.A.nl.size) + Sim.A.lk.length; toast(n ? 'info' : 'good', n ? `接好大部分了，還有 ${n} 處標紅色，四周空位不夠，要挪一下設備` : '走道和路線全部接好了'); } render(); }
  /* ---------- 手指 ---------- */
  const active = () => { const e = E(); return e && !e.t && !e.ut && !View.floor && (tool !== 'mv'); };
  function down(x, y) {
    if (!active()) return 0; const e = E(), c = cell(x, y); if (e.fx) return 0; if (e.cp) { const k = e.cp, p = View.inv(x, y), gx = (k.x0 + k.dx) * 2, gy = (k.y0 + k.dy) * 2; if (p[0] > gx - 3 && p[0] < gx + k.w * 2 + 3 && p[1] > gy - 3 && p[1] < gy + k.h * 2 + 3) { st = { k: 'cp', p: [p[0] - k.dx * 2, p[1] - k.dy * 2] }; return 1; } return 0; }
    if (tool === 'line' && e.pv && e.pv.cost) clean(); st = { k: tool, a: c, b: c, mv: 0, sx: x, sy: y }; if (tool === 'line') { line(c, c); hud(); } return 1;
  }
  function move(x, y) {
    if (!st) return 0; if (st.k === 'cp') { const k = E().cp, p = View.inv(x, y), dx = Math.round((p[0] - st.p[0]) / 2), dy = Math.round((p[1] - st.p[1]) / 2); if ((dx !== k.dx || dy !== k.dy) && (dx || dy)) { k.dx = dx; k.dy = dy; cpDraw(); hud(); } return 1; }
    const c = cell(x, y); if (Math.hypot(x - st.sx, y - st.sy) > 9) st.mv = 1; if (c[0] === st.b[0] && c[1] === st.b[1]) return 1; st.b = c; if (st.k === 'line') line(st.a, c); else { const e = E(), l = inBox(st.a, c); if (st.k === 'del') { e.sel = l; selDraw(boxMk(st.a, c, LR)); } else { e.mk = [boxMk(st.a, c, LA)]; for (const o of l) { const [w, hh] = Layout.size(o); e.mk.push({ x: o.x, y: o.y, w, h: hh, c: AMB, l: LA }); } } } hud(); return 1;
  }
  function up(ok, x, y) {
    if (!st) return 0; const s = st, e = E(); st = null; if (!e) return 1; if (!ok) { if (s.k !== 'cp') clean(); hud(); return 1; } if (s.k === 'cp') return 1;
    if (s.k === 'line') { const p = e.pv; if (!s.mv && FLR(lt)) { const o = occ().get(s.a[1] * S().w + s.a[0]); if (o && o.t === lt) { mark(); Sim.sell(o.id); clean(); View.sort(); render(); return 1; } } if (p && !p.cost) { if (p.out.length) lay(); else { clean(); hud(); } } else hud(); return 1; }
    if (s.k === 'copy') { const l = s.mv ? inBox(s.a, s.b) : [View.hit(x, y)].filter(Boolean); if (l.length) copyOf(l); else clean(); render(); return 1; }
    if (!s.mv) { const o = View.hit(x, y), l = e.sel || []; e.sel = o ? l.includes(o) ? l.filter(q => q !== o) : l.concat(o) : l; } selDraw(); hud(); return 1;
  }
  /* ---------- 面板 ---------- */
  const T = [['mv', '移動', 'move'], ['line', '整排放', 'row'], ['copy', '複製', 'copy'], ['del', '框選刪除', 'bin']], bar = () => `<div class="tb4">${T.map(([k, n, i]) => `<button data-a="tl:${k}" class="${tool === k ? 'on' : ''}">${ic(i, 20)}<span>${n}</span></button>`).join('')}</div>`;
  const ur = () => `<div class="ur"><button class="fb" data-a="undo" aria-label="上一步" ${un.length ? '' : 'disabled'}>${ic('undo')}</button><button class="fb" data-a="redo" aria-label="下一步" ${re.length ? '' : 'disabled'}>${ic('redo')}</button></div>`;
  const two = (a, b, c, d, dis) => `<div class="g2" style="grid-template-columns:1fr 1.5fr;margin-top:10px"><button class="b2" data-a="${a}">${b}</button><button class="btn" style="margin:0;min-height:48px" data-a="${c}" ${dis ? 'disabled' : ''}>${d}</button></div>`, kv = (n, v, c = '') => `<div class="pn" style="padding:8px 11px"><small>${n}</small><b class="${c}" style="display:block;font-size:19px;line-height:1.25">${v}</b></div>`;
  const DONE = '<button class="b2" style="margin-top:10px" data-a="tl:mv">完成</button>';
  function warnRow() {
    const G = g(), A = Sim.A, n = A.nl.size, has = G.objs.some(o => o.t === 'aisle'); if (n) return `<div class="wrn"><span><b>${n} 台設備接不到走道</b><small>人過不去，會停著</small></span><button class="b2 sm" data-a="fixa">接好走道</button></div>`;
    if (A.lk.length) return `<div class="wrn"><span><b>${A.lk[0].n}${A.lk[0].s}${A.lk.length > 1 ? `，共 ${A.lk.length} 處` : ''}</b><small>${A.lk.some(k => k.l) ? '堆高機不能開過去，先用人工推車' : '東西搬不過去'}。紅色的就是</small></span><button class="b2 sm" data-a="fixa">一鍵接好</button></div>`;
    if (has && !G.aw) return `<div class="wrn"><span><b>走道還沒接好</b><small>現在大家到處走。接好以後就只走走道</small></span><button class="b2 sm" data-a="fixa">一鍵接好</button></div>`; if (A.badBelt.size) return `<div class="wrn"><span><b>有輸送帶沒接上</b><small>兩頭都接到設備才會動</small></span></div>`; return '';
  }
  function panel() {
    const e = E(), G = g(), A = Sim.A; if (e.fx) { const f = e.fx; return `<div class="row"><h2>${f.add.length ? (f.old ? '補 ' : '畫 ') + f.add.length + ' 格，全部接起來' : '走道都接好了'}</h2><b class="ga">免費</b></div>${f.old ? `<div class="li" style="margin-top:6px"><div class="row"><span>現在<br><small>斷成 ${f.comps} 段</small></span><b class="${f.nl ? 'lo' : ''}">${f.nl ? f.nl + ' 台設備到不了' : '每台都到得了'}</b></div><div class="row"><span>補好以後<br><small>連成一條</small></span><b class="${f.stuck.length ? 'lo' : 'ga'}">${f.stuck.length ? f.stuck.length + ' 台四周沒空位' : '每台都到得了'}</b></div></div>` : ''}<p class="mu" style="margin:8px 2px 0;font-size:14px">按下去以後，員工只能走走道。之後想改，隨時可以自己鋪或刪。</p>${two('fixno', '我自己畫', 'fixok', f.add.length ? '一鍵接好' : '照這樣走')}`; }
    if (tool === 'line') {
      const p = e.pv, t = lt, pal = `<div class="pal" style="margin:9px -12px 0">${LINE.map(k => `<button data-a="lt:${k}" class="${k === t ? 'nx' : ''}">${EQ[k].n}<small>${EQ[k].price ? wan(EQ[k].price) : '免費'}</small></button>`).join('')}</div>`;
      if (p && p.cost) { const d0 = Math.round(A.total), d = e.A ? Math.round(e.A.total) : d0; return bar() + `<div class="g3" style="margin-top:9px">${kv(t === 'conv' ? '長度' : '數量', p.out.length + (t === 'conv' ? ' 段' : t === 'store' ? ' 格' : ' 座'))}${kv('費用', wan(p.cost), p.cost > G.cash ? 'lo' : '')}${t === 'conv' ? kv('每件搬運', d0 + '→' + d + ' m', d < d0 ? 'ga' : '') : kv('公司帳戶', wan(G.cash))}</div><p class="${t === 'conv' && (!p.ok || p.cut > 0) ? 'lo' : 'mu'}" style="margin:8px 2px 0;font-size:14px">${t !== 'conv' ? '綠色的會買下來，紅色的放不下。' : p.ok && p.cut > 0 ? `人不能跨過輸送帶，這條會切斷走道。鋪下去時會幫你把走道繞過去接好。` : p.ok ? '兩頭都接上了。東西自己走，搬運的人可以去做別的事。人不能跨過輸送帶。' : '兩頭都要接到設備才會動。從這一站的設備拖到下一站的設備。'}</p>` + two('tclr', '取消', 'lay', '鋪下去', p.cost > G.cash); }
      return bar() + pal + `${FLR(t) ? `<div class="row" style="margin-top:9px"><span>寬度</span>${segs('lw', [[1, '1 格'], [2, '2 格'], [3, '3 格']], wd)}</div>` : ''}<p class="mu" style="margin:8px 2px 0;font-size:14px">${t === 'conv' ? '從這一站的設備，拖到下一站的設備，中間會自動鋪滿。' : FLR(t) ? '按住起點，拖到終點再放開。點一下已經鋪好的，可以擦掉那一格。' : '按住起點，往旁邊拖，會排成一排。'}</p>${warnRow()}` + (t === 'aisle' ? two('fixa', '幫我畫好', 'tl:mv', '畫好了') : DONE);
    }
    if (tool === 'copy') { const c = e.cp; if (!c) return bar() + `<p class="mu" style="margin:10px 2px 0">點一台設備，馬上多一台一樣的。也可以拖一個框，整區連走道一起複製。</p>` + DONE; const one = c.l.length === 1; return bar() + `<div class="row" style="margin-top:10px"><h2>${one ? EQ[c.l[0].t].n + (c.l[0].lv > 1 ? ' 第 ' + c.l[0].lv + ' 級' : '') : '這一區 ' + c.l.length + ' 件'}</h2><span class="mu">${one ? '每台 ' + (lvc(c.l[0]) ? wan(lvc(c.l[0])) : '免費') : '一份 ' + wan(c.l.reduce((s, o) => s + lvc(o), 0))}</span></div><div class="row" style="margin-top:8px"><span>要幾${one ? '台' : '份'}</span>${stepr('cpn', c.n, '')}</div><p class="${c.bad ? 'lo' : 'mu'}" style="margin:8px 2px 0;font-size:14px">${c.bad ? c.why + '，拖到空的地方。' : '方向、等級都跟原本一樣。拖綠色的可以換位置，好幾台會照同樣的間隔排。'}</p>` + two('tclr', '取消', 'paste', c.cost ? '買下，' + wan(c.cost) : '放在這裡', c.bad || c.cost > G.cash); }
    const s = e.sel || []; if (!s.length) return bar() + `<p class="mu" style="margin:10px 2px 0">拖出一個方框，選到的會變紅。也可以一個一個點。</p>` + DONE;
    const by = {}; for (const o of s) (by[o.t] = by[o.t] || []).push(o); const L = Object.entries(by); return bar() + `<div class="li" style="margin-top:6px;max-height:132px;overflow:auto">${L.map(([t, l]) => { const v = l.reduce((a, o) => a + worth(o), 0); return `<div class="row"><span><strong>${EQ[t].n} ${l.length} ${FLR(t) || t === 'store' ? '格' : t === 'conv' ? '段' : '台'}</strong><br><small>${EQ[t].price ? G.open ? '賣掉，折舊後拿回一部分' : '退掉，全額退回' : '免費拆'}</small></span><b class="${v ? 'ga' : ''}">${v ? '+' + wan(v) : '0 元'}</b></div>`; }).join('')}</div><p class="mu" style="margin:6px 2px 0;font-size:14px">刪錯了，按右上角的上一步就會全部回來。</p>` + two('tclr', '取消', 'dels', `刪除 ${s.length} 件`);
  }
  const TI = { line: () => ({ aisle: ['手指一拖，整排走道', '藍色給人走，畫了以後大家只能走走道'], lane: ['堆高機路線', '黃色只給堆高機走，碰到走道會變斑馬線'], conv: ['輸送帶從一站拖到下一站', '中間會自動鋪滿，兩頭都接上才會動'], rack: ['整排放料架', '按住起點，往旁邊拖'], store: ['整排放成品區', '按住起點，往旁邊拖'] })[lt], copy: () => ['點一下就複製', '方向、等級都跟原本一樣'], del: () => ['框起來，一次刪掉', '拖出一個方框，選到的會變紅'] };
  const head = () => E().fx ? ['一鍵接好走道', '綠色是要補的，黃色是原本的'] : TI[tool]();
  /* 要離開佈局，還有設備接不到走道 */
  let lkok = 0;
  const leaveOk = go => { const n = Sim.A.nl.size, K = Sim.A.lk; if (!n && K.length && !lkok) { show(`<h2>有 ${K.length} 個地方走不到</h2><div class="st" style="margin-top:8px"><p>${K.slice(0, 4).map(k => k.n + k.s).join('、')}${K.length > 4 ? '等' : ''}。${K.some(k => k.l) ? '堆高機只能走你畫的路線，開不到的地方會先用人工推車，比較慢。' : '沒有走道，東西搬不過去。'}</p><button class="btn" data-a="close;fixa">一鍵接好</button><button class="b2" data-a="close;lkgo;${go}">先這樣，之後再接</button><button class="b2" data-a="close">我自己畫</button></div>`); return false; } lkok = 0; if (!n) return true; show(`<h2>${n} 台設備接不到走道</h2><div class="st" style="margin-top:8px"><p>畫了走道以後，人只能走走道。這幾台旁邊沒有走道，人過不去，會停著不動。</p><button class="btn" data-a="close;fixa">幫我接好走道</button><button class="b2" data-a="close;awoff;${go}">先不限制，大家照舊到處走</button><button class="b2" data-a="close">我自己畫</button></div>`); return false; };
  return {
    get tool() { return tool; }, bar, ur, panel, head, warnRow, down, move, up, active, mark, reset, leaveOk, get dragging() { return !!st; },
    ACT: {
      tl: k => set(k), lt: k => { lt = k; clean(); hud(); }, lw: v => { wd = +v; hud(); }, undo, redo, tclr: () => { clean(); render(); }, lay, paste, dels: del, fixa: () => { if (!View.edit) h.edit(true); fix(); }, fixno: () => { tool = 'line'; lt = 'aisle'; clean(); render(); }, fixok, lkgo: () => { lkok = 1; }, awoff: () => { g().aw = 0; Sim.relayout(); },
      cpn: d => { const c = E().cp; c.n = Sim.clamp(c.n + +d, 1, 12); cpDraw(); hud(); }
    }, start: t => { lt = t; set('line'); }
  };
};
