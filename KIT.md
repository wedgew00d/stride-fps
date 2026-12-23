# STRIDE v0.8.0　移植ガイド

## Pilot Integration を組み込む

`portable/Stride-v080.mjs` は描画を初期化しない。移植先のゲームで同じ 120 Hz の入力を二重に消費しないよう、ホストが一つの時計を所有する。動作例は [pilot-port.mjs](examples/pilot-port.mjs)、機体固有の挙動は [trainer.mjs](src/trainer.mjs)、ハッチ、手すり、操縦桿の組み立ては [flight-art.mjs](src/flight-art.mjs) に分かれる。

| 入口 | 担当 |
| --- | --- |
| `createBoarding({host,driver,flush,emit,...layout})` | 手の接触・着座・操縦・離席の管理。`host.setDriver(fn)` は接続時、`host.setDriver(null)` は解除時だけ。`flush` は人間側の連射・操作キューと機体側のワンショットを破棄する関数 |
| `board.focus(player,docked)` | ハッチ・着座・中断・離席を選ぶ。接触できないときは null。`board.use` は押した瞬間だけ呼ぶ |
| `board.route(cmd)` | 人間へ返す移動入力。操縦時に空の入力を人間に戻し、左右・前後を `board.stick` に渡す。押し続けた入力の引き継ぎを防ぐ |
| `board.step(s,docked)` | 移動直後に1回、操縦者と物理的な立ち位置を確定。目と脚の更新前に実行する |
| `board.view(eye,aspect)` | そのフレームの目の高さとレンズを変える。プレイヤーへの書き戻しは不要。`board.track` を脚と `contactPose` に渡す |
| `carrierFrame(pose,previousSnapshot,dt)` | 機体→ワールドの `world`、逆変換の `local`、回転のみの `direction`、回転半径を含む点の離脱速度 `velocity`。`snapshot` のみを次の tick に渡す |
| `bayDeck(bay,radius,eye)` | 格納庫の水平移動と床面を照会。`moveXZ` の戻り値 y は足裏。`BaySpace.move` の高さは眼高を加算済み |
| `driverLink(host,flush)` | 乗降演出なしで操縦者だけ変更する際の最小機能。`set`、`read`、`release` を利用 |

### 既存プロジェクトの1 tick

```js
import {pilotPort} from './examples/pilot-port.mjs'
import {step, PROFILES} from './portable/Stride-v080.mjs'

// battle は createSession で構築した Mecha Action Lab v0.3.3 のセッション
// s と cabinWorld は機体ローカルの歩行者と衝突ワールド
const port = pilotPort({session:battle, bay:BaySpace.enlarged, flush:clearInput})
function fixedUpdate(cmd, docked) {
  const human = port.command(s, cmd, docked)
  step(s, human, cabinWorld, PROFILES.FLOW)
  const basis = port.afterWalk(s, docked, readVehiclePoseInMetres)
  const feetInWorld = basis.world(s)
  return feetInWorld
}
```

`afterWalk` は乗車中に `session.step()` を呼ぶ。ホストが別途同じ tick を処理する場合はこの呼び出しを一方にだけ置く。`step(input)` を呼ぶと登録した driver より明示引数が優先される。サンプルは x / z のみ。射撃、ジャンプ等を追加するときは、接続前の入力を捨て、ニュートラルを挟んだエッジを `map` で渡す。離席後に AI が必要なら host 側で再設定する。

### 座標と接触

- m、秒、Y 上、正面 −Z。機体の yaw と bank は右手系の Y 軸回転 × ローカル Z 軸回転。STRIDE 歩行者の正の yaw は右を向くため、機首角に変換する場合は符号に注意。巨大機体向けの 1 H = 18 m はホスト側の入出力で一度だけ換算する。
- VT-08 は甲板で原点と機首を一致させてから通路を開く。機内での接地・手の拘束は同一のローカル基準で解き、周囲を逆行列で表示する。飛行中のジャンプも機内基準。任意の接舷位置では屋外の足元を `basis.local` で変換してから歩行を開始し、離れる際は `basis.velocity(foot,localVelocity)` をワールドへ渡す。
- 既定値は床 y=1.20、ハッチ前 z=3.407、手すり前 z=1.36、着座 z=0.48、床から眼高 1.388 m。`layout` で `floor, hatchZ, railZ, seatZ, eye` を変更できる。左右中心は x=0。異なる向きの席は機体内に座席専用のローカル座標を設ける。機首の旋回を手首へ二重適用しない。
- ハッチ開放 153 tick、70 tick で確定。着座 154 tick、手すりを離した後に左右のグリップが拘束される。離席は逆再生し、入力を即時解除。試遊版は自動帰還中の後部を閉じる。`board.door` は 0〜1。開口部が通過可能な幅に達したときだけ衝突を外す。
- 一定勾配の坂は `boxWorld.add` が返す箱に `heightAt(x,z)` を与える。脚には `floor(x,y,z)` と任意の `floor.gradient(x,y,z)` を渡す。今回の勾配は Z に沿った高さの変化量で、任意方向の曲面や物理挙動を持つ足場には専用の照会を用意する。
- 描画はバージョン固定の Three.js 0.170.0 をホストから共有する。機体アートの `sync` がソケットと両手の位置を解く。`contact.outOfFrame` は両腕すべての画角外を確認した場面だけに限定する。装備、スキンやレンズを変えたら再確認する。


## v0.7.3 から継承したブーツを使う

[ブーツ形状](model/flight-suit.mjs) と [質感](model/surfaces.mjs) を同時に更新する。配布用には両方を含む `portable/Stride-Arms-v080.mjs` を使用する。既存の `createBodyRig()` と `pose()` に引数追加なし。靴底は足首から 96 mm 下。描画モデルと床判定を同じ比率で扱う。

独自のシェーダーでは頂点属性 `finish.z = -2` がブーツ専用。織りは `finish.w = 1`、革とラバーは 0。斜めからのハイライトを少し残しながら、正面の直射・環境反射の両方を抑える。`-1` は既存のグローブ等の革用。スキンの調整は `shoe()` 直前の配色定数で行える。

靴の差し替え時は、足首より上で重なる複数パーツの上面を同一平面に置かない。ブーツ単体の三角形の送信順を反転し、同一姿勢・同一光源の差を見ると、見下ろし時の深度競合を切り分けられる。

## 主観の足元を整える

[最小例](examples/body.mjs) の `pilot.update(...)` の後、ホストが視点と投影を決めてから `pilot.frameFeet(camera)` を呼ぶ。カメラの行列は最新の状態にする。繰り返し呼んでも移動量を累積しない。外部の全身撮影は通常の `pose` を使う。

既存のリグを直接使う場合は、次の順で描画する。

```js
import {createLegFraming} from './portable/Stride-Arms-v080.mjs'
const fit = createLegFraming()
function renderFeet(rig, frame, camera) {
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld(true)
  rig.pose(frame, {upper:false, includeSeat:false})
  return fit(rig,camera)
}
```

- `fit` は `pose` で更新したワールド座標のリグに毎回一度だけ適用。主観用の胸当てと上体を外し、ズボン上端を画面下に収める。戻り値は床影の簡略腕に使う行列で、`shadow.draw` の `orientation` に渡す。照準やカメラの行列に書き戻さない。
- [試験場の例](src/body-display.mjs) は、深く下を向く時の膝の曲げと腰の引き方も含む。既存の全身 IK や移動側の座標、射撃・登攀の判定は維持する。
- 想定は 1 m 単位、+Y 上、−Z 前のリグ。別衣装では [基準の上端](model/near-suit.mjs) に合わせた長手位置 20 mm と半径上限 114 mm、余裕 18 mm を測り直す。画面下端との距離は実際の投影行列とメッシュで再検証する。

## 両手と武器の上げ下げ

[小さな実装例](examples/stow.mjs) は描画に依存しない。`createStow` を読み込めば既存の `createArsenal` と組み合わせられる。V やボタンのエッジで `request` を1回、各物理 tick で `step(slot)` を1回呼ぶ。描画回数で時間を進めない。

```js
import {createCarryHost} from './examples/stow.mjs'
const host = createCarryHost()
function toggleHands() {
  host.set(host.carry.target === 'hidden' ? 'armed' : 'hidden')
}
function tick(input) {
  const events = host.step(input)
  // Consume events for this tick before the next step.
  return events
}
function present(view, frame) {
  if (!host.carry.visible) return false
  view.pose({...frame, ...host.pose, fps:true})
  return true
}
```

- `armed` は構え、`hidden` は両手がフレーム外、`relax` は空の両手。`target` は入力先、`kind` は現在の把持。両者を分け、把持を変更する瞬間は両手を画面外に置く。`visible` が false の時は手元の描画パスを省く。ワールドと床の影は常時描画する。
- `amount` は 0 が構え、1 が下げ切った位置。`view.pose({ ...frame, lower: amount })` または `view.draw(..., kind, contact, beforeWorld, amount)` の末尾で任意指定。指定しなければ従来通り 0。`ready` は射撃可能な構え。`pose` はキャンセルした動作の表示用の写しで、弾数を書き戻さない。
- ワールド操作と同時に使う場合、接触を優先。試験場では操縦中に V を無効にし、使用後に元の武装状態へ復帰する。`createBodyShadow` の `draw` も同じ `lower` を受け取る。
- `model/near-suit.mjs` に近景の太腿とストラップ、`model/flight-suit.mjs` に膝・ブーツ。`src/body-display.mjs` が見下ろし時の骨盤と足元を調整する。ホストの体格や画角が違うときはここで調整する。コントローラーの半径・目線の高さは変えない。

## 胴体と脚を追加する

[最小例](examples/body.mjs) は FLOW、歩行面のサンプル、姿勢の固定更新、Three.js の表示をまとめている。`npm install three@0.170.0` を実行した ESM 環境で `node examples/verify.mjs` を実行すると、両銃、操縦桿、脚、リセット、破棄までを検査できる。配布 Kit はホストが同じ Three.js を供給する。

```js
import {flatWorld} from './portable/Stride-v080.mjs'
import {createPilot} from './examples/body.mjs'
const pilot = createPilot(flatWorld(), scene, {firstPerson:true})
// 描画フレームごとに入力と秒数を渡す。カメラと照明はホストが用意する。
const frame = pilot.update({forward:1, run:true}, 1/60)
const eye = pilot.player.camera(16/9)
// 終了時に pilot.dispose()
```

- **既存の移動を使う場合**　`createBodyMotion({floor,build})` を用意し、`player.update(cmd, seconds, s => frame = motion.step(s, player.view, track.current))`。`track` は任意。省略時は第3引数を渡さない。描画ごとに `rig.pose(frame)`。リセット／瞬間移動時は `motion.reset()` を呼び、更新直後の値を再取得する。カメラ、武器、当たり判定はこの計算に依存しない。
- **接地面**　`deckProbe(world)` は Box の上面用。`floor(x,y,z)` は現在の基準高 y を受け、指定位置の歩行面のワールド Y を戻す。床なしなら `-Infinity`。移植先のメッシュには独自の下向きレイを渡す。Y 上向き、前は −Z、1 単位 1 m。回転やスケールを焼き込んだ親の下に座標系を置く。
- **身体**　`createBodyRig({surfaces,seat})` の `root` をシーンに追加。`pose(frame,{upper:false,eye})` は頭と上体の外装を隠し、胸元の内側を使う。eye は足元から眼までの高さ。外部は `upper:true` を使用する。`joints()` を実際の腕と結ぶ例が `studio/index.mjs`、主観と影の例が `src/body-display.mjs`。`inverse` にワールドカメラの逆行列を一度だけ適用すれば手元と同じ座標系になる。左右の腕は手元用 Viewmodel から組み合わせる。小さなホスト例は胴体・下半身単独。
- **操縦席**　接触中の `{id:'pilot',tick,clip:{latch,end}}` から `seatWeight` を得る。解除／中止は接触トラックの時刻を返す。`includeSeat:false` で座席を移植先のモデルに変更できる。板厚や機体ごとの座高は合わせ直す。`pilotBuild` の既定は大腿 451 mm、下腿 444 mm、左右股関節の中心からの距離 112 mm、靴底から足首 96 mm。寸法を変える場合は外装の長さもスーツ側で調整する。
- **影**　`createBodyShadow({world,scene,small})` を任意に追加する。ワールド描画前に `draw(renderer,rig,frame,options)`。水平床用の移動範囲のみ。段差以外の複雑な受け面や動く機体では移植先のシャドウマップへの統合を推奨。`shadow.dispose()` と `rig.dispose()` で解放し、共有したマテリアルの寿命はホストが管理する。


## ひじ掛けの操縦桿に手を合わせる

[最小例](examples/armrests.mjs) は移動中の機体に取り付けた左右のグリップと、別の親を持つカメラを扱える。座席は 1 単位 1 m、Y 上向き、前は −Z。原点は左右のひじ掛けの間の床面。スケールは等倍とし、移植先の機体単位への換算は親の位置に適用する。

```js
import {createArmrestRig} from './examples/armrests.mjs'
import {createContactTrack} from './portable/Stride-v080.mjs'
const station = createArmrestRig(seat)
station.sticks[0].socket.add(leftGripMesh)
station.sticks[1].socket.add(rightGripMesh)
const track = createContactTrack()
const offer = {id:'pilot', action:'take', owner:'cockpit'}
// ホストで実際のフォーカスを再検査した直後に一度だけ呼ぶ
track.begin(offer, offer, station.clip)
// 120 Hz ごとの固定更新で実行する
track.step()
// 描画直前に座席の親を更新してから、カメラと手のポーズを同時に決める
const contact = station.sample(camera, track.current, inputX, inputY)
```

左右のメッシュは握り中心を原点に置く。横・縦入力は −1〜1、操作開始は `track.current.holding` の時点。上の呼び出しで得た `contact` を下の `view.draw` の最後に渡し、ワールドと同じカメラを使用する。解除時は `track.release()` 後も `current` が消えるまで固定更新を続ける。実際の切替時は入力予約を消し、歩行カメラを再適用する。任意の操作物の許可判定や座席までの移動はホスト側で行う。

- [model/pilot.mjs](model/pilot.mjs) が位置と構えを担当。`pilotControls` は左右の回転軸・握り点と接触時刻を返す。`pilotView` は視点のサンプルだけを書き換える。ロールやピッチがある機体では座席ローカルで解決してから親を掛ける。
- 基準の操作位置は左右 325 mm、目線から握り中心までの高低差は約 439 mm、操作中の垂直画角は 61°。試験台の値なので、座席や体格を変更したら、手と袖が画面に入らないことと握りの位置を再検査する。
- Studio での接触検査は `createStudio` の省略可能な `pilotPreview` が担当。試験場では `relayArt(...).preview` を渡す。独自の表示を持つ従来の組込先は、省略すれば標準の単体グリップが使える。
- [examples/verify.mjs](examples/verify.mjs) では、親の異なるカメラと座席を使い、機体の移動・旋回後の握り位置を照合する。旧来の `cabinHands` も利用可能。

## 物体に触れて操作を受け渡す

1. [単一グリップの最小例](examples/contact.mjs) はシーンに既にある `Object3D` のワールド座標を使う。Y 上向き、1 単位 1 m、押し面はローカル +Z を手前に向ける。可動物の子にソケットを置く。非等方スケールや反転は焼き込んでおく。
2. 表示時に `offer(eye)` で候補を保管する。決定入力は一回だけ `use(eye)` に渡す。`focusContact` は向き、到達距離、高低差、遮蔽物を確認し、同点には前の候補と ID を使う。`begin` は提示した ID・動作・操作先の一致を再確認する。直前に対象が入れ替わった場合、その入力は消費する。
3. `createContactTrack` は 120 Hz の `step()` で動く。`begin`、`commit`、`release`、`cancel`、`end` の通知に、入力の引き渡し、物体の状態変更、音を結び付ける。握ったまま操作する場合は `hold:true`。`latch` の前に離すと軌道を戻し、成立後は一度だけ操作を返す。再描画で状態を進めない。
4. ホスト側で手の届く立ち位置までの経路を調べる。操作中は人間用の入力予約、照準、発射トリガーを切る。操縦入力と歩行入力を同時に渡さない。復帰時は押しっぱなしのトリガーを離すまで新しい発射を保留する。
5. カメラと対象を動かした後、`contactPose(camera,track.current,hands)` を一回評価。戻り値を `view.draw` の末尾の `kind` の次に渡す。手の指定を省く側は体側に引く。`socket` は握り中心。ボタンには一度だけ `fingerTip(view.arms.right.hand)` で測った `tip` を渡す。別のグローブでは指先の厚さとポーズを合わせて再計測する。
6. 組み込み先の腕のみを使う場合は `contactTarget` の結果を `arm.solve(goal)` に渡す。接触中はワールドの画角、near、far、深度バッファを共有する。カメラを原点に置いた手元シーンを使うため、ワールドカメラの逆変換は一度だけ適用する。手首の残差とメッシュ表面の貫通は別に検査する。

```js
import {connectControl} from './examples/contact.mjs'
const control = connectControl(grip, canStand, canSee, setDriver)
// 入力ごとに前回表示した対象と照合する
if (pressed) control.use(eye)
const prompt = control.offer(eye)
// 固定更新の中で毎回実行する
control.tick()
// 描画前に操作物とカメラを更新する
const contact = control.pose(worldCamera)
view.draw(renderer, body, v, eye, dt, aspect, elapsed, motion,
  gear.state, worldCamera, world, tune.radius, 'armed', contact)
```

`canStand()` は足元と経路、`canSee(eye, socket)` は遮蔽を判定する。`setDriver` の値は `none` が受け渡し中、`control` が操縦中、`human` が歩行中。`control.reset()` で中断する。ゲーム内の応用例は `src/relay.mjs` と `src/relay-art.mjs`。`A`、`B`、`PANEL` などは設備固有の配置で、移植先のパイロットの寸法は人間スケールで保つ。

`node examples/verify.mjs` で移植用の単体ファイルを読み、動くソケットへの追従と操作先の復帰まで確かめられる。


## v0.5.1 の支持腕

通常は `createViewmodel()` のままでよい。試験場の処理と同じく `pose` に `fps:true` を渡す。新しい部品は描画バンドルに含まれる。腕を個別に取り込む場合は `model/elbow.mjs` も含める。上腕側のカップと前腕側の補強帯は左腕共通。組み立て時に固定メッシュ化し、各リンクへ追従させる。

支持腕の IK は左手の `target.cradle` に応じて混ざる。SR-17 を下から支える場合は 1、離している間は 0。独自の武器で使う場合は `gripTarget` の結果にこの重みを設定し、握り替え中に連続的に変化させる。距離と高さは視点ローカルのメートル単位で調整済み。新しい支持点では腕長と接触誤差に加え、カメラに投影した袖の輪郭を `tests/elbow.test.mjs` と同様に確認する。

旧版との比較を行う場合、`view.pose({...frame, aspect, fps:true, legacyElbow:true})` または `arm.solve(target, {legacyElbow:true})` で v0.5.0 の左腕に戻せる。Studio の `L` は同じフラグを切り替える。`baseline:true` では v0.4.4 の武器モーションと旧姿勢になる。描画フラグは物理や命中判定に影響しない。

## Weapon Handling を追加する

- 軽量な移動は `portable/Stride-v080.mjs`。発射・装填を決める層は従来通り `createArsenal`。この2つには音声、DOM、Three.js の初期化が入らない。
- 手元は `portable/Stride-Arms-v080.mjs`。`view.drive(state, events, aim, enabled, viewState, eye)` を物理更新の直後に1回呼ぶ。空のイベント列でも時刻を進める。発射があれば姿勢を記録し、戻り値としてその時刻に発音する配列を返す。`draw` は毎描画フレーム1回。手元の表示をリセットする場合は `view.reset()`。
- 音だけを使うなら `portable/Stride-Audio-v080.mjs` の `synth` と、ソース版 `kit/handling.mjs` の `createHandling`。`advance(state,events,aim,enabled).cues` を `audio.cue(e)` へ渡す。描画を使う場合は `drive` が同じ処理を内包する。銃声の二重発音を防ぐため、`audio.event('shot')` を重ねない。従来の `view.fire()` を呼ぶ方式も従来の単発キックで動く。
- `audio.start()` はユーザーの入力から呼ぶ。`audio.update(0.38, false, true)` で標準音量、`audio.stop()` でワンショットを止める。バックグラウンド移行や操縦者交代時は加えて `audio.update(0, false, false)` と `gear.clearInput()` を呼ぶ。旧コールバックから移行する場合は `shot / strike` の命中判定をワールド側に1回だけ残す。
- バンドル版は内蔵 Worker の PCM キャッシュを使う。ソースの直接 import や Worker 制限下では必要な音を初めて使うときに同期合成する。その場合の初回負荷は対象端末で確認する。
- `impactField(scene)` は `add(point,normal,material)` にワールド座標の衝突位置、単位法線、`'plate' | 'steel' | 'dust'` を渡す。`update(dt)` で秒単位に進め、`reset()` でマークを消去。ワールドの深度テストを使うため、手元専用のシーンへ加えない。

### ポーズと VFX の座標

`w.muzzle` と `w.port` は武器ルート直下のソケット。`port` を省略した武器には SR 寄りの仮の排莢位置を使う。カメラの前方が −Z、上が +Y。残煙と排莢は手元空間の発射時の姿勢から解析的に進める。ワールドへ落ちた薬莢の衝突や跳ね返りはシミュレートしない。独自の外部カメラで試験場と同じ銃の高さを確認するときは `pose({...frame, fps:true})` を指定する。`presentation:true` は C-T の構図を優先する。


## C-T の組み込み

- 移動だけなら `portable/Stride-v080.mjs` だけを使う。移動コードにはモデルデータも Three.js も入らない。最小例の HTML はビルド済み。
- 手元のバンドルは `portable/Stride-Arms-v080.mjs`。ホスト側で `three@0.170.0` と同パッケージの `three/examples/jsm/libs/fflate.module.js` を解決する。バンドラーでは npm の three ひとつで揃う。import map で読む場合は `three` と `three/` の両方を割り当てる。追加のモデルダウンロードは生じない。
- ソースで組み込むなら `kit/` と `model/` を同じ階層にコピー。`ct-ax.mjs`、`ct-sr.mjs`、`ct-vx.mjs` が外装、`packed.mjs` が展開、`grain.mjs` と `surfaces.mjs` が材質、`orbit.mjs` が前腕の装着を担当する。左右の腕で形状を共有し、手首・手指は別々に解く。ジオメトリの寿命は共有先と揃える。
- `createViewmodel().draw(...)` は通常のゲーム用。Studio で採用画に寄せる場合は `studio.look('drop')`。独自の撮影環境なら `hands.pose({...frame, aspect, worldCamera, presentation:true})` の後、`hands.illuminate('deck')` を呼んで `hands.scene` と `hands.camera` を描画する。frame の例は `studio/clips.mjs` の `tape('idle', 0)[0]`。Studio の背景は `studio/deck-data.mjs` に同梱している。
- SR-17 は支持手の `cradle`、VX-9 は右手に `vx`、左手に `wrap`。VX-9 で弾倉を運ぶときは `carry`。既存の汎用グリップを使う独自銃はそのまま扱える。C-T の SR-17 の `front` は専用の手首目標。把持点の解釈は `model/animation.mjs` の `style` 分岐を参照。装備を変更しても残弾と機構の同期は `gear.state` を単一の基準とする。
- Studio は 0.4.0〜0.4.4 、0.5.0〜0.5.1、0.6.0〜0.6.1 と 0.7.0〜0.7.2 形式のポーズを読み取り時に移行する。保存は 0.8.0。過去の構えの数値は引き継げるが、輪郭・ソケット・手指の接触位置は再確認する。

## 装填と支持手の移植

武器の `state.progress` と `WEAPONS[slot].insert` を正規化時刻として扱う。`weaponPose` は銃の姿勢を決めた後で弾倉を移動し、更新された `magSeat` に手を合わせる。銃を独自に描く場合は、先に `w.root` を配置したうえで `mechanism(w, state)` を呼ぶ。どちらも同じフレームで個別に呼ぶ必要はない。

- `exchangeTime(progress, insert)` は抜き始めから挿入までの正規化時刻 t、引き抜き extension、腰へのブレンド belt、持ち替え swap、握りを緩める release を 0〜1 で返す。リロード以外では progress に 0 を渡す。
- `carryMagazine(w, track)` は独自の姿勢制御を実装する場合の下位関数。毎フレーム `w.mag` を `w.well` と同じローカル姿勢に戻してから使う。カメラ原点の手元シーン内で `root` を等倍で動かす想定。外部カメラで見るときも経路は固定する。武器のスケールやカメラ原点を変える場合は `model/reload.mjs` の腰位置と `tests/exchange.test.mjs` の投影条件を併せて確認する。
- C-T の `used` と `fresh` はジオメトリを共有し、`w.exchange(isFresh)` が識別線と上端の異なる2つの子を切り替える。外部の武器に C-T の構造がない場合は従来の短い抜き差しを使う。Studio の手動スライダーも機構の確認用に短い経路を使う。
- 指を別形状に合わせるには `model/fingers.mjs` の関節値と `model/animation.mjs` の両手首、`model/hand.mjs` の親指の付け根をセットで調整する。今回の握りは専用のポーズで、任意の形状に対する接触判定は行わない。

## 何を持っていくか

一番小さな動作確認は `node examples/controller.mjs`。Three.js を入れたホストでは `node examples/verify.mjs` で配布版の移動、両銃と操縦桿を検査できる。ブラウザの最小構成は `examples/Stride-v080-Minimal.html` を開き、`J` 武装、`K` 両腕、`L` 操縦桿、`P` ハンドライトを切り替える。視点固定の組み込み例で、`WASD`、`Shift`、`C`、`Space`、左右クリック、`R`、`Q`、`F` を試せる。最小例でも 1〜3 は予約しない。ライトは手元の小物への追従例で、ワールドの床を照らす描画は含まない。

| 機能 | 必要な入口 | ホストの担当 |
| --- | --- | --- |
| Human FPS Controller | `portable/Stride-v080.mjs` または `kit/index.mjs` | 衝突、入力、時間、カメラ |
| 武器の状態と判定タイミング | `kit/arsenal.mjs` の `createArsenal` | 発射・近接イベントからワールドで命中を判定 |
| 任意の手元描画 | `portable/Stride-Arms-v080.mjs` または `model/index.mjs` | Three.js 0.170.0 をホストと一つに統一 |
| First-Person Arms / Arm IK | `model/arms.mjs`、`model/ik.mjs` | 肩・手首目標・肘の向き。単体 IK に DOM は不要 |
| Hand Rig / Finger Pose | `model/hand.mjs`、`model/fingers.mjs` | 手首の姿勢とプリセット、指の補正 |
| 武器・機構・表面 | `model/weapons.mjs`、`model/shapes.mjs`、`model/surfaces.mjs` | 工場関数とソケット、素材プロファイル |
| Weapon Animation / Viewmodel Camera | `model/animation.mjs`、`model/viewmodel.mjs` | ロジックの結果、ワールドカメラ、描画順 |
| Interaction | `model/interaction.mjs`、`kit/traversal.mjs` | 掴む対象と移動可能な経路、接触の開始と終了 |
| VFX / Audio | `model/vfx.mjs`、`src/sound.mjs` | 銃口、発射イベント、ユーザー操作後の音声開始 |
| Model & Motion Studio | `studio/index.mjs`、`clips.mjs`、`panel.mjs`、`viewport.mjs`、`studio.css` | 専用画面での入力所有と描画。旧版比較は任意 |

`kit` は Three.js と DOM の初期化を行わない。単一ファイルだけなら `portable/Stride-v080.mjs` をコピーする。ソース版とバンドル版はどちらか一方を選ぶ。腕を使う際はホストのバンドラーで `three` を解決する。配布 HTML では依存を埋め込んでいる。ソースの import を直接 `file:` で動かす必要はない。

## 1　人間の移動だけ

```js
import {createHumanFPS, flatWorld, STEP} from './portable/Stride-v080.mjs'
const pilot = createHumanFPS(flatWorld(), {name:'FLOW'})
pilot.update({forward:1, run:true}, STEP)
const eye = pilot.camera(16/9)
```

引数省略時は互換性のため CORE。`pilot.body` は足元、`pilot.view` は補間用内部状態の参照、`pilot.camera(aspect)` は描画用サンプル。`view` は読み取り専用として扱う。`reset` 後は参照を取り直す。単位は m、秒、rad、右手系で Y 上、視線 −Z。正の入力 yaw が右旋回なので Three の Y 回転はマイナスを使う。入力を実時間で1回集めて `update` に渡す。移動、カメラ、銃に別々の固定更新ループを持たせない。

## 2　既存のシーンへ銃と手元を追加

以下の `render` はシーン・レンダラー・ワールドカメラを持つホスト向け。`cmd` は `forward, right, aim, run, lowTap, jump, interact, shot, fire, reload, swap, melee` など。`resolve` はワールド側の命中処理を受け取る。動作する全体例は `examples/view.mjs` にある。

```js
import {createHumanFPS, createArsenal, STEP} from './kit/index.mjs'
import {createViewmodel} from './model/index.mjs'
import {synth} from './src/sound.mjs'

export function mount(world, scene, renderer, camera, resolve) {
  const pilot = createHumanFPS(world, {name:'FLOW'})
  const gear = createArsenal(), hands = createViewmodel(), audio = synth()
  renderer.autoClear = false
  let clock = 0
  function render(cmd, dt) {
    dt = Math.min(.125, dt)
    clock += dt
    audio.update(.38, pilot.body.slide, true)
    gear.queue(cmd)
    const strikes = []
    pilot.update({...cmd, aim:cmd.aim && gear.state.action==='ready'}, dt, body => {
      const events = gear.update(STEP, !body.climb)
      const cues = hands.drive(gear.state, events, body.aiming,
        !body.climb, pilot.view, pilot.camera(camera.aspect))
      for (const cue of cues) audio.cue(cue)
      for (const e of events) {
        if (e.type==='shot' || e.type==='strike') strikes.push(e)
        if (e.type==='melee') audio.event(e.type)
      }
    })
    // 必要ならここで pilot.assist(targets, dt, canSee) を1回だけ呼ぶ
    const eye = pilot.camera(camera.aspect)
    camera.position.set(eye.x, eye.y, eye.z)
    camera.rotation.set(eye.pitch, -eye.yaw, eye.roll, 'YXZ')
    camera.fov = eye.fov
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    for (const e of strikes) resolve(e, eye, camera)
    renderer.clear()
    renderer.render(scene, camera)
    hands.draw(renderer, pilot.body, pilot.view, eye, dt, camera.aspect,
      clock, .7, gear.state, camera, world, pilot.tune.radius, 'armed')
  }
  return {pilot, gear, hands, render, startAudio:()=>audio.start()}
}
```

`startAudio` はクリックなどで呼ぶ。SFX の音量・滑走音・停止時は `audio.update(volume, slide, active)`。`shot` は単発、`fire` は継続。`gear.update` のイベントはその回に消費し、入力解除には `gear.clearInput()` を使う。装填、持ち替えとキャンセルは `gear.state` に従う。`hands.fire()` は表示用で、弾を減らしたり弾道を発生させたりしない。`hands.dispose()` は専有するマテリアルや環境テクスチャも破棄する。共有リソースがある場合はホストで寿命を管理する。

## 3　手首・指だけ、または両腕だけ

```js
import * as T from 'three'
import {createSurfaces, createHand, createArms, fingerPose, gripTarget,
        freeHand, blendTarget} from './model/index.mjs'
const space = new T.Scene()
const material = createSurfaces({accent:'#67c6cb', cloth:'#333d45'})
const glove = createHand(space, material, 1)
const pose = fingerPose('stick')
pose[1][1] -= 12
glove.pose(pose)
glove.root.visible = false
const arms = createArms(space, material)
const seat = new T.Object3D()
seat.position.set(.16, -.12, -.46)
const reach = gripTarget(seat, 1, 'stick')
arms.right.solve(blendTarget(freeHand(1, 'open'), reach, .85), {
  weight:1, pole:new T.Vector3(.47,-1,.22)
})
arms.left.solve(freeHand(-1, 'relax'))
```

- 左は −1、右は +1。手のローカル −Z は指先、+Y は人差し指側、右手の +X は手の甲。`hand.digits[i].joints[0..2]` が関節、`tip` は指腹、`hand.contact` は掌。親指、人差し指、中指、薬指、小指の順で、各行に3つの曲げ角と開き角を度で渡す。親指は対立・MCP・IP・挙上。`fingerPose` は複製を返す。
- `arm.solve({pos,rot,pose}, options)` は肩から手首を解く。`pos` は手首の絶対位置、`rot` は Quaternion。`weight=1` で IK、0 で FK の骨方向を使う。`fk` は上腕と前腕の方向ベクトル2本。`pole` は肘を向けたい方向。`arm.roll` は前腕の捻りを rad で加算。手首の向きと指は目標から独立して指定できる。`arm.state.error` の単位は m。
- グリップ中心を渡すときは `gripTarget` を使う。手首基準の行列を持つときは `worldTarget(matrix, camera, pose)`。親のスケールを除き、モデル用シーンとソケットの基準座標を揃える。描画用の手元空間へ変換済みのものを再度変換しない。
- `createArms(scene,surface,handFactory)` の手袋を差し替える場合は `(parent,surface,side) => hand` を実装する。`root, pose, digits, contact` と指の節点名を保つ。配色だけなら `surface.setAccent(hex)`、`surface.setCloth(hex)`。
- `createViewmodel({weapons:[]})` で銃を生成せず手を出せる。`createViewmodel({arms:false})` は武器単体。銃も操縦桿も不要なら `createArms` や `createHand` を直接使う。`examples/prop.mjs` は右手の小物が動いた後に手首目標を作る例。

## 4　操縦桿と搭乗時の受け渡し

`examples/pilot.mjs` の `cabinHands(viewScene)` は更新関数を返す。`update(camera, {left, right}, weight)` にワールド空間のグリップ中心2個を渡し、weight を 0 → 1 → 0 と動かす。ソケットの +Y がグリップ軸、機首方向が −Z。ホスト側でカメラと操縦桿の行列を先に確定する。ワールドと重ねる場合はカメラと同じ投影、単位、深度を使う。

Mecha Action Lab v0.1.0 は 1 H = 18 m。`heightToMetres` は機体側からの境界で一度使う。腕や操縦桿を18倍しない。乗り換え時は徒歩側の入力を停止し、`transferPilot(session, machineDriver, keyboard, arsenal)` で押下を解放して `session.setDriver` へ渡す。明示した `session.step(input)` がドライバーより優先されるため、同じ入力を両方に送らない。降機時は着地空間を検証し、機体の入力所有を戻して徒歩を再開する。今回のサンプルは受け渡し境界の検証まで。機体・ハッチ・座席の実装は含まない。

## 5　新しい装備と Studio

`createViewmodel({weapons:[factoryA,factoryB]})` で既存の2枠を入れ替えられる。各関数は `(scene,surfaces)` から `root, main, front, sight, muzzle, well, mag, magSeat, action, trigger, pistol` を返す。`main/front` は把持中心、`sight` は光軸、`well` は挿入原点、`magSeat` は動く弾倉の子。文字盤の `readout(n)` は任意。`model/shapes.mjs` の生成関数の寸法は mm で入力し、オブジェクトの transform は m。3枠以上や異なる装填機構には `WEAPONS` と `model/animation.mjs` の拡張が必要。現在は2枠の固定仕様。

Studio は `studio/index.mjs` の `createStudio({renderer,weapon,audio,volume:()=>.38,onExit})` を単一の専用ページまたは iframe から使う。`studio/studio.css` を読み込み、canvas を body 直下の `#scene` に置く。試験場版の `src/ui.css` に基本のフォントと色変数がある。`open(0)`、毎フレーム `update(dt)`、キー入力時 `key(event)`。`selectClip('reload')`、`scrub(140)`、`look('left')`、`render()` で挿入時点を表示。`restore(JSON.stringify(studio.state))` は v0.8.0 用。終了時はホストの描画サイズ・入力所有を復帰させる。旧版比較を追加する場合は `legacy` に同じ instrument を返す関数、`legacyHands` に climbingHands の工場関数を渡す。試験場から分離したい場合は `examples/Stride-v080-Studio.html` をそのまま単独で使える。
