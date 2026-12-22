// STRIDE v0.4.4 • the magazine carrier runs entirely from weapon progress.
// All authoring here is cosmetic. World simulation / ammunition live in kit/arsenal.
import {V} from './shapes.mjs'
import {sat,ease,band,rot} from './interaction.mjs'
export function exchangeTime(u,insert){
 const t=sat((u-.235)/(insert-.235))
 const pull=ease(0,.255,t),feed=ease(.714,1,t)
 const belt=band(.154,.447,.534,.824,t)
 const swap=ease(.395,.577,t)
 return {t,belt,swap,extension:pull-feed,release:band(.392,.466,.512,.582,t)}
}
// The local groove constrains only the initial and final stroke. Once clear,
// move to a low camera-space staging point. The return travels inside the exit arc.
export function carryMagazine(w,track){
 const {mag,well,root,pistol}=w, {belt,extension,t,swap}=track
 if(!extension)return
 mag.position.copy(well.position);mag.quaternion.copy(well.quaternion)
 mag.translateY(-(pistol?.090:.107)*extension)
 if(belt){
   const inv=root.quaternion.clone().invert()
   const outbound=band(.113,.30,.305,.418,t)
   const inbound=band(.52,.681,.685,.886,t)
   const p=V(-.181+swap*.087-(pistol?0:.026),-.354-.012*Math.sin(Math.PI*swap),-.177-.026*swap)
   p.x-=.056*outbound-.044*inbound
   p.z+=.048*outbound-.054*inbound
   // Both carriers are in viewmodel metres, even when Studio orbits the pose.
   const q=rot(.14-.25*swap,.33+.31*swap,-.19+.28*swap)
   mag.position.lerp(p.sub(root.position).applyQuaternion(inv),belt)
   mag.quaternion.slerp(inv.multiply(q),belt)
 }
}
