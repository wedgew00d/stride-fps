# STRIDE v0.7.3　Body Awareness　／　2026-12-23

[試験場](index.html)　／　[足首の新旧比較](media/v073/STRIDE-v073-Compare.html)　／　[比較と試遊の動画](media/v073/STRIDE-v073-Feet.mp4)　／　[操作](README.md)　／　[移植](KIT.md)

## 試遊からの変更

本人が v0.7.2 の主観の構図を評価。見下ろし中、くるぶしがちらつく点と、服に対して靴が白く見える点を指摘した。v0.7.3 提示後に v0.7.0〜v0.7.3 の保存依頼あり。添付映像は症状と画面寸法の確認に使用し、成果物には含めていない。

- [試遊版のソース](README.md) の基準は STRIDE-v072-source.zip。SHA-256 は `0665c4957f44b6a072aa13c223c2051b70c1ee38ce4e1df43e38b5714bea7996`。付属のハッシュ表と、試遊した HTML とソース内の index.html の一致を確認。
- 着手時の [STRIDE main](https://github.com/wedgew00d/stride-fps/tree/4a4b7d578e8d8c5c43ef3fe2038a335ce2dd786b) は v0.6.1。試遊版を作成した時点の記録。
- Games-Start.md から [browser-game-notes main 78e374d](https://github.com/wedgew00d/browser-game-notes/tree/78e374dfe1d4ef250b3b12d365ce14aaecf52141) の AGENTS、START_HERE、GUIDE、PREFERENCES、作品索引、更新記録と調整に関係する項目を参照。前回の b8f3f56 以降の更新で STRIDE の操作基準に変更なし。
- [過去の ADS ちらつき対策](https://github.com/wedgew00d/browser-game-notes/blob/78e374dfe1d4ef250b3b12d365ce14aaecf52141/knowledge/stride-fps.md) のように、最終形状の頂点と深度を調べた。[試遊前の検査](https://github.com/wedgew00d/browser-game-notes/blob/78e374dfe1d4ef250b3b12d365ce14aaecf52141/knowledge/playtest-release-audit.md) から、指摘のあった画角と通常の操作を分けて記録する方法を採用。

## 履き口がまだらに変わる原因

[ブーツのメッシュ](model/flight-suit.mjs) で、革の上面とゴムバンドの上面がともに足首ローカル Y = 88 mm の閉じた面だった。頂点の並びも違うため、見下ろしたときに一方の三角形がもう一方の面にまだらに現れた。

革を 68 mm で閉じ、外側から 90 mm まで回り込んですね側に折り返すパッドを作成。内側の終端は 73 mm に収めた。側面の留め具の根元も埋め込み、靴ひも・ハトメを同じ傾斜のローカル座標で配置し、トウの縫い目を浮き彫りにした。描画順固定・深度バイアスによる隠蔽は避けた。足首のピボット、96 mm の接地オフセット、カメラの near / far を維持。

[ブーツの質感](model/surfaces.mjs) は濃紺寄りのチャコール。専用の仕上げ番号 −2 で正面の直射と環境鏡面反射を弱め、斜めからは輪郭が出るよう反射を残した。オレンジのタブ、膝当て、服、武器用の仕上げは維持。全体の露出は共通。全身、試験場ともに同じブーツを使用し、追加のテクスチャや描画パスは不要。

## 比較方法と結果

[ブラウザでの確認](tests/boot-browser.py) は FLOW で V を押し、俯角を約 86.5° に固定。左右の靴に対して三角形の向きを保ち、送出順のみ逆転させて同じ姿勢のフレームを再描画した。RGB のいずれかに 8 bit 値で 3 を超える差が出る画素数を測った。左右の履き口の固定領域で、水平角 0、0.54、−0.42、1.27 rad の4方向を検査。下表は4方向の最小〜最大値。

| くるぶし周辺 | [v0.7.2](verification/v073/boots-v072.txt) | [v0.7.3](verification/v073/boots.txt) |
|---|---:|---:|
| 通常 1280×720 | 449〜463 px | 0 px |
| 4倍の接写 1280×720 | 6,277〜6,453 px | 0 px |
| [通常 1920×919](verification/v073/capture-size.txt) | 未測定 | 0 px |

履き口以外を含む全画面の差は新版の通常 1280×720 で 0 px、1920×919 で 2〜3 px、4倍接写で 20〜26 px。細い輪郭を含む全サンプルの完全一致や、異なる GPU での時間方向のちらつきゼロは保証しない。比較用の接写は通常の姿勢補正の後に投影範囲を狭めた。

[色のサンプル](tests/boot-tone.py) は左右のつま先、太腿、すねの明色部を同一条件の旧版と新版で比較した。[結果](verification/v073/tone.txt) はつま先 81.1 → 48.0、パンツ 39.6 → 39.6、すね 198.6 → 198.6。sRGB 画像の 8 bit 加重値の中央値で、物理輝度ではない。

## 回帰検査と再現

- Node.js 24.24.0 で [151 件合格](verification/v073/unit.txt)。[ブーツ形状と素材](tests/boots.test.mjs) と [主観での脚の見切れ](tests/framing.test.mjs) を含む。v0.7.2 の胴体を見せない構図、V の収納、FLOW、射撃・移動の挙動は変更なし。保存済みの Studio v0.7.2 ポーズも読める。
- Chromium 158.0.8127.0、Playwright、WebGL 2、SwiftShader。[通常起動](verification/v073/stow-live.txt) で 7 → V 往復 → G、[試験場と Studio](verification/v073/body-browser.txt) で Y、C、疾走・滑走、操縦台、外部表示と骨格を確認。[タッチ操作](verification/v073/feet-browser.txt) は 844×390 と 390×844 のエミュレーション。収納はキーボード入力。[比較ページ](verification/v073/compare.txt) は PC と縦横の3サイズ、[移植例](verification/v073/kit.txt) は Kit を展開して実行。DS4、スマートフォン実機、本人環境の GPU、実機速度は未確認。
- [収録](tests/boot-film.py) は 960×540、20 fps、7秒。最初の2秒は同じ左足と同じ旋回入力を4倍で再描画した左右比較で無音。続く5秒は新版を 120 Hz の6 tick ごとに描画し、視線を指定、V、C、W ＋ Shift などを入力。ゲーム音は同じ時間軸でオフライン合成し動画のみ 16 dB 上げた。[映像の検査記録](verification/v073/film.txt) の前半は素材、後半は完成版。
- 比較画像は `python tests/previous.py 旧版HTML`、`python tests/body-browser.py`、`python tests/boot-browser.py 旧版HTML`、`python tests/boot-browser.py` の順に取得できる。`python tests/make-compare.py` で比較ページを再生成。起動と試遊に旧版や外部接続は不要。

従来どおり、主観には脚の構図補正が入る。段差・壁際などの接地判定には [身体データ](kit/body.mjs) を使用し、表示用の足位置は参照しない。

## 収録版

試遊時の単体 HTML と同じ内容を収録した。版ごとの調整と検証結果はこの記録と[前版のメモ](NOTES-v072.md)を参照。
