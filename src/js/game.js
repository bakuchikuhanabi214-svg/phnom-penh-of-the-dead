import { World, T, V3, clamp, smooth, lerp, rnd } from './engine.js';
import { Zombie, Human, Boss } from './actors.js';
import { Arms } from './arms.js';
import { Gore, BLOOD } from './gore.js';
import * as S from './audio.js';
import { hurt, wipe, ready as lens } from './hurt.js';
import { tx, setLang, apply, lang } from './text.js';
import { Net, clean } from './net.js';
import { Mate } from './mate.js';
import { Ride, RMAG, RNAMES } from './ride.js';
import * as K from './perk.js';
import * as R from './rank.js';
import { cuff, COS, WHO } from './wear.js';
import { Stage } from './stage.js';
import * as M from './match.js';
import { LINES } from './story.js';

const $ = s => document.querySelector(s), W = new World($('#cv')), gore = new Gore(W), arms = W.vm = new Arms(W);
const MAXLIFE = 5, MAG = 8;

// 敵の書き方：[種類, 左右(-1〜1), 距離, 遅れ秒, 出てくる角度(左が負、180は背後)]
// w:歩く r:走る c:はう t:投げる h:ヘルメット s:暗がりに立ち、光が当たると走り出す
const CH = [
  { s: 4, from: 0, to: 6, z: ['z_m09', 'z_f03', 'z_m14', 'z_f12'], h: 'z_m11', civ: 'c_f11', ground: 0, hw: 1.15, time: '01:10',
    look: { gFog: [.010, .013, .015], gTint: [.90, 1.0, .98], gP: [.70, 1.05, .028, 0], gL: [.58, 0, 1, .62] }, torch: 2.5, props: [],
    waves: {
      0: [['s', .1, 9, 1.5]],
      1: [['w', -.5, 9, .5], ['w', 0, 5, 7, 180]],
      2: [['heart', .5, 4, .3], ['c', -.2, 8, .5], ['s', .5, 9, 0], ['w', .3, 10, 5]],
      3: [['civ', 0, 6.5, .4], ['r', 0, 6, 7, 180]],
      4: [['blackout', 0, 0, 1.2], ['w', 0, 2.6, 3.0], ['c', .4, 8, 5], ['w', 0, 5, 8, 180]],
      5: [['gun', -.5, 4, .3], ['s', -.4, 8, 0], ['s', .5, 10, 0], ['h', 0, 11, 4]],
    },
    last: [['blackout', 0, 0, 1.4], ['r', 0, 9, 3], ['r', 0, 7, 5.5, 180], ['w', -.5, 7, 7], ['c', .4, 7, 9], ['r', .2, 10, 12], ['w', 0, 5, 13, 180], ['h', 0, 9, 16], ['r', -.3, 11, 19]] },
  { s: 1, from: 4, to: 11, z: ['z_f02', 'z_m10', 'z_m16', 'z_f03', 'z_biz'], h: 'z_m11', civ: 'c_f05', ground: 0, hw: 2.4, time: '02:00',
    look: { gFog: [.013, .012, .012], gTint: [.95, .92, .88], gP: [.55, 1.35, .021, 0], gL: [.11, 0, .30, .85] }, torch: 2.1,
    boss: { m: 'b_cook', sc: 1.42, hp: 24, type: 'cook', nm: 'b1', wait: 7.5 },
    props: [['tuk', 2.1, 5, 6, .7], ['tuk', -2.9, 8, 7, -2.3], ['fire', 2.9, 10, 7]],
    waves: {
      4: [['s', -.7, 9, 0], ['w', .5, 9, 1], ['w', 0, 5.5, 6, 160]],
      5: [['civ', .2, 6.5, 0], ['w', -.7, 9, 5], ['r', 0, 8, 9, -110]],
      6: [['heart', -.4, 4.5, .5], ['c', .4, 7, 0], ['c', -.3, 9, 3], ['h', .2, 11, 4]],
      7: [['blackout', 0, 0, 1], ['r', 0, 10, 3], ['r', 0, 8, 6, 180], ['w', .7, 8, 6]],
      8: [['gun', .5, 4.5, .4], ['h', -.2, 9, 0], ['s', .7, 9, 0], ['w', 0, 5, 5, -90]],
      9: [['t', .5, 9, 0], ['w', -.5, 8, 1.6], ['r', 0, 13, 5], ['c', 0, 6, 7, 180]],
      10: [['civ', -.2, 6.5, 0], ['r', .6, 12, 5], ['w', 0, 5, 8, 100], ['heart', .4, 4.5, 1]],
    } },
  { s: 2, from: 4, to: 11, z: ['z_biz', 'z_f12', 'z_m09', 'z_nurse', 'z_m14'], h: 'z_m11', civ: 'c_m20', ground: .12, hw: 1.5, time: '02:45',
    look: { gFog: [.009, .014, .015], gTint: [.80, .96, .95], gP: [.5, 1.35, .021, 0], gL: [.12, 0, .30, .85] }, torch: 2.2,
    boss: { m: 'b_driver', sc: 1.65, hp: 30, type: 'driver', nm: 'b2', wait: 8 },
    props: [['tuk', 3.9, 6, 8, .5], ['fire', 3.8, 8, 8], ['tuk', 3.8, 10, 9, 2.2]],
    waves: {
      4: [['s', 0, 8, 0], ['s', .6, 10, 0], ['c', -.5, 7, 5]],
      5: [['gun', -.5, 4.5, .3], ['civ', .2, 6.5, 0], ['h', -.4, 9, 5], ['w', 0, 5, 8, 180]],
      6: [['r', 0, 12, 0], ['r', 0, 8, 4, 180], ['r', -.5, 13, 7], ['heart', .3, 4.5, 1]],
      7: [['blackout', 0, 0, .8], ['w', 0, 2.8, 2.6], ['t', .4, 9, 4], ['c', 0, 6, 7, 180]],
      8: [['civ', -.2, 6.5, 0], ['w', 0, 5, 5, 85], ['w', 0, 5, 7, -85], ['h', .2, 9, 9]],
      9: [['h', -.4, 9, 0], ['s', .5, 10, 0], ['r', 0, 13, 5], ['c', 0, 6, 8, 160], ['gun', .5, 4.5, 1]],
      10: [['w', -.6, 8, 0], ['w', .6, 8, .6], ['r', 0, 9, 5, 180], ['t', .2, 9, 5], ['heart', -.4, 4.5, 1]],
    } },
  { s: 5, from: 0, to: 6, z: ['z_helm', 'z_biz', 'z_f02', 'z_m10', 'z_m16'], h: 'z_m11', civ: 'c_m20', ground: 0, hw: 3.4, time: '03:30',
    look: { gFog: [.010, .012, .020], gTint: [.88, .95, 1.05], gP: [.68, 1.05, .011, 0], gL: [.68, 0, 1, .62] }, torch: 3,
    boss: { m: 'b_hunter', sc: 1.22, hp: 26, type: 'hunter', nm: 'b3', wait: 7 },
    props: [['fire', 2.6, 2, 8], ['tuk', 3.0, 3, 8, 1.2]],
    waves: {
      0: [['s', -.5, 10, 0], ['s', .3, 12, 0], ['w', .6, 9, 5]],
      1: [['r', .4, 14, .3], ['r', 0, 11, 3.5, 120], ['h', -.4, 10, 5]],
      2: [['gun', .2, 4.5, .3], ['c', -.5, 7, 0], ['c', .5, 9, 1], ['t', .7, 10, 3], ['w', 0, 5, 8, 180]],
      3: [['civ', .1, 6.5, 0], ['r', -.6, 13, 5], ['r', 0, 10, 8, -120], ['heart', -.3, 4.5, 1]],
      4: [['blackout', 0, 0, .8], ['r', 0, 11, 2.6], ['r', 0, 10, 4.6, 180], ['r', .3, 12, 7], ['s', -.5, 8, 0]],
      5: [['heart', .3, 4.5, .4], ['gun', -.3, 4.5, .4], ['h', 0, 9, 0], ['t', .5, 9, 3], ['w', 0, 6, 8, 180]],
    } },
  { s: 3, from: 5, to: 12, z: ['z_nurse', 'z_m14', 'z_f03', 'z_helm', 'z_f12'], h: 'z_m11', civ: 'c_f11', ground: 0, hw: 2.8, time: '04:30',
    look: { gFog: [.011, .011, .022], gTint: [.84, .86, 1.0], gP: [.5, 1.35, .017, 0], gL: [.15, 0, .34, .82] }, torch: 2.3,
    boss: { m: 'b_bride', sc: 1.34, hp: 36, type: 'bride', nm: 'b4', wait: 7 },
    props: [['fire', 3.2, 6, 7], ['tuk', 3.0, 7, 8, 1.1], ['fire', -3.0, 9, 8]],
    waves: {
      5: [['w', -.6, 9, 0], ['w', .6, 9, .6], ['s', 0, 11, 0], ['r', 0, 9, 7, 180]],
      6: [['civ', .3, 6.5, 0], ['r', -.6, 12, 5], ['h', 0, 7, 8, 150], ['heart', 0, 4.5, 1]],
      7: [['gun', .4, 4.5, .2], ['w', 0, 5, 1, 90], ['w', 0, 5, 3.5, -90], ['r', 0, 12, 6], ['h', .4, 9, 8]],
      8: [['blackout', 0, 0, .6], ['w', 0, 2.6, 2.4], ['c', -.4, 7, 4], ['c', .4, 7, 5], ['r', 0, 8, 8, 180]],
      9: [['t', -.5, 9.5, 0], ['t', .5, 9.5, 1.5], ['r', 0, 13, 4], ['c', 0, 6, 7, 180], ['heart', 0, 4.5, 1.4]],
      10: [['h', 0, 9, 0], ['s', .6, 9, 0], ['s', -.6, 9, 0], ['r', 0, 9, 8, 180]],
      11: [['gun', .3, 4.5, .3], ['heart', -.3, 4.5, .3], ['r', 0, 12, 0], ['r', 0, 9, 3.5, 180], ['w', -.6, 8, 4], ['w', .6, 8, 4.4], ['h', 0, 9, 8], ['r', -.3, 13, 11]],
    } },
];

const G = { on: 0, run: 0, ch: 0, life: 5, mag: MAG, shells: 0, z: [], civ: [], shots: [], items: [], boss: null, hold: 1, credit: 3 };
G.mode = 'story'; G.soft = matchMedia('(hover:none)').matches; const net = new Net(); let ride;
const save = { open: 0, sens: 1 };
try { const o = JSON.parse(localStorage.getItem('ppd-save') || '{}'); if (o.open) save.open = [0, 2, 4][o.open] || 0; Object.assign(save, JSON.parse(localStorage.getItem('ppd-save2') || '{}')); } catch {}
const store = () => { try { localStorage.setItem('ppd-save2', JSON.stringify(save)); } catch {} };
class Stop extends Error {}
addEventListener('unhandledrejection', e => { if (e.reason instanceof Stop) e.preventDefault(); });
const live = id => { if (id !== G.run) throw new Stop(); };
const wait = async s => { const id = G.run; await W.wait(s); live(id); };
const until = async f => { const id = G.run; while (!f()) { await W.wait(.08); live(id); } };
const buzz = n => { try { navigator.vibrate && navigator.vibrate(n); } catch {} };

// ---- 小道具 ----
const mat = (c, r = .6, m = 0) => new T.MeshStandardMaterial({ name: 'gun', color: c, roughness: r, metalness: m });
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); return o; };
function prop(group, glow = 0) {
  const own = { uA: { value: [0,1,2,3,4,5].map(() => new V3(.11,.11,.11)) }, uZ: { value: new T.Vector4() }, uGlow: { value: new V3(glow, glow * .8, glow * .3) } };
  W.patch(group, own, false); group.dressed = () => W.patch(group, own, false); W.scene.add(group); group.own = own; group.free = () => { W.scene.remove(group); group.traverse(o => o.isMesh && o.material.dispose()); }; return group;
}
const make = {
  durian() { const g = new T.Group(), m = mat('#8d9a2c', .8), n = new T.IcosahedronGeometry(.16, 1), p = n.attributes.position, seen = {}; g.add(mesh(new T.SphereGeometry(.16, 12, 9), m)); const c = new T.ConeGeometry(.035, .075, 5); for (let i = 0; i < p.count; i++) { const v = new V3().fromBufferAttribute(p, i), k = v.toArray().map(x => x.toFixed(2)).join(); if (seen[k]) continue; seen[k] = 1; const o = mesh(c, m); o.position.copy(v).multiplyScalar(1.12); o.quaternion.setFromUnitVectors(new V3(0,1,0), v.normalize()); g.add(o); } g.add(mesh(new T.CylinderGeometry(.02, .025, .12, 6), mat('#6b4a24'), 0, .2, 0)); return g; },
  knife() { const g = new T.Group(); g.add(mesh(new T.BoxGeometry(.36, .2, .012), mat('#6d6f70', .34, .55), .2, 0, 0), mesh(new T.BoxGeometry(.34, .055, .0132), mat('#3a0806', .3, .1), .205, -.072, 0), mesh(new T.CylinderGeometry(.022, .022, .2, 8).rotateZ(Math.PI / 2), mat('#4a2c16'), -.08, .04, 0)); g.scale.setScalar(1.25); return g; },
  flower() { const g = new T.Group(), a = mat('#d6286b', .7), b = mat('#f0a8c2', .7), c = mat('#3f7a35', .8); for (let i = 0; i < 11; i++) { const v = new V3(rnd(-1, 1), rnd(-.2, 1), rnd(-1, 1)).normalize().multiplyScalar(.12); g.add(mesh(new T.IcosahedronGeometry(.062, 0), i % 3 ? a : b, v.x, v.y, v.z)); } g.add(mesh(new T.ConeGeometry(.1, .3, 8).rotateX(Math.PI), c, 0, -.16, 0)); return g; },
  heart() { const g = new T.Group(); g.add(mesh(new T.BoxGeometry(.42, .3, .2), mat('#f3f1e8', .5))); const m = mat('#0b8f4e', .5); for (const z of [.101, -.101]) g.add(mesh(new T.BoxGeometry(.2, .065, .01), m, 0, 0, z), mesh(new T.BoxGeometry(.065, .2, .01), m, 0, 0, z)); g.add(mesh(new T.TorusGeometry(.07, .014, 6, 12, Math.PI), m, 0, .15, 0)); return g; },
  gun() { const g = new T.Group(), r = mat('#c21f1a', .5), b = mat('#d9a93a', .3, .5); for (const x of [-.12, 0, .12]) g.add(mesh(new T.CylinderGeometry(.05, .05, .2, 12), r, x, .06, 0), mesh(new T.CylinderGeometry(.053, .053, .08, 12), b, x, -.08, 0)); return g; },
  helmet(m = '#c4231c') { const g = new T.Group(); g.add(mesh(new T.SphereGeometry(.142, 20, 12, 0, Math.PI * 2, 0, Math.PI * .56), new T.MeshStandardMaterial({ color: m, roughness: .22, metalness: .1, side: T.DoubleSide })), mesh(new T.TorusGeometry(.141, .008, 6, 24).rotateX(Math.PI / 2), mat('#16161a'), 0, -.024, 0)); const v = mesh(new T.CylinderGeometry(.145, .15, .012, 20, 1, false, -.9, 1.8), mat('#16161a'), 0, .012, .03); g.add(v); return g; },
};
async function tuk(burnt) { const g = (await W.load('tuk')).scene.clone(); g.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.color && burnt && o.material.color.multiplyScalar(.13); } }); const w = new T.Group(); const b = new T.Box3().setFromObject(g), c = b.getCenter(new V3()); g.position.sub(c); w.add(g); w.h = b.max.y - b.min.y; return w; }

// ---- 画面の表示 ----
const hud = { life: $('#life'), mag: $('#mag'), say: $('#say'), rel: $('#rel'), bar: $('#boss') };
const story = () => G.mode !== 'ride', maxL = () => story() ? K.life() : MAXLIFE, magN = () => story() ? K.mag() : RMAG;
function ui() {
  if (hud.life.children.length !== maxL()) hud.life.innerHTML = '<i></i>'.repeat(maxL()); [...hud.life.children].forEach((e, i) => e.classList.toggle('on', i < G.life)); hud.mag.textContent = G.shells || G.mag; $('#mt').textContent = G.shells ? tx('shotgun') : G.mode === 'ride' && ride.w && ride.w !== 'ak' ? tx('w_' + ride.w) : ''; $('#qt').classList.toggle('has', G.mode === 'ride' && !!ride.sp);
  hud.rel.classList.toggle('need', !G.shells && G.mag === 0); W.low1 = G.on ? clamp((3 - G.life) / 3, 0, 1) : 0; if (G.mode !== 'ride') arms.sg = G.shells > 0;
}
let sayT; function say(text, s = 2.8) { clearTimeout(sayT); hud.say.textContent = text; void hud.say.offsetWidth; hud.say.classList.add('on'); sayT = setTimeout(() => hud.say.classList.remove('on'), s * 1000); }
const show = (id, on = true) => $(id).classList.toggle('on', on);
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const bearing = p => wrap(Math.atan2(-(p.x - W.pos.x), -(p.z - W.pos.z)) - W.yaw); // 左が正
const panOf = p => clamp(-Math.sin(bearing(p)) * 1.1, -1, 1);
const near3 = p => clamp(3.2 / Math.max(.8, Math.hypot(p.x - W.pos.x, p.z - W.pos.z)), .16, 1);
const cry = (n, p, v = 1, r = 1) => S.play(n, v * (.35 + .65 * near3(p)) * (Math.abs(bearing(p)) > 1.9 ? .75 : 1), panOf(p), r);

// ---- 撃つ（いつも画面の中央） ----
let lastShot = -999; const lx = new V3(), ly = new V3(), UPV = new V3(0, 1, 0);
const seg = (x, y, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy, t = l ? clamp(((x - a.x) * dx + (y - a.y) * dy) / l, 0, 1) : 0; return { d: Math.hypot(x - a.x - dx * t, y - a.y - dy * t), z: lerp(a.d, b.d, t), px: lerp(a.px, b.px, t) }; };
const LIMB = [['Hips','Neck',.17,'body'],['LeftArm','LeftForeArm',.062,'LeftArm'],['LeftForeArm','LeftHand',.055,'LeftArm'],['RightArm','RightForeArm',.062,'RightArm'],['RightForeArm','RightHand',.055,'RightArm'],['LeftUpLeg','LeftLeg',.10,'LeftLeg'],['LeftLeg','LeftFoot',.075,'LeftLeg'],['RightUpLeg','RightLeg',.10,'RightLeg'],['RightLeg','RightFoot',.075,'RightLeg']];
function probe(b, x, y, slack) {
  const s = b.root.scale.x, L = b.lost || {}; if (!L.head) { const h = W.project(b.at('Head', lx).lerp(b.at('HeadTop_End', ly), .45), {}); if (h.d > .2 && Math.hypot(x - h.x, y - h.y) - .125 * s * h.px < slack) return { part: 'head', d: h.d - .1, p: b.at('Head').lerp(b.at('HeadTop_End', ly), .4) }; }
  let best = null; for (const [a, c, r, part] of LIMB) { if (L[a]) continue; const A = W.project(b.at(a, lx), {}), C = W.project(b.at(c, ly), {}); if (A.d < .15 && C.d < .15) continue; const q = seg(x, y, A, C), e = q.d - r * s * q.px; if (q.z > .15 && e < slack && (!best || e < best.e)) best = { part, d: q.z, e }; }
  if (best) best.p = W.cam.position.clone().addScaledVector(W.ray(x, y), best.d); return best;
}
function shoot() {
  if (!G.on || G.hold || G.down) return; if (G.mode === 'ride') return ride.shoot(); const now = W.time * 1000; if (!G.on || G.hold || now - lastShot < (G.shells ? 620 : 190) || G.busy) return; if (G.shells <= 0 && G.mag <= 0) { S.play('empty', .7); lastShot = now; return reload(); }
  lastShot = now; const sg = G.shells > 0, x = innerWidth / 2, y = innerHeight / 2; sg ? G.shells-- : G.mag--; G.st.shots++; G.noise = W.time;
  S.play(sg ? 'shot' : 'gun', sg ? 1 : .85, 0, rnd(.96, 1.04)); W.u.gP.value.w = sg ? 1.5 : 1; arms.sg = sg; arms.shot(sg); W.shake = Math.max(W.shake, sg ? .3 : .10); W.pitch = W.tpitch = clamp(W.tpitch + (sg ? .035 : .013), -1.2, 1.2); W.tyaw += rnd(-.005, .005); buzz(sg ? 35 : 12);
  const rays = sg ? Array.from({ length: 8 }, () => { const a = rnd(6.3), r = Math.sqrt(Math.random()) * innerHeight * .055; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; }) : [[x, y]]; let hit = false; const done = new Map();
  for (const [rx, ry] of rays) {
    let far = false; for (const q of [...G.shots, ...G.items]) { const o = W.project(q.m.position, {}); if (o.d > .1 && Math.hypot(rx - o.x, ry - o.y) < Math.max(q.r * o.px, 14)) { hit = far = true; q.hit(1); break; } } if (far) continue;
    const c = []; for (const z of G.z) if (!z.gone && z.rise > .3 && !(z.dead && z.fall > .5)) { const p = probe(z, rx, ry, 3); p && c.push({ z, ...p }); }
    if (G.boss && !G.boss.dead && G.boss.vis) { const o = W.project(G.boss.wp, {}); if (G.boss.wk > .5 && o.d > 0 && Math.hypot(rx - o.x, ry - o.y) < Math.max(.15 * G.boss.root.scale.x * o.px, 15)) c.push({ boss: 1, weak: 1, d: o.d - .4, p: G.boss.wp.clone() }); else { const p = probe(G.boss, rx, ry, 2); p && c.push({ boss: 1, ...p }); } }
    for (const h of G.civ) if (!h.dead && !h.safe) { const p = probe(h, rx, ry, 0); p && c.push({ civ: h, ...p }); }
    c.sort((a, b) => a.d - b.d); const k = c[0], dir = W.ray(rx, ry);
    if (!k) { const n = W.cur && W.cur.hit(dir); if (n && n < 45) { const p = W.cam.position.clone().addScaledVector(dir, n * .97), b = dir.clone().negate(); W.fx.burst(p, b, sg ? 2 : 6, [1, .7, .35], 1, 2.4, .022); W.fx.burst(p, b, sg ? 1 : 4, [.25, .23, .21], 2, .7, .22); } continue; }
    hit = true; if (k.civ) { if (!done.has(k.civ)) { done.set(k.civ, 1); hurtCiv(k.civ, dir); } } else if (k.boss) bossHit(k, (sg ? .7 : 1) * K.dmg(), dir); else { zHit(k.z, k, (sg ? .75 : 1) * K.dmg(), rx, ry, dir, sg); const q = K.n('pierce') && c.find(q => q.z && q.z !== k.z); if (q) zHit(q.z, q, (sg ? .5 : .75) * K.dmg(), rx, ry, dir, sg); }
  }
  if (hit) G.st.hits++; if (G.mag === 0 && !G.shells) S.play('empty', .5); ui();
}
async function reload() { if (G.mode === 'ride') return ride.reload(); if (G.down || G.busy || G.mag >= magN() || !G.on || G.hold || G.shells) return; G.busy = 1; S.play('reload', .9); hud.rel.classList.add('spin'); await W.anim(K.load(), t => arms.rl = t); arms.rl = 0; hud.rel.classList.remove('spin'); G.busy = 0; G.mag = magN(); ui(); }

function zHit(z, k, dmg, x, y, dir, sg) {
  const to = dir.clone().negate(), head = k.part === 'head'; if (z.st === 'still') wake(z);
  if (z.dead) { gore.spray(k.p, to, 8, 2); return; }
  if (head && z.helmet) { const h = z.helmet; z.helmet = null; W.scene.attach(h); fling(h, to); S.play('ding', 1); W.fx.burst(k.p, to, 12, [1, .85, .5], 1, 3, .025); z.headHit = 1; z.wind = 0; z.st = 'walk'; z.cool = .6; return; }
  gore.wound(z, x, y, head ? .8 : sg ? 1.1 : 1); gore.spray(k.p, to, head ? 26 : 14, head ? 3 : 2.2); gore.spray(k.p, dir, 8, 3); if (Math.random() < .7) gore.wall(k.p, dir); S.play(head ? 'head' : 'hit', head ? .9 : .75, 0, rnd(.88, 1.1));
  z.a.own.uZ.value.z = Math.min(1, z.a.own.uZ.value.z + .3); z.hit = head ? .6 : 1; z.hitDir = rnd() < .5 ? 1 : -1; if (head) z.headHit = 1.3; z.push = (sg ? .9 : .45) * (1 + .55 * K.n('push')); z.cool += .15 * K.n('push'); if (head && !sg && K.n('head') && G.hs !== G.st.shots) { G.hs = G.st.shots; G.mag = Math.min(magN(), G.mag + 1); } if (z.st === 'wind') { z.st = 'walk'; z.wind = 0; z.cool = .45; }
  (z.dmg ||= {})[k.part] = (z.dmg[k.part] || 0) + dmg; { const d = head ? dmg * 4 : k.part === 'body' ? dmg : dmg * .55; z.hp -= d; net.hit(z.id, d); } if (head) G.st.heads++;
  if (/Arm$/.test(k.part) && z.dmg[k.part] >= 1.9 && !(z.lost || {})[k.part.replace('Arm', 'ForeArm')]) gore.sever(z, k.part.replace('Arm', 'ForeArm'), to);
  if (/Leg$/.test(k.part) && z.dmg[k.part] >= 1.9 && z.kind !== 'c' && z.hp > 0) return cripple(z);
  if (z.hp <= 0) kill(z, head, to, sg || z.dmg.head > 1.9 || rnd() < .62, k.part);
}
async function cripple(z) { // 足をやられたら、はって追ってくる
  z.kind = 'c'; z.st = 'fall'; z.hp = Math.max(z.hp, 1.5); z.wind = 0; cry('die0', z.root.position, .7, .9); const l = z.lean, p = z.root.position; z.lay = .15; gore.pool(z.at('Hips'), .7);
  await W.anim(.7, t => { const e = t * t; z.lean = lerp(l, 1.42, e); z.prone = t > .45 ? 1 : 0; }); if (z.dead || z.gone) return; z.prone = 1; z.speed = .8 + G.ch * .05; z.st = 'walk'; z.cool = .6;
}
function fling(o, dir) { const v = new V3(-dir.x * 2 + rnd(-1.5, 1.5), 3.4, -dir.z * 2), f = dt => { v.y -= 9 * dt; o.position.addScaledVector(v, dt); o.rotation.x += dt * 9; o.rotation.z += dt * 6; if (o.position.y < W.ground + .1 && v.y < 0) { v.y *= -.35; v.x *= .5; v.z *= .5; } if ((o.lf = (o.lf || 0) + dt) > 2.4) { W.tick.delete(f); o.free ? o.free() : W.scene.remove(o); } }; W.tick.add(f); }
async function kill(z, head, dir, pop, part) {
  z.st0 = z.st; z.dead = 1; z.st = 'dead'; z.wind = 0; G.st.kills++; { const b = K.blood(); if (b && !G.boss?.dead && ++G.vk >= b) { G.vk = 0; if (G.life > 0 && G.life < maxL()) { G.life++; S.play('item', .4); ui(); } } } net.hit(z.id, 99); // 倒したことを相手にも確実に伝える
  if (z.helmet) { const h = z.helmet; z.helmet = null; W.scene.attach(h); fling(h, new V3(0, 0, 1)); }
  if (head && pop) { S.play('burst', 1, 0, rnd(.9, 1.1)); gore.sever(z, 'head', dir); gore.wall(z.at('Neck'), dir.clone().negate(), 6); } else cry('die' + (rnd(2) | 0), z.root.position, .8, rnd(.8, 1.1));
  // 弾の来た向きと、当たった場所の衝撃を体に渡す
  const f = dir.clone().negate().setY(0).normalize(), pw = pop ? rnd(2.6, 3.6) : rnd(1.5, 2.4); f.multiplyScalar(pw).setY(head ? rnd(.1, .5) : rnd(.2, .9));
  const rg = z.collapse(f, part || (head ? 'head' : 'body'), { speed: z.st0 === 'walk' ? z.speed * .9 : 0 }); rg.thud = v => S.play('fall', (.35 + .5 * v) * near3(z.root.position) + .1, panOf(z.at('Hips')), rnd(.85, 1.1)); await W.wait(1.5); if (z.gone) return;
  gore.pool(z.at(head ? 'Neck' : 'Spine1'), rnd(1, 1.5)); z.still2 = 1; G.dead.push(z); while (G.dead.length > 3) fade(G.dead.shift());
}
async function fade(z) { if (z.gone) return; await W.anim(1.6, t => z.a.own.uZ.value.y = t); drop(z); }
function drop(z) { if (z.gone) return; z.gone = 1; G.z = G.z.filter(a => a !== z); G.civ = G.civ.filter(a => a !== z); G.dead = G.dead.filter(a => a !== z); z.a.free(); }
function damage(n = 1, from) {
  if (!G.on || G.hold || G.inv > 0 || G.down) return; G.life = Math.max(0, G.life - n); const lucky = G.life <= 0 && story() && K.n('luck') && !G.lk; if (lucky) { G.life = G.lk = 1; say(tx('lucky'), 2.4); } G.inv = lucky ? 2.5 : 1; G.st.hurt++; W.shake = Math.max(W.shake, .75); const an = from ? bearing(from) : rnd(-.6, .6), sd = Math.abs(Math.sin(an)) > .2 ? Math.sign(Math.sin(an)) : rnd() < .5 ? 1 : -1; W.hitT = 1; W.slowmo = .16; W.knock = -sd * .26; W.pitch = W.tpitch = clamp(W.tpitch + rnd(-.16, -.08), -1.2, 1.2); W.tyaw -= sd * rnd(.10, .2); S.play('hurt', 1); S.play('burst', .5, clamp(-Math.sin(an), -1, 1), .6); S.play('hit', 1, 0, .5); S.duck(.35); clearTimeout(G.dk); G.dk = setTimeout(() => G.on && !G.hold && S.duck(1), 900); buzz([60, 40, 90]); hurt(an, n);
  ui(); if (G.life <= 0) { if (net.aid) fallen(); else fail(); }
}
// ふたりのとき：倒れても、相手が立っていれば手当てを受けて戻れる
function fallen() { G.down = 9; G.inv = 1e9; G.fire = 0; arms.away = 1; const d0 = G.dn = (G.dn || 0) + 1; W.anim(.9, t => { if (d0 === G.dn) { W.drop = -.75 * t * t; W.tilt = .38 * t * t; } }); say(tx('downed'), 6); }
function downStep(dt) { if (!G.down) return; if (!net.aid) { G.down = 0; G.inv = 0; return fail(); } G.down = Math.max(.001, G.down - dt); if (G.down > .01) return; G.down = 0; G.life = 2; G.inv = 2.5; arms.away = 0; G.dn++; const a = W.drop, b = W.tilt; W.anim(.6, t => { W.drop = a * (1 - t); W.tilt = b * (1 - t); }); if (G.mode === 'ride') ride.again(); else retreat(); wipe(); S.play('item', .7); say(tx('up'), 2); ui(); }
// 相手の体力と、つながりの表示
function mateHud() { const on = net.on; $('#mate').classList.toggle('on', on); if (!on) return; const a = net.all, dot = p => '●'.repeat(clamp(p.l, 0, 9)) + '○'.repeat(clamp(5 - p.l, 0, 5)), many = a.length > 1 || net.start1 > 2, t = !a.length ? tx(net.rand ? 'ropen' : 'lostp') : a.map(q => (many ? (q.p && q.p.nm || net.ros.indexOf(q.id) + 1) + '  ' : q.p && q.p.nm ? q.p.nm + '  ' : '') + (q.p ? dot(q.p) : '…')).join('\n'); if (t !== G.mh) { G.mh = t; $('#mh').textContent = t; } tags(); }
const tg = []; function tags() { // 仲間の頭の上に名前を出す
  let n = 0; if (G.mode === 'ride' && G.on && !ride.film) for (const q of net.all) { const m = (ride.mates || {})[net.ros.indexOf(q.id)]; if (!q.p || !q.p.nm || !m || !m.root || !m.root.visible) continue; const o = W.project(m.at('Head', tv).add(UPV.clone().multiplyScalar(.36)), {}); if (o.d < .35) continue; const e = tg[n] ||= $('#tags').appendChild(document.createElement('b')); e.textContent = q.p.nm; e.hidden = false; e.style.transform = `translate(${Math.round(clamp(o.x, 40, innerWidth - 40))}px,${Math.round(Math.max(o.y, 150))}px) translate(-50%,-100%)`; n++; } for (; n < tg.length; n++) tg[n].hidden = true; }
const tv = new V3();
function hurtCiv(h, dir) { h.dead = 1; S.play('miss', .7); gore.spray(h.at('Spine1'), dir.clone().negate(), 5, 1.4); damage(1); civFall(h); }
async function civFall(h) { h.collapse(new V3(rnd(-1, 1), .2, rnd(.4, 1.2)), 'body', { tone: .8 }); await W.wait(1.6); if (h.gone) return; G.dead.push(h); }

// ---- 本編の難しさ（章ごと） ----
const HARD = { hp: [1.1, 1.3, 1.45, 1.7, 1.95], sp: [1.1, 1.15, 1.18, 1.21, 1.25], wind: [.9, .85, .8, .77, .74], atk: [1, 2, 2, 3, 3], boss: [1, 1.35, 1.5, 1.6, 1.6], more: [1, 2, 2, 3, 2] };
// 台本に足す敵。場所と番号だけで決まるので、二人の画面で同じになる
function more(list, i, n) {
  if (!i && !n) return list; let h = (i * 97 + (+n || 50) * 31 + 7) >>> 0; const r = () => { h = Math.imul(h ^ h >>> 13, 1597334677) + 0x6D2B79F5 >>> 0; return ((h ^ h >>> 16) >>> 0) % 1000 / 1000; }, end = Math.max(...list.map(e => e[3])), far = list.some(e => e[0] === 't'), k = HARD.more[i] + (n === 'L' ? 1 : 0), out = [...list];
  for (let j = 0; j < k; j++) { const b = r() < .28, t = ['w', 'r', 'w', 'c', i > 0 ? 'r' : 'w', i > 1 && !far ? 'h' : 'w'][r() * 6 | 0]; out.push([t, b ? 0 : +(r() * 1.4 - .7).toFixed(2), t === 'r' ? b ? 9 : 12 : b ? 5.5 : 8.5, (far ? 7 : 2.5) + (end + 3) * (j + .4 + r() * .5) / k, b ? 180 : 0]); } return out;
}

// ---- 出現 ----
const slotX = s => s * G.C.hw * .8;
// 収録した人の動きを、敵の種類と体格に合わせて割り当てる
const fem = n => /_f\d|nurse|bride/.test(n), pick = a => a[rnd(a.length) | 0];
async function gait(a, kind) {
  const f = fem(a.name), n = kind === 'r' || kind === 's' ? pick(['Run', 'Sprint']) : kind === 'h' ? 'Slow' : kind === 'civ' ? 'Sprint' : kind === 'float' ? 'Sway' : f ? pick(['LimpF', 'DrunkF']) : pick(['Walk', 'Limp', 'Limp']);
  await a.borrow('moves', n); a.acts.Walk = a.acts[n]; a.rate = { Run: .62, Sprint: .5, Slow: 1.05, Walk: 1.25, Limp: 1.15, LimpF: 1.05, DrunkF: 1.1, Sway: 1 }[n]; if (kind === 'civ') await a.borrow('moves', 'Idle');
}
async function spawn(kind, side, dist, ang = 0, extra = {}) {
  const id = G.run, C = G.C, still = kind === 's', name = extra.model || (kind === 'h' ? C.h : C.z[G.zi++ % C.z.length]);
  const a = await W.actor(name, { zombie: true }); if (id !== G.run) { a.free(); return; }
  await gait(a, kind); if (id !== G.run) { a.free(); return; }
  const z = new Zombie(W, a, still ? 'r' : kind), D = G.ch * .05; z.hp = { w: 4, r: 3, c: 2.5, t: 4, h: 4, s: 3 }[kind] * HARD.hp[G.ch]; z.speed = { w: .82, r: 2.5, c: 1.0, t: .9, h: .92, s: 2.7 }[kind] * (1 + D) * HARD.sp[G.ch] * rnd(.92, 1.1);
  a.play('Walk', 0, { w: .72, r: 2.1, c: .1, t: .7, h: .75, s: 2.2 }[kind] * (1 + D) * HARD.sp[G.ch] * a.rate); a.mix.update(rnd(1.1));
  const P = W.pos, th = -ang * Math.PI / 180, p = a.root.position; if (extra.at) p.copy(extra.at); else p.set(P.x - Math.sin(th) * dist + Math.cos(th) * slotX(side), 0, P.z - Math.cos(th) * dist - Math.sin(th) * slotX(side)); if (!extra.at) p.x = clamp(p.x, P.x - C.hw * 1.5, P.x + C.hw * 1.5);
  if (kind === 'c') { z.prone = 1; z.lean = 1.42; z.lay = .15; }
  z.st = still ? 'still' : 'walk'; z.cool = 0; z.push = 0; z.off = side * .3 || rnd(-.2, .2); z.far = kind === 't' ? dist - 1.5 : 0;
  if (kind === 'h') { const h = prop(make.helmet(['#7c1a15', '#1b2f55', '#8a7420', '#8c8a84'][rnd(4) | 0])); z.B.Head.add(h); z.B.Head.updateWorldMatrix(true, false); const s = new V3(); z.B.Head.getWorldScale(s); h.scale.setScalar(1 / s.x); h.position.copy(z.B.HeadTop_End.position).multiplyScalar(.36); z.helmet = h; }
  a.root.rotation.y = still ? rnd(6.3) : Math.atan2(P.x - p.x, P.z - p.z); a.relight(); z.id = extra.key; if (net.on) z.hp *= 1.3; G.z.push(z); W.scene.updateMatrixWorld(true); if (!still) cry('groan' + (rnd(4) | 0), p, .8, rnd(.75, 1.05)); return z;
}
function wake(z) { if (z.st !== 'still') return; z.st = 'turn'; z.headHit = .6; cry('shriek', z.root.position, 1, rnd(.9, 1.1)); W.anim(.55, t => { z.wind = Math.sin(t * Math.PI) * .7; if (t === 1 && !z.dead && z.st === 'turn') { z.st = 'walk'; z.wind = 0; } }); }
async function blackout() { // 懐中電灯が切れる
  for (const k of [.2, 1, .1, .7, 0]) { W.torchK = k; S.play('click', .5); await wait(rnd(.06, .16)); } say(tx('dark'), 2); S.play('sting', .7); S.duck(.25); await wait(1.9); for (const k of [.6, 0, .9, .2, 1]) { W.torchK = k; S.play('click', .4); await wait(rnd(.05, .13)); } S.duck(1);
}
async function civilian(side, dist, key) {
  const id = G.run, a = await W.actor(G.C.civ, {}); await gait(a, 'civ'); if (id !== G.run) { a.free(); return; }
  const h = new Human(W, a), P = W.pos, p = a.root.position; a.play('Idle', 0, 1.6); p.set(P.x + slotX(side), 0, P.z - dist + 1.2); a.root.rotation.y = Math.atan2(P.x - p.x, P.z - p.z); a.relight(); G.civ.push(h); G.st.civ++; say(tx('help'), 2.4); cry('sob', p, 1);
  const at = p.clone(); at.x = clamp(at.x + (side > 0 ? -1 : 1) * .7, P.x - G.C.hw, P.x + G.C.hw); at.z -= 3; const z = await spawn('w', side, dist, 0, { at, key }); if (z) { z.hp /= HARD.hp[G.ch]; z.prey = h; z.speed = .42 + G.ch * .03; h.hunter = z; }
}
function item(kind, side, dist) {
  const m = prop(make[kind](), .02); m.position.set(W.pos.x + slotX(side), W.ground + .16, W.pos.z - dist); m.rotation.y = rnd(-.5, .5); let look = 0;
  const it = { m, r: .3, hit() { G.items = G.items.filter(i => i !== it); m.free(); if (kind === 'heart') { G.life = Math.min(maxL(), G.life + 1); say(tx('life'), 1.8); S.play('item', .7); } else { G.shells += 5; say(tx('shotgun'), 1.8); S.play('reload'); } ui(); },
    step(dt) { const o = W.project(m.position, {}); look = o.d > 0 && Math.hypot(o.x - innerWidth / 2, o.y - innerHeight / 2) < Math.max(46, .4 * o.px) ? look + dt : 0; m.own.uGlow.value.setScalar(.03 + .03 * Math.sin(W.time * 3) + look * .3); if (look > .45) it.hit(); } }; G.items.push(it);
}
function toss(group, from, dur, o = {}) {
  const m = group, st = from.clone(), side = rnd(-.2, .2); m.position.copy(st); W.scene.add(m);
  const q = { m, r: o.r || .2, hp: o.hp || 1, t: 0, big: o.big,
    hit(d) { q.hp -= d; S.play(o.big ? 'ding' : 'hit', .8); W.fx.burst(m.position, UPV, 8, o.col || [.4, .4, .12], o.big ? 1 : 0, 3, .04); if (q.hp <= 0) { if (o.big) { S.play('boom', 1); W.shake = .8; W.u.gP.value.w = 1.6; W.fx.burst(m.position, UPV, 60, [1, .55, .15], 1, 7, .08); W.fx.burst(m.position, UPV, 16, [.12, .1, .09], 2, 2, 1); } else W.fx.burst(m.position, UPV, 14, o.col || [.45, .4, .1], 0, 3, .05); q.end(); } },
    end() { G.shots = G.shots.filter(a => a !== q); m.free(); },
    step(dt) { q.t += dt / dur; const t = q.t, P = W.cam.position, f = lx.copy(st).sub(P).setY(0).normalize(); if (t >= 1) { q.end(); if (o.big) { S.play('boom', .8); W.shake = 1.4; } return damage(o.big && G.boss && G.boss.aggro ? 2 : 1, st); } m.position.lerpVectors(st, ly.set(P.x + f.x * .35 + side * (1 - t), P.y - .1, P.z + f.z * .35), t); m.position.y += Math.sin(t * Math.PI) * (o.arc ?? .5); m.rotation.x += dt * (o.spin || 7); m.rotation.z += dt * (o.spin || 7) * .4; } };
  G.shots.push(q); cry('whoosh', st, .9); return q;
}

// ---- 毎フレーム ----
let beat = 0, amb = 4;
W.game = dt => {
  input(dt); if (!G.on || G.hold) return; G.inv = Math.max(0, (G.inv || 0) - dt); if (net.on) { downStep(dt); mateHud(); if (G.hold) return; }
  if (G.mode === 'ride') { if (G.fire) shoot(); ride.step(dt); if ((beat -= dt) < 0) { beat = G.life <= 1 ? .62 : .85; if (G.life <= 2) S.play('heart', .8); } return; }
  mateStep(dt); if (net.on) for (const z of [...G.z]) { if (z.dead || !z.id) continue; const d = net.take(z.id); if (!d) continue; if (z.st === 'still') wake(z); z.hp -= d; z.hit = .7; gore.spray(z.at('Spine1'), new V3(0, .2, 1), 8, 2); if (z.hp <= 0) kill(z, false, new V3(net.host ? .5 : -.5, 0, 1).normalize(), 0, 'body'); } const P = W.pos; G.groan = (G.groan || 0) - dt; if (G.fire) shoot();
  let atk = G.z.filter(z => z.st === 'wind').length, danger = 0; const max = HARD.atk[G.ch], near = G.z.filter(z => !z.dead).sort((a, b) => a.dist - b.dist), dirX = Math.sin(W.yaw), cone = .16; const off = [];
  for (const z of near) {
    const r = z.root, p = r.position, head = z.prone ? 1.45 : 0; z.cool -= dt; z.dist = Math.hypot(p.x - P.x, p.z - P.z) - head; const br = Math.abs(bearing(p));
    if (z.helmet) helmetFit(z); if (z.push > .01) { const d = Math.atan2(p.x - P.x, p.z - P.z); p.x += Math.sin(d) * z.push * dt * 1.8; p.z += Math.cos(d) * z.push * dt * 1.8; z.push *= Math.exp(-dt * 7); }
    if (z.st === 'still') { z.lit = br < cone && W.torchK > .5 ? (z.lit || 0) + dt : 0; z.age = (z.age || 0) + dt; if (z.lit > .45 || z.age > 6 || W.time - (G.noise || -9) < .05 && z.dist < 7 && z.age > 1) wake(z); continue; }
    if (z.st === 'fall') continue; const want = Math.atan2(P.x - p.x, P.z - p.z); r.rotation.y += wrap(want - r.rotation.y) * Math.min(1, dt * (z.st === 'turn' ? 9 : 5)); if (z.st === 'turn') continue;
    if (z.prey && !z.prey.dead && !z.prey.gone) { const h = z.prey.root.position, dx = h.x - p.x, dz = h.z - p.z, d = Math.hypot(dx, dz); r.rotation.y = Math.atan2(dx, dz); if (d > .62) { p.x += dx / d * z.speed * dt; p.z += dz / d * z.speed * dt; } else { z.prey.dead = 1; cry('die1', h, 1, 1.5); civFall(z.prey); z.prey = null; z.speed = 1; } continue; }
    z.prey = null; danger = Math.max(danger, clamp(1.3 - z.dist / 8, 0, 1)); const u = Math.atan2(p.x - P.x, p.z - P.z), rs = 1.12 + head, stop = z.far || (z.waiting ? 2.7 : 1.18);
    if (z.st === 'walk') {
      z.waiting = !z.far && atk >= max && z.dist < 4;
      if (z.dist > stop) { const tx0 = P.x + Math.sin(u) * rs + Math.cos(u) * z.off, tz0 = P.z + Math.cos(u) * rs - Math.sin(u) * z.off, dx = tx0 - p.x, dz = tz0 - p.z, d = Math.hypot(dx, dz) || 1, v = z.speed * (z.hit > .3 ? .15 : 1) * (z.kind === 'c' ? .75 + .5 * Math.sin(z.t * 8.4) : 1); p.x += dx / d * v * dt; p.z += dz / d * v * dt; if (z.a.now) z.a.now.timeScale = z.kind === 'r' ? 2.1 : z.kind === 'c' ? .1 : .75; }
      else { if (z.a.now) z.a.now.timeScale = .3; if (z.cool <= 0 && (z.far || atk < max)) { z.st = 'wind'; z.t0 = 0; atk++; cry('attack', p, 1, rnd(.85, 1.05)); } }
      if (z.st === 'walk') z.wind *= Math.exp(-dt * 8);
    } else if (z.st === 'wind') { z.t0 += dt / ((z.far ? 1.1 : z.kind === 'r' ? 1.0 : 1.3) * (br > W.hfov * .5 ? 1.7 : 1) * HARD.wind[G.ch]); z.wind = smooth(0, .8, z.t0); if (z.t0 >= 1) { z.st = 'walk'; z.cool = z.far ? 2.2 : 1.1; if (z.far) toss(prop(make.durian(), 0), z.at('RightHand'), 1.8, { arc: .4 }); else { z.wind = 0; damage(1, p); } } }
if (br > W.hfov * .46 && z.dist < 12) { off.push([bearing(p), z.dist, z.st === 'wind' ? z.t0 : 0]); if ((z.ft = (z.ft || 0) - dt) < 0 && z.dist > 1.3) { z.ft = z.kind === 'r' ? .27 : z.kind === 'c' ? .7 : .55; S.play(z.kind === 'c' ? 'fall' : 'step', clamp(3.4 / z.dist, .25, 1.3), panOf(p), z.kind === 'c' ? 1.5 : rnd(.62, .75)); } }
  }
  if (G.boss && !G.boss.dead && G.boss.vis) { const p = G.boss.root.position, a = bearing(p); if (Math.abs(a) > W.hfov * .46) off.push([a, Math.hypot(p.x - P.x, p.z - P.z) * .6, 0]); } threat(off); S.level(G.boss ? 1 : danger);
  if (G.groan < 0 && near.length) { G.groan = rnd(1.6, 3.8); const z = near[rnd(near.length) | 0]; if (z.st !== 'still') cry('groan' + (rnd(4) | 0), z.root.position, .8, rnd(.72, 1.1)); }
  if ((beat -= dt) < 0) { beat = G.life <= 1 ? .62 : G.life <= 2 ? .85 : 1.2; if (G.life <= 2 || danger > .75) S.play('heart', G.life <= 2 ? .8 : .4); }
  if (!G.quiet && (amb -= dt) < 0) { amb = rnd(5, 12); S.play(['creak', 'far', 'drip', 'drip', 'metal'][rnd(5) | 0], rnd(.25, .6), rnd(-1, 1), rnd(.8, 1.15)); }
  for (const h of G.civ) if (!h.dead && !h.safe && h.hunter && h.hunter.dead) rescue(h);
  for (const q of [...G.shots]) q.step(dt); for (const i of [...G.items]) i.step(dt); if (G.boss) bossStep(dt);
};
// 照準のまわりに、画面の外にいる敵の方向を赤い弧で出す（下＝うしろ）
// 本編での相手：すぐ横に立つ
function mateStep(dt) { if (!net.on) return; Object.assign(net.me, { y: wrap(W.yaw), p: W.pitch, f: G.st.shots, l: G.life }); const m = G.mate; if (!m) return; const p = net.live && net.peer && net.peer.k === net.key ? net.peer : null; m.root.visible = m.gun.visible = m.a.sh.visible = !!p; if (!p) return; m.set(p); const s = net.host ? 1 : -1, k = Math.min(.95, G.C.hw * .62); m.root.position.x = W.pos.x + s * k; m.root.position.z = W.pos.z - .42; m.root.rotation.y = lerp(m.root.rotation.y, Math.PI + clamp(wrap(p.yaw), -1.2, 1.2), Math.min(1, dt * 5)); W.nxt ? m.a.play('Walk', .2, 1) : m.a.play('Idle', .3, .8); }
async function mateMake() { if (G.mate) { G.mate.free(); G.mate = null; } if (!net.on) return; const m = G.mate = await Mate.make(W, prop); m.root.rotation.y = Math.PI; m.shot = a => S.play('gun', .5, net.host ? .7 : -.7, rnd(.95, 1.05)); }
// 次の場所へ進む前に、相手がそろうのを待つ
async function sync(st) { if (!net.on) return; net.me.st = st; let t = 0, told = 0; await until(() => { t += .08; const a = net.all.map(q => q.p); if (!a.length) return t > 1; const ok = a.every(p => p.k === net.key && p.st >= st); if (!ok && t > 1.4 + told * 4) { told++; say(tx('waitp'), 4.2); } return ok || t > (a.every(p => p.k === net.key && p.l <= 0) ? 6 : 30); }); }
const thr = $('#thr'); thr.innerHTML = '<svg viewBox="-110 -110 220 220"></svg>'.repeat(5); [...thr.children].forEach(e => e.innerHTML = '<path d="M-46-84Q0-108 46-84Q0-98-46-84Z"/>');
function threat(l) {
  l.sort((a, b) => a[1] - b[1]); [...thr.children].forEach((e, i) => { const t = l[i]; if (!t) { e.style.opacity = 0; return; } e.style.opacity = clamp(1.25 - t[1] / 12, .35, 1) * (t[2] ? .6 + .4 * Math.sin(W.time * 26) : 1); e.style.transform = `rotate(${-t[0] * 57.3}deg) scale(${t[1] < 4 ? 1.12 : 1})`; });
  const bk = l.some(t => Math.abs(t[0]) > 2.1); $('#bk').classList.toggle('on', bk); $('#qt').classList.toggle('need', l.length > 0); G.off = l;
}
let spin = 0; function about() { // すばやく振り向く。いちばん近い、見えない敵のほうへ（逃走では武器の持ち替え）
  if (G.mode === 'ride') return ride.swap();
  if (!G.on || G.hold || spin || G.mode === 'ride' || G.down) return; const a = G.off && G.off[0] ? G.off[0][0] : Math.PI; spin = 1; let u = 0; S.play('whoosh', .25); W.anim(.26, t => { const e = smooth(0, 1, t); W.tyaw += a * (e - u); u = e; if (t === 1) spin = 0; }); W.anim(.26, t => { W.tpitch *= .9; });
}
const hq = new T.Quaternion(), hq2 = new T.Quaternion();
function helmetFit(z) { if (z.helmet.userData.ok) return; z.helmet.userData.ok = 1; z.B.Head.getWorldQuaternion(hq); z.root.getWorldQuaternion(hq2); z.helmet.quaternion.copy(hq.invert()).multiply(hq2); }
async function rescue(h) {
  h.safe = 1; G.st.saved++; say(tx('thx'), 2.4); h.wave = 1; h.fear = 0; h.a.play('Idle', .2); G.life = Math.min(maxL(), G.life + 1); S.play('item', .4); ui(); await W.wait(1.6); if (h.gone) return; h.a.play('Walk', .2, .9); const x = h.root.position.x, z = h.root.position.z; await W.anim(3, t => { h.root.rotation.y = Math.PI * Math.min(1, t * 5); h.root.position.z = z - t * 6; }); if (!h.gone) await W.anim(.8, t => h.a.own.uZ.value.y = t); drop(h);
}

// ---- ボス ----
const BONE = ['Head', 'Spine2', 'LeftForeArm', 'RightForeArm', 'Spine'];
const core = (() => { const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ transparent: true, depthTest: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: W.u.gT, k: { value: 1 } }, vertexShader: 'varying vec2 u;void main(){u=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float t,k;void main(){float r=length(u)*2.,p=.5+.5*sin(t*7.);float g=exp(-r*r*14.)*1.4+exp(-r*r*4.)*.45;p=pow(p,3.);gl_FragColor=vec4(vec3(.62,.02,.01)*g*(.45+.75*p)*k*smoothstep(1.,.7,r),1.);}' })); m.renderOrder = 9; m.visible = false; W.scene.add(m); return m; })();
async function boss(C) {
  const c = C.boss, id = G.run, a = await W.actor(c.m, { zombie: true, gain: 1.1 }); if (id !== G.run) { a.free(); return; } await gait(a, c.type === 'bride' ? 'float' : 'h'); live(id);
  const b = new Boss(W, a, c.type), P = W.pos, bh = c.hp * HARD.boss[G.ch] * (net.on ? 1.6 : 1); Object.assign(b, { hp: bh, max: bh, sc: c.sc, wp: new V3(), wi: 0, wk: 0, vis: 1, home: c.wait, float: c.type === 'bride', fy: .55, need: 0, aggro: 0 });
  a.root.scale.setScalar(c.sc); a.own.uZ.value.z = .7; a.play('Walk', 0, .7); a.root.position.set(P.x + (C.s === 2 ? .3 : .2), W.ground, P.z - c.wait - 4); G.boss = b; b.walkT = .35;
  if (c.type === 'cook') { const k = make.knife(); prop(k); b.knife = k; hold(b, k, 1); }
  hud.bar.classList.add('on'); $('#bh').style.width = '100%'; S.music('hunt', .55); G.hold = 0;
  S.play(c.type === 'bride' ? 'wail' : 'roar', 1); W.shake = .8; b.pose2 = 'wide';
  const z0 = a.root.position.z; await W.anim(3, t => { a.root.position.z = lerp(z0, P.z - c.wait, t); if (b.float) a.root.position.y = W.ground + b.fy; }); live(id); b.pose2 = null; say(tx('weak'), 2.6); b.wk = 1;
  while (b.hp > 0) { const rage = b.hp < b.max * .5; if (rage && !b.aggro) { b.aggro = 1; S.play(b.float ? 'wail' : 'roar', 1); W.shake = .7; b.pose2 = 'wide'; await wait(1); b.pose2 = null; } b.wi = (b.wi + 1 + (rnd(3) | 0)) % BONE.length; await AI[c.type](b, rage); live(id); if (b.hp > 0) await wait(rage ? .35 : .7); }
  // たおれる
  net.hit('boss', 500); b.dead = 1; b.wk = 0; b.pose2 = null; b.float && (b.float = false); hud.bar.classList.remove('on'); [...G.shots].forEach(q => q.end()); G.z.forEach(z => !z.dead && kill(z, false, new V3(0, 0, 1))); S.music(null); 
  S.play(c.type === 'bride' ? 'wail' : 'roar', 1, 0, .7); if (b.knife) { W.scene.attach(b.knife); fling(b.knife, new V3(0, 0, 1)); b.knife = null; }
  for (let i = 0; i < 6; i++) { gore.spray(b.at(BONE[i % 5]), new V3(rnd(-1, 1), .5, 1), 30, 4, .045); gore.bits(b.at(BONE[i % 5]), new V3(rnd(-1, 1), .5, 1), 2); S.play('head', .7, rnd(-.4, .4), rnd(.7, 1)); b.hit = 1.2; W.shake = .4; b.hitDir *= -1; await wait(.24); }
  W.torchK = 1; b.root.visible = true; if (!b.float) gore.sever(b, 'LeftForeArm', new V3(0, .3, 1)); b.collapse(new V3(rnd(-.6, .6), .3, -1.4), 'body', { tone: 1 }); await wait(1.5); live(id); if (LINES[G.ch].fin) { await radio(LINES[G.ch].fin); live(id); } gore.pool(b.at('Spine1'), 2.6); S.play('fall', 1, 0, .6); W.shake = 1; W.fx.burst(b.at('Hips'), new V3(0, 1, 0), 20, [.16, .012, .01], 2, 2, .7); await wait(2.2); await W.anim(1.8, t => a.own.uZ.value.y = t); a.free(); G.boss = null; core.visible = false; live(id);
}
function hold(b, k, s) { const h = b.B.RightHand; h.updateWorldMatrix(true, false); const w = new V3(); h.getWorldScale(w); h.add(k); k.scale.setScalar(1.25 / w.x * b.sc * s); const m = b.B.RightHandMiddle1; k.position.copy(m ? m.position : new V3()); k.quaternion.identity(); }
function bossStep(dt) {
  const b = G.boss, r = b.root, P = W.pos; if (net.on && !b.dead) { const d = net.take('boss'); if (d) { b.hp -= d; b.hit = .3; } } r.rotation.y = Math.atan2(P.x - r.position.x, P.z - r.position.z); if (b.float && !b.dead) r.position.y += (W.ground + b.fy + Math.sin(W.time * 1.7) * .12 - r.position.y) * Math.min(1, dt * 4);
  if (b.a.now) b.a.now.timeScale = b.float ? .15 : b.walkT; b.at(BONE[b.wi], b.wp); if (BONE[b.wi] === 'Head') b.wp.lerp(b.at('HeadTop_End', lx), .4); b.wp.addScaledVector(lx.copy(W.cam.position).sub(b.wp).normalize(), .14 * b.sc);
  core.visible = b.wk > .5 && b.vis > 0; core.position.copy(b.wp); core.quaternion.copy(W.cam.quaternion); core.scale.setScalar(.62 * b.sc); b.a.own.uGlow.value.multiplyScalar(Math.exp(-dt * 10));
  $('#bh').style.width = Math.max(0, b.hp / b.max * 100) + '%';
}
function bossHit(k, dmg, dir) {
  const b = G.boss, to = dir.clone().negate();
  net.hit('boss', k.weak ? dmg : dmg * .15); if (k.weak) { b.hp -= dmg; b.need -= dmg; b.hit = .5; b.hitDir = -b.hitDir; b.a.own.uGlow.value.set(.10, .01, .005); gore.spray(k.p, to, 22, 3.4, .036); gore.bits(k.p, to, 1, .1); S.play('head', .8, 0, rnd(.9, 1.1)); }
  else { b.hp -= dmg * .15; b.hit = .15; gore.spray(k.p, to, 7, 2); S.play('hit', .5); } gore.wound(b, innerWidth / 2, innerHeight / 2, 1); b.a.own.uZ.value.z = Math.min(1, b.a.own.uZ.value.z + .02);
}
// 攻撃の輪をボスの上に出しながら、止められるかを待つ
async function charge(b, dur, need, f) { b.need = need; const id = G.run; let ok = false; await new Promise(done => { let t = 0; const g = dt => { if (id !== G.run) { W.tick.delete(g); return done(); } if (G.hold) return; t += dt / (dur * .9); f(Math.min(1, t)); if (b.hp <= 0 || b.need <= 0) ok = true; if (ok || t >= 1) { W.tick.delete(g); done(); } }; W.tick.add(g); }); live(id); return ok; }
const dirOf = a => [-Math.sin(a), -Math.cos(a)];
async function back(b, d = .8) { const p = b.root.position, a = p.clone(), P = W.pos; b.ang = b.type === 'hunter' ? rnd(-2.4, 2.4) : rnd(-.18, .18); const [sx, sz] = dirOf(b.ang), x = clamp(P.x + sx * b.home, P.x - G.C.hw * 1.2, P.x + G.C.hw * 1.2), z = P.z + sz * b.home; await W.anim(d, t => { p.x = lerp(a.x, x, smooth(0, 1, t)); p.z = lerp(a.z, z, smooth(0, 1, t)); if (!b.float) b.lift = Math.sin(t * Math.PI) * .5; }); b.lift = 0; }
async function stagger(b) { S.play('head', 1); W.shake = .5; b.hit = 1.6; b.pose2 = 'wide';  await wait(.45); b.pose2 = null; await back(b); }
async function lunge(b, dur, need, pose, far) {
  const p = b.root.position, a = p.clone(), P = W.pos; b.walkT = 1.4; b.pose2 = pose; b.p = 0; cry(b.float ? 'wail' : 'roar', p, 1, 1.12);
  const u = Math.atan2(a.x - P.x, a.z - P.z), ok = await charge(b, dur, need, t => { const e = t * t * .5 + t * .5; p.x = lerp(a.x, P.x + Math.sin(u) * far, e); p.z = lerp(a.z, P.z + Math.cos(u) * far, e); if (b.float) b.fy = lerp(.55, .1, t); }); b.walkT = .35;
  if (b.hp <= 0) return; if (ok) { b.fy = .55; return stagger(b); } S.play('whoosh', 1); await W.anim(.2, t => b.p = t); damage(b.aggro && b.type !== 'hunter' ? 2 : 1, p); await wait(.3); b.pose2 = null; b.p = 0; b.fy = .55; await back(b);
}
const AI = {
  async hunter(b, rage) { // 灯りを消し、まわりの闇を走る
    const u = b.a.own.uZ.value, p = b.root.position, P = W.pos; b.n = (b.n || 0) + 1; b.wk = 0; S.play('click', .6); for (const k of [.3, 1, .2]) { W.torchK = k; await wait(.09); } W.torchK = 0; b.vis = 0; b.root.visible = false; if (b.n === 1) say(tx('hear'), 2.6);
    b.ang = W.yaw + (rnd() < .5 ? -1 : 1) * rnd(rage ? 1.2 : .7, rage ? 2.9 : 2); const [sx, sz] = dirOf(b.ang), D = rnd(5.5, b.home + .5); for (let i = 0; i < 3; i++) { p.set(P.x + Math.sin(i * 2.2 + b.n) * 5, p.y, P.z + Math.cos(i * 2.2 + b.n) * 5); cry('step', p, 2, .7); await wait(.2); } p.x = P.x + sx * D; p.z = P.z + sz * D;
    b.vis = 1; b.root.visible = true; cry('shriek', p, 1.2, .8); W.torchK = 1; b.wk = 1; await lunge(b, rage ? 2.5 : 3.2, rage ? 6 : 5, 'slash', 1.6);
  },
  async cook(b, rage) {
    if (rnd() < .5 && b.lastA !== 'k') { b.lastA = 'k'; for (let i = 0; i < (rage ? 4 : 2) && b.hp > 0; i++) { b.pose2 = 'throw'; b.p = 0; await wait(.42); await W.anim(.14, t => b.p = t); toss(prop(make.knife(), .05), b.at('RightHand'), rage ? 1.05 : 1.35, { r: .26, spin: 13, arc: .35, col: [1, .9, .7] }); await wait(rage ? .22 : .4); } b.pose2 = null; b.p = 0; await until(() => !G.shots.length || b.hp <= 0); }
    else { b.lastA = 's'; await lunge(b, rage ? 2.7 : 3.4, rage ? 6 : 5, 'slash', 1.7); }
  },
  async driver(b, rage) {
    if (b.lastA === 't' && (rage || rnd() < .4)) { b.lastA = 's'; return lunge(b, rage ? 2.3 : 2.9, 6, 'slash', 1.9); }
    b.lastA = 't'; const g = prop(await tuk()); g.scale.setScalar(.95); b.pose2 = 'lift'; b.p = 0; if (!b.told) { b.told = 1; say(tx('tuk'), 2.6); } S.play('roar', .7, 0, 1.2);
    const ok = await charge(b, rage ? 1.5 : 2, rage ? 6 : 5, t => { const h = b.at('RightHand', lx).add(b.at('LeftHand', ly)).multiplyScalar(.5); g.position.set(h.x, lerp(W.ground - .6, h.y + .75, smooth(0, .5, t)), h.z + .1); g.rotation.set(0, 1.57, Math.sin(t * 20) * .05); }).catch(e => { g.free(); throw e; });
    if (ok) { W.fx.burst(g.position, new V3(0, 1, 0), 70, [1, .55, .15], 1, 7, .1); W.fx.burst(g.position, new V3(0, 1, 0), 14, [.12, .1, .09], 2, 2, 1); g.free(); S.play('boom', 1); W.u.gP.value.w = 1.6; if (b.hp > 0) { b.hp -= 4; await stagger(b); } return; }
    await W.anim(.16, t => b.p = t); toss(g, g.position.clone(), rage ? 1.35 : 1.6, { r: .85, hp: rage ? 5 : 4, big: 1, spin: 3.2, arc: .8, col: [1, .7, .3] }); await wait(.3); b.pose2 = null; b.p = 0; await until(() => !G.shots.length || b.hp <= 0);
  },
  async bride(b, rage) {
    const u = b.a.own.uZ.value, p = b.root.position, P = W.pos; // 消えて、別の場所へ
    b.wk = 0; S.play('whoosh', .7, 0, .6); await W.anim(.45, t => u.y = t); b.vis = 0; const s = rnd(-1.5, 1.5), D = rnd(4.6, b.home); p.x = P.x - Math.sin(s) * D; p.z = P.z - Math.cos(s) * D; cry('wail', p, .7, 1.3); await wait(.25); b.vis = 1; await W.anim(.45, t => u.y = 1 - t); u.y = 0; b.wk = 1;
    const n = b.n = (b.n || 0) + 1;
    if (n % 3 === 0) return lunge(b, rage ? 2.1 : 2.7, rage ? 7 : 5, 'wide', 1.5);
    if (rage && n % 4 === 1 && G.z.length < 2) { b.pose2 = 'wide'; S.play('wail', .7, 0, 1.2); spawn('w', -.6, 6.5, 0); spawn('c', 0, 6, 180); await wait(1.4); b.pose2 = null; return until(() => b.hp <= 0 || G.z.filter(z => !z.dead).length < 1); }
    for (let i = 0; i < (rage ? 5 : 3) && b.hp > 0; i++) { b.pose2 = 'throw'; b.p = 0; await wait(.3); await W.anim(.12, t => b.p = t); toss(prop(make.flower(), .08), b.at('RightHand'), rage ? 1.35 : 1.6, { r: .24, spin: 4, arc: rnd(.2, 1.2), col: [.8, .12, .35] }); await wait(rage ? .12 : .25); }
    b.pose2 = null; b.p = 0; await until(() => !G.shots.length || b.hp <= 0);
  },
};

// ---- 進行 ----
function look(l, torch, k = 1) { for (const n in l) W.u[n].value.fromArray(l[n]); W.torch = torch; W.look = l; }
async function dress(C) {
  W.clearFlames(); (G.set || []).forEach(o => o.free()); G.set = []; const N = (await W.light(C.s)).nodes, x0 = C.s === 1 ? -.55 : C.s === 5 ? -.8 : N[0][0];
  for (const [k, x, n, d, r] of C.props) { const z = N[n][2] - d; if (k === 'tuk') { const g = prop(await tuk(1)); g.position.set(x0 + x, W.ground + g.h / 2 - .05, z); g.rotation.set(0, r, 0); W.ambient(C.s, g.position, g.own.uA.value, .8); G.set.push(g); W.flame(x0 + x, W.ground + .35, z, 1.7, 2.6); } else W.flame(x0 + x, W.ground, z, 1.1, 1.7); }
}
function cleanup() { G.quiet = 0; S.hiss(0); show('#rad', false); (G.gh || []).forEach(z => z.a.free()); G.gh = []; G.down = 0; show('#pick', false); arms.rf = 0; if (ride) ride.stop(); W.light0 = null; W.flat = 0; if (G.mate) { G.mate.free(); G.mate = null; } wipe(); W.hitT = W.low1 = 0; G.dn = (G.dn || 0) + 1; [...G.z, ...G.civ].forEach(drop); G.z = []; G.civ = []; G.dead = []; gore.sweep(); W.torchK = 1; G.fire = 0; arms.rl = 0; S.level(0); threat([]); [...G.shots].forEach(q => q.end()); G.items.forEach(i => i.m.free()); G.items = []; if (G.boss) { G.boss.a.free(); G.boss = null; } core.visible = false; hud.bar.classList.remove('on'); W.tick.clear(); W.bob = W.roll = W.drop = W.tilt = 0; W.nxt = null; W.mv = 0; G.walking = 0; G.busy = 0; spin = 0; hud.rel.classList.remove('spin'); W.paused = 0; }
const veil = async (on, s = .45) => { show('#veil', on); await new Promise(r => setTimeout(r, s * 1000)); };
async function prepare(C) {
  G.C = C; W.ground = C.ground; const names = [...new Set([...C.z, C.h, C.civ, ...(C.boss ? [C.boss.m] : []), 'moves', 'arms', 'tuk'])], bar = $('#pb'); let n = 0; const tot = names.length + 2, tick = () => bar.style.width = ++n / tot * 100 + '%'; bar.style.width = '4%';
  W.forget(names); await Promise.all(names.map(m => W.load(m).then(tick)).concat(W.fetchNode(C.s, C.from).then(tick))); await W.setNode(C.s, C.from); W.yaw = W.tyaw = 0; W.pitch = W.tpitch = -.03; look(C.look, C.torch); await dress(C); await arms.load(); cuff(W, arms, 0); arms.on = true; arms.drop = 1; W.prefetch(C.s, C.from + 1);
  // 先に一度描いておき、遊んでいる最中の引っかかりをなくす
  const warm = []; for (const m of new Set([...C.z, C.h, ...(C.boss ? [C.boss.m] : []), C.civ])) { const a = await W.actor(m, { zombie: m !== C.civ }); a.root.position.set(W.pos.x, W.ground, W.pos.z - 5); warm.push(a); } for (const k of ['durian', 'heart', 'gun', 'helmet']) { const g = prop(make[k]()); g.position.set(W.pos.x, 1, W.pos.z - 4); warm.push(g); } gore.decal(new V3(W.pos.x, .02, W.pos.z - 3), UPV, 1, 0); gore.bits(new V3(W.pos.x, 1, W.pos.z - 3), UPV, 3);
  lens(); arms.guns.forEach(g => g.visible = true); W.scene.updateMatrixWorld(true); W.draw(); warm.forEach(a => a.free()); gore.sweep(); W.tick.clear(); bar.style.width = '100%';
}
// 物陰に入ったまま、または遠くに離れたままの敵は、見える所まで連れ戻す
function seek(dt) { if (!G.on || G.hold || !W.cur) return; for (const z of G.z) { if (z.dead || z.prey || z.st === 'fall' || z.st === 'wind') continue; const d = z.at('Spine1', lx).sub(W.cam.position), l = d.length(), q = W.cur.hit(d.normalize()); z.hid = l > 15 || q && q < l - .5 && l > 2 ? (z.hid || 0) + dt : 0; if (z.hid < 5) continue; z.hid = 0; const p = z.root.position, b = p.z > W.pos.z ? 1 : -1; p.x = W.pos.x + rnd(-.3, .3); p.z = W.pos.z + b * 5.5; if (z.far) z.far = 4; if (z.st === 'still') wake(z); } }
async function run(list, id, tag = 'x') { // 出現の台本を流し、全員たおすまで待つ
  let left = list.length; for (const [i, e] of list.entries()) W.wait(e[3]).then(async () => { if (id !== G.run) return; try { if (e[0] === 'blackout') await blackout(); else if (e[0] === 'civ') await civilian(e[1], e[2], tag + '.' + i); else if (make[e[0]] && e[0] !== 'helmet') item(e[0], e[1], e[2]); else for (let k = 0; ; k++) try { await spawn(e[0], e[1], e[2], e[4], { key: tag + '.' + i }); break; } catch (x) { if (x instanceof Stop || k > 2) throw x; await wait(.8); } } catch (x) { if (!(x instanceof Stop)) console.error(x); } left--; });
  await until(() => { seek(.08); return left <= 0 && !G.z.some(z => !z.dead) && !G.shots.length; });
}
// ---- 無線と、何も起きない時間 ----
async function radio(list) {
  for (const l of list) { const a = l[0] === 'a', s = l[lang() + 1], el = $('#rad'); $('#rn').textContent = a ? tx('sis') : ''; $('#rx').textContent = s; el.classList.toggle('me', !a); if (a) { S.play('click', .35, 0, .7); S.hiss(.05); } show('#rad', true); await wait(clamp(1.5 + s.length * (lang() ? .055 : .12), 2.4, 4.6)); show('#rad', false); if (a) { S.play('click', .25, 0, .9); S.hiss(0); } await wait(.55); }
}
const lamp = async (...k) => { for (const v of k) { W.torchK = v; S.play('click', .35); await wait(rnd(.05, .13)); } };
// 襲ってこない人影。敵の数には入らない
async function ghost(m, dist, ang, o = {}) {
  const id = G.run, a = await W.actor(m, { zombie: true, gain: o.gain }); if (id !== G.run) { a.free(); throw new Stop(); } await gait(a, 'w'); if (id !== G.run) { a.free(); throw new Stop(); }
  const z = new Zombie(W, a, 'w'), p = a.root.position; z.st = o.st || 'still'; a.play('Walk', 0, 1); a.mix.update(rnd(1)); a.now.timeScale = 0; { const rest = Object.values(a.B).filter(b => b.isBone).map(b => [b, b.quaternion.clone()]); a.pose = dt => { if (!z.rag) for (const [b, q] of rest) b.quaternion.copy(q); z.pose(dt); }; } // 止まった体は動きで上書きされないので、毎回もとの姿勢に戻す
  p.set(W.pos.x - Math.sin(ang) * dist, W.ground, W.pos.z - Math.cos(ang) * dist); a.root.rotation.y = ang + (o.back ? Math.PI : 0); a.relight(); if (o.look) a.root.rotation.y = Math.atan2(W.pos.x - p.x, W.pos.z - p.z); z.free = () => { a.free(); G.gh = G.gh.filter(q => q !== z); }; G.gh.push(z); return z;
}
const steps = async (n, f, gap = .42) => { for (let i = 0; i < n; i++) { const [pan, v] = f(i / (n - 1)); S.play('step', v, pan, rnd(.62, .72)); await wait(gap); } };
const seen = async (z, max) => { let t = 0, k = 0; await until(() => { t += .08; k = Math.abs(bearing(z.root.position)) < .22 ? k + .08 : 0; return t > max || !net.on && k > 1.1; }); };
const SCARE = [
  async C => { await lamp(.4, .9, 0); const z = await ghost(C.z[0], 7.5, 0, { back: 1 }); await wait(.8); await lamp(.2, 1); await seen(z, 4.5); await lamp(.6, .1, .8, 0); z.free(); await wait(.9); await lamp(.4, 1); await wait(1.4); await steps(6, t => [0, .35 + t * .9]); await wait(2); },
  async C => { await lamp(.3, 0); const z = await ghost(C.z[1], 3.9, .1, { st: 'walk', gain: 1.9 }); await wait(.3); z.collapse(new V3(.2, 0, -.6), 'body', { tone: .4 }); await wait(1.4); gore.pool(z.at('Spine1'), 1.4); await lamp(.5, 0, 1); await seen(z, 5); await lamp(.3, 0); await wait(.8); z.free(); await lamp(.7, 0, 1); await wait(1.2); S.play('metal', .7, .8, .8); await wait(1.2); S.play('groan2', .7, -.7, .6); await wait(1.6); },
  async C => { W.torchK = 0; const l = []; for (const [i, a] of [-.95, -.3, -.04, .24, .8, 3.1].entries()) l.push(await ghost(C.z[i % C.z.length], 6.5 + (i % 2) * 1.4, a, { look: 1 })); await wait(1); S.play('far', .5); await lamp(.3, 0, .7, 1); await wait(3.6); await lamp(.2, .8, 0); l.forEach(z => z.free()); await wait(1.7); await lamp(.5, .1, 1); await wait(2.2); },
  async C => { await steps(9, t => [Math.sin(t * 6.3), .5 + .5 * t], .36); await wait(.9); await lamp(.3, 1, 0); await wait(1.5); const z = await ghost(C.z[2], 1.2, W.yaw, { look: 1, st: 'walk', gain: 1.5 }); z.style = 'hang'; z.tw = .12; z.jaw = .62; await wait(.7); W.torchK = 1; S.play('shriek', .9); W.shake = .5; buzz(60); await wait(.38); W.torchK = 0; z.free(); await wait(1.3); await lamp(.4, 0, 1); await wait(1.8); },
  async C => { await lamp(.5, 0); const z = await ghost('b_bride', 10, 0, { back: 1 }); await wait(.8); await lamp(.3, 1); S.play('wail', .35, 0, .7); await seen(z, 5); const p = z.root.position, z0 = p.z; await W.anim(3.4, t => { p.z = z0 - t * 1.8; z.a.own.uZ.value.y = smooth(.25, 1, t); }); live(G.run); z.free(); await wait(1.8); },
];
async function calm(C, i, id) { // 静かになり、妹の声が届き、何かを見る
  live(id); G.quiet = 1; S.music(null); S.level(0); await wait(1.6); const old = !net.on && (save.heard || 0) >> i & 1; if (!old) { await radio(LINES[i].mid); live(id); save.heard = (save.heard || 0) | 1 << i; store(); await wait(.8); } await SCARE[i](C); live(id); W.torchK = 1; G.quiet = 0; S.music('dread', .5);
}
// 章の途中で、強化を1つ選ぶ。二人のときは、それぞれが自分の分を選ぶ
async function choose(id) {
  live(id); let got = null, t = 0; const l = K.offer(G.life <= maxL() - 3), row = $('#pl'), ready = performance.now() + 550, own = Object.entries(K.P).map(([k, v]) => tx('k_' + k) + (v > 1 ? ' ×' + v : '')).join('　');
  row.replaceChildren(...l.map(k => { const b = document.createElement('button'), h = document.createElement('b'), d = document.createElement('span'), m = K.PERK[k] || 0; h.textContent = tx('k_' + k); d.textContent = tx('d_' + k); b.append(h, d); if (m > 1) { const s = document.createElement('i'); s.innerHTML = '<u></u>'.repeat(m); [...s.children].forEach((u, j) => u.className = j < K.n(k) ? 'on' : j === K.n(k) ? 'nx' : ''); b.append(s); } b.dataset.k = k; b.onclick = () => { if (got || performance.now() < ready) return; got = k; b.classList.add('on'); lock(); }; return b; }));
  $('#po').textContent = own; $('#pt').textContent = ''; G.hold = 1; G.fire = 0; held.clear(); fire.classList.remove('on'); threat([]); unlock(); document.body.className = 'menu'; show('#pick'); S.play('creak', .5); S.duck(.4);
  await until(() => { t += .08; if (net.on) { const r = Math.ceil(15 - t); $('#pt').textContent = r > 0 ? r : ''; if (r <= 0 && !got) got = l[rnd(3) | 0]; } return got; });
  if (got === 'heal') G.life = maxL(); else if (got === 'shell') G.shells += 8; else { K.P[got] = K.n(got) + 1; if (got === 'life') G.life = Math.min(maxL(), G.life + 2); if (got === 'mag') G.mag = magN(); }
  S.play(got === 'heal' || got === 'life' ? 'item' : 'reload', .8); await wait(.35); show('#pick', false); G.hold = 0; document.body.className = 'play'; S.duck(1); G.inv = Math.max(G.inv, 1); ui();
}
// 章のあいだに、この先の場所の画像を近い順に全部取っておく
async function supply(C, id) { for (let n = C.from + 1; n <= C.to && id === G.run; n++) await W.fetchNode(C.s, n).catch(() => {}); }
// 次の場所の画像がまだなら、止まって見えないように知らせる
async function arrive(s, n) { let ok = 0, er, t = 0, c = 0; W.loadNode(s, n).then(() => ok = 1, e => { er = e; ok = 1; }); await until(() => { if (!ok && (t += .08) > .8 + c * 3) { c++; say(tx('lnode'), 3.2); } return ok; }); if (er) throw er; }
async function chapter(i) {
  const id = ++G.run; cleanup(); const C = CH[i]; G.ch = i; mode('story'); G.zi = 0; G.on = 0; G.hold = 1; G.st = { shots: 0, hits: 0, heads: 0, kills: 0, civ: 0, saved: 0, hurt: 0 }; K.set((save.b || {})[i] || K.given(i)); G.life = maxL(); G.lk = G.vk = G.ct = 0; G.hs = -1; G.mag = magN(); G.shells = 0; G.inv = 0; G.C = C; ui();
  document.body.className = 'play'; ['#title', '#res', '#over', '#pause', '#fin', '#fail'].forEach(s => show(s, false)); $('#cn').textContent = tx('ch', i + 1); $('#ct').textContent = tx('c' + i); $('#cs').textContent = tx('s' + i); $('#cc').textContent = C.time; show('#card'); S.music('dread', .5);
  const t0 = performance.now(); await prepare(C); live(id); await mateMake(); live(id); const left = 4200 - (performance.now() - t0); if (left > 0) await new Promise(r => setTimeout(r, left)); live(id);
  await sync(0); show('#card', false); show('#veil', false); G.on = 1; G.hold = 0; arms.away = 0; supply(C, id); if (i === 0) say(tx(matchMedia('(hover:none)').matches ? 'how' : 'howm'), 5); await wait(i ? 1 : 3.5);
  for (let n = C.from; n <= C.to; n++) {
    await sync(n + 1); live(id);
    if (n > C.from) { G.walking = 1; await wait(.8); await arrive(C.s, n); await W.walk(C.s, n, 3.1, () => S.play('step', .45, rnd(-.3, .3), rnd(.8, 1.05))); live(id); G.walking = 0; if (n < C.to) W.prefetch(C.s, n + 1);  [...G.items].forEach(q => { if (q.m.position.z > W.pos.z + 1) { G.items = G.items.filter(x => x !== q); q.m.free(); } }); [...G.dead].forEach(z => { if (z.root.position.z > W.pos.z + 5) drop(z); }); }
    if (n === C.to) { await wait(.6); if (LINES[i].boss) { await radio(LINES[i].boss); live(id); } if (C.boss) await boss(C); else { S.music('hunt', .5); await run(more(C.last, i, 'L'), id, 'L'); S.music('dread', .5); await wait(1.5); } live(id); break; }
    if (n === C.from + 3) await calm(C, i, id);
    await run(more(C.waves[n], i, n), id, String(n)); if (n === C.from + 1 || n === C.to - 1) { await wait(1); await choose(id); await wait(.6); } else await wait(rnd(.8, 1.8));
  }
  if (G.down) { G.down = 0; G.life = 1; W.drop = W.tilt = 0; } G.on = 0; await wait(.6); result(i);
}
function rank() { const s = G.st, a = s.shots ? s.hits / s.shots : 0, v = a * 45 + Math.min(1, s.heads / Math.max(1, s.kills)) * 20 + (s.civ ? s.saved / s.civ : 1) * 20 + Math.max(0, 15 - s.hurt * 3); return v >= 82 ? 'S' : v >= 68 ? 'A' : v >= 54 ? 'B' : v >= 40 ? 'C' : 'D'; }
function result(i) {
  const s = G.st, last = i === CH.length - 1; save.open = Math.max(save.open, Math.min(CH.length - 1, i + 1)); if (!last) (save.b ||= {})[i + 1] = K.copy(); store(); $('#rk').textContent = rank(); $('#rt').textContent = tx('c' + i) + '　' + tx('clear');
  rows([['acc', s.shots ? Math.round(s.hits / s.shots * 100) + '%' : '0%'], ['heads', s.heads], ['saved', `${s.saved}/${s.civ}`]]);
  scored('s' + i, s.kills * 100 + s.heads * 60 + s.saved * 800 + Math.round((s.shots ? Math.min(1, s.hits / s.shots) : 0) * 2000) + 3000 - s.hurt * 250 - G.ct * 1500, rank());
  $('#nx').textContent = tx(last ? 'dawn' : 'next'); $('#nx').onclick = () => { S.init(); if (last) return ending(); if (net.on) return launch('story', i + 1); G.credit = 2; go(i + 1); }; guest('#nx', !last); show('#res'); document.body.className = 'menu'; S.level(0); S.music(last ? 'dawn' : 'dread', .5); unlock();
}
// ---- 得点と全国ランキング ----
const key = b => (!net.on || net.rand && ride.mnp < 2 ? '' : b[0] === 'r' && ride.mnp > 2 ? 'q' : 'd') + b; let sent = null;
function scored(b, p, rk) {
  p = Math.max(0, Math.round(p)); b = key(b); const o = (save.rec ||= {})[b], up = !o || p > o.p; if (up) save.rec[b] = { p, k: rk || o && o.k || '' }; store();
  $('#sc').textContent = p.toLocaleString(); $('#sb').textContent = up ? tx('newbest') : tx('mybest') + ' ' + o.p.toLocaleString(); $('#sb').classList.toggle('up', up); sent = { b, p }; $('#rkw').hidden = !R.has(); $('#rkm').textContent = ''; $('#nmw').hidden = !!R.name(); $('#nm').value = R.name() || net.who.nm; if (R.has() && R.name()) post();
}
const place = r => r.me ? tx('place', r.me.r.toLocaleString()).replace('{a}', r.all.toLocaleString()) : '';
async function post(n) { const s = sent; if (!s) return; $('#nmb').disabled = true; $('#rkm').textContent = tx('sending'); const r = await R.send(s.b, s.p, n); $('#nmb').disabled = false; if (s !== sent) return; $('#rkm').textContent = r.e ? tx(r.e === 'name' ? 'badname' : 'nosend') : place(r); if (!r.e) $('#nmw').hidden = true; else if (r.e !== 'name') $('#nmw').hidden = false; }
$('#nmb').onclick = () => { S.init(); post($('#nm').value); }; $('#nm').onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter' && !e.isComposing) { e.target.blur(); post(e.target.value); } };
let bd = 's0', bq = 0; const TB = ['s0', 's1', 's2', 's3', 's4', 'r', 'r1'];
async function board(b) {
  const pre = /^[dq]/.test(b) ? b[0] : '', c0 = b.slice(pre.length); if (pre === 'q' && c0[0] === 's') b = 'qr'; bd = b; const q = ++bq, c = b.slice(pre.length), L = $('#bl'); $('#bt1').setAttribute('aria-pressed', !pre); $('#bt2').setAttribute('aria-pressed', pre === 'd'); $('#bt3').setAttribute('aria-pressed', pre === 'q'); [...$('#btb').children].forEach((e, i) => { e.hidden = pre === 'q' && i < 5; e.setAttribute('aria-pressed', TB[i] === c); e.textContent = i < 5 ? '一二三四五'[i] : tx(i > 5 ? 'rb1' : 'rb0'); if (lang() && i < 5) e.textContent = i + 1; });
  $('#bh2').textContent = tx(c === 'r' ? 'rt0' : c === 'r1' ? 'rt1' : 'c' + c[1]); L.replaceChildren(); $('#bm2').textContent = tx('sending'); const r = await R.top(b); if (q !== bq) return; if (r.e) { $('#bm2').textContent = tx('noboard'); return; }
  $('#bm2').textContent = r.me ? place(r) : r.all ? tx('notyet') : tx('nobody'); const row = (i, n, p, me) => { const li = document.createElement('li'), a = document.createElement('b'), s = document.createElement('span'), d = document.createElement('em'); a.textContent = i; s.textContent = n; d.textContent = p.toLocaleString(); if (me) li.className = 'me'; li.append(a, s, d); return li; };
  L.replaceChildren(...r.top.map((t, i) => row(i + 1, t.n, t.p, t.me)), ...(r.me && r.me.r > 20 ? [row(r.me.r, r.me.n, r.me.p, 1)] : [])); L.scrollTop = 0;
}
const openBoard = b => { S.init(); S.play('click', .6); show('#brd'); board(b); };
$('#rb').hidden = !R.has(); $('#rb').onclick = () => openBoard(G.pm === 'ride' ? (G.rs ? 'r1' : 'r') : 's' + (G.pick || 0)); $('#rbs').onclick = () => openBoard(sent ? sent.b : 's0'); $('#bx').onclick = () => show('#brd', false);
[...$('#btb').children].forEach((e, i) => e.onclick = () => board((/^[dq]/.test(bd) ? bd[0] : '') + TB[i])); $('#bt1').onclick = () => board(bd.replace(/^[dq]/, '')); $('#bt2').onclick = () => board('d' + bd.replace(/^[dq]/, '')); $('#bt3').onclick = () => board('q' + bd.replace(/^[dq]/, ''));
$('#rnm').onclick = async () => { const n = prompt(tx('nameq'), R.name()); if (n === null) return; const r = await R.send(bd, undefined, n); if (r.e) $('#bm2').textContent = tx(r.e === 'name' ? 'badname' : 'nosend'); else board(bd); };
async function ending() {
  ++G.run; [...G.dead, ...G.z].forEach(drop); show('#res', false); document.body.className = 'fin'; W.clearFlames(); gore.sweep(); arms.on = false; const A = CH[4].look, B = { gFog: [.50, .31, .25], gTint: [1.2, .98, .86], gP: [.85, .95, .0055, 0], gL: [1, 0, .5, .85] };
  W.tyaw = .12; W.tpitch = .06; W.turn = .5; W.anim(9, t => { const e = smooth(0, 1, t); look(Object.fromEntries(Object.keys(A).map(k => [k, A[k].map((v, i) => lerp(v, B[k][i], e))])), lerp(CH[4].torch, 0, e)); });
  try { await wait(4); show('#fin'); } catch {}
}
function fail() {
  G.hold = 1; G.fire = 0; clearInterval(G.ci); S.duck(.3); unlock(); const dn = G.dn = (G.dn || 0) + 1; W.anim(1, t => { if (dn !== G.dn) return; W.drop = -1.1 * t * t; W.tilt = .7 * t * t; }).then(() => { if (dn === G.dn && G.hold) W.paused = 1; }); $('#cy').textContent = tx('yes', G.credit); $('#cy').hidden = G.credit <= 0; $('#ot').textContent = tx(G.credit > 0 ? 'cont' : 'over'); if (net.on) { net.me.l = 0; const u = net.ups; clearInterval(G.ov); G.ov = setInterval(() => { if (!$('#over').classList.contains('on')) return clearInterval(G.ov); if (net.ups > u || G.mode === 'ride' && net.aid && net.all.some(q => q.p.k === net.key && q.p.l > 0)) revive(); }, 150); } show('#over'); document.body.className = 'menu';
}
function retreat() { G.z.forEach(z => { if (!z.dead) { z.wind = 0; z.st === 'wind' && (z.st = 'walk'); z.cool = 1.8; const p = z.root.position, a = Math.atan2(p.x - W.pos.x, p.z - W.pos.z), d = Math.max(5.5, z.dist || 0); if (!z.prey) { p.x = clamp(W.pos.x + Math.sin(a) * d, W.pos.x - G.C.hw * 1.5, W.pos.x + G.C.hw * 1.5); p.z = W.pos.z + (Math.cos(a) < 0 ? -1 : 1) * Math.max(4.8, Math.abs(Math.cos(a)) * d); } } }); }
$('#cy').onclick = () => { net.me.up = (net.me.up || 0) + 1; revive(); };
function revive() { if (!$('#over').classList.contains('on')) return; G.dn++; G.credit--; G.ct++; G.down = 0; arms.away = 0; W.paused = 0; W.drop = W.tilt = 0; W.shake = W.kick = 0; W.pitch = W.tpitch = -.03; W.yaw = W.tyaw = G.mode === 'ride' ? ride.h : G.boss ? Math.atan2(-(G.boss.root.position.x - W.pos.x), -(G.boss.root.position.z - W.pos.z)) : 0; wipe(); G.life = maxL(); G.mag = magN(); G.inv = 2.5; [...G.shots].forEach(q => q.end()); G.mode === 'ride' ? ride.again() : retreat(); G.hold = 0; show('#over', false); document.body.className = 'play'; S.duck(1); ui(); lock(); }
const go = async i => { try { await chapter(i); } catch (e) { if (e instanceof Stop) return; console.error(e); $('#rf').onclick = () => { S.init(); go(i); }; show('#card', false); show('#fail'); document.body.className = 'menu'; } };
// ---- 逃走モード ----
const mode = m => { G.mode = m; document.documentElement.dataset.mode = m; };
ride = new Ride({ W, G, gore, arms, net, ui, say, damage, buzz, tx, prop, gait, seg, probe, hud: { bar: hud.bar, bh: $('#bh'), rel: hud.rel, dist: $('#di'), dt: $('#dt') }, win: () => rideEnd(), veil: $('#fv'), sub: k => { const e = $('#fx'); e.classList.toggle('on', !!k); e.classList.toggle('big', k === 'rc'); if (k) e.textContent = tx(k); } });
$('#fs').onclick = () => { S.play('click', .6); ride.skip && ride.skip(); };
async function rideRun() {
  const id = ++G.run; cleanup(); G.on = 0; G.hold = 1; mode('ride'); G.st = { shots: 0, hits: 0, heads: 0, kills: 0, civ: 0, saved: 0, hurt: 0 }; G.mag = RMAG; G.shells = 0; G.inv = 0; G.ct = 0; G.life = MAXLIFE; ui();
  document.body.className = 'play'; ['#title', '#res', '#over', '#pause', '#fin', '#fail', '#lobby'].forEach(s => show(s, false)); $('#cn').textContent = tx('mr'); $('#ct').textContent = tx('rt' + G.rs); $('#cs').textContent = tx('rs' + G.rs); $('#cc').textContent = '05:10'; show('#card'); S.music('dread', .4);
  const t0 = performance.now(), bar = $('#pb'); let n = 0; const tick = () => bar.style.width = Math.min(100, ++n / 20 * 100) + '%'; bar.style.width = '3%'; await new Promise(r => setTimeout(r, 1200)); live(id); W.forget(RNAMES); if (W.cur) W.cur.g.visible = false;
  await ride.load(tick, G.rs); live(id); await arms.load(); live(id); cuff(W, arms, net.who.o); G.C = { hw: 7, z: [], s: 0 }; await ride.start(id, live, net.on ? net.start0 || 7 : 1 + Math.random() * 9999 | 0); live(id); arms.on = true; arms.drop = 1; arms.away = 0; arms.sg = false; arms.rf = 1; arms.wp = 2;
  // 最初に一度だけ全種類を描き、途中で引っかからないようにする
  const warm = []; for (const m of ['cr_m10', 'z_m10', 'z_f02', 'z_nurse', 'b_cook']) { const a = await W.actor(m, { zombie: true }); a.root.position.set(W.pos.x - Math.sin(ride.h) * 6, 0, W.pos.z - Math.cos(ride.h) * 6); warm.push(a); } gore.decal(new V3(W.pos.x, .02, W.pos.z - 3), UPV, 1, 0); gore.bits(new V3(W.pos.x, 1, W.pos.z - 3), UPV, 3); lens(); arms.guns.forEach(g => g.visible = true); W.scene.updateMatrixWorld(true); W.draw(); warm.forEach(a => a.free()); gore.sweep(); live(id); bar.style.width = '100%';
  const left = 3600 - (performance.now() - t0); if (left > 0) await new Promise(r => setTimeout(r, left)); live(id); net.me.s = 6; await sync(0); show('#card', false); show('#veil', false); G.on = 1; G.hold = 0; S.music('hunt', .5); say(tx(G.soft ? 'rh' : 'rhm'), 4.5);
}
async function rideEnd() {
  const id = G.run; G.inv = 1e9; G.fire = 0; try { await wait(1.1); } catch { return; } if (id !== G.run || !G.on) return; const v = $('#fv'); show('#film'); $('#fx').textContent = ''; v.style.opacity = 0; void v.offsetWidth; v.style.opacity = 1; document.body.className = 'film'; unlock();
  try { await wait(.7); await ride.movie(() => live(id)); } catch (e) { if (id === G.run && !(e instanceof Stop)) console.error(e); } show('#film', false); if (id !== G.run) return; G.inv = 0; rideDone(true); }
function rideDone(ok) { const run = Math.min(Math.round(ride.city.len - 34), Math.round(ride.s || 0)); show('#over', false); clearInterval(G.ov); G.on = 0; G.hold = 1; W.paused = 0; G.down = 0; S.engine(0); const s = G.st; save.ride = Math.max(save.ride || 0, s.kills); store(); $('#rk').textContent = rank(); $('#rt').textContent = tx(ok ? 'rc' : 'rx'); rows([['ran', run.toLocaleString() + ' m'], ['kills', s.kills], ['acc', (s.shots ? Math.round(s.hits / s.shots * 100) : 0) + '%'], ['heads', s.heads], ['most', save.ride]]); scored(G.rs ? 'r1' : 'r', run * 2 + s.kills * 30 + s.heads * 20 + (ok ? 4000 : 0) - G.ct * 1000, rank()); $('#nx').textContent = tx('quit'); $('#nx').onclick = () => title(); guest('#nx', 0); show('#res'); document.body.className = 'menu'; S.level(0); unlock(); }
const rows = l => $('#rl').replaceChildren(...l.map(([k, v]) => { const d = document.createElement('div'), a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = tx(k); b.textContent = v; d.append(a, b); return d; }));
const guard = async f => { try { await f(); } catch (e) { if (e instanceof Stop) return; console.error(e); $('#rf').onclick = () => { S.init(); guard(f); }; show('#card', false); show('#fail'); document.body.className = 'menu'; } };
// ---- ふたり：始めるのは部屋を作った側 ----
function guest(sel, on) { const g = net.on && !net.host && on; const e = $(sel); e.disabled = g; if (g) e.textContent = tx('waitb'); }
function launch(m, ch) { if (net.on) { if (!net.host) return; if (m !== 'ride' && net.count > 2) { if (!$('#title').classList.contains('on')) title(); show('#lobby'); return lobby(tx('two')); } net.start = { mode: m, ch, m: clamp(net.count, 2, 4), n: (net.start ? net.start.n : Math.random() * 1e6 | 0) + 1 }; begin(net.start); } else begin({ mode: m, ch }); }
function begin(g) { if (W.stage) ward(false); S.init(); W.paused = 0; G.life = MAXLIFE; G.credit = g.mode === 'ride' ? 5 : 2; S.duck(1); if (net.on) { net.reset(`${g.mode[0]}${g.ch}.${g.n}`); net.start0 = g.n % 9973; net.start1 = g.m || 2; net.me = { st: -1, l: MAXLIFE, up: 0, f: 0, s: 0 }; } lock(); show('#lobby', false); if (g.mode === 'ride') G.rs = g.ch ? 1 : 0; g.mode === 'ride' ? guard(rideRun) : go(g.ch); }
net.onstart = g => { if (g.n === G.sn || g.mode !== 'ride' && net.slot > 1) return; G.sn = g.n; begin(g); };
net.onjoin = () => { S.play('item', .6); lobby(); ahead(); if (net.rand && G.on) { const q = net.all.find(q => !met.has(q.id)); if (q) say(tx('rjoin', q.p && q.p.nm || tx('partner')), 2.6); } net.all.forEach(q => met.add(q.id)); }; const met = new Set(); net.onleave = () => { if (G.on) say(tx('left'), 3); lobby(); };
const lkey = () => (net.rand ? (net.host ? net.cd : net.peer && net.peer.cd) + '|' : '') + net.ready + '/' + net.count + '/' + net.full + net.all.map(q => q.p ? [q.p.nm, q.p.w, q.p.o] : 0);
function lobby(msg) { const on = net.on, l = net.ready, n = net.count, R = net.rand; if (R && !msg) { const c = net.host ? net.cd : net.peer ? net.peer.cd : 0; msg = n < 2 ? tx(net.host ? 'ralone' : 'rguest', c) : tx('lcnt', n) + (c ? tx('rgo', c) : ''); } G.lv = lkey(); $('#lm').textContent = msg || (!on ? tx('l0') : net.full === 2 ? tx('lmax') : l ? tx('lcnt', n) + tx(net.host ? 'lready' : 'waith') : net.full ? tx('lfull') : tx(net.host ? 'lwait' : 'lfind')); $('#lc').textContent = on ? net.code : ''; $('#lc').hidden = !on || R; $('#lj').hidden = on || !!window.claude; $('#lw').hidden = on || !window.claude; if (window.claude && !on) $('#lm').textContent = tx('lweb'); $('#lx').hidden = !on; $('#ls').hidden = !(on && net.host && (l || R)); $('#lsw').hidden = n > 2 || R; $('#lsr').textContent = tx(R ? 'rnow' : 'lsr'); $('#lx').textContent = tx(R ? 'rquit' : 'lx'); $('#lgo').hidden = !!R; $('#lk').hidden = !(on && net.host && n < 4 && !R && !window.claude); $('#lw2').hidden = !on; const P = on ? [[net.who.nm || tx('you'), net.who.w, net.who.o, 1], ...net.all.map(q => [q.p && q.p.nm || tx('partner'), q.p ? q.p.w : 0, q.p ? q.p.o : 0])] : []; $('#lp').replaceChildren(...P.map(([a, w, o, me]) => { const e = document.createElement('li'), b = document.createElement('b'), s = document.createElement('span'); b.textContent = a; s.textContent = o && COS[o] ? tx('o_' + COS[o].id) : tx('w' + (WHO[w] ? w : 0)); if (me) e.className = 'me'; e.append(b, s); return e; })); paint(); }
const paint = () => { const r = G.pm === 'ride'; $('#mw').setAttribute('aria-pressed', !r); $('#mr').setAttribute('aria-pressed', r); $('#chr').hidden = !r; $('#wb').hidden = !r; [...$('#chr').children].forEach((b, i) => { b.setAttribute('aria-pressed', i === (G.rs || 0)); const q = (save.rec || {})[i ? 'r1' : 'r']; b.dataset.k = q ? q.p.toLocaleString() : ''; }); $('#p1').setAttribute('aria-pressed', !net.on); $('#p2').setAttribute('aria-pressed', net.on); $('#p2').textContent = net.on ? tx('p2') + ' ' + (net.rand ? '' : net.code) + (net.ready ? ' ' + net.count + '/4' : ' …') : tx('p2'); document.querySelectorAll('#chs button').forEach((b, i) => b.parentNode.hidden = r || !(save.open || net.on)); const g = net.on && !net.host; $('#go').textContent = tx(g ? 'waitb' : net.on && !net.ready ? 'lwaits' : 'start'); };
// 逃走の素材は、選んだ時点・相手とつながった時点から先に読み始める
let early = 0; const ahead = () => { if (early) return; early = 1; const l = [G.rs ? 'n/city2.json' : 'n/city.json', 'n/mesh.json', G.rs ? 'n/ground2.webp' : 'n/ground.webp', 'n/fac2.webp', 'n/fac2m.webp', 'n/leaf2.webp', 'n/veh.bin', 'n/veh.webp', ...RNAMES.map(n => `a/${n}.glb`)]; const go = async () => { while (l.length) await fetch(l.shift(), { priority: 'low' }).then(r => r.arrayBuffer()).catch(() => {}); }; go(); go(); go(); };
setInterval(() => { if (net.on && $('#title').classList.contains('on') && lkey() !== G.lv) lobby(); }, 350);
const enter = async (code, host) => { lobby(tx('lconn')); const ok = await net.open(code, host).catch(() => false); lobby(ok ? '' : tx('lno')); };
$('#mw').onclick = () => { S.init(); S.play('click', .6); G.pm = 'story'; paint(); }; $('#mr').onclick = () => { S.init(); S.play('click', .6); G.pm = 'ride'; paint(); ahead(); };
$('#p1').onclick = () => { S.init(); if (net.on) net.close(); net.start = null; paint(); }; $('#p2').onclick = () => { S.init(); show('#lobby'); lobby(); };
$('#lmk').onclick = async () => { if (joining || net.on) return; joining = 1; $('#lmk').disabled = $('#lgn').disabled = true; try { await enter(String(1000 + Math.random() * 9000 | 0), true); } finally { joining = 0; $('#lmk').disabled = $('#lgn').disabled = false; } }; // 番号は4けた入れた時点で自動で入る。枠の中では送信(form)が止められるので使わない
let joining = 0; const joinNow = async () => { if (joining || net.on) return; const c = $('#lcode').value.replace(/[０-９]/g, d => String.fromCharCode(d.charCodeAt(0) - 65248)).replace(/\D/g, ''); if (c.length !== 4) return lobby(tx('l4')); joining = 1; $('#lcode').blur(); $('#lgn').disabled = $('#lmk').disabled = true; try { await enter(c, false); } finally { joining = 0; $('#lgn').disabled = $('#lmk').disabled = false; } };
$('#lgn').onclick = joinNow; $('#lcode').onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') joinNow(); }; $('#lcode').oninput = e => { if (!e.isComposing && e.target.value.replace(/[^0-9０-９]/g, '').length === 4) joinNow(); };
// 入口で何か失敗したら、黙らずに理由を出す
const why = e => { const m = String(e && (e.reason && (e.reason.message || e.reason) || e.message) || ''); if (m && $('#lobby').classList.contains('on')) $('#lm').textContent = tx('lno') + ' (' + m.slice(0, 90) + ')'; }; addEventListener('error', why); addEventListener('unhandledrejection', why);
// ---- 知らない人と遊ぶ（逃走だけ） ----
// 部屋主が出発の時刻を決める。だれも来なければひとりで出発し、走っている間も空きを知らせて途中から入れる
net.onclose = () => { if (!finding) M.stop(); }; let finding = 0, due = 0, had = 1, lost = 0;
const randGo = async force => {
  if (finding || joining) return; finding = 1; $('#lrn').disabled = $('#lmk').disabled = $('#lgn').disabled = true; net.start = null; G.pm = 'ride'; met.clear(); show('#lobby'); lobby(tx('rconn')); ahead();
  try { const r = force ? { c: force, h: false } : TEST ? await TEST() : await M.find(); if (!$('#lobby').classList.contains('on')) { finding = 0; M.stop(); return; } const ok = r && await net.open(r.c, r.h).catch(() => false); if (!ok) { finding = 0; M.stop(); net.close(); return lobby(tx('lno')); } net.rand = 1; had = 1; due = performance.now() + 20000; lost = performance.now() + 9000; G.sn = 0; if (r.h) net.cd = 20; lobby(); } finally { finding = 0; $('#lrn').disabled = $('#lmk').disabled = $('#lgn').disabled = false; }
};
const TEST = new URLSearchParams(location.search).has('bc') && window.__find;
setInterval(() => {
  if (!net.rand || finding) return; const t = performance.now(), n = net.count, run = !$('#title').classList.contains('on');
  if (net.host) {
    const over = run && !!ride.city && (G.mode !== 'ride' || !G.on && !G.hold || ride.end || ride.s > ride.city.len * .6 || $('#res').classList.contains('on')); M.state(over ? 4 : n, run ? 1 : 0, c => { if (net.rand && net.host && net.count < 2 && !run) randGo(c); });
    if (run) { net.cd = 0; return; } if (n > had) due = n > 3 ? Math.min(due, t + 3000) : Math.max(t + 6000, Math.min(due, t + 12000)); else if (n < 2 && had > 1) due = t + 20000; had = n; net.cd = Math.max(1, Math.ceil((due - t) / 1000));
    if (t > due && !document.hidden && !W.stage) { S.play('sting', .6); launch('ride', G.rs); }
  } else if (!run) { if (net.ready) lost = t + 7000; if (t > lost || net.full === 2) { net.close(); randGo(); } } // 部屋主がいなければ探し直す
}, 500);
$('#lrn').onclick = () => { S.init(); S.play('click', .6); if (!net.on) randGo(); };
$('#lx').onclick = () => { net.close(); net.start = null; lobby(); }; $('#lgo').onclick = () => { show('#lobby', false); paint(); };
$('#lsw').onclick = () => { G.pm = 'story'; S.play('sting', .6); launch('story', G.pick); }; $('#lsr').onclick = () => { G.pm = 'ride'; S.play('sting', .6); launch('ride', G.rs); };
$('#lk').onclick = async () => { const url = `${location.origin}${location.pathname}?r=${net.code}`; try { if (G.soft && navigator.share) return await navigator.share({ title: document.title, url }); await navigator.clipboard.writeText(url); $('#lk').textContent = tx('copied'); setTimeout(() => $('#lk').textContent = tx('lk'), 1800); } catch (e) { if (e && e.name !== 'AbortError') prompt(tx('lk'), url); } };
addEventListener('pointerdown', () => S.init(), { once: true, capture: true });
{ const r = new URLSearchParams(location.search).get('r'); if (/^\d{4}$/.test(r || '')) { history.replaceState(null, '', location.pathname); setTimeout(() => { show('#lobby'); enter(r, false); }, 300); } }

// ---- タイトル ----
async function title() {
  if (net.rand) { net.close(); net.start = null; }
  const id = ++G.run; cleanup(); unlock(); G.on = 0; G.hold = 1; W.turn = 0; arms.on = false; mode('title'); G.mh = ''; $('#mate').classList.remove('on'); net.reset('t'); net.me = {}; ['#res', '#over', '#pause', '#fin', '#card', '#fail'].forEach(s => show(s, false)); document.body.className = 'menu'; show('#title'); paint(); S.duck(1); S.music('dread', .5);
  document.querySelectorAll('#chs button').forEach((b, i) => { b.disabled = i > save.open; b.setAttribute('aria-label', tx('c' + i)); b.setAttribute('aria-pressed', i === G.pick); const r = (save.rec || {})['s' + i]; b.dataset.k = r ? r.k : ''; });
  const C = CH[0]; G.C = C; W.ground = 0; try {
    await W.setNode(4, 1); live(id); W.clearFlames(); (G.set || []).forEach(o => o.free()); G.set = []; W.yaw = W.tyaw = 0; W.pitch = W.tpitch = .06; look({ ...C.look, gL: [.62, 0, 1, .66] }, 1.9); show('#veil', false); W.fetchNode(4, 0).catch(() => {});
    const a = await W.actor('z_m14', { zombie: true }); if (id !== G.run) return a.free(); await gait(a, 'w'); if (id !== G.run) return a.free(); a.play('Walk', 0, .5); const z = new Zombie(W, a, 'w'); z.st = 'still'; a.root.position.set(W.pos.x + .1, 0, W.pos.z - 5.2); a.root.rotation.y = 2.6; a.own.uZ.value.z = .6; G.z.push(z);
    for (;;) { await wait(rnd(3, 6)); for (const k of [.1, .9, .0]) { W.torchK = k; await wait(rnd(.05, .12)); } await wait(rnd(.3, .9)); a.root.rotation.y = Math.random() < .5 ? .05 : 2.6; a.root.position.z = W.pos.z - (a.root.rotation.y < 1 ? 3.4 : 5.2); W.torchK = 1; if (a.root.rotation.y < 1) S.play('groan2', .5, 0, .7); }
  } catch (e) { if (!(e instanceof Stop)) { console.error(e); show('#veil', false); } }
}
G.pick = save.open; G.rs = 0;
document.querySelectorAll('#chs button').forEach((b, i) => b.onclick = () => { G.pick = i; document.querySelectorAll('#chs button').forEach((c, j) => c.setAttribute('aria-pressed', j === i)); S.init(); S.play('click', .6); });
// ---- 着せ替え ----
try { const q = JSON.parse(localStorage.getItem('ppd-who') || '{}'); net.who = { nm: clean(q.nm || R.name()), w: WHO[q.w] ? q.w : 0, o: COS[q.o] ? q.o : 0 }; if (q.c) { const i = COS.findIndex(c => c.id === q.c); net.who.o = i < 0 ? 0 : i; } } catch {}
const keepWho = () => { try { localStorage.setItem('ppd-who', JSON.stringify({ ...net.who, c: COS[net.who.o].id })); } catch {} };
let stage = null, dressing = 0; const dressUp = async () => { if (dressing) { dressing = 2; return; } do { dressing = 1; $('#ward').classList.add('ld'); await new Promise(r => setTimeout(r, 30)); await stage.set(net.who.w, net.who.o).catch(e => console.error(e)); } while (dressing === 2); dressing = 0; $('#ward').classList.remove('ld'); };
const sizeWard = () => { const b = $('#ws').getBoundingClientRect(); if (stage) stage.box = [b.left, b.top, b.width, b.height]; };
function ward(on) { show('#ward', on); document.body.classList.toggle('warding', on); if (!on) { W.stage = null; stage && stage.free(); net.who.nm = clean($('#wn').value); keepWho(); lobby(); return; }
  stage ||= new Stage(W); stage.rot = .35; W.stage = stage; W.paused = 0; $('#wn').value = net.who.nm; const pick = (box, l, k, label) => box.replaceChildren(...l.map(i => { const e = document.createElement('button'); e.textContent = label(i); e.setAttribute('aria-pressed', net.who[k] === i); e.onclick = () => { S.init(); S.play('click', .5); net.who[k] = i; [...box.querySelectorAll('button')].forEach(x => x.setAttribute('aria-pressed', x === e)); keepWho(); dressUp(); }; return e; }));
  pick($('#ww'), WHO.map((_, i) => i), 'w', i => tx('w' + i)); const box = $('#wo'); box.replaceChildren(); const sec = [[0]]; COS.forEach((c, i) => { if (i) (sec[c.cat + 1] ||= []).push(i); }); sec.forEach((l, n) => { if (n) { const h = document.createElement('h3'); h.textContent = tx('cat' + (n - 1)); box.append(h); } const d = document.createElement('div'); pick(d, l, 'o', i => tx('o_' + COS[i].id)); box.append(d); });
  box.onclick = e => { if (e.target.tagName === 'BUTTON') box.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === e.target)); }; const q = box.querySelector('[aria-pressed=true]'); requestAnimationFrame(() => { sizeWard(); if (q) box.scrollTop = Math.max(0, q.offsetTop - box.offsetTop - 60); }); dressUp(); }
$('#wb').onclick = $('#lw2').onclick = () => { S.init(); ward(true); }; $('#wx').onclick = () => ward(false); $('#wr').onclick = () => { const r = (n, o) => { let q; do q = Math.random() * n | 0; while (q === o); return q; }; net.who.w = r(WHO.length, net.who.w); net.who.o = r(COS.length, net.who.o); net.who.nm = clean($('#wn').value); S.play('click', .5); ward(true); }; $('#wn').onchange = () => { net.who.nm = $('#wn').value = clean($('#wn').value); keepWho(); }; $('#wn').onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter' && !e.isComposing) $('#wn').blur(); }; addEventListener('resize', () => setTimeout(sizeWard, 60));
{ const e = $('#ws'); let x = 0; e.onpointerdown = q => { x = q.clientX; stage.drag = 1; e.setPointerCapture(q.pointerId); }; e.onpointermove = q => { if (!stage || !stage.drag) return; const d = (q.clientX - x) * .012; x = q.clientX; stage.rot += d; stage.rv = d * 50; }; e.onpointerup = e.onpointercancel = () => { if (stage) stage.drag = 0; }; }
$('#go').onclick = () => { S.init(); if (net.on && (!net.host || !net.ready)) { show('#lobby'); return lobby(); } S.play('sting', .6); launch(G.pm || 'story', G.pm === 'ride' ? G.rs : G.pick); };
document.querySelectorAll('[data-home]').forEach(b => b.onclick = () => title());
$('#oq').onclick = () => G.mode === 'ride' ? rideDone(false) : title();
$('#retry').onclick = () => launch(G.mode, G.mode === 'ride' ? G.rs : G.ch);
[...$('#chr').children].forEach((b, i) => b.onclick = () => { G.rs = i; S.init(); S.play('click', .6); paint(); });
const pause = on => { if (on && (!G.on || G.hold)) return; W.paused = on ? 1 : 0; G.hold = on ? 1 : 0; if (G.mode === 'ride') S.engine(on ? 0 : .2); $('#retry').hidden = net.on && !net.host; G.fire = 0; show('#pause', on); document.body.className = on ? 'menu' : 'play'; S.duck(on ? .25 : 1); on ? unlock() : lock(); };
$('#bp').onclick = () => pause(true); $('#rs').onclick = () => pause(false);
const mi = () => { $('#bm').classList.toggle('off', S.muted); $('#bm').setAttribute('aria-pressed', S.muted); }; $('#bm').onclick = () => { S.init(); S.mute(!S.muted); mi(); }; mi();
document.querySelectorAll('#lang button').forEach((b, i) => b.onclick = () => { setLang(i); paint(); });
document.addEventListener('visibilitychange', () => { S.hush(document.hidden); document.hidden && document.body.className !== 'film' && pause(true); });
const sens = $('#sens'); sens.value = save.sens; sens.oninput = () => { save.sens = +sens.value; store(); };

// ---- 操作：なぞって見回す。撃つボタンに触れたままでも狙える ----
const cv = $('#cv'), fire = $('#fire'), held = new Map(); let locked = false, mx = null;
function turn(dx, dy, k = 1) { // 敵の近くを通るときだけ、わずかに遅くする
  if (!G.on || G.hold) return; let s = W.cam.fov / innerHeight * Math.PI / 180 * 2.9 * save.sens * k; if (k === 1) for (const z of G.z) if (!z.dead && z.st !== 'still') { const h = W.project(z.at('Spine2', lx), {}); if (h.d > 0 && Math.abs(h.x - innerWidth / 2) < .3 * h.px && Math.abs(h.y - innerHeight / 2) < .8 * h.px) { s *= .7; break; } }
  W.tyaw -= dx * s; W.tpitch = clamp(W.tpitch - dy * s, -1.15, 1.15);
}
function input(dt) { if (mx && !locked && G.on && !G.hold) { const e = mx.x / innerWidth; const v = e < .12 ? (.12 - e) : e > .88 ? (.88 - e) : 0; W.tyaw += v * dt * 16; } }
const down = e => { e.preventDefault(); S.init(); held.set(e.pointerId, [e.clientX, e.clientY]); try { e.currentTarget.setPointerCapture(e.pointerId); } catch {} };
const move = e => { const h = held.get(e.pointerId); if (!h) return; turn(e.clientX - h[0], e.clientY - h[1]); h[0] = e.clientX; h[1] = e.clientY; };
const up = e => { held.delete(e.pointerId); if (e.currentTarget === fire) { G.fire = 0; fire.classList.remove('on'); } };
cv.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return down(e); e.preventDefault(); S.init(); if (!G.on || G.hold) return; if (!locked && !G.tried) { lock(); } if (e.button === 2) reload(); else if (e.button === 0) G.fire = 1; });
cv.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return move(e); if (locked) turn(e.movementX, e.movementY, .62); else { if (mx) turn(e.clientX - mx.x, e.clientY - mx.y, 1.5); mx = { x: e.clientX, y: e.clientY }; } });
addEventListener('pointerup', e => { if (e.pointerType === 'mouse') G.fire = 0; }); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('pointerleave', () => mx = null);
fire.addEventListener('pointerdown', e => { down(e); G.fire = 1; fire.classList.add('on'); }); fire.addEventListener('pointermove', move); fire.addEventListener('pointerup', up); fire.addEventListener('pointercancel', up);
function lock() { if (matchMedia('(hover:none)').matches) return; G.tried = 1; try { const p = cv.requestPointerLock && cv.requestPointerLock(); p && p.catch && p.catch(() => {}); } catch {} }
function unlock() { G.tried = 0; try { document.pointerLockElement && document.exitPointerLock(); } catch {} }
document.addEventListener('pointerlockchange', () => { const l = document.pointerLockElement === cv; if (locked && !l && G.on && !G.hold && document.body.className !== 'film') pause(true); locked = l; });
addEventListener('contextmenu', e => e.preventDefault());
hud.rel.addEventListener('pointerdown', e => { e.preventDefault(); reload(); }); hud.rel.addEventListener('click', e => e.detail === 0 && reload());
$('#qt').addEventListener('pointerdown', e => { e.preventDefault(); about(); }); $('#qt').addEventListener('click', e => e.detail === 0 && about());
addEventListener('keydown', e => { if (e.repeat) return; if (document.body.className === 'film') { if (/^(Escape|Enter|Space)$/.test(e.code)) { e.preventDefault(); ride.skip && ride.skip(); } return; } if (/^(Digit|Numpad)[123]$/.test(e.code) && $('#pick').classList.contains('on')) $('#pl').children[e.code.slice(-1) - 1]?.click(); if (e.code === 'KeyQ') about(); if (e.code === 'KeyR') reload(); if (e.code === 'Space' && G.on && !G.hold) { e.preventDefault(); shoot(); } if (e.code === 'Escape' || e.code === 'KeyP') $('#pause').classList.contains('on') ? pause(false) : pause(true); });
apply(); title();
Object.assign(window, { G, W, CH, arms, gore, ride, net });
