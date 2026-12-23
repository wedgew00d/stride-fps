import * as T from 'three'
import {createBodyRig} from '../model/body.mjs'
import {inspectionFloor} from './floor.mjs'
import {V,D} from '../model/shapes.mjs'
import {sat} from '../model/interaction.mjs'
import {PROFILES} from '../kit/index.mjs'
import {tape,bare,frames,clips} from './clips.mjs'
import {background,targetsOverlay,ledgeGuide} from './viewport.mjs'
import {panel,initial,handEdit,controlMap,decode} from './panel.mjs'
export function createStudio({renderer,weapon:m,audio,pilotPreview,volume=()=>.38,legacy,legacyHands,onExit}){
 const root=panel(),$=k=>root.querySelector('#s-'+k),stage=$('stage')
 const cam=new T.PerspectiveCamera(32,1,.006,15),worldCam=new T.PerspectiveCamera()
 let figure,floor
 const canvas=renderer.domElement,sky=background(()=>{pending=true}),overlay=targetsOverlay(m.scene),fixture=ledgeGuide(m.scene,m.surfaces)
 let s=initial(),data=[],playing=true,active=false,old=false,pending=true,lastSize='',oldHands
 let audible=false,anchors=[]
 const words={shot:'発砲',magOut:'抜き取り',pouch:'弾倉交換',magIn:'装填',rack:'復座',release:'ロック解除',swap:'収納',equip:'抜き上げ',reload:'握り替え',raise:'ADS',lower:'腰だめ',strike:'打撃',ready:'待機',melee:'近接'}
 function silence(){audio?.stop()}
 function sound(on){
   audible=on
   silence()
   if(on){audio?.start();audio?.update(volume(),false,true);s.tick=0;playing=true}
   else audio?.update(0,false,false)
   sync()
 }
 function voice(frame){
   if(!audible)return
   for(const e of frame.handling.cues){
     if(!(e.type==='shot'?s.report:s.foley))continue
     if(s.baseline||old){
       audio?.original(e.type==='shot'&&e.slot?'pistol':e.type==='release'?'rack':e.type)
     }else audio?.cue(e,Number(s.rate))
   }
 }
 function go(dir){
   if(!anchors.length)return
   const n=dir>0?anchors.find(a=>a.i>Math.round(s.tick))||anchors[0]:
    anchors.filter(a=>a.i<Math.round(s.tick)).at(-1)||anchors.at(-1)
   scrub(n.i)
 }
 const all=(q,fn)=>root.querySelectorAll(q).forEach(fn)
 const click=(k,f)=>$(k).onclick=f
 const mark=(k,v)=>all('[data-'+k+']',b=>b.classList.toggle('sel',String(v)===b.dataset[k]))
 const value=(k,v,u='')=>{
   $(k).value=v
   if($(k+'N'))$(k+'N').textContent=v+u
 }
 const eventTick=name=>data.findIndex(o=>o.events.includes(name))
 function motion(reset=true){
   silence();anchors=[]
   const phase=s.tick/(data.length-1||1)
   data=tape(s.clip,s.slot)
   if(reset)s.tick=0
   else s.tick=sat(phase)*(data.length-1)
   $('seek').max=data.length-1
   $('markers').replaceChildren()
   if(s.clip==='reload'){
     const exchange=document.createElement('i')
     const mid=Math.round((eventTick('magIn')+eventTick('magOut'))*.5)
     exchange.style.left=100*mid/(data.length-1)+'%'
     exchange.title='Exchange • '+mid;exchange.className='exchange'
     $('markers').append(exchange)
   }
   data.forEach(({events,handling},i)=>{
     if(handling.cues.length)events=handling.cues.map(e=>e.type)
     if(!events.length)return
     anchors.push({i,label:words[events[0]]||events[0]})
     const mark=document.createElement('i');mark.style.left=100*i/(data.length-1)+'%'
     mark.title=events.join(', ')+' • '+i;mark.className=events.includes('magIn')?'load':events.includes('shot')?'':'key'
     $('markers').append(mark)
   })
 }
 function look(name){
   s.look=name;old=false
   const [y,e,r]=({body:[2.34,.142,4],drop:[0,0,1],orbit:[-1.30,.31,1.18],fps:[0,0,1],front:[Math.PI,.025,1.22],side:[-Math.PI/2,0,1.08],rear:[0,.045,1.26],left:[-1.26,.26,.31],right:[1.44,.13,.33],detail:[-1.14,.31,s.slot?.49:.88]})[name]
   s.cam={yaw:y,elev:e,range:r,pan:[0,0,0]}
   if(name==='body'){s.layer='full';s.lens=32}
   if(name==='orbit'&&s.clip==='sticks'&&pilotPreview)Object.assign(s.cam,{yaw:-2.59,elev:.38})
   if(['left','right'].includes(name)){s.side=name;if(s.layer==='gun')s.layer='full'}
   if(name==='detail'){s.layer='gun';if(bare.includes(s.clip)||['mantle','ladder'].includes(s.clip)){s.clip='idle';motion()}}
   if((name==='drop'||name==='fps')&&s.layer==='gun')s.layer='full'
   sync()
 }
 function sync(){
   pending=true
   mark('rev',old?-1:s.baseline?0:s.legacyElbow?1:2);mark('pick',s.clip)
   $('listen').textContent=audible?'SE オン':'▶ 音ありで再生'
   $('listen').classList.toggle('sel',audible)
   $('listen').setAttribute('aria-pressed',audible)
   for(const k of ['fx','report','foley']){$(k).classList.toggle('sel',s[k]);$(k).setAttribute('aria-pressed',s[k])}
   $('force').disabled=old||s.baseline
   value('force',s.force,'%')
   mark('slot',data[Math.round(s.tick)]?.state.slot??s.slot);mark('look',s.look);mark('layer',s.layer)
   for(const k of ['clip','rate','light','digit','side','fabric','accent'])value(k,s[k])
   for(const k of ['bones','tips','targets','manual','wire'])$(k).checked=s[k]
   const h=s[s.side]
   value('grip',h.grip);value('lens',s.lens,'°')
   for(const k of ['mag','slide'])value(k,s[k],'%')
   for(const k of ['twist','pole','ik'])value(k,h[k],k==='ik'?'%':'°')
   h.offsets[s.digit].forEach((n,i)=>value('joint'+i,n,'°'))
   for(const [k,def] of Object.entries(controlMap))value(k,s.settings[k],def[3])
   $('compare').classList.toggle('sel',old)
   $('compare').textContent=old?'戻す　'+(s.baseline?'v0.4.4':s.legacyElbow?'v0.5.0':'v0.7.2'):'新旧比較　v0.3.0'
   $('compare').disabled=!legacy||bare.includes(s.clip)
   $('play').textContent=playing?'Ⅱ':'▶'
   $('guide').textContent=s.look==='drop'?'C-T　／　L 左腕比較　・　Q 武器　・　R 装填':s.look==='fps'?'主観カメラ　／　L で左腕を比較':navigator.maxTouchPoints?'ドラッグで回転　／　2本指で拡大・移動':'左ドラッグで回転　／　右ドラッグでパン　／　ホイールでズーム'
   if(s.look==='body')$('guide').textContent='ドラッグで回転　／　Space で停止　／　← → でコマ送り'
   if(s.clip==='sticks'&&pilotPreview&&['drop','fps'].includes(s.look))$('guide').textContent='操縦視点　／　外部・左手・右手で握りを確認'
   Object.assign(m.settings,s.settings)
   m.surfaces.setAccent(s.accent);m.surfaces.setCloth(s.fabric)
   m.surfaces.mat.wireframe=s.wire
   for(const k of ['left','right'])m.arms[k].roll=s[k].twist*D
 }
 function scrub(t){silence();s.tick=sat(t,0,data.length-1);playing=false;sync()}
 function selectClip(name){
   s.clip=name;old=false;s.manual=false
   if(name==='stow'&&s.look==='drop'){s.layer='full';look('fps')}
   if((bare.includes(name)||['ladder','mantle'].includes(name))&&s.layer==='gun'){s.layer='full';look('orbit')}
   motion();playing=true;sync()
 }
 function selectSlot(n){
   const passed=s.clip==='drill'&&s.tick>=eventTick('equip')
   s.slot=passed?1-n:n;s.manual=false
   if(bare.includes(s.clip)&&s.clip!=='stow'){s.clip='idle';s.layer='full'}
   motion(false)
   if(s.look==='detail')look('detail')
   sync()
 }
 function compare(){
   if(!legacy||bare.includes(s.clip))return
   if(s.look!=='fps')look('fps')
   silence();old=!old;s.layer='full';sync()
 }
 function hide(){
   const h=root.classList.toggle('cinema')
   $('show').hidden=!h;pending=true
 }
 function restore(text){
   const next=decode(text)
   s=next;old=false
   const frame=s.tick;motion();scrub(frame)
 }
 function close(){
   silence();audible=false;audio?.update(0,false,false);active=false;playing=false;old=false;root.hidden=true
   document.body.classList.remove('inspecting')
   figure?.root.removeFromParent();floor?.root.removeFromParent()
   m.surfaces.mat.wireframe=false;overlay(m,{});fixture(null)
   for(const k of ['left','right'])m.arms[k].roll=0
   m.reset();m.camera.near=.009;m.camera.far=8
   canvas.removeAttribute('style');onExit?.()
 }
 function aim(o,aspect){
   if(s.look==='drop'||s.look==='fps')return m.camera
   cam.fov=s.lens;cam.aspect=aspect;cam.updateProjectionMatrix()
   const a=s.cam,hand=({left:m.arms.left,right:m.arms.right})[s.look]
   cam.up.set(0,1,0)
   if(s.look==='body'){
     const p=o.body,view=worldCam.quaternion.clone().invert()
     const center=V(p.x,p.y+.932-.18*p.low-.235*p.glide,p.z-.086-.11*p.glide).applyMatrix4(worldCam.matrixWorldInverse).add(V(...a.pan))
     const range=a.range*Math.max(1,.72/aspect)
     cam.position.set(Math.sin(a.yaw)*Math.cos(a.elev),Math.sin(a.elev),Math.cos(a.yaw)*Math.cos(a.elev)).applyQuaternion(view).multiplyScalar(range).add(center)
     cam.up.applyQuaternion(view);cam.lookAt(center);cam.updateMatrixWorld();return cam
   }
   let center=V(0,-.235,-.324)
   if(hand)center=hand.hand.root.localToWorld(V(0,0,-.058))
   else if(s.layer==='gun'){
     center=m.gun.root.localToWorld(V(0,o.state.slot?-.051:-.038,o.state.slot?-.077:-.139))
   }else if(o.plan)center=V(0,-.144,-.134)
   else if(s.clip==='sticks'&&pilotPreview)center=V(0,-.357,-.164)
   else if(['open','grab','fist','sticks'].includes(s.clip))center=V(0,-.247,-.185)
   const zoom=Math.max(1,(hand||s.look==='front'||s.look==='rear'?.96:1.54)/aspect)
   center.add(V(...a.pan))
   const r=a.range*zoom*(s.clip==='sticks'&&pilotPreview&&!hand?1.55:1)
   cam.position.copy(center).add(V(Math.sin(a.yaw)*Math.cos(a.elev),Math.sin(a.elev),Math.cos(a.yaw)*Math.cos(a.elev)).multiplyScalar(r))
   cam.lookAt(center);cam.updateMatrixWorld();return cam
 }
 function render(){
   if(!active)return
   pending=false
   const {width,height,left,top}=stage.getBoundingClientRect()
   if(!width||!height)return
   const aspect=width/height
   const factor=Math.min(devicePixelRatio,Math.sqrt(2560000/(width*height)))
   const shape=[width,height,left,top,factor].join(',')
   if(shape!==lastSize||canvas.width!==Math.floor(width*factor)){
    Object.assign(canvas.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px',right:'auto',bottom:'auto'})
    renderer.setSize(Math.floor(width*factor),Math.floor(height*factor),false);lastSize=shape
   }
   const tick=Math.round(s.tick),o=data[tick],a=o.state
   worldCam.position.set(o.eye.x,o.eye.y,o.eye.z)
   worldCam.rotation.set(o.eye.pitch,-o.eye.yaw,o.eye.roll,'YXZ')
   worldCam.aspect=aspect;worldCam.fov=o.eye.fov;worldCam.updateProjectionMatrix();worldCam.updateMatrixWorld()
   const edit={}
   for(const k of ['left','right']){
     const h=s[k]
     edit[k]={grip:h.grip==='auto'?null:h.grip,weight:h.ik*.01,pole:V((k==='left'?-1:1)*Math.tan(h.pole*D),-1,.22),offsets:h.offsets}
   }
   const presentation=s.look==='drop'
   const pilot=o.kind==='sticks'&&pilotPreview?pilotPreview(worldCam,tick,data.length-1,presentation||s.look==='fps'):null
   const day=presentation&&s.light==='studio'
   m.illuminate(day?'deck':s.light,day?V(-2,2.6,-2.7):undefined);m.scene.environmentRotation.set(0,day?-.49:0,0)
   m.camera.near=.009;m.camera.far=8
   const full=s.look==='body'&&s.layer==='full'
   let joints
   if(full){
     figure??=createBodyRig({surfaces:m.surfaces})
     floor??=inspectionFloor()
     m.scene.add(figure.root,floor.root)
     figure.pose(o.body,{inverse:worldCam.matrixWorldInverse,includeSeat:!!pilot})
     floor.pose(figure,o,worldCam,!!pilot)
     joints=figure.joints()
   }else{figure?.root.removeFromParent();floor?.root.removeFromParent()}
   // V is a first-person presentation. Full-body inspection keeps its original shoulder anchors.
   const stowing=s.look==='fps'&&o.stow!==undefined
   m.pose({...o,joints,lower:stowing?o.stow:0,v:stowing?{...o.v,climbing:0}:o.v,kind:pilot?'relax':stowing?'armed':o.kind,contact:pilot?.contact,aspect,edit,presentation,fps:s.look==='fps',baseline:s.baseline,legacyElbow:s.legacyElbow,recoil:s.force*.01,vfx:s.fx,manual:s.manual?{mag:s.mag*.01,slide:s.slide*.01}:undefined,worldCamera:worldCam})
   m.arms.root.visible=s.layer!=='gun'
   if(s.layer==='arms')m.gun.root.visible=m.flash.group.visible=m.flash.sprite.visible=false,m.flash.light.intensity=0
   overlay(m,s,full?figure:null);fixture(o.plan,worldCam)
   const camera=aim(o,aspect)
   m.flash.sprite.quaternion.copy(camera.quaternion)
   renderer.clear();sky(renderer,aspect,day?2:s.light==='paper'?1:s.light==='night'?-1:0)
   if(old){
     const original=legacy()
     original.reset()
     if(o.plan&&legacyHands){oldHands??=legacyHands();oldHands(renderer,worldCam,o.s,PROFILES.FLOW)}
     original.draw(renderer,o.s,o.v,o.eye,0,aspect,o.time,.7,a,{...o,fov:m.camera.fov})
   }else if(pilot){
     m.scene.add(pilot.mount)
     try{renderer.render(m.scene,camera)}finally{m.scene.remove(pilot.mount)}
   }else renderer.render(m.scene,camera)
   $('model').textContent=o.plan?'TRAVERSE':o.kind==='sticks'?'FLIGHT CONTROL':o.kind!=='armed'||s.layer==='arms'?'AX-04':a.slot?'VX-9':'SR-17'
   $('caption').textContent=old?'LEGACY   /   v0.3.0':presentation?'C-T   /   DROP     •     v0.7.2':'FIRST-PERSON   /   v0.7.2'
   $('badge').textContent=old?'03    LEGACY':s.look==='fps'?'FPS':s.look==='left'?'L  /  HAND':s.look==='right'?'R  /  HAND':s.look==='detail'?'WEAPON':presentation?'ORBIT   /   AURORA':'ORBIT'
   if(pilot)$('caption').textContent='PILOT   /   '+(tick<78?'GRIP':tick<=data.length-62?'HOLD':'RELEASE')+'    •    v0.7.2'
   if(stowing)$('caption').textContent=(a.slot?'VX-9':'SR-17')+'    /    V　'+(o.stow===0?'構え':o.stow===1?'収納中':tick<113?'下げる':'上げる')+'    •    v0.7.2'
   $('reticle').hidden=s.look!=='fps'||!!o.plan||!!pilot||stowing&&o.stow>.45
   const mm=o=>Math.round(o.state.error*1000)
   $('stats').textContent=old?'':(s.layer==='gun'?'':('IK　L '+mm(m.arms.left)+'　R '+mm(m.arms.right)+' mm'))
   if(s.clip==='reload'&&!old&&!s.manual){
     const start=eventTick('magOut'),end=eventTick('magIn'),u=(tick-start)/(end-start)
     const phase=u<0?'握り替え':u<.34?'引き抜き':u<.64?'交換':u<1?'差し込み':tick<eventTick('rack')?'装填':'構えに戻る'
     $('caption').textContent='RELOAD    /    '+phase+'    •    v0.7.2'
   }
   if(full){
     $('badge').textContent='FULL BODY'
     $('caption').textContent='AX-04    /    '+clips[s.clip][0]+'    •    v0.7.2'
     $('stats').textContent=pilot?'SEAT   '+Math.round(100*o.body.seat)+' %':'L   '+(o.body.feet[0].planted?'LOCK':'—')+'     R   '+(o.body.feet[1].planted?'LOCK':'—')
   }
   mark('slot',a.slot)
   const now=anchors.filter(a=>a.i<=tick).at(-1)
   $('earlier').disabled=$('later').disabled=!anchors.length
   $('note').textContent=now?now.label+'   /   T '+String(now.i).padStart(3,'0'):'—   READY   —'
   $('count').textContent=bare.includes(s.clip)?'AX-04':(a.slot?'VX-9  ':'SR-17  ')+String(a.ammo[a.slot]).padStart(2,'0')
   if(s.clip==='drill'||s.clip==='empty'){
     const status=words[a.action]||'READY'
     if(!old)$('caption').textContent=(s.clip==='drill'?'DRILL':'EMPTY')+'    /    '+(now?now.label:status)+'    •    v0.7.2'
   }
   if((s.baseline||s.legacyElbow)&&!old)$('caption').textContent=$('caption').textContent.replace('v0.7.2',s.baseline?'v0.4.4':'v0.5.0')
   $('seek').value=tick
   $('seek').style.setProperty('--at',100*tick/(data.length-1)+'%')
   $('frame').textContent=(tick/120).toFixed(3)+' s　/　'+String(tick).padStart(3,0)+' T'
 }
 function update(dt){
   if(!active)return
   if(playing){
     const n=data.length-1,prev=s.tick,to=prev+dt*120*Number(s.rate)
     if(audible)for(let i=Math.floor(prev)+1;i<=Math.floor(to);i++)voice(data[i%n])
     s.tick=to%n;pending=true
   }
   if(pending){render();return true}
   return false
 }
 const resize=new ResizeObserver(()=>pending=true);resize.observe(stage)
 const touches=new Map()
 const coords=()=>{
  const [p,q]=touches.values()
  return !p?null:q?{x:(p.x+q.x)/2,y:(p.y+q.y)/2,d:Math.hypot(p.x-q.x,p.y-q.y),pan:true}:p
 }
 const zoom=f=>{s.cam.range=sat(s.cam.range*f,.085,s.look==='body'?9:4);pending=true}
 stage.onpointerdown=e=>{
   if(e.target.closest('button')||s.look==='fps'||s.look==='drop')return
   stage.setPointerCapture(e.pointerId)
   touches.set(e.pointerId,{x:e.clientX,y:e.clientY,pan:e.button!==0||e.shiftKey})
 }
 stage.onpointermove=e=>{
   const t=touches.get(e.pointerId);if(!t)return
   const from={...coords()};t.x=e.clientX;t.y=e.clientY
   const to=coords(),x=to.x-from.x,y=to.y-from.y
   if(to.pan){
    if(to.d&&from.d)zoom(from.d/to.d)
    const delta=V(-x,y,0).multiplyScalar(2*s.cam.range*Math.tan(cam.fov*D/2)/stage.clientHeight).applyQuaternion(cam.quaternion)
    s.cam.pan=s.cam.pan.map((a,i)=>sat(a+delta.getComponent(i),-3,3))
   }else{
    s.cam.yaw-=x*.008;s.cam.elev=sat(s.cam.elev+y*.008,-1.55,1.55)
   }
   pending=true
 }
 stage.onlostpointercapture=stage.onpointercancel=stage.onpointerup=e=>touches.delete(e.pointerId)
 stage.oncontextmenu=e=>e.preventDefault()
 stage.onwheel=e=>{e.preventDefault();if(s.look!=='fps'&&s.look!=='drop')zoom(Math.exp(sat(e.deltaY,-200,200)*.0012))}
 click('listen',()=>sound(!audible))
 click('earlier',()=>go(-1));click('later',()=>go(1))
 for(const k of ['fx','report','foley'])click(k,()=>{s[k]=!s[k];silence();sync()})
 $('force').oninput=()=>{s.force=+$('force').value;sync()}
 all('[data-pick]',b=>b.onclick=()=>{s.layer='full';selectClip(b.dataset.pick);root.classList.remove('drawer')})
 function changeVersion(revision){silence();old=false;s.baseline=revision===0;s.legacyElbow=revision===1;sync()}
 all('[data-rev]',b=>b.onclick=()=>changeVersion(Number(b.dataset.rev)))
 all('[data-look]',b=>b.onclick=()=>look(b.dataset.look))
 all('[data-slot]',b=>b.onclick=()=>selectSlot(+b.dataset.slot))
 all('[data-layer]',b=>b.onclick=()=>{
   old=false;s.layer=b.dataset.layer
   if(s.layer==='gun')look('detail')
   else if(s.look==='detail'||s.look==='body'&&s.layer!=='full')look('orbit')
   sync()
 })
 all('[data-color]',b=>b.onclick=()=>{s.accent=b.dataset.color;sync()})
 for(const k of ['digit','side','light','rate','accent','fabric'])$(k).oninput=e=>{if(k==='rate')silence();s[k]=e.target.value;sync()}
 for(const k of ['bones','wire','targets','tips','manual'])$(k).onchange=e=>{s[k]=e.target.checked;old=false;sync()}
 for(const k of ['mag','slide','lens',...Object.keys(controlMap),'joint0','joint1','joint2','joint3','ik','pole','twist']){
   $(k).oninput=e=>{
     const v=+e.target.value
     if(k.startsWith('joint'))s[s.side].offsets[s.digit][+k.slice(-1)]=v
     else if(['ik','twist','pole'].includes(k))s[s.side][k]=v
     else if(k in controlMap)s.settings[k]=v
     else {s[k]=v;if(k!=='lens')s.manual=true}
     old=false;sync()
   }
 }
 $('grip').onchange=e=>{s[s.side].grip=e.target.value;old=false;sync()}
 function inspectReload(phase){
   if(s.layer!=='full')s.layer='full'
   if(s.look==='detail')look('drop')
   selectClip('reload')
   if(phase!==undefined){
     const start=eventTick('magOut'),end=eventTick('magIn')
     scrub(Math.round(start+(end-start)*phase))
   }
   root.classList.remove('drawer')
 }
 click('gripView',()=>{
   s.layer='full';selectClip('idle');look('left');scrub(0)
   if(s.slot)Object.assign(s.cam,{yaw:-1.62,elev:.19,range:.39,pan:[.022,0,-.016]})
   root.classList.remove('drawer')
 })
 click('replay',()=>inspectReload())
 click('out',()=>inspectReload(.185));click('low',()=>inspectReload(.5));click('insert',()=>inspectReload(.807))
 $('clip').onchange=e=>{selectClip(e.target.value);e.target.blur()}
 $('seek').oninput=e=>scrub(+e.target.value)
 click('resetHand',()=>{s[s.side]=handEdit();sync()})
 click('play',()=>{playing=!playing;if(!playing)silence();sync()})
 click('prev',()=>scrub(Math.round(s.tick)-2));click('next',()=>scrub(Math.round(s.tick)+2))
 click('leave',close);click('home',()=>look(s.look));click('compare',compare);click('hide',hide);click('show',hide)
 click('drawer',()=>root.classList.toggle('drawer'))
 click('reset',()=>{s=initial();playing=true;old=false;motion();sync()})
 click('export',()=>{
  const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(s,null,2)],{type:'application/json'}))
  a.href=url;a.download='Stride-v072-'+s.clip+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
 })
 click('import',()=>$('file').click())
 $('file').onchange=async e=>{
   try{
    const file=e.target.files[0];if(!file||file.size>65536)throw Error()
    restore(await file.text());$('msg').textContent='復元しました'
   }catch{$('msg').textContent='v0.4.0〜v0.7.2 のポーズ JSON を確認してください'}
   e.target.value=''
 }
 const api={get audible(){return audible},get active(){return active},get state(){return s},get figure(){return figure},get frame(){return data[Math.round(s.tick)]},get old(){return old},
   open(slot=0){
    root.hidden=false;root.classList.remove('cinema','drawer');$('show').hidden=true;lastSize=''
    document.body.classList.add('inspecting');active=true;old=false
    if(!data.length){s.slot=slot;s.clip='idle';motion();Object.assign(s.settings,m.settings);look('body')}
    sync();render()
   },key(e){
    const key=e.code
    if(e.target.tagName==='SELECT'&&['Space','ArrowLeft','ArrowRight'].includes(key))return
    const action={KeyV:()=>sound(!audible),KeyJ:()=>go(-1),KeyK:()=>go(1),KeyL:()=>changeVersion(s.legacyElbow?2:1),KeyG:()=>changeVersion(s.baseline?2:0),KeyM:close,Escape:close,KeyH:hide,KeyQ:()=>selectSlot(1-data[Math.round(s.tick)].state.slot),KeyR:()=>inspectReload(),KeyT:()=>look('drop'),KeyN:compare,Space:()=>$('play').click(),
      ArrowLeft:()=>scrub(Math.round(s.tick)-(e.shiftKey?1:2)),ArrowRight:()=>scrub(Math.round(s.tick)+(e.shiftKey?1:2))}
    if(action[key]){e.preventDefault();if(!e.repeat||key.startsWith('Arrow'))action[key]()}
   },update,close,render,look,scrub,selectClip,selectSlot,restore,compare,cam,sync}
 return api
}
