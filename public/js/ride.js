// 逃走モード：トゥクトゥクの荷台から、追ってくる群れを突撃銃で撃つ。ワットプノン → ノロドム大通り → 独立記念塔
import { T, V3, clamp, smooth, lerp, rnd } from './engine.js';
import { City, HALF, Buf } from './city.js';
import { Crowd } from './crowd.js';
import { Zombie, Boss } from './actors.js';
import { Mate, Tracer } from './mate.js';
import * as S from './audio.js';
const CR = ['cr_m10', 'cr_m16', 'cr_biz', 'cr_f02', 'cr_nurse'], FULL = ['z_m10', 'z_m16', 'z_biz', 'z_f02', 'z_nurse'], HGT = [1, 1.02, 1, .97, .98];
export const RMAG = 30; export const RNAMES = [...CR, ...FULL, 'b_cook', 'z_m11', 'moves', 'arms'];
const LOOK = { gFog: [.013, .016, .025], gTint: [.93, .96, 1.04], gP: [.80, 1.0, .0062, 0], gL: [1.28, 0, 1, .62] };
const a3 = new V3(), b3 = new V3(), c3 = new V3(), UP = new V3(0, 1, 0), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export class Ride {
  constructor(o) { Object.assign(this, o); this.city = null; } // o: W,G,gore,arms,net,ui,say,damage,buzz,tx,prop,gait,win,seg
  async load(tick) {
    const W = this.W; if (!this.city) { const c = new City(W); await c.load(tick); this.city = c; this.crowd = new Crowd(W, c, 30); this.cabin(); this.tr = new Tracer(W); this.shade(); }
    const c = this.city; W.flat = 1; W.light0 = (p, out, g) => c.light(p, out, g); if (!this.crowd.t.length) await this.crowd.load(CR, tick); await Promise.all(FULL.concat('b_cook').map(n => W.load(n).then(tick)));
    W.scene.add(c.g); W.scene.add(this.car); W.scene.add(this.sh);
  }
  shade() { this.W.shT || this.W.actor; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), r = x.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(0,0,0,.8)'); r.addColorStop(.5, 'rgba(0,0,0,.4)'); r.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = r; x.fillRect(0, 0, 64, 64); this.sh = new T.InstancedMesh(new T.PlaneGeometry(1.5, 1.3).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }), 110); this.sh.frustumCulled = false; this.sh.renderOrder = 5; }
  // 荷台。+z が進む向き、座席から見えるのは後ろ（-z）側
  cabin() {
    const b = new Buf(), g = this.car = new T.Group(), red = [.36, .045, .035, 0], ch = [.20, .205, .215, 0], dk = [.05, .05, .055, 0], wd = [.20, .12, .07, 0], cr = [.55, .50, .40, 0], y0 = .62;
    b.box(0, y0 - .04, -.35, 1.52, .08, 2.0, 0, wd); for (let i = -3; i <= 3; i++) b.box(i * .2, y0 + .005, -.35, .012, .01, 1.98, 0, dk);
    b.box(0, .84, -1.30, 1.50, .42, .06, 0, red); b.box(0, .74, -1.335, 1.40, .10, .02, 0, cr); for (let i = 0; i < 7; i++) b.box(-.6 + i * .2, .90, -1.262, .17, .24, .035, 0, [.30, .035, .03, 0]); b.box(0, 1.075, -1.30, 1.56, .045, .11, 0, ch); for (const x of [-.45, 0, .45]) b.cyl(x, 1.08, -1.30, .013, .013, .13, 6, ch); b.box(0, 1.22, -1.30, 1.56, .035, .035, 0, ch);
    for (const s of [-1, 1]) { b.box(s * .76, .78, -.35, .045, .32, 1.94, 0, red); b.box(s * .79, .84, -.35, .02, .05, 1.94, 0, cr); b.box(s * .76, .96, -.35, .06, .035, 1.96, 0, ch); b.box(s * .76, 1.22, -.62, .035, .035, 1.36, 0, ch); for (const z of [-1.30, .56]) b.cyl(s * .76, .60, z, .021, .021, 1.98, 8, ch); b.cyl(s * .76, .96, -.35, .013, .013, .26, 6, ch); b.box(s * .76, 2.56, -.37, .04, .04, 1.9, 0, ch); b.box(s * .70, .68, -1.345, .10, .08, .03, 0, [1, .10, .05, 2]); b.cyl(s * .82, .30, -.35, .02, .02, .01, 6, dk); }
    b.box(0, 2.56, -1.30, 1.56, .04, .04, 0, ch); b.box(0, 2.56, .56, 1.56, .04, .04, 0, ch); b.box(0, 2.62, .12, 1.72, .05, 1.02, 0, red);
    // 破れて垂れた幌
    const st = (x, w, l, k) => { for (let i = 0; i < 4; i++) { const u = i / 4, v = (i + 1) / 4, p = (a, t) => [x + a * w * (1 - t * .75) + Math.sin(t * 3 + x * 9) * .03, 2.60 - t * l, -.38 - k * t * .25 - .02 * Math.sin(t * 6)]; b.quad(p(-.5, u), p(.5, u), p(.5, v), p(-.5, v), [0, 0, -1], [0, 0, 0, 0], i % 2 ? red : [.30, .04, .032, 0]); } }; st(-.62, .30, .46, 1); st(-.22, .18, .24, .6); st(.12, .22, .16, .8); st(.60, .34, .58, 1.2);
    // 運転手側（振り向かないと見えない）
    b.box(0, 1.0, .72, 1.2, .5, .08, 0, red); b.box(0, .8, 1.7, .32, .42, 1.3, 0, dk);
    const m = new T.Mesh(b.geo(), this.city.mT); m.frustumCulled = false; g.add(m); g.rotation.order = 'YXZ';
  }
  async start(id, live, seed = 7) { // 並びは乱数の種で決まるので、二人の画面で同じ敵が出る
    const W = this.W, c = this.city; this.id = id; this.rs = seed * 7919 % 2147483647 || 7; this.r = (a = 1, b = 0) => { this.rs = this.rs * 16807 % 2147483647; return b + (a - b) * this.rs / 2147483647; };
    Object.assign(this, { s: 6, v: 0, t: 0, z: [], cl: [], rag: [], n: 0, next: 14, big: null, bigs: [640, 1420, c.sMon + 250], stall: [430, 1090, 1700], jam: 0, side: c.side.map(q => [...q]).sort((p, q) => p[0] - q[0]), si: 0, boom: {}, end: 0, kills: 0, mag: RMAG, hl: 0, seat: this.net.on && !this.net.host ? .37 : this.net.on ? -.37 : 0, tell: {} }); this.G.mag = RMAG;
    for (const n in LOOK) W.u[n].value.fromArray(LOOK[n]); W.torch = 3.1; W.ground = 0; this.place(0); this.yb = this.h; W.yaw = W.tyaw = this.h; W.pitch = W.tpitch = -.05; W.clearFlames(); c.obs.filter(o => o.burn).forEach(o => { const p = c.pos(o.s, o.l); W.flame(p.x, .5, p.z, 1.9, 2.8); });
    this.gasSet(); for (let i = 0; i < 40; i++) this.spawn(-this.r(58, 20), this.r(6.4, -6.4), this.r(11, 9.2)); if (this.net.on && !this.mate) this.mate = await Mate.make(W, this.prop, 'c_m20'); if (this.mate) { this.mate.sit = 1; this.mate.float = true; this.mate.f = -1; this.mate.shot = p => S.play('rifle', .42, clamp(-Math.sin(wrap(Math.atan2(-(p.x - W.pos.x), -(p.z - W.pos.z)) - W.yaw)), -1, 1), rnd(.95, 1.05)); }
    this.step(.001);
  }
  gasSet() { (this.gm || []).forEach(m => m.free()); const mk = () => { const g = new T.Group(), M = (c, r = .4, k = .4) => new T.MeshStandardMaterial({ name: 'gun', color: c, roughness: r, metalness: k }), a = M('#a81a12'), o = new T.Mesh(new T.CylinderGeometry(.19, .19, .72, 16), a); o.position.y = .42; const t = new T.Mesh(new T.SphereGeometry(.19, 16, 8, 0, 6.3, 0, 1.57), a); t.position.y = .78; const n = new T.Mesh(new T.CylinderGeometry(.045, .06, .14, 10), M('#777a7d', .3, .8)); n.position.y = 1.0; const r = new T.Mesh(new T.CylinderGeometry(.12, .12, .13, 14, 1, true), M('#8c1610')); r.position.y = 1.02; r.material.side = T.DoubleSide; const w = new T.Mesh(new T.CylinderGeometry(.192, .192, .10, 16, 1, true), M('#d8d2c4', .6, 0)); w.position.y = .5; g.add(o, t, n, r, w); return this.prop(g, .02); };
    this.gm = this.city.gas.map((q, i) => { const m = mk(); m.position.copy(q.p); m.i = i; m.s = q.s; m.l = q.l; return m; }); }
  place(dt) { // 車の位置と、揺れ
    const c = this.city, W = this.W, t = this.t; this.l = c.lane(this.s); this.h = c.dir(this.s) + (c.lane(this.s + 2) - c.lane(this.s)) * -.42; c.pos(this.s, this.l, a3); const k = clamp(this.v / 9, 0, 1.2), y = (Math.sin(t * 21) * .010 + Math.sin(t * 33.7) * .006 + Math.sin(t * 5.1) * .014) * k + (this.bump || 0);
    this.car.position.set(a3.x, y, a3.z); this.car.rotation.set(Math.sin(t * 6.3) * .006 * k, this.h, Math.sin(t * 4.1) * .010 * k + this.roll0); this.car.updateMatrixWorld(true); W.pos.copy(b3.set(this.seat, 1.78, .22)).applyMatrix4(this.car.matrixWorld); W.roll = -this.car.rotation.z * .8;
  }
  get cap() { return this.G.soft ? 64 : 84; }
  spawn(ds, l, sp, o = {}) { if (this.z.length >= this.cap) return; const m = this.n % 5, z = { id: 'k' + this.n++, m, mv: this.r(3) | 0, ph: this.r(), pr: this.r(1.75, 1.45), s: this.s + ds, l, tl: this.r(5.6, -5.6), sp, hp: this.net.on ? 3.8 : 3, st: 'run', seed: this.r(1000), h: HGT[m] * this.r(1.05, .95), gore: 0, dis: 0, lean: 0, x: 0, y: 0, z: 0, ry: 0, hit: 0, ...o }; this.z.push(z); return z; }
  script() { // 進んだ距離で敵が出る
    const c = this.city, e = this.s / c.len; while (this.s > this.next) { const n = 4 + this.r(3 + e * 5) | 0; for (let i = 0; i < n; i++) this.spawn(-this.r(62, 44), this.r(6.4, -6.4), this.r(12, 9.8) + e * .6); if (this.r() < .32) this.spawn(-this.r(50, 42), this.r(5, -5), 13 + e); this.next += lerp(14, 10, e); }
    while (this.si < this.side.length && this.side[this.si][0] < this.s + 12) { const [s, sd] = this.side[this.si++], n = 4 + this.r(5) | 0; for (let i = 0; i < n; i++) this.spawn(s + this.r(9, 2) - this.s, sd * this.r(30, 12), this.r(11.2, 9.4), { in: 1 }); }
    if (this.stall.length && this.s > this.stall[0]) { this.stall.shift(); this.jam = 6.5; this.say(this.tx('stall'), 2.6); S.play('metal', 1); S.play('creak', .8, 0, 1.4); this.W.shake = .7; }
    if (this.bigs.length && this.s > this.bigs[0]) { this.bigs.shift(); this.giant(); }
    if (this.s > (this.hl ||= 330)) { this.hl += 330; if (this.G.life > 0 && this.G.life < 5) { this.G.life++; S.play('item', .5); this.ui(); } }
    const mon = c.sMon - 90; if (this.s > mon && !this.tell.m) { this.tell.m = 1; this.say(this.tx('mon'), 3); }
  }
  async giant() { // 大型：追いつくと荷台ごと叩く
    const id = this.id, W = this.W, a = await W.actor('b_cook', { zombie: true, gain: 1.1 }); if (id !== this.G.run) return a.free(); await this.gait(a, 'r'); if (id !== this.G.run) return a.free(); const b = new Boss(W, a, 'cook'); a.root.scale.setScalar(1.5); a.own.uZ.value.z = .7; a.play('Walk', 0, 1.15); const no = this.nb = (this.nb || 0) + 1; Object.assign(b, { id: 'g' + no, hp: (26 + no * 5) * (this.net.on ? 1.6 : 1), gap: 34, st: 'chase', ls: 0 }); b.max = b.hp; this.big = b; S.play('roar', 1); W.shake = .5; this.say(this.tx('giant'), 2.6); this.bar(1); }
  bar(k) { this.hud.bar.classList.toggle('on', k > 0); this.hud.bh.style.width = Math.max(0, k) * 100 + '%'; }
  step(dt) {
    const W = this.W, G = this.G, c = this.city, net = this.net; this.t += dt; this.roll0 = (this.roll0 || 0) * Math.exp(-dt * 4); this.bump = (this.bump || 0) * Math.exp(-dt * 9);
    // 速さ
    if (this.jam > 0) { this.jam -= dt; if (((this.jt = (this.jt || 0) - dt) < 0)) { this.jt = rnd(.25, .7); this.bump = .03; S.play('empty', .8, 0, .5); } if (this.jam <= 0) { this.say(this.tx('run'), 1.6); S.play('gun', .5, 0, .6); } }
    const want = this.end ? 9.5 : this.jam > 0 ? 5.4 : 9.0 + Math.sin(this.s * .013) * .7; this.v += (want - this.v) * (1 - Math.exp(-dt * (this.t < 4 ? .55 : 1.1))); this.s += this.v * dt; if (net.live && net.peer && net.peer.k === net.key && !net.host && net.peer.s > 0) this.s += clamp(net.peer.s + .12 * this.v - this.s, -3, 3) * Math.min(1, dt * 1.6);
    const o = this.h; this.place(dt); const dh = wrap(this.h - this.yb); this.yb = this.h; W.yaw += dh; W.tyaw += dh; { const r = wrap(W.tyaw - this.h), q = clamp(r, -1.45, 1.45); W.tyaw += q - r; } S.engine(this.jam > 0 ? .16 : .24, this.jam > 0 ? .62 + .12 * Math.sin(this.t * 17) : .85 + this.v * .035);
    c.step(W.pos, W.time); if (!this.end) this.script(); this.move(dt); this.cling(dt); this.bigStep(dt); this.tr.step(dt);
    for (const r of [...this.rag]) { r.life -= dt; if (r.life < 1) r.a.own.uZ.value.y = 1 - r.life; if (r.life <= 0) { this.rag.splice(this.rag.indexOf(r), 1); r.a.free(); } }
    this.gm.forEach(m => { m.visible = Math.abs(m.s - this.s) < 70 && !this.boom[m.i]; if (!this.boom[m.i] && net.on && net.take('x' + m.i)) this.explode(m, 1); });
    if (this.mate) { const p = net.live && net.peer && net.peer.k === net.key ? net.peer : null; this.mate.root.visible = this.mate.gun.visible = !!p; if (p) { this.mate.set({ ...p, yaw: p.yaw }, this.h); this.mate.root.position.copy(b3.set(-this.seat, .62 - .36, .42)).applyMatrix4(this.car.matrixWorld); this.mate.root.rotation.y = this.h + Math.PI; } }
    if (net.on) Object.assign(net.me, { s: this.s, y: wrap(W.yaw - this.h), p: W.pitch, f: G.st.shots, l: G.life });
    if (!this.end && this.s > c.len - 34) { this.end = 1; this.win(); } const left = Math.max(0, c.len - 34 - this.s); this.hud.dist.style.width = clamp(1 - left / (c.len - 40), 0, 1) * 100 + '%'; const m = Math.round(left / 10) * 10; if (m !== this.lm) { this.lm = m; this.hud.dt.textContent = m + ' m'; }
  }
  move(dt) {
    const c = this.city, net = this.net, L = this.z, near = c.obs.filter(o => o.s > this.s - 75 && o.s < this.s + 20); L.sort((a, b) => b.s - a.s); this.crowd.begin(); let n = 0, front = 99; const M = this.mx ||= new T.Matrix4(), room = this.cl.length < (net.on ? 3 : 2) && !(this.cool > 0) && this.t > 11; this.cool = (this.cool || 0) - dt; let leap = null;
    for (let i = 0; i < L.length; i++) {
      const z = L[i]; if (net.on) { const d = net.take(z.id); if (d && !z.dead) { z.hp -= d; z.hit = 1; if (z.hp <= 0) this.kill(z, 'body', c3.set(0, 0, 1), 0); } }
      if (z.dead) { if (z.st === 'fall') { z.ft += dt; z.lean = Math.min(1.5, z.ft * z.ft * 7); z.y = Math.max(0, .10 * z.ft); z.vs *= Math.exp(-dt * 3); z.s += z.vs * dt; if (z.ft > 2.2) z.dis = clamp((z.ft - 2.2) / .7, 0, 1); if (z.ft > 2.9) { z.gone = 1; } } else z.gone = 1; }
      else {
        const gap = this.s - z.s; front = Math.min(front, gap); z.hit *= Math.exp(-dt * 5); let v = z.sp; if (gap > 38) v += 2.5; else if (gap > 16) v += .7; if (this.v < 8) v = Math.min(v, this.v + 3.2); if (gap < 4.6) v = Math.min(v, this.v + (gap - 3.1) * 1.2); if (z.in) { v = gap < 0 ? 2.5 : v * .8; z.l += (z.tl - z.l) * Math.min(1, dt * .9); if (Math.abs(z.l) < 7) z.in = 0; } v *= 1 - z.hit * .55; z.s += v * dt;
        // 前の者や車をよける。近づくと荷台へ寄ってくる
        const goal = gap < 13 ? this.l + z.tl * clamp(gap / 14, .22, 1) : z.tl; let dl = clamp((goal - z.l) * 1.1, -2.6, 2.6); for (let j = i - 1; j >= 0 && L[j].s - z.s < 1.5; j--) { const q = L[j], d = z.l - q.l; if (Math.abs(d) < .85 && !q.dead) dl += (d >= 0 ? 1 : -1) * (1.9 - Math.abs(d)) * 1.4; } for (const o of near) { const ds = o.s - z.s; if (ds > -1.5 && ds < 7 && Math.abs(o.l - z.l) < o.r + .5) dl += (z.l >= o.l ? 1 : -1) * 4.5; } if (gap < 3 && gap > -3.5) { const d = z.l - this.l; if (Math.abs(d) < 1.75) z.l += (d >= 0 ? 1 : -1) * dt * 9; } if (!z.in) { z.l += dl * dt; z.l = clamp(z.l, -7, 7); }
        if (this.big && !this.big.dead && !z.in && this.big.gap < 13 && gap < this.big.gap + 1) { const d = z.l - this.big.ls; if (Math.abs(d) < 1.5) z.l += (d >= 0 ? 1 : -1) * dt * 5; }
        z.ph = (z.ph + dt * z.pr * .58 * clamp(v / 9.5, .4, 1.3)) % 1; z.yw = lerp(z.yw || 0, Math.atan2(z.in ? -Math.sign(z.l) * 6 : dl, Math.max(2, v)), Math.min(1, dt * 6)); if (room && gap < 4.4 && gap > 1 && !leap && Math.abs(z.l - this.l) < 2.6) leap = z; if (gap > 92) z.gone = 1;
      }
      c.pos(z.s, z.l, a3); z.x = a3.x; z.z = a3.z; z.ry = c.dir(z.s) - (z.yw || 0) + (z.hit > .3 ? .25 * Math.sin(z.seed) : 0); if (z.gone) continue; this.crowd.put(z); if (n < 110 && this.s - z.s < 45 && !z.dead) this.sh.setMatrixAt(n++, M.makeTranslation(z.x, .03, z.z));
    }
    this.z = L.filter(z => !z.gone); this.crowd.end(); this.sh.count = n; this.sh.instanceMatrix.needsUpdate = true; this.front = front; if (leap) this.jump(leap);
    if ((this.gr = (this.gr || 0) - dt) < 0 && L.length) { this.gr = rnd(.35, .9); S.play('groan' + (rnd(4) | 0), clamp(8 / Math.max(3, front), .25, .9), rnd(-.6, .6), rnd(.8, 1.25)); if (rnd() < .3) S.play('shriek', clamp(5 / Math.max(3, front), .15, .6), rnd(-.7, .7), rnd(.9, 1.2)); } S.level(clamp(1.3 - front / 26, 0, 1));
  }
  async jump(z) { // 荷台のうしろに飛びつく
    z.gone = 1; this.cool = lerp(7, 3, clamp(this.s / 1500, 0, 1)) * (this.net.on ? .75 : 1); const W = this.W, id = this.id, a = await W.actor(FULL[z.m], { zombie: true }); if (id !== this.G.run) return a.free(); await a.borrow('moves', 'Sprint'); if (id !== this.G.run) return a.free(); a.acts.Walk = a.acts.Sprint; a.play('Walk', 0, .9);
    const q = new Zombie(W, a, 'r'), used = this.cl.map(k => k.sx), sx = [-.44, .44, 0].find(x => !used.includes(x)) ?? 0; Object.assign(q, { id: z.id, hp: clamp(z.hp, 1, 2), sx, t0: 0, st: 'leap', from: new V3(z.x, 0, z.z), float: true, style: 'reach', hits: 0, cool: 3 }); a.own.uZ.value.z = z.gore; q.root.scale.setScalar(z.h); this.cl.push(q); a.root.position.copy(q.from); a.root.rotation.y = this.h; a.root.updateMatrixWorld(true); S.play('attack', 1, sx, rnd(.9, 1.1)); }
  cling(dt) {
    for (const q of [...this.cl]) { const d = this.net.on ? this.net.take(q.id) : 0; if (d) { q.hp -= d; if (q.hp <= 0) { this.shake(q, new V3(0, .2, 1), 'body', 0); continue; } }
      q.t0 += dt; const k = clamp(q.t0 / .42, 0, 1), y = q.st === 'leap' ? Math.sin(k * Math.PI) * .55 : 0; b3.set(q.sx, .30, -1.72).applyMatrix4(this.car.matrixWorld); q.root.position.lerpVectors(q.from, b3, smooth(0, 1, k)); q.root.position.y = lerp(0, .22, k) + y; q.root.rotation.y = this.h + .08 * Math.sin(q.t * 3); q.lean = lerp(0, .20, k);
      if (k >= 1 && q.st === 'leap') { q.st = 'hang'; this.bump = .05; this.roll0 = -q.sx * .05; S.play('fall', .8, q.sx); this.W.shake = Math.max(this.W.shake, .35); q.a.now.timeScale = .35; }
      if (q.st === 'hang') { q.cool -= dt; q.wind = smooth(.9, .05, q.cool); if (q.cool <= 0) { q.cool = 2.2; q.wind = 0; const all = this.net.live ? (q.sx === 0 ? 1 : Math.sign(q.sx) !== Math.sign(this.seat)) : 1; if (this.net.live && !all) S.play('hit', .5, q.sx); else this.damage(1, q.root.position); } } }
  }
  // 荷台から落とす
  shake(q, dir, part, pop) { this.cl = this.cl.filter(k => k !== q); q.float = false; q.wind = 0; q.lean = 0; this.G.st.kills++; const h = this.h, f = new V3(Math.sin(h), 0, Math.cos(h)); if (pop && part === 'head') { S.play('burst', 1); this.gore.sever(q, 'head', dir); } else S.play('die' + (rnd(2) | 0), .8, 0, rnd(.85, 1.1)); const r = q.collapse(dir.clone().multiplyScalar(-1).setY(0).normalize().multiplyScalar(rnd(2, 3)).setY(1.2), part, { speed: this.v * .72, tone: 0 }); r.thud = v => S.play('fall', .7 * v + .2); this.drop(q); }
  drop(q) { q.life = 4.2; this.rag.push(q); while (this.rag.length > (this.G.soft ? 6 : 10)) { const o = this.rag.shift(); o.a.free(); } }
  async kill(z, part, dir, pop) {
    if (z.dead) return; z.dead = 1; z.st = 'wait'; z.vs = z.sp; const near = this.s - z.s < 34; if (!near || this.rag.length + (this.pend || 0) >= (this.G.soft ? 6 : 10)) { z.st = 'fall'; z.ft = 0; if (near) S.play('die' + (rnd(2) | 0), .45, rnd(-.3, .3)); return; }
    this.pend = (this.pend || 0) + 1; const W = this.W, id = this.id, a = await W.actor(CR[z.m], { zombie: true }); this.pend--; if (id !== this.G.run) return a.free(); await a.borrow('moves', 'Sprint'); await a.borrow('moves', 'Run'); if (id !== this.G.run) return a.free();
    const q = new Zombie(W, a, 'r'), clip = z.mv ? 'Run' : 'Sprint'; q.style = ['run', 'reach', 'hang'][z.mv]; q.root.scale.setScalar(z.h); q.root.position.set(z.x, 0, z.z); q.root.rotation.y = z.ry; a.acts[clip].play(); a.acts[clip].time = z.ph * 2 % 1 * a.acts[clip].getClip().duration; a.mix.update(0); q.lt = 0; q.t = z.ph * 2; q.pose(.001); a.root.updateMatrixWorld(true); a.own.uZ.value.z = Math.min(1, z.gore + .4); a.relight(); z.gone = 1;
    if (pop && part === 'head') { S.play('burst', .9, 0, rnd(.9, 1.1)); this.gore.sever(q, 'head', dir); } else S.play('die' + (rnd(2) | 0), .7, rnd(-.3, .3), rnd(.85, 1.15)); const f = dir.clone().multiplyScalar(-1).setY(0).normalize().multiplyScalar(rnd(1.2, 2.4)).setY(rnd(.2, .8)); q.collapse(f, part, { speed: z.sp * .62, tone: .15 }).thud = v => S.play('fall', clamp(6 / (this.s - z.s + 4), .1, .7), rnd(-.3, .3), rnd(.8, 1.1)); this.drop(q);
  }
  bigStep(dt) {
    const b = this.big; if (!b) return; const c = this.city; if (this.net.on && !b.dead) { const d = this.net.take(b.id); if (d) b.hp -= d; } if (b.dead) { b.life -= dt; if (b.life < 1.2) b.a.own.uZ.value.y = 1 - b.life / 1.2; if (b.life <= 0) { b.a.free(); this.big = null; } return; }
    if (b.hp <= 0) { b.dead = 1; b.life = 5; this.bar(0); S.play('roar', 1, 0, .7); this.G.st.kills++; for (let i = 0; i < 3; i++) this.gore.spray(b.at(['Head', 'Spine2', 'Spine'][i]), new V3(0, .5, 1), 24, 4, .045); b.collapse(new V3(rnd(-1, 1), .6, -3), 'body', { speed: this.v * .7, tone: .2 }).thud = () => { S.play('fall', 1, 0, .6); this.W.shake = .6; }; return; }
    this.bar(b.hp / b.max); b.hit *= 1; if (b.st === 'chase') { b.gap += ((b.need > 0 ? 1.95 : 13) - b.gap) * dt * (b.need > 0 ? .42 : 1.4); if (b.need > 0 && b.gap < 3.6) { b.st = 'hit'; b.w = 0; b.pose2 = 'slash'; b.p = 0; S.play('roar', .8, 0, 1.2); } if (!(b.need > 0)) { b.need0 = (b.need0 || 0) - dt; if (b.need0 < 0) b.need = this.net.on ? 9 : 6; } }
    else if (b.st === 'hit') { b.w += dt; b.gap = lerp(b.gap, 2.1, Math.min(1, dt * 4)); b.p = smooth(.55, .8, b.w); if (b.need <= 0) { b.st = 'chase'; b.pose2 = null; b.need0 = 4; b.hit = 1.4; b.gap = Math.max(b.gap, 5); S.play('head', 1); } else if (b.w > .85) { this.bump = .12; this.roll0 = rnd(-.09, .09); this.W.shake = 1.4; S.play('metal', 1); S.play('boom', .4); this.damage(1, b.root.position); b.st = 'chase'; b.pose2 = null; b.need = 0; b.need0 = 5; b.gap = 5; } }
    b.ls += (this.l * .8 - b.ls) * Math.min(1, dt * 1.4); c.pos(this.s - b.gap, b.ls, a3); b.root.position.x = a3.x; b.root.position.z = a3.z; b.root.rotation.y = c.dir(this.s - b.gap); if ((b.ft = (b.ft || 0) - dt) < 0) { b.ft = .34; S.play('fall', clamp(7 / b.gap, .2, 1), 0, .55); if (b.gap < 9) this.W.shake = Math.max(this.W.shake, .16); }
  }
  explode(m, far) { if (this.boom[m.i]) return; this.boom[m.i] = 1; const W = this.W, p = m.position.clone().setY(.6), d = p.distanceTo(W.pos); m.visible = false; S.play('boom', clamp(16 / d, .4, 1)); W.shake = Math.max(W.shake, clamp(9 / d, .2, 1.1)); W.u.gP.value.w = 1.3; W.fx.burst(p, UP, 70, [1, .55, .15], 1, 8, .1); W.fx.burst(p, UP, 18, [.12, .10, .09], 2, 2.4, 1.1); const f = W.flame(p.x, 0, p.z, 3, 4); W.wait(5).then(() => { const i = W.flames.indexOf(f); if (i >= 0) { W.flames.splice(i, 1); f.free(); } });
    if (far) return; this.net.hit('x' + m.i, 1); for (const z of this.z) { if (z.dead) continue; const q = Math.hypot(z.x - p.x, z.z - p.z); if (q < 7.5) { this.net.hit(z.id, 9); this.G.st.kills++; const v = new V3(p.x - z.x, -.3, p.z - z.z).normalize(); this.kill(z, 'body', v, 1); } } if (this.big && !this.big.dead && this.big.root.position.distanceTo(p) < 8) { this.big.hp -= 9; this.big.need -= 9; this.net.hit(this.big.id, 9); } if (d < 3.4) this.damage(1, p); }
  // 撃つ
  shoot() {
    const W = this.W, G = this.G, now = W.time * 1000; if (now - (this.last || 0) < 92 || G.busy) return; if (G.mag <= 0) { S.play('empty', .7); this.last = now; return this.reload(); } this.last = now; G.mag--; G.st.shots++; this.heat = Math.min(1, (this.heat || 0) + .16); clearTimeout(this.ht); this.ht = setTimeout(() => this.heat = 0, 260);
    S.play('rifle', .75, 0, rnd(.96, 1.05)); W.u.gP.value.w = .8; this.arms.shot(true); W.shake = Math.max(W.shake, .10); W.pitch = W.tpitch = clamp(W.tpitch + .0065 + .004 * this.heat, -1.1, 1.1); W.tyaw += rnd(-.006, .006) * (1 + this.heat); this.buzz(9);
    const x = innerWidth / 2 + rnd(-1, 1) * innerHeight * .010 * this.heat, y = innerHeight / 2 + rnd(-1, 1) * innerHeight * .010 * this.heat, dir = W.ray(x, y), c = []; let best = null; const near = (d, o) => { if (d > .2 && (!best || d < best.d)) best = { d, ...o }; };
    for (const q of this.cl) { const p = this.probe(q, x, y, 4); p && near(p.d, { q, ...p }); } if (this.big && !this.big.dead) { const p = this.probe(this.big, x, y, 2); p && near(p.d, { b: this.big, ...p }); }
    for (const m of this.gm) if (!this.boom[m.i] && m.visible) { const o = W.project(a3.copy(m.position).setY(.55), {}); if (o.d > .3 && Math.abs(x - o.x) < .24 * o.px + 4 && Math.abs(y - o.y) < .55 * o.px + 4) near(o.d, { m }); }
    const A = {}, B = {}; for (const z of this.z) { if (z.dead) continue; const s = z.h, fx = Math.sin(z.ry), fz = Math.cos(z.ry), hd = W.project(a3.set(z.x + fx * .34 * s, 1.50 * s, z.z + fz * .34 * s), A); if (hd.d < .3) continue; if (Math.hypot(x - hd.x, y - hd.y) < .15 * s * hd.px + 3) { near(hd.d, { z, part: 'head', p: a3.clone() }); continue; } const bt = W.project(b3.set(z.x, .15, z.z), B), sg = this.seg(x, y, hd, bt); if (sg.d < .23 * s * sg.px + 3) near(sg.z, { z, part: y > lerp(hd.y, bt.y, .55) ? (x > lerp(hd.x, bt.x, .5) ? 'RightLeg' : 'LeftLeg') : 'body', p: W.cam.position.clone().addScaledVector(dir, sg.z) }); }
    const from = c3.set(.09, -.12, -.75).applyMatrix4(W.cam.matrixWorld).clone(), to = W.cam.position.clone().addScaledVector(dir, best ? best.d : 60); if (G.st.shots % 2) this.tr.fire(from, to);
    if (!best) { const t = dir.y < -.004 ? -W.cam.position.y / dir.y : 0; if (t > 0 && t < 50) { const p = W.cam.position.clone().addScaledVector(dir, t); W.fx.burst(p, UP, 5, [1, .7, .35], 1, 2.2, .022); W.fx.burst(p, UP, 3, [.22, .21, .20], 2, .7, .2); } return this.ui(); }
    G.st.hits++; if (best.m) this.explode(best.m); else { const back = dir.clone().negate(), head = best.part === 'head', dmg = head ? 4 : /Leg|Arm/.test(best.part) ? .8 : 1.1, p = best.p || to; this.gore.spray(p, back, head ? 20 : 10, head ? 3 : 2.2); if (head) G.st.heads++; S.play(head ? 'head' : 'hit', head ? .9 : .6, 0, rnd(.88, 1.12));
      if (best.z) { const z = best.z; z.hp -= dmg; z.hit = 1; z.gore = Math.min(1, z.gore + .3); this.net.hit(z.id, dmg); if (z.hp <= 0) { G.st.kills++; this.kill(z, best.part, back, head); } }
      else if (best.q) { const q = best.q; q.hp -= dmg; q.hit = 1; if (head) q.headHit = 1; q.cool = Math.min(3, q.cool + .45); this.gore.wound(q, x, y, .8); this.net.hit(q.id, dmg); if (q.hp <= 0) this.shake(q, back, best.part, head); }
      else { const b = best.b, d = head ? 1.5 : 1; b.hp -= d; b.need -= d; b.hit = .5; b.hitDir = -b.hitDir; this.net.hit(b.id, d); if (rnd() < .5) this.gore.wound(b, x, y, .9); } }
    if (G.mag === 0) S.play('empty', .5); this.ui();
  }
  async reload() { const G = this.G; if (G.busy || G.mag === RMAG || !G.on || G.hold) return; const id = this.id; G.busy = 1; S.play('reload', .9, 0, .85); this.hud.rel.classList.add('spin'); await this.W.anim(1.55, t => this.arms.rl = t); this.arms.rl = 0; this.hud.rel.classList.remove('spin'); G.busy = 0; if (id !== G.run) return; G.mag = RMAG; this.ui(); }
  again() { // 続ける：飛びついた者を振り落とし、群れを引き離す
    for (const q of [...this.cl]) { this.net.hit(q.id, 9); this.shake(q, new V3(Math.sin(this.h), .2, Math.cos(this.h)), 'body', 0); } for (const z of this.z) if (this.s - z.s < 24) z.s -= 22; this.cool = 3; if (this.big && !this.big.dead) { this.big.gap = 18; this.big.need = 0; this.big.need0 = 4; this.big.st = 'chase'; this.big.pose2 = null; } }
  stop() { const W = this.W; S.engine(0); if (!this.city) return; W.flat = 0; W.light0 = null; W.roll = 0; [this.city.g, this.car, this.sh].forEach(o => W.scene.remove(o)); (this.cl || []).forEach(q => q.a.free()); (this.rag || []).forEach(q => q.a.free()); this.cl = []; this.rag = []; this.z = []; if (this.big) { this.big.a.free(); this.big = null; } (this.gm || []).forEach(m => m.free()); this.gm = []; if (this.mate) { this.mate.free(); this.mate = null; } this.crowd.t.forEach(t => t.M.visible = false); W.clearFlames(); this.bar(0); }
}
