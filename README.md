# STRIDE v0.4.4　ORBIT & AURORA

2026-12-22　／　C-T DROP　／　AX-04・SR-17・VX-9

**[試験場でプレイ](https://wedgew00d.github.io/stride-fps/)**　／　[Studio を開く](https://wedgew00d.github.io/stride-fps/#studio)　／　[新旧比較](https://wedgew00d.github.io/stride-fps/compare.html)　／　[LINE 用](https://wedgew00d.github.io/stride-fps/?openExternalBrowser=1)　／　[最小構成を試す](https://wedgew00d.github.io/stride-fps/examples/Stride-v044-Minimal.html)

[Kit を取得](dist/STRIDE-v044-Kit.zip)　／　[移植ガイド](KIT.md)　／　[制作と検証](NOTES.md)　／　[v0.4.3 と v0.4.4 の握り・リロード比較](media/STRIDE-v044-Comparison.mp4)　／　[撮影画像](media/v044/)

初回は **FLOW**。左クリックで1発撃ち、`R` でマガジンを交換。`Q` で VX-9 に持ち替える。続けて `M` で Studio を開くと、同じ武器を外から観察できる。

[試験場を保存](https://github.com/wedgew00d/stride-fps/raw/refs/heads/main/index.html)　／　[Studio 単体版](examples/Stride-v044-Studio.html)　／　[比較ページの HTML](compare.html)　／　[前回公開した v0.4.1 の記録](https://github.com/wedgew00d/stride-fps/blob/15b80e13bdc56ff5ea87ca063ea7716520ea14b2/NOTES.md)

![STRIDE v0.4.4　SR-17 と左前腕。Studio の C-T 視点](media/v044/STRIDE-v044-SR17.jpg)

## リロードと VX-9 の握りを確認する

- 両銃ともマガジンを下へ抜き、左手がフレームを出たところで持ち替える。戻りは引き抜きより内側を通り、差し込むと両手が元の握りに戻る。FLOW の移動、装填時間、残弾を更新するタイミングは v0.4.3 と同じ。
- `M` で Studio を開く。初期状態で `Q` を押して VX-9 に切り替え、「握りを確認」からドラッグすると左手の親指と反対側の4本を観察できる。`T` で C-T 視点、`R` でリロードを先頭から再生。Studio では空撃ちの準備は不要。
- 「抜く」「画面下」「差し込み」で対応する途中の姿勢に停止。画面下で外部視点にすると、左手が弾倉を持ち替える場所が分かる。コマごとに両手を確認するなら Shift＋左右キー。
- [VX-9 の両手](media/v044/STRIDE-v044-VX9-Hands.jpg)　／　[指先側](media/v044/STRIDE-v044-VX9-Wrap.jpg)　／　[SR-17 交換時の外部視点](media/v044/STRIDE-v044-SR17-Carry.jpg)

## 手元を見る

Studio で `H` を押して画面を広げ、`Q` で SR-17 と VX-9 を切り替える。もう一度 `H` でパネルへ。銃の側面、前腕の「04」、左手の支え方は「左手」「銃」「外部」で確認できる。C-T と白色照明の組み合わせでは、採用画をもとに作った甲板の静止背景を表示。腕、武器、レンズ、残弾表示は3Dシーンで動く。試験場の「ALPINE」ではコースの見通しを優先して構えを下げている。

![STRIDE v0.4.4　VX-9 の構え。サイト直下の表示は実際の残弾数](media/v044/STRIDE-v044-VX9.jpg)

[試験場での構え](media/v044/STRIDE-v044-Range.jpg)　／　[SR-17](media/v044/STRIDE-v044-Rifle.jpg)　／　[VX-9](media/v044/STRIDE-v044-Sidearm.jpg)　／　[掌](media/v044/STRIDE-v044-Palm.jpg)　／　[操縦桿](media/v044/STRIDE-v044-Flight.jpg)　／　[画像一覧](media/v044/)

## まず触ってみる

試験場は `index.html`、配布用の名前は `STRIDE-v044-ORBIT-AURORA.html`。ファイルをローカルに保存し、WebGL 2 が使えるブラウザで直接開く。3D データ、フォント、音源生成、比較用の旧モデルを内蔵し、起動時に GitHub や CDN へ接続しない。Studio 直行版からも試験場へ戻れる。

1. 画面をクリックして開始。FLOW で `W + Shift → Space → C` と入力し、空中の前進と着地を確認。`T` で中央レーンのお手本が再生される。
2. `N` で v0.3.0 の手元と交互に比較。右クリックで ADS、射撃後に `R` でリロード。`Q` で VX-9 に切り替え、スライドと左手の包み方を見る。
3. `B` で両手を空ける。`4` で登攀の練習地点へ移り、案内が出た位置で `E`。`B` で再装備。`V` は従来の銃の表示切替。武器をしまうと射撃判定も休止する。
4. `M` で Studio。試験場の更新は止まる。動作を「リロード」にして一時停止し、スライダーを水色の印に合わせる。左手と弾倉の関係を正面・側面・背面から確認する。
5. 「操縦桿」を選び、骨格・IK 目標・接触点を表示。開く → 左右のグリップを握る → 操作 → 離す、を同じリグで再生できる。これは将来の搭乗連携を試すための治具。機体ゲーム本編とは独立している。

## MODEL & MOTION STUDIO

起動時は C-T。ここでの `T` は C-T に戻るキーで、試験場ではお手本再生。Studio 内の `Q` は装備の即時選択。「持ち替え」を再生すると実際のモーションを確認できる。

| 確認したいこと | 操作 |
| --- | --- |
| 開閉 | タイトルのボタンか `M`。Studio では `M` または `Esc` で戻る。`H` で UI を隠す |
| 視点 | C-T・外部・FPS・正面・側面・背面・左手・右手・銃。左ドラッグで回転、右または Shift ドラッグでパン、ホイールでズーム。右上のリセットで画角を戻す |
| タッチ | 外部視点を1本指で回転、2本指の中央でパン、間隔でズーム。幅の狭い画面では「調整」でパネルを開閉 |
| 再生 | `Space` で再生と停止。速度 1・0.5・0.25・0.1 倍。左右キーまたは下のボタンで 1/60 秒、Shift＋左右キーで 1/120 秒ずつ送る。時間欄の T は先頭からの固定更新数 |
| 比較 | `N` で同じ時刻の旧モデルを主観表示。もう一度で新モデル。外部カメラと非武装専用クリップは新モデル用 |
| モデル | SR-17 / VX-9、両腕＋銃、両腕のみ、銃のみ。弾倉とスライドのスライダーは手動操作を有効にする。手動のチェックを外すと動作に戻る |
| 手指 | 左右、指、握り、付け根・第2関節・先端・開き。数値は現在のポーズに足す角度。親指の付け根は対立運動。IK 100% で目標を優先し、0% で FK に寄せる。肘の開きと前腕の捻りを調整できる |
| 補助表示 | 水色の骨格、橙の指腹・掌、黄色の手首目標と武器ソケット。L/R の mm は手首目標までの残差。メッシュ同士の隙間を示す値ではない |
| 画作り | 外部 FOV と手元 FOV、構えの XYZ・角度、SR-17 を支える左手の位置、照明4種、アクセント、布色、ワイヤー。構えと配色は試験場に戻ってもページを閉じるまで反映される |
| 保存 | 調整パネル末尾の「JSON 保存」「JSON 復元」。動作、時刻、左右の指、カメラ、可動部、配色を保存。復元時は停止し、新モデルを表示。「全て戻す」で初期化 |

動作は待機、歩行、疾走、ジャンプ、空中スライド、地上スライド、着地、しゃがみ、ADS、腰撃ち、照準射撃、リロード、持ち替え、近接攻撃、よじ登り、はしご、収納、非武装で開く、握る、掴む・離す、操縦桿の21種。Studio は音を出さず、動作と機構を繰り返し確認する。試験場の設定 JSON は移動入力用で、Studio ポーズ JSON とは別形式。

**比較条件**　試験場の `N` は移動・弾数・ワールドカメラを維持し、各版の手元構図を切り替える。Studio の `N` は同一のクリップ、tick、手元 FOV、背景で比較する。旧版は v0.3.0 当時の照明と専用モデルを使う。試験場の新旧切替直後だけ揺れの履歴が初期化される。照準とリロードを厳密に比べる場合は Studio で停止する。

## FLOW と武器操作を試す

初回は FLOW を選択。保存済みの設定が同じ保存領域にあれば、そちらが優先される。いつでも `3` で FLOW に戻せる。`Backspace` でスタート地点に戻り、的と残弾とタイムをリセットする。

1. **空中スライド**　`W + Shift` で走り `Space` で跳ぶ。上昇中か頂点付近で `C` を1回押すと前方へ加速し、着地で地上滑走に移る。着地直前に `Space` をもう一度押すと速度を保って跳び続けられる。ゲート手前で低くなるよう、白いスタート線付近で跳んでから試すと分かりやすい。
2. **リロード**　左クリックで数発撃ち、移動しながら `R`。画面右下に現在の弾数と装弾数、両方の銃で背面の表示もその銃の残弾に連動する。予備弾倉は無制限。空になると自動装填。装填途中で持ち替え・近接を行うと中断し、新しい弾倉が入った時点で残弾を更新する。残弾があるときは射撃の押し直しでも中断できる。
3. **サブ**　`Q` またはマウスホイールで切替。メインは押し続けて連射、サブは1クリック1発。持ち替えてもそれぞれの残弾を保持する。
4. **近接**　`5` で的の正面へ移り、`F` かホイール押し込みでパンチ。もう一度 `5` で練習を繰り返せる。スマホでは設定の「操作方法」から練習地点へ移動できる。`4` と `5` はコースをリセットする。

| 武器 | 装弾数 | 射撃 | 装填時間 | 弾倉が入る時点 |
| --- | ---: | --- | ---: | ---: |
| SR-17 | 30発 | フルオート | 1.46秒 | 69% |
| VX-9 | 12発 | セミオート | 1.08秒 | 65% |

### 既存の操作

- **前へ走り、横へ滑る**　`W → W` の2回目を押したままにする。走り出したら `D → D`。W を離さず、右へ切り込める。直進なら走行中の W をいったん離し、もう一度 `W → W`。A・S・D からでも疾走を始められる。
- **短押しで滑る**　`Shift + W` を押し始めた直後に `C` を1回だけ押す。加速を待ってから滑走に入る。滑走中に再度 C で中断、Space でジャンプ。低い梁の下では立てる場所まで低姿勢を保つ。
- **壁を登る**　`4` で青緑の練習壁へ。案内が出るまで正面に近づき `E` で2.05 m、上面で少し進んでもう一度 `E` で4.20 m。側面のオレンジのはしごからは1回で上がれる。右の高台の手すりが切れた場所やコンテナにも登れる。Backspace で中央に戻る。
- **照準を比較する**　スタート左の的の少し脇に視点を置き、右クリック。補正対象を捉えると ASSIST を表示。設定の判定角度を小さくして同じ位置で比較する。命中した的は Backspace で戻せる。

`G → 入力・補助` で設定する。照準としゃがみは全デバイス共通でトグルが初期値。各スイッチを個別にオフにすると、押している間だけ有効になる。ホールド時はしゃがみを離すと滑走も終わる。WASD の二度押しは独立にオフにできる。

| 設定 | 初期値 | 変更範囲 | 作用 |
| --- | ---: | ---: | --- |
| 二度押し間隔 | 245 ms | 140～400 ms | 同じキーの押下から次の押下まで。間にキーを離す必要がある |
| 照準中のエイムアシスト | オン | オン・オフ | 銃表示かつ照準中の未命中の的だけが対象 |
| 判定角度 | 5° | 0.5～15° | 視線と的の中心がなす角。カメラのズームや画面サイズに依存しない |
| 有効距離 | 45 m | 5～80 m | 目線から的までの直線距離 |
| 補正の強さ | 42% | 0～100% | 中心に寄せる度合い。0で補正なし。大きな視点入力を優先 |

## 移動タイプの比較

1. `1` の CORE で、W と Shift を押し続ける。中央の白線を通過すると計測開始。
2. オレンジ色の床線に来たら C を一度押して 01 をくぐる。02 の手前のオレンジ線で Space。03 がゴール。
3. Backspace で戻り、`2` の SNAP に切り替える。スタート付近で走ってから W を離す。次は W から S に切り返し、停止と反転を分けて確かめる。
4. `3` の FLOW に切り替える。ゲートのない場所で疾走 → C → すぐ Space。跳んだ後、W を離して A か D を入れる。前進の勢いと横方向の修正量を確認する。
5. G の比較表で値を確認。マウス感度・視点の揺れ・画角は全タイプ共通。V で銃を隠すと移動だけを見られる。

中央は全長41 mの計測区間。左右の遮蔽物や階段は自由移動用。的6枚は任意で、タイムには干渉しない。プレイ中に特性を変えた回は MIXED と表示し、自己ベストから除外する。お手本でもベストは更新しない。リスタートで的とタイムをリセット。設定とベストはブラウザの localStorage が使える環境で保持する。調整値の控えは JSON で保存する。試験場の JSON に自己ベストは含まれない。

## 操作

| 入力 | 内容 |
| --- | --- |
| WASD / 左右どちらの Shift も可 | 移動 / 前方に疾走。前斜めも可 |
| W・A・S・D のどれかを2回 | その方向に疾走。疾走中の2回で指定方向に滑走 |
| C | しゃがみ切替。地上疾走中は滑走、地上滑走中は中断、空中は前へ加速 |
| E / 4 | よじ登り・はしごのインタラクト / 登りの練習地点へ |
| Space | ジャンプ。滑走から水平速度を持ち越す。天井下で立つ空間がなければ跳ばない |
| マウス / 左クリック / 右クリック | 視点 / 射撃 / 照準切替。銃を隠したときは右で注視 |
| R | リロード |
| Q ／ ホイール | メインとサブを切替 |
| F ／ ホイール押し込み | 近接攻撃 |
| 5 | 近接の練習地点へ |
| 1・2・3 / Backspace | 移動特性の切替 / スタートに戻る |
| G・Esc / T | 一時停止と設定 / お手本の開始と終了 |
| M / N / B | Studio / 新旧比較 / 武装と非武装 |
| V / H | 銃の表示 / HUD の表示 |
| スマートフォン | 左ドラッグで移動、前へ深く倒すと疾走。右ドラッグで視点。「屈」は状況に応じて立・滑・止に変わる。跳・射撃・照準・装填・切替・近接に加え、登れる場所では「登る」が出現 |
| 標準ゲームパッド | 左スティック移動・L3疾走切替・右スティック視点。×／Aで開始・ジャンプ、○／Bでしゃがみ切替・滑走、L1／LBで登り、L2／LTで照準切替、R2射撃、□／Xでリロード、△／Yで武器切替、R3で近接、方向キー右で特性切替、方向キー下でリスタート、OPTIONSで設定 |

マウス固定を利用できない環境では左ドラッグで旋回、短い左クリックで単発射撃。キーボードの矢印キーでも旋回できる。ブラウザのプレビューで入力が制限される場合は単体 HTML を保存して直接開く。スマホは横持ちがおすすめ。

## 基準値

| 特性 | CORE　標準 | SNAP　制動 | FLOW　慣性 |
| --- | ---: | ---: | ---: |
| 通常移動 / 疾走 m/s | 5.28 / 8.95 | 5.08 / 8.55 | 5.48 / 9.35 |
| 疾走加速度 m/s² | 52 | 70 | 50 |
| 制動 / 反転 m/s² | 63 / 80 | 94 / 115 | 52 / 74 |
| 空中加速度 m/s² | 16.8 | 10 | 22 |
| 空中滑走の加速 m/s | 1.65 | 1.05 | 2.40 |
| 重力 m/s² | 23.2 | 24.6 | 22.6 |
| 滑走の初速加算 m/s | 1.30 | 0.90 | 2.05 |
| 滑走時間 秒 | 0.67 | 0.54 | 0.83 |
| 最高速まで | 175 ms | 125 ms | 192 ms |
| 疾走から停止 | 150 ms / 0.60 m | 92 ms / 0.35 m | 183 ms / 0.80 m |
| 反転開始まで | 117 ms | 75 ms | 133 ms |
| ジャンプ頂点 | 1.13 m | 0.98 m | 1.23 m |
| 滑走からのジャンプ飛距離 | 5.72 m | 4.83 m | 7.14 m |

実装値および `kit/bench.mjs` の平地シミュレーション結果。外部の製品の実測値ではない。最高速までの時間は静止から。制動と反転は60 tickの疾走から、それぞれ無入力と後入力に切り替えて計測する。飛距離は60 tick疾走、20 tick滑走、Cを離してジャンプ。以降も前進と疾走を保持し、離地直前から接地までの水平変位を測る。入力を離すタイミングで結果は変わる。

`G → 移動特性 → 空中滑走の加速` をタイプ別に0～4 m/sで調整。0は旧版の空中しゃがみ。正の値の場合、水平速度と疾走速度の大きい方を基準に加速する。速度上限と既存の慣性を考慮し、1回の滞空で加速できるのは1回。Cは視点の水平前方に進み、横慣性を一部残す。空中で疾走状態から二度押し滑走が成立した場合は指定方向が優先される。

## 移植方法

単位は m・秒・rad。右手系、Y 上向き、yaw 0 は −Z、正の yaw は右旋回、正の pitch は上向き。原点は両足の中央。接地した状態で開始する場合は床の上面に y を合わせる。空中開始は `grounded:false`。

```js
import { createHumanFPS, boxWorld } from './portable/Stride-v044.mjs'

const world = boxWorld()
world.add(0, -0.5, 0, 40, 1, 80, 'stone') // 中心 XYZ と幅、高さ、奥行き
world.add(3, 1, -6, 2, 2, 4, 'steel').climbable = true
world.add(-3, 2.1, -6, 3, 4.2, 4, 'steel').climbable = 'ladder'

const player = createHumanFPS(world, { name: 'FLOW' }, { z: 6 })

// Pointer Lock 中の相対入力に対してイベントごとに呼ぶ
function onMouseMove(event) {
  player.mouse(event.movementX, event.movementY)
}

// 呼び出し側の描画ループから1回。jumpPressed は押し始めだけ true にする
function frame(dtSeconds, input, camera, targets = []) {
  const events = player.update({
    right: input.right,     // 左 -1 ～ 右 +1
    forward: input.forward, // 後 -1 ～ 前 +1
    run: input.run,
    lowTap: input.crouchPressed,   // トグル時の押下。長押し方式は代わりに low を渡す
    omni: input.omni,              // 二度押しによる全方向の疾走
    slideDir: input.slideDir,      // 二度押しによる方向指定は1回だけ渡す
    stand: input.stand,
    interact: input.interactPressed,
    jump: input.jumpPressed,
    aim: input.aimActive            // トグル済みの状態
  }, dtSeconds)
  player.assist(targets, dtSeconds)
  const c = player.camera(camera.aspect)
  camera.position.set(c.x, c.y, c.z)
  camera.rotation.set(c.pitch, -c.yaw, c.roll, 'YXZ')
  camera.fov = c.fov // Three.js の垂直画角、度
  camera.updateProjectionMatrix()
  return events
}
```

- `createHumanFPS(world, config, origin)` は初期値をコピーする。部分上書きは `{name:'FLOW', controller:{brake:67}, options:{motion:40}}` で可能。書き出した JSON を使う場合は上記の `{ name: 'FLOW' }` と入れ替える。JSON の measurements は比較用で、物理には使わない。
- `player.mouse(dx,dy)` は感度と照準倍率を適用する。既に感度を掛けた回転量は `player.look(deltaYaw,deltaPitch)` で渡す。1つのイベントにはどちらかを1回だけ呼ぶ。`browserInput` を使う場合は `src/app.mjs` の接続例を参照。
- `update` は固定120 Hzで進む。1回の上限は125 ms。タブ復帰時は入力を解除し、累積していた実時間を渡さない。プレイヤーごとに `player.body` と視点状態を持つ。`player.reset()` は本体を作り直すため、古い body の参照を保持しない。
- `player.state` は IDLE、MOVE、SPRINT、CROUCH、SLIDE、JUMP、AIR、AIR SLIDE、ADS、MANTLE、CLIMB の表示用。複合状態は `body.grounded`、`body.aiming`、`body.low` などで個別に判定する。
- `events` はその更新分の foot、jump、land、airSlide、slide、stepHeight、grab、grip、pull、climbEnd、climbAbort。次の update で配列を再利用する。保存する場合はその場でコピーする。イベントの intensity は着地の下向き速度、足音の水平速度、段差の高さ変化など。音やVFXはこの配列から1度だけ起動。
- 視点は一つ前の固定ステップとの補間で表示する。マウスの旋回角は最新値を使用。揺れ、段差の吸収、画角は移動速度に影響しない。揺れゼロでも姿勢変更に必要な目線高の変化は残る。
- 同じモジュールを HTML から import する場合はローカルサーバーや各作品のバンドラーを使う。配布用 `index.html` はビルド済みで、直接開ける。

### 二度押し、トグル、照準補正を作品で使う

ブラウザ入力をそのまま流用する場合は `browserInput` に `settings: player.options` と `getBody: () => player.body` を渡す。`poll()` のあとに `player.update(adapter.read(dt), dt)` を1回呼ぶ。右スティックなどの旋回は `turn` コールバックで照準倍率を掛けて `player.look` に渡す。イベント処理を自作する場合も判定部分だけ再利用できる。

```js
import { movementKeys, buttonState } from './portable/Stride-v044.mjs'
const keys = movementKeys(player.options)
const buttons = buttonState(player.options)

// keydown で keys.press(event.code, event.timeStamp, player.body.running)
// keyup で keys.release(event.code, event.timeStamp)
// 右ボタンの押下で buttons.press('aim', 'mouse')、離したら buttons.release('aim', 'mouse')
// C も同様に buttons.press('low', 'keyboard') と buttons.release('low', 'keyboard')
function readFrame(dt, now, jump, interact) {
  const cmd = { ...keys.read(now), ...buttons.read(), jump, interact }
  return player.update(cmd, dt)
}
```

- `now` は `performance.now()` と同じ基準のミリ秒。`jump` と `interact` は押したフレームに一度だけ true にする。キーリピートを除き、フォーカス喪失時には `keys.clear()` と `buttons.clear()` を呼ぶ。物理へ直接渡す場合の `aim` は解決済みの状態、`lowTap` は切替の瞬間、`low` は従来のホールド入力。
- `player.ledge()` は登れる場所で `rise`、`ladder`、`duration` などを含む計画を返す。対象外では null。支持面のある箱に `climbable = true` を付けると、通常は高さ0.43～2.45 m、体の前端から1.08 m以内で使える。`'ladder'` は4.6 mまで。`ladderAxis = 'x'` は左右の面に、`ladderHalfWidth = 0.5` は面中央の幅1 mに長い登りを限定する。短い登りと長い登りは設定で分けられる。
- `player.assist(targets, dt, canSee)` は描画ごとに update の直後、カメラ取得・射撃の前に1回だけ呼ぶ。`targets` は中心の `x, y, z` と任意の `hit, enabled` を持つオブジェクトの配列。前フレームと同じ対象は同じ参照にする。`canSee(eye, target)` は視線が通る場合だけ true。箱の世界では省略可能。それ以外の地形ではコールバックが必要。返り値は対象、角度、距離などを含む補正情報、または null。作品独自の照準処理には `assistTarget` と `aimCorrection` を別々に使える。

### 武器を使う作品での追加手順

`createArsenal()` はプレイヤーごとに1つ生成する。`createHumanFPS` と独立しているため、探索用の作品は武器処理を省略できる。試験場の初回は FLOW、移植APIの引数省略時は既存の CORE を維持した。FLOW で作るには `{name: 'FLOW'}` を渡す。

```js
import { createArsenal, STEP, meleeTarget } from './portable/Stride-v044.mjs'
const arsenal = createArsenal()

// 移動だけの frame() の代わりに、入力を同じ固定ステップで更新する
function armedFrame(cmd, dt, targets, canSee) {
  arsenal.queue(cmd)
  const attacks = []
  player.update({ ...cmd, aim: cmd.aim && arsenal.state.action === 'ready' }, dt, body => {
    for (const event of arsenal.update(STEP, !body.climb)) {
      if (event.type === 'shot' || event.type === 'strike') attacks.push(event)
    }
  })
  if (arsenal.state.action === 'ready') player.assist(targets, dt, canSee)
  const eye = player.camera()
  return attacks.map(e => ({
    ...e, eye,
    target: e.type === 'strike' ? meleeTarget(eye, targets, canSee) : null
  }))
}
```

- `cmd.fire` は押し続けている状態。`cmd.shot`、`reload`、`swap`、`melee` は押した瞬間。`browserInput` が共通の入力形式に変換する。マウス・パッド・タッチの装填や持ち替えは同じロジックを通る。
- `arsenal.state` は `slot`、`ammo`、`action`、`progress` などを持つ。`arsenal.current` は選択武器の設定。`arsenal.reset()` は全弾補充、`clearInput()` は一時停止用。弾数、射撃間隔、装填時間は `kit/arsenal.mjs` の `WEAPONS` で定義している。
- `shot` はそのフレームの視点から作品側で射線を判定する。`strike` は拳の接触時の1回のみ。`meleeTarget` は距離2.2 m、中心から34°の範囲で見える対象を1つ選ぶ。`canSee(eye, target)` で地形による遮蔽を判定する。試験場は固定の円形ターゲットを使用。
- `magOut`、`magIn`、`rack`、`equip` などの単発イベントで効果音を、`action` と `progress` で手元のモーションを駆動する。`model/animation.mjs` と `model/viewmodel.mjs` は試験場側の表示例。

### 衝突処理の差し替え

`boxWorld()` は静的な軸平行ボックスと直立円柱を扱う。半径0.305 m、立位1.81 m、しゃがみ1.16 m、段差上り0.39 m、下り吸着0.34 m。登録範囲の既定最大半径は0.6 m。半径を増やす場合は地形を登録する前に `boxWorld(最大半径)` を指定する。

任意メッシュ、傾斜面、移動床、回転する障害物を多用する作品では、作品側の衝突実装を以下の2関数で接続する。

| 関数 | 契約 |
| --- | --- |
| `world.clear(x, feetY, z, radius, height)` | 指定の足元と寸法で入れるなら true。天井下での起立とジャンプ判定に使用 |
| `world.move(body, tuning, dt)` | 水平衝突と重力積分、天井、接地、段差処理を担当。body の x、y、z、vx、vy、vz、grounded、material を更新。天井の絶対 Y を ceiling に返すと視点の突き抜けを防ぐ。天井なしは Infinity |

登りを使う作品では、箱のタグか `world.findClimb(body, tuning)` も用意する。独自実装は `kit/traversal.mjs` の形式で、経路と着地点が安全な計画を返す。実際のゲームで銃を使う場合は、射線、遮蔽、敵、反動と命中判定を各作品で接続する。このコースでは視点中心から円形の的とコースの箱にレイを飛ばし、手元は別カメラで描く。

## ビルドと検証

WebGL 2 対応ブラウザで同梱 HTML を直接開ける。以下はソースを編集する場合の手順。検証版は Three.js 0.170.0、esbuild 0.28.2。Node.js 22 以降を推奨。依存取得には npm への接続が必要。

```sh
npm ci
npm run build
npm test
node examples/controller.mjs
node examples/verify.mjs
node tests/compare.mjs compare.html
```

`build.mjs` が本体、Studio 直行版、最小例、portable の移動・描画モジュールを生成する。フロントエンドの再ビルドには同梱の `model/ct-*.mjs` を使う。`tests/compare.mjs` は同梱の画像から `compare.html` を組み直す（出力先を省略した場合のファイル名は `STRIDE-v044-Compare.html`）。v0.4.3 と v0.4.4 を同じ視点、同じ時刻で撮影。ドラッグで VX-9 主観、左手の拡大、両銃の交換動作を比較できる。ゲーム内の N は v0.3.0 の表示に切り替わる。

### 造形を編集する場合

Blender 4.3.2 と Python の NumPy を使用。作業中のシーンを上書きしないよう、各モデルを新しいバックグラウンドプロセスで処理する。

```sh
blender -b --python-exit-code 1 -P art/export.py -- ax
blender -b --python-exit-code 1 -P art/export.py -- sr
blender -b --python-exit-code 1 -P art/export.py -- vx
npm run build
npm test
```

### ブラウザ検証と再撮影

Python 3、Playwright、Pillow、NumPy と Chromium を使用。環境変数 `CHROME` で Chromium 実行ファイルを指定できる。動画の作成時は FFmpeg も使用。撮影には新しい出力先を渡す。動画は既存の連番があれば中断地点から再開する。比較用の旧版は開発ソースだけに収録。静止画を撮り直したら各版の出力を media の各フォルダへコピーしてから `node tests/compare.mjs compare.html` を再実行する。

```sh
python tests/browser.py
python tests/inputs.py
python tests/combat.py
python tests/studio.py
python tests/focus.py
python tests/compare.py compare.html
python tests/reel.py takes/v044
python tests/range-reload.py takes/v044
python tests/old-stills.py takes/v043
python tests/double.py old tests/fixtures/Stride-v043.html takes/compare
python tests/double.py new index.html takes/compare
python tests/double.py join . takes/compare
```

実行結果と条件は [NOTES.md](NOTES.md) と [verification](verification/) を参照。配布時のファイル照合は展開直後に `sha256sum -c SHA256SUMS` を実行。フォントとライブラリの使用条件は `fonts/OFL.txt`、`art/OFL.txt`、`THREE-LICENSE.txt`、`FFLATE-LICENSE.txt` に収録。
