# STRIDE v0.7.0　Body Awareness　／　2026-12-23

[試験場](index.html)　／　[全身 Studio](examples/Stride-v070-Studio.html)　／　[操作と検査手順](README.md)　／　[移植](KIT.md)　／　[映像](media/v070/STRIDE-v070-Body.mp4)

## 基準と判断

- 本人確認済みの基準は [STRIDE v0.6.1](https://github.com/wedgew00d/stride-fps/tree/4a4b7d578e8d8c5c43ef3fe2038a335ce2dd786b)。作業開始時の単体試遊版・main・Pages の HTML が一致した。SHA-256 は `8465f555397847d60f1870507342047df076fb6ae1f6a168365c5777ce662813`。この v0.7.0 は確認用の試遊版。
- 継承する評価は FLOW の操作感、銃を構えたときの支持腕、操縦時に視線が前を向き、手と肘が下に収まる構図。移動タイプの `1` ～ `3` への割り当ては復活させない。新しい全身を見せるために視野角や入力の応答を変更しない。
- 共通資料の参照点は [browser-game-notes main 180f0d7](https://github.com/wedgew00d/browser-game-notes/tree/180f0d730781bd152367797730601465e79accf7)。`Games-Start.md`、AGENTS、START_HERE、GUIDE、PREFERENCES と作品・移行元の索引から選んだ。`stride-fps` と `interaction` の接触の所有権、`multipart-character-rig` と `mecha-ik-validation` の部位ごとの長さ・目標誤差、`motion-capture-retargeting` の支持足、`motion-library-video-qa` の時刻固定、`dynamic-camera` の視点と表示の分離を採用した。動きは既存の入力シミュレーションから生成した。
- Mecha Action Lab の Twin Control と v0.3.2〜0.3.3 のスケール検証を踏まえ、身体はメートル基準、機体側の倍率はホストの責務とした。Side View Lab v0.3.1 から、異なる姿勢で肩・手首・握り位置を同時に確かめる方法を取り入れた。外部作品のモデルや素材は追加していない。

## 共通化した処理

| ファイル | 役割 |
| --- | --- |
| [kit/body.mjs](kit/body.mjs) | 120 Hz の姿勢。足音に使う歩幅位相、地面の高さ、滑走・降着・登攀・着座、足裏の接地。描画への依存なし |
| [model/body.mjs](model/body.mjs) | 左右の脚の二関節 IK と腰・胸・頭、肩の座標。主観の胸元と外部の外装を切り替える |
| [model/flight-suit.mjs](model/flight-suit.mjs) | 断面を変えた袖口・布地・ベルト・装甲、靴、ヘルメット、ハーネス、座面とペダル。既存 ORBIT の表面処理を共有 |
| [model/body-shadow.mjs](model/body-shadow.mjs) | 姿勢のシルエットと接地影。静的な試験場の影とは独立したローカル投影 |
| [src/body-display.mjs](src/body-display.mjs) | 試験場とタイトルの表示、カメラに近い部位の出し分け。身体はワールドの深度を使う |
| [studio/clips.mjs](studio/clips.mjs) と [studio/index.mjs](studio/index.mjs) | 23 動作の再生テープ、全身カメラ、支持足の表示、既存の手元・操作具との合成 |
| [examples/body.mjs](examples/body.mjs) | 身体をホストに接続する最小例。歩幅は描画回数に依存しない |

## 画面とリグの調整記録

1. 最初の主観表示では腰の丸い上面が見え、ブーツが隠れた。主観では胸元をベルトへつなぎ、深く見下ろすと腰の見える位置を最大 16 cm 後方へ補正。照準、接触中と登攀中には銃を下げる補正をかけない。発射判定は従来のカメラから行う。
2. 地面に足を置く短い区間をワールド座標に固定。靴の前後と中央を探り、段差では一番高い面を使う。踏み出し・滑走の切替で足先が跳んだため、足首の非接地区間に移動上限を追加。初期試作の約 236 mm/tick から、この動作群で最大 92 mm/tick に短縮した。
3. 肩がカメラ基準だと走行時に胴から離れた。全身では胸のソケットから腕を解き、銃の構えも同時に調整。さらに縁を押す終盤、カメラの沈みと腰の高さが一致せず、よじ登り 52 T で約 198 mm、はしご 148 T で約 93 mm の IK 目標ずれが生じた。接触の時刻に合わせて股関節を曲げ、胸を倒す。手を戻す既存の軌道、腕の長さ、入力と移動判定は維持した。
4. ひじ掛けの操縦桿は `latch=78` で保持、`end=139` で解放。腰、膝と足は同じ接触時刻から作るので、確定前の取り消しでも同じ経路を戻る。主観では計器を優先し、座面とペダルは全身 Studio で表示する。

## 検証範囲

- [自動テスト](verification/v070/unit.txt) は 139 件成功。3 タイプで身体あり／なしの入力列を照合。歩行・走行の平面上の支持足 252 点で滑りは 1 µm 未満。23 動作の足首 9,992 点で骨長と地面との関係を検査。操縦中の脚の頂点は下側視錐台面の外側に最小 298 mm。
- [外部表示の到達範囲](verification/v070/reach.txt) は両銃 22 動作 5,882 件。よじ登り・はしごは毎 tick、他は 4 tick ごと。上腕 308 mm、前腕 268 mm を維持。目標に対する手首の残差は 1 µm 未満、肩の前方移動は最大 36 mm。独立の操縦桿は [ブラウザで検査](verification/v070/pilot-browser.txt)。これはソケットと関節の検査で、指や布の全ポリゴン間での衝突保証は含まない。
- [足元と影](verification/v070/body-browser.txt) では `Y` で同一 tick のままカメラ・投影・弾数を照合。しゃがみ、滑走、操縦台の着座と解放、全身表示、骨格、縦画面を確認。[登攀の再検査](verification/v070/body-climb.txt) は [よじ登り](media/v070/STRIDE-v070-Mantle.jpg) と [はしご](media/v070/STRIDE-v070-Ladder.jpg) の両手。
- [通常起動](verification/v070/relay-live.txt) はテスト用 URL 引数を使わず、試験場・操縦・離脱と Studio のコマ送りを確認。[通し入力](verification/v070/relay-film.txt) はセル、起動、ゲート、台への登攀、計器 3/3、解放、弾数維持を確認。[入力](verification/v070/relay-browser.txt) は模擬ゲームパッドとタッチ。[配布版の動作](verification/v070/kit.txt) は別ホストで検査。
- Chromium 158.0.8127.0、WebGL 2、SwiftShader、Playwright、Node.js 24.24.0。端末サイズ、タッチとゲームパッドはエミュレーション。DS4 とスマートフォンの実機、ハードウェア GPU のフレーム時間は未測定。

## 試験場固有の条件

影は 320²、タッチ時 192²。ヘルメット・胴体・両脚に、関節と武器ソケットから作る腕・銃の簡略形状を組み合わせ、箱形の床と段差の水平な上面に投影する。操縦台の使用中は影を止める。垂直な壁や任意の斜面への投影、足首の任意の法線への追従、機体への実際の乗降・操作、全身の物理当たり判定は対象外。一般のメッシュ床へ移す場合の差し替え箇所は [KIT.md](KIT.md) に記載。


## 映像の読み方

動画は 960 × 540、20 fps、音声なし。前半 6.5 秒は 120 Hz の 6 tick ごとに取った実行画面。主観の走行・空中滑走・着地から、全身の回り込みと疾走へ移る。後半 5.5 秒は滑走、操縦画面、着座、骨格を停止した状態で比較する。ゲーム本体には既存の環境音・足音・銃声・操作音がある。撮影方法は [tests/body-film.py](tests/body-film.py) と [tests/encode-body.sh](tests/encode-body.sh)。ソフトウェア描画の収録時間を実機パフォーマンスの目安にはしない。

## 収録版

試遊時の単体 HTML と同じ内容を収録した。版ごとの調整と検証結果はこの記録と[前版のメモ](NOTES-v061.md)を参照。
