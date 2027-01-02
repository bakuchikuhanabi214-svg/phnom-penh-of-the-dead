// 衣装。人物の体に布を重ね、模様は一度だけ画像に焼いて使う。どの人物にも同じ衣装を着せられる
import { T, V3, clamp, smooth, lerp } from './engine.js';
import { COS } from './cos.js';
const K = n => Math.round(n * 2e4), hex = h => { const c = new T.Color(h); return c; };
const Q4 = new T.Quaternion();
// ---- 体の寸法を、立ち姿のまま測る ----
function measure(a) {
  const J = n => a.body.worldToLocal(a.B[n].getWorldPosition(new V3())), R = {}; a.root.updateMatrixWorld(true); const keep = a.root.matrixWorld.clone();
  for (const n of ['Hips', 'Spine1', 'Spine2', 'Neck', 'Head', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightArm', 'RightForeArm', 'RightHand', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'RightUpLeg', 'RightLeg', 'RightFoot', 'LeftEye', 'RightEye']) R[n] = J(n); return R;
}
const G0 = new T.Matrix4(), ax = new V3(), q1 = new V3();
function fieldsOf(R, x, y, z, arm, hand, foot, head) { // ある点が、腕のどこか・脚のどこか・胴の高さのどこか
  const S = x > 0 ? 'Left' : 'Right', A = R[S + 'Arm'], E = R[S + 'ForeArm'], H = R[S + 'Hand']; let at = 0, q = 0;
  q1.set(x, y, z); if (arm > .02) { const u = (P, D) => { ax.subVectors(D, P); return q1.clone().sub(P).dot(ax) / ax.lengthSq(); }; at = u(A, E); if (at > 1) at = 1 + Math.max(0, u(E, H)); const [P, D] = at > 1 ? [E, H] : [A, E]; ax.subVectors(D, P); const l = Math.hypot(ax.x, ax.y) || 1; q = ((x - P.x) * -ax.y + (y - P.y) * ax.x) / l; }
  const hy = R.LeftUpLeg.y, ky = R.LeftLeg.y, fy = R.LeftFoot.y, lt = y > ky ? Math.max(0, (hy - y) / (hy - ky)) : 1 + (ky - y) / (ky - fy), ty = (y - R.Hips.y) / (R.Neck.y - R.Hips.y);
  if (arm <= .5 && lt > .1) { const P = R[S + (lt > 1 ? 'Leg' : 'UpLeg')], D = R[S + (lt > 1 ? 'Foot' : 'Leg')], k = lt > 1 ? lt - 1 : lt; q = x - lerp(P.x, D.x, k); }
  return { at, lt, ty, q };
}
const VS = `attribute vec4 fA,fB;attribute float fQ;varying vec3 P,N;varying vec4 A,B;varying float Q;varying vec2 U;uniform vec2 of;void main(){P=position;N=normal;A=fA;B=fB;Q=fQ;U=uv;gl_Position=vec4(uv*2.-1.+of,0.,1.);}`;
const FS = body => `precision highp float;varying vec3 P,N;varying vec4 A,B;varying float Q;varying vec2 U;uniform sampler2D m,D;uniform float piece,has,hk;uniform vec3 eye,skin;
float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return n2(p)*.5+n2(p*2.1+3.)*.27+n2(p*4.3+7.)*.15+n2(p*9.+1.)*.08;}
float S(float e,float x){return smoothstep(e-.008,e+.008,x);}
float Sw(float e,float x,float w){return smoothstep(e-w,e+w,x);}
float ln(float x,float c,float w){return 1.-smoothstep(w*.75,w*1.1,abs(x-c));}
float disc(vec2 p,float r){return 1.-smoothstep(r*.94,r*1.04,length(p));}
float chk(vec2 p){vec2 f=step(.5,fract(p));return abs(f.x-f.y);}
float seig(vec2 p){p.y*=2.;float r=0.;for(int j=1;j>=0;j--){vec2 q=p;q.y+=float(j);float ro=floor(q.y);q.x+=.5*mod(ro,2.);vec2 f=vec2(fract(q.x)-.5,fract(q.y)+0.);float d=length(vec2(f.x,(q.y-ro)*.5));if(d<.5)r=step(.5,fract(d*5.+.2));}return r;}
vec2 flw(vec2 p,float s,float seed){vec2 i=floor(p*s),f=fract(p*s)-.5;float r=h1(i+seed);f-=(vec2(h1(i+seed+3.),h1(i+seed+9.))-.5)*.35;float a=atan(f.y,f.x)+r*6.,d=length(f),q=.20+.12*r;q*=.72+.28*abs(cos(a*2.5));return vec2(r>.42?1.-smoothstep(q*.9,q,d):0.,1.-smoothstep(q*.25,q*.32,d));}
vec2 sd(){vec3 n=abs(N);return n.x>n.z?vec2(P.z+2.,P.y):vec2(P.x,P.y);}
vec4 deco(){vec2 u=vec2(P.x/.5+.5,(B.w+.35)/1.45);if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)return vec4(0.);bool b=N.z<0.;if(b)u.x=1.-u.x;return texture2D(D,vec2(u.x*.5+(b?.5:0.),u.y));}
void main(){float ar=S(.5,A.x),hd=Sw(.82,A.y,.03),ft=S(.5,A.w),he=piece>.5&&piece<1.5?1.:Sw(.5,B.z,.02),at=B.x,lt=B.y*(1.-ar),ty=B.w;float bd=(1.-ar)*(1.-he),fr=step(0.,N.z);vec3 E=(P-eye)/.12;
vec3 c=vec3(.5);float k=0.;bool tube=piece>1.5&&piece<2.5,slv=piece>2.5;
#define ARM(e) (ar*(1.-Sw(e,at,.012))*(1.-hd))
#define UP(h) (bd*(1.-Sw(h,lt,.012)))
#define LEG(h) (bd*Sw(h,lt,.012)*(1.-ft))
#define PUT(C,a) {float z_=clamp(a,0.,1.);c=mix(c,C,z_);k=max(k,z_);}
#define ON(C,a) c=mix(c,C,clamp(a,0.,1.));
${body}
if(tube||slv||has<.5)k=1.;vec3 o=vec3(.5);float f=1.;
if(has>.5){o=texture2D(m,U).rgb;float l=dot(o,vec3(.3,.59,.11)),b=dot(textureLod(m,U,5.).rgb,vec3(.3,.59,.11));f=clamp(mix(1.,(l+.02)/(b+.02),.38),.55,1.35);}
float w=.90+.10*n2(P.xy*900.+P.z*700.);f*=w*(.86+.28*fb(P.xy*9.+P.z*7.));
gl_FragColor=vec4(mix(o,pow(c,vec3(2.2))*f,k),1.);}`;
let qs, qc; const progs = new Map();
function bake(W, key, body, geo, map, piece, R, skin, deco, size, cape = 0) {
  const r = W.r; qs ||= new T.Scene(); qc ||= new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); let M = progs.get(key);
  if (!M) { M = new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS(body), side: T.DoubleSide, depthTest: false, depthWrite: false, uniforms: { m: { value: null }, D: { value: null }, piece: { value: 0 }, has: { value: 0 }, hk: { value: 0 }, eye: { value: new V3() }, skin: { value: new V3() }, of: { value: new T.Vector2() } } }); progs.set(key, M); }
  const rt = new T.WebGLRenderTarget(size, size, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, colorSpace: T.SRGBColorSpace, depthBuffer: false, anisotropy: 4 }); rt.texture.flipY = false;
  const u = M.uniforms; u.m.value = map || null; u.has.value = map ? 1 : 0; u.D.value = deco || blank(); u.piece.value = piece; u.hk.value = cape; u.eye.value.copy(R.eye); u.skin.value.set(skin.r, skin.g, skin.b);
  const o = new T.Mesh(geo, M); o.frustumCulled = false; qs.add(o); const pt = r.getRenderTarget(), ac = r.autoClear; r.autoClear = false; r.setRenderTarget(rt); r.setClearColor('#555', 1); r.clear();
  // 端の色を少し外へ広げてから、最後に正しい位置で塗る（つなぎ目の線を防ぐ）
  for (const [x, y] of [[3, 0], [-3, 0], [0, 3], [0, -3], [2, 2], [-2, 2], [2, -2], [-2, -2], [1, 0], [-1, 0], [0, 1], [0, -1], [0, 0]]) { u.of.value.set(x * 2 / size, y * 2 / size); r.render(qs, qc); }
  r.setRenderTarget(pt); r.autoClear = ac; r.setClearColor(0, 1); qs.remove(o); return rt;
}
let BL; const blank = () => BL ||= (() => { const t = new T.DataTexture(new Uint8Array(4), 1, 1); t.needsUpdate = true; return t; })();
const decos = new Map(), FONT = '"Shippori Mincho B1","Shippori Mincho","Hiragino Mincho ProN","Noto Serif CJK JP",serif';
function decoOf(c) { if (!c.deco) return null; if (!decos.has(c.id)) { const e = document.createElement('canvas'); e.width = 1024; e.height = 768; const x = e.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 200px ${FONT}`; c.deco(x, FONT); const t = new T.CanvasTexture(e); t.anisotropy = 4; decos.set(c.id, t); } return decos.get(c.id); } // 左半分が前、右半分が背中
// ---- 縫い足す布 ----
const ADD = (g, n, f) => { g.setAttribute(n, new T.BufferAttribute(f, n === 'fQ' ? 1 : n === 'position' || n === 'normal' ? 3 : n === 'uv' ? 2 : 4)); };
function tubeGeo(R, pts, o, BI) { // 胴と脚を包む筒。y0,y1 は脚の長さの単位（0=脚の付け根 1=ひざ 2=足首、負は胴）
  const n = o.n || 48, r = o.rows || 18, Y = t => t <= 0 ? R.LeftUpLeg.y - t * (R.Neck.y - R.LeftUpLeg.y) : t <= 1 ? lerp(R.LeftUpLeg.y, R.LeftLeg.y, t) : lerp(R.LeftLeg.y, R.LeftFoot.y, t - 1), V = [], U = [], I = [], SI = [], SW = [], gap = o.gap || 0, prev = new Float32Array(n + 1);
  for (let j = 0; j <= r; j++) { const t = j / r, l = lerp(o.y0, o.y1, t), y = Y(l), band = pts.filter(p => Math.abs(p[1] - y) < .035), z0 = o.z || 0, fl = (o.w0 ?? .012) + ((o.w1 ?? .05) - (o.w0 ?? .012)) * Math.pow(t, o.pow || 1);
    for (let i = 0; i <= n; i++) { const a = gap + (i / n) * (Math.PI * 2 - gap * 2), dx = Math.sin(a), dz = Math.cos(a); let s = .06; for (const p of band) { const d = p[0] * dx + (p[2] - z0) * dz; if (d > s) s = d; } if (j && !o.free) s = Math.max(s, prev[i] * (o.taper || 1)); prev[i] = s; const w = s + fl + (o.pl || 0) * t * Math.sin(a * (o.pn || 18)) + (o.zig && j === r ? 0 : 0), x = dx * w, z = z0 + dz * w, yy = y - (o.zig ? o.zig * t * (i % 4 < 2 ? 0 : 1) * .03 : 0);
      V.push(x, yy, z); U.push(i / n, 1 - t); const k = clamp((l + .05) / .5, 0, 1) * (o.leg ?? 1), L = smooth(-.13, .13, x), kn = smooth(.75, 1.25, l); let u = l < 0 ? clamp(-l * 1.8, 0, 1) : 0; if (l < -.45) u = 1;
      if (k > 0) { const c = [[L * (1 - kn) * k, 'LeftUpLeg'], [(1 - L) * (1 - kn) * k, 'RightUpLeg'], [L * kn * k, 'LeftLeg'], [(1 - L) * kn * k, 'RightLeg'], [1 - k, 'Hips']].sort((p, q) => q[0] - p[0]).slice(0, 4), m = c.reduce((p, q) => p + q[0], 0); SI.push(...c.map(q => BI[q[1]])); SW.push(...c.map(q => q[0] / m)); }
      else { SI.push(BI.Hips, BI.Spine1, BI.Spine2, 0); const h = clamp((-l - .5) * 2.2, 0, 1) * u; SW.push(1 - u, u - h, h, 0); }
      if (i < n && j < r) { const p = j * (n + 1) + i; I.push(p, p + n + 1, p + 1, p + 1, p + n + 1, p + n + 2); } } }
  return fin(R, V, U, I, SI, SW, 0);
}
function sleeveGeo(R, S, o, BI) { // 腕を通す袖。drop ぶんだけ下へ垂れる
  const n = 20, r = 12, V = [], U = [], I = [], SI = [], SW = [], A = R[S + 'Arm'], E = R[S + 'ForeArm'], H = R[S + 'Hand'];
  for (let j = 0; j <= r; j++) { const t = j / r, at = lerp(Math.min(o.t0, o.d9 ? o.t0 : .10), o.t1, t), [P, D] = at > 1 ? [E, H] : [A, E], k = at > 1 ? at - 1 : at, c = P.clone().lerp(D, k), d = D.clone().sub(P).normalize(), dn = new V3(0, -1, 0).addScaledVector(d, d.y).normalize(), sd = new V3().crossVectors(d, dn), rr = lerp(.058, lerp(o.r0, o.r1, t), smooth(0, .3, t)), dr = lerp(o.d0 || 0, o.d1 || 0, smooth(.04, .42, t));
    for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, q = Math.cos(a), s = Math.sin(a), lo = q > 0 ? 1 : 0, p = c.clone().addScaledVector(sd, s * rr * (lo && dr > .05 ? lerp(1, .55, q) : 1)).addScaledVector(dn, q * rr + lo * dr * Math.min(1, q * 1.6)); V.push(p.x, p.y, p.z); U.push(i / n, 1 - t); const e = smooth(.85, 1.15, at); SI.push(BI[S + 'Arm'], BI[S + 'ForeArm'], 0, 0); SW.push(1 - e, e, 0, 0); if (i < n && j < r) { const b = j * (n + 1) + i; I.push(b, b + 1, b + n + 1, b + 1, b + n + 2, b + n + 1); } } }
  return fin(R, V, U, I, SI, SW, 1);
}
function capeGeo(R, pts, o, BI) { // 背中のマント
  const n = 16, r = 16, V = [], U = [], I = [], SI = [], SW = [], top = R.Neck.y - .01, len = o.len || 1.0; let bz = 0; for (const p of pts) if (Math.abs(p[1] - R.Spine2.y) < .12) bz = Math.min(bz, p[2]);
  for (let j = 0; j <= r; j++) { const t = j / r, y = top - t * len; for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, w = lerp(.17, o.w || .36, Math.pow(t, .6)), x = u * w, z = lerp(R.Neck.z + .015 - (1 - u * u) * .05, bz - .04 - .10 * t, smooth(0, .16, t)) + u * u * lerp(0, .09, smooth(0, .2, t)) + Math.sin(u * 11) * .018 * t; V.push(x, y + (1 - smooth(0, .1, t)) * (-u * u * .03), z); U.push(i / n, 1 - t); const k = smooth(.3, .6, t); SI.push(BI.Spine2, BI.Hips, 0, 0); SW.push(1 - k, k, 0, 0); if (i < n && j < r) { const b = j * (n + 1) + i; I.push(b, b + 1, b + n + 1, b + 1, b + n + 2, b + n + 1); } } }
  return fin(R, V, U, I, SI, SW, 0);
}
function fin(R, V, U, I, SI, SW, arm) { const g = new T.BufferGeometry(), c = V.length / 3, a = new Float32Array(c * 4), b = new Float32Array(c * 4), q = new Float32Array(c); ADD(g, 'position', new Float32Array(V)); ADD(g, 'uv', new Float32Array(U)); g.setIndex(I); g.setAttribute('skinIndex', new T.Uint16BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new T.Float32BufferAttribute(SW, 4)); g.computeVertexNormals();
  for (let i = 0; i < c; i++) { const f = fieldsOf(R, V[i * 3], V[i * 3 + 1], V[i * 3 + 2], arm, 0, 0, 0); a.set([arm, 0, 0, 0], i * 4); b.set([f.at, f.lt, 0, f.ty], i * 4); q[i] = f.q; } ADD(g, 'fA', a); ADD(g, 'fB', b); ADD(g, 'fQ', q); return g; }
// ---- 着せる ----
export function wear(W, a, id, skin = '#c99b7c', big = 0) {
  const c = COS[id]; if (!id || !c) return; a.root.updateMatrixWorld(true); const R = measure(a), sk = new T.Color().setStyle(skin, T.LinearSRGBColorSpace), S = big || !matchMedia('(hover:none)').matches ? 1024 : 512, own = [], meshes = []; a.body.traverse(o => o.isSkinnedMesh && meshes.push(o));
  const all = [], headP = [], body = meshes.find(o => /body/.test(o.material.name)) || meshes[0]; const BI = {}; body.skeleton.bones.forEach((b, i) => BI[b.name] = i);
  const kind = body.skeleton.bones.map(b => /Hand/.test(b.name) ? 2 : /(Left|Right)(ForeArm|Arm)$/.test(b.name) ? 1 : /Foot|Toe/.test(b.name) ? 3 : /Head|Neck|Jaw|Eye/.test(b.name) ? 4 : 0);
  for (const o of meshes) { const g = o.geometry, p = g.attributes.position, J = g.attributes.skinIndex, X = g.attributes.skinWeight, n = p.count, F = o.F = { arm: new Float32Array(n), hand: new Float32Array(n), foot: new Float32Array(n), head: new Float32Array(n) };
    for (let i = 0; i < n; i++) { for (let q = 0; q < 4; q++) { const w = X.getComponent(i, q); if (!w) continue; const k = kind[J.getComponent(i, q)]; if (k === 1 || k === 2) F.arm[i] += w; if (k === 2) F.hand[i] += w; if (k === 3) F.foot[i] += w; if (k === 4) F.head[i] += w; } const v = [p.getX(i), p.getY(i), p.getZ(i)]; if (F.head[i] > .6 && v[1] > R.Neck.y) headP.push(v); else if (F.arm[i] < .3) all.push(v); } }
  R.eye = R.LeftEye.clone().add(R.RightEye).multiplyScalar(.5); R.top = Math.max(...headP.map(p => p[1])); const up = headP.filter(p => p[1] > R.eye.y + .02); R.rx = Math.max(...up.map(p => Math.abs(p[0]))); R.zf = Math.max(...up.map(p => p[2])); R.zb = Math.min(...up.map(p => p[2])); R.face = Math.max(...headP.map(p => p[2])); R.hc = new V3(0, R.eye.y + .03, (R.zf + R.zb) / 2); R.rz = (R.zf - R.zb) / 2; R.pts = all; R.chin = R.eye.y - .115;
  const sect = (y, dx, dz) => { let s = .05; for (const p of all) if (Math.abs(p[1] - y) < .03) { const d = p[0] * dx + p[2] * dz; if (d > s) s = d; } return s; }; R.sect = sect;
  // 体の面を、衣装の厚みだけ外へ出す
  for (const o of meshes) {
    const nm = o.material.name, isH = /head/.test(nm), op = /op$|hair/i.test(nm); if (op && c.nohair || isH && c.nohead) { o.visible = false; continue; }
    const g = o.geometry = o.geometry.clone(), p = g.attributes.position, N = g.attributes.normal, n = p.count, P = new Float32Array(n * 3), F = o.F, A = new Float32Array(n * 4), B = new Float32Array(n * 4), Q = new Float32Array(n), base = new Float32Array(n * 3), id2 = new Map(), key = new Int32Array(n); own.push(g);
    for (let i = 0; i < n; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = K(x) + '_' + K(y) + '_' + K(z); let e = id2.get(k); if (!e) id2.set(k, e = { i: id2.size, n: new V3() }); e.n.x += N.getX(i); e.n.y += N.getY(i); e.n.z += N.getZ(i); key[i] = e.i; base.set([x, y, z], i * 3); }
    const ws = [...id2.values()]; ws.forEach(e => e.n.normalize());
    for (let i = 0; i < n; i++) {
      const x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2], f = fieldsOf(R, x, y, z, F.arm[i], F.hand[i], F.foot[i], F.head[i]), m = ws[key[i]].n, head = isH || op ? 1 : F.head[i]; A.set([F.arm[i], F.hand[i], 0, F.foot[i]], i * 4); B.set([f.at, f.lt, head, f.ty], i * 4); Q[i] = f.q; let t = 0;
      const ar = F.arm[i], sE = c.slv ?? 1.99; if (!isH && !op) { const h = 1 - smooth(.3, .7, F.head[i]), t1 = (c.t ?? .010) * (1 - ar) * h * (1 - smooth((c.hem ?? .3) - .02, (c.hem ?? .3) + .04, f.lt)), t2 = ar * (c.a ?? .009) * (1 - smooth(sE - .04, sE + .02, f.at)) * (1 - F.hand[i]), t3 = (1 - ar) * (c.l ?? .006) * smooth(c.hem ?? .3, (c.hem ?? .3) + .06, f.lt) * (1 - smooth(c.le ?? 1.92, (c.le ?? 1.92) + .05, f.lt)) * (1 - F.foot[i]); t = t1 + t2 + t3; }
      let X = x + m.x * t, Y = y + m.y * t, Z = z + m.z * t; if ((isH || op) && c.hood) { const q = c.hood * (1 - .8 * smooth(.25, .9, m.z)); X += m.x * q; Y += m.y * q; Z += m.z * q; }
      if ((isH || op) && c.hat !== undefined) { const b = R.eye.y + c.hat, q = smooth(b - .02, b + .03, y); if (q > 0) { const e = Math.hypot(x / (R.rx * .9), (z - R.hc.z) / (R.rz * .9)), s = e > .8 ? .8 / e : 1; X = lerp(X, x * s, q); Z = lerp(Z, R.hc.z + (z - R.hc.z) * s, q); Y = Math.min(Y, lerp(Y, b + (y - b) * .7, q)); } }
      if ((isH || op) && c.nohair && z < R.hc.z) { const e = Math.hypot(x / R.rx, (z - R.hc.z) / (R.rz * 1.02)); if (e > 1) { X *= 1 / e; Z = R.hc.z + (Z - R.hc.z) / e; } }
      P.set([X, Y, Z], i * 3); }
    ADD(g, 'position', P); ADD(g, 'fA', A); ADD(g, 'fB', B); ADD(g, 'fQ', Q);
    { const ix = g.index, sum = ws.map(() => new V3()), v = [new V3(), new V3(), new V3()], e1 = new V3(), e2 = new V3(), m = ix ? ix.count : n; for (let i = 0; i < m; i += 3) { const t = [0, 1, 2].map(q => ix ? ix.getX(i + q) : i + q); t.forEach((q, w) => v[w].fromArray(P, q * 3)); e1.subVectors(v[1], v[0]); e2.subVectors(v[2], v[0]); e1.cross(e2); t.forEach(q => sum[key[q]].add(e1)); } const O = new Float32Array(n * 3); sum.forEach(s => s.normalize()); for (let i = 0; i < n; i++) { const s = sum[key[i]]; O.set(s.lengthSq() < .5 ? [N.getX(i), N.getY(i), N.getZ(i)] : [s.x, s.y, s.z], i * 3); } if (!op) ADD(g, 'normal', O); }
    if (op || isH && !c.face) continue;
    const rt = bake(W, c.id, c.f, g, o.material.map, isH ? 1 : 0, R, sk, decoOf(c), S); own.push(rt); o.material.map = rt.texture; if (!isH && o.material.normalScale) o.material.normalScale.multiplyScalar(c.nrm ?? .5); o.material.roughness = Math.max(o.material.roughness, c.rough ?? .8);
  }
  // 縫い足す布
  const sew = (g, piece, cp = 0) => { const rt = bake(W, c.id, c.f, g, null, piece, R, sk, decoOf(c), S / 2, cp), m = new T.SkinnedMesh(g, new T.MeshStandardMaterial({ name: 'cloth', map: rt.texture, roughness: c.rough ?? .85, side: T.DoubleSide })); m.bind(body.skeleton, body.bindMatrix); m.bindMode = body.bindMode; m.frustumCulled = false; body.parent.add(m); m.position.copy(body.position); m.quaternion.copy(body.quaternion); m.scale.copy(body.scale); W.patch(m, a.own); own.push(g, rt); return m; };
  (c.tubes || []).forEach((t, i) => sew(tubeGeo(R, all, t, BI), 2, i)); if (c.sleeve) for (const s of ['Left', 'Right']) sew(sleeveGeo(R, s, c.sleeve, BI), 3); if (c.cape) sew(capeGeo(R, all, c.cape, BI), 2, 9);
  // 帽子や小物。骨に付けて一緒に動かす
  if (c.on) { const put = (bone, o) => { a.body.add(o); o.updateMatrixWorld(true); W.patch(o, a.own); a.B[bone].attach(o); o.traverse(q => { if (q.isMesh) { own.push(q.geometry); q.frustumCulled = false; for (const k of ['map', 'emissiveMap']) { const t = q.material[k]; if (t && !t.userData.keep) own.push(t); } } }); return o; }; c.on(R, put); }
  const fr = a.free; a.free = () => { fr(); own.forEach(q => q.dispose()); }; a.R = R;
}
// 一人称の腕に着ける袖
export function cuff(W, A, id) {
  if (A.cf) { A.cf.forEach(m => { m.parent && m.parent.remove(m); m.geometry.dispose(); m.material.dispose(); m.rt.dispose(); }); A.cf = null; } const c = COS[id]; if (!id || !c || (c.slv ?? 1.9) < 1.3) return; const b = A.b; for (const n in A.rest) b.B[n].quaternion.copy(A.rest[n]); b.root.updateMatrixWorld(true);
  const R = measure(b.a), BI = { LeftArm: 0, LeftForeArm: 1, RightArm: 0, RightForeArm: 1 }; R.eye = new V3(0, 9, 0); A.cf = ['Left', 'Right'].map(s => { const w = c.sleeve, g = sleeveGeo(R, s, { d9: 1, t0: .5, t1: 1.84, r0: .066, r1: w ? Math.min(.066, w.r1) : c.cuff || .050, d0: 0, d1: w ? Math.min(.10, (w.d1 || 0) * .3) : 0 }, BI), rt = bake(W, c.id, c.f, g, null, 3, R, new T.Color('#a87a60'), decoOf(c), 512), m = new T.Mesh(g, new T.MeshStandardMaterial({ name: 'cloth', map: rt.texture, color: '#b8b8b8', roughness: .9, side: T.DoubleSide })); m.rt = rt; m.frustumCulled = false; b.a.body.add(m); W.patch(m, A.own); m.updateMatrixWorld(true); b.B[s + 'ForeArm'].attach(m); return m; });
}
// 人物。m:人物データ s:素の肌の色
export const WHO = [['c_m06', '#c9987a'], ['c_f03', '#d9b08f'], ['c_m10', '#d2a47e'], ['c_f12', '#dcb295'], ['c_m12', '#49332a'], ['c_f07', '#d6a98c'], ['c_m03', '#cf9f84'], ['c_f17', '#dcae90']];
export { COS };
