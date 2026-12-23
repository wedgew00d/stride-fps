import {sampleHandling} from '../kit/handling.mjs'
import {exchangeTime,carryMagazine} from './reload.mjs'
import * as T from 'three'
import {V,D} from './shapes.mjs'
import {WEAPONS} from '../kit/arsenal.mjs'
import {target,gripTarget,freeHand,blendTarget,climbTarget,ease,band,rot,sat} from './interaction.mjs'
import {blendPose} from './fingers.mjs'
const mix=T.MathUtils.lerp
// Called after physics. Progress and ammunition are sampled from the authoritative action state.
export function mechanism(w,state,kick=0,manual={},defer=false,cycle=null){
 const {pistol,mag,well,trigger}=w
 const u=state.action==='reload'?state.progress:0,insert=WEAPONS[state.slot].insert
 const track=exchangeTime(u,insert)
 const drop=manual.mag??track.extension
 const handCycle=cycle?(cycle.dry?1-ease(.838,.873,u):band(.775,.833,.835,.89,u)):band(.77,.835,.835,.917,u)
 const rack=manual.slide??Math.max(handCycle,cycle?cycle.slide:kick,pistol&&state.ammo[1]===0&&u<insert?1:0)
 const seat=band(insert-.042,insert,insert,insert+.083,u)
 const grip=band(.025,.208,insert+.016,.91,u)
 mag.position.copy(well.position);mag.quaternion.copy(well.quaternion)
 if(manual.mag!=null||w.style!=='C-T'){
   mag.translateY(-(pistol?.117:.132)*drop)
   mag.position.x-=.029*drop*drop;mag.position.z+=.028*drop*drop
   mag.rotateZ(-.18*drop*drop)
 }else if(!defer)carryMagazine(w,track)
 w.exchange?.(manual.mag==null&&u>0&&track.t>=.50&&track.t<1)
 w.action.position.z=(pistol?.034:.043)*rack
 trigger.rotation.x=-(cycle?cycle.finger:kick)*.30
 w.readout?.(state.ammo[+pistol])
 return {drop,rack,grip,seat,track}
}
// Use the same spatial transform to sample the launch sockets at a fixed tick.
// This function does not mutate meshes, so cached shots also work after a seek.
export function handlingTransform(w,state,v,eye,o,track,seat,cycle){
 const ads=v.ads,loose=1-ads,p=eye.phase,m=eye.weight*loose,pistol=w.pistol
 // Bring the barrel back in line during a running burst. Locomotion is untouched.
 const firing=cycle?cycle.ready:0
 const speed=v.fast*loose*(1-.94*firing),lean=v.lean*loose
 const {kick,time,aspect,settings:a}=o
 const narrow=sat((1.43-aspect)/.85)
 const progress=state.progress,action=state.action
 const jab=action==='melee'?band(.01,.31,.355,.91,progress):0
 const clear=action==='melee'?band(0,.18,.64,1,progress):0
 const modern=!o.baseline
 const swap=action==='swap'?(modern?band(.012,.489,.511,.985,progress):Math.sin(progress*Math.PI)**1.65):0
 const load=action==='reload'?(modern?band(0,.202,.748,1,progress):band(0,.215,.76,1,progress)):0
 const near=ease(.81,.27,o.distance)*loose
 const pulse=Math.sin(time*1.95)*.0016*o.motion*loose
 const hero=o.presentation?1:0
 const yaw=(pistol?.299+.089*hero:.327-.052*hero)*loose+.29*speed+lean*.029+a.yaw*D*loose
 const pitch=(pistol?.093+.077*hero:.125+.062*hero)*loose+.017*m*Math.sin(2*p)-.055*speed+a.pitch*D*loose
 const roll=(-.059+(pistol?-.127:.093)*hero)*loose+.053*Math.sin(p)*m+.28*speed-.172*v.slide*loose+a.roll*D*loose
 const x=((pistol?.108-.009*hero:.133-.017*hero)-.063*narrow+a.x/1000)*loose+Math.sin(p)*.011*m-(o.swayX+.008*lean)*loose-.023*speed
 const y=mix((pistol?-.095+.087*hero:-.127+.085*hero)-.023*narrow+a.y/1000,-w.sight.position.y,ads)+Math.sin(2*p-.62)*.008*m+pulse-o.swayY*loose+eye.drop*.34*loose-.016*speed
 const z=(pistol?-.335:-.274)+loose*(a.z/1000-.042*narrow+(pistol?.048:.044)*hero)+(pistol?-.061:-.028)*ads+Math.cos(2*p)*.005*m
 const pos=V(x,y,z),r=rot(pitch,yaw,roll)
 if(modern){
   // Keep the SR muzzle below the hit marker even on the third burst impulse.
   // Leave the art plate, external views and optical axis alone.
   if(!pistol&&o.fps&&!hero){
     pos.y-=.012*loose
     r.multiply(rot(-.047*loose))
   }
   // Looking straight down: ease the muzzle to the strong side, retaining the ADS axis.
   if(o.inspectDown){
     const w=o.inspectDown*loose*(1-load)
     pos.x+=.059*w;pos.y-=.063*w
     r.multiply(rot(-.28*w,-.17*w,.08*w))
   }
   // Deliberate diagonal ADS path; shoulders draw in before the cheek weld.
   const shoulder=4*loose*ads
   const breath=Math.cos(time*1.95-.46)*o.motion*loose
   const foot=Math.sin(p-.54)*m
   const weight=pistol?.8:1
   pos.x+=weight*(.009*shoulder+.0019*breath-.003*foot)
   pos.y+=weight*(-.007*shoulder+.0023*Math.cos(4*p)*m+.003*foot+.0016*breath)
   pos.z+=.017*shoulder+.003*breath+.004*foot
   const lift=eye.drop*loose
   r.multiply(rot(.50*lift-.023*shoulder+.004*breath+.012*foot,
     .004*breath-.023*foot+(o.swayX*.97)*loose,
     -.103*shoulder+.014*foot+.005*breath+o.swayX*1.26*loose))
   if(cycle){
     const settle=cycle.settle*loose*(cycle.closing===2?-1:1)
     pos.y+=.016*settle;pos.x-=.008*settle
     r.multiply(rot(.044*settle,.018*settle,.054*settle))
   }
 }
 const flip=cycle?cycle.lift:kick,travel=cycle?cycle.back:kick
 const recoil=cycle?rot(flip*(pistol?.195:.093)*(1-ads*(pistol?.886:.843)),
   cycle.side*(pistol?.038:.023)*(1-.87*ads),-cycle.bank*(pistol?.087:.052)*(1-.72*ads)):
   rot(kick*(pistol?.132:.065)*(1-.84*ads),0,-.032*kick*loose)
 r.multiply(recoil)
 pos.z+=travel*(cycle?(pistol?.042:.033):(pistol?.029:.024))
 if(cycle){
   pos.x+=loose*(.008*travel-.007*cycle.side)
   pos.y+=loose*((pistol?.009:.005)*flip-.004*travel)
 }
 if(ads>0)pos.addScaledVector(w.sight.position.clone().sub(w.sight.position.clone().applyQuaternion(recoil)),ads)
 const insert=WEAPONS[state.slot].insert,lifting=track.belt
 const press=action==='reload'?band(insert,insert+.048,insert+.053,.818,progress):0
 const outStroke=band(.235,.309,.325,.452,progress),inStroke=band(insert-.166,insert-.075,insert-.04,insert,progress)
 const cant=(pistol?-.675:-.739)+.105*lifting-.041*outStroke-.07*inStroke-.025*seat+.036*press
 const brace=V((pistol?.112:.135)-narrow*.066+.014*lifting+.006*outStroke-.016*inStroke-.008*seat,
    (pistol?.016:-.006)+.012*lifting+.012*seat-.006*press,(pistol?-.422:-.382)+.032*lifting-.016*inStroke-.009*press)
 pos.lerp(brace,load)
 r.slerp(rot(-.046+.056*lifting+.053*seat-.033*press,(pistol?.64:.714)-.064*lifting,cant),load)
 if(modern&&action==='reload'){
   // Release the latch, rock out, square the well, push firmly, then recover from the bolt.
   const t=progress
   const latch=.55*band(.08,.175,.202,.312,t)
   const guide=band(.48,insert-.082,insert-.054,insert,t)
   const tug=band(.232,.274,.285,.37,t)
   const seatKick=band(insert-.021,insert+.007,insert+.01,insert+.046,t)
   const bolt=band(.766,.829,.835,.89,t)
   const stop=band(.843,.877,.88,.97,t)
   const weight=pistol?.79:1
   pos.x+=weight*(.019*latch-.015*tug+.014*lifting-.019*guide-.008*seatKick-.01*bolt)
   pos.y+=weight*(.014*latch-.019*tug-.016*lifting+.01*guide+.010*seatKick-.012*press+.006*stop)
   pos.z+=weight*(.023*latch+.012*lifting-.019*guide+.021*bolt-.010*stop)
   r.multiply(rot(.08*latch-.075*tug-.062*lifting+.05*seatKick-.049*bolt+.04*stop,
     .078*latch-.066*tug-.116*lifting+.041*guide-.04*stop,
     -.124*latch+.082*tug+.082*lifting-.057*guide-.04*seatKick+.054*bolt-.031*stop))
 }
 const wall=near*(1-load)*(1-clear)
 pos.z+=.068*wall+.064*Math.max(swap,v.climbing);pos.x+=.014*wall
 pos.y-=.026*wall+.31*swap+.185*clear+.26*v.climbing
 pos.x+=.096*clear
 if(modern&&swap){
   // Outward holster path. Incoming grip rises inside it before rolling level.
   const arc=Math.sin(Math.PI*swap),draw=progress>=.5
   pos.x+=arc*(draw?-.032:.053)
   pos.z+=arc*(draw?.011:-.012)
   pos.y+=arc*(draw?.026:.012)
   r.multiply(rot(arc*(draw?.042:-.06),arc*(draw?-.084:.103),arc*(draw?-.120:.096)))
 }
 const angle=rot(-.84*wall-.63*swap-.38*clear-.44*v.climbing,.34*wall,.18*wall+.55*clear-.38*swap)
 r.multiply(angle)
 if(o.contact){
   const a=o.contact.stash
   pos.y-=a*.378;pos.x+=a*.044
   r.multiply(rot(-.67*a,.21*a,.32*a))
 }
 // Third-person preview uses the torso socket for ready height and stock pitch.
 if(o.joints&&!o.plan){
   const em=o.joints
   const dip=(.19+.24*v.fast)*loose*(1-load)
   const h=(em.left.y+em.right.y)*.5
   const z=(em.left.z+em.right.z)*.5
   pos.y+=h+.115+.064*ads
   pos.z+=z-.038
   r.multiply(rot(-dip,-.055*loose,0))
 }
 return {pos,r,swap,wall,clear,jab}
}
export function weaponPose(w,state,v,eye,o){
 const g=w.root,pistol=w.pistol,action=state.action,progress=state.progress
 if(w.lens)w.lens.material.uniforms.ads.value=ease(.07,.79,v.ads)
 const h=o.handling
 const cycle=h&&!o.baseline&&(h.shots.length||h.dry||h.returnAge<.25||o.kick<1e-7)?
   sampleHandling(h,state.slot,o.recoil??1):null
 // Re-evaluate the cancelled reach at its exact normalized time. This one
 // extra sample only runs for the recovery and is independent of frame rate.
 const handBack=cycle?.closing===2&&h.dip>0&&h.returnAge<.124?
   weaponPose(w,{...state,action:'reload',progress:h.cancelFrom},v,eye,{...o,handling:null,kick:0}).left:null
 const kick=cycle?cycle.finger:o.kick
 const {grip,seat,track}=mechanism(w,state,kick,o.manual,true,cycle)
 const {pos,r,swap,wall,clear,jab}=handlingTransform(w,state,v,eye,o,track,seat,cycle)
 const a=o.settings
 g.position.copy(pos);g.quaternion.copy(r);g.updateMatrixWorld()
 if(o.manual?.mag==null&&action==='reload'&&w.style==='C-T')carryMagazine(w,track)
 const paired=pistol&&w.style==='C-T'
 const atGrip=(p,r,name)=>target(p.applyQuaternion(w.main.quaternion).add(w.main.position).applyQuaternion(g.quaternion).add(g.position),g.quaternion.clone().multiply(w.main.quaternion).multiply(r),name)
 const right=paired?atGrip(V(.0445,-.0227,.0702),rot(.26,.108,.03),'vx'):gripTarget(w.main,1,pistol?'pistol':'rifle',V(),rot(.26,.12,0))
 right.pose[1][0]+=kick*5;right.pose[1][1]+=kick*6
 let left=paired?atGrip(V(-.0929,-.0302,.0246),rot(.229,-.653,-.087),'wrap'):pistol?gripTarget(w.front,-1,'brace',V(-.028,-.012,-.009),rot(.27,-.745,.02)):
    gripTarget(w.front,-1,'fore',V(0,0,a.support/1000),rot(.14,-.235,0))
 if(!pistol&&w.style==='C-T'){
   const q=g.quaternion
   left=target(w.front.position.clone().add(V(0,0,a.support/1000)).applyQuaternion(q).add(g.position),q.clone().multiply(rot(.052,-1.04,1.56)),'cradle')
 }
 if(grip){
   const grab=w.style==='C-T'?(pistol?
    gripTarget(w.magSeat,-1,'carry',V(-.003,-.012,-.004),rot(.63,-.60,.18)):
    gripTarget(w.magSeat,-1,'mag',V(-.009,-.004,-.003),rot(.285,-.32,.085))):
    pistol?gripTarget(w.magSeat,-1,'brace',V(-.004,.008,-.007),rot(1.04,-.91,.73)):
    gripTarget(w.magSeat,-1,'mag',V(-.002,-.002,-.013),rot(.56,-.51,0))
   // Support fingers relax on the return and close on the fore-end after seating.
   left=blendTarget(left,grab,grip)
   if(!o.baseline){
     const f=Math.sin(grip*Math.PI)
     const returning=progress>WEAPONS[state.slot].insert
     left.pos.z+=f*(returning?-.034:.023)
     left.pos.x-=f*(returning?.026:.009)
     left.rot.multiply(rot((returning?-.13:.071)*f,(returning?.11:-.065)*f,returning?.23*f:-.18*f))
   }
   left.pos.y-=(pistol?.049:.062)*Math.sin(grip*Math.PI)
   left.pos.x-=.061*Math.sin(grip*Math.PI)
   const release=o.manual?.mag==null?track.release:0
   left.pose=blendPose(left.pose,'relax',.59*Math.sin(grip*Math.PI)+release*.8)
   left.pos.y+=.014*release
   left.pos.x-=.019*release
 }
 if(clear){
   const punch=target(V(-.245+.225*jab-.017*Math.sin(progress*Math.PI*2),-.238+.229*jab,-.238-.279*jab),rot(-.17*jab,-.16,-1.02*jab),'fist')
   left=blendTarget(left,punch,clear)
 }
 if(!pistol&&w.style==='C-T')left.cradle=(1-grip)*(1-clear)
 if(pistol&&w.style==='C-T')left.brace=(1-grip)*(1-clear)
 // An interrupted pouch reach still needs a path back to the support socket.
 // Keep the authoritative seated magazine and immediate fire on the original tick.
 if(handBack){
   const t=ease(0,.124,h.returnAge)
   left=blendTarget(handBack,left,t)
   left.pos.x-=.046*Math.sin(t*Math.PI)*h.dip
   left.pose=blendPose(left.pose,'relax',.39*Math.sin(t*Math.PI)*h.dip)
 }
 // Transfer through one low ready pose while neither receiver is visible.
 const handoff=ease(o.baseline?.65:.58,1,swap)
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
