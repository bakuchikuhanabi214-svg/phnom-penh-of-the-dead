// 攻撃を受けたときの見え方。血はレンズに付いた液体として描き、にじむ視界と首の振れで衝撃を出す
const box = document.querySelector('#lens'), N = 320, rnd = (a = 1, b = 0) => b + (a - b) * Math.random(); let set = null, live = [];
// 液体の厚みを計算して、陰影とつやを付ける
function paint(kind) {
  const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), im = x.createImageData(N, N), h = new Float32Array(N * N), B = [];
  const add = (px, py, r, sx = 1, sy = 1, a = 0) => B.push([px, py, r, sx, sy, Math.cos(a), Math.sin(a)]);
  if (kind === 0) { const a0 = rnd(6.3), ox = 160 - Math.cos(a0) * 50, oy = 160 - Math.sin(a0) * 50; for (let i = 0; i < 120; i++) { const a = a0 + (Math.random() + Math.random() - 1) * 1.25, d = Math.pow(Math.random(), 1.25) * 185, r = (Math.random() < .16 ? rnd(6, 13) : rnd(1.2, 5)) * (1.25 - d / 210); add(ox + Math.cos(a) * d, oy + Math.sin(a) * d, r, rnd(1.1, 1.6 + d / 45), 1, a); } }
  else if (kind === 1) for (let i = 0; i < 34; i++) { const a = rnd(6.3), d = Math.pow(Math.random(), .6) * 140, r = rnd(1.5, 9); add(160 + Math.cos(a) * d, 160 + Math.sin(a) * d, r, rnd(1, 1.6), 1, rnd(3)); }
  else { let px = 160, w = rnd(7, 11); add(160, 26, 15, 1, 1.15); for (let y = 26; y < 262; y += 5) { px += rnd(-1.5, 1.5); w = Math.max(3.6, w * .985 + rnd(-.4, .4)); add(px, y, w); } add(px, 268, 14, 1, 1.35); }
  for (const [px, py, r, sx, sy, ca, sa] of B) { const R = r * Math.max(sx, sy) * 1.7; for (let j = Math.max(0, py - R | 0); j < Math.min(N, py + R); j++) for (let i = Math.max(0, px - R | 0); i < Math.min(N, px + R); i++) { const dx = i - px, dy = j - py, u = (dx * ca + dy * sa) / sx, v = (-dx * sa + dy * ca) / sy, d = (u * u + v * v) / (r * r); if (d < 2.4) h[j * N + i] += Math.exp(-d * 1.9) * Math.min(1, .45 + r / 26); } }
  const D = im.data, at = (i, j) => { const v = h[Math.max(0, Math.min(N - 1, j)) * N + Math.max(0, Math.min(N - 1, i))]; return Math.min(1, v); };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const o = (j * N + i) * 4, gr = .5 + .5 * Math.sin(i * .11 + Math.sin(j * .07) * 2.4) * Math.sin(j * .13 + Math.sin(i * .05) * 2.1), v = at(i, j) * (kind === 0 ? .72 + .4 * gr : 1); if (v < .10) continue; const nx = (at(i - 1, j) - at(i + 1, j)) * 5, ny = (at(i, j - 1) - at(i, j + 1)) * 5, l = Math.hypot(nx, ny, 1), s = Math.max(0, (nx * -.45 + ny * -.62 + .64) / l), spec = Math.pow(s, 34), th = Math.min(1, v * 1.15), edge = Math.min(1, (v - .10) / .13);
    D[o] = 14 + 62 * (1 - th * .8) * (.4 + .7 * s) + spec * 74; D[o + 1] = 1 + 3 * (1 - th) + spec * 48; D[o + 2] = 1 + 3 * (1 - th) + spec * 44; D[o + 3] = 255 * edge * (.74 + .22 * th);
  }
  x.putImageData(im, 0, 0); return c;
}
export const ready = () => { set ||= [0, 0, 0, 1, 1, 2, 2, 2].map(k => [k, paint(k)]); };
const pick = k => { const l = set.filter(s => s[0] === k); return l[Math.random() * l.length | 0][1]; };
function drop(src, x, y, size, rot, life, run = 0) {
  const c = document.createElement('canvas'); c.width = c.height = N; c.getContext('2d').drawImage(src, 0, 0); c.style.cssText = `left:${x}px;top:${y}px;width:${size}px;height:${size}px;margin:${-size / 2}px`; box.append(c);
  const t = `rotate(${rot}deg)`, a = c.animate([{ transform: `${t} scale(.62)`, opacity: 0 }, { transform: `${t} scale(1.04)`, opacity: 1, offset: .035 }, { transform: `${t} scale(1)`, opacity: .96, offset: .09 }, { transform: `translateY(${run * .75}px) ${t}`, opacity: .8, offset: .62 }, { transform: `translateY(${run}px) ${t}`, opacity: 0 }], { duration: life, easing: 'linear', fill: 'both' }); live.push(c); a.onfinish = () => { c.remove(); live = live.filter(k => k !== c); }; while (live.length > 16) live.shift().remove();
}
// ang：攻撃が来た向き（左が正・ラジアン）　n：強さ
export function hurt(ang = 0, n = 1) {
  ready(); const w = innerWidth, h = innerHeight, m = Math.min(w, h), side = -Math.sin(ang), cx = w * (.5 + .40 * (Math.abs(side) > .25 ? Math.sign(side) : rnd(-1, 1))), cy = h * rnd(.26, .56);
  film(cx < w / 2 ? cx - m * .18 : cx + m * .18, cy, m); drop(pick(0), cx, cy, m * rnd(.62, .84) * (n > 1 ? 1.25 : 1), rnd(360), 3800, m * .03); drop(pick(1), w * .5 + (cx - w * .5) * .5, h * rnd(.25, .7), m * rnd(.55, .8), rnd(360), 3200);
  for (let i = 0; i < 2 + n; i++) drop(pick(2), cx + rnd(-.24, .24) * m, cy + rnd(.05, .3) * m, m * rnd(.34, .52), rnd(-4, 4), rnd(3600, 5200), m * rnd(.12, .34)); if (n > 1 || Math.random() < .5) drop(pick(0), w * rnd(.1, .9), h * rnd(.08, .9), m * rnd(.3, .45), rnd(360), 3600, m * .02);
}
function film(cx, cy, m) { const e = document.createElement('i'); e.style.cssText = `position:absolute;inset:-6%;background:radial-gradient(ellipse ${m * .62 | 0}px ${m * .85 | 0}px at ${cx}px ${cy}px,#3a0302d9,#26020199 38%,#1600004d 66%,#0000);filter:blur(9px)`; box.append(e); e.animate([{ opacity: 0 }, { opacity: 1, offset: .04 }, { opacity: .55, offset: .3 }, { opacity: 0 }], { duration: 2300, easing: 'ease-out', fill: 'both' }).onfinish = () => e.remove(); }
export function wipe() { live.forEach(c => c.remove()); box.replaceChildren(); live = []; }
