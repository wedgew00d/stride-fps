import {clips} from './clips.mjs'
import {defaults} from '../model/viewmodel.mjs'
const options=(map)=>Object.entries(map).map(([key,value])=>'<option value="'+key+'">'+(Array.isArray(value)?value[0]:value)+'</option>').join('')
export const controlMap={x:['横位置',-48,48,'mm'],y:['高さ',-54,38,'mm'],z:['奥行き',-46,40,'mm'],pitch:['ピッチ',-12,12,'°'],yaw:['ヨー',-14,14,'°'],roll:['ロール',-26,26,'°'],support:['左手位置',-15,18,'mm'],fov:['手元 FOV',36,72,'°']}
const input=(k,a,b,step=1)=>'<input id="s-'+k+'" type="range" min="'+a+'" max="'+b+'" step="'+step+'">'
const range=(k,v,a,b,unit,step)=>'<label class="stRow"><span>'+v+'</span>'+input(k,a,b,step)+'<output id="s-'+k+'N"></output></label>'
const select=(k,v)=>'<select id="s-'+k+'">'+options(v)+'</select>'
const title=s=>'<div class="stLabel">'+s+'</div>'
const diag={bones:'骨格',tips:'接触点',targets:'IK 目標',wire:'ワイヤー'}
export const gripOptions={auto:'動作に合わせる',rifle:'SR-17 / 主手',pistol:'縦型 / 主手',vx:'VX-9 / 主手',cradle:'SR-17 / 下から支える',fore:'縦型グリップ',brace:'VX-9 / 添え手',wrap:'VX-9 / 両手保持',carry:'弾倉 / 運ぶ',mag:'弾倉',stick:'操縦桿',open:'開く',fist:'握る',relax:'脱力'}
export function panel(){
 const root=document.createElement('div')
 root.id='lab';root.hidden=true
 root.innerHTML=`
 <div class="stHead"><div class="stWord"><em>STRIDE</em><b>v0.8.0</b><span>PILOT INTEGRATION　/　STUDIO</span></div>
   <div class="stActions"><button id="s-listen" title="音の切替 V">音ありで再生</button><button id="s-drawer">調整</button><button id="s-hide" title="H">UI 非表示</button><button id="s-leave">↩　試験場 <i>M</i></button></div>
 </div>
 <div id="s-stage">
  <div class="stViews">
   <button data-look="body" title="全身と足の接地を確認">全身</button><button data-look="drop">C-T</button><button data-look="orbit">外部</button><button data-look="fps">FPS</button><button data-look="front">正面</button><button data-look="side">側面</button><button data-look="rear">背面</button>
   <button data-look="left">左手</button><button data-look="right">右手</button><button data-look="detail">銃</button>
  </div>
  <div class="stMeta"><div><span id="s-model">SR-17</span><small id="s-caption"></small></div><div id="s-stats"></div></div>
  <div id="s-badge"></div>
  <div id="s-reticle" hidden></div>
  <div id="s-guide">ドラッグで回転　／　右ドラッグでパン　／　ホイールでズーム</div>
  <button id="s-home" title="画角を戻す">⟲</button>
 </div>
 <div class="stTransport">
   <div class="stTrack"><div id="s-markers"></div>${input('seek',0,300)}</div>
   <div class="stKeys">
   <button id="s-prev" title="1フレーム戻す">◀Ⅰ</button><button id="s-play">▶</button><button id="s-next" title="1フレーム進む">Ⅰ▶</button>
   ${select('clip',clips)}${select('rate',{'1':'1.0 ×','.5':'0.5 ×','.25':'0.25 ×','.1':'0.1 ×'})}
   <span id="s-frame"></span></div>
 </div>
 <div id="s-tools">
  <div class="stBody">
   <div class="stSegment"><span>01　/　HANDLING</span><b id="s-count"></b></div>
   <div class="stSplit"><button data-slot="0">SR-17</button><button data-slot="1">VX-9</button></div>
   <div class="stSplit stSmall"><button data-layer="full">両腕＋銃</button><button data-layer="arms">両腕のみ</button><button data-layer="gun">銃のみ</button></div>
   <div class="stSplit stSmall" id="s-revs"><button data-rev="0">v0.4.4</button><button data-rev="1" title="L で左腕を比較">v0.5.0</button><button data-rev="2" title="現行の支持腕">v0.8.0</button></div>
   <div class="stSplit stSmall" id="s-picks"><button data-pick="drill">連続デモ</button><button data-pick="burst">ADS 連射</button><button data-pick="empty">撃ち切り</button></div>
   <div class="stSplit stCue"><button id="s-earlier" title="前のイベント">‹</button><span id="s-note"></span><button id="s-later" title="次のイベント">›</button></div>
   <div class="stSplit stSmall"><button id="s-gripView">握りを確認</button><button id="s-replay">リロード　R</button></div>
   <div class="stSplit stSmall" id="s-strokes"><button id="s-out" title="抜いている途中で停止">抜く</button><button id="s-low" title="画面外で交換する時点で停止">画面下</button><button id="s-insert" title="挿入直前で停止">差し込み</button></div>
   ${range('force','反動',0,120,'%')}
   <div class="stSplit stSmall"><button id="s-fx">VFX</button><button id="s-report">銃声</button><button id="s-foley">動作音</button></div>
   ${title('02　/　INSPECTION')}
   <div class="stLine">照明${select('light',{studio:'Studio　白色',sun:'Dusk　夕方',night:'Cabin　暗所',paper:'Softbox　明背景'})}</div>
   <div class="stLine">アクセント<div id="s-colors">${['#ff6025','#4bd6cb','#c1c9bb','#778ca8','#dc3331'].map(c=>'<button data-color="'+c+'" style="background:'+c+'"></button>').join('')}<input type="color" title="任意色" id="s-accent"></div></div>
   ${range('lens','外部 FOV',16,74,'°')}
   <div class="stSplit stSmall"><button id="s-compare">新旧比較　v0.3.0</button><button id="s-reset">全て戻す</button></div>
   <div class="stCheck">${Object.entries(diag).map(([k,v])=>'<label><input id="s-'+k+'" type="checkbox">'+v+'</label>').join('')}</div>
   <div class="stLine">機構を手動で調整<input type="checkbox" id="s-manual"></div>
   ${range('mag','弾倉',0,100,'%')}${range('slide','スライド',0,100,'%')}
   ${title('03　/　HAND RIG')}
   <div class="stSplit">${select('side',{left:'左手',right:'右手'})}${select('digit',['親指','人差し指','中指','薬指','小指'])}</div>
   <div class="stLine">握り${select('grip',gripOptions)}</div>
   ${['付け根','第2関節','先端','開き'].map((s,i)=>range('joint'+i,s,i===3?-30:-80,i===3?30:80,'°')).join('')}
   ${range('ik','IK ↔ FK',0,100,'%')}${range('pole','肘の開き',-45,70,'°')}${range('twist','前腕捻り',-80,80,'°')}
   <button id="s-resetHand">選択した手を戻す</button>
   ${title('04　/　VIEWMODEL')}
   ${Object.entries(controlMap).map(([k,p])=>range(k,...p)).join('')}
   <div class="stLine">布の色<input type="color" id="s-fabric"></div>
   <p>手元の画角・構えと配色は試験場でも反映。ポーズ補正はスタジオ専用です。</p>
   <div class="stSplit stSmall"><button id="s-export">JSON 保存</button><button id="s-import">JSON 復元</button></div>
   <input type="file" hidden id="s-file" accept=".json,application/json">
   <span id="s-msg"></span>
  </div>
 </div>
 <button id="s-show" hidden>UI 表示　H</button>`
 document.body.append(root)
 return root
}
export const handEdit=()=>({grip:'auto',offsets:Array.from({length:5},()=>[0,0,0,0]),ik:100,pole:25,twist:0})
export const initial=()=>({version:'0.8.0',legacyElbow:false,force:100,fx:true,report:true,foley:true,baseline:false,slot:0,clip:'idle',tick:0,layer:'full',look:'drop',light:'studio',accent:'#ff6025',fabric:'#39414a',manual:false,slide:0,mag:0,
 bones:false,tips:false,wire:false,targets:false,lens:32,rate:'1',side:'left',digit:'1',left:handEdit(),right:handEdit(),settings:defaults(),
 cam:{yaw:-1.12,elev:.24,range:1.03,pan:[0,0,0]}})
export function decode(raw){
 const obj=JSON.parse(raw),s=initial()
 if(['0.4.0','0.4.1','0.4.2','0.4.3','0.4.4'].includes(obj?.version))Object.assign(obj,{version:s.version,legacyElbow:false,force:100,fx:true,report:true,foley:true,baseline:false})
 if(['0.5.1','0.6.0','0.6.1','0.7.0','0.7.1','0.7.2','0.7.3'].includes(obj?.version))obj.version=s.version
 if(obj?.version==='0.5.0')Object.assign(obj,{version:s.version,legacyElbow:false})
 if(obj?.version!==s.version)throw Error('version')
 const check=(x,a,b)=>{if(!Number.isFinite(x)||x<a||x>b)throw Error('range');return x}
 const read=(x,y)=>{
   for(const k of Object.keys(y)){
    if(typeof y[k]==='object')read(x[k],y[k])
    else{
     if(typeof x[k]!==typeof y[k]||typeof x[k]==='number'&&!Number.isFinite(x[k]))throw Error('type')
     y[k]=x[k]
    }
   }
 }
 read(obj,s)
 for(const [key,list] of Object.entries({slot:[0,1],rate:['1','.5','.25','.1'],clip:Object.keys(clips),side:['left','right'],digit:['0','1','2','3','4'],layer:['full','arms','gun'],look:['body','drop','orbit','fps','front','side','rear','left','right','detail'],light:['studio','sun','paper','night']}))if(!list.includes(s[key]))throw Error(key)
 check(s.lens,16,74);check(s.force,0,120);check(s.tick,0,888);check(s.mag,0,100);check(s.slide,0,100)
 check(s.cam.elev,-1.56,1.56);check(s.cam.range,.085,s.look==='body'?9:4);s.cam.pan.forEach(x=>check(x,-3,3))
 for(const [k,[,lo,hi]] of Object.entries(controlMap))check(s.settings[k],lo,hi)
 for(const h of [s.left,s.right]){
   if(!Object.hasOwn(gripOptions,h.grip))throw Error('grip')
   for(const f of h.offsets)f.forEach((x,i)=>check(x,i===3?-30:-80,i===3?30:80))
   check(h.ik,0,100);check(h.twist,-80,80);check(h.pole,-45,70)
 }
 if(![s.fabric,s.accent].every(c=>/^#[a-f0-9]{6}$/i.test(c)))throw Error('color')
 return s
}
