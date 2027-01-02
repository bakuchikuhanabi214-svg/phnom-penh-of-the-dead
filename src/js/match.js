// ランダムマッチの待ち合わせ。空きのある部屋を教えてもらう。無ければ自分が部屋主になり、空きを知らせ続ける
let ws = null, code = '', tm = 0, f = null, st = { n: 1, r: 0 };
const url = c => `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/match${c ? '?c=' + c : ''}`;
const tell = () => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(st)); };
function host(w) { ws = w; w.onmessage = e => { if (w !== ws) return; let d; try { d = JSON.parse(e.data); } catch { return; } if (d && d.c && !d.h && f) f(d.c); }; w.onclose = () => { if (w !== ws) return; ws = null; const c = code; setTimeout(() => { if (code !== c || ws) return; try { const q = new WebSocket(url(c)); q.onopen = () => tell(); host(q); } catch {} }, 1500); }; clearInterval(tm); tm = setInterval(tell, 3000); tell(); }
export function find() { // → { c:部屋, h:自分が部屋主か }
  stop(); return new Promise(done => { let w, end = v => { clearTimeout(t); end = () => {}; done(v); }; const t = setTimeout(() => { const e = end; try { w.close(); } catch {} e(null); }, 9000); try { w = new WebSocket(url('')); } catch { return end(null); }
    w.onclose = w.onerror = () => end(null); w.onmessage = e => { let d; try { d = JSON.parse(e.data); } catch { return; } if (!d || !/^m[a-z0-9]{8}$/.test(d.c)) return; code = d.h ? d.c : ''; if (d.h) host(w); else { w.onclose = null; w.close(); } end({ c: d.c, h: !!d.h }); }; });
}
export const state = (n, r, moved) => { f = moved; if (n !== st.n || r !== st.r) { st = { n, r }; tell(); } };
export function stop() { clearInterval(tm); const w = ws; ws = null; code = ''; f = null; st = { n: 1, r: 0 }; if (w) try { w.close(); } catch {} }
