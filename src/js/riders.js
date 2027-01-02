// 乗り物で追ってくるゾンビ（バイク・トゥクトゥク）と、道ばたの武器箱
import { T, V3, clamp, smooth, lerp, rnd } from './engine.js';
import { Buf } from './city.js';
import { Zombie } from './actors.js';
import * as S from './audio.js';
const X = new V3(1, 0, 0), a3 = new V3(), b3 = new V3(), UP = new V3(0, 1, 0), M4 = new T.Matrix4(), CR = ['cr_m10', 'cr_m16', 'cr_biz', 'cr_f02', 'cr_nurse'], wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export class Rider extends Zombie { // 座る・立ってつかまる
  move(dt, t) {
    const s = Math.sin, e = this.seat;
    if (e === 'drive' || e === 'back') { for (const [L, m] of [['Left', 1], ['Right', -1]]) { this.aim(L + 'UpLeg', L + 'Leg', m * .34, -.42, .86); this.aim(L + 'Leg', L + 'Foot', m * .02, -1, -.22); this.aim(L + 'Foot', L + 'ToeBase', m * .1, -.25, 1); }
      this.turn('Spine', X, .30 + .05 * s(t * 3)); this.turn('Neck', X, -.35); this.turn('Head', X, -.12); this.turn('Jaw', X, .35 + .2 * s(t * 5));
      const w = this.wind; for (const [L, m] of [['Left', 1], ['Right', -1]]) if (e === 'drive' && !(w > .02 && m < 0)) { this.aim(L + 'Arm', L + 'ForeArm', m * .38, -.72, .62); this.aim(L + 'ForeArm', L + 'Hand', m * .16, -.02, 1); } else { this.aim(L + 'Arm', L + 'ForeArm', m * .30, .15 + w * .9 + .1 * s(t * 4 + m), 1); this.aim(L + 'ForeArm', L + 'Hand', -m * .1, .2 + w * .5 + .12 * s(t * 5), 1); } return; }
    super.move(dt, t);
  }
}
export class Riders {
  constructor(R) { this.R = R; this.v = []; this.box = []; this.n = 0; }
  geos() { // 形は一度だけ作る。+z が前
    if (this.g) return; const c = this.R.city; this.g = { m0: c.veh('moto', [.42, .022, .022]), m1: c.veh('moto', [.05, .10, .30]), m2: c.veh('moto', [.03, .03, .035]), tuk: c.veh('tuk', [.03, .20, .12]) };
    const k = new Buf(), O = [.13, .15, .075, 0]; k.box(0, .30, 0, .92, .50, .56, 0, O); k.box(0, .57, 0, .96, .06, .60, 0, [.10, .115, .06, 0]); for (const x of [-.34, .34]) k.box(x, .32, 0, .06, .54, .60, 0, [.20, .20, .19, 0]); k.box(0, .34, -.29, .34, .16, .02, 0, [.85, .62, .10, 2]); k.box(0, .34, .29, .34, .16, .02, 0, [.85, .62, .10, 2]); k.box(.62, .10, 0, .05, .20, .05, .3, [1, .30, .16, 2]); this.g.box = k.geo();
    this.flare = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, color: '#fff0d0', map: (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), r = x.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.12, 'rgba(255,240,210,.55)'); r.addColorStop(.45, 'rgba(255,210,150,.12)'); r.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = r; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })() });
    this.fg = new T.PlaneGeometry(1, 1);
  }
  mesh(k) { const m = new T.Mesh(this.g[k], k === 'box' ? this.R.city.mT : this.R.city.mV); m.frustumCulled = false; m.rotation.order = 'YXZ'; this.R.W.scene.add(m); return m; }
  glow(m, x, y, z, s, c) { const f = new T.Mesh(this.fg, c ? this.flare.clone() : this.flare); if (c) f.material.color.set(c); f.position.set(x, y, z); f.scale.setScalar(s); f.renderOrder = 6; m.add(f); return f; }
  start(list, boxes) { this.stop(); this.geos(); this.list = list.map((q, i) => Object.assign([...q], { no: i })); const R = this.R, c = R.city; this.box = boxes.map(([s, k], i) => { const l = clamp(c.lane(s) + (i % 2 ? 1 : -1) * 2.35, -5.8, 5.8), m = this.mesh('box'), p = c.pos(s, l); m.position.copy(p); m.rotation.y = c.dir(s) + .3; m.visible = false; const f = this.glow(m, .62, .35, 0, 1.5, '#ff5a30'); return { i, s, l, k, m, f, p: p.clone().setY(.35) }; }); }
  stop() { for (const v of this.v) { v.r.forEach(q => q.a.free()); this.R.W.scene.remove(v.m); } this.v = []; for (const b of this.box) this.R.W.scene.remove(b.m); this.box = []; this.n = 0; S.moto(0); }
  // 乗り物を出す。type: 'm'=一人乗り 'M'=二人乗り 't'=トゥクトゥク
  async add(type, side, no, ph) {
    const R = this.R, W = R.W, id = R.id, duo = [1, 1.35, 1.7, 2][R.np - 1], tuk = type === 't', v = { id: 'v' + no, type, tuk, side, r: [], s: R.s - 58, l: clamp(side * 3, -5, 5), vs: 14, st: 'come', t: 0, hp: (tuk ? 24 : 7) * duo, need: 0, dl: 0, roll: 0, yaw: 0, ph, m: this.mesh(tuk ? 'tuk' : 'm' + no % 3) }; v.f = this.glow(v.m, 0, .985, tuk ? 2.27 : .72, 1.7); this.v.push(v);
    const seats = tuk ? [['drive', 0, -.10, 1.44], ['stand', -.42, .55, -.35], ['stand', .40, .55, -.05], ['stand', .08, 2.27, -.5]] : type === 'M' ? [['drive', 0, -.10, -.10], ['back', 0, -.06, -.46]] : [['drive', 0, -.10, -.14]];
    await Promise.all(seats.map(async ([seat, x, y, z], i) => { const m = (no * 2 + i * 3) % 5, a = await W.actor(CR[m], { zombie: true }); if (id !== R.G.run || v.gone) return a.free(); await a.borrow('moves', 'Idle'); if (id !== R.G.run || v.gone) return a.free(); a.play('Idle', 0, 1.2); a.mix.update(rnd(2)); const q = new Rider(W, a, 'r'); Object.assign(q, { seat, off: new V3(x, y, z), float: true, style: 'reach', id: v.id + '.' + i, hp: (seat === 'drive' ? 3 : 2.2) * duo, mi: m, st: 'walk' }); a.own.uZ.value.z = .35; this.pose(v, q); v.r.push(q); }));
    v.ready = 1; if (v.dead) v.r.slice().forEach(q => this.off(v, q, new V3(0, .2, 1), 'body', 0)); return v;
  }
  pose(v, q) { b3.copy(q.off).applyMatrix4(v.m.matrixWorld); q.root.position.copy(b3); q.root.rotation.y = v.m.rotation.y; q.root.rotation.z = v.m.rotation.z; }
  // 乗り手を落とす
  off(v, q, dir, part, pop) { v.r = v.r.filter(k => k !== q); q.root.rotation.z = 0; this.R.shake(q, dir, part, pop); if (q.seat === 'drive' && !v.dead) this.crash(v, dir); }
  crash(v, dir, boom) { // 運転手を失うか、車体が壊れる
    if (v.dead) return; v.dead = 1; v.st = 'crash'; v.t = 0; v.vs = this.R.v * .95; v.spin = (v.side || 1) * rnd(1.2, 2.6); this.R.net.hit(v.id, 99); S.play('metal', .9, 0, rnd(.8, 1.1)); const boomy = boom || v.tuk; v.fuse = boom ? 0 : boomy ? rnd(.7, 1.1) : v.n0 % 2 ? 0 : 9; if (!v.tuk && !boom && rnd() < .5) v.fuse = rnd(.5, .9);
    for (const q of [...v.r]) if (q.seat !== 'drive' || boom) this.off(v, q, dir || new V3(0, .2, 1), 'body', 0);
  }
  hurt(v, d, p, back) { v.hp -= d; v.need -= d; this.R.net.hit(v.id, d); this.R.W.fx.burst(p, back, 6, [1, .75, .35], 1, 3.4, .026); if (rnd() < .5) S.play('ding', .35, 0, rnd(.7, 1.1)); if (v.hp <= 0) { this.R.G.st.kills++; this.crash(v, back, 1); } }
  // 弾が当たるか。near は一番近いものを覚える
  probe(x, y, near) {
    const R = this.R, W = R.W; for (const v of this.v) { if (v.dead) continue; for (const q of v.r) { const p = R.probe(q, x, y, 3); p && near(p.d, { v, rq: q, ...p }); } const o = W.project(a3.set(0, v.tuk ? 1.05 : .62, v.tuk ? .4 : .1).applyMatrix4(v.m.matrixWorld), {}); if (o.d > .4 && Math.abs(x - o.x) < (v.tuk ? .74 : .30) * o.px && Math.abs(y - o.y) < (v.tuk ? .70 : .52) * o.px) near(o.d + .12, { v, p: W.cam.position.clone().addScaledVector(W.ray(x, y), o.d) }); }
    for (const b of this.box) { if (b.got || !b.m.visible) continue; const o = W.project(b.p, {}); if (o.d > .4 && Math.abs(x - o.x) < .56 * o.px + 7 && Math.abs(y - o.y) < .42 * o.px + 7) near(o.d, { box: b }); }
  }
  take(b) { b.got = 1; b.m.visible = false; this.R.W.fx.burst(b.p, UP, 26, [1, .7, .3], 1, 4, .04); this.R.W.fx.burst(b.p, UP, 8, [.2, .19, .16], 2, 1.4, .5); this.R.arm(b.k); }
  blast(p, r, net) { for (const v of [...this.v]) { if (v.dead) continue; const d = v.m.position.distanceTo(p); if (d < r) { const k = d < r * .55 ? 30 : 12; v.hp -= k; v.need -= k; net && this.R.net.hit(v.id, k); if (v.hp <= 0) { this.R.G.st.kills++; this.crash(v, new V3(0, .3, 1), 1); } } } }
  again() { for (const v of this.v) if (!v.dead) { v.s = Math.min(v.s, this.R.s - 24); v.st = 'come'; v.t = 0; } }
  step(dt) {
    const R = this.R, c = R.city, W = R.W, net = R.net, near = c.obs; let loud = 0;
    while (this.list && this.list.length && R.s > this.list[0][0]) { const q = this.list.shift(), [, t, n = 1] = q; R.seq(3, q.no); for (let i = 0; i < n; i++) this.add(t, R.r() < .5 ? -1 : 1, q.no * 3 + i, R.r(6)).then(v => v && (v.s -= i * 9)).catch(() => {}); if (!R.tell.v) { R.tell.v = 1; R.say(R.tx('moto'), 2.6); } if (t === 't') R.say(R.tx('tuks'), 2.4); }
    for (const b of this.box) { const g = R.s - b.s; b.m.visible = !b.got && g > -30 && g < 62; if (b.m.visible) { b.f.lookAt(W.cam.position); b.f.scale.setScalar(1.5 + .35 * Math.sin(W.time * 13) * Math.sin(W.time * 5.1)); if (Math.random() < dt * 14) { a3.set(.62, .24, 0).applyMatrix4(b.m.matrixWorld); W.fx.add(a3.x, a3.y, a3.z, rnd(-.4, .4), rnd(.8, 2), rnd(-.4, .4), rnd(.3, .8), .035, [1, .4, .15], 1, 3); } if (g > 4 && !R.tell.b) { R.tell.b = 1; R.say(R.tx('crate'), 3.4); } } }
    for (const v of [...this.v]) {
      v.t += dt; if (net.on && !v.dead) { const d = net.take(v.id); if (d) { v.hp -= d; v.need -= d; if (v.hp <= 0) this.crash(v, new V3(0, .2, 1), d < 60); } for (const q of [...v.r]) { const d = net.take(q.id); if (d) { q.hp -= d; v.need -= d; if (q.hp <= 0) this.off(v, q, new V3(0, .2, 1), 'body', 0); } } }
      const gap = R.s - v.s, L0 = v.l;
      if (v.dead) { v.vs *= Math.exp(-dt * (v.boom ? 4 : 1.5)); v.s += v.vs * dt; const k = Math.min(1, v.t * 2.4); v.roll = lerp(v.roll, (v.spin > 0 ? 1 : -1) * (v.tuk ? 1.25 : 1.42), dt * 6); v.yaw += v.spin * dt * Math.min(1, v.vs / 4); if (v.vs > 1.2 && Math.random() < dt * 40) W.fx.burst(a3.copy(v.m.position).setY(.12), UP, 3, [1, .7, .3], 1, 3, .024);
        if (!v.boom && v.t > v.fuse) { v.boom = 1; R.blast(v.m.position.clone().setY(.6), v.tuk ? 7.5 : 5.2, 1); } if (v.vs > 3) for (const z of R.z) if (!z.dead && Math.abs(z.s - v.s) < 1.5 && Math.abs(z.l - v.l) < 1.3) { net.hit(z.id, 9); R.G.st.kills++; R.kill(z, 'body', new V3(0, .2, 1), 0); } if (gap > 64) { v.gone = 1; W.scene.remove(v.m); v.r.forEach(q => q.a.free()); this.v.splice(this.v.indexOf(v), 1); continue; } }
      else {
        // 近づく → 横に並んでうかがう → 飛びかかる・ぶつかる → 下がる
        let want, lt; const hold = v.tuk ? 9 : 6.2, weave = Math.sin(W.time * (v.tuk ? .9 : 1.7) + v.ph) * (v.tuk ? .8 : 1.5);
        if (v.st === 'come') { want = hold; lt = R.l + v.side * 2.4 + weave; if (gap < hold + 1.5) { v.st = 'eye'; v.t = 0; v.wait = v.tuk ? 2.4 : rnd(1.9, 2.8); } }
        else if (v.st === 'eye') { want = hold + weave * .5; lt = R.l + v.side * 2.2 + weave; if (v.t > v.wait) { v.st = 'go'; v.t = 0; v.need = (v.tuk ? 7 : 3) * [1, 1.4, 1.8, 2.2][R.np - 1]; S.play('attack', .8, v.side * .4, .8); } }
        else if (v.st === 'go') { want = v.tuk ? 1.5 : 1.0; lt = R.l + (v.tuk ? v.side * .5 : v.side * 1.75); const at = v.tuk ? 4.5 : 2.6; v.r.forEach(q => q.wind = smooth(at + 3, at, gap)); if (v.need <= 0) { v.st = 'back'; v.t = 0; v.dl += v.side * 2; S.play('metal', .5); } else if (gap < at) this.strike(v); else if (v.t > 5) { v.st = 'back'; v.t = 0; } }
        else { want = v.tuk ? 17 : 12; lt = R.l + v.side * 3 + weave; v.r.forEach(q => q.wind *= Math.exp(-dt * 5)); if (v.t > (v.tuk ? 3 : 1.8)) { v.st = 'come'; v.t = 0; if (!v.tuk) v.side = -v.side; } }
        const spd = clamp(R.v + (gap - want) * (v.st === 'go' ? 1.5 : .9), R.v - 4, R.v + (gap > 20 ? 9 : 5.5)); v.vs += (spd - v.vs) * Math.min(1, dt * 3); v.s += v.vs * dt; lt = clamp(lt, -6.3, 6.3); for (const o of near) { const ds = o.s - v.s; if (ds > -2 && ds < 11 && Math.abs(o.l - v.l) < o.r + (v.tuk ? 1.4 : .9)) lt = o.l + (v.l >= o.l ? 1 : -1) * (o.r + (v.tuk ? 1.9 : 1.3)); } v.dl += (clamp((lt - v.l) * 1.8, -4.5, 4.5) - v.dl) * Math.min(1, dt * 4); v.l = clamp(v.l + v.dl * dt, -6.7, 6.7); v.roll += ((v.tuk ? -.02 : .055) * v.dl - v.roll) * Math.min(1, dt * 6); v.yaw = Math.atan2(v.dl, Math.max(4, v.vs)) * -1; loud = Math.max(loud, clamp(1.25 - gap / 34, 0, 1));
        if (this.v.some(u => u !== v && !u.dead && Math.abs(u.s - v.s) < 2.4 && Math.abs(u.l - v.l) < 1.5 && u.id < v.id)) v.s -= dt * 5;
        for (const z of R.z) if (!z.dead && Math.abs(z.s - v.s) < 1.4 && Math.abs(z.l - v.l) < (v.tuk ? 1.2 : .8)) z.l += (z.l >= v.l ? 1 : -1) * dt * 7; }
      c.pos(v.s, v.l, a3); const k = v.dead ? 0 : 1; v.m.position.set(a3.x, (Math.sin(W.time * 27 + v.ph) * .012 + Math.sin(W.time * 41) * .006) * k + (v.dead ? Math.abs(Math.sin(v.roll)) * (v.tuk ? .55 : .22) : 0), a3.z); v.m.rotation.set(0, c.dir(v.s) + v.yaw, v.roll); v.m.updateMatrixWorld(true); v.f.visible = !v.dead; if (v.f.visible) { v.f.quaternion.copy(v.m.quaternion).invert().multiply(W.cam.quaternion); v.f.scale.setScalar(1.3 + clamp(gap / 14, 0, 2.2)); } for (const q of v.r) this.pose(v, q);
    }
    S.moto(loud * .34, 1 + .25 * Math.sin(W.time * 2.3) + (this.v.some(v => v.st === 'go') ? .3 : 0));
  }
  strike(v) {
    const R = this.R, room = R.cl.length < (R.net.on ? 3 : 2), j = v.r.find(q => q.seat !== 'drive'); v.st = 'back'; v.t = 0;
    if (v.tuk) { R.bump = .13; R.roll0 = -v.side * .09; R.W.shake = 1.5; S.play('metal', 1); S.play('boom', .35); R.damage(1, v.m.position); R.W.fx.burst(a3.copy(v.m.position).setY(.7), UP, 20, [1, .7, .3], 1, 4, .03); }
    if (j && room && (v.tuk || R.t > 8)) { v.r = v.r.filter(q => q !== j); const p = j.root.position; R.jump({ id: j.id, m: j.mi, x: p.x, z: p.z, hp: Math.max(1, j.hp), gore: .35, h: 1 }); j.a.free(); }
    else if (!v.tuk) { S.play('whoosh', .8, v.side * .5); const mine = !R.net.live || Math.sign(v.side) !== Math.sign(R.seat); if (mine) R.damage(1, v.m.position); }
  }
}
