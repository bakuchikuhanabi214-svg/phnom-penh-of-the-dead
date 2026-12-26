# プノンペン・オブ・ザ・デッド

停電した真夜中のプノンペンを、懐中電灯と銃だけで進む一人称ホラーシューティング。Three.js 製。流血表現あり。

- `public/` ゲーム本体
- `src/` 元のプログラム。`npx esbuild src/js/game.js --bundle --minify --format=esm --outfile=public/js/main.js` で1本にまとめる
- `worker.js` ふたりプレイの中継と全国ランキング（Cloudflare Workers + Durable Objects。ランキングは端末ごとの乱数・名前・得点・日時だけを保存）

`npx wrangler deploy` で公開。Cloudflare Pages では中継が動かないので Workers に置く。

## クレジット
- 地図：© OpenStreetMap contributors（ODbL）
- 人物：Microsoft Rocketbox（MIT、`public/a/ROCKETBOX_LICENSE.txt`）
- 動き：mocap.cs.cmu.edu（NSF EIA-0196217）
- 質感：Poly Haven、ambientCG（CC0）
