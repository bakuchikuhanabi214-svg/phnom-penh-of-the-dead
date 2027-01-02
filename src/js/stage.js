// 着せ替えの台。人物をひとりだけ、暗い部屋の明かりの下に立たせる
import { T, V3, clamp, lerp } from './engine.js';
import { Body } from './actors.js';
import { wear, WHO, COS } from './wear.js';
const X = new V3(1, 0, 0);
class Model extends Body { // 力を抜いて立つ
  move(dt, t) { const s = Math.sin, k = this.wide; for (const [L, m] of [['Left', 1], ['Right', -1]]) { this.aim(L + 'Arm', L + 'ForeArm', m * (k ? .42 : .30), -1, k ? .22 : .05, .85); this.aim(L + 'ForeArm', L + 'Hand', m * (k ? .50 : .16), k ? -.28 : -1, k ? 1 : .26, .85); } this.turn('Spine', X, .012 * s(t * 1.5)); }
}
export class Stage {
  constructor(W) { this.W = W; this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(24, 1, .1, 30); this.rot = .35; this.rv = 0; this.no = 0; this.box = null; }
  own() { return { gFog: { value: new V3() }, gAim: { value: new T.Vector4(0, 0, 500, 0) }, gL: { value: new T.Vector4(1, 0, 1, 0) }, gP: { value: new T.Vector4(.96, 1.0, 0, 0) }, gTint: { value: new V3(1, 1, 1) }, gHit: { value: new T.Vector4() }, gFire: { value: [new T.Vector4(), new T.Vector4()] } }; }
  async set(who, fit) {
    const no = ++this.no, W = this.W, w = WHO[who] || WHO[0], a = await W.actor(w[0], {}); W.scene.remove(a.root); W.scene.remove(a.sh); W.actors.delete(a); Object.assign(a.own, this.own());
    [[1.05, .98, .90], [.20, .24, .34], [.55, .55, .58], [.10, .10, .11], [.80, .76, .72], [.34, .38, .48]].forEach((c, i) => a.amb[i].set(...c).multiplyScalar(.23)); a.relight = () => {};
    wear(W, a, fit, w[1], 1); await a.borrow('moves', 'Idle'); if (no !== this.no) return a.free(); const o = this.a; this.a = a; a.play('Idle', 0, .8); this.b = new Model(W, a); this.b.wide = COS[fit] && COS[fit].sleeve && COS[fit].sleeve.d1 > .1; this.scene.add(a.root); if (o) { this.scene.remove(o.root); o.free(); } this.step(0);
  }
  step(dt) { const a = this.a; if (!a) return; if (!this.drag) { this.rv *= Math.exp(-dt * 3); this.rot += this.rv * dt + dt * .25; } a.root.rotation.y = this.rot; a.root.position.set(0, 0, 0); a.mix.update(dt); this.b.pose(dt); }
  draw(r) { // box: 画面のどこに映すか [x,y,w,h]（CSSの画素）
    const W = this.W, [x, y, w, h] = this.box || [0, 0, innerWidth, innerHeight]; r.setRenderTarget(null); r.setClearColor('#050505', 1); r.clear(); if (!this.a) return; const c = this.cam; c.aspect = w / h; c.updateProjectionMatrix(); const d = Math.max(1.12 / Math.tan(c.fov * Math.PI / 360), .55 / Math.tan(c.fov * Math.PI / 360) / c.aspect); c.position.set(0, 1.12, d); c.lookAt(0, .99, 0); r.setViewport(x, innerHeight - y - h, w, h); r.render(this.scene, c); r.setViewport(0, 0, innerWidth, innerHeight);
  }
  free() { this.no++; if (this.a) { this.scene.remove(this.a.root); this.a.free(); this.a = null; } }
}
