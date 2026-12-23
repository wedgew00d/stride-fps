# STRIDE v0.7.2　Body Awareness　／　2026-12-23

[試験場](index.html)　／　[v0.7.1 との比較](media/v072/STRIDE-v072-Compare.html)　／　[動作映像](media/v072/STRIDE-v072-Feet.mp4)　／　[操作](README.md)　／　[移植](KIT.md)

## 今回の目的

v0.7.1 の試遊後に、胴体が映ると薄さが分かるため主観で見せたくないとの指摘を受けた。見下ろしや滑走で足元が分かるようにし、V の動作、武器を構えた時の画角、外部ビューと全身の影を維持。v0.7.2 の構図は試遊後に好評。履き口と靴の明度は v0.7.3 で調整。

- 基準は試遊済みの `STRIDE-v071-source.zip`。SHA-256 は `b2ab3dc7e52e455c26a24f06122ac9d5b429d50c16a8dd4f1ca5cc173e493d84`。試遊 HTML と展開後の `index.html` の一致、同梱のハッシュ表を確認。
- 着手時の [STRIDE main](https://github.com/wedgew00d/stride-fps/tree/4a4b7d578e8d8c5c43ef3fe2038a335ce2dd786b) は v0.6.1。本作業ではリポジトリ、共有資料、Pages を更新していない。
- Games-Start.md から [browser-game-notes main b8f3f56](https://github.com/wedgew00d/browser-game-notes/tree/b8f3f56c2bbeeb47d2a03177d2e640728b06518f) の AGENTS、START_HERE、GUIDE、PREFERENCES、作品索引、更新記録を確認。cadfd30 以降の更新は Game Environment Lab v0.7.0 のスケールと検証に関する追記。STRIDE は 1 m 単位を維持。
- [STRIDE の支持腕と操縦時の見切れ対策](https://github.com/wedgew00d/browser-game-notes/blob/b8f3f56c2bbeeb47d2a03177d2e640728b06518f/knowledge/stride-fps.md) から、対象の頂点を実際の投影行列で確認し、画面下端に対する余裕を測る方法を継承。

## 表示の変更

[試験場の表示](src/body-display.mjs) から [足元の補正](model/leg-framing.mjs) を呼ぶ。主観では上体、腰の外装、内側の胸当てを描画対象から外す。実際の胴体は Studio 全身、タイトル、床の影に残す。主観の銃と両腕は従来の描画パスのまま。

最初の試作では膝を固定し、太腿の付け根だけを画面下へ逃がした。深く下を向くと太腿や装備の縦横比が変わるため撤回。次に脚全体を平行移動し、関節の長さと姿勢を維持。股関節の周りに固定半径の余裕を取ると滑走中の膝が下がりすぎたため、ズボン上端の向きを使って補正量を絞った。

1. ワールドカメラの投影行列と姿勢から、画面下辺の平面を胴体のローカル座標に変換する。
2. 左右のズボンの上端を、太腿の軸に垂直な円環で包む。平面に対する最大距離を左右で比較し、18 mm の余裕を足す。境界付近では一次微分が連続するように補正を開始する。
3. 見下ろして上端が入りそうな時だけ、描画用の足元を床に沿って後ろへずらす。影にも同じ差分を反映する。カメラの俯角、FOV、入力、弾道、移動カプセル、接地判定は変更しない。

画面内の靴と影の位置には構図用のオフセットが入る。接地・足音・乗降判定には従来の身体データを使うこと。段差や壁際では画面上の靴と物理的な接地点に差が出ることがある。影の投影面は従来通り水平な床と段差。縦長画面で深くしゃがむと左右の膝当ての一部が画面の横に出る。

## 検証

- [自動テスト](verification/v072/unit.txt) は 149 件成功。[投影検査](tests/framing.test.mjs) では左右各 43 頂点を検査。試験場 3,150 サンプルで下端の外側に最小 13.02 px、登攀・着座・滑走などのクリップ 2,254 サンプルでは 13.12 px の余裕を確認。いずれも高さ 720 px 換算。全視点の数学的な保証ではなく、この入力列での結果。
- [試験場と Studio](verification/v072/body-browser.txt) で 7、V、Y、しゃがみ、滑走、操縦台からの復帰、全身・骨格を確認。[通常起動](verification/v072/stow-live.txt) で URL 引数なしの V 往復と G による一時停止を確認。
- [タッチ表示](verification/v072/feet-browser.txt) では 844×390 と 390×844 で足元から開始、しゃがみ、縦横の切替、立ち上がりを検査。V はキーボード入力。[4画面の比較](verification/v072/compare.txt) は 3 サイズで境界の操作を確認。
- [移植用 Kit](verification/v072/kit.txt) は展開したものから最小例を実行。主観用の補正を繰り返しても累積しないことと、全身に戻した際の表示を確認。
- [映像の検査記録](verification/v072/film.txt) は 960×540、20 fps、5秒。120 Hz の 6 tick ごとに試験場を描画した。視線は撮影用に指定、操作は V、C、Shift ＋ W。録画用の見出しを重ね、音はゲームの同じ再生時刻で合成し、映像の音のみ 16 dB 上げた。計測用の実フレームレートではない。
- Chromium 158.0.8127.0、WebGL 2、SwiftShader、Playwright、Node.js 24.24.0 を使用。スマートフォンはエミュレーション。DS4 とスマートフォンの実機、ユーザー環境の GPU 性能は未確認。

比較画面の左半分は v0.7.1 配布版の収録画像を使用した。再取得には `python tests/previous.py 旧版のHTML`、右側の撮影には `python tests/body-browser.py`、組み立てには `python tests/make-compare.py` を使用する。

## 収録版

試遊時の単体 HTML と同じ内容を収録した。版ごとの調整と検証結果はこの記録と[前版のメモ](NOTES-v071.md)を参照。
