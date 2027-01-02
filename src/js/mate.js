// いっしょに戦う相手の体。向き・射撃・倒れた様子を映す
import { T, V3, clamp, lerp } from './engine.js';
import { Body } from './actors.js';
import { rifle } from './arms.js';
import { wear, WHO } from './wear.js';
const v = new V3(), w = new V3(), q = new T.Quaternion(), X = new V3(1, 0, 0), Y = new V3(0, 1, 0), aimD = new V3(), rt = new V3();
export class Tracer { // 弾の光の筋
  constructor(W) { this.W = W; this.l = Array.from({ length: 5 }, () => { const m = new T.Mesh(new T.CylinderGeometry(.008, .003, 1, 5, 1, true).rotateX(Math.PI / 2).translate(0, 0, .5), new T.MeshBasicMaterial({ color: '#ffcf80', transparent: true, blending: T.AdditiveBlending, depthWrite: false })); m.visible = false; m.frustumCulled = false; W.scene.add(m); return m; }); this.i = 0; }
  fire(a, b) { const m = this.l[this.i++ % 5]; m.position.copy(a); m.lookAt(b); m.d = a.distanceTo(b); m.t = 0; m.visible = true; m.scale.set(1, 1, .01); }
  step(dt) { for (const m of this.l) { if (!m.visible) continue; m.t += dt; const u = m.t / .09; if (u > 1) { m.visible = false; continue; } m.scale.z = Math.max(.01, m.d * (1 - u) * .6); m.translateZ(dt * m.d * 5); m.material.opacity = 1 - u; } }
}
export class Mate extends Body {
  static async make(W, prop, model = 'c_m20', fit = 0) { const w = typeof model === 'number' ? WHO[model] || WHO[0] : null, a = await W.actor(w ? w[0] : model, {}); if (w) wear(W, a, fit, w[1]); const m = new Mate(W, a); m.gun = prop(rifle()); m.gun.scale.setScalar(1); await a.borrow('moves', 'Idle'); await a.borrow('moves', 'Walk'); a.play('Idle', 0, .8); m.f = -1; m.yaw = m.pitch = 0; m.fl = 0; m.down = 0; m.float = false; m.tr = new Tracer(W); return m; }
  // p:状態（向き・撃った数・体力） base:車の向き
  set(p, base = 0) { this.ty = p.yaw + base; this.tp = p.pitch; if (this.f < 0 || p.f < this.f) this.f = p.f; if (p.f > this.f) { this.q = Math.min(4, (this.q || 0) + p.f - this.f); this.f = p.f; } this.tdown = p.l <= 0 ? 1 : 0; }
  move(dt) {
    const e = 1 - Math.exp(-dt * 12); this.yaw += Math.atan2(Math.sin(this.ty - this.yaw), Math.cos(this.ty - this.yaw)) * e || 0; this.pitch += ((this.tp || 0) - this.pitch) * e; this.down += ((this.tdown || 0) - this.down) * (1 - Math.exp(-dt * 4)); const d = this.down; this.fl *= Math.exp(-dt * 30);
    aimD.set(-Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), -Math.cos(this.yaw) * Math.cos(this.pitch)); const rel = Math.atan2(aimD.x, aimD.z) - this.root.rotation.y, tw = clamp(Math.atan2(Math.sin(rel), Math.cos(rel)), -1.5, 1.5);
    if (this.sit) for (const [L, m] of [['Left', 1], ['Right', -1]]) { this.aim(L + 'UpLeg', L + 'Leg', m * .12, -.12, 1); this.aim(L + 'Leg', L + 'Foot', m * .04, -1, .1); this.aim(L + 'Foot', L + 'ToeBase', m * .1, -.2, 1); }
    this.turn('Spine', X, .12 + d * .75); for (const n of ['Spine', 'Spine1', 'Spine2']) this.turn(n, Y, tw * .33 * (1 - d)); this.turn('Head', X, d * .5 - this.pitch * .6); this.root.updateMatrixWorld(true);
    // 銃を肩に当て、両手をそこへ伸ばす
    const g = this.gun, s = this.at('RightArm', v); rt.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw)); g.position.copy(s).addScaledVector(aimD, .34 - this.fl * .03).addScaledVector(rt, -.05); g.position.y += lerp(-.03, -.32, d); g.rotation.set(0, 0, 0); g.rotation.order = 'YXZ'; g.rotation.y = this.yaw; g.rotation.x = lerp(this.pitch, -1, d); g.updateMatrixWorld(true);
    this.reach('Right', w.set(0, -.03, .06).applyMatrix4(g.matrixWorld)); this.reach('Left', w.set(-.02, .0, -.30).applyMatrix4(g.matrixWorld));
    if (this.q > 0 && (this.cd = (this.cd || 0) - dt) < 0) { this.q--; this.cd = .09; this.fl = 1; const a = new V3(0, .052, -.76).applyMatrix4(g.matrixWorld); this.W.fx.burst(a, aimD, 5, [1, .75, .35], 1, 5, .03); this.tr.fire(a, a.clone().addScaledVector(aimD, 34)); this.shot && this.shot(a); }
    this.tr.step(dt);
  }
  reach(S, t) { const a = this.at(S + 'Arm', new V3()), e = this.at(S + 'ForeArm', new V3()), h = this.at(S + 'Hand', new V3()), l1 = a.distanceTo(e), l2 = e.distanceTo(h), d = t.clone().sub(a), l = clamp(d.length(), .05, (l1 + l2) * .99); d.normalize(); const c = (l1 * l1 + l * l - l2 * l2) / (2 * l), k = Math.sqrt(Math.max(0, l1 * l1 - c * c)), p = new V3(0, -1, 0).addScaledVector(rt, S === 'Right' ? .7 : -.4); p.addScaledVector(d, -p.dot(d)).normalize(); const el = a.clone().addScaledVector(d, c).addScaledVector(p, k), D = (n, m, u, z) => { q.copy(this.root.quaternion).invert(); const o = z.clone().sub(u).applyQuaternion(q); this.aim(n, m, o.x, o.y, o.z); this.B[n].updateWorldMatrix(false, true); }; D(S + 'Arm', S + 'ForeArm', a, el); D(S + 'ForeArm', S + 'Hand', this.at(S + 'ForeArm', new V3()), t); }
  free() { this.gun.free(); this.a.free(); this.tr.l.forEach(m => this.W.scene.remove(m)); }
}
