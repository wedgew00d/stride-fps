import {stowTransform,moveAssembly} from './stow.mjs'
import * as T from 'three'
import {createHandling} from '../kit/handling.mjs'
import {V,node} from './shapes.mjs'
import {createSurfaces,lightTent} from './surfaces.mjs'
import {createArms} from './arms.mjs'
import {createRifle,createPistol,createSticks} from './weapons.mjs'
import {weaponPose,interactionPose} from './animation.mjs'
import {createFlash} from './vfx.mjs'
import {wallClearance,exposureAt,sat,blendTarget,recoveredHand,ease} from './interaction.mjs'
export const defaults=()=>({fov:50,x:0,y:0,z:0,pitch:0,yaw:0,roll:0,support:0})
export function viewFov(base,aspect,ads=0){return base-5*ads+Math.min(24,Math.max(0,1.36-aspect)*26)}
export function createViewmodel({settings=defaults(),surfaces=createSurfaces(),weapons=[createRifle,createPistol],handFactory,arms:withArms=true,lights=true}={}){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(46,1,.009,8)
 const arms=withArms?createArms(scene,surfaces,handFactory):null
 const guns=weapons.map(f=>f(scene,surfaces)),sticks=createSticks(scene,surfaces)
 const key=new T.DirectionalLight(0xffefd9,2.9),rim=new T.DirectionalLight(0xc7e4ff,2.62)
 const sky=new T.HemisphereLight(0xccdeff,0x97867d,1.61)
 if(lights){scene.add(key,rim,sky);scene.environment=lightTent()}
 const flash=createFlash(scene)
 function illuminate(profile='studio',sun,exposure=1){
   const dark=profile==='night',warm=profile==='sun',range=profile==='range'
   key.position.copy(sun||V(-2,3.6,2));rim.position.set(2,1,-2.4)
   key.color.set(dark?0x91c7ff:warm?0xffc08a:0xffedd8)
   rim.color.set(dark?0xff632c:warm?0xffd0a0:0xb4dfff)
   sky.color.set(dark?0x90caff:0xe4f0ff);sky.groundColor.set(warm?0xaf8979:0x91898a)
   sky.intensity=(dark?.91:1.54)*exposure
   key.intensity=(dark?1.68:range?2.52:3.12)*exposure
   rim.intensity=(dark?3.9:range?1.69:2.75)*exposure
   if(profile==='deck'){
     key.color.set(0xffdcc0);key.intensity=4.25
     sky.intensity=1.26;sky.color.set(0xcbdcfa)
     rim.position.set(1,3,1);rim.intensity=1.16
   }
   scene.environmentIntensity=(dark?.42:range?.95:.89)*exposure
 }
 const performance=createHandling(),lowerMatrix=new T.Matrix4()
 let lowered=false
 let handling=null,newShot=false
 let kick=0,glow=0,yaw,pitch,swayX=0,swayY=0,dist=1,bright=1
 const api={scene,camera,arms,guns,sticks,surfaces,flash,settings,illuminate,
 get handling(){return handling},
 drive(state,events,aim,enabled,v,eye){
   const fired=events.some(e=>e.type==='shot')
   handling=performance.advance(state,events,aim,enabled,fired&&v&&eye?{v:{...v},eye:{...eye}}:null)
   if(fired)newShot=true
   return handling.cues
 },
 reset(){handling=null;newShot=false;performance.reset();yaw=pitch=undefined;swayX=swayY=kick=glow=0;dist=bright=1},
 fire(){handling=null;kick=glow=1},
 pose(o){
   // World contact needs the range framing from the very first tick of the approach.
   if(o.presentation&&o.isTraverse)o={...o,presentation:false}
   const {state,eye,aspect,kind,plan}=o
   if(lowered&&arms){
     arms.root.position.set(0,0,0);arms.root.quaternion.identity();arms.root.scale.setScalar(1)
     arms.root.updateMatrixWorld(true)
   }
   lowered=!!o.lower
   if(lowered)stowTransform(lowerMatrix,o.lower,state.slot)
   // Settle the last subpixel of exponential ADS for both the pose and projection.
   // Never modify the fixed-tick state, targeting ray, aim assist or recoil.
   const v=o.v.ads>.9999&&o.v.ads<1?{...o.v,ads:1}:o.v
   const duration=plan?.duration||1
   const grasp=plan?ease(0,.072/duration,plan.fraction):0
   const recovery=ease(.11,.855,v.climbing)
   const equipped=(!kind||kind==='armed'||kind==='stow')&&guns.length
   const armed=equipped&&!plan&&kind!=='stow' 
   const gun=guns[state.slot]
   api.gun=gun
   const lens=viewFov(settings.fov-(o.presentation?(gun?.pistol?6:3)*(1-v.ads):0),aspect,v.ads)
   const contact=o.contact
   const fov=contact?T.MathUtils.lerp(lens,o.worldCamera.fov,contact.projection):plan&&o.worldCamera?T.MathUtils.lerp(lens,o.worldCamera.fov,grasp):lens
   camera.aspect=aspect;camera.fov=fov;camera.updateProjectionMatrix();camera.updateMatrixWorld()
   for(const w of guns)w.root.visible=!!armed&&w===gun&&contact?.stash!==1
   for(const stick of sticks)stick.visible=kind==='sticks'
   const poses=equipped&&(!plan||grasp<1)?weaponPose(gun,state,v,eye,{kick:0,motion:1,time:0,swayX:0,swayY:0,distance:1,...o,settings}):{}
   if(gun)gun.root.userData.ammo=state.ammo[state.slot]
   // Work in view space until both gripping targets are resolved. Transport the two
   // IK solutions and all weapon subassemblies together, including their contact AO.
   if(lowered){
     if(armed)moveAssembly(gun.root,lowerMatrix)
     if(arms)moveAssembly(arms.root,lowerMatrix)
   }
   if(arms){
     arms.root.visible=true
     for(const [i,side] of ['left','right'].entries()){
       const arm=arms[side],edit=o.edit?.[side]||{}
       let pose=poses[side]
       if(plan||!pose){
         const contact=interactionPose(kind||'relax',arm.side,o.phase||0,sticks,plan,o.worldCamera,o.radius)
         pose=pose?blendTarget(pose,contact,grasp):contact
       }
       if(!plan&&recovery)pose=blendTarget(pose,recoveredHand(arm.side),recovery)
       if(contact){
         pose=blendTarget(pose,contact[side],ease(.34,1,contact.stash))
         poses[side]=pose
       }
       if(edit.grip)pose.pose=edit.grip
       arm.solve(pose,{clavicle:o.joints?.[side],bodyPole:o.joints?.[side+'Pole'],offsets:edit.offsets,weight:edit.weight,pole:edit.pole,legacyElbow:o.legacyElbow||o.baseline})
       arm.hand.contact.getWorldPosition(surfaces.u.contacts.value[i])
     const ridge=surfaces.u.contactRidge?.value
     if(ridge){
       arm.hand.digits[2].joints[1].getWorldPosition(ridge[i])
       arm.hand.digits[0].tip.getWorldPosition(ridge[2+i])
     }
     }
   }
   api.targets=poses
   flash.update(gun,armed?o.glow||0:0,o.cam||camera,
     armed?{time:0,motion:1,swayX:0,swayY:0,...o,settings,v}:null,guns)
   return api
 },
 draw(renderer,s,v,eye,dt,aspect,time,motion,state,worldCamera,world,radius,kind,contact=null,beforeWorld=null,lower=0){
   const dx=s.yaw-(yaw??s.yaw),dy=s.pitch-(pitch??s.pitch)
   yaw=s.yaw;pitch=s.pitch
   swayX=swayX*Math.exp(-14*dt)+sat(dx*.067,-.016,.016)
   swayY=swayY*Math.exp(-14*dt)+sat(dy*.049,-.012,.012)
   const close=wallClearance(worldCamera,world.boxes)
   const a=dt?1-Math.exp(-18*dt):1
   dist+=(Math.min(1,close)-dist)*a;bright+=(exposureAt(eye,world.boxes)-bright)*a
   const sun=V(.78,.66,-.54).applyQuaternion(worldCamera.quaternion.clone().invert())
   illuminate('range',sun,bright)
   if(scene.environment)scene.environmentRotation.setFromQuaternion(worldCamera.quaternion.clone().invert())
   const inspectDown=contact||s.climb?0:ease(.78,1.39,-s.pitch)
   api.pose({lower,inspectDown,state,v,eye,time,motion,aspect,kind,plan:s.climb,worldCamera,radius,kick,glow,swayX,swayY,distance:dist,fps:true,handling,catchFlash:newShot,contact})
   newShot=false
   if(beforeWorld)beforeWorld()
   // Contact pass shares world projection & depth. Only free viewmodels clear the world depth.
   if(s.climb||contact?.projection===1){
     camera.near=worldCamera.near;camera.far=worldCamera.far;camera.updateProjectionMatrix()
   }else{
     if(camera.near!==.009){camera.near=.009;camera.far=8;camera.updateProjectionMatrix()}
     renderer.clearDepth()
   }
   if(!contact?.outOfFrame)renderer.render(scene,camera)
   glow=Math.max(0,glow-dt*18);kick*=Math.exp(-21*dt)
 },
 dispose(){
   const all=new Set()
   scene.traverse(o=>{for(const r of [o.geometry,o.material,o.material?.map,o.isInstancedMesh?o:null])if(r)all.add(r)})
   for(const r of all)r.dispose?.()
   scene.environment?.dispose();surfaces.dispose()
 }}
 illuminate()
 return api
}
