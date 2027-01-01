# 部屋コードの中つぎ（room/）

「みんなで遊ぶ」ゲームを、はなれたスマホどうしで遊ぶための小さなサーバーです。Cloudflare の無料プランで動きます。
ゲームのルールは持たず、押したボタンを来た順にくばるだけなので、ゲームを足しても直す必要はありません。

## 公開のしかた（スマホでOK・1回だけ）
1. 下のリンクを開いて、Cloudflare にログインする
   https://deploy.workers.cloudflare.com/?url=https://github.com/shorn0618/benri-toolbox/tree/main/room
2. GitHub とつなぐ（聞かれたら許可する）
3. 名前は変えずに「Create and deploy」を押して、数分待つ
4. 出てきた `https://benri-room.◯◯.workers.dev` のURLを Claude に送る
5. Claude が `party-room.js` の `endpoint` に入れて公開する → 「部屋コードで遊ぶ」が出る

APIキーやクレジットカードはいりません。無料の上限をこえた日は、その日だけ部屋が使えなくなります（1台で遊ぶほうは、そのまま使えます）。

## しくみ
- `POST /room/new` … 空いている5けたの番号で部屋を作る
- `GET /room/ws?code=12345` … つなぐ（WebSocket）。1部屋20人まで
- 覚えるもの: 呼び名・今のゲームの記録（答え・絵・声）。最後に使ってから24時間で全部消える。IPアドレスは保存しない
- `ORIGINS` に書いたページからだけ使える。ドメインを変えたら足す
- 役やお題も全員のスマホにとどく作りなので、開発者用の道具を使えばのぞける（友だちどうしの遊び用）

## 手元で確かめる
`npx wrangler dev --port 8787 --var ORIGINS:http://localhost:8130` と `python3 -m http.server 8130`、そのあと kit の `room.js`（全ゲームを3人で最後まで）と `room2.js`（切断・とばす・係の交代など）。
