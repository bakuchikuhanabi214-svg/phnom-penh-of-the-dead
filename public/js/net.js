// ふたりで遊ぶための通信。届かないことがある前提で、いつも「いまの状態まるごと」を送る
const TOPIC = 'ppd', num = (v, a, b, d = 0) => typeof v === 'number' && isFinite(v) ? Math.max(a, Math.min(b, v)) : d;
const bc = code => { if (!window.BroadcastChannel) return null; const c = new BroadcastChannel('ppd-' + code); let f = null; c.onmessage = e => f && f(e.data); return { send: d => c.postMessage(d), on: g => f = g, close: () => c.close() }; };
async function viaRoom(code) { // claude.ai の画面で開いているとき
  if (!window.claude || !window.claude.use) return null; const r = await Promise.race([window.claude.use('room'), new Promise(y => setTimeout(() => y(null), 15000))]).catch(() => null); if (!r) return null;
  const j = await r.join('ppd-' + code); let f = null, bad = 0; await j.on(TOPIC, (m, x) => { const d = m && m.v ? m : x && x.v ? x : m && m.data; f && f(d); }); return { send: d => { try { const p = j.emit(TOPIC, d); p && p.catch && p.catch(() => { bad++; }); } catch { bad++; } }, on: g => f = g, close: () => { try { j.leave && j.leave(); } catch {} }, get bad() { return bad; } };
}
function viaSocket(code) { // 自分のサイトに置いたとき（worker.js が中継する）。切れたら何度でもつなぎ直す
  return new Promise(done => {
    let f = null, ws, dead = 0, first = 1, seen = 0, wait; const now = () => performance.now(), end = v => { if (first) { first = 0; done(v); } };
    const go = () => { clearTimeout(wait); if (dead) return; let w; try { w = ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws/${code}`); } catch { return end(null); } seen = now(); w.onopen = () => { if (w !== ws) return; seen = now(); end(api); }; w.onmessage = e => { if (w !== ws) return; seen = now(); if (e.data === 'o') return; try { f && f(JSON.parse(e.data)); } catch {} }; w.onclose = () => { if (w === ws && !dead) wait = setTimeout(go, 700); }; };
    const again = () => { const o = ws; ws = null; try { o && o.close(); } catch {} go(); };
    // 生きているかを確かめる。ほかのアプリから戻ったときは、すぐつなぎ直す
    const beat = setInterval(() => { if (dead) return clearInterval(beat); if (now() - seen > 6500) return again(); if (ws && ws.readyState === 1) ws.send('p'); }, 2000), back = () => { if (!dead && document.visibilityState === 'visible') again(); };
    document.addEventListener('visibilitychange', back); addEventListener('online', back); setTimeout(() => { if (first) { api.close(); end(null); } }, 12000);
    const api = { send: d => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(d)); }, on: g => f = g, close: () => { dead = 1; clearTimeout(wait); clearInterval(beat); document.removeEventListener('visibilitychange', back); removeEventListener('online', back); try { ws && ws.close(); } catch {} } }; go();
  });
}
export class Net {
  constructor() { this.on = false; this.host = false; this.code = ''; this.me = {}; this.reset(); this.id = Math.random().toString(36).slice(2, 9); }
  reset(key = '') { this.key = key; this.mine = {}; this.peer = null; this.his = {}; this.evs = []; }
  get live() { return this.on && this.last && performance.now() - this.last < 7000; }
  async open(code, host) {
    this.close(); this.host = host; this.code = code; const T = new URLSearchParams(location.search).has('bc'); this.ch = T ? bc(code) : await viaRoom(code) || (window.claude ? null : await viaSocket(code)); if (!this.ch) return false;
    this.on = true; this.last = 0; this.pid = ''; this.reset(); this.ch.on(d => this.hear(d)); this.timer = setInterval(() => this.tick(), 110); return true;
  }
  close() { clearInterval(this.timer); if (this.ch) { try { this.ch.send({ v: 1, id: this.id, bye: 1 }); } catch {} this.ch.close(); } this.ch = null; this.on = false; this.last = 0; this.full = 0; }
  // 送る：場面の番号・自分の状態・これまでに与えた傷の合計
  tick() { if (!this.ch) return; const d = { v: 1, id: this.id, h: this.host ? 1 : 0, k: this.key, ...(this.host && this.start ? { go: this.start } : {}), ...this.me }; const m = Object.entries(this.mine); if (m.length) d.d = Object.fromEntries(m.slice(-60).map(([k, v]) => [k, Math.round(v * 100) / 100])); this.ch.send(d); }
  hear(d) {
    if (!d || typeof d !== 'object' || d.v !== 1 || typeof d.id !== 'string' || d.id === this.id || d.id.length > 12) return; if (d.h === (this.host ? 1 : 0)) { this.full = 1; return; } if (this.pid && this.pid !== d.id && this.live) return; if (d.bye) { this.last = 0; this.onleave && this.onleave(); return; }
    const first = !this.live; this.pid = d.id; this.last = performance.now(); first && this.onjoin && this.onjoin(); const g = d.go; if (!this.host && g && typeof g === 'object') this.onstart && this.onstart({ mode: g.mode === 'ride' ? 'ride' : 'story', ch: num(g.ch, 0, 4) | 0, n: num(g.n, 0, 1e9) | 0 });
    const p = { k: String(d.k || '').slice(0, 24), l: num(d.l, 0, 9, 5), yaw: num(d.y, -1e4, 1e4), pitch: num(d.p, -2, 2), f: num(d.f, 0, 1e9) | 0, st: num(d.st, -1, 1e6), s: num(d.s, -10, 1e5), up: num(d.up, 0, 1e6) | 0 }; this.peer = p;
    if (p.k !== this.key || !d.d || typeof d.d !== 'object') return; let n = 0; for (const k of Object.keys(d.d)) { if (++n > 80 || k.length > 14) break; const v = num(d.d[k], 0, 999); if (v > (this.his[k] || 0)) this.his[k] = v; }
  }
  hit(id, n) { if (this.on && id) { const v = (this.mine[id] || 0) + n; delete this.mine[id]; this.mine[id] = v; } }
  // 相手が新しく与えた傷。読むと消える
  take(id) { const v = this.his[id] || 0, u = this.used ||= {}, o = u[this.key + id] || 0; if (v <= o) return 0; u[this.key + id] = v; return v - o; }
}
