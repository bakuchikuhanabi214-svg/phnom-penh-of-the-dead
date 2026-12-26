// 音：すべて自作の効果音と曲
const N = ['gun','shot','reload','empty','hit','head','groan0','groan1','groan2','groan3','die0','die1','attack','roar','wail','hurt','boom','item','miss','ding','step','whoosh','shriek','far','burst','fall','click','sting','heart','sob','creak','drip','metal','rifle'];
const LEN = { dread: 32, hunt: 32 * 60 / 104, dawn: 32 * 60 / 84 };
let ac, out, buf = {}, cur, curN, mg, lay, want = 0; export let muted = false;
try { muted = localStorage.getItem('ppd-mute') === '1'; } catch {}
export function init() {
  if (ac) { ac.state !== 'running' && ac.resume().catch(() => {}); return; }
  ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); const c = ac.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 5; out.connect(c).connect(ac.destination); out.gain.value = muted ? 0 : 1;
  mg = ac.createGain(); mg.connect(out); ac.resume().catch(() => {}); N.forEach(get);
  get('hunt').then(b => { if (!b) return; const s = ac.createBufferSource(); lay = ac.createGain(); lay.gain.value = 0; s.buffer = b; s.loop = true; s.loopEnd = Math.min(b.duration, LEN.hunt); s.connect(lay).connect(mg); s.start(); });
}
function get(n) { return buf[n] ||= fetch(`a/${n}.mp3`).then(r => r.arrayBuffer()).then(b => new Promise((y, x) => ac.decodeAudioData(b, y, x))).then(b => (buf[n].b = b)).catch(() => null); }
export function play(n, v = 1, pan = 0, rate = 1) {
  if (!ac || !buf[n] || !buf[n].b) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf[n].b; s.playbackRate.value = rate; g.gain.value = v; s.connect(g);
  if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(p).connect(out); } else g.connect(out); s.start();
}
export async function music(n, v = .5) {
  if (!ac || curN === n) return; curN = n; const o = cur; cur = null; if (o) { o.g.gain.setTargetAtTime(0, ac.currentTime, .8); o.s.stop(ac.currentTime + 4); }
  if (!n) return; const b = await get(n); if (!b || curN !== n) return;
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; s.loopEnd = Math.min(b.duration, LEN[n]); g.gain.setValueAtTime(0, ac.currentTime); g.gain.setTargetAtTime(v, ac.currentTime, .6); s.connect(g).connect(mg); s.start(); cur = { s, g };
}
// 敵が近いほど、低い太鼓と弦が大きくなる
export function level(k) { k = curN === 'hunt' ? 0 : k * k * .42; if (!lay || Math.abs(k - want) < .02 && k) return; want = k; lay.gain.setTargetAtTime(k, ac.currentTime, k ? .7 : 1.6); }
// 鳴り続ける音（エンジン）。k:大きさ r:高さ。0 で止める
let lp; export async function engine(k, r = 1) { if (!ac) return; if (!lp) { if (!k) return; lp = { g: ac.createGain() }; lp.g.gain.value = 0; lp.g.connect(out); const b = await get('engine'); if (!b) return; lp.s = ac.createBufferSource(); lp.s.buffer = b; lp.s.loop = true; lp.s.loopStart = .05; lp.s.loopEnd = Math.min(2.03, b.duration); lp.s.connect(lp.g); lp.s.start(); } lp.g.gain.setTargetAtTime(k, ac.currentTime, .15); lp.s && lp.s.playbackRate.setTargetAtTime(r, ac.currentTime, .2); }
// 無線の雑音。k:大きさ、0 で止める
let hs; export function hiss(k) { if (!ac) return; if (!hs) { if (!k) return; const b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < .002 ? 1 : .32); const s = ac.createBufferSource(), f = ac.createBiquadFilter(); hs = ac.createGain(); hs.gain.value = 0; s.buffer = b; s.loop = true; f.type = 'bandpass'; f.frequency.value = 1900; f.Q.value = .7; s.connect(f).connect(hs).connect(out); s.start(); } hs.gain.setTargetAtTime(k, ac.currentTime, .05); }
// 追ってくるバイクの音。k:大きさ r:高さ
let mt; export async function moto(k, r = 1) { if (!ac) return; if (!mt) { if (!k) return; mt = { g: ac.createGain() }; mt.g.gain.value = 0; mt.g.connect(out); const b = await get('engine'); if (!b) return; mt.s = ac.createBufferSource(); mt.s.buffer = b; mt.s.loop = true; mt.s.loopStart = .05; mt.s.loopEnd = Math.min(2.03, b.duration); mt.s.connect(mt.g); mt.s.start(); } mt.g.gain.setTargetAtTime(k, ac.currentTime, .12); mt.s && mt.s.playbackRate.setTargetAtTime(1.75 * r, ac.currentTime, .15); }
export function duck(k) { mg && mg.gain.setTargetAtTime(k, ac.currentTime, .1); }
export function mute(m) { muted = m; out && (out.gain.value = m ? 0 : 1); try { localStorage.setItem('ppd-mute', m ? '1' : '0'); } catch {} }
export function hush(h) { ac && (h ? ac.suspend() : ac.resume()).catch(() => {}); }
