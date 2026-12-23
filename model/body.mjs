// AX-04 • one set of leg frames for the range, inspection, and the shadow pass.
import * as T from 'three'
import {V,node} from './shapes.mjs'
import {createSurfaces} from './surfaces.mjs'
import {solveArm} from './ik.mjs'
import {flightLeg,flightCore,seatHardware,chestInsert} from './flight-suit.mjs'
const axes=new T.Matrix4()
function hang(part,a,b,lean){
 const y=a.clone().sub(b).normalize(),x=V(1,0,lean)
 x.addScaledVector(y,-x.dot(y)).normalize()
 part.position.copy(a)
 part.quaternion.setFromRotationMatrix(axes.makeBasis(x,y,V().crossVectors(x,y)))
}
export function solveLeg(p,foot){
 const {thigh,shin,stance}=p.build,d=foot.side
 const start=V(...p.pelvis);start.x+=d*stance
 const goal=V(...foot.ankle)
 const pole=V(d*(.16+.17*p.low),.36+.54*p.glide,-1)
 const r=solveArm(start,goal,pole,{upper:thigh,lower:shin,reach:0})
 return {hip:r.shoulder,knee:r.elbow,ankle:r.wrist,error:r.error}
}
export function createBodyRig({surfaces,seat=true}={}){
 const material=surfaces||createSurfaces()
 const root=node(null,'AX-04 • ORBIT'),core=flightCore(root,material)
 const legs=[-1,1].map(d=>flightLeg(root,material,d))
 const base=node(root,'Seat'),up=[core.head,core.torso]
 if(seat)seatHardware(base,material)
 const bib=chestInsert(root,material)
 const ground=new T.Matrix4()
 function pose(p,{upper=true,includeSeat=p.seat>0,inverse=null,world=true,headTurn=0,eye=1.666}={}){
   root.matrixAutoUpdate=false
   ground.makeRotationY(world?-p.yaw:0)
   if(world)ground.setPosition(p.x,p.y,p.z)
   if(inverse)root.matrix.multiplyMatrices(inverse,ground)
   else root.matrix.copy(ground)
   root.matrixWorldNeedsUpdate=true
   base.visible=!!includeSeat&&seat
   for(const part of up)part.visible=upper
   core.pack.visible=!includeSeat
   base.position.z=.61*(1-p.seat)
   base.position.y=-.42*(1-p.seat)
   core.waist.visible=upper
   bib.visible=!upper
   bib.position.fromArray(p.pelvis)
   bib.scale.y=Math.max(.34,eye-p.pelvis[1])/.73
   core.waist.position.fromArray(p.pelvis)
   core.waist.rotation.set(p.lean*.25,p.twist*.36,p.roll*.5)
   core.torso.position.copy(core.waist.position)
   core.torso.rotation.set(p.lean,p.twist,p.roll,'YXZ')
   core.head.position.set(0,.692,-.006).applyQuaternion(core.torso.quaternion).add(core.torso.position)
   core.head.rotation.set(p.pitch*.48+Math.min(0,p.lean+.18)*.32,headTurn+p.twist*.26,p.roll*.3,'YXZ')
   for(const [i,leg] of legs.entries()){
     const f=p.feet[i],r=leg.state=solveLeg(p,f)
     hang(leg.thigh,r.hip,r.knee,f.toe*.18)
     hang(leg.calf,r.knee,r.ankle,f.toe*.42)
     leg.joint.position.copy(r.knee)
     leg.joint.quaternion.copy(leg.thigh.quaternion).slerp(leg.calf.quaternion,.44)
     leg.shoe.position.copy(r.ankle)
     leg.shoe.rotation.set(f.tip,f.toe,f.roll||0,'YXZ')
   }
   root.updateMatrixWorld(true)
   return api
 }
 function joints(){
   const at=d=>core.torso.localToWorld(V(.19*d,.485,-.016))
   const pole=d=>V(d*.49,-1,.4).applyQuaternion(core.torso.getWorldQuaternion(new T.Quaternion()))
   return {left:at(-1),right:at(1),leftPole:pole(-1),rightPole:pole(1)}
 }
 function dispose(){
   root.removeFromParent()
   root.traverse(o=>{
     o.geometry?.dispose()
     if(o.material&&o.material!==material.mat){o.material.map?.dispose();o.material.dispose()}
   })
   if(!surfaces)material.dispose()
 }
 const api={root,legs,core,bib,pose,joints,dispose,base,surfaces:material}
 return api
}
