'use strict';
/* 巡視模式：走進工廠看。用 WebGL 直接畫，光影已經先算進貼圖 */
const Walk = (() => {
  const HR_ = 7.2, EYE = 1.6, SRC = 'w3/';
  let cv, gl, P = {}, on = false, models = {}, ppl = [], tex = {}, cam = { x: 0, y: 0, a: 0, p: 0, vx: 0, vy: 0, bob: 0 }, stick = null, look = null, keys = {}, shell = null, asp = 1, W_ = 0, H_ = 0, near_ = null, onNear = null, t = 0, ent = null, floorKey = '', aisle = null;
  /* ---------- 矩陣（欄優先） ---------- */
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; };
  const persp = (fy, as, n, f) => { const q = 1 / Math.tan(fy / 2); return new Float32Array([q / as, 0, 0, 0, 0, q, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); };
  function view(e, a, p) { const f = [Math.cos(a) * Math.cos(p), Math.sin(a) * Math.cos(p), Math.sin(p)], r = [Math.sin(a), -Math.cos(a), 0], u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]], d = v => -(v[0] * e[0] + v[1] * e[1] + v[2] * e[2]); return new Float32Array([r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, d(r), d(u), -d(f), 1]); }
  const place = (x, y, z, a, s = 1) => { const c = Math.cos(a), n = Math.sin(a); return new Float32Array([c, n, 0, 0, -n, c, 0, 0, 0, 0, s, 0, x, y, z, 1]); };

  /* ---------- 著色器 ---------- */
  const FOG = `vec3 fog(vec3 c,vec3 w){float d=length(w-uE);return mix(c,vec3(.52,.58,.60),clamp((d-10.)/95.,0.,.42));}`;
  const VS = `attribute vec3 aP;attribute vec3 aQ;attribute vec2 aT;uniform mat4 uV,uM;uniform vec3 uL,uS;uniform float uF,uU;varying vec2 vT;varying vec3 vW;void main(){vec4 w=uM*vec4(uL+mix(aP,aQ,uF)*uS,1.);vW=w.xyz;vT=aT*uU;gl_Position=uV*w;}`;
  const FS = `precision highp float;varying vec2 vT;varying vec3 vW;uniform vec3 uE;uniform sampler2D uX,uK;uniform vec3 uC[3];uniform vec3 uR;uniform float uMk,uFl,uA,uG;${FOG}
  void main(){if(uFl>.5&&vW.z>-.001)discard;vec4 x=texture2D(uX,vT);vec3 c=x.rgb;if(uMk>.5){vec3 m=texture2D(uK,vT).rgb;float l=dot(c,vec3(.3,.59,.11));for(int j=0;j<3;j++){float f=j==0?m.r:j==1?m.g:m.b;if(uC[j].r<0.||f<.09)continue;float e=l/(j==0?uR.r:j==1?uR.g:uR.b);vec3 o=e<=1.?uC[j]*e:uC[j]+(1.-uC[j])*min(1.,(e-1.)*.55);c=mix(c,o,f);}}c=fog(c*uG,vW);gl_FragColor=vec4(c,uA);}`;
  /* 地板：磨石接縫、燈具反射、走道黃線 */
  const FF = `precision highp float;varying vec2 vT;varying vec3 vW;uniform vec3 uE;uniform sampler2D uX,uK;uniform vec2 uZ;uniform float uA;${FOG}
  float hsh(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hsh(i),hsh(i+vec2(1,0)),f.x),mix(hsh(i+vec2(0,1)),hsh(i+vec2(1,1)),f.x),f.y);}
  float bx(vec2 p,vec2 h,float s){vec2 d=smoothstep(h+s,h-s,abs(p));return d.x*d.y;}
  void main(){vec2 p=vW.xy;float n=ns(p*.6)*.5+ns(p*2.1)*.3+ns(p*9.)*.2;vec3 c=mix(vec3(.300,.375,.368),vec3(.395,.470,.458),n);c*=.985+.03*ns(p*60.);vec2 j=abs(fract(p/6.+.5)-.5)*6.;float d=length(vW-uE),w=.012+d*.0009;c*=1.-.45*smoothstep(w,0.,min(j.x,j.y))*clamp(9./d,0.,1.);
  vec4 k=texture2D(uK,vec2(p.x/uZ.x,p.y/uZ.y));vec2 cs=floor(p/2.),f=p-cs*2.;c=mix(c,c*vec3(.93,1.05,1.02),k.a*.5);
  vec2 px=1./uZ*2.;vec4 kc=texture2D(uK,(cs+.5)*2./uZ);float ed=0.,ew=.07;if(kc.r>.5&&f.x<ew+.05&&f.x>.05)ed=1.;if(kc.g>.5&&f.x>1.95-ew&&f.x<1.95)ed=1.;if(kc.b>.5&&f.y<ew+.05&&f.y>.05)ed=1.;if(kc.a<.75&&kc.a>.25&&f.y>1.95-ew&&f.y<1.95)ed=1.;c=mix(c,vec3(.74,.55,.17)*(.8+.3*n),ed*.9);
  vec3 v=normalize(vW-uE);float fr=.045+.55*pow(1.-abs(v.z),4.);vec2 q=p+v.xy/max(.03,-v.z)*${HR_.toFixed(1)};float ins=step(0.,q.x)*step(q.x,uZ.x)*step(0.,q.y)*step(q.y,uZ.y);float s=.32+.10*n+d*.01;vec2 l=mod(q,6.)-3.;float r=bx(l,vec2(1.25,.55),s*1.5)*ins;c+=vec3(1.,.98,.94)*r*(.16+fr*1.3);c=mix(c,vec3(.56,.62,.64),fr*.42);
  gl_FragColor=vec4(fog(c,vW),1.-uA*(.10+fr*.75));}`;
  const FC = `precision highp float;varying vec2 vT;varying vec3 vW;uniform vec3 uE;uniform sampler2D uX,uK;uniform vec4 uB;uniform float uMd,uFl;${FOG}
  void main(){if(uFl>.5&&vW.z>-.001)discard;if(uMd>2.5){vec2 q=vT*2.-1.;float a=smoothstep(1.,.55,abs(q.x))*smoothstep(1.,.55,abs(q.y));gl_FragColor=vec4(0.,0.,0.,a*uB.a);return;}if(uMd>1.5){vec2 g=abs(fract(vT*16.*vec2(1.,1.))-.5);float d=length(vW-uE);float w=.44;float a=max(smoothstep(w,w+.05,g.x),smoothstep(w,w+.05,g.y));gl_FragColor=vec4(fog(vec3(.16,.18,.19),vW),mix(a,.22,clamp(d/16.,0.,1.)));return;}
  if(uMd>.5){gl_FragColor=vec4(uB.rgb,uB.a);return;}gl_FragColor=vec4(fog(uB.rgb*(vT.x),vW),uB.a);}`;
  function prog(v, f) { const s = (t, x) => { const o = gl.createShader(t); gl.shaderSource(o, x); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }, p = gl.createProgram(); gl.attachShader(p, s(gl.VERTEX_SHADER, v)); gl.attachShader(p, s(gl.FRAGMENT_SHADER, f)); ['aP', 'aQ', 'aT'].forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[a] = gl.getUniformLocation(p, a); } return { p, u }; }
  const buf = (d, ty) => { const b = gl.createBuffer(); gl.bindBuffer(ty, b); gl.bufferData(ty, d, gl.STATIC_DRAW); return b; };
  function image(src, o = {}) { return new Promise(ok => { const i = new Image(); i.onload = () => ok(up(i, o)); i.onerror = () => ok(null); i.src = src; }); }
  function up(i, o = {}) { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, !o.noflip); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i); const m = o.near ? gl.NEAREST : gl.LINEAR; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, m); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, o.near ? m : gl.LINEAR_MIPMAP_LINEAR); const w = o.rep ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w); if (!o.near) gl.generateMipmap(gl.TEXTURE_2D); const e = gl.getExtension('EXT_texture_filter_anisotropic'); if (e && !o.near) gl.texParameterf(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 4); return x; }
  /* 模型檔：頂點與貼圖座標都壓成 16 位元 */
  function mesh(b, frames) {
    const d = new DataView(b); let nv, ni, nf = 1, rg = null, o; if (frames) { nv = d.getUint32(0, true); ni = d.getUint32(4, true); nf = d.getUint32(8, true); rg = [0, 1, 2, 3].map(i => d.getUint32(12 + i * 4, true)); o = 28; } else { nv = d.getUint32(0, true); ni = d.getUint32(4, true); o = 8; }
    const f = i => d.getFloat32(o + i * 4, true), L = [f(0), f(1), f(2)], S = [f(3), f(4), f(5)]; o += 24; const pos = b.slice(o, o + nv * 6 * nf); o += nv * 6 * nf; const uv = b.slice(o, o + nv * 4); o += nv * 4; const big = nv > 65535, ix = b.slice(o, o + ni * (big ? 4 : 2));
    /* 頂點湊成 8 位元組一組，手機讀起來比較快 */
    const a = new Uint16Array(pos), q = new Uint16Array(nv * nf * 4); for (let i = 0; i < nv * nf; i++) { q[i * 4] = a[i * 3]; q[i * 4 + 1] = a[i * 3 + 1]; q[i * 4 + 2] = a[i * 3 + 2]; }
    return { nv, ni, rg, L, S, P: buf(q, gl.ARRAY_BUFFER), T: buf(uv, gl.ARRAY_BUFFER), I: buf(ix, gl.ELEMENT_ARRAY_BUFFER), it: big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT };
  }
  const gobj = () => Sim.G.objs.filter(o => !o.f);
  const bin = u => fetch(u).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null);
  const EXTRA = {"bodyw1": "f", "boothb1": "g", "boothf1": "g", "booths1": "g", "cant": "g", "cnc1": "g", "cnc2": "g", "cnc3": "g", "fill1": "g", "final1": "g", "form1": "g", "gas1": "f", "inj1": "g", "join1": "g", "light1": "g", "office": "g", "pack1": "g", "pack2": "g", "pack3": "g", "paintc1": "g", "pell1": "g", "saw2": "g", "saw3": "g", "sheet1": "g", "smt1": "g", "store2": "g", "weld1": "f", "weld2": "f", "weld3": "f"};
  async function model(n) {
    if (models[n] !== undefined) return models[n]; models[n] = null; if (n === 'store0') return null; const x = EXTRA[n] || '', [b, im, g, f] = await Promise.all([bin(SRC + n + '.bin'), image(SRC + n + '.webp'), x.includes('g') ? bin(SRC + n + '_g.bin') : null, x.includes('f') ? bin(SRC + n + '_f.bin') : null]); if (!b || !im) return /[23]$/.test(n) ? models[n] = await model(n.slice(0, -1) + '1') : null; return models[n] = { m: mesh(b), x: im, g: g && mesh(g), f: f && mesh(f) };
  }
  async function person(n) { const k = '@' + n; if (models[k] !== undefined) return models[k]; models[k] = null; const [b, x, m] = await Promise.all([bin(SRC + n + '.bin'), image(SRC + n + '.webp'), image(SRC + n + '_k.webp')]); return models[k] = b && x && m ? { m: mesh(b, 1), x, k: m } : null; }

  /* ---------- 廠房外殼 ---------- */
  function geo() { const p = [], t = [], ix = []; return { p, t, ix, quad(a, b, c, d, u) { const n = p.length / 3; p.push(...a, ...b, ...c, ...d); t.push(...u); ix.push(n, n + 1, n + 2, n, n + 2, n + 3); }, box(x0, y0, z0, x1, y1, z1, s = [.62, .8, 1, .7]) { const f = (a, b, c, d, k) => this.quad(a, b, c, d, [k, 0, k, 0, k, 0, k, 0]); f([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], s[1]); f([x1, y1, z0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1], s[1]); f([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], s[3]); f([x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], s[3]); f([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], s[2]); f([x0, y1, z0], [x1, y1, z0], [x1, y0, z0], [x0, y0, z0], s[0]); }, done() { return { P: buf(new Float32Array(p), gl.ARRAY_BUFFER), T: buf(new Float32Array(t), gl.ARRAY_BUFFER), I: buf(new Uint16Array(ix), gl.ELEMENT_ARRAY_BUFFER), ni: ix.length, it: gl.UNSIGNED_SHORT, f32: 1, L: [0, 0, 0], S: [1, 1, 1] }; } }; }
  const DW = 1.6, DH = 3.4;
  function build() {
    const D = SITES[Sim.G.site], w = D.w * 2, h = D.h * 2, wall = geo(), roof = geo(), fl = geo(), beam = geo(), lamp = geo(), door = geo(), out = geo(), pit = geo(), H = HR_;
    fl.quad([0, 0, 0], [w, 0, 0], [w, h, 0], [0, h, 0], [0, 0, 1, 0, 1, 1, 0, 1]); roof.quad([0, h, H], [w, h, H], [w, 0, H], [0, 0, H], [0, h / 6, w / 6, h / 6, w / 6, 0, 0, 0]);
    const nx = Math.max(1, Math.round(w / 6)), ny = Math.max(1, Math.round(h / 6));
/* 四面牆：有門的地方留洞，門後貼上倉庫或戶外的實景 */
    const pics = {}; for (const e of [0, 1, 2, 3]) {
      const L = e < 2 ? h : w, n = e < 2 ? ny : nx, P = (t, o) => [[o, t], [w - o, h - t], [t, h - o], [w - t, o]][e], q = (a, b, z0, z1) => wall.quad([...P(a, 0), z0], [...P(b, 0), z0], [...P(b, 0), z1], [...P(a, 0), z1], [a / L * n, 1 - z0 / H, b / L * n, 1 - z0 / H, b / L * n, 1 - z1 / H, a / L * n, 1 - z1 / H]);
      const bx = (g, t0, t1, o0, o1, z0, z1, s) => { const a = P(t0, o0), b = P(t1, o1); g.box(Math.min(a[0], b[0]), Math.min(a[1], b[1]), z0, Math.max(a[0], b[0]), Math.max(a[1], b[1]), z1, s); };
      const ds = View.gates().filter(d => d.e === e).map(d => ({ k: d.k, t: [d.y * 2 + 1, h - d.y * 2 - 1, d.x * 2 + 1, w - d.x * 2 - 1][e] })).sort((a, b) => a.t - b.t); let x0 = 0;
      for (const { k, t } of ds) { const a = Math.max(x0, t - DW), b = Math.min(L, t + DW); q(x0, a, 0, H); q(a, b, DH, H); x0 = b; bx(door, a - .2, a, -.1, .16, 0, DH + .2); bx(door, b, b + .2, -.1, .16, 0, DH + .2); bx(door, a - .2, b + .2, -.1, .16, DH, DH + .22); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) bx(pit, t + s * (DW + .45) - .09, t + s * (DW + .45) + .09, .28, .46, i * .26, i * .26 + .26, i % 2 ? [.1, .14, .16, .12] : [.6, 1, 1.05, .9]); (pics[k] = pics[k] || geo()).quad([...P(a, -.08), 0], [...P(b, -.08), 0], [...P(b, -.08), DH], [...P(a, -.08), DH], [.056, .985, .944, .985, .944, .04, .056, .04]); } q(x0, L, 0, H);
    }
    for (const k in pics) pics[k] = pics[k].done();
    out.quad([-30, -46, -.65], [w + 30, -46, -.65], [w + 30, -.2, -.65], [-30, -.2, -.65], [1, 0, 1, 0, 1, 0, 1, 0]);
    /* 柱、桁架、天車軌道風格的水平梁 */
    for (let i = 0; i <= ny; i++) { const y = Math.min(h - .12, Math.max(.12, i * h / ny)); beam.box(0, y - .09, H - .62, w, y + .09, H - .5); beam.box(0, y - .07, H - .12, w, y + .07, H - .02); const n = Math.max(4, Math.round(w / 1.8)); for (let k = 0; k < n; k++) { const a = k * w / n, b = (k + 1) * w / n, up_ = k % 2; for (let q = 0; q < 1; q++) { const z0 = up_ ? H - .52 : H - .1, z1 = up_ ? H - .1 : H - .52, c = .72; beam.quad([a, y - .03, z0], [b, y - .03, z1], [b, y - .03, z1 + .07], [a, y - .03, z0 + .07], [c, 0, c, 0, c, 0, c, 0]); beam.quad([b, y + .03, z1], [a, y + .03, z0], [a, y + .03, z0 + .07], [b, y + .03, z1 + .07], [c, 0, c, 0, c, 0, c, 0]); } } for (const x of [.02, w - .24]) beam.box(x, y - .11, 0, x + .22, y + .11, H); }
    for (let x = 3; x < w; x += 6) for (let y = 3; y < h; y += 6) { const n = 14, z = 5.35, r0 = .07, r1 = .27; for (let k = 0; k < n; k++) { const a = k / n * 6.2832, b = (k + 1) / n * 6.2832, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), c = .16 + .10 * Math.max(0, Math.cos(a - .8)); door.quad([x + ca * r1, y + sa * r1, z], [x + cb * r1, y + sb * r1, z], [x + cb * r0, y + sb * r0, z + .28], [x + ca * r0, y + sa * r0, z + .28], [c, 0, c, 0, c, 0, c, 0]); lamp.quad([x, y, z + .01], [x + cb * .24, y + sb * .24, z + .01], [x + ca * .24, y + sa * .24, z + .01], [x, y, z + .01], [1, 0, 1, 0, 1, 0, 1, 0]); } door.box(x - .008, y - .008, z + .28, x + .008, y + .008, H, [.2, .2, .2, .2]); }
    const box = geo(); box.quad([-.5, -.5, 0], [.5, -.5, 0], [.5, .5, 0], [-.5, .5, 0], [0, 0, 1, 0, 1, 1, 0, 1]); const sg = geo(); sg.quad([-.5, 0, 0], [.5, 0, 0], [.5, 0, 1], [-.5, 0, 1], [0, 1, 1, 1, 1, 0, 0, 0]);
    shell = { w, h, pics, wall: wall.done(), roof: roof.done(), fl: fl.done(), beam: beam.done(), lamp: lamp.done(), door: door.done(), out: out.done(), pit: pit.done(), quad: box.done(), sg: sg.done(), site: Sim.G.site };
  }
  /* 玩家自己接的線路：電線槽、氣管、水管都走在高處，到機台再往下 */
  let pipe = null; function pipes() {
    const G = Sim.G, D = SITES[G.site], Z = { e: 4.75, a: 4.5, w: 4.3 }, R = { e: .1, a: .035, w: .055 }, O = { e: -.4, a: 0, w: .4 }; pipe = {}; for (const k of 'eaw') { const g = geo(), on = new Set(G.u[k]), z = Z[k], r = R[k], c = i => [(i % D.w) * 2 + 1 + O[k], Math.floor(i / D.w) * 2 + 1 + O[k]], th = k === 'e' ? .05 : r;
      for (const i of on) { const [x, y] = c(i); if ((i + 1) % D.w && on.has(i + 1)) g.box(x - r, y - r, z - th, x + 2 + r, y + r, z + th); if (on.has(i + D.w)) g.box(x - r, y - r, z - th, x + r, y + 2 + r, z + th); }
      for (const o of gobj()) { const q = Util.need(o); if (!(q && q[k]) && EQ[o.t].src !== k) continue; const m = Util.cells(o, D, 1).filter(i => on.has(i)); if (!m.length) continue; const p = Layout.center(o), [x, y] = m.map(c).sort((a, b) => Math.hypot(a[0] - p[0], a[1] - p[1]) - Math.hypot(b[0] - p[0], b[1] - p[1]))[0], rr = View.rect(o), tx = Sim.clamp(x, rr[0] + .2, rr[2] - .2), ty = Sim.clamp(y, rr[1] + .2, rr[3] - .2), s = Math.max(.025, r * .5), h = Math.min(2, View.high(o) * .8); if (Math.abs(tx - x) > .05) g.box(Math.min(x, tx), y - s, z - s, Math.max(x, tx), y + s, z + s); if (Math.abs(ty - y) > .05) g.box(tx - s, Math.min(y, ty), z - s, tx + s, Math.max(y, ty), z + s); g.box(tx - s, ty - s, h, tx + s, ty + s, z); }
      pipe[k] = g.done(); }
  }
  /* 走道黃線與公司招牌的貼圖 */
  function lanes() {
    const G = Sim.G, D = SITES[G.site], c = new Uint8Array(D.w * D.h * 4), has = new Set(gobj().filter(o => o.t === 'aisle').map(o => o.x + ',' + o.y)); for (const k of has) { const [x, y] = k.split(',').map(Number), i = (y * D.w + x) * 4; c[i] = has.has((x - 1) + ',' + y) ? 0 : 255; c[i + 1] = has.has((x + 1) + ',' + y) ? 0 : 255; c[i + 2] = has.has(x + ',' + (y - 1)) ? 0 : 255; c[i + 3] = has.has(x + ',' + (y + 1)) ? 255 : 128; }
    if (aisle) gl.deleteTexture(aisle); aisle = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, aisle); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, D.w, D.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, c); for (const [a, b] of [[gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    const b = G.brand, k = document.createElement('canvas'); k.width = 1024; k.height = 256; const q = k.getContext('2d'); q.fillStyle = '#12181b'; q.fillRect(0, 0, 1024, 256); q.fillStyle = b.c1; q.fillRect(0, 244, 1024, 12); q.save(); q.translate(40, 34); q.scale(1.8, 1.8); CO.draw(q, b); q.restore(); q.fillStyle = '#F2F2EC'; q.font = '700 118px "Noto Sans TC",sans-serif'; q.textBaseline = 'middle'; q.fillText(b.n, 256, 128, 730); if (tex.sign) gl.deleteTexture(tex.sign); tex.sign = up(k, { noflip: 1 });
  }

  /* ---------- 畫 ---------- */
  let cur = null; const use = p => { if (cur !== p) { gl.useProgram(p.p); cur = p; gl.uniformMatrix4fv(p.u.uV, false, VP); gl.uniform3f(p.u.uE, cam.x, cam.y, EYE); if (p.u.uX) gl.uniform1i(p.u.uX, 0); if (p.u.uK) gl.uniform1i(p.u.uK, 1); if (p.u.uFl) gl.uniform1f(p.u.uFl, flip); } return p.u; };
  let VP, flip = 0;
  function bind(m, f0 = 0, f1 = 0) { gl.bindBuffer(gl.ARRAY_BUFFER, m.P); const u16 = !m.f32, st = u16 ? 8 : 12; for (let i = 0; i < 2; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, u16 ? gl.UNSIGNED_SHORT : gl.FLOAT, u16, st, (i ? f1 : f0) * m.nv * 8 || 0); } gl.bindBuffer(gl.ARRAY_BUFFER, m.T); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, u16 ? gl.UNSIGNED_SHORT : gl.FLOAT, u16, u16 ? 4 : 8, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.I); }
  const I4 = place(0, 0, 0, 0);
  const xf = (u, m, M, f = 0, k = 1) => { gl.uniformMatrix4fv(u.uM, false, flip ? mul(new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1]), M) : M); gl.uniform3fv(u.uL, m.L); gl.uniform3fv(u.uS, m.S); gl.uniform1f(u.uF, f); gl.uniform1f(u.uU, k); };
  const tx = (i, x) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); };
  function solid(m, x, M = I4, g = 1, k = 1) { const u = use(P.t); bind(m); xf(u, m, M, 0, k); gl.uniform1f(u.uMk, 0); gl.uniform1f(u.uA, 1); gl.uniform1f(u.uG, g); tx(0, x); gl.drawElements(gl.TRIANGLES, m.ni, m.it, 0); }
  function flat(m, c, a = 1, M = I4, md = 0) { const u = use(P.c); bind(m); xf(u, m, M); gl.uniform4f(u.uB, c[0], c[1], c[2], a); gl.uniform1f(u.uMd, md); gl.drawElements(gl.TRIANGLES, m.ni, m.it, 0); }
  const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255), NO = [-1, -1, -1];
  function man(a, A, M) {
    const G = Sim.G, b = G.brand, pp = G.ppe, p = a.p, m = A.m, u = use(P.t); let f0 = 0, f1 = 0, k = 0; if (a.mv) { const q = a.ph % 6; f0 = 1 + Math.floor(q); f1 = 1 + (Math.floor(q) + 1) % 6; k = q % 1; } else { f0 = f1 = p.slack ? 9 : a.obj ? (a.obj.t === 'cnc' || a.obj.t === 'weld' ? 7 : 8) : 0; }
    bind(m, f0, f1); xf(u, m, M, k); tx(0, A.x); tx(1, A.k); gl.uniform1f(u.uMk, 1); gl.uniform1f(u.uA, 1); gl.uniform1f(u.uG, 1.12); let o = 0; const by = m.it === gl.UNSIGNED_INT ? 4 : 2, part = (i, cs, r) => { const n = m.rg[i], s = o; o += n; if (!cs || !n) return; const v = []; cs.forEach(c => v.push(...(c ? rgb(c) : NO))); gl.uniform3fv(u.uC, new Float32Array(v)); gl.uniform3f(u.uR, ...r); gl.drawElements(gl.TRIANGLES, n, m.it, s * by); };
    const of = p.role === 'mgr'; part(0, [b.uni, b.pants, pp.glove ? b.glove : null], [.40, .30, .62]); part(1, b.vest && !of ? [b.vc, null, null] : null, [.60, .8, .8]); part(2, pp.helm ? [null, b.helm[CO.helmOf(p)], null] : null, [.6, .82, .8]); part(3, pp.gog && !of ? [null, null, null] : null, [.6, .8, .8]);
  }
  const BODYM = ['m1', 'm2', 'f1'];
  function scene() {
    const G = Sim.G, D = shell, vis = (x, y, r) => { const dx = x - cam.x, dy = y - cam.y, d = Math.hypot(dx, dy); return d < r + 2 || (dx * Math.cos(cam.a) + dy * Math.sin(cam.a)) > -r - 1; };
    for (const o of gobj()) { if (o.t === 'aisle') continue; const n = View.name(o).split('_'), A = models[n[0]], c = Layout.center(o); if (!A || !vis(c[0], c[1], 4)) continue; solid(A.m, A.x, place(c[0], c[1], 0, +n[1] * Math.PI / 2), 1.1); }
    for (const f of View.forks()) { const A = models.fk0; if (A) solid(A.m, A.x, place(f[0], f[1], 0, f[2]), 1.1); }
    for (const a of View.people()) { if (!vis(a.x, a.y, 1) || Math.hypot(a.x - cam.x, a.y - cam.y) < (a.fork ? 1.5 : .5)) continue; const an = a.wa ?? a.dir * Math.PI / 4; if (a.fork) { const A = models[a.load && a.mv ? 'fk1' : 'fk0']; if (A) solid(A.m, A.x, place(a.x, a.y, 0, an), 1.1); continue; } const A = models['@' + (a.p.role === 'mgr' ? 'g1' : BODYM[a.p.v % 3])]; if (A) man(a, A, place(a.x, a.y, 0, an)); }
    if (!flip) for (const k of View.trucks()) { const A = models.truck; if (A) solid(A.m, A.x, place(k.x, k.y, -.65, 0), 1.05); }
  }
  function walls() { solid(shell.wall, tex.wall, I4, 1.12); solid(shell.roof, tex.roof, I4, 1.12); const u = Sim.G.brand; flat(shell.beam, [.17, .33, .37]); flat(shell.door, [.42, .47, .49]); for (const k in shell.pics) if (tex['pf_' + k]) solid(shell.pics[k], tex['pf_' + k], I4, 1.15); flat(shell.pit, [.90, .66, .13]); if (pipe) { flat(pipe.e, [.62, .65, .66]); flat(pipe.a, [.16, .46, .78]); flat(pipe.w, [.20, .58, .42]); } flat(shell.lamp, [1, .985, .95], 1, I4, 1); solid(shell.sg, tex.sign, place(shell.w / 2, shell.h - .06, 5.05, 0, 1).map((v, i) => i < 4 ? v * 4.4 : i > 7 && i < 11 ? v * 1.1 : v), 1); }
  function draw() {
    const dpr = Math.min(2, devicePixelRatio || 1) * qual, w = cv.clientWidth, h = cv.clientHeight; if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); } W_ = w; H_ = h; asp = w / h; gl.viewport(0, 0, cv.width, cv.height);
    const fy = asp < 1 ? 1.22 : 1.02, zb = EYE + Math.sin(cam.bob) * .022; VP = mul(persp(fy, asp, .08, 130), view([cam.x, cam.y, zb], cam.a, cam.p)); cur = null; flip = 0; gl.clearColor(.80, .86, .90, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.CULL_FACE);
    /* 先畫倒影，再蓋上半透明地板 */
    flip = 1; scene(); solid(shell.wall, tex.wall, I4, 1); flip = 0; cur = null;
    { const u = use(P.f); bind(shell.fl); xf(u, shell.fl, I4); gl.uniform2f(u.uZ, shell.w, shell.h); gl.uniform1f(u.uA, 1); tx(1, aisle); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.drawElements(gl.TRIANGLES, shell.fl.ni, shell.fl.it, 0); }
    /* 接地陰影 */
    gl.depthMask(false); const sh = (x, y, a, b, c, k) => flat(shell.quad, [0, 0, 0], k, place(x, y, .006, c).map((v, i) => i < 4 ? v * a : i < 8 ? v * b : v), 3); for (const o of gobj()) { if (o.t === 'aisle' || o.t === 'conv') continue; const s = Layout.size(o), c = Layout.center(o); sh(c[0], c[1], s[0] * 2 + .5, s[1] * 2 + .5, 0, .42); } for (const a of View.people()) sh(a.x, a.y, a.fork ? 1.8 : .95, a.fork ? 3 : .95, a.fork ? (a.wa ?? a.dir * Math.PI / 4) + Math.PI / 2 : 0, .5); gl.depthMask(true); gl.disable(gl.BLEND);
    walls(); flat(shell.out, [.40, .42, .42]); scene();
    gl.enable(gl.BLEND); gl.depthMask(false); for (const o of gobj()) { if (o.t === 'aisle') continue; const n = View.name(o).split('_'), A = models[n[0]], c = Layout.center(o); if (!A) continue; const M = place(c[0], c[1], 0, +n[1] * Math.PI / 2); if (A.f) flat(A.f, [0, 0, 0], 1, M, 2); if (A.g) flat(A.g, [.70, .82, .85], .16, M, 1); } gl.depthMask(true); gl.disable(gl.BLEND);
  }

  /* ---------- 走路與碰撞 ---------- */
  let solidR = []; const R = .32;
  function blocks() { solidR = gobj().filter(o => View.solid(o)).map(o => ({ o, r: View.rect(o) })); }
  const free = (x, y) => { if (x < R + .15 || y < R + .2 || x > shell.w - R - .15 || y > shell.h - R - .1) return false; for (const { r } of solidR) if (x > r[0] - R && x < r[2] + R && y > r[1] - R && y < r[3] + R) return false; return true; };
  let qual = 1, slow = 0;
  function step(dt) {
    t += dt; let mx = 0, my = 0; if (stick) { mx = stick.dx; my = -stick.dy; } if (keys.w || keys.arrowup) my += 1; if (keys.s || keys.arrowdown) my -= 1; if (keys.a) mx -= 1; if (keys.d) mx += 1; if (keys.arrowleft) cam.a += dt * 1.7; if (keys.arrowright) cam.a -= dt * 1.7; const l = Math.hypot(mx, my); if (l > 1) { mx /= l; my /= l; }
    const v = shell.h > 60 ? 4.2 : 2.7, ca = Math.cos(cam.a), sa = Math.sin(cam.a), tx_ = (ca * my + sa * mx) * v, ty_ = (sa * my - ca * mx) * v, e = 1 - Math.exp(-dt * 9); cam.vx += (tx_ - cam.vx) * e; cam.vy += (ty_ - cam.vy) * e; const nx = cam.x + cam.vx * dt, ny = cam.y + cam.vy * dt; if (free(nx, cam.y)) cam.x = nx; if (free(cam.x, ny)) cam.y = ny; for (const a of View.people()) { const dx = cam.x - a.x, dy = cam.y - a.y, d = Math.hypot(dx, dy), m = a.fork ? 1.7 : .72; if (d < m && d > .01) { const k = Math.min(m - d, dt * 3.2) / d, px = cam.x + dx * k, py = cam.y + dy * k; if (free(px, cam.y)) cam.x = px; if (free(cam.x, py)) cam.y = py; } } cam.bob += Math.hypot(cam.vx, cam.vy) * dt * 3.6;
    for (const a of View.people()) { const g = a.dir * Math.PI / 4; if (a.wa === undefined) a.wa = g; let d = g - a.wa; d = ((d + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; a.wa += d * (1 - Math.exp(-dt * 8)); }
    if (dt > .045) { if (++slow > 25 && qual > .55) { qual -= .15; slow = 0; } } else slow = Math.max(0, slow - 1);
    /* 前方最近的人或設備 */
    let b = null, bd = 1e9; const test = (x, y, r, k) => { const dx = x - cam.x, dy = y - cam.y, d = Math.max(0, Math.hypot(dx, dy) - r), g = (dx * ca + dy * sa) / (Math.hypot(dx, dy) + .01); if (d > 4.2 || g < .72) return; const s = d + (1 - g) * 9; if (s < bd) { bd = s; b = k; } }; for (const a of View.people()) test(a.x, a.y, .3, { p: a.p, a }); for (const { o, r } of solidR) test((r[0] + r[2]) / 2, (r[1] + r[3]) / 2, Math.min(r[2] - r[0], r[3] - r[1]) / 2, { o }); const k = b ? b.p ? 'p' + b.p.id : 'o' + b.o.id : ''; if (k !== near_) { near_ = k; onNear && onNear(b); } if (b && b.a) { const q = proj(b.a.x, b.a.y, 2.0); if (onNear.pos) onNear.pos(q); }
  }
  const proj = (x, y, z) => { const p = [0, 1, 2, 3].map(r => VP ? VP[r] * x + VP[4 + r] * y + VP[8 + r] * z + VP[12 + r] : 0); return p[3] > .1 ? [(p[0] / p[3] + 1) / 2 * W_, (1 - p[1] / p[3]) / 2 * H_] : null; };
  /* 點畫面：射線找最近的人或設備 */
  function pick(sx, sy) { const fy = asp < 1 ? 1.22 : 1.02, q = Math.tan(fy / 2), X = (sx / W_ * 2 - 1) * q * asp, Y = (1 - sy / H_ * 2) * q, f = [Math.cos(cam.a) * Math.cos(cam.p), Math.sin(cam.a) * Math.cos(cam.p), Math.sin(cam.p)], r = [Math.sin(cam.a), -Math.cos(cam.a), 0], u = [-Math.cos(cam.a) * Math.sin(cam.p), -Math.sin(cam.a) * Math.sin(cam.p), Math.cos(cam.p)], d = [0, 1, 2].map(i => f[i] + r[i] * X + u[i] * Y); for (let s = .4; s < 26; s += .08) { const x = cam.x + d[0] * s, y = cam.y + d[1] * s, z = EYE + d[2] * s; if (z < 0) return null; if (z < 1.9) for (const a of View.people()) if (Math.hypot(a.x - x, a.y - y) < .34) return { p: a.p, a }; for (const { o, r } of solidR) if (z < View.high(o) && x > r[0] && x < r[2] && y > r[1] && y < r[3]) return { o }; } return null; }

  function events(on_) {
    if (cv._ev) return; cv._ev = 1; const J = document.getElementById('stick'), nub = J.firstElementChild; let drag = 0;
    const setN = () => { nub.style.transform = stick ? `translate(${stick.dx * 42}px,${stick.dy * 42}px)` : ''; };
    J.addEventListener('pointerdown', e => { e.preventDefault(); J.setPointerCapture(e.pointerId); stick = { id: e.pointerId, dx: 0, dy: 0 }; mv(e); }); const mv = e => { if (!stick || e.pointerId !== stick.id) return; const b = J.getBoundingClientRect(); let dx = (e.clientX - b.left - b.width / 2) / 46, dy = (e.clientY - b.top - b.height / 2) / 46; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } stick.dx = dx; stick.dy = dy; setN(); }; J.addEventListener('pointermove', mv); const up_ = e => { if (stick && e.pointerId === stick.id) { stick = null; setN(); } }; J.addEventListener('pointerup', up_); J.addEventListener('pointercancel', up_);
    cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); look = { id: e.pointerId, x: e.clientX, y: e.clientY }; drag = 0; }); cv.addEventListener('pointermove', e => { if (!look || e.pointerId !== look.id) return; const dx = e.clientX - look.x, dy = e.clientY - look.y; drag += Math.abs(dx) + Math.abs(dy); cam.a += dx * .0052; cam.p = Math.max(-.95, Math.min(.85, cam.p + dy * .0042)); look.x = e.clientX; look.y = e.clientY; }); const lu = e => { if (look && e.pointerId === look.id) { if (drag < 8 && e.type === 'pointerup') { const b = cv.getBoundingClientRect(), k = pick(e.clientX - b.left, e.clientY - b.top); if (k) on_(k); } look = null; } }; cv.addEventListener('pointerup', lu); cv.addEventListener('pointercancel', lu);
    addEventListener('keydown', e => { if (on && !/INPUT|TEXTAREA/.test(e.target.tagName)) { keys[e.key.toLowerCase()] = 1; if (e.key.startsWith('Arrow')) e.preventDefault(); } }); addEventListener('keyup', e => { delete keys[e.key.toLowerCase()]; }); addEventListener('blur', () => { keys = {}; stick = null; setN(); });
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; });
  }
  let lost = false;
  async function open(c, prog_, near, tap) {
    cv = c; if (!gl) { const go = { antialias: true, alpha: false, powerPreference: 'high-performance' }; gl = cv.getContext('webgl2', go) || cv.getContext('webgl', { antialias: true, alpha: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('gl'); gl.getExtension('OES_element_index_uint'); P = { t: prog(VS, FS), f: prog(VS, FF), c: prog(VS, FC) }; }
    if (gl.isContextLost()) throw new Error('lost'); const need = new Set(['@m1', '@m2', '@f1', '@g1']); for (const o of gobj()) if (o.t !== 'aisle') { need.add(View.name(o).split('_')[0]); if (o.t === 'fork') { need.add('fk0'); need.add('fk1'); } } if (View.people().some(a => a.fork)) { need.add('fk0'); need.add('fk1'); }
    let k = 0; const n = need.size + 2, tick = () => prog_(Math.min(1, ++k / n)); await Promise.all([...need].map(x => (x[0] === '@' ? person(x.slice(1)) : model(x)).then(tick)).concat([['wall', { rep: 1, noflip: 1 }], ['roof', { rep: 1, noflip: 1 }], ...[...new Set(View.gates().map(g => g.k))].map(k => ['pf_' + k, { noflip: 1 }])].map(([x, o]) => (tex[x] ? Promise.resolve() : image((x[1] === 'f' ? 'img/' : SRC) + x + '.webp', o).then(i => tex[x] = i)).then(tick))));
    build(); pipes(); lanes(); blocks(); near_ = null; onNear = near; events(tap); const D = SITES[Sim.G.site], sx = ((Sim.A.doors.find(d => d.t === 'wfg') || { x: D.w >> 1 }).x) * 2 + 1; let bp = null; for (let y = 1; y < shell.h && !bp; y += .5) for (const dx of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5]) if (free(sx + dx, y)) { bp = [sx + dx, y]; break; } bp = bp || [sx, 1]; const os = Sim.G.objs.filter(o => !o.f && EQ[o.t].cap).map(o => View.rect(o)); if (os.length > 3) { const y0 = Math.min(...os.map(r => r[1])) - 6, mx = os.reduce((v, r) => v + (r[0] + r[2]) / 2, 0) / os.length; if (y0 > bp[1] + 6) for (const dx of [0, 1, -1, 2, -2, 3, -3, 4, -4]) if (free(mx + dx, y0)) { bp = [mx + dx, y0]; break; } } /* 大廠房從產線旁邊開始走 */
    cam.x = bp[0]; cam.y = bp[1]; cam.a = Math.PI / 2; cam.p = -.05; cam.vx = cam.vy = 0; on = true;
  }
  function close() { on = false; stick = null; keys = {}; }
  /* 庫存或設備變了，補上還沒載入的模型 */
  function fresh() { if (!on) return; blocks(); pipes(); for (const o of gobj()) if (o.t !== 'aisle') model(View.name(o).split('_')[0]); }
  return { open, close, step, draw, fresh, proj, cam, get on() { return on; }, get lost() { return lost; } };
})();
