// 血・傷・欠損。対象はゾンビだけ
import { T, V3, clamp, rnd } from './engine.js';
export const BLOOD = [.30, .012, .010], DARK = [.13, .006, .005];
const _a = new V3(), _b = new V3();
function splatTex(kind) { // 0:飛び散り 1:血だまり
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.translate(128, 128); x.fillStyle = '#fff';
  const blob = (px, py, r, j) => { x.beginPath(); const p = rnd(9); for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.2832, q = r * (1 + j * (Math.sin(a * 3 + p) * .5 + Math.sin(a * 7 + p * 2) * .3 + Math.sin(a * 13 + p) * .2)); x.lineTo(px + Math.cos(a) * q, py + Math.sin(a) * q); } x.fill(); };
  if (kind) { blob(0, 0, 84, .2); for (let i = 0; i < 9; i++) { const a = rnd(6.3); blob(Math.cos(a) * 82, Math.sin(a) * 82, rnd(6, 22), .25); } }
  else { blob(0, 0, 30, .5); for (let i = 0; i < 70; i++) { const a = rnd(6.3), d = 22 + Math.pow(Math.random(), .7) * 92, r = rnd(1, 9) * (1 - d / 150); x.save(); x.rotate(a); x.scale(rnd(1, 3.4), 1); blob(d / 2, 0, r, .2); x.restore(); } x.fillRect(-3, 10, 4, 88); x.fillRect(12, 6, 3, 60); x.fillRect(-15, 4, 3, 46); }
  const t = new T.CanvasTexture(c); return t;
}
export class Gore {
  constructor(W) { this.W = W; this.tex = [0, 0, 0, 1, 1].map(splatTex); this.dec = []; this.geo = new T.PlaneGeometry(1, 1); this.chunk = [0, 1, 2].map(() => { const g = new T.IcosahedronGeometry(1, 1), p = g.attributes.position, m = {}; for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(2)).join(); m[k] ||= rnd(.55, 1.25); p.setXYZ(i, p.getX(i) * m[k], p.getY(i) * m[k] * .7, p.getZ(i) * m[k]); } g.computeVertexNormals(); return g; }); }
  mat(tex, c = '#1c0202', r = .18) { return new T.MeshStandardMaterial({ color: c, roughness: r, alphaMap: tex || null, transparent: !!tex, depthWrite: !tex, polygonOffset: !!tex, polygonOffsetFactor: -5, polygonOffsetUnits: -10 }); }
  own(p) { const amb = [0,1,2,3,4,5].map(() => new V3(.3, .3, .3)); this.W.light0 ? this.W.light0(p, amb, .9) : this.W.ambient(this.W.cur.s, p, amb, .9); return { uA: { value: amb }, uZ: { value: new T.Vector4() }, uGlow: { value: new V3() } }; }
  decal(p, n, size, kind, grow) {
    const W = this.W, g = new T.Group(), m = new T.Mesh(this.geo, this.mat(this.tex[kind ? 3 + (rnd(2) | 0) : rnd(3) | 0])); g.add(m); W.patch(g, this.own(p), false); m.renderOrder = 1; m.scale.set(size, size * rnd(.8, 1.2), 1);
    g.position.copy(p).addScaledVector(n, .015); g.lookAt(_a.copy(g.position).add(n)); if (kind) m.rotation.z = rnd(6.3); W.scene.add(g);
    const d = { g, m }; this.dec.push(d); if (this.dec.length > 26) this.kill(this.dec.shift()); if (grow) { m.scale.setScalar(.05); W.anim(grow, t => { const k = size * (1 - (1 - t) ** 2.2); m.scale.set(k, k, 1); }); } return d;
  }
  kill(d) { this.W.scene.remove(d.g); d.m.material.dispose(); }
  clear() { this.dec.forEach(d => this.kill(d)); this.dec = []; }
  // 後ろの壁や地面に飛び散る
  wall(from, dir, max = 4.5) {
    const W = this.W, P = W.pos, N = W.cur; if (!N || W.flat) return; const d = _a.copy(from).sub(P), l = d.length(); d.normalize(); const h = N.hit(d); if (h > l + max || h < l * .8) return;
    const at = u => P.clone().addScaledVector(u, N.hit(u)), r = new V3().crossVectors(d, new V3(0, 1, 0)).normalize(), u = new V3().crossVectors(r, d), o = d.clone(), c = at(o), a = at(o.clone().addScaledVector(r, .03).normalize()), b = at(o.clone().addScaledVector(u, .03).normalize());
    const n = new V3().crossVectors(a.sub(c), b.sub(c)).normalize(); if (!isFinite(n.x) || n.lengthSq() < .5) return; if (n.dot(d) > 0) n.negate(); if (Math.abs(n.dot(d)) < .12) return; this.decal(c, n, rnd(.5, 1.15), 0);
  }
  pool(p, size = 1.1) { this.decal(new V3(p.x, this.W.ground, p.z), new V3(0, 1, 0), size * rnd(.8, 1.2), 1, 7); }
  spray(p, dir, n, sp = 3, size = .028) { this.W.fx.burst(p, dir, n, BLOOD, 0, sp, size); this.W.fx.burst(p, dir, n >> 1, DARK, 0, sp * .7, size * 1.3); this.W.fx.burst(p, dir, Math.min(5, n >> 2), [.20, .012, .010], 2, .7, .12); }
  // 肉片
  bits(p, dir, n, pale = .3) {
    const W = this.W; for (let i = 0; i < n; i++) { const g = new T.Group(), s = rnd(.014, .046), m = new T.Mesh(this.chunk[i % 3], this.mat(null, Math.random() < pale ? '#8f7f6a' : ['#2c0403', '#180201', '#48100b'][i % 3], .3)); m.scale.setScalar(s); g.add(m); W.patch(g, this.own(p), false); g.position.copy(p); W.scene.add(g);
      const v = new V3(dir.x * rnd(1, 3) + rnd(-1.8, 1.8), rnd(1, 4), dir.z * rnd(1, 3) + rnd(-1.8, 1.8)), sp = rnd(4, 14); let l = 0, rest = 0; const f = dt => { l += dt; if (!rest) { v.y -= 9.8 * dt; g.position.addScaledVector(v, dt); g.rotation.x += sp * dt; g.rotation.y += sp * .7 * dt; if (g.position.y < W.ground + s * .5) { g.position.y = W.ground + s * .5; v.multiplyScalar(.3); v.y *= -1; if (Math.abs(v.y) < .3) rest = 1; } } if (l > 7) { W.tick.delete(f); this.drop(g); } }; W.tick.add(f); (this.loose ||= new Set()).add(g); }
  }
  drop(g) { this.W.scene.remove(g); g.traverse(o => o.isMesh && o.material.dispose()); this.loose && this.loose.delete(g); }
  sweep() { this.loose && [...this.loose].forEach(g => this.drop(g)); this.clear(); }
  // 断面
  stump(z, bone, child, r) { const b = z.B[bone]; if (!b) return; b.updateWorldMatrix(true, false); const s = b.getWorldScale(_a).x || 1, g = new T.Group(); for (let i = 0; i < 4; i++) { const m = new T.Mesh(this.chunk[i % 3], this.mat(null, i === 3 ? '#a08e74' : i === 2 ? '#120202' : '#300504', .2)); m.scale.setScalar(r * (i === 3 ? .34 : rnd(.75, 1.05)) / s); m.position.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(r * .35 / s); g.add(m); } this.W.patch(g, this.own(z.root.position), false); g.position.copy(z.B[child].position).multiplyScalar(.94); b.add(g); }
  sever(z, limb, dir) { // limb: head / LeftForeArm / RightForeArm
    const W = this.W, head = limb === 'head', bone = head ? 'Head' : limb, par = head ? 'Neck' : limb.replace('Fore', ''), p = z.at(head ? 'Head' : bone); this.stump(z, par, bone, head ? .055 : .042); z.B[bone].scale.setScalar(.0001); (z.lost ||= {})[limb] = 1;
    this.spray(p, dir, head ? 46 : 24, head ? 4 : 3, .036); this.bits(p, dir, head ? 13 : 6, head ? .4 : .2); let n = 0; const f = dt => { n += dt; if (n > 1.7 || z.gone) return W.tick.delete(f); if (Math.random() < dt * 34) { const q = z.at(par, _b).lerp(z.at(bone, _a), .95), k = (1.7 - n) * (.6 + .4 * Math.sin(n * 13)); W.fx.add(q.x, q.y, q.z, rnd(-.6, .6), k * 2.1, rnd(-.6, .6), 1, rnd(.014, .034), BLOOD, 0); } }; W.tick.add(f);
  }
  // 当たった所に傷を開ける（いちばん近い頂点をさがす）
  wound(z, x, y, size = 1) {
    const W = this.W, H = z.a.own.uH.value, dir = W.ray(x, y), o = W.cam.position; let best = 1e9, hit = null, far = 1e9; const v = new V3();
    z.root.traverse(m => { if (!m.isSkinnedMesh) return; const nm = m.material.name; if (/eye|teeth|tongue|mouth|lash|brow|hair|Z_op|Z_cloth/i.test(nm)) return; const P = m.geometry.attributes.position, st = Math.max(1, P.count / 420 | 0); for (let i = (rnd(st) | 0); i < P.count; i += st) { v.fromBufferAttribute(P, i); m.applyBoneTransform(i, v); v.applyMatrix4(m.matrixWorld).sub(o); const t = v.dot(dir), d = v.addScaledVector(dir, -t).lengthSq(), s = d + t * .012; if (s < best) { best = s; far = Math.sqrt(d); hit = [m, i]; } } });
    if (!hit || far > .2) return; if (!z.unit) { const m = hit[0], b = new T.Box3(); z.root.traverse(o => { if (o.isSkinnedMesh) { o.geometry.boundingBox || o.geometry.computeBoundingBox(); b.union(o.geometry.boundingBox); } }); const s = b.getSize(new V3()); z.unit = Math.max(s.x, s.y, s.z) / 1.7; }
    const i = z.hi = ((z.hi ?? -1) + 1) % 4; v.fromBufferAttribute(hit[0].geometry.attributes.position, hit[1]); H[i].set(v.x, v.y, v.z, .042 * size * z.unit);
  }
}
