// 一人称の腕と銃。人物モデルの腕だけを見せ、手首の位置から逆算してひじを曲げる
import { T, V3, clamp, smooth, lerp, rnd } from './engine.js';
import { Body } from './actors.js';
const m = (c, r = .45, k = .6) => new T.MeshStandardMaterial({ name: 'gun', color: c, roughness: r, metalness: k });
const box = (g, M, x, y, z, w, h, d, rx = 0) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), M); o.position.set(x, y, z); o.rotation.x = rx; g.add(o); return o; };
const cyl = (g, M, x, y, z, r, l, n = 14, r2 = r) => { const o = new T.Mesh(new T.CylinderGeometry(r, r2, l, n).rotateX(Math.PI / 2), M); o.position.set(x, y, z); g.add(o); return o; };
// 横から見た形 [z,y] を、角を丸めて厚みをつける
const side = (g, M, pts, w, bev = .003, hole) => { const sh = new T.Shape(pts.map(p => new T.Vector2(p[0], p[1]))); if (hole) sh.holes.push(new T.Path(hole.map(p => new T.Vector2(p[0], p[1])))); const e = new T.ExtrudeGeometry(sh, { depth: w - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelOffset: -bev, bevelSegments: 3, curveSegments: 8 }); e.translate(0, 0, -(w - bev * 2) / 2); e.rotateY(-Math.PI / 2); const o = new T.Mesh(e, M); g.add(o); return o; };
const bar = (g, M, w, h, z0, z1, y, r = .005) => { const a = w / 2, b = h / 2, sh = new T.Shape(); sh.moveTo(-a, -b); sh.lineTo(a, -b); sh.lineTo(a, b - r); sh.quadraticCurveTo(a, b, a - r, b); sh.lineTo(-a + r, b); sh.quadraticCurveTo(-a, b, -a, b - r); sh.closePath(); const e = new T.ExtrudeGeometry(sh, { depth: z1 - z0 - .003, bevelEnabled: true, bevelThickness: .0015, bevelSize: .0012, bevelOffset: -.0012, bevelSegments: 2, curveSegments: 6 }); e.translate(0, y, z0 + .0015); const o = new T.Mesh(e, M); g.add(o); return o; };
function pistol0() { // 原点＝握り。銃口は -z
  const g = new T.Group(), s = m('#1c1d1f', .36, .75), f = m('#141416', .55, .3), k = m('#080809', .85, 0), b = m('#5a5e63', .28, .9), w = m('#2a1a10', .6, 0), sl = new T.Group();
  bar(sl, s, .0255, .030, -.156, .030, .0625); for (const x of [-1, 1]) for (let i = 0; i < 7; i++) box(sl, k, x * .0128, .062, .0245 - i * .0046, .0008, .023, .0019);
  box(sl, b, .0129, .0665, -.052, .0008, .013, .042); box(sl, k, 0, .0795, -.146, .0032, .006, .007); box(sl, k, -.0068, .0800, .021, .0062, .0065, .007); box(sl, k, .0068, .0800, .021, .0062, .0065, .007); for (const x of [-.0068, .0068]) box(sl, m('#7f8a70', .5, 0), x, .0800, .0248, .0022, .0022, .0006); cyl(sl, b, 0, .064, -.1595, .0072, .009); cyl(sl, k, 0, .064, -.1645, .005, .002); g.add(sl); g.slide = sl;
  side(g, f, [[-.148, .047], [-.148, .033], [-.050, .031], [-.047, .012], [-.040, .004], [-.022, .003], [-.014, .010], [-.006, -.046], [.000, -.058], [.040, -.066], [.043, -.058], [.030, .000], [.030, .018], [.040, .034], [.041, .041], [.030, .047]], .024, .0032, [[-.043, .029], [-.042, .014], [-.036, .0085], [-.024, .0085], [-.019, .014], [-.019, .029]]);
  for (const x of [-1, 1]) { side(g, w, [[-.003, .004], [.004, -.050], [.033, -.057], [.026, -.004], [.024, .012], [.004, .014]], .003, .0008).position.x = x * .0130; }
  box(g, k, 0, -.064, .021, .025, .008, .044, .16); box(g, b, 0, .020, -.029, .005, .016, .004, -.25); box(g, k, 0, .056, .0335, .008, .016, .008, -.5); box(g, k, -.0135, .040, .010, .003, .005, .026);
  bar(g, f, .022, .020, -.140, -.076, .022, .004); cyl(g, b, 0, .022, -.143, .0092, .008); const l = new T.Mesh(new T.CircleGeometry(.0078, 16).rotateY(Math.PI), new T.MeshBasicMaterial({ color: '#fff6dc' })); l.position.set(0, .022, -.1474); g.add(l);
  g.muz = new V3(0, .064, -.2); return g;
}
function shotgun0() {
  const g = new T.Group(), s = m('#101113', .38, .7), w = m('#3a2113', .55, 0), k = m('#0d0d0e', .8, 0), p = new T.Group();
  bar(g, s, .036, .052, -.19, .012, .048, .010); cyl(g, s, 0, .062, -.42, .0115, .52); cyl(g, s, 0, .034, -.38, .0125, .42); cyl(g, k, 0, .062, -.682, .009, .006); cyl(g, s, 0, .078, -.67, .003, .008); box(g, k, .0185, .054, -.09, .002, .020, .07);
  cyl(p, w, 0, .034, -.285, .0215, .15, 12); for (let i = 0; i < 6; i++) cyl(p, k, 0, .034, -.345 + i * .022, .0222, .003, 12); g.add(p); g.slide = p; g.pump = 1;
  side(g, w, [[-.012, .024], [-.006, -.046], [.002, -.056], [.036, -.058], [.038, -.046], [.030, .000], [.060, .020], [.262, .012], [.262, -.070], [.250, -.070], [.075, -.012], [.050, .044], [.000, .046]].slice(0, 6).concat([[.030, .024]]), .028, .005); side(g, w, [[.004, .022], [.060, .016], [.262, -.070], [.262, .040], [.070, .056], [.004, .060]], .032, .007); box(g, k, 0, -.015, .266, .034, .114, .010); const tg = new T.Mesh(new T.TorusGeometry(.02, .003, 6, 16, Math.PI).rotateY(Math.PI / 2).rotateX(Math.PI), k); tg.position.set(0, .022, -.03); g.add(tg);
  cyl(g, k, 0, .034, -.60, .013, .05); const l = new T.Mesh(new T.CircleGeometry(.010, 16).rotateY(Math.PI), new T.MeshBasicMaterial({ color: '#fff6dc' })); l.position.set(0, .034, -.6262); g.add(l); g.muz = new V3(0, .062, -.74); return g;
}
function rifle0() { // 木製の握りと弾倉が曲がった突撃銃
  const g = new T.Group(), s = m('#141517', .42, .7), w = m('#4a2614', .5, 0), k = m('#0b0b0c', .8, .1), b = m('#4a4d52', .3, .9), bolt = new T.Group(), mg = new T.Group();
  bar(g, s, .034, .046, -.205, .062, .046, .004); { const c = new T.Mesh(new T.CylinderGeometry(.0165, .0165, .235, 16, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2), s); c.position.set(0, .068, -.062); g.add(c); for (let i = 0; i < 6; i++) { const r = new T.Mesh(new T.TorusGeometry(.0168, .0012, 5, 14, Math.PI), s); r.position.set(0, .068, -.15 + i * .035); g.add(r); } }
  side(g, w, [[-.215, .068], [-.215, .026], [-.30, .020], [-.415, .027], [-.415, .066]], .044, .008); bar(g, w, .032, .026, -.40, -.225, .088, .011); for (let i = 0; i < 4; i++) box(g, k, 0, .046, -.255 - i * .035, .0455, .006, .018);
  cyl(g, s, 0, .052, -.53, .0082, .28); cyl(g, s, 0, .086, -.435, .0085, .06); box(g, s, 0, .068, -.455, .018, .046, .028, .35); box(g, s, 0, .072, -.622, .010, .052, .020); cyl(g, s, 0, .105, -.622, .0022, .018).rotation.x = Math.PI / 2; for (const x of [-1, 1]) box(g, s, x * .008, .104, -.622, .002, .022, .012); cyl(g, k, 0, .052, -.690, .0115, .050); box(g, s, 0, .094, -.205, .020, .012, .050, .1); box(g, k, 0, .101, -.186, .016, .010, .004);
  box(bolt, b, .024, .058, -.075, .018, .010, .012); box(bolt, b, .0175, .058, -.045, .003, .016, .07); g.add(bolt); g.slide = bolt; box(g, k, .0178, .046, -.045, .002, .010, .075); box(g, s, .0185, .040, .010, .003, .014, .075, -.12);
  side(mg, s, [[-.128, .028], [-.140, -.030], [-.168, -.092], [-.205, -.148], [-.152, -.172], [-.112, -.108], [-.086, -.036], [-.078, .028]], .026, .004); for (let i = 0; i < 4; i++) box(mg, k, 0, -.022 - i * .034, -.116 - i * .016, .0272, .003, .05, .28 + i * .1); g.add(mg); g.mg = mg;
  side(g, w, [[-.004, .026], [.002, -.044], [.010, -.066], [.040, -.070], [.042, -.058], [.032, .000], [.034, .026]], .028, .006); side(g, w, [[.058, .066], [.058, .028], [.150, .018], [.300, -.060], [.312, -.058], [.316, .052], [.306, .056]], .034, .007); box(g, k, 0, -.002, .317, .035, .114, .006);
  { const t = new T.Mesh(new T.TorusGeometry(.021, .0028, 6, 16, Math.PI).rotateY(Math.PI / 2).rotateX(Math.PI), k); t.position.set(0, .022, -.028); g.add(t); box(g, b, 0, .014, -.026, .005, .018, .004, -.25); }
  cyl(g, k, .026, .044, -.36, .012, .07); const l = new T.Mesh(new T.CircleGeometry(.0095, 16).rotateY(Math.PI), new T.MeshBasicMaterial({ color: '#fff6dc' })); l.position.set(.026, .044, -.3962); g.add(l); g.muz = new V3(0, .052, -.76); return g;
}
function lmg0() { // 弾帯の機関銃
  const g = new T.Group(), s = m('#17191a', .42, .7), k = m('#0b0b0c', .8, .1), b = m('#8a6a2c', .32, .8), o = m('#2a3020', .7, .1), bolt = new T.Group();
  bar(g, s, .046, .070, -.225, .110, .050, .005); bar(g, s, .050, .016, -.21, .07, .092, .004); cyl(g, s, 0, .056, -.50, .0115, .52); for (let i = 0; i < 9; i++) cyl(g, k, 0, .056, -.27 - i * .030, .0185, .010); cyl(g, k, 0, .056, -.775, .0145, .055); box(g, s, 0, .086, -.64, .008, .040, .016); cyl(g, s, 0, .022, -.44, .0085, .26);
  for (const x of [-1, 1]) { const l = cyl(g, s, x * .016, .020, -.60, .005, .26); l.rotation.y = x * .03; } box(g, k, 0, .122, -.13, .014, .014, .13); box(g, s, 0, .108, -.075, .010, .030, .012); box(g, s, 0, .108, -.185, .010, .030, .012); bar(g, k, .050, .030, -.40, -.235, .018, .010);
  box(g, o, -.052, -.002, -.125, .046, .074, .090); box(g, k, -.052, .037, -.125, .048, .005, .092); for (let i = 0; i < 6; i++) { const c = cyl(g, b, -.046 + i * .0052, .044 + Math.sin(i * .5) * .008, -.125, .0032, .040, 8); c.rotation.y = .06; } box(bolt, s, .031, .050, -.03, .016, .012, .014); g.add(bolt); g.slide = bolt;
  side(g, k, [[-.004, .018], [.002, -.044], [.010, -.066], [.040, -.070], [.042, -.058], [.034, .000], [.036, .018]], .030, .006); side(g, k, [[.105, .080], [.105, .022], [.170, .004], [.300, -.052], [.318, -.050], [.322, .070], [.306, .076]], .040, .008); { const t = new T.Mesh(new T.TorusGeometry(.021, .0028, 6, 16, Math.PI).rotateY(Math.PI / 2).rotateX(Math.PI), k); t.position.set(0, .014, -.028); g.add(t); }
  cyl(g, k, .034, .040, -.30, .012, .07); const l = new T.Mesh(new T.CircleGeometry(.0095, 16).rotateY(Math.PI), new T.MeshBasicMaterial({ color: '#fff6dc' })); l.position.set(.034, .040, -.3362); g.add(l); g.scale.setScalar(.86); g.muz = new V3(0, .056, -.83); return g;
}
function launcher0() { // 肩にかつぐ擲弾筒
  const g = new T.Group(), s = m('#20241a', .5, .45), w = m('#4a2614', .55, 0), k = m('#0c0c0d', .8, .1), o = m('#39421f', .55, .25), h = new T.Group();
  cyl(g, s, 0, .062, -.16, .0205, .86, 18); cyl(g, w, 0, .062, -.13, .0285, .27, 16); for (const z of [-.262, .002]) cyl(g, k, 0, .062, z, .0300, .014, 16); cyl(g, s, 0, .062, .30, .036, .10, 16, .0205); cyl(g, k, 0, .062, -.582, .0235, .022, 16);
  cyl(h, o, 0, .062, -.655, .030, .10, 18, .013); cyl(h, o, 0, .062, -.735, .0385, .06, 18, .030); cyl(h, o, 0, .062, -.815, .010, .10, 18, .0385); cyl(h, m('#8c8f90', .3, .9), 0, .062, -.875, .005, .03, 10); cyl(h, m('#b89a2a', .5, .2), 0, .062, -.768, .0392, .008, 18); g.add(h); g.head = h; g.slide = new T.Group(); g.add(g.slide);
  side(g, w, [[-.004, .040], [.002, -.044], [.010, -.066], [.040, -.070], [.042, -.058], [.032, .000], [.034, .040]], .028, .006); side(g, w, [[-.215, .040], [-.205, -.012], [-.240, -.014], [-.250, .040]], .026, .005); box(g, k, 0, .036, -.01, .020, .024, .09); box(g, s, 0, .108, -.20, .008, .054, .010); box(g, s, 0, .104, -.40, .008, .046, .010); { const t = new T.Mesh(new T.TorusGeometry(.021, .0028, 6, 16, Math.PI).rotateY(Math.PI / 2).rotateX(Math.PI), k); t.position.set(0, .022, -.028); g.add(t); }
  cyl(g, k, .036, .044, -.33, .012, .07); const l = new T.Mesh(new T.CircleGeometry(.0095, 16).rotateY(Math.PI), new T.MeshBasicMaterial({ color: '#fff6dc' })); l.position.set(.036, .044, -.3662); g.add(l); g.muz = new V3(0, .062, -.66); return g;
}
// 焼いた質感つきの銃に着せ替える。読み込みが終わるまでは簡単な形のまま動く
let GB = null; const wait = [];
const loadGuns = () => GB ||= Promise.all([fetch('a/gun.bin').then(r => r.arrayBuffer()), fetch('a/gun.webp').then(r => r.blob()).then(b => createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }))]).then(([b, im]) => {
  let s = im; if (matchMedia('(hover:none)').matches) { const c = document.createElement('canvas'); c.width = 1536; c.height = 1024; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, 1536, 1024); s = im.width; const D = x.getImageData(0, 0, 1536, 1024); s = new ImageData(D.data, 1536, 1024); }
  const t = new T.Texture(s); t.flipY = false; t.premultiplyAlpha = false; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; const n = new DataView(b).getUint32(0, true), o = 4 + n, H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), P = {};
  for (const h of H) { const g = new T.BufferGeometry(), q = new Int16Array(b.slice(o + h.p, o + h.p + h.v * 6)), p = new Float32Array(h.v * 3); for (let i = 0; i < p.length; i++) p[i] = q[i] / 30000; g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(b, o + h.n, h.v * 3), 3, true)); g.setAttribute('uv', new T.BufferAttribute(new Uint16Array(b.slice(o + h.u, o + h.u + h.v * 4)), 2, true)); g.setIndex(new T.BufferAttribute(new Uint16Array(b.slice(o + h.x, o + h.x + h.i * 2)), 1)); (P[h.g] ||= {})[h.k] = g; }
  return { P, M: new T.MeshStandardMaterial({ name: 'gun', color: '#cfcfcf', map: t, roughness: .5, metalness: .5 }) }; }).catch(e => { GB = null; throw e; });
const dress = (g, n) => { g.gn = n; loadGuns().then(({ P, M }) => { if (!P[n]) return; const old = []; g.traverse(o => { if (o.isMesh && o.material.name === 'gun') old.push(o); }); old.forEach(o => { o.parent.remove(o); o.geometry.dispose(); }); for (const k in P[n]) { const o = new T.Mesh(P[n][k], M); (k === 'g' ? g : g[k] || g).add(o); } for (const q of new Set([g, g.slide, g.mg, g.head])) q && q.dressed && q.dressed(); }).catch(() => {}); return g; };
const pistol = () => dress(pistol0(), 'pistol'), shotgun = () => dress(shotgun0(), 'shotgun'), rifle = () => dress(rifle0(), 'ak'), lmg = () => dress(lmg0(), 'lmg'), launcher = () => dress(launcher0(), 'rpg');
export { launcher, loadGuns };
const Q = new T.Quaternion(), IQ = new T.Quaternion();
export { rifle };
export class Arms {
  constructor(W) {
    this.W = W; this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(52, 1, .02, 10); this.t = this.kick = this.rl = this.pump = this.fl = 0; this.on = false; this.lag = { x: 0, y: 0 }; this.ly = W.yaw; this.lp = W.pitch; this.drop = 1;
    this.amb = [0,1,2,3,4,5].map(() => new V3(.2, .2, .2));
    this.own = { uA: { value: this.amb }, uZ: { value: new T.Vector4() }, uGlow: { value: new V3() }, gFire: { value: [new T.Vector4(0,0,0,0), new T.Vector4(0,0,0,0)] }, gFog: { value: new V3() }, gAim: { value: new T.Vector4() }, gL: { value: new T.Vector4(.3, 0, 1, 1) } };
    this.guns = [pistol(), shotgun(), rifle(), lmg(), launcher()]; this.guns.forEach((g, i) => { W.patch(g, this.own, false); g.dressed = () => W.patch(g, this.own, false); g.visible = !i; this.scene.add(g); });
    this.flash = new T.Mesh(new T.PlaneGeometry(.34, .34), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { k: { value: 0 }, s: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec2 u;uniform float k,s;void main(){float r=length(u)*2.,a=atan(u.y,u.x)+s;float st=.45+.55*pow(abs(cos(a*2.5)),5.);float f=exp(-r*r*26.)*1.6+smoothstep(st,0.,r)*.75;gl_FragColor=vec4(mix(vec3(1.,.42,.08),vec3(1.,.93,.75),smoothstep(.1,.8,f))*f*k,1.);}' })); this.scene.add(this.flash);
  }
  async load() {
    if (this.b) return; const W = this.W, a = await W.actor('arms', { arms: this.own }); W.scene.remove(a.root); W.scene.remove(a.sh); W.actors.delete(a);
    a.root.traverse(o => { if (!o.isMesh) return; const n = o.material.name; o.visible = n === 'Skin' || n === 'Outfit' || n === 'C_body'; if (n === 'C_body') { o.material.color.multiplyScalar(.72); o.material.roughness = .9; } if (n === 'Skin') { o.material.color.multiplyScalar(.8); o.material.roughness = 1; } if (n === 'Outfit') o.material.color.multiplyScalar(.45); });
    const b = this.b = new Body(W, a); a.mix.stopAllAction(); a.root.rotation.y = Math.PI; a.root.position.set(0, -1.50, -.04); this.scene.add(a.root); a.B.Neck.scale.setScalar(.001); for (const n of ['LeftUpLeg', 'RightUpLeg']) a.B[n].scale.setScalar(.001);
    this.rest = {}; for (const n in a.B) this.rest[n] = a.B[n].quaternion.clone(); a.root.updateMatrixWorld(true);
    const d = (p, q) => b.at(p, new V3()).distanceTo(b.at(q, new V3())); this.L1 = d('RightArm', 'RightForeArm'); this.L2 = d('RightForeArm', 'RightHand');
  }
  ik(S, tx, ty, tz, px, py) { // S:'Right'|'Left' 手首をカメラ座標へ
    const b = this.b, a = b.at(S + 'Arm', new V3()), t = new V3(tx, ty, tz), d = t.clone().sub(a); let l = d.length(); const mx = (this.L1 + this.L2) * .995; if (l > mx) { t.copy(a).addScaledVector(d, mx / l); l = mx; }
    d.normalize(); const c = (this.L1 ** 2 + l * l - this.L2 ** 2) / (2 * l), h = Math.sqrt(Math.max(0, this.L1 ** 2 - c * c)), p = new V3(px, py, .1); p.addScaledVector(d, -p.dot(d)).normalize(); const e = a.clone().addScaledVector(d, c).addScaledVector(p, h);
    const D = (n, k, u, v) => { const w = v.clone().sub(u); w.applyQuaternion(IQ.copy(b.root.quaternion).invert()); b.aim(n, k, w.x, w.y, w.z); b.B[n].updateWorldMatrix(false, true); }; // 体は逆を向いている
    D(S + 'Arm', S + 'ForeArm', a, e); D(S + 'ForeArm', S + 'Hand', b.at(S + 'ForeArm', new V3()), t);
  }
  dir(n, k, x, y, z, w = 1) { const v = new V3(x, y, z).applyQuaternion(IQ.copy(this.b.root.quaternion).invert()); this.b.aim(n, k, v.x, v.y, v.z, w); this.b.B[n].updateWorldMatrix(false, true); }
  roll(n, k, ang) { const b = this.b, a = b.at(n, new V3()), c = b.at(k, new V3()).sub(a).normalize(), o = b.B[n], P = new T.Quaternion(); o.parent.getWorldQuaternion(P); Q.setFromAxisAngle(c, ang); o.quaternion.premultiply(P).premultiply(Q).premultiply(P.invert()); o.updateWorldMatrix(false, true); }
  shot(sg) { this.kick = this.rf ? Math.min(1.7, this.kick + .75) : sg ? 1.7 : 1; this.fl = 1; this.flash.material.uniforms.s.value = rnd(6); if (sg) this.pump = 1; else this.sl = 1; }
  step(dt) {
    if (!this.b || !this.on) return; const W = this.W, b = this.b, rf = this.rf, sg = this.sg || rf, g = this.guns[rf ? this.wp || 2 : sg ? 1 : 0]; this.guns.forEach(x => x.visible = x === g); this.t += dt;
    this.kick *= Math.exp(-dt * 13); this.fl *= Math.exp(-dt * 34); this.sl = (this.sl || 0) * Math.exp(-dt * 22); this.pump = Math.max(0, this.pump - dt * 1.7);
    const dy = W.yaw - this.ly, dp = W.pitch - this.lp; this.ly = W.yaw; this.lp = W.pitch; const e = Math.exp(-dt * 9); this.lag.x = clamp((this.lag.x + dy * .35) * e, -.09, .09); this.lag.y = clamp((this.lag.y - dp * .35) * e, -.07, .07);
    const S = Math.sin, t = this.t, wk = W.nxt ? 1 : 0; this.wk = lerp(this.wk || 0, wk, 1 - Math.exp(-dt * 6)); this.drop = lerp(this.drop, this.away ? 1 : 0, 1 - Math.exp(-dt * 8));
    const r = this.rl > 0 ? S(clamp(this.rl, 0, 1) * Math.PI) : 0, k = this.kick, w = this.wk, narrow = this.cam.aspect < 1 ? 1 : 0;
    const x = lerp(.105, .066, narrow) + this.lag.x + S(t * 8.2) * .008 * w, y = -.166 + this.lag.y + S(t * 1.4) * .0025 - Math.abs(S(t * 8.2)) * .010 * w - r * .085 - this.drop * .34 + k * .010, z = -.50 + k * (rf ? .022 : .045) + (sg ? rf ? .15 : .09 : 0), sy = sg ? .052 : 0;
    g.position.set(x + sy * .35, y - sy, z); g.rotation.set(k * (rf ? .035 : .13) + r * (rf ? .30 : .55) - this.drop * .6 + this.lag.y, this.lag.x * 1.4 + .035, -this.lag.x * 1.6 + r * .55 + S(t * 8.2) * .012 * w); g.slide.position.z = rf ? this.sl * .06 : sg ? S(clamp(this.pump, 0, 1) * Math.PI) * .085 : this.sl * .03; g.updateMatrixWorld(true);
    for (const n in this.rest) b.B[n].quaternion.copy(this.rest[n]); if (g.mg) { const q = smooth(.12, .34, this.rl) * smooth(.80, .58, this.rl); g.mg.position.set(-.02 * q, -.30 * q, .05 * q); g.mg.rotation.x = -.5 * q; } b.root.rotation.y = Math.PI - (sg ? .72 : 0); b.root.position.z = sg ? -.13 : -.04; b.root.position.y = sg ? -1.55 : -1.50; b.root.updateMatrixWorld(true);
    const P = (a, c, d) => new V3(a, c, d).applyMatrix4(g.matrixWorld), dirG = (a, c, d) => new V3(a, c, d).applyQuaternion(g.quaternion);
    // 手首を置き、手のひらの面（手首→中指の付け根 f、小指→人差し指 u）を合わせてから指を曲げる
    const hand = (SD, h, off) => {
      const p = P(...h.p); if (off) p.add(off); this.ik(SD, p.x, p.y, p.z, SD === 'Right' ? .75 : -.75, -1); const at = n => b.at(SD + 'Hand' + n, new V3()), o = b.B[SD + 'Hand'], c0 = at('');
      const fr = (F, U) => { const z = F.clone().normalize(), x = U.clone().addScaledVector(z, -U.dot(z)).normalize(); return new T.Matrix4().makeBasis(x, new V3().crossVectors(z, x), z); };
      const A = fr(at('Middle1').sub(c0), at('Index1').sub(at('Pinky1'))), B = fr(dirG(...h.f), dirG(...h.u)); Q.setFromRotationMatrix(B.multiply(A.transpose())); const pq = new T.Quaternion(); o.parent.getWorldQuaternion(pq); o.quaternion.premultiply(pq).premultiply(Q).premultiply(pq.invert()); o.updateWorldMatrix(false, true);
      for (const [n, c] of Object.entries(h.c)) c.forEach((v, i) => { const q = dirG(...v); this.dir(`${SD}Hand${n}${i + 1}`, `${SD}Hand${n}${i + 2}`, q.x, q.y, q.z); });
    };
    const G = this.G; hand('Right', G.r);
    if (rf) { const q = smooth(.05, .22, this.rl) * smooth(.98, .80, this.rl), d = smooth(.22, .36, this.rl) * smooth(.80, .60, this.rl); hand('Left', G.s, dirG(lerp(0, .015, q), lerp(.016, -.085 - .28 * d, q), lerp(-.075, .10 + .05 * d, q))); } else if (sg) hand('Left', G.s, dirG(0, 0, g.slide.position.z)); else { const m2 = smooth(.1, .4, this.rl) * smooth(.95, .7, this.rl); hand('Left', G.l, new V3(-.05 * m2, -.2 * m2, .06 * m2)); }
    this.flash.position.copy(P(g.muz.x, g.muz.y, g.muz.z)); this.flash.scale.setScalar(rf ? 1.15 + .4 * Math.random() : this.sg ? 1.7 : 1); this.flash.material.uniforms.k.value = this.fl; this.flash.visible = this.fl > .03;
    if ((this.lt = (this.lt || 0) - dt) < 0) { this.lt = .15; if (W.cur || W.light0) { W.light0 ? W.light0(W.pos, this.amb, .8) : W.ambient(W.cur.s, W.pos, this.amb, .8); this.amb.forEach(a => a.multiplyScalar(W.light0 ? .62 : 1).addScalar(W.light0 ? .09 : .16)); } }
    const A = W.u.gAim.value; this.own.gL.value.x = W.u.gL.value.x * 1.3 + .12; this.own.gAim.value.set(A.x, A.y - A.z * .25, A.z, A.w * .42);
    const as = innerWidth / innerHeight; if (this.cam.aspect !== as) { this.cam.aspect = as; this.cam.fov = as < 1 ? 58 : 46; this.cam.updateProjectionMatrix(); } this.cam.updateMatrixWorld();
  }
  // 手の形（銃の座標：x右 y上 z手前）p:手首 f:手首→中指の付け根 u:小指→人差し指 c:指の各節の向き
  G = {
    r: { p: [.011, -.026, .094], f: [.17, .16, -.97], u: [0, 1, .16], c: { Index: [[-.10, .12, -1], [-.45, .0, -.9], [-.9, 0, -.45]], Middle: [[-.55, 0, -.84], [-1, 0, .10], [-.35, 0, .94]], Ring: [[-.55, 0, -.84], [-1, 0, .12], [-.35, 0, .94]], Pinky: [[-.55, 0, -.84], [-1, 0, .16], [-.35, 0, .94]], Thumb: [[-.62, .42, -.66], [-.22, .12, -.97], [.02, .0, -1]] } },
    l: { p: [-.040, -.046, .068], f: [.12, .24, -.96], u: [.10, 1, .22], c: { Index: [[.62, .02, -.78], [1, .02, .02], [.55, 0, .84]], Middle: [[.62, 0, -.78], [1, 0, .04], [.5, 0, .86]], Ring: [[.62, 0, -.78], [1, 0, .06], [.5, 0, .86]], Pinky: [[.62, 0, -.78], [1, 0, .08], [.45, 0, .9]], Thumb: [[.30, .62, -.72], [.10, .22, -.97], [.0, .04, -1]] } },
    s: { p: [-.058, -.026, -.222], f: [.72, .12, -.68], u: [-.68, .1, -.72], c: { Index: [[.55, .75, -.36], [-.25, .97, -.05], [-.85, .5, 0]], Middle: [[.55, .8, -.24], [-.25, .97, 0], [-.85, .5, 0]], Ring: [[.55, .82, -.14], [-.25, .97, 0], [-.85, .5, 0]], Pinky: [[.5, .85, -.05], [-.25, .97, 0], [-.85, .5, 0]], Thumb: [[-.30, .72, -.62], [.05, .8, -.6], [.35, .75, -.55]] } },
  };
}
