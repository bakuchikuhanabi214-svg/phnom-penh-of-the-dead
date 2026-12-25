// 撃たれた体を、関節ごとの重さ・重力・床との摩擦で倒す
import { T, V3, clamp } from './engine.js';
const L = 'Left', R = 'Right', J = ['Hips', 'Spine2', 'Neck', 'HeadTop_End', L + 'Arm', L + 'ForeArm', L + 'Hand', R + 'Arm', R + 'ForeArm', R + 'Hand', L + 'UpLeg', L + 'Leg', L + 'Foot', L + 'ToeBase', R + 'UpLeg', R + 'Leg', R + 'Foot', R + 'ToeBase'];
const I = Object.fromEntries(J.map((n, i) => [n, i])), RAD = J.map(n => /Hips|Spine2/.test(n) ? .125 : /UpLeg/.test(n) ? .10 : /HeadTop/.test(n) ? .085 : /Neck/.test(n) ? .09 : /Arm$|Leg$/.test(n) ? .06 : .04), INV = J.map(n => /Hips|Spine2/.test(n) ? .45 : /UpLeg|Neck/.test(n) ? .7 : /Hand|Foot|Toe/.test(n) ? 1.5 : 1);
const S = [[0, 1], [1, 2], [2, 3], [1, 3], [4, 7], [10, 14], [0, 10], [0, 14], [1, 4], [1, 7], [2, 4], [2, 7], [4, 10], [7, 14], [4, 14], [7, 10], [0, 4], [0, 7], [1, 10], [1, 14], [4, 5], [5, 6], [7, 8], [8, 9], [10, 11], [11, 12], [12, 13], [14, 15], [15, 16], [16, 17]];
// 関節が折れ曲がりすぎないようにする [a, b, のばした長さに対する最小の割合]
const MIN = [[10, 12, .42, 11], [14, 16, .42, 15], [4, 6, .36, 5], [7, 9, .36, 8], [11, 13, .62, 12], [15, 17, .62, 16], [6, 0, .12, 0], [9, 0, .12, 0], [11, 15, .0, 0], [3, 4, .5, 2], [3, 7, .5, 2], [2, 10, .8, -1], [2, 14, .8, -1]];
const a = new V3(), b = new V3(), c = new V3(), q = new T.Quaternion(), q2 = new T.Quaternion(), M = new T.Matrix4(), M2 = new T.Matrix4();
const frame = (up, side, m) => { a.copy(up).normalize(); c.copy(side).cross(a).normalize(); b.copy(a).cross(c); return m.makeBasis(b, a, c); };
const setQ = (o, w) => { o.parent.getWorldQuaternion(q2); o.quaternion.copy(q2.invert()).multiply(w); o.updateWorldMatrix(false, false); };
export class Rag {
  constructor(body, vel, push, part = 'body', o = {}) {
    this.z = body; this.k = body.root.scale.x; this.t = 0; this.g = o.ground ?? body.W.ground ?? 0; this.e = 0; this.acc = 0;
    body.root.updateMatrixWorld(true); this.p = J.map(n => body.at(n)); this.o = this.p.map(p => p.clone()); this.v = this.p.map(() => vel.clone());
    // 当たった所ほど強くはじき、体をひねる
    const at = { head: [3, 2], LeftArm: [5, 4], RightArm: [8, 7], LeftLeg: [11, 10], RightLeg: [15, 14] }[part] || [1, 2, 0], tw = (Math.random() - .5) * 2.6;
    this.v.forEach((v, i) => { const w = at.includes(i) ? 1.5 : .42; v.addScaledVector(push, w * INV[i]); if (i === 4 || i === 5) v.addScaledVector(push, tw * .5); if (i === 7 || i === 8) v.addScaledVector(push, -tw * .5); if (/Leg|Foot|Toe/.test(J[i])) v.multiplyScalar(part === 'head' ? .15 : .55); });
    this.len = S.map(([i, j]) => this.p[i].distanceTo(this.p[j])); this.min = MIN.map(([i, j, f, m]) => m < 0 ? this.p[i].distanceTo(this.p[j]) * f : m ? (this.p[i].distanceTo(this.p[m]) + this.p[m].distanceTo(this.p[j])) * f : .3 * this.k * f + .06);
    this.tone = o.tone ?? .5; // はじめだけ、ひざに少し力が残る
    const B = body.B, Q = n => B[n].getWorldQuaternion(new T.Quaternion()); this.q0 = { Hips: Q('Hips'), Spine2: Q('Spine2') }; this.f0 = this.frames(); this.f0 = this.f0.map(m => m.clone().transpose()); body.a.mix && body.a.now && (body.a.now.paused = true); body.fall = .2;
    this.off = body.at('Hips').sub(this.p[0]);
  }
  frames() { const p = this.p; return [frame(new V3().copy(p[1]).sub(p[0]), new V3().copy(p[10]).sub(p[14]), M.clone()), frame(new V3().copy(p[2]).sub(p[1]), new V3().copy(p[4]).sub(p[7]), M2.clone())]; }
  step(dt) {
    if (this.e < 1) { this.acc = Math.min(.06, this.acc + dt); while (this.acc >= 1 / 90) { this.acc -= 1 / 90; this.sub(1 / 90); } } this.t += dt; this.pose();
  }
  sub(h) {
    const p = this.p, o = this.o, v = this.v, n = p.length, k = this.k; let E = 0;
    for (let i = 0; i < n; i++) { v[i].y -= 9.8 * h; v[i].multiplyScalar(1 - .35 * h); o[i].copy(p[i]); p[i].addScaledVector(v[i], h); }
    const tone = this.tone * Math.max(0, 1 - this.t / .32); if (tone) for (const [hip, ft] of [[10, 12], [14, 16]]) p[hip].y += Math.max(0, (this.p[ft].y + .72 * k) - p[hip].y) * tone * .10;
    for (let it = 0; it < 7; it++) {
      for (let s = 0; s < S.length; s++) { const [i, j] = S[s], w = INV[i] + INV[j]; a.copy(p[j]).sub(p[i]); const d = a.length() || 1e-4; a.multiplyScalar((d - this.len[s]) / d / w); p[i].addScaledVector(a, INV[i]); p[j].addScaledVector(a, -INV[j]); }
      for (let s = 0; s < MIN.length; s++) { const [i, j] = MIN[s]; a.copy(p[j]).sub(p[i]); const d = a.length() || 1e-4; if (d >= this.min[s]) continue; a.multiplyScalar((d - this.min[s]) / d / (INV[i] + INV[j]) * .6); p[i].addScaledVector(a, INV[i]); p[j].addScaledVector(a, -INV[j]); }
      // ひざは前、ひじは後ろへ曲がる
      c.copy(p[10]).sub(p[14]); a.copy(p[1]).sub(p[0]); b.copy(c).cross(a).normalize(); for (const [u, m, f, sg] of [[10, 11, 12, 1], [14, 15, 16, 1], [4, 5, 6, -1], [7, 8, 9, -1]]) { a.copy(p[u]).add(p[f]).multiplyScalar(.5).sub(p[m]).negate(); const d = a.dot(b) * sg; if (d < 0) { p[m].addScaledVector(b, -d * sg * .5); p[u].addScaledVector(b, d * sg * .2); p[f].addScaledVector(b, d * sg * .2); } }
      for (let i = 0; i < n; i++) { const r = RAD[i] * k + this.g; if (p[i].y < r) p[i].y = r; }
    }
    for (let i = 0; i < n; i++) { v[i].copy(p[i]).sub(o[i]).multiplyScalar(1 / h); if (p[i].y <= RAD[i] * k + this.g + .002) { const f = Math.exp(-h * (this.t > 1.4 ? 16 : 7)); v[i].x *= f; v[i].z *= f; if (!this.hit && i < 4) { this.hit = 1; this.thud && this.thud(Math.min(1, Math.abs(v[0].y) / 3 + .4)); } if (v[i].y > 0) v[i].y *= .2; } const s = v[i].length(); if (s > 9) v[i].multiplyScalar(9 / s); E = Math.max(E, s); }
    if (this.t > .5) this.z.fall = 1; if (this.t > 1.2 && (E < .16 || this.t > 4)) this.e = 1;
  }
  pose() {
    const z = this.z, B = z.B, p = this.p, F = this.frames(), dq = i => q.setFromRotationMatrix(F[i].clone().multiply(this.f0[i]));
    const hq = dq(0).clone(), sq = dq(1).clone(); setQ(B.Hips, hq.clone().multiply(this.q0.Hips)); const h = B.Hips; h.position.copy(a.copy(p[0])); h.parent.worldToLocal(h.position); h.updateWorldMatrix(false, true);
    for (const n of ['Spine', 'Spine1']) B[n].updateWorldMatrix(false, true); setQ(B.Spine2, sq.multiply(this.q0.Spine2)); B.Spine2.updateWorldMatrix(false, true);
    const aim = (n, ch, i, j) => { const o = B[n], k = B[ch]; if (!o || !k) return; a.setFromMatrixPosition(o.matrixWorld); b.setFromMatrixPosition(k.matrixWorld).sub(a); if (b.lengthSq() < 1e-8) return; b.normalize(); c.copy(p[j]).sub(p[i]).normalize(); q.setFromUnitVectors(b, c); o.getWorldQuaternion(q2); const w = q.clone().multiply(q2); setQ(o, w); o.updateWorldMatrix(false, true); };
    aim('Neck', 'Head', 2, 3); aim('Head', 'HeadTop_End', 2, 3); for (const s of [L, R]) { const x = s === L ? 4 : 7, y = s === L ? 10 : 14; aim(s + 'Arm', s + 'ForeArm', x, x + 1); aim(s + 'ForeArm', s + 'Hand', x + 1, x + 2); aim(s + 'UpLeg', s + 'Leg', y, y + 1); aim(s + 'Leg', s + 'Foot', y + 1, y + 2); aim(s + 'Foot', s + 'ToeBase', y + 2, y + 3); }
  }
}
