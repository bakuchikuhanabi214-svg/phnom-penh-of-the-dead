// 逃げ切ったときの場面。道ばた → 荷台 → 爆発 → 夜明けの街 → 荷台の二人
import { T, V3, clamp, smooth, lerp, rnd } from './engine.js';
import { Body } from './actors.js';
import { Mate } from './mate.js';
import * as S from './audio.js';
const X = new V3(1, 0, 0), Y = new V3(0, 1, 0), UP = Y, a = new V3(), b = new V3(), sm = (x, y, t) => smooth(x, y, t);
class Driver extends Body { // 運転席にまたがり、ハンドルをにぎる
  move(dt, t) { const s = Math.sin; for (const [L, m] of [['Left', 1], ['Right', -1]]) { this.aim(L + 'UpLeg', L + 'Leg', m * .34, -.42, .86); this.aim(L + 'Leg', L + 'Foot', m * .02, -1, -.22); this.aim(L + 'Foot', L + 'ToeBase', m * .1, -.25, 1); this.aim(L + 'Arm', L + 'ForeArm', m * .36, -.74, .60); this.aim(L + 'ForeArm', L + 'Hand', m * .14, -.02, 1); } this.turn('Spine', X, .20 + .02 * s(t * 3)); this.turn('Neck', X, -.12); this.turn('Head', Y, (this.look || 0) + .05 * s(t * .7)); }
}
export const CAST = ['c_f05', 'c_m20'];
export class Film {
  constructor(R) { this.R = R; }
  async load() { // 出演者
    const R = this.R, W = R.W; this.ex = Object.values(R.mates || {}).filter(m => m.root); this.ex.forEach(m => { m.root.visible = m.gun.visible = false; m.f = -1; }); const [h, d] = await Promise.all([Mate.make(W, R.prop, R.net.who.w, R.net.who.o), W.actor('c_f05', {})]); this.hero = h; this.drv = new Driver(W, d); await d.borrow('moves', 'Idle'); d.play('Idle', 0, 1); this.drv.float = true; h.sit = 1; h.float = true; h.f = -1; h.shot = () => S.play('rifle', .8, 0, rnd(.95, 1.05));
  }
  // night: 場面1〜3の始まり、day: 夜明けの始まり
  start(done) {
    const R = this.R, W = R.W, c = R.city; this.done = done; this.t = 0; this.cut = -1; this.sh = 0; this.b = []; R.film = this; R.arms.on = false; R.rd.stop(); R.cl.forEach(q => q.a.free()); R.cl = []; R.bombs.forEach(m => { m.visible = false; m.z = null; }); if (R.big) { R.big.a.free(); R.big = null; } R.bar(0); R.gm.forEach(m => m.visible = false); R.z = []; R.cool = 1e9; W.torch0 = W.torch; W.torch = .0001; W.slowmo = 0; W.clearFlames(); W.shake = 0; R.jam = 0;
    c.u.uSky.value.set(.44, .48, .64); this.s0 = c.st ? 1300 : 1180; this.s1 = c.st ? c.sPal - 95 : c.sMon - 205; for (const o of c.obs) o.f0 = o.r; this.hero.root.visible = this.hero.gun.visible = true;
  }
  car(s, v, dt) { const R = this.R; R.s = s; R.v = v; R.t += dt; R.place(dt); const M = R.car.matrixWorld, h = this.hero; h.root.position.copy(b.set(-.10, .26, .42)).applyMatrix4(M); h.root.rotation.y = R.h + Math.PI; this.ex.slice(0, 3).forEach((m, i) => { const on = !(this.cut === 2 && i !== 1), [x, z] = [[.36, .62], [-.46, .30], [-.36, .95]][i]; m.root.visible = m.gun.visible = on; if (!on) return; m.root.position.copy(b.set(x, .26, z)).applyMatrix4(M); m.root.rotation.y = R.h + Math.PI; const k = this.t * 1.1 + i * 2; m.set({ yaw: this.cut > 3 ? .3 * (i % 2 ? -1 : 1) : Math.sin(k) * .2, pitch: this.cut > 3 ? -.7 : -.08, f: this.cut < 3 && Math.sin(k * 2) > 0 ? Math.floor(this.t * 9) : Math.max(0, m.f), l: 5 }, R.h); }); const d = this.drv; d.root.position.copy(b.set(0, -.10, 1.44)).applyMatrix4(M); d.root.rotation.y = R.h; S.engine(.26 * (this.mute ?? 1), .85 + v * .035); }
  at(x, y, z) { return new V3(x, y, z).applyMatrix4(this.R.car.matrixWorld); } // 車から見た場所（+z が前）
  cam(p, look, fov = 0, roll = 0) { const W = this.R.W, dx = look.x - p.x, dz = look.z - p.z; W.pos.copy(p); W.yaw = W.tyaw = Math.atan2(-dx, -dz); W.pitch = W.tpitch = Math.atan2(look.y - p.y, Math.hypot(dx, dz)); W.roll = roll; const f = (W.cam.aspect < 1 ? 70 : 46) + fov; if (Math.abs(W.cam.fov - f) > .01) { W.cam.fov = f; W.cam.updateProjectionMatrix(); } }
  horde(n, near, far) { const R = this.R; for (let i = 0; i < n; i++) R.spawn(-lerp(near, far, (i + rnd()) / n), rnd(-5.6, 5.6), rnd(9.8, 11.4)); }
  fade(k) { this.R.veil.style.opacity = k; }
  say(k) { if (this.said === k) return; this.said = k; this.R.sub(k); }
  look(o) { for (const n in o) this.R.W.u[n].value.fromArray(o[n]); }
  first(i) { if (this.cut === i) return false; this.cut = i; this.R.W.slowmo = 0; return true; }
  step(dt) {
    const R = this.R, W = R.W, c = R.city, t = this.t += dt, h = this.hero, V = 10.5; this.fz = 0;
    if (t < 4.6) { // 1. 道ばたすれすれ。車が走り抜け、群れがあとを追う
      const s = this.s0 - 27 + V * t; if (this.first(1)) { this.car(s, V, dt); this.horde(44, 10, 48); S.music('hunt', .55); this.fade(0); }
      this.car(s, V, dt); const L = c.lane(this.s0) + 3.1, p = c.pos(this.s0, L, new V3()).setY(.62), q = this.at(0, 1.0, .4), k = sm(2.7, 4.2, t), z = c.pos(this.s0 - 9, L - 3.2, new V3()).setY(1.2); this.pan = q.clone().lerp(z, k); this.cam(p, this.pan, -4, .03); W.shake = Math.max(W.shake, .10 * sm(1.6, 2.6, t) + .16 * k); h.set({ yaw: Math.sin(t * 1.3) * .16, pitch: -.05, f: Math.floor(t * 8), l: 5 }, R.h); this.run(dt);
    } else if (t < 9.0) { // 2. 荷台。狙いは道の真ん中のガスボンベ
      const u = t - 4.6, s = this.s0 + 60 + V * u; if (this.first(2)) { R.z = []; this.car(s, V, dt); this.horde(46, 9, 44); this.gs = s + 6; for (const [ds, dl] of [[0, .4], [.7, -.3], [.2, -1.2], [9, 2.4], [16, -2.0]]) { const m = R.gasOne(), p = c.pos(this.gs + ds, c.lane(this.gs + ds) + dl); m.position.copy(p); m.rotation.y = rnd(6); this.b.push({ m, s: this.gs + ds, p }); } }
      this.car(s, V, dt); const g = this.b[0].p, aim = Math.atan2(-(g.x - h.root.position.x), -(g.z - h.root.position.z)), d = Math.hypot(g.x - h.root.position.x, g.z - h.root.position.z), on = u > .55 && u < 1.5 || u > 2.35; h.set({ yaw: u < 1.0 || aim === aim && R.s < this.gs + 3 ? R.h - R.h + Math.sin(u * 2) * .2 : aim - R.h, pitch: -Math.atan2(1.1, Math.max(6, d)), f: h.f + (on && (this.ft = (this.ft || 0) - dt) < 0 ? (this.ft = .1, 1) : 0), l: 5 }, R.h);
      const e = sm(0, 3.4, u); this.cam(this.at(lerp(.58, .54, e), lerp(1.78, 1.72, e), lerp(1.24, 1.12, e)), this.at(W.cam.aspect < 1 ? -2.3 : -.30, 1.10, -7), lerp(0, -6, e), .02 * Math.sin(t)); W.shake = Math.max(W.shake, .06); this.run(dt);
      if (u > 2.95 && !this.sh) { this.sh = 1; this.blast(this.b[0], 9); this.b.slice(1, 3).forEach(q => q.m.visible = false); W.slowmo = 1.1; } if (u > 3.35 && this.sh === 1) { this.sh = 2; this.blast(this.b[3], 8); } if (u > 3.7 && this.sh === 2) { this.sh = 3; this.blast(this.b[4], 8); }
    } else if (t < 14.2) { // 3. 炎の壁。もう誰も越えてこない
      const u = t - 9, s = this.gs + 16 + V * u; if (this.first(3)) { S.music('dread', .4); W.clearFlames(); for (let i = 0; i < 9; i++) { const p = c.pos(this.gs + rnd(-1.4, 1.4), -7.2 + i * 1.8); W.flame(p.x, 0, p.z, rnd(2.0, 2.8), i % 4 === 1 ? rnd(3.2, 4.4) : rnd(1.3, 2.3)); } R.z.forEach(z => { if (z.s > this.gs - 3.5) z.gone = z.dead = 1; }); R.z = R.z.filter(z => !z.gone); R.z = R.z.filter(z => !z.dead).slice(0, 26); while (R.z.length < 26) R.spawn(-20, 0, 2); R.z.forEach((z, i) => { z.s = this.gs - 3 - (i % 13) * .75 - rnd(.6); z.l = -5.8 + i * 5.3 % 11.6; z.in = 0; z.tl = z.l; }); }
      this.car(s, V, dt); this.hold = this.gs - 3.4; for (const z of R.z) z.sp = 1.1; R.v = 2; this.run(dt); R.v = V; const p = c.pos(this.gs + 9 + u * 3.2, c.lane(this.gs + 9) + 1.2, new V3()).setY(.9 + u * u * .16), f = c.pos(this.gs, c.lane(this.gs), new V3()).setY(1.7 + u * .2); this.cam(p, f, -2); if (Math.random() < dt * 26) W.fx.add(f.x + rnd(-6, 6), rnd(.5, 3), f.z + rnd(-6, 6), rnd(-.4, .4), rnd(1, 3), rnd(-.4, .4), rnd(1, 2.4), .05, [1, .5, .16], 1, -.6); W.shake = Math.max(W.shake, .02); this.mute = 1 - sm(1, 4, u) * .8; h.set({ yaw: 0, pitch: -.2, f: h.f, l: 5 }, R.h); this.fade(sm(4.2, 5.1, u));
    } else if (t < 22.4) { // 4. 夜明け。空から、からっぽの通りを行く一台
      const u = t - 14.2, s = this.s1 + 7.4 * u; if (this.first(4)) { W.clearFlames(); R.z = []; R.rag.forEach(r => r.a.free()); R.rag = []; this.hold = 0; S.music('dawn', .62); this.day(1); }
      this.car(s, 7.4, dt); this.mute = .35; R.crowd.begin(); R.crowd.end(); R.sh.count = 0; const e = sm(0, 8, u), q = c.st; this.cam(this.at(lerp(q ? -1.2 : .6, q ? -2.6 : 0, e), lerp(3.0, q ? 10.5 : 6.4, e), lerp(-8.5, q ? -21 : -16, e)), this.at(lerp(q ? 2.5 : 0, q ? 9 : 0, e), lerp(1.6, q ? 2.2 : 4.2, e), lerp(9, q ? 20 : 26, e)), 4); h.set({ yaw: .1, pitch: -.55, f: h.f, l: 5 }, R.h); this.fade(1 - sm(0, 1.1, u) + sm(7.5, 8.2, u)); if (u > 2.2) this.say(q ? 'f1' : 'f0');
    } else { // 5. 銃を下ろす
      const u = t - 22.4, s = this.s1 + 62 + 6.2 * u; if (this.first(5)) this.say(''); this.car(s, 6.2, dt); R.crowd.begin(); R.crowd.end(); R.sh.count = 0; const e = sm(0, 7, u); this.cam(this.at(lerp(.95, .62, e), lerp(1.52, 1.66, e), lerp(-2.05, -1.72, e)), this.at(lerp(-.12, .02, e), lerp(1.34, 1.40, e), .75), lerp(2, -3, e)); h.set({ yaw: lerp(.05, .28, sm(1.6, 3.6, u)), pitch: lerp(-.22, -.92, sm(.5, 2.0, u)), f: h.f, l: 5 }, R.h); this.drv.look = -.5 * sm(2.8, 3.8, u) * (1 - sm(5.2, 6, u)); this.fade(1 - sm(0, .9, u) + sm(7.0, 8.2, u)); if (u > 1.6) this.say('rc'); if (u > 8.3) return this.end();
    }
    c.step(W.pos, W.time); h.gun.visible = h.root.visible; R.tr.step(dt); for (const r of [...R.rag]) { r.life -= dt; if (r.life < 1) r.a.own.uZ.value.y = 1 - r.life; if (r.life <= 0) { R.rag.splice(R.rag.indexOf(r), 1); r.a.free(); } }
  }
  run(dt) { const R = this.R; R.t = Math.max(R.t, 12); R.move(dt); if (this.hold) for (const z of R.z) if (z.s > this.hold) z.s = this.hold - (z.seed % 7) * .4; }
  blast(q, r) { const R = this.R, W = R.W; if (q.x) return; q.x = 1; q.m.visible = false; R.blast(q.p.clone().setY(.5), r, 0, 0); W.fx.burst(q.p.clone().setY(1.2), UP, 50, [1, .6, .2], 1, 12, .13); W.shake = 1.1; W.u.gP.value.w = 2.2; for (let i = 0; i < 3; i++) W.flame(q.p.x + rnd(-2.4, 2.4), 0, q.p.z + rnd(-2.4, 2.4), rnd(3, 4.4), rnd(4, 6.4)); }
  day(on) { const R = this.R, c = R.city; c.day(on, c.st ? .55 : .06, this.s1 + 60); this.look(on ? { gFog: [.50, .335, .245], gTint: [1.04, .99, .93], gP: [.95, .98, .0021, 0], gL: [1.12, 0, 1, .62] } : R.LOOK); }
  end() { if (this.over) return; this.over = 1; const R = this.R, W = R.W, f = this.done; this.fade(1); this.say(''); R.film = null; this.day(0); R.city.day(0); this.b.forEach(q => q.m.free()); this.hero.free(); this.drv.a.free(); W.torch = W.torch0; W.roll = W.shake = W.slowmo = 0; W.clearFlames(); R.z = []; R.cool = 0; W.size(); f(); }
}
