// 章の途中で選ぶ強化。P は「いま持っている段数」
export const PERK = { dmg: 4, mag: 3, load: 3, life: 3, push: 2, blood: 2, pierce: 1, head: 1, luck: 1 }; // それぞれの上限
export const ONCE = ['heal', 'shell']; // その場で効くもの
export const P = {};
export const n = k => P[k] || 0, total = o => Object.values(o).reduce((a, b) => a + b, 0);
export const set = o => { for (const k in PERK) { const v = Math.floor(+(o || {})[k]) || 0; if (v > 0) P[k] = Math.min(PERK[k], v); else delete P[k]; } };
export const copy = () => ({ ...P });
export const dmg = () => 1 + .25 * n('dmg'), mag = () => 8 + 4 * n('mag'), load = () => .95 * (1 - .22 * n('load')), life = () => 5 + n('life'), blood = () => [0, 10, 6][n('blood')];
// 途中の章から始めたとき、強化の記録がなければ渡す分（1章につき2つ）
export const given = i => { const o = {}; for (const k of ['dmg', 'life', 'mag', 'dmg', 'load', 'life', 'dmg', 'push'].slice(0, i * 2)) o[k] = (o[k] || 0) + 1; return o; };
export function offer(hurt) { // 3つ出す。大けがのときは手当てを必ず入れる
  const a = Object.keys(PERK).filter(k => n(k) < PERK[k]), out = []; if (hurt) out.push('heal'); else if (Math.random() < .3) out.push('shell');
  while (out.length < 3 && a.length) out.push(a.splice(Math.random() * a.length | 0, 1)[0]); for (const k of ONCE) if (out.length < 3 && !out.includes(k)) out.push(k); return out.sort(() => Math.random() - .5);
}
