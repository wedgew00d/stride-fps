import * as T from 'three'
import {V,D} from '../model/shapes.mjs'
import {sat} from '../model/interaction.mjs'
import {PROFILES} from '../kit/index.mjs'
import {tape,bare,frames,clips} from './clips.mjs'
import {background,targetsOverlay,ledgeGuide} from './viewport.mjs'
import {panel,initial,handEdit,controlMap,decode} from './panel.mjs'
export function createStudio({renderer,weapon:m,legacy,legacyHands,onExit}){
 const root=panel(),$=k=>root.querySelector('#s-'+k),stage=$('stage')
 const cam=new T.PerspectiveCamera(32,1,.006,15),worldCam=new T.PerspectiveCamera()
 const canvas=renderer.domElement,sky=background(()=>{pending=true}),overlay=targetsOverlay(m.scene),fixture=ledgeGuide(m.scene,m.surfaces)
 let s=initial(),data=[],playing=true,active=false,old=false,pending=true,lastSize='',oldHands
 const all=(q,fn)=>root.querySelectorAll(q).forEach(fn)
 const click=(k,f)=>$(k).onclick=f
 const mark=(k,v)=>all('[data-'+k+']',b=>b.classList.toggle('sel',String(v)===b.dataset[k]))
 const value=(k,v,u='')=>{
   $(k).value=v
   if($(k+'N'))$(k+'N').textContent=v+u
 }
 const eventTick=name=>data.findIndex(o=>o.events.includes(name))
 function motion(reset=true){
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
   data.forEach(({events},i)=>{
     if(!events.length)return
     const mark=document.createElement('i');mark.style.left=100*i/(data.length-1)+'%'
     mark.title=events.join(', ')+' • '+i;mark.className=events.includes('magIn')?'load':''
     $('markers').append(mark)
   })
 }
 function look(name){
   s.look=name;old=false
   const [y,e,r]=({drop:[0,0,1],orbit:[-1.30,.31,1.18],fps:[0,0,1],front:[Math.PI,.025,1.22],side:[-Math.PI/2,0,1.08],rear:[0,.045,1.26],left:[-1.26,.26,.31],right:[1.44,.13,.33],detail:[-1.14,.31,s.slot?.49:.88]})[name]
   s.cam={yaw:y,elev:e,range:r,pan:[0,0,0]}
   if(['left','right'].includes(name)){s.side=name;if(s.layer==='gun')s.layer='full'}
   if(name==='detail'){s.layer='gun';if(bare.includes(s.clip)||['mantle','ladder'].includes(s.clip)){s.clip='idle';motion()}}
   if((name==='drop'||name==='fps')&&s.layer==='gun')s.layer='full'
   sync()
 }
 function sync(){
   pending=true
   mark('slot',s.slot);mark('look',s.look);mark('layer',s.layer)
   for(const k of ['clip','rate','light','digit','side','fabric','accent'])value(k,s[k])
   for(const k of ['bones','tips','targets','manual','wire'])$(k).checked=s[k]
   const h=s[s.side]
   value('grip',h.grip);value('lens',s.lens,'°')
   for(const k of ['mag','slide'])value(k,s[k],'%')
   for(const k of ['twist','pole','ik'])value(k,h[k],k==='ik'?'%':'°')
   h.offsets[s.digit].forEach((n,i)=>value('joint'+i,n,'°'))
   for(const [k,def] of Object.entries(controlMap))value(k,s.settings[k],def[3])
   $('compare').classList.toggle('sel',old)
   $('compare').textContent=old?'戻す　v0.4.4':'新旧比較　v0.3.0'
   $('compare').disabled=!legacy||bare.includes(s.clip)
   $('play').textContent=playing?'Ⅱ':'▶'
   $('guide').textContent=s.look==='drop'?'C-T　／　H 全画面　・　Q 武器　・　R 装填':s.look==='fps'?'主観カメラ　／　N で新旧比較':navigator.maxTouchPoints?'ドラッグで回転　／　2本指で拡大・移動':'左ドラッグで回転　／　右ドラッグでパン　／　ホイールでズーム'
   Object.assign(m.settings,s.settings)
   m.surfaces.setAccent(s.accent);m.surfaces.setCloth(s.fabric)
   m.surfaces.mat.wireframe=s.wire
   for(const k of ['left','right'])m.arms[k].roll=s[k].twist*D
 }
 function scrub(t){s.tick=sat(t,0,data.length-1);playing=false;sync()}
 function selectClip(name){
   s.clip=name;old=false;s.manual=false
   if((bare.includes(name)||['ladder','mantle'].includes(name))&&s.layer==='gun'){s.layer='full';look('orbit')}
   motion();playing=true;sync()
 }
 function selectSlot(n){
   s.slot=n;s.manual=false
   if(bare.includes(s.clip)){s.clip='idle';s.layer='full'}
   motion(false)
   if(s.look==='detail')look('detail')
   sync()
 }
 function compare(){
   if(!legacy||bare.includes(s.clip))return
   if(s.look!=='fps')look('fps')
   old=!old;s.layer='full';sync()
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
   active=false;playing=false;old=false;root.hidden=true
   document.body.classList.remove('inspecting')
   m.surfaces.mat.wireframe=false;overlay(m,{});fixture(null)
   for(const k of ['left','right'])m.arms[k].roll=0
   m.reset();m.camera.near=.009;m.camera.far=8
   canvas.removeAttribute('style');onExit?.()
 }
 function aim(o,aspect){
   if(s.look==='drop'||s.look==='fps')return m.camera
   cam.fov=s.lens;cam.aspect=aspect;cam.updateProjectionMatrix()
   const a=s.cam,hand=({left:m.arms.left,right:m.arms.right})[s.look]
   let center=V(0,-.235,-.324)
   if(hand)center=hand.hand.root.localToWorld(V(0,0,-.058))
   else if(s.layer==='gun'){
     center=m.gun.root.localToWorld(V(0,s.slot?-.051:-.038,s.slot?-.077:-.139))
   }else if(o.plan)center=V(0,-.144,-.134)
   else if(['open','grab','fist','sticks'].includes(s.clip))center=V(0,-.247,-.185)
   const zoom=Math.max(1,(hand||s.look==='front'||s.look==='rear'?.96:1.54)/aspect)
   center.add(V(...a.pan))
   const r=a.range*zoom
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
   const day=presentation&&s.light==='studio'
   m.illuminate(day?'deck':s.light,day?V(-2,2.6,-2.7):undefined);m.scene.environmentRotation.set(0,day?-.49:0,0)
   m.camera.near=.009;m.camera.far=8
   m.pose({...o,aspect,edit,presentation,manual:s.manual?{mag:s.mag*.01,slide:s.slide*.01}:undefined,worldCamera:worldCam})
   m.arms.root.visible=s.layer!=='gun'
   if(s.layer==='arms')m.gun.root.visible=m.flash.sprite.visible=m.flash.light.visible=false
   overlay(m,s);fixture(o.plan,worldCam)
   const camera=aim(o,aspect)
   m.flash.sprite.quaternion.copy(camera.quaternion)
   renderer.clear();sky(renderer,aspect,day?2:s.light==='paper'?1:s.light==='night'?-1:0)
   if(old){
     const original=legacy()
     original.reset()
     if(o.plan&&legacyHands){oldHands??=legacyHands();oldHands(renderer,worldCam,o.s,PROFILES.FLOW)}
     original.draw(renderer,o.s,o.v,o.eye,0,aspect,o.time,.7,a,{...o,fov:m.camera.fov})
   }else renderer.render(m.scene,camera)
   $('model').textContent=o.plan?'TRAVERSE':o.kind==='sticks'?'FLIGHT CONTROL':o.kind!=='armed'||s.layer==='arms'?'AX-04':a.slot?'VX-9':'SR-17'
   $('caption').textContent=old?'LEGACY   /   v0.3.0':presentation?'C-T   /   DROP     •     v0.4.4':'FIRST-PERSON   /   v0.4.4'
   $('badge').textContent=old?'03    LEGACY':s.look==='fps'?'FPS':s.look==='left'?'L  /  HAND':s.look==='right'?'R  /  HAND':s.look==='detail'?'WEAPON':presentation?'ORBIT   /   AURORA':'ORBIT'
   $('reticle').hidden=s.look!=='fps'||!!o.plan
   const mm=o=>Math.round(o.state.error*1000)
   $('stats').textContent=old?'':(s.layer==='gun'?'':('IK　L '+mm(m.arms.left)+'　R '+mm(m.arms.right)+' mm'))
   if(s.clip==='reload'&&!old&&!s.manual){
     const start=eventTick('magOut'),end=eventTick('magIn'),u=(tick-start)/(end-start)
     const phase=u<0?'握り替え':u<.34?'引き抜き':u<.64?'交換':u<1?'差し込み':tick<eventTick('rack')?'装填':'構えに戻る'
     $('caption').textContent='RELOAD    /    '+phase+'    •    v0.4.4'
   }
   $('seek').value=tick
   $('seek').style.setProperty('--at',100*tick/(data.length-1)+'%')
   $('frame').textContent=(tick/120).toFixed(3)+' s　/　'+String(tick).padStart(3,0)+' T'
 }
 function update(dt){
   if(!active)return
   if(playing){s.tick=(s.tick+dt*120*Number(s.rate))%(data.length-1);pending=true}
   if(pending)render()
 }
 const resize=new ResizeObserver(()=>pending=true);resize.observe(stage)
 const touches=new Map()
 const coords=()=>{
  const [p,q]=touches.values()
  return !p?null:q?{x:(p.x+q.x)/2,y:(p.y+q.y)/2,d:Math.hypot(p.x-q.x,p.y-q.y),pan:true}:p
 }
 const zoom=f=>{s.cam.range=sat(s.cam.range*f,.085,4);pending=true}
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
 all('[data-look]',b=>b.onclick=()=>look(b.dataset.look))
 all('[data-slot]',b=>b.onclick=()=>selectSlot(+b.dataset.slot))
 all('[data-layer]',b=>b.onclick=()=>{
   old=false;s.layer=b.dataset.layer
   if(s.layer==='gun')look('detail')
   else if(s.look==='detail')look('orbit')
   sync()
 })
 all('[data-color]',b=>b.onclick=()=>{s.accent=b.dataset.color;sync()})
 for(const k of ['digit','side','light','rate','accent','fabric'])$(k).oninput=e=>{s[k]=e.target.value;sync()}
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
 click('play',()=>{playing=!playing;sync()})
 click('prev',()=>scrub(Math.round(s.tick)-2));click('next',()=>scrub(Math.round(s.tick)+2))
 click('leave',close);click('home',()=>look(s.look));click('compare',compare);click('hide',hide);click('show',hide)
 click('drawer',()=>root.classList.toggle('drawer'))
 click('reset',()=>{s=initial();playing=true;old=false;motion();sync()})
 click('export',()=>{
  const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(s,null,2)],{type:'application/json'}))
  a.href=url;a.download='Stride-v044-'+s.clip+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
 })
 click('import',()=>$('file').click())
 $('file').onchange=async e=>{
   try{
    const file=e.target.files[0];if(!file||file.size>65536)throw Error()
    restore(await file.text());$('msg').textContent='復元しました'
   }catch{$('msg').textContent='v0.4.x のポーズ JSON を選んでください'}
   e.target.value=''
 }
 const api={get active(){return active},get state(){return s},get frame(){return data[Math.round(s.tick)]},get old(){return old},
   open(slot=0){
    root.hidden=false;root.classList.remove('cinema','drawer');$('show').hidden=true;lastSize=''
    document.body.classList.add('inspecting');active=true;old=false
    if(!data.length){s.slot=slot;motion();Object.assign(s.settings,m.settings)}
    sync();render()
   },key(e){
    const key=e.code
    if(e.target.tagName==='SELECT'&&['Space','ArrowLeft','ArrowRight'].includes(key))return
    const action={KeyM:close,Escape:close,KeyH:hide,KeyQ:()=>selectSlot(1-s.slot),KeyR:()=>inspectReload(),KeyT:()=>look('drop'),KeyN:compare,Space:()=>$('play').click(),
      ArrowLeft:()=>scrub(Math.round(s.tick)-(e.shiftKey?1:2)),ArrowRight:()=>scrub(Math.round(s.tick)+(e.shiftKey?1:2))}
    if(action[key]){e.preventDefault();if(!e.repeat||key.startsWith('Arrow'))action[key]()}
   },update,close,render,look,scrub,selectClip,selectSlot,restore,compare,cam,sync}
 return api
}
