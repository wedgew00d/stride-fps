# STRIDE v0.7.1　Body Awareness　／　2026-12-23

[試験場](index.html)　／　[比較](media/v071/STRIDE-v071-Compare.html)　／　[7秒の実行映像](media/v071/STRIDE-v071-Stow.mp4)　／　[操作](README.md)　／　[移植](KIT.md)

## 制作基準

今回の本人確認済みの出発点は、v0.7.0 の試遊版とそのソース。v0.7.1 は試遊後に主観で上体の薄さが見えると指摘された。確認済みの FLOW、SR-17 の左腕の見切れ方、操縦時の肘掛けと視界、V を押していないときの武器操作を踏襲した。設定を保存していない時は FLOW、1〜3 は空き。

- `STRIDE-v070-source.zip` の SHA-256 は `16916f1219d56932eade6c741e9e59ba06c4188b463e3f1f8350e27805f14c26`。展開後に同梱のチェックサムを照合した。
- 着手時の [stride-fps main](https://github.com/wedgew00d/stride-fps/tree/4a4b7d578e8d8c5c43ef3fe2038a335ce2dd786b) は v0.6.1。配布確認前の v0.7.0 と v0.7.1 をここで追跡する。今回の作業ではリポジトリと Pages を変更していない。
- Games-Start.md と [browser-game-notes main cadfd30](https://github.com/wedgew00d/browser-game-notes/tree/cadfd3051503b1f8d83622ab376d9571ed8aacf1) の AGENTS、START_HERE、GUIDE、PREFERENCES、作品と参照資料の索引を確認。STRIDE の既存の把持と操縦画角、Material Maker Lab の素材別の周波数とエッジ処理、Mecha Action Lab の単位規約を継承。v0.7.0 の資料参照点 180f0d7 以後の Game Environment Lab v0.7.0 のスケール検討も踏まえ、ワールド 1 単位＝1 m とし、見下ろしの補正は描画側に置いた。

## 画面で確認した差と対処

[近景の参考画](media/v071/STRIDE-v071-Concept.png) は v0.7.0 の見下ろしと滑走の画角から生成したデザイン検討用。試験場ではジオメトリと表面処理で再構築している。カメラの前に参考画を貼る処理や実行時の外部取得はない。

- 主観で目に入る範囲を先に決めた。[胸元と腿](model/near-suit.mjs) は金属の差し込み口、中央の引き手、ウェビング、交差した縫い糸、ベルトに圧迫された布の断面を立体化。左右の腿は縫い目の流れを皺の山と谷に沿わせた。
- [膝とブーツ](model/flight-suit.mjs) は膝の外周、保護材、内側のパッド、擦れ、靴ひもとハトメを分けた。[素材](model/surfaces.mjs) は近景用の織りと使用感を指定した面だけに適用。武器の既存の仕上げを保つ。
- 最初の確認で、しゃがむと胸の布がストラップを覆い、滑走では右の腿がバックルの一部を隠した。[主観側](src/body-display.mjs) で姿勢と俯角を見て胸元の位置と幅を補正。深く見下ろした時に生地から突き出していたファスナーは、布の実際の頂点列に沿わせた縫い目に変更した。
- 体格を一律に伸縮させると照準・足の長さ・他作品への持ち込みが不安定になる。立位では足を基準に腰を引き、速度に応じて通常歩行の接地へ戻す。身体表示は実際の当たり判定から分離。皺は布シミュレーションを使わず、脚の回転に追従する形状として成形している。

## V の動作

| 銃 | 下げる | 戻す |
| --- | ---: | ---: |
| SR-17 | 40 tick、約 333 ms | 46 tick、約 383 ms |
| VX-9 | 33 tick、275 ms | 38 tick、約 317 ms |

- [状態](kit/stow.mjs) は 120 Hz で進む。V の目標と現在の把持、射撃可能かどうかを別々に持つ。押し直すとその位置から減速し、逆方向へ動く。装填や持ち替えの途中は旧ポーズを退避し、外に下げ切ってから再装備する。弾数は従来の装填確定 tick に従う。引き金を握り続けた場合は再入力まで発射しない。
- [変換](model/stow.mjs) は肩付近を中心にロール、銃口の下げ、引き寄せを合成。武器、手、マガジンを同じ変換で運ぶ。視野角やワールドカメラに収納用の補正は入れない。影の簡略リグも腕を体側へ戻す。
- アクション中の手は接触先を優先する。操縦中の V は従来通り無効。V で隠したまま操縦台に入った場合も、手が接触した後、離れると再び隠れる。右クリックの注視は維持。
- Studio の「FPS → 収納」は 18 tick から下げて 113 tick から引き上げる。Q で切り替えた両武器について、Kit の動作と各 tick を照合。外部の全身ビューには肩の位置を固定する従来の収納クリップを残した。Studio 内の V は音声付き再生に使用。

## 試験と再現手順

- [自動テスト](verification/v071/unit.txt) は 146 件。V の反転、装填の確定前後、把持点のローカル座標、FOV、390×844 相当・16:9・21:9 のフレーム外判定、旧 Studio 保存形式を含む。[入力・移動・武器のソース照合](verification/v071/controls.txt) では v0.7.0 と同一の 11 ファイルを確認。最終調整後の[身体と収納の再検査](verification/v071/recheck.txt) も収録。
- [試験場](verification/v071/stow-browser.txt) では V の押し直し、R の途中で V、R2 押しっぱなしと再入力、VX-9、B、操縦台の解除、注視と ADS、Studio の姿勢巻き戻しを確認。[接触](verification/v071/relay-browser.txt) は標準配列の仮想パッド、タッチ入力、844×390・390×844・667×320 で検査。
- [足元・影・姿勢](verification/v071/body-browser.txt) で Y の前後のカメラ行列、投影、弾数、操縦、表示切り替えを検査。[全身 IK](verification/v071/reach.txt) は両銃の 22 動作で両手合計 5,882 件。肩の最大補正は約 35.91 mm。[よじ登り 52 T と梯子 148 T](verification/v071/body-climb.txt) も再検査。
- [通常の描画ループでの V](verification/v071/stow-live.txt) では、実際のキーイベントを送って上げ下げの途中で弾数表示が追従し、G で停止できることを確認。
- [通常起動](verification/v071/relay-live.txt) は URL 引数なし。試験場から操縦台を使って解除し、Studio でコマ送り。[比較](verification/v071/compare.txt) は 3 サイズでドラッグ、姿勢の切り替え、参考画を確認。[配布 Kit](verification/v071/kit.txt) は展開したものを実行。
- [映像](verification/v071/film.txt) は Chromium の試験場で 120 Hz の 5 tick ごとに 1 フレームを描画。960×540、24 fps、7秒。実際のゲーム入力に合わせてキーを送り、視線角は撮影用に指定。上端に武器名と V の進行を重ねた。音はゲーム内音源を同じ時刻でオフラインミックスし、[映像の音](verification/v071/sound.txt) だけ 16 dB 上げた。端末の実測 FPS を表す映像ではない。
- [比較画面](media/v071/STRIDE-v071-Compare.html) のキャプチャは 1280×720。両版の「足元から」で 4 tick、V から 56 tick。しゃがみは再スタートの 4 tick 後に C を押して 40 tick。滑走は再スタート直後に視線を −0.95 rad、Shift ＋ W を 42 tick、C から 26 tick 後。`python tests/previous.py 旧版のHTML` で左側、`python tests/body-browser.py` で右側を保存し、`python tests/make-compare.py` で結合する。
- Chromium 158.0.8127.0、WebGL 2、SwiftShader、Playwright、Node.js 24.24.0。実際のブラウザで起動。スマートフォン、DS4、ユーザー環境の GPU での速度と音量バランスは実機未確認。

影の受けは試験場の水平な床と段差に限定。操縦席では従来通り投影しない。収納後の背負い位置や実際のホルスターへの装着、動的な布の衝突計算は含まない。

## 収録版

試遊時の単体 HTML と同じ内容を収録した。版ごとの調整と検証結果はこの記録と[前版のメモ](NOTES-v070.md)を参照。
