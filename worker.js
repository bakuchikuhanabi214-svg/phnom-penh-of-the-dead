// いっしょに遊ぶための中継。同じ4けたの番号に入った人（4人まで）へ、届いた内容をそのまま渡すだけ（何も保存しない）
export class Room {
  constructor(state) { this.state = state; state.setWebSocketAutoResponse(new WebSocketRequestResponsePair('p', 'o')); }
  async fetch(req) {
    const l = this.state.getWebSockets(); if (l.length >= 10) try { l[0].close(4000, 'old'); } catch {} // 切れ残りで満室にならないように、古い順に外す
    const [a, b] = Object.values(new WebSocketPair()); this.state.acceptWebSocket(b); return new Response(null, { status: 101, webSocket: a });
  }
  webSocketMessage(ws, m) { if (typeof m !== 'string' || m.length > 6000) return; for (const s of this.state.getWebSockets()) if (s !== ws) try { s.send(m); } catch {} }
  webSocketClose(ws) { try { ws.close(); } catch {} }
}
// 全国ランキング。保存するのは、端末ごとの乱数・名前・得点・日時だけ。b は s0〜s4（本編）か r・r1（逃走の大通り・河岸）、二人は頭に d、3〜4人は q（逃走だけ）
const CAP = b => b.includes('r') ? 120000 : 20000, BOARD = /^(d?(s[0-4]|r1?)|qr1?)$/, ID = /^[a-z0-9]{16,40}$/;
const NG = ['fuck', 'nigg', 'cunt', 'rape', 'hitler', 'http', 'www.', '.com', '死ね', 'しね', '殺す', 'ころす', 'まんこ', 'ちんこ', 'ちんぽ', 'レイプ', 'れいぷ', 'きちがい'];
const clean = v => { const s = [...String(v ?? '').normalize('NFKC').replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}<>]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, 12).join(''), k = s.toLowerCase().replace(/[\s_\-*]/g, ''); return !k || NG.some(w => k.includes(w)) ? '' : s; };
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
export class Board {
  constructor(state) { this.q = state.storage.sql; this.hits = new Map(); this.q.exec('CREATE TABLE IF NOT EXISTS s(b TEXT, id TEXT, n TEXT, p INTEGER, t INTEGER, PRIMARY KEY(b,id)); CREATE INDEX IF NOT EXISTS sp ON s(b,p DESC,t);'); }
  view(b, id) {
    const top = this.q.exec('SELECT id,n,p FROM s WHERE b=? ORDER BY p DESC,t LIMIT 20', b).toArray().map(r => ({ n: r.n, p: r.p, me: r.id === id ? 1 : 0 })), all = this.q.exec('SELECT COUNT(*) c FROM s WHERE b=?', b).one().c;
    const m = this.q.exec('SELECT p,t,n FROM s WHERE b=? AND id=?', b, id || '').toArray()[0]; return { top, all, me: m ? { n: m.n, p: m.p, r: this.q.exec('SELECT COUNT(*) c FROM s WHERE b=? AND (p>? OR p=? AND t<?)', b, m.p, m.p, m.t).one().c + 1 } : null };
  }
  async fetch(req) {
    const u = new URL(req.url); if (req.method === 'GET') { const b = u.searchParams.get('b') || ''; return BOARD.test(b) ? json(this.view(b, u.searchParams.get('id'))) : json({ e: 'bad' }, 400); }
    const ip = req.headers.get('CF-Connecting-IP') || '-', now = Date.now(), h = (this.hits.get(ip) || []).filter(t => now - t < 60000); if (h.length >= 15) return json({ e: 'busy' }, 429); h.push(now); if (this.hits.size > 2000) this.hits.clear(); this.hits.set(ip, h);
    const x = await req.text(); if (x.length > 400) return json({ e: 'bad' }, 400); let d; try { d = JSON.parse(x); } catch { return json({ e: 'bad' }, 400); }
    if (!d || !ID.test(d.id) || !BOARD.test(d.b)) return json({ e: 'bad' }, 400); const n = clean(d.n); if (!n) return json({ e: 'name' }, 400);
    this.q.exec('UPDATE s SET n=? WHERE id=?', n, d.id);
    if (d.p !== undefined) { if (!Number.isInteger(d.p) || d.p < 0 || d.p > CAP(d.b)) return json({ e: 'bad' }, 400);
      this.q.exec('INSERT INTO s VALUES(?,?,?,?,?) ON CONFLICT(b,id) DO UPDATE SET t=CASE WHEN excluded.p>p THEN excluded.t ELSE t END, p=MAX(p,excluded.p)', d.b, d.id, n, d.p, now);
      this.q.exec('DELETE FROM s WHERE b=? AND id IN (SELECT id FROM s WHERE b=? ORDER BY p DESC,t LIMIT -1 OFFSET 5000)', d.b, d.b); }
    return json(this.view(d.b, d.id));
  }
}
export default {
  async fetch(req, env) {
    const u = new URL(req.url), m = u.pathname.match(/^\/ws\/(\d{4})$/);
    if (m) { if (req.headers.get('Upgrade') !== 'websocket') return new Response('websocket only', { status: 426 }); return env.ROOM.get(env.ROOM.idFromName(m[1])).fetch(req); }
    if (u.pathname === '/api/score') { const o = req.headers.get('Origin'); if (!['GET', 'POST'].includes(req.method) || req.method === 'POST' && o !== u.origin) return json({ e: 'bad' }, 403); return env.BOARD.get(env.BOARD.idFromName('all')).fetch(req); }
    if (u.pathname === '/play') return env.ASSETS.fetch(new Request(u.origin + '/', req)); // Xに新しいリンクとして読み直してもらうための入口
    return env.ASSETS.fetch(req);
  },
};
