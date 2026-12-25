// ふたりプレイの中継。同じ4けたの番号に入った2人へ、届いた内容をそのまま渡すだけ（何も保存しない）
export class Room {
  constructor(state) { this.state = state; state.setWebSocketAutoResponse(new WebSocketRequestResponsePair('p', 'o')); }
  async fetch(req) {
    const l = this.state.getWebSockets(); if (l.length >= 6) try { l[0].close(4000, 'old'); } catch {} // 切れ残りで満室にならないように、古い順に外す
    const [a, b] = Object.values(new WebSocketPair()); this.state.acceptWebSocket(b); return new Response(null, { status: 101, webSocket: a });
  }
  webSocketMessage(ws, m) { if (typeof m !== 'string' || m.length > 6000) return; for (const s of this.state.getWebSockets()) if (s !== ws) try { s.send(m); } catch {} }
  webSocketClose(ws) { try { ws.close(); } catch {} }
}
export default {
  async fetch(req, env) {
    const m = new URL(req.url).pathname.match(/^\/ws\/(\d{4})$/);
    if (m) { if (req.headers.get('Upgrade') !== 'websocket') return new Response('websocket only', { status: 426 }); return env.ROOM.get(env.ROOM.idFromName(m[1])).fetch(req); }
    return env.ASSETS.fetch(req);
  },
};
