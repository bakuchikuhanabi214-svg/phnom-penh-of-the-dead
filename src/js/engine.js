// 描画エンジン：事前レンダリングした360度の街（色＋奥行き）の中に、3Dの人物を立たせる
import * as T from '../lib/three.module.min.js';
import { GLTFLoader } from '../lib/GLTFLoader.js';
import { MeshoptDecoder } from '../lib/meshopt_decoder.module.js';
import { clone as skelClone } from '../lib/SkeletonUtils.js';
export { T };
export const V3 = T.Vector3;
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const smooth = (a, b, x) => (x = clamp((x - a) / (b - a), 0, 1), x * x * (3 - 2 * x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);

// 立方体の各面：前・右・後・左・上・下
const FWD = [[0,0,-1],[1,0,0],[0,0,1],[-1,0,0],[0,1,0],[0,-1,0]];
const RGT = [[1,0,0],[0,0,1],[-1,0,0],[0,0,-1],[1,0,0],[1,0,0]];
const UP  = [[0,1,0],[0,1,0],[0,1,0],[0,1,0],[0,0,1],[0,0,-1]];
const TILE = [[0,0,2],[2,0,1],[2,1,1],[2,2,1],[0,2,1],[1,2,1]];
const GAIN = [0, 1.3, 1.35, 1.75, 1.15, 1.15];

// 街と人物の両方にかける色づくり（霧・懐中電灯・発砲の光・炎の照り返し）
export const GRADE = `
uniform vec3 gFog,gTint;uniform vec4 gP,gL;uniform vec4 gAim;uniform vec4 gFire[2];uniform float gT;uniform vec4 gHit;uniform vec2 gRes;
float gl1(vec3 c){return dot(c,vec3(.3,.59,.11));}
float cone(){vec2 q=(gl_FragCoord.xy-gAim.xy)/gAim.z;q+=.012*vec2(sin(gT*1.3),cos(gT*1.7));float r=dot(q,q);return exp(-r*15.)*.85+exp(-r*4.6)*.30+.10*smoothstep(.42,.36,sqrt(r));}
vec3 grade(vec3 c,float d,vec3 w,float amt){
  float l=gl1(c);
  vec3 g=mix(vec3(l),c,gP.x)*gTint;
  g=pow(max(g,0.),vec3(gP.y));
  // 街の明かりはほとんど切れていて、生きているものも点滅する
  float lamp=smoothstep(.62,.95,l)*amt*step(d,160.);
  float cell=floor(w.x*.3)*7.1+floor(w.z*.17)*3.7,n=fract(sin(cell)*43758.5);
  float fl=n>.55?gL.z*(.25+.75*step(.3,fract(sin(floor(gT*(7.+n*9.))+cell)*917.3))):n>.32?gL.z:gL.z*.12;
  vec3 o=g*gL.x*mix(1.,.9,lamp)+g*lamp*fl;
  o+=pow(max(g,0.),vec3(gL.w))*vec3(1.,.95,.86)*cone()*gAim.w*(1./(1.+d*d*.011));
  o+=c*gP.w*vec3(1.,.80,.50)*1.7/(1.+d*d*.05);
  for(int i=0;i<2;i++){vec3 r=w-gFire[i].xyz;o+=(c+.02)*vec3(1.,.36,.09)*gFire[i].w*.8/(1.+dot(r,r)*.5);}
  float f=(1.-exp(-min(d,120.)*gP.z))*.92;
  o=mix(o,gFog*(1.+gP.w*2.),f);
  // 攻撃を受けた直後：色が抜け、まわりから視野が狭まり、血がにじむ
  vec2 hq=gl_FragCoord.xy/gRes-.5;float hr=dot(hq,hq)*2.6,hl=dot(o,vec3(.3,.59,.11));float hv=sin(atan(hq.y,hq.x)*9.+sin(hr*7.+gT)*1.2)*.07+sin(atan(hq.y,hq.x)*23.+gT*.7)*.03;float he=smoothstep(.95-gHit.y*.72,1.25-gHit.y*.45,hr+hv*(1.+gHit.y));
  o=mix(o,vec3(hl)*vec3(1.08,.96,.94),clamp(gHit.x*.75+gHit.z*.55,0.,.92));o=mix(o,vec3(.035,.0015,.001)+vec3(hl)*vec3(.22,.01,.008),he*clamp(gHit.y*1.25,0.,.97));o*=1.+gHit.w;
  float gr=fract(sin(dot(gl_FragCoord.xy+fract(gT)*91.7,vec2(12.9898,78.233)))*43758.5453)-.5;
  return o+gr*.022;
}`;
export class World {
  constructor(cv) {
    this.cv = cv;
    const r = this.r = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
    r.outputColorSpace = T.LinearSRGBColorSpace; r.toneMapping = T.NoToneMapping; r.autoClear = false;
    this.cam = new T.PerspectiveCamera(70, 1, .05, 3000); this.cam.rotation.order = 'YXZ';
    this.scene = new T.Scene();
    this.loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    this.u = {
      gFog: { value: new V3(.05,.05,.06) }, gTint: { value: new V3(1,1,1) },
      gP: { value: new T.Vector4(.8, 1.2, .012, 0) },          // 彩度・暗さ・霧・発砲光
      gL: { value: new T.Vector4(.14, 0, .5, 1) },          // 暗がりの明るさ・-・街灯・懐中電灯の効き
      gAim: { value: new T.Vector4(0, 0, 500, .5) },
      gFire: { value: [new T.Vector4(0,0,0,0), new T.Vector4(0,0,0,0)] }, gT: { value: 0 }, gHit: { value: new T.Vector4(0, 0, 0, 0) }, gRes: { value: new T.Vector2(1, 1) },
    };
    this.pos = new V3(); this.yaw = this.pitch = this.tyaw = this.tpitch = this.roll = 0; this.torchK = 1;
    this.shake = 0; this.kick = 0; this.time = 0; this.quality = 1; this.wq = 1; this.slow = this.fc = 0;
    this.blobs = new Map(); this.nodes = new Map(); this.irr = []; this.glb = new Map();
    this.actors = new Set(); this.cur = this.nxt = null; this.mv = 0; this.tick = new Set();
    
    const rt = () => new T.WebGLRenderTarget(4, 4, { samples: 4, type: T.HalfFloatType });
    this.ra = rt(); this.rb = rt();
    this.comp = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
      uniforms: { a: { value: null }, b: { value: null }, k: { value: 0 }, nf: { value: new T.Vector2(.05, 3000) } },
      vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
      // 2地点の絵を画素ごとに見比べる。手前にある方を選び、奥行きが合う所だけ混ぜるので、二重に写らない
      fragmentShader: `uniform sampler2D a,b;uniform float k;uniform vec2 nf;varying vec2 u;
void main(){vec4 A=texture2D(a,u),B=texture2D(b,u);float da=max(abs(A.a),4e-4),db=max(abs(B.a),4e-4),sa=step(0.,A.a),sb=step(0.,B.a),l=log(da/db),t=smoothstep(.07,.16,abs(l))*sa*sb;
float ka=smoothstep(.0,.22,k),kb=smoothstep(1.,.78,k),wa=1.-k,wb=k;
if(l<0.)wa*=1.-t*ka;else wb*=1.-t*kb;
wa*=mix(mix(1.,.004,ka),1.,sa);wb*=mix(mix(1.,.004,kb),1.,sb);wa+=1e-6;wb+=1e-6;
vec3 c=(A.rgb*wa+B.rgb*wb)/(wa+wb);float d=wa>wb?da:db;
float h=(1.-sa)*(1.-sb)*ka*kb;
if(h>.0){vec3 s=c*.02;float w=.02;for(int i=0;i<20;i++){float r=.006+.0026*float(i),g=float(i)*2.4;vec2 o=u+vec2(cos(g),sin(g)*.6)*r;vec4 p=texture2D(a,o),q=texture2D(b,o);float x=step(0.,p.a)/(.03+abs(p.a))/(.01+r),y=step(0.,q.a)/(.03+abs(q.a))/(.01+r);s+=p.rgb*x+q.rgb*y;w+=x+y;}c=mix(c,s/w,h);}
gl_FragColor=vec4(c,1.);gl_FragDepth=clamp(.5+.5*((nf.y+nf.x)-2.*nf.x*nf.y*d)/(nf.y-nf.x),0.,.99999);}`,
      depthFunc: T.AlwaysDepth }));
    this.comp.frustumCulled = false; this.cs = new T.Scene(); this.cs.add(this.comp); this.oc = new T.OrthographicCamera(-1,1,1,-1,0,1);
    this.fx = new Particles(this); this.flames = [];
    this.size(); addEventListener('resize', () => this.size());
    this.last = performance.now();
    const loop = t => { requestAnimationFrame(loop); if (!this.manual) this.frame(t); };
    requestAnimationFrame(loop);
  }
  size() {
    const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, 2) * this.quality;
    this.r.setPixelRatio(d); this.r.setSize(w, h, false);
    const a = w / h; this.cam.aspect = a; this.cam.fov = a < 1 ? 74 : 56; this.cam.updateProjectionMatrix();
    const k = Math.min(1, 1700 * this.wq / Math.max(w * d, h * d));
    this.ra.setSize(w * d * k | 0, h * d * k | 0); this.rb.setSize(w * d * k | 0, h * d * k | 0);
    this.dpr = d; this.rk = k;
  }
  get hfov() { return 2 * Math.atan(Math.tan(this.cam.fov * Math.PI / 360) * this.cam.aspect); }

  // ---- 街 ----
  key(s, n) { return s + '_' + String(n).padStart(2, '0'); }
  async light(s) { return this.irr[s] ||= await (await fetch(`irr${s}.json`)).json(); }
  fetchNode(s, n) {
    const k = this.key(s, n); if (this.blobs.has(k)) return this.blobs.get(k);
    const g = async u => { for (let i = 0; ; i++) { const c = new AbortController(); let t; const live = () => { clearTimeout(t); t = setTimeout(() => c.abort(), 12000 * (i + 1)); }; // しばらく届かなければ、つなぎ直す。回を追うごとに長く待つ
      try { live(); const r = await fetch(u, { signal: c.signal }); if (!r.ok) throw Error(u); const b = [], d = r.body.getReader(); for (;;) { const x = await d.read(); if (x.done) break; live(); b.push(x.value); } return new Blob(b, { type: r.headers.get('content-type') || '' }); } catch (e) { if (i > 5) throw e; await new Promise(r => setTimeout(r, 600 * (i + 1))); } finally { clearTimeout(t); } } };
    const p = Promise.all([g(`v/${k}.webp`), g(`v/${k}.png`)]);
    p.catch(() => this.blobs.delete(k)); this.blobs.set(k, p); return p;
  }
  loadNode(s, n) {
    const k = this.key(s, n); if (this.nodes.has(k)) return this.nodes.get(k);
    const p = this._load(s, n, k); p.catch(() => this.nodes.delete(k)); this.nodes.set(k, p); return p;
  }
  async _load(s, n, k) {
    const irr = await this.light(s), blobs = await this.fetchNode(s, n);
    const [img, dep] = await Promise.all(blobs.map(b => createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })));
    const cv = document.createElement('canvas'); cv.width = dep.width; cv.height = dep.height;
    const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(dep, 0, 0);
    const D = cx.getImageData(0, 0, cv.width, cv.height).data, W = dep.width; dep.close();
    const P = new V3(...irr.nodes[n]), G = new T.Group(), lg = Math.log2(2000 / .3) / 4095;
    const tex = new T.Texture(img); tex.flipY = false; tex.generateMipmaps = false; tex.minFilter = T.LinearFilter; tex.colorSpace = T.NoColorSpace; tex.needsUpdate = true;
    // 奥行きは12ビットの対数で、赤と緑の上4ビットに入っている
    const depth = (f, x, y) => { const tx = f ? 192 * ((f - 1) % 2) : 0, ty = f ? 384 + 192 * (f - 1 >> 1) : 0, i = ((ty + y) * W + tx + x) * 4; return .3 * 2 ** ((D[i] << 4 | D[i + 1] >> 4) * lg); };
    // 面ごとに、続いている面（なめらかな三角形）と、奥行きの段差（輪郭）を分けて網目を作る。
    // 輪郭は歩くときに引き伸ばさず、奥の色で埋める
    for (let f = 0; f < 6; f++) {
      const S = f ? 192 : 384, st = f === 4 ? 2 : f === 5 ? 3 : 1, C = S / st, E = C + 1, V = E + 1, N = V * V;
      const pos = new Float32Array(N * 3), dir = new Float32Array(N * 3), d = new Float32Array(N), w = new Float32Array(N), sk = new Float32Array(N), at = new Float32Array(V);
      for (let x = 0; x <= E; x++) at[x] = x === 0 ? 0 : x === E ? 1 : (x - .5) / C;
      const px = x => clamp((x - 1) * st + (st >> 1), 0, S - 1);
      for (let y = 0; y <= E; y++) for (let x = 0; x <= E; x++) {
        const i = y * V + x, u = 2 * at[x] - 1, v = 1 - 2 * at[y], q = 1 / Math.hypot(1, u, v), z = d[i] = depth(f, px(x), px(y)); w[i] = 1 / (z * q);
        for (let a = 0; a < 3; a++) { const e = FWD[f][a] + RGT[f][a] * u + UP[f][a] * v; dir[i * 3 + a] = e; pos[i * 3 + a] = e * q * z; }
      }
      // 平らな面では 1/奥行き が一直線に変わるので、そこから外れた所だけを段差とみなす
      const cut = (i, s, n, m) => { const j = i + s, a = w[i], b = w[j], q = Math.max(a, b) / Math.min(a, b); if (f === 5 || q < 1.045) return 0; if (q > (f ? 1.28 : 1.18)) return 1; const g = Math.abs(b - a), l = n > 1 ? Math.abs(a - w[i - s]) : 0, r = n < m - 2 ? Math.abs(w[j + s] - b) : 0; return g > 2.6 * Math.max(Math.min(l, r), Math.max(l, r) * .3) + 1e-6 ? 1 : 0; };
      const cx = new Uint8Array(N), cy = new Uint8Array(N);
      for (let y = 0; y <= E; y++) for (let x = 0; x <= E; x++) { const i = y * V + x; if (x < E) cx[i] = cut(i, 1, x, E); if (y < E) cy[i] = cut(i, V, y, E); }
      for (let y = 0; y <= E; y++) for (let x = 0; x <= E; x++) { const i = y * V + x; let m = 1; const c = j => { m = Math.max(m, d[j] / d[i], d[i] / d[j]); }; x < E && c(i + 1); x && c(i - 1); y < E && c(i + V); y && c(i - V); sk[i] = f === 5 ? 0 : smooth(1.18, 1.5, m); }
      const ix = new Uint32Array(E * E * 6); let n = 0; const sh = [];
      for (let y = 0; y < E; y++) for (let x = 0; x < E; x++) {
        const o = y * V + x, l = cy[o], t = cx[o], r = cy[o + 1], b = cx[o + V];
        if (l || t || (r && b)) sh.push(o, o + V, o + 1); else { ix[n++] = o; ix[n++] = o + V; ix[n++] = o + 1; }
        if (r || b || (l && t)) sh.push(o + 1, o + V, o + V + 1); else { ix[n++] = o + 1; ix[n++] = o + V; ix[n++] = o + V + 1; }
      }
      const g = new T.BufferGeometry(), B = (g, n, a, k) => g.setAttribute(n, new T.BufferAttribute(a, k));
      B(g, 'position', pos, 3); B(g, 'ed', sk, 1); g.setIndex(new T.BufferAttribute(ix.slice(0, n), 1));
      const un = { ...this.u, m: { value: tex }, C: { value: new T.Vector4(TILE[f][0]/3, TILE[f][1]/3, TILE[f][2]/3, .5/(TILE[f][2]*img.width/3)) }, F: { value: new V3(...FWD[f]) }, R: { value: new V3(...RGT[f]) }, U: { value: new V3(...UP[f]) }, P: { value: P }, v: { value: 0 } };
      const add = (g, sheet, still) => {
        const M = new T.Mesh(g, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: un,
          vertexShader: sheet ? `uniform float v;attribute float ed;attribute vec3 fp;varying float e,vz;varying vec3 q,fd;void main(){q=position;fd=fp;e=ed;vec4 a=modelViewMatrix*vec4(position,1.),b=modelViewMatrix*vec4(fp,1.);vz=-b.z;gl_Position=projectionMatrix*a;vec4 h=projectionMatrix*b;if(v>0.&&h.w>.05)gl_Position.z=h.z/h.w*gl_Position.w;}`
            : 'attribute float ed;varying float e,vz;varying vec3 q;void main(){q=position;e=ed;vec4 a=modelViewMatrix*vec4(position,1.);vz=-a.z;gl_Position=projectionMatrix*a;}',
          fragmentShader: `uniform sampler2D m;uniform float v;uniform vec3 F,R,U,P;uniform vec4 C;varying float e,vz;varying vec3 q;${sheet ? 'varying vec3 fd;' : ''}${GRADE}
void main(){vec2 u=vec2(dot(q,R),-dot(q,U))/dot(q,F)*.5+.5;${sheet ? 'vec2 u2=vec2(dot(fd,R),-dot(fd,U))/dot(fd,F)*.5+.5;u=mix(u,u2,v);' : ''}u=C.xy+clamp(u,C.w,1.-C.w)*C.z;vec3 c=texture2D(m,u).rgb,w=q+P;float dd=length(w-cameraPosition),sk=${s > 3 ? "0.*" : ""}smoothstep(.0,.05,c.b-c.g)*smoothstep(.12,.3,c.b)*smoothstep(.17,.12,c.g-c.r)*step(.0005,e)*step(.0,q.y);dd=mix(dd,max(dd,110.),sk);
float a=1./max(vz,.05);gl_FragColor=vec4(grade(c,dd,w,1.),v>0.?${sheet ? '-a' : '(gl_FrontFacing?a:-a)'}:1.);}` }));
        M.frustumCulled = false; M.renderOrder = -1; M.layers.set(1); M.userData.still = still; M.visible = !!still; G.add(M);
      };
      add(g, 0);
      // 立ち止まっている間は、見た目が同じで軽い網目を使う
      { const Q = f === 0 ? 192 : f === 5 ? 64 : 96, n2 = Q + 1, p3 = new Float32Array(n2 * n2 * 3), e3 = new Float32Array(n2 * n2), i3 = new Uint32Array(Q * Q * 6); let t = 0;
        for (let y = 0; y <= Q; y++) for (let x = 0; x <= Q; x++) { const j = Math.round(y / Q * E) * V + Math.round(x / Q * E), o = y * n2 + x, u = 2 * x / Q - 1, v = 1 - 2 * y / Q, q = d[j] / Math.hypot(1, u, v); e3[o] = sk[j]; for (let a = 0; a < 3; a++) p3[o * 3 + a] = (FWD[f][a] + RGT[f][a] * u + UP[f][a] * v) * q; if (x < Q && y < Q) { i3[t++] = o; i3[t++] = o + n2; i3[t++] = o + 1; i3[t++] = o + 1; i3[t++] = o + n2; i3[t++] = o + n2 + 1; } }
        const g3 = new T.BufferGeometry(); B(g3, 'position', p3, 3); B(g3, 'ed', e3, 1); g3.setIndex(new T.BufferAttribute(i3, 1)); add(g3, 0, 1); }
      if (sh.length) {
        const m = sh.length, p2 = new Float32Array(m * 3), fp = new Float32Array(m * 3), e2 = new Float32Array(m);
        for (let t = 0; t < m; t += 3) { let k = sh[t]; for (let a = 1; a < 3; a++) if (d[sh[t + a]] > d[k]) k = sh[t + a]; for (let a = 0; a < 3; a++) { const i = sh[t + a]; e2[t + a] = sk[i]; for (let c = 0; c < 3; c++) { p2[(t + a) * 3 + c] = pos[i * 3 + c]; fp[(t + a) * 3 + c] = pos[k * 3 + c]; } } }
        const g2 = new T.BufferGeometry(); B(g2, 'position', p2, 3); B(g2, 'fp', fp, 3); B(g2, 'ed', e2, 1); add(g2, 1);
      }
    }
    G.position.copy(P); G.visible = false; this.scene.add(G);
    const N = { s, n, P, g: G, k };
    // ある方向の、最初に当たる場所までの距離
    N.hit = dir => {
      const ax = Math.abs(dir.x), ay = Math.abs(dir.y), az = Math.abs(dir.z);
      const f = az >= ax && az >= ay ? (dir.z < 0 ? 0 : 2) : ax >= ay ? (dir.x > 0 ? 1 : 3) : (dir.y > 0 ? 4 : 5), S = f ? 192 : 384;
      const F = new V3(...FWD[f]).dot(dir), u = new V3(...RGT[f]).dot(dir) / F, v = new V3(...UP[f]).dot(dir) / F;
      return depth(f, clamp((u + 1) / 2 * S | 0, 0, S - 1), clamp((1 - v) / 2 * S | 0, 0, S - 1));
    };
    N.free = () => { this.scene.remove(G); G.children.forEach(m => { m.geometry.dispose(); m.material.dispose(); }); img.close(); tex.dispose(); this.nodes.delete(k); };
    this.r.initTexture(tex); return N;
  }
  async trim(keep) { for (const [k, p] of [...this.nodes]) { if (keep.includes(k)) continue; const n = await p; if (n !== this.cur && n !== this.nxt && this.want !== k) n.free(); } }
  async setNode(s, n) {
    const N = await this.loadNode(s, n); if (this.cur) this.cur.g.visible = false;
    this.cur = N; this.pos.copy(N.P); this.trim([N.k]); return N;
  }
  prefetch(s, n) { this.want = this.key(s, n); this.fetchNode(s, n).catch(() => {}); this.loadNode(s, n).catch(() => {}); }
  async walk(s, n, dur, step) {
    const N = await this.loadNode(s, n), a = this.pos.clone(); this.nxt = N; let c = 0;
    await this.anim(dur, h => {
      const u = h * .8 + .2 * smooth(0, 1, h); this.mv = smooth(.12, .88, h); this.pos.lerpVectors(a, N.P, u);
      const d = h * Math.PI * 5; this.bob = Math.abs(Math.sin(d)) * .05; this.roll = Math.sin(d) * .008;
      const f = h * 5 | 0; if (f > c) { c = f; step && step(); }
    });
    this.bob = this.roll = 0; const o = this.cur; this.cur = N; this.nxt = null; this.mv = 0; o.g.visible = false; this.trim([N.k]);
  }
  anim(d, f) { return new Promise(done => { let t = 0; const g = dt => { t += dt / d; if (t >= 1) { f(1); this.tick.delete(g); done(); } else f(t); }; this.tick.add(g); }); }
  wait(s) { return this.anim(s, () => {}); }

  // ---- 人物 ----
  load(n) { if (!this.glb.has(n)) { const p = this.loader.loadAsync(`a/${n}.glb`).then(slim); p.catch(() => this.glb.delete(n)); this.glb.set(n, p); } return this.glb.get(n); }
  forget(keep) { for (const [k, p] of [...this.glb]) if (!keep.includes(k)) { this.glb.delete(k); p.then(g => g.scene.traverse(o => { if (o.isMesh) { o.geometry.dispose(); const m = o.material; ['map','normalMap','roughnessMap'].forEach(t => m[t] && m[t].dispose()); m.dispose(); } })); } }
  // 周りの光（街のレンダリング時に保存した6方向の明るさ）を足元の位置で読む
  ambient(s, p, out, gain = 1) {
    const l = this.irr[s]; if (!l) return;
    const u = clamp((p.x - l.x0) / l.dx, 0, l.nx - 1.001), d = clamp((l.z0 - p.z) / l.dz, 0, l.nz - 1.001), f = u | 0, m = d | 0, b = u - f, g = d - m, G = GAIN[s] * gain;
    for (let x = 0; x < 6; x++) {
      const v = [0, 1, 2].map(c => { const a = (i, j) => l.c[((j * l.nx + i) * 6 + x) * 3 + c]; return ((a(f, m) * (1 - b) + a(f + 1, m) * b) * (1 - g) + (a(f, m + 1) * (1 - b) + a(f + 1, m + 1) * b) * g) * G; });
      const A = v[0] * .3 + v[1] * .59 + v[2] * .11; out[x].set(A + (v[0] - A) * .62, A + (v[1] - A) * .62, A + (v[2] - A) * .62);
    }
  }
  patch(root, own, zombie) {
    root.traverse(o => {
      if (!o.isMesh) return; o.frustumCulled = false; if (o.material.isMeshBasicMaterial) return;
      const M = o.material.clone(), nm = M.name || '';
      if (M.transparent && /hair|brow|lash/i.test(nm)) { M.alphaTest = .35; M.transparent = false; M.side = T.DoubleSide; }
      M.envMap = null;
      const real = /^Z_/.test(nm), kind = own.isArm ? 10 : nm === 'gun' ? 9 : /^Z_(op|cloth)/.test(nm) ? 7 : nm === 'Z_eye' ? 8 : real ? 6 : !zombie ? 0 : /^skin/i.test(nm) ? 1 : /^eyes/i.test(nm) ? 2 : /teeth|mouth|tongue|lash|brow/i.test(nm) ? 3 : /hair|cut/i.test(nm) ? 4 : 5;
      if (zombie && nm === 'Skin details') M.opacity = .5;
      M.onBeforeCompile = S => {
        Object.assign(S.uniforms, this.u, { uH: NOH }, own);
        S.vertexShader = S.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO,vW;' + (kind === 10 ? 'attribute float glv;varying float vG;' : ''))
          .replace('#include <project_vertex>', '#include <project_vertex>\n' + (kind === 10 ? 'vG=glv;' : '') + 'vO=position;vW=(modelMatrix*vec4(transformed,1.)).xyz;');
        S.fragmentShader = `varying vec3 vO,vW;${kind === 10 ? 'varying float vG;' : ''}uniform vec3 uA[6];uniform vec4 uZ;uniform vec3 uGlow;uniform vec4 uH[4];${GRADE}
vec3 ambC(vec3 n){vec3 q=n*n;return q.x*(n.x>0.?uA[0]:uA[1])+q.y*(n.y>0.?uA[2]:uA[3])+q.z*(n.z>0.?uA[4]:uA[5]);}
vec3 tmC(vec3 c){c*=.85;c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);return mix(c*12.92,1.055*pow(max(c,vec3(1e-4)),vec3(1./2.4))-.055,step(.0031308,c));}
float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return n3(p)*.55+n3(p*2.1)*.28+n3(p*4.3)*.17;}
` + S.fragmentShader
          .replace('#include <map_fragment>', `#include <map_fragment>
{float dz=uZ.y;if(dz>0.){float k=fb(vO*26.+uZ.w);if(k<dz*1.05)discard;}}
float wet=0.;
${kind === 6 ? `{float w0=1.-sampledDiffuseColor.a;diffuseColor.a=1.;float a=fb(vO*9.+uZ.w),b=fb(vO*31.+uZ.w*2.);diffuseColor.rgb*=.80+.42*b;float g=smoothstep(.66-uZ.z*.10,.74-uZ.z*.10,a)*.75;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.040,.0032,.0026)*(.4+1.1*b),g);wet=max(w0*.9,g*.6);}` : ''}
${kind === 8 ? 'diffuseColor.a=1.;wet=.9;' : ''}
${kind === 9 ? `float gn=fb(vO*38.),gs=smoothstep(.60,.72,fb(vec3(vO.x*190.,vO.y*170.,vO.z*22.))),gl=.5,mt=0.;
#ifdef USE_MAP
gl=diffuseColor.a;mt=step(.55,gl);diffuseColor.a=1.;
#else
diffuseColor.rgb*=.62+.62*gn;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.9+.012,gs*.7);
#endif` : ''}
${kind === 10 ? `float gv=smoothstep(.16,.20,vG);{float a=fb(vO*60.),b=fb(vO*190.),d=fb(vO*24.+5.);vec3 sk=diffuseColor.rgb*(.62+.50*a)*(.82+.34*b);sk=mix(sk,vec3(.050,.032,.020),smoothstep(.52,.70,d)*.62);sk=mix(sk,vec3(.085,.007,.005),smoothstep(.63,.70,fb(vO*31.+11.))*.8);
vec2 wv=abs(fract(vec2(vO.x+vO.y,vO.z-vO.y)*620.)-.5);float cr=smoothstep(.50,.62,fb(vec3(vO.x*70.,vO.y*70.,vO.z*70.)))*.5+b*.5;vec3 gc=vec3(.030,.027,.025)*(.45+1.1*cr)*(.75+.5*max(wv.x,wv.y));gc=mix(gc,vec3(.060,.046,.032),smoothstep(.55,.72,d)*.55);float hm=smoothstep(.20,.24,vG)*smoothstep(.42,.36,vG);gc=mix(gc,gc*1.7+.010,hm);gc*=1.-.7*smoothstep(.03,.0,abs(vG-.40));diffuseColor.rgb=mix(sk,gc,gv);diffuseColor.rgb*=mix(.35,1.,smoothstep(.0,.14,abs(vG-.18)));}` : ''}
${kind === 1 ? `{float a=fb(vO*11.+uZ.w),b=fb(vO*34.+uZ.w*2.),v=1.-smoothstep(.0,.05,abs(fb(vO*17.+3.)-.5));float l=dot(diffuseColor.rgb,vec3(.3,.59,.11));
vec3 z=mix(vec3(.30,.37,.27),vec3(.44,.45,.36),a)*(l*1.7+.10);z=mix(z,vec3(.10,.13,.11)*(l+.35),v*.62);z=mix(z,vec3(.030,.0025,.002),smoothstep(.60-uZ.z*.16,.70-uZ.z*.16,a)*.88);z*=.72+.5*b;diffuseColor.rgb=mix(diffuseColor.rgb,z,uZ.x);}` : ''}
${kind === 2 ? 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.78,.55),uZ.x*.85);' : ''}
${kind === 3 ? 'diffuseColor.rgb*=mix(vec3(1.),vec3(.42,.30,.2),uZ.x);' : ''}
${kind === 4 ? 'diffuseColor.rgb*=mix(1.,.6,uZ.x);' : ''}
${kind === 5 ? `{float a=fb(vO*9.+uZ.w*3.),b=fb(vO*30.);diffuseColor.rgb*=mix(1.,.38+.62*b,uZ.x);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.022,.0018,.0014)*(.5+b),smoothstep(.55-uZ.z*.2,.64-uZ.z*.2,a)*uZ.x*.93);}` : ''}
${kind && kind !== 2 ? `for(int i=0;i<4;i++){if(uH[i].w<=0.)continue;float q=distance(vO,uH[i].xyz)/uH[i].w;q+=(n3(vO*3.2/uH[i].w+float(i)*7.)-.5)*.9;float o=smoothstep(1.9,.9,q);wet=max(wet,o);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.045,.0016,.0012),o*.94);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.012,.009),smoothstep(.85,.6,q)*.8);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.008,.001,.001),smoothstep(.5,.25,q));}` : ''}`)
          .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.16,wet);' + (kind === 9 ? 'roughnessFactor=clamp(roughnessFactor+(gn-.5)*.5-gs*.16,.12,1.);\n#ifdef USE_MAP\nroughnessFactor=mt>.5?mix(.62,.20,(gl-.6)/.4):mix(.98,.42,gl*2.);\n#endif\n' : kind === 10 ? 'roughnessFactor=mix(.78,.50,gv);' : ''))
          .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + (kind === 9 ? '#ifdef USE_MAP\nmetalnessFactor=mt*.88;\n#endif\n' : ''))
          .replace('#include <lights_fragment_begin>', T.ShaderChunk.lights_fragment_begin.replace('getAmbientLightIrradiance( ambientLightColor )', '(PI*ambC(inverseTransformDirection(geometryNormal,viewMatrix)))') + `
{vec3 rw=inverseTransformDirection(reflect(-geometryViewDir,geometryNormal),viewMatrix);float fr=pow(1.-clamp(dot(geometryNormal,geometryViewDir),0.,1.),5.);reflectedLight.indirectSpecular+=ambC(rw)*(material.specularColor+(1.-material.specularColor)*fr*.55)*(1.-material.roughness*.55);}`)
          .replace('#include <tonemapping_fragment>', `{vec3 nn=normalize(vNormal);float rim=pow(1.-abs(nn.z),3.);
gl_FragColor.rgb=grade(tmC(gl_FragColor.rgb),length(vW-cameraPosition),vW,0.);
${kind === 2 ? 'gl_FragColor.rgb+=vec3(.75,.80,.70)*uZ.x*.16;' : kind === 8 ? 'gl_FragColor.rgb+=gl_FragColor.rgb*.25+vec3(.55,.58,.50)*.045;' : ''}
gl_FragColor.rgb+=uGlow*(.25+rim);
}`)
          .replace('#include <colorspace_fragment>', '');
      };
      M.customProgramCacheKey = () => 'pz' + kind; o.material = M;
    });
  }
  async actor(name, opt = {}) {
    const g = await this.load(name), root = skelClone(g.scene), amb = [0,1,2,3,4,5].map(() => new V3(.2,.2,.2));
    const own = { uA: { value: amb }, uZ: { value: new T.Vector4(opt.zombie ? 1 : 0, 0, 0, rnd(50)) }, uGlow: { value: new V3() }, uH: { value: [0,1,2,3].map(() => new T.Vector4(0,0,0,0)) } };
    if (opt.arms) { opt.arms.isArm = 1; root.traverse(o => { if (!o.isSkinnedMesh || o.geometry.attributes.glv) return; const J = o.skeleton.bones.map(b => /Hand$|Hand(Index|Middle|Pinky|Ring|Thumb)1$/.test(b.name) ? 1 : /HandThumb2$/.test(b.name) ? .35 : 0), I = o.geometry.attributes.skinIndex, Wt = o.geometry.attributes.skinWeight, n = I.count, g = new Float32Array(n); for (let i = 0; i < n; i++) g[i] = J[I.getX(i)] * Wt.getX(i) + J[I.getY(i)] * Wt.getY(i) + J[I.getZ(i)] * Wt.getZ(i) + J[I.getW(i)] * Wt.getW(i); o.geometry.setAttribute('glv', new T.BufferAttribute(g, 1)); }); }
    this.patch(root, opt.arms || own, opt.zombie);
    const B = {}; root.traverse(o => { if (o.isBone || /^(Hips|Spine|Head|Left|Right|Neck|Jaw)/.test(o.name)) B[o.name] = o; });
    if (B.Head && !B.HeadTop_End) { root.updateMatrixWorld(true); const e = B.HeadTop_End = new T.Object3D(); e.position.copy(B.Head.worldToLocal(new V3().setFromMatrixPosition(B.Head.matrixWorld).add(new V3(0, .205, 0)))); B.Head.add(e); }
    const pivot = new T.Group(); pivot.add(root); pivot.rotation.order = 'YXZ';
    const a = { name, root: pivot, body: root, B, own, amb, mix: new T.AnimationMixer(root), acts: {}, rot: 0 };
    g.animations.forEach(c => a.acts[c.name] = a.mix.clipAction(c));
    a.play = (n, fade = .25, speed = 1) => { const x = a.acts[n]; if (!x) return; x.timeScale = speed; if (a.now === x) return; x.reset().fadeIn(fade).play(); a.now && a.now.fadeOut(fade); a.now = x; };
    a.borrow = async (from, clip) => { if (a.acts[clip]) return; const h = await this.load(from), c = h.animations.find(c => c.name === clip).clone(); c.tracks = c.tracks.filter(t => t.name.endsWith('.quaternion')); a.acts[clip] = a.mix.clipAction(c); };
    // 影
    this.shT ||= (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), r = x.createRadialGradient(64,64,4,64,64,62); r.addColorStop(0,'rgba(0,0,0,.75)'); r.addColorStop(.45,'rgba(0,0,0,.4)'); r.addColorStop(1,'rgba(0,0,0,0)'); x.fillStyle = r; x.fillRect(0,0,128,128); return new T.CanvasTexture(c); })();
    a.sh = new T.Mesh(new T.PlaneGeometry(1.5, 1.3), new T.MeshBasicMaterial({ map: this.shT, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }));
    a.sh.rotation.x = -Math.PI / 2; this.scene.add(a.sh); this.scene.add(pivot); this.actors.add(a);
    a.relight = p => this.light0 ? this.light0(p || pivot.position, amb, opt.gain || 1) : this.ambient(this.cur ? this.cur.s : 1, p || pivot.position, amb, opt.gain || 1);
    a.free = () => { this.actors.delete(a); this.scene.remove(pivot); this.scene.remove(a.sh); a.sh.geometry.dispose(); a.sh.material.dispose(); root.traverse(o => { if (o.isMesh) o.material.dispose(); if (o.isSkinnedMesh) o.skeleton.dispose(); }); a.dead = 1; };
    return a;
  }
  // 画面上の位置
  project(v, o = {}) {
    const p = _p.copy(v).project(this.cam); o.x = (p.x + 1) / 2 * innerWidth; o.y = (1 - p.y) / 2 * innerHeight;
    _q.copy(v).applyMatrix4(this.cam.matrixWorldInverse); o.d = -_q.z; o.px = innerHeight / 2 / Math.tan(this.cam.fov * Math.PI / 360) / Math.max(.2, o.d); return o;
  }
  ray(x, y) { return new V3(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2, .5).unproject(this.cam).sub(this.cam.position).normalize(); }

  frame(now) {
    const dt = Math.min(.05, (now - this.last) / 1000); this.last = now;
    // 解像度は、下げて本当に速くなる機械でだけ下げる。効かなければ元に戻し、二度と下げない。画面が隠れて止まっていた間は数えない
    const raw = this.fl = (now - (this.pn || now)) / 1000; this.pn = now;
    if (raw > 0 && raw < .2 && !this.nxt && !document.hidden) { this.fs = (this.fs || 0) + raw; if (++this.fc >= 150) { const m = this.fs / this.fc, q = this.quality; let k = q; if (this.was) { if (m > this.was * .92) { k = 1; this.lock = 1; } this.was = 0; } else if (!this.lock && m > .036 && q > .82) { this.was = m; k = Math.max(.82, q * .9); } else if (q < 1 && m < .019) k = Math.min(1, q / .9); if (k !== q) { this.quality = k; this.size(); } this.fc = this.fs = 0; } } else if (this.nxt || raw >= .2) this.fc = this.fs = 0;
    this.step(dt); this.draw();
  }
  step(dt) {
    if (this.paused) return;
    if (this.slowmo > 0) { this.slowmo -= dt; dt *= .28; } const hk = this.u.gHit.value, lo = this.low1 || 0; this.hitT = (this.hitT || 0) * Math.exp(-dt * 2.6); hk.x = this.hitT; hk.y = Math.max(this.hitT * .95, lo * (.52 + .13 * Math.sin(this.time * 5.2) ** 6)); hk.z = lo; hk.w = -this.hitT * .25;
    this.stage && this.stage.step(dt); this.time += dt; const u = this.u; u.gT.value = this.time;
    for (const f of [...this.tick]) f(dt);
    u.gP.value.w *= Math.exp(-dt * 16); this.kick *= Math.exp(-dt * 14); this.knock = (this.knock || 0) * Math.exp(-dt * 6); this.shake *= Math.exp(-dt * 5);
    if (!Number.isFinite(this.tyaw + this.yaw)) this.yaw = this.tyaw = this.gy || 0; if (!Number.isFinite(this.tpitch + this.pitch)) this.pitch = this.tpitch = 0; this.gy = this.tyaw; const k = 1 - Math.exp(-dt * (this.turn || 28)); this.yaw += (this.tyaw - this.yaw) * k; this.pitch += (this.tpitch - this.pitch) * k;
    const c = this.cam, t = this.time, s = this.shake;
    c.position.copy(this.pos); c.position.y += (this.bob || 0) + (this.drop || 0);
    c.rotation.set(this.pitch + Math.sin(t * .9) * .006 + this.kick * .02 + Math.sin(t * 47) * s * .035, this.yaw + Math.sin(t * .53) * .008 + Math.sin(t * 39) * s * .035, (this.roll || 0) + (this.knock || 0) + Math.sin(t * 31) * s * .03 + (this.tilt || 0));
    c.updateMatrixWorld();
    for (const a of this.actors) { a.mix.update(dt); a.pose && a.pose(dt); }
    this.game && this.game(dt); this.vm && this.vm.step(dt);
    this.fx.step(dt); this.flames.forEach(f => f.step(dt));
    const near = this.flames.filter(f => f.m.position.z < this.pos.z + 3).sort((a, b) => b.m.position.z - a.m.position.z);
    u.gFire.value.forEach((v, i) => { const f = near[i]; f ? v.set(f.m.position.x, f.m.position.y + .8, f.m.position.z, f.pow * (.8 + .2 * Math.sin(t * 11 + f.i) * Math.sin(t * 7.3))) : v.w = 0; });
  }
  draw() {
    if (this.stage) return this.stage.draw(this.r); if (!this.cur && !this.flat) return; const r = this.r, c = this.cam, A = this.u.gAim.value;
    const aim = k => A.set(innerWidth / 2 * this.dpr * k, innerHeight / 2 * this.dpr * k, Math.min(innerWidth, innerHeight) * this.dpr * k, (this.torch ?? 1.5) * this.torchK, this.u.gRes.value.set(innerWidth * this.dpr * k, innerHeight * this.dpr * k));
    if (this.flat) { aim(1); r.setRenderTarget(null); r.setClearColor(0, 1); r.clear(); if (this.cur) this.cur.g.visible = false; c.layers.set(0); r.render(this.scene, c); }
    else if (this.nxt && this.mv > 0) {
      const v = smooth(0, .06, Math.min(this.mv, 1 - this.mv)) + 1e-4;
      const one = (n, rt) => { n.g.visible = true; n.g.children.forEach(m => { m.material.uniforms.v.value = v; m.visible = !m.userData.still; }); r.setRenderTarget(rt); r.setClearColor(0, 0); r.clear(); r.render(this.scene, c); n.g.visible = false; n.g.children.forEach(m => { m.material.uniforms.v.value = 0; m.visible = !!m.userData.still; }); };
      aim(this.rk); this.cur.g.visible = false; c.layers.set(1); one(this.cur, this.ra); one(this.nxt, this.rb);
      r.setRenderTarget(null); r.setClearColor(0, 1); r.clear();
      const u = this.comp.material.uniforms; u.a.value = this.ra.texture; u.b.value = this.rb.texture; u.k.value = this.mv; r.render(this.cs, this.oc);
      aim(1); c.layers.set(0); r.render(this.scene, c); c.layers.enable(1);
    } else { aim(1); r.setRenderTarget(null); r.setClearColor(0, 1); r.clear(); c.layers.enable(1); this.cur.g.visible = true; r.render(this.scene, c); }
    if (this.vm && this.vm.on) { r.clearDepth(); aim(1); r.render(this.vm.scene, this.vm.cam); }
  }
  // 燃えている炎
  flame(x, y, z, w = 1.4, h = 2.2) { const f = new Flame(this, x, y, z, w, h); this.flames.push(f); return f; }
  clearFlames() { this.flames.forEach(f => f.free()); this.flames = []; this.u.gFire.value.forEach(v => v.w = 0); }
}
const NOH = { value: [0,1,2,3].map(() => new T.Vector4(0,0,0,0)) };
const _p = new V3(), _q = new V3();
// スマホでは人物の質感画像を小さくして、メモリ不足で落ちるのを防ぐ
function slim(g) {
  if (!matchMedia('(hover:none)').matches) return g; const done = new Set();
  g.scene.traverse(o => { if (!o.isMesh || /^[ZC]_/.test(o.material.name)) return; for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap']) { const t = o.material[k], m = k === 'map' ? 512 : 256; if (!t || !t.image || done.has(t) || t.image.width <= m) continue; done.add(t); const c = document.createElement('canvas'); c.width = m; c.height = Math.round(t.image.height * m / t.image.width); c.getContext('2d').drawImage(t.image, 0, 0, c.width, c.height); t.image.close && t.image.close(); t.source = new T.Source(c); t.needsUpdate = true; } });
  return g;
}

class Flame {
  constructor(W, x, y, z, w, h) {
    this.W = W; this.i = W.flames.length; this.pow = 1.3;
    this.m = new T.Mesh(new T.PlaneGeometry(w, h).translate(0, h / 2, 0), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
      uniforms: { t: W.u.gT, s: { value: rnd(9) } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform float t,s;varying vec2 u;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 p=u;float T=t*1.9+s;float d=n(vec2(p.x*3.5,p.y*2.6-T*1.5))*.6+n(vec2(p.x*8.,p.y*6.-T*2.9))*.4;float x=abs(p.x-.5+ (d-.5)*.34*p.y)*2.;float b=(1.-x*(1.05+p.y*1.1))-p.y*.95+d*.75-.08;b*=smoothstep(0.,.06,p.y+.02);float f=smoothstep(.12,.6,b);vec3 c=mix(vec3(.75,.11,.01),vec3(1.,.55,.10),smoothstep(.2,.55,b));c=mix(c,vec3(1.,.93,.62),smoothstep(.55,.95,b));
float sm=smoothstep(.35,1.,p.y)*smoothstep(1.,.8,p.y)*max(0.,1.-x*1.1)*n(vec2(p.x*4.,p.y*3.-T))*.5;gl_FragColor=vec4(c*f,f*.55+sm*(1.-f));}` }));
    this.m.position.set(x, y, z); this.m.renderOrder = 3; W.scene.add(this.m);
  }
  step(dt) {
    const c = this.W.pos, m = this.m; m.rotation.y = Math.atan2(c.x - m.position.x, c.z - m.position.z);
    
    if (Math.random() < dt * 7) this.W.fx.add(m.position.x + rnd(-.3, .3), m.position.y + rnd(.4, 1.2), m.position.z, rnd(-.3, .3), rnd(.8, 2), rnd(-.3, .3), rnd(1, 2), .035, [1, .5, .12], 1, -.3);
  }
  free() { this.W.scene.remove(this.m); this.m.geometry.dispose(); this.m.material.dispose(); }
}

class Particles {
  constructor(W, N = 700) {
    this.W = W; this.N = N; this.i = 0; this.p = new Float32Array(N * 3); this.c = new Float32Array(N * 4); this.s = new Float32Array(N * 2); this.d = Array.from({ length: N }, () => ({ l: 0 }));
    const g = this.g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(this.p, 3)); g.setAttribute('col', new T.BufferAttribute(this.c, 4)); g.setAttribute('sz', new T.BufferAttribute(this.s, 2));
    this.m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { h: { value: 800 }, ...W.u },
      vertexShader: 'attribute vec4 col;attribute vec2 sz;uniform float h;varying vec4 c;varying float k;void main(){c=col;k=sz.y;vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=min(400.,sz.x*h/max(.2,-v.z));}',
      fragmentShader: GRADE + 'varying vec4 c;varying float k;void main(){vec2 q=gl_PointCoord-.5;float r=length(q)*2.;float a=k>1.5?smoothstep(1.,.0,r)*.5:smoothstep(1.,.55,r);a*=c.a;if(a<.01)discard;float L=k>.5&&k<1.5?1.:min(1.1,gL.x*.5+cone()*gAim.w*.45+gP.w*.4);gl_FragColor=vec4(c.rgb*L*a,k>.5&&k<1.5?0.:a);}' }));
    this.m.frustumCulled = false; this.m.renderOrder = 4; W.scene.add(this.m);
  }
  // kind: 0=液体 1=火花 2=煙
  add(x, y, z, vx, vy, vz, life, size, col, kind = 0, g = 9, grow = 0) { const i = this.i = (this.i + 1) % this.N; this.d[i] = { x, y, z, vx, vy, vz, l: life, L: life, size, col, kind, g, grow }; }
  burst(p, dir, n, col, kind = 0, sp = 3, size = .05) { for (let i = 0; i < n; i++) this.add(p.x, p.y, p.z, dir.x * sp * rnd(.2, 1) + rnd(-1, 1) * sp * .5, dir.y * sp * rnd(.2, 1) + rnd(-.2, 1) * sp * .6, dir.z * sp * rnd(.2, 1) + rnd(-1, 1) * sp * .5, rnd(.25, .8), size * rnd(.4, 1.5), col, kind, kind === 2 ? -.4 : 9, kind === 2 ? 1.4 : 0); }
  step(dt) {
    this.m.material.uniforms.h.value = this.W.r.domElement.height / 2 / Math.tan(this.W.cam.fov * Math.PI / 360);
    for (let i = 0; i < this.N; i++) {
      const d = this.d[i]; if (d.l <= 0) { this.s[i * 2] = 0; this.c[i * 4 + 3] = 0; continue; }
      d.l -= dt; d.vy -= d.g * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; if (d.y < .02 && d.kind === 0) { d.y = .02; d.vx = d.vz = d.vy = 0; } d.size += d.grow * dt;
      this.p.set([d.x, d.y, d.z], i * 3); const a = clamp(d.l / d.L * (d.kind === 2 ? .8 : 2.5), 0, 1); this.c.set([...d.col, a], i * 4); this.s[i * 2] = d.size; this.s[i * 2 + 1] = d.kind;
    }
    for (const k in this.g.attributes) this.g.attributes[k].needsUpdate = true;
  }
}
