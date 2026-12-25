// ゾンビ・生存者・ボスの体の動き（歩行モーションの上に、腕・背骨・あごを計算で重ねる）
import { T, V3, clamp, smooth, lerp, rnd } from './engine.js';
import { Rag } from './rag.js';

const v1 = new V3(), v2 = new V3(), v3 = new V3(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), q3 = new T.Quaternion();
const X = new V3(1, 0, 0), Y = new V3(0, 1, 0), Z = new V3(0, 0, 1);

export class Body {
  constructor(W, a) { this.W = W; this.a = a; this.B = a.B; this.root = a.root; this.t = rnd(20); this.lean = 0; this.fall = 0; this.rise = 1; this.lift = 0; this.hit = 0; this.hitDir = 1; this.headHit = 0; this.ground = 0; a.pose = dt => this.pose(dt); }
  // ルートの向きを基準に、骨をワールド方向で回す
  turn(name, axis, ang) {
    const b = this.B[name]; if (!b || Math.abs(ang) < 1e-4) return;
    this.root.getWorldQuaternion(q3); v1.copy(axis).applyQuaternion(q3);
    b.parent.getWorldQuaternion(q1); q2.setFromAxisAngle(v1, ang);
    b.quaternion.premultiply(q1).premultiply(q2).premultiply(q1.invert()); b.updateWorldMatrix(false, false);
  }
  // 骨を、体から見た方向 (x:左, y:上, z:前) へ向ける
  aim(name, child, x, y, z, w = 1) {
    const b = this.B[name], c = this.B[child]; if (!b || !c || w <= 0) return;
    b.updateWorldMatrix(true, false); c.updateWorldMatrix(false, false);
    v1.setFromMatrixPosition(b.matrixWorld); v2.setFromMatrixPosition(c.matrixWorld).sub(v1); if (v2.lengthSq() < 1e-7) return; v2.normalize();
    this.root.getWorldQuaternion(q3); v3.set(x, y, z).normalize().applyQuaternion(q3);
    q2.setFromUnitVectors(v2, v3); if (w < 1) q2.slerp(q1.identity(), 1 - w);
    b.parent.getWorldQuaternion(q1);
    b.quaternion.premultiply(q1).premultiply(q2).premultiply(q1.invert()); b.updateWorldMatrix(false, false);
  }
  at(name, out = new V3()) { return out.setFromMatrixPosition(this.B[name].matrixWorld); }
  // 力を失った体として倒す。動いていた勢いと、撃たれた向きが残る
  collapse(push, part, o = {}) { if (this.rag) return this.rag; const v = new V3(Math.sin(this.root.rotation.y), 0, Math.cos(this.root.rotation.y)).multiplyScalar(this.prone ? 0 : o.speed || 0); this.rag = new Rag(this, v, push, part, o); return this.rag; }
  pose(dt) {
    if (this.rag) { this.t += dt; this.rag.step(dt); this.at('Hips', v1); this.a.sh.position.set(v1.x, .03 + (this.W.ground || 0), v1.z); this.a.sh.material.opacity = 1 - this.a.own.uZ.value.y; if ((this.lt = (this.lt || 0) - dt) < 0) { this.lt = .3; this.a.relight(v1); } return; }
    this.t += dt; const r = this.root, s = r.scale.x;
    this.hit *= Math.exp(-dt * 7); this.headHit *= Math.exp(-dt * 6);
    r.rotation.x = this.lean; r.updateMatrixWorld(true);
    this.move && this.move(dt, this.t);
    if (this.hit > .01) { this.turn('Spine', X, -this.hit * .5); this.turn('Spine1', Y, this.hit * .55 * this.hitDir); }
    if (this.headHit > .01) this.turn('Neck', X, -this.headHit * .9);
    // いちばん低い足を地面に合わせる
    r.updateMatrixWorld(true);
    let lo = 1e9; for (const n of ['LeftToeBase', 'RightToeBase', 'LeftFoot', 'RightFoot']) { const y = this.at(n, v1).y - (n.endsWith('Foot') ? .085 : .02) * s; if (y < lo) lo = y; }
    const k = this.prone ? 0 : clamp(1 - this.fall * 1.6, 0, 1); this.ground = this.W.ground || 0;
    if (!this.float) r.position.y += (this.ground + this.lift - lo) * k + (this.ground + (this.lay ?? .1) * s - r.position.y) * (1 - k);
    r.position.y -= (1 - this.rise) * 1.95 * s; r.updateMatrixWorld(true);
    this.a.sh.position.set(r.position.x, .03 + this.ground, r.position.z); this.at('Hips', v1); this.a.sh.position.x = v1.x; this.a.sh.position.z = v1.z;
    this.a.sh.scale.setScalar(s * smooth(.3, 1, this.rise) + .001); this.a.sh.material.opacity = 1 - this.a.own.uZ.value.y;
    if ((this.lt = (this.lt || 0) - dt) < 0) { this.lt = .2; this.a.relight(); }
  }
}

const SK = ['none', 'reach', 'one', 'hang', 'cower'];
export class Zombie extends Body {
  constructor(W, a, kind) {
    super(W, a); this.kind = kind; this.style = kind === 'r' ? 'run' : ['reach', 'reach', 'one', 'hang'][rnd(4) | 0];
    this.side = rnd() < .5 ? 1 : -1; this.tw = rnd(-.35, .35); this.jaw = .3; this.wind = 0; this.arm = 1; this.ph = rnd(6);
  }
  move(dt, t) {
    const S = Math.sin, a = this.arm, w = this.wind, f = this.fall, s = this.side, dead = f > 0;
    if (this.kind === 'c' && !dead) return this.crawl(t); if (this.st === 'still') return this.still(t);
    const lurch = S(t * 2.3 + this.ph);
    this.turn('Spine', X, .26 + (this.style === 'run' ? .28 : 0) + .05 * lurch - w * .3); this.turn('Spine1', Z, this.tw * .5 + .09 * lurch); this.turn('Spine2', Y, .14 * S(t * 1.7) - w * s * .35);
    this.turn('Neck', X, (this.style === 'run' && !dead ? -.62 : -.16) - f * .5); this.turn('Head', Z, this.tw + .16 * S(t * 1.3 + 2)); this.turn('Head', X, -.12 + .05 * S(t * 9) - w * .15);
    const jaw = this.jaw + .12 * S(t * 3.1) + w * .35; this.turn('Jaw', X, clamp(jaw, 0, .62));
    const j = .05 * S(t * 7.3), k = 1 - f;
    const arm = (L, m, mode) => {
      const A = L + 'Arm', F = L + 'ForeArm', H = L + 'Hand';
      if (dead) { this.aim(A, F, m * (.8 + .3 * S(t * 9) * k), .25 - f * .4, .55 - f * .9, .9); this.aim(F, H, m * .6, .3 - f * .3, .6 - f * .7, .8); return; }
      if (mode === 'reach') { this.aim(A, F, m * .24, -.16 + j + w * .9, 1, .92 * a); this.aim(F, H, -m * .08 + j, -.02 + .18 * lurch * m + w * .5, 1, .9 * a); this.aim(H, L + 'HandMiddle1', 0, -.75 + w * .9, .8, .8); }
      else if (mode === 'run') { const g = S(t * 9.5 + (m > 0 ? 0 : 3.14)); this.aim(A, F, m * .35, -.45 + w * 1.2, .9 + g * .5, .9); this.aim(F, H, -m * .1, .25 + g * .3, 1, .9); }
      else { this.aim(A, F, m * .22, -1 + w * 1.4, .1 + .12 * lurch + w, .8); this.aim(F, H, m * .05, -1 + w * 1.6, .35 + w, .7); }
    };
    const st = w > .02 ? 'reach' : this.style;
    arm('Left', 1, st === 'one' ? (s > 0 ? 'reach' : 'hang') : st); arm('Right', -1, st === 'one' ? (s < 0 ? 'reach' : 'hang') : st);
    if (dead && this.kneel) { const g = clamp(f * 2.2, 0, 1); for (const [L, m] of [['Left', 1], ['Right', -1]]) { this.aim(L + 'UpLeg', L + 'Leg', m * .2, -1 + g * .5, .25 * g, .9 * g); this.aim(L + 'Leg', L + 'Foot', m * .1, -.4, -1, .9 * g); } }
  }
  // 立ったまま動かず、光が当たると気づく
  still(t) { const S = Math.sin; this.turn('Spine', X, .42 + .015 * S(t * 1.1)); this.turn('Neck', X, .35); this.turn('Head', Z, .3 + .03 * S(t * 13) * (S(t * .7) > .6 ? 1 : 0)); for (const [L, m] of [['Left', 1], ['Right', -1]]) { this.aim(L + 'Arm', L + 'ForeArm', m * .12, -1, .16, .95); this.aim(L + 'ForeArm', L + 'Hand', 0, -1, .2, .95); this.aim(L + 'UpLeg', L + 'Leg', m * .09, -1, .02, .95); this.aim(L + 'Leg', L + 'Foot', m * .03, -1, -.04, .95); } }
  crawl(t) {
    const S = Math.sin; this.turn('Spine1', X, -.3); this.turn('Neck', X, -.85); this.turn('Head', X, -.75 + .06 * S(t * 8)); this.turn('Head', Z, this.tw); this.turn('Jaw', X, .4 + .15 * S(t * 4));
    for (const [L, m] of [['Left', 1], ['Right', -1]]) { // 体は寝ているので、体の「上」が前になる
      const g = S(t * 4.2 + (m > 0 ? 0 : 3.14)); this.aim(L + 'Arm', L + 'ForeArm', m * .55, .75 + g * .4, .12, .95); this.aim(L + 'ForeArm', L + 'Hand', -m * .1, .8 + this.wind, .45 - g * .3 - this.wind, .95);
      this.aim(L + 'UpLeg', L + 'Leg', m * .28, -1, .03 - g * .05, .95); this.aim(L + 'Leg', L + 'Foot', m * .1, -1, -.05, .95); this.aim(L + 'Foot', L + 'ToeBase', 0, -1, -.25, .9);
    }
  }
}

export class Human extends Body {
  constructor(W, a) { super(W, a); this.fear = 1; }
  move(dt, t) {
    const S = Math.sin, f = this.fear * (1 - this.fall);
    if (this.fall > 0) { this.turn('Head', Z, .4); return; }
    if (this.wave) return;
    this.turn('Spine', X, .12 * f + .03 * S(t * 21) * f); this.turn('Head', Y, .3 * S(t * 3.4) * f);
    for (const [L, m] of [['Left', 1], ['Right', -1]]) { this.aim(L + 'Arm', L + 'ForeArm', m * .75, .55 + .04 * S(t * 19), .35, .95 * f); this.aim(L + 'ForeArm', L + 'Hand', -m * .15, 1, .12 + .05 * S(t * 17 + m), .95 * f); }
  }
}

export class Boss extends Zombie {
  constructor(W, a, type) { super(W, a, 'b'); this.type = type; this.style = 'hang'; this.pose2 = null; this.tw = .12; this.k = 0; this.p = 0; }
  move(dt, t) {
    const S = Math.sin, m2 = this.pose2, p = this.p; this.k += ((m2 ? 1 : 0) - this.k) * (1 - Math.exp(-dt * 7)); const k = this.k;
    if (this.fall > 0) return super.move(dt, t);
    const md = m2 || this.last || 'slash'; this.last = md;
    if (k < .05) { super.move(dt, t); }
    else {
      this.turn('Spine', X, lerp(.22, md === 'slash' || md === 'throw' ? lerp(-.35, .55, p) : md === 'lift' ? lerp(-.25, .5, p) : -.3, k)); this.turn('Head', X, -.2 * k); this.turn('Jaw', X, .3 + .3 * k);
      this.turn('Spine1', Y, md === 'slash' || md === 'throw' ? lerp(-.55, .5, p) * k : 0);
      const L = 'Left', R = 'Right';
      if (md === 'slash' || md === 'throw') { this.aim(R + 'Arm', R + 'ForeArm', -.35, lerp(1, -.5, p), lerp(-.15, 1, p), k); this.aim(R + 'ForeArm', R + 'Hand', lerp(-.2, .3, p), lerp(.7, -.5, p), lerp(-.5, 1, p), k); this.aim(L + 'Arm', L + 'ForeArm', .4, -.35, .8, k); this.aim(L + 'ForeArm', L + 'Hand', -.1, .3, 1, k); }
      else if (md === 'lift') for (const [Q, m] of [[L, 1], [R, -1]]) { this.aim(Q + 'Arm', Q + 'ForeArm', m * .5, lerp(1, -.1, p), lerp(.05, 1, p), k); this.aim(Q + 'ForeArm', Q + 'Hand', m * .1, lerp(1, .1, p), lerp(.05, 1, p), k); }
      else for (const [Q, m] of [[L, 1], [R, -1]]) { this.aim(Q + 'Arm', Q + 'ForeArm', m * 1, .25 + .08 * S(t * 3), .2, k); this.aim(Q + 'ForeArm', Q + 'Hand', m * .7, .75 + .1 * S(t * 4 + m), .4, k); }
    }
    if (this.float) { for (const [Q, m] of [['Left', 1], ['Right', -1]]) { this.aim(Q + 'UpLeg', Q + 'Leg', m * .08, -1, -.1 + .05 * S(t * 1.5 + m), .95); this.aim(Q + 'Leg', Q + 'Foot', 0, -1, -.35 + .07 * S(t * 1.8 + m), .95); this.aim(Q + 'Foot', Q + 'ToeBase', 0, -1, .3, .9); } }
  }
}
