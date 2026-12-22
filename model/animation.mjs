import * as T from 'three'
import {V,D} from './shapes.mjs'
import {WEAPONS} from '../kit/arsenal.mjs'
import {target,gripTarget,freeHand,blendTarget,climbTarget,ease,band,rot,sat} from './interaction.mjs'
import {blendPose} from './fingers.mjs'
const mix=T.MathUtils.lerp
// Called after physics. Progress and ammunition are sampled from the authoritative action state.
export function mechanism(w,state,kick=0,manual={}){
 const {pistol,mag,well,trigger}=w
 const u=state.action==='reload'?state.progress:0,insert=WEAPONS[state.slot].insert
 const drop=manual.mag??band(.235,.403,.47,insert,u)
 const rack=manual.slide??Math.max(band(.77,.835,.835,.917,u),kick,pistol&&state.ammo[1]===0&&u<insert?1:0)
 const seat=band(insert-.042,insert,insert,insert+.083,u)
 const grip=band(.056,.212,insert+.009,.88,u)
 mag.position.copy(well.position);mag.quaternion.copy(well.quaternion)
 mag.translateY(-(pistol?.117:.132)*drop)
 mag.position.x-=.029*drop*drop;mag.position.z+=.028*drop*drop
 mag.rotateZ(-.18*drop*drop)
 w.action.position.z=(pistol?.034:.043)*rack
 trigger.rotation.x=-kick*.30
 w.readout?.(state.ammo[+pistol])
 return {drop,rack,grip,seat}
}
export function weaponPose(w,state,v,eye,o){
 const ads=v.ads,loose=1-ads,p=eye.phase,m=eye.weight*loose,pistol=w.pistol
 const speed=v.fast*loose,lean=v.lean*loose
 const {root:g}=w,{kick,time,aspect,settings:a}=o
 if(w.lens)w.lens.material.uniforms.ads.value=ease(.07,.79,ads)
 const narrow=sat((1.43-aspect)/.85)
 const progress=state.progress,action=state.action
 const jab=action==='melee'?band(.01,.31,.355,.91,progress):0
 const clear=action==='melee'?band(0,.18,.64,1,progress):0
 const swap=action==='swap'?Math.sin(progress*Math.PI)**1.65:0
 const load=action==='reload'?band(0,.215,.76,1,progress):0
 const {drop,grip,seat}=mechanism(w,state,kick,o.manual)
 const near=ease(.81,.27,o.distance)*loose
 const pulse=Math.sin(time*1.95)*.0016*o.motion*loose
 // Studio print framing. Keep live gun sockets, recoil, reload and sight projection.
 const hero=o.presentation?1:0
 const yaw=(pistol?.299+.089*hero:.327-.052*hero)*loose+.29*speed+lean*.029+a.yaw*D*loose
 const pitch=(pistol?.093+.077*hero:.125+.062*hero)*loose+.017*m*Math.sin(2*p)-.055*speed+a.pitch*D*loose
 let roll=(-.059+(pistol?-.127:.093)*hero)*loose+.053*Math.sin(p)*m+.28*speed-.172*v.slide*loose+a.roll*D*loose
 const x=((pistol?.108-.009*hero:.133-.017*hero)-.063*narrow+a.x/1000)*loose+Math.sin(p)*.011*m-(o.swayX+.008*lean)*loose-.023*speed
 const y=mix((pistol?-.095+.087*hero:-.127+.085*hero)-.023*narrow+a.y/1000,-w.sight.position.y,ads)+Math.sin(2*p-.62)*.008*m+pulse-o.swayY*loose+eye.drop*.34*loose-.016*speed
 const z=(pistol?-.335:-.274)+loose*(a.z/1000-.042*narrow+(pistol?.048:.044)*hero)+(pistol?-.061:-.028)*ads+Math.cos(2*p)*.005*m
 const pos=V(x,y,z),r=rot(pitch,yaw,roll)
 // Rotate around the optic axis in ADS so recoil never steers hit testing.
 const recoil=rot(kick*(pistol?.132:.065)*(1-.84*ads),0,-.032*kick*loose)
 r.multiply(recoil)
 pos.z+=kick*(pistol?.029:.024)
 if(ads>0)pos.addScaledVector(w.sight.position.clone().sub(w.sight.position.clone().applyQuaternion(recoil)),ads)
 pos.lerp(V((pistol?.116:.127)-narrow*.066,(pistol?.002:-.023)-drop*.006+seat*.017,pistol?-.463:-.399),load)
 r.slerp(rot(-.061+.04*seat,.70,-.826+.05*drop),load)
 const wall=near*(1-load)*(1-clear)
 pos.z+=.068*wall+.064*Math.max(swap,v.climbing);pos.x+=.014*wall
 pos.y-=.026*wall+.31*swap+.185*clear+.26*v.climbing
 pos.x+=.096*clear
 const angle=rot(-.84*wall-.63*swap-.38*clear-.44*v.climbing,.34*wall,.18*wall+.55*clear-.38*swap)
 r.multiply(angle);g.position.copy(pos);g.quaternion.copy(r);g.updateMatrixWorld()
 const right=gripTarget(w.main,1,pistol?'pistol':'rifle',V(),rot(.26,.12,0))
 right.pose[1][0]+=kick*5;right.pose[1][1]+=kick*6
 let left=pistol?gripTarget(w.front,-1,'brace',V(-.028,-.012,-.009),rot(.27,-.745,.02)):
    gripTarget(w.front,-1,'fore',V(0,0,a.support/1000),rot(.14,-.235,0))
 if(!pistol&&w.style==='C-T'){
   const q=g.quaternion
   left=target(w.front.position.clone().add(V(0,0,a.support/1000)).applyQuaternion(q).add(g.position),q.clone().multiply(rot(.052,-1.04,1.56)),'cradle')
 }
 if(grip){
   const grab=pistol?gripTarget(w.magSeat,-1,'brace',V(-.004,.008,-.007),rot(1.04,-.91,.73)):
    gripTarget(w.magSeat,-1,'mag',V(-.002,-.002,-.013),rot(.56,-.51,0))
   left=blendTarget(left,grab,grip)
   left.pos.y-=.063*Math.sin(grip*Math.PI)
   left.pos.x-=.061*Math.sin(grip*Math.PI)
   left.pose=blendPose(left.pose,'relax',.59*Math.sin(grip*Math.PI))
 }
 if(clear){
   const punch=target(V(-.245+.225*jab-.017*Math.sin(progress*Math.PI*2),-.238+.229*jab,-.238-.279*jab),rot(-.17*jab,-.16,-1.02*jab),'fist')
   left=blendTarget(left,punch,clear)
 }
 if(!pistol&&w.style==='C-T')left.cradle=(1-grip)*(1-clear)
 if(pistol&&w.style==='C-T')left.brace=(1-grip)*(1-clear)
 // Transfer through one low ready pose while neither receiver is visible.
 const handoff=ease(.65,1,swap)
 return handoff?{left:blendTarget(left,freeHand(-1,'relax',-.195),handoff),
   right:blendTarget(right,freeHand(1,'relax',-.195),handoff),wall,grip}:{left,right,wall,grip}
}
export function interactionPose(kind,s,time,sticks,plan,camera,radius){
 if(plan)return climbTarget(s,plan,camera,radius)
 if(kind==='sticks'){
   const a=band(0,.32,.74,1,time)
   const obj=sticks[s>0?1:0]
   obj.rotation.x=-.13+.18*Math.sin(13*time)*band(.34,.43,.63,.71,time)
   const dst=gripTarget(obj,s,'stick',V(),rot(.25,.12*s,0))
   const reach=blendTarget(freeHand(s,'open',-.07),dst,a)
   reach.pose=blendPose('open','stick',band(.19,.37,.696,.83,time))
   reach.pos.x+=s*(1-a)*.062
   return reach
 }
 const pose=kind==='grab'?blendPose('open','fist',band(.07,.38,.57,.89,time)):kind==='stow'?'relax':kind
 const item=freeHand(s,pose,kind==='stow'?-.168:.056)
 item.rot.multiply(rot(-.04,.09*s,-.09*s))
 return item
}
