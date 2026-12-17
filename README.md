# STRIDE v0.3.0　人間用 FPS 操作の雛形

2026-12-17　｜　単体 HTML・移植用 ES Module・比較用コース

[11秒の操作動画](media/Stride-v030.mp4)　｜　[単体 HTML](index.html)　｜　[移植用モジュール](portable/Stride-v030.mjs)　｜　[制作・検証記録](NOTES.md)

移動、照準、よじ登り、武器操作を他のブラウザゲームに移せるように分けた一人称視点の試験場。移動は固定120 Hzで更新し、描画と入力機器は作品ごとに差し替えられる。

**すぐ触る**　[単体 HTML](index.html) をダウンロードし、 Chrome などの WebGL 2 対応ブラウザで開く。インターネット接続は不要。画面をクリックするとマウスを固定する。最初に `T` を押すと、中央レーンの走り方を一人称で確認できる。

**作品に移す**　`portable/Stride-v030.mjs` が依存なしの移植用ファイル。試験場と同じ FLOW で始めるには `createHumanFPS(world, { name: "FLOW" })` を使う。引数を省略すると CORE になる。自分の数値を持ち出すには、プレイ画面で `G` →「移動特性」→「JSON 書き出し」。書き出した JSON をパースして `createHumanFPS` の第2引数へ渡す。銃・音・計測・描画は任意。

## FLOW と武器操作を試す

初回は FLOW を選択。保存済みの設定が同じ保存領域にあれば、そちらが優先される。いつでも `3` で FLOW に戻せる。`Backspace` でスタート地点に戻り、的と残弾とタイムをリセットする。

1. **空中スライド**　`W + Shift` で走り `Space` で跳ぶ。上昇中か頂点付近で `C` を1回押すと前方へ加速し、着地で地上滑走に移る。着地直前に `Space` をもう一度押すと速度を保って跳び続けられる。ゲート手前で低くなるよう、白いスタート線付近で跳んでから試すと分かりやすい。
2. **リロード**　左クリックで数発撃ち、移動しながら `R`。画面右下に現在の弾数と装弾数、銃の背面にもメインの残弾が出る。予備弾倉は無制限。空になると自動装填。装填途中で持ち替え・近接を行うと中断し、新しい弾倉が入った時点で残弾を更新する。残弾があるときは射撃の押し直しでも中断できる。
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

中央は全長41 mの計測区間。左右の遮蔽物や階段は自由移動用。的6枚は任意で、タイムには干渉しない。プレイ中に特性を変えた回は MIXED と表示し、自己ベストから除外する。お手本でもベストは更新しない。リスタートで的とタイムをリセット。設定とベストはブラウザの localStorage が使える環境で保持する。ファイルの移動やブラウザ変更に備える場合は JSON を保存する。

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
import { createHumanFPS, boxWorld } from './portable/Stride-v030.mjs'

const world = boxWorld()
world.add(0, -0.5, 0, 40, 1, 80, 'stone') // 中心 XYZ と幅、高さ、奥行き
world.add(3, 1, -6, 2, 2, 4, 'steel').climbable = true
world.add(-3, 2.1, -6, 3, 4.2, 4, 'steel').climbable = 'ladder'

const player = createHumanFPS(world, { name: 'CORE' }, { z: 6 })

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

- `createHumanFPS(world, config, origin)` は初期値をコピーする。部分上書きは `{name:'FLOW', controller:{brake:67}, options:{motion:40}}` で可能。書き出した JSON を使う場合は上記の `{ name: 'CORE' }` と入れ替える。JSON の measurements は比較用で、物理には使わない。
- `player.mouse(dx,dy)` は感度と照準倍率を適用する。既に感度を掛けた回転量は `player.look(deltaYaw,deltaPitch)` で渡す。1つのイベントにはどちらかを1回だけ呼ぶ。`browserInput` を使う場合は `src/app.mjs` の接続例を参照。
- `update` は固定120 Hzで進む。1回の上限は125 ms。タブ復帰時は入力を解除し、累積していた実時間を渡さない。プレイヤーごとに `player.body` と視点状態を持つ。`player.reset()` は本体を作り直すため、古い body の参照を保持しない。
- `player.state` は IDLE、MOVE、SPRINT、CROUCH、SLIDE、JUMP、AIR、AIR SLIDE、ADS、MANTLE、CLIMB の表示用。複合状態は `body.grounded`、`body.aiming`、`body.low` などで個別に判定する。
- `events` はその更新分の foot、jump、land、airSlide、slide、stepHeight、grab、grip、pull、climbEnd、climbAbort。次の update で配列を再利用する。保存する場合はその場でコピーする。イベントの intensity は着地の下向き速度、足音の水平速度、段差の高さ変化など。音やVFXはこの配列から1度だけ起動。
- 視点は一つ前の固定ステップとの補間で表示する。マウスの旋回角は最新値を使用。揺れ、段差の吸収、画角は移動速度に影響しない。揺れゼロでも姿勢変更に必要な目線高の変化は残る。
- 同じモジュールを HTML から import する場合はローカルサーバーや各作品のバンドラーを使う。配布用 `index.html` はビルド済みで、直接開ける。

### 二度押し、トグル、照準補正を作品で使う

ブラウザ入力をそのまま流用する場合は `browserInput` に `settings: player.options` と `getBody: () => player.body` を渡す。`poll()` のあとに `player.update(adapter.read(dt), dt)` を1回呼ぶ。右スティックなどの旋回は `turn` コールバックで照準倍率を掛けて `player.look` に渡す。イベント処理を自作する場合も判定部分だけ再利用できる。

```js
import { movementKeys, buttonState } from './portable/Stride-v030.mjs'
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
import { createArsenal, STEP, meleeTarget } from './portable/Stride-v030.mjs'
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
- `magOut`、`magIn`、`rack`、`equip` などの単発イベントで効果音を、`action` と `progress` で手元のモーションを駆動する。`src/instrument.mjs` と `src/handling.mjs` は試験場側の表示例。

### 衝突処理の差し替え

`boxWorld()` は静的な軸平行ボックスと直立円柱を扱う。半径0.305 m、立位1.81 m、しゃがみ1.16 m、段差上り0.39 m、下り吸着0.34 m。登録範囲の既定最大半径は0.6 m。半径を増やす場合は地形を登録する前に `boxWorld(最大半径)` を指定する。

任意メッシュ、傾斜面、移動床、回転する障害物を多用する作品では、作品側の衝突実装を以下の2関数で接続する。

| 関数 | 契約 |
| --- | --- |
| `world.clear(x, feetY, z, radius, height)` | 指定の足元と寸法で入れるなら true。天井下での起立とジャンプ判定に使用 |
| `world.move(body, tuning, dt)` | 水平衝突と重力積分、天井、接地、段差処理を担当。body の x、y、z、vx、vy、vz、grounded、material を更新。天井の絶対 Y を ceiling に返すと視点の突き抜けを防ぐ。天井なしは Infinity |

登りを使う作品では、箱のタグか `world.findClimb(body, tuning)` も用意する。独自実装は `kit/traversal.mjs` の形式で、経路と着地点が安全な計画を返す。実際のゲームで銃を使う場合は、射線、遮蔽、敵、反動と命中判定を各作品で接続する。このコースでは視点中心から円形の的とコースの箱にレイを飛ばし、手元は別カメラで描く。

## 構成と再ビルド

| パス | 役割 |
| --- | --- |
| `portable/Stride-v030.mjs` | 依存なしの移植用 ES Module |
| `kit/index.mjs` | 上記の入口。設定 JSON から生成する API |
| `kit/controller.mjs`　`kit/world.mjs` | 物理パラメーターと移動状態遷移、衝突の参照実装 |
| `kit/view.mjs`　`kit/input.mjs` | カメラとブラウザ入力 |
| `kit/gestures.mjs`　`kit/assist.mjs`　`kit/traversal.mjs` | 二度押し・トグル、照準補正、登りの計画と移動 |
| `kit/arsenal.mjs` | 武器切替、残弾、装填、射撃、近接判定 |
| `kit/bench.mjs` | 比較表と同じ入力計測 |
| `src/` | 一人称試験場。操作例、描画、設定、音、的、計測とお手本 |
| `tests/` | Node テスト、任意の Chromium 入力テストと動画収録スクリプト |
| `NOTES.md` | 参照版、今回の判断・検証条件・未確認事項 |

Node.js で `npm ci`、`npm test`、`npm run build`。`index.html` と `portable/Stride-v030.mjs` を再生成する。ロジックのテストだけなら Node.js で `node --test tests/*.test.mjs`。Python版 Playwright と Chromium 導入済みなら `python tests/browser.py`、`python tests/inputs.py`、`python tests/combat.py`。既存ブラウザは環境変数 CHROME に実行ファイルの絶対パスを設定。動画はさらに ffmpeg を導入して `python tests/capture.py`。計測用に `?test&manual` で起動すると自動更新を止めるため、通常起動時は付けない。

試験場は Three.js r170（THREE-LICENSE.txt）と Barlow Condensed Bold（fonts/OFL.txt）を同梱。コース、山、雲、銃、手、UI、テクスチャ、音はプログラム内で生成する。既存ゲームの画像やモデルは使用していない。
