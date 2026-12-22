import * as T from 'three'
import {V} from './shapes.mjs'
export const lengths=Object.freeze([.308,.268])
const mix=T.MathUtils.lerp,clamp=T.MathUtils.clamp
// The pole is a direction, not an absolute point. Translate the clavicle first, clamp only the residual.
export function solveArm(shoulder,goal,pole,{upper=lengths[0],lower=lengths[1],reach=.076,prior,weight=1,fk}={}){
 const a=shoulder.clone(),axis=goal.clone().sub(a)
 const to=axis.length(),max=upper+lower-.003,min=Math.abs(upper-lower)+.039
 if(to<1e-6)axis.set(0,0,-1);else axis.divideScalar(to)
 const move=clamp(to-max,0,reach)*weight
 a.addScaledVector(axis,move)
 const d=clamp(to-move,min,max)
 const project=p=>p.clone().addScaledVector(axis,-p.dot(axis))
 let n=project(pole)
 if(n.lengthSq()<.018&&prior)n=project(prior)
 if(n.lengthSq()<1e-7)n=project(Math.abs(axis.y)<.98?V(0,-1,0):V(0,0,1))
 n.normalize()
 const x=(upper*upper-lower*lower+d*d)/(2*d),h=Math.sqrt(Math.max(0,upper*upper-x*x))
 const e=a.clone().addScaledVector(axis,x).addScaledVector(n,h)
 const w=a.clone().addScaledVector(axis,d)
 if(fk&&weight<1){
   const interpolate=(from,to)=>from.clone().applyQuaternion(new T.Quaternion().slerp(new T.Quaternion().setFromUnitVectors(from,to),weight))
   const up=interpolate(fk[0].clone().normalize(),e.clone().sub(a).normalize())
   const low=interpolate(fk[1].clone().normalize(),w.clone().sub(e).normalize())
   e.copy(a).addScaledVector(up,upper);w.copy(e).addScaledVector(low,lower)
 }
 return {shoulder:a,elbow:e,wrist:w,axis,bend:n,shift:move,error:w.distanceTo(goal),goal:goal.clone()}
}
export function linkFrame(root,a,b,rollHint){
 root.position.copy(a)
 const z=a.clone().sub(b).normalize()
 const x=rollHint.clone().addScaledVector(z,-rollHint.dot(z))
 if(x.lengthSq()<1e-6)x.crossVectors(Math.abs(z.y)<.95?V(0,1,0):V(0,0,1),z)
 x.normalize()
 const y=V().crossVectors(z,x).normalize()
 root.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))
}
