// いっしょに遊ぶための通信（本編は2人、逃走は4人まで）。届かないことがある前提で、いつも「いまの状態まるごと」を送る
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
export const clean = s => [...String(s ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, '').trim()].slice(0, 10).join('');
// 知らない人どうしの部屋では、ひどい名前を伏せる
const NG = ['fuck', 'nigg', 'cunt', 'rape', 'hitler', 'http', 'www.', '.com', '死ね', 'しね', '殺す', 'ころす', 'まんこ', 'ちんこ', 'ちんぽ', 'マンコ', 'チンコ', 'レイプ', 'れいぷ', 'きちがい'], mild = s => { const k = s.normalize('NFKC').toLowerCase().replace(/[\s_\-*・]/g, ''); return NG.some(w => k.includes(w)) ? '' : s; };
const now = () => performance.now();
export const MAXP = 4;
export class Net {
  // ros：席順の名簿（0番が部屋を作った人）。作った人だけが決めて配る。抜けた席は '' のまま残し、次に来た人が座る
  constructor() { this.on = false; this.host = false; this.code = ''; this.me = {}; this.id = Math.random().toString(36).slice(2, 9); this.ps = new Map(); this.ros = []; this.hid = ''; this.who = { nm: '', w: 0, o: 0 }; this.rand = 0; this.cd = 0; this.reset(); }
  reset(key = '') { this.key = key; this.mine = {}; this.used = {}; for (const q of this.ps.values()) { q.his = {}; q.used = {}; } }
  ok(q) { return !!q && now() - q.last < 7000; }
  get all() { return this.ros.map(id => this.ps.get(id)).filter(q => q && this.ok(q)); } // いまつながっている相手。席の順
  get live() { return this.on && this.all.length > 0; }
  get ready() { return this.on && (this.host ? this.live : this.ok(this.ps.get(this.hid))); } // 始められる状態か
  get count() { return this.on ? 1 + this.all.length : 1; }
  get slot() { const i = this.ros.indexOf(this.id); return i < 0 ? this.host ? 0 : 1 : i; }
  get peer() { const a = this.all, h = this.ps.get(this.hid); return ((!this.host && h) || a[0] || this.ps.values().next().value || {}).p || null; } // 2人のときの相手
  get ups() { let n = 0; for (const q of this.ps.values()) n += q.p ? q.p.up : 0; return n; }
  // 手当てに来られる仲間がいるか（まだ場面を読み込んでいる人も数える）
  get aid() { return this.all.some(q => q.p && !(q.p.l <= 0 && q.p.k === this.key)); }
  async open(code, host) {
    this.close(); this.host = host; this.code = code; const T = new URLSearchParams(location.search).has('bc'); this.ch = T ? bc(code) : await viaRoom(code) || (window.claude ? null : await viaSocket(code)); if (!this.ch) return false;
    this.on = true; this.ps.clear(); this.ros = host ? [this.id] : []; this.hid = host ? this.id : ''; this.reset(); this.ch.on(d => this.hear(d)); this.timer = setInterval(() => this.tick(), 110); return true;
  }
  close() { clearInterval(this.timer); if (this.ch) { try { this.ch.send({ v: 2, id: this.id, bye: 1 }); } catch {} this.ch.close(); } this.ch = null; this.on = false; this.ps.clear(); this.ros = []; this.hid = ''; this.full = 0; this.rand = 0; this.cd = 0; this.onclose && this.onclose(); }
  // 送る：場面の番号・自分の状態・これまでに与えた傷の合計
  tick() {
    if (!this.ch) return; if (this.count > 2 && (this.tk = (this.tk || 0) + 1) % 3 === 0) return; // 人数が多いときは少し間引く
    const d = { v: 2, id: this.id, h: this.host ? 1 : 0, k: this.key, ...(this.host ? { r: this.ros, ...(this.start ? { go: this.start } : {}), ...(this.cd ? { cd: this.cd } : {}) } : {}), ...this.who, ...this.me }, m = Object.entries(this.mine); if (m.length) d.d = Object.fromEntries(m.slice(-60).map(([k, v]) => [k, Math.round(v * 100) / 100])); this.ch.send(d);
  }
  seat(id) { // 名簿に入れる。切れて20秒たった席は空いたものとみなす
    const R = this.ros; if (R.includes(id)) return true; for (let i = 1; i < R.length; i++) { const q = this.ps.get(R[i]); if (!q || now() - q.last > 20000) { this.ps.delete(R[i]); R[i] = ''; } }
    let i = R.indexOf('', 1); if (i < 0) { if (R.length >= MAXP) return false; i = R.length; } R[i] = id; return true;
  }
  hear(d) {
    if (!d || typeof d !== 'object' || d.v !== 2 || typeof d.id !== 'string' || d.id === this.id || !/^[a-z0-9]{1,12}$/.test(d.id)) return;
    if (d.bye) { const q = this.ps.get(d.id); if (!q || !this.ros.includes(d.id)) return; this.ps.delete(d.id); if (this.host) { const i = this.ros.indexOf(d.id); if (i > 0) this.ros[i] = ''; } if (d.id === this.hid) this.hid = ''; this.onleave && this.onleave(); return; }
    if (d.h) { // 部屋を作った人からの知らせ
      if (this.host) { this.full = 1; return; } if (this.hid && this.hid !== d.id && this.ok(this.ps.get(this.hid))) return; this.hid = d.id;
      if (Array.isArray(d.r)) this.ros = d.r.slice(0, MAXP).map(x => typeof x === 'string' ? x.slice(0, 12) : ''); this.full = this.ros.includes(this.id) ? 0 : this.ros.filter(Boolean).length >= MAXP ? 2 : 0; if (this.ros[0] !== d.id) return;
    } else if (this.host) { if (!this.seat(d.id)) return; } else if (!this.ros.includes(d.id)) return;
    let q = this.ps.get(d.id); const first = !this.ok(q); if (!q) this.ps.set(d.id, q = { id: d.id, his: {}, used: {} }); q.last = now();
    const p = { k: String(d.k || '').slice(0, 24), l: num(d.l, 0, 9, 5), yaw: num(d.y, -1e4, 1e4), pitch: num(d.p, -2, 2), f: num(d.f, 0, 1e9) | 0, st: num(d.st, -1, 1e6), s: num(d.s, -10, 1e5), up: num(d.up, 0, 1e6) | 0, cd: num(d.cd, 0, 99) | 0, nm: this.rand ? mild(clean(d.nm)) : clean(d.nm), w: num(d.w, 0, 99) | 0, o: num(d.o, 0, 99) | 0 }; q.p = p; first && this.onjoin && this.onjoin();
    const g = d.go; if (d.h && g && typeof g === 'object' && this.ros.includes(this.id)) this.onstart && this.onstart({ mode: g.mode === 'ride' ? 'ride' : 'story', ch: num(g.ch, 0, 4) | 0, n: num(g.n, 0, 1e9) | 0, m: num(g.m, 2, MAXP, 2) | 0 });
    if (p.k !== this.key || !d.d || typeof d.d !== 'object') return; let n = 0; for (const k of Object.keys(d.d)) { if (++n > 80 || k.length > 14) break; const v = num(d.d[k], 0, 999); if (v > (q.his[k] || 0)) q.his[k] = v; }
  }
  hit(id, n) { if (this.on && id) { const v = (this.mine[id] || 0) + n; delete this.mine[id]; this.mine[id] = v; } }
  // 仲間が新しく与えた傷の合計。読むと消える
  take(id) { let s = 0; for (const q of this.ps.values()) { const v = q.his[id] || 0, o = q.used[id] || 0; if (v > o) { q.used[id] = v; s += v - o; } } return s; }
}
