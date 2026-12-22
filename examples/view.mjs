// Minimal executable browser host. esbuild bundles a local copy of Three and the controls.
import * as T from 'three'
import {createHumanFPS,flatWorld,createArsenal,STEP} from '../kit/index.mjs'
import {createViewmodel} from '../model/index.mjs'
import {createTorch} from './prop.mjs'
import {synth} from '../src/sound.mjs'
const world=flatWorld(),p=createHumanFPS(world,{name:'FLOW'}),gear=createArsenal()
const model=createViewmodel(),sound=synth(),r=new T.WebGLRenderer({antialias:true})
const torch=createTorch(model)
const scene=new T.Scene(),worldCamera=new T.PerspectiveCamera(60,1,.05,200)
scene.background=new T.Color(0x334554)
scene.add(new T.GridHelper(180,180,0xed792d,0x617585))
r.autoClear=false
document.body.append(r.domElement)
function resize(){
 worldCamera.aspect=innerWidth/innerHeight;r.setSize(innerWidth,innerHeight)
}
resize();addEventListener('resize',resize)
let mode='armed',aim=false,fire=false,held=new Set(),edge={}
onkeydown=e=>{
 sound.start()
 if(!e.repeat){
  if(e.code==='Digit1')mode='armed'
  if(e.code==='Digit2')mode='relax'
  if(e.code==='Digit3')mode='sticks'
  if(e.code==='Digit4')mode='torch'
  const name={Space:'jump',KeyC:'lowTap',KeyR:'reload',KeyQ:'swap',KeyF:'melee'}[e.code]
  if(name)edge[name]=true
 }
 held.add(e.code)
}
onkeyup=e=>held.delete(e.code)
onblur=()=>{edge={};fire=aim=false;held.clear();gear.clearInput()}
oncontextmenu=e=>e.preventDefault()
onpointerdown=e=>{
 if(e.button===2&&mode==='armed')aim=!aim
 if(e.button===0){fire=true;edge.shot=true}
 sound.start()
}
onpointerup=e=>{if(e.button===0)fire=false}
let last=performance.now(),clock=0
function run(now){
 const dt=Math.min(.125,(now-last)/1000);last=now;clock+=dt
 const cmd={...edge,forward:+held.has('KeyW')-held.has('KeyS'),right:+held.has('KeyD')-held.has('KeyA'),run:held.has('ShiftLeft'),aim:mode==='armed'&&aim&&gear.state.action==='ready',fire}
 edge={};gear.queue(cmd)
 p.update(cmd,dt,()=>{
   const events=gear.update(STEP,mode==='armed')
   for(const cue of model.drive(gear.state,events,p.body.aiming,mode==='armed',p.view,p.camera(worldCamera.aspect)))sound.cue(cue)
   if(events.some(e=>e.type==='melee'))sound.event('melee')
 })
 const aspect=worldCamera.aspect,eye=p.camera(aspect)
 worldCamera.position.set(eye.x,eye.y,eye.z);worldCamera.rotation.set(eye.pitch,-eye.yaw,eye.roll,'YXZ')
 worldCamera.fov=eye.fov;worldCamera.updateProjectionMatrix()
 r.clear();r.render(scene,worldCamera)
 if(mode!=='torch')torch(false)
 if(mode==='sticks'||mode==='torch'){
   model.pose({state:gear.state,aspect,v:p.view,eye,kind:mode==='torch'?'relax':mode,phase:clock%3/3})
   if(mode==='torch')torch(true,clock)
   r.clearDepth();r.render(model.scene,model.camera)
 }else model.draw(r,p.body,p.view,eye,dt,aspect,clock,.7,gear.state,worldCamera,world,p.tune.radius,mode)
 requestAnimationFrame(run)
}
requestAnimationFrame(run)
