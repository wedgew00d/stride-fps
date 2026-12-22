import * as T from 'three'
import {V,D} from './shapes.mjs'
import {blendPose,fingerPose} from './fingers.mjs'
export const sat=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
export const ease=(a,b,t)=>{const x=sat((t-a)/(b-a));return x*x*(3-2*x)}
export const band=(a,b,c,d,t)=>ease(a,b,t)*(1-ease(c,d,t))
export const rot=(x=0,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'))
export function target(pos,q,pose){
 return {pos,rot:q,pose:typeof pose==='string'?fingerPose(pose):pose}
}
const mixCradle=(a,b,t)=>(a.cradle||0)*(1-t)+(b.cradle||0)*t
export function blendTarget(a,b,t){
 return {...target(a.pos.clone().lerp(b.pos,t),a.rot.clone().slerp(b.rot,t),blendPose(a.pose,b.pose,t)),cradle:mixCradle(a,b,t),brace:(a.brace||0)*(1-t)+(b.brace||0)*t}
}
export function gripTarget(socket,s,pose,delta=V(),twist=rot()){
 socket.updateWorldMatrix(true,false)
 const q=socket.getWorldQuaternion(new T.Quaternion()).multiply(twist)
 const center=socket.getWorldPosition(V()).add(delta.clone().applyQuaternion(q))
 const offset=V(.034*s,-.004,.079).applyQuaternion(q)
 return target(center.add(offset),q,pose)
}
// World-space pose -> reference space of the character. No pixel projection or scaling of bones.
export function worldTarget(matrix,camera,pose){
 camera.updateWorldMatrix(true,false)
 const m=new T.Matrix4().multiplyMatrices(camera.matrixWorldInverse,matrix)
 const p=V(),q=new T.Quaternion()
 m.decompose(p,q,V())
 return target(p,q,pose)
}
export function freeHand(s,pose='relax',lift=0){
 return target(V(.188*s,-.218+lift,-.337),rot(.29,.28*s,-s*.61),pose)
}
// Keep the released hand near the ribs, fingers curling down. Use the same pose
// on both sides of climbEnd, even when the world and weapon projections differ.
export function recoveredHand(s){
 return target(V(.228*s,-.428,-.192),rot(-.54,.21*s,-s*.82),'relax')
}
// A ledge uses a fixed anchor. Ladder hands change rungs only on the unloaded part of the stroke.
export function climbTarget(s,plan,camera,radius=.305){
 const t=plan.fraction,dx=Math.sign(plan.tx-plan.ax),dz=Math.sign(plan.tz-plan.az)
 const offset=s<0?0:.053
 const hold=band(.002+offset,.291+offset,plan.ladder?.68:.45,plan.ladder?.879:.746,t)
 const up=plan.ladder?ease(.46,.62,t):1
 let y=plan.ty+.027,z=.056
 let reach=0
 if(plan.ladder){
   // Alternate hands at actual 331 mm pitch. Match the acceleration of the body on the ladder.
   const high=plan.y+plan.rise*ease(.07,.79,t)+1.56-.43*Math.sin(t*Math.PI)
   const travel=(high-.22)/.331
   const pair=(travel-(s>0?1:0))/2
   const i=Math.floor(pair),stroke=ease(.15,.945,pair-i)
   const rung=Math.min(11,Math.max(0,2*(i+stroke)+(s>0?1:0)))
   reach=Math.sin(stroke*Math.PI)
   y=T.MathUtils.lerp(.22+rung*.331-.045+reach*.025,y,up)
   z=T.MathUtils.lerp(.169+reach*.02,z,up)
 }
 const base=rot(0,Math.atan2(-dx,-dz),0)
 const p=V(s*.151,y,z).applyQuaternion(base).add(V(plan.ax+dx*(radius+.018),0,plan.az+dz*(radius+.018)))
 const q=base.multiply(rot((1-up)*.83+.17,-s*.11,s*Math.PI/2))
 const pose=blendPose('lip','open',reach)
 const goal=worldTarget(new T.Matrix4().compose(p,q,V(1,1,1)),camera,pose)
 // At the top of the pull the ledge lies below the extended arm. Release instead of stretching.
 const far=goal.pos.distanceTo(V(s*.182,-.175,s<0?.085:.122))
 const k=hold*(1-ease(.604,1.44,far))
 if(far>.625){
    const center=V(s*.182,-.175,s<0?.085:.122)
    goal.pos.sub(center).setLength(.625).add(center)
 }
 const release=plan.ladder?ease(.54,.735,t):ease(.37,.588,t)
 const rest=blendTarget(freeHand(s,'open',-.13),recoveredHand(s),release)
 return blendTarget(rest,goal,k)
}
export function wallClearance(camera,boxes=[]){
 const f=camera.getWorldDirection(V()),start=camera.position
 const right=V(1,0,0).applyQuaternion(camera.quaternion)
 const ray=new T.Ray(),box=new T.Box3(),v=V()
 let nearest=Infinity
 for(const offset of [0,.111,-.048]){
   ray.origin.copy(start).addScaledVector(right,offset);ray.origin.y-=.083;ray.direction.copy(f)
   for(const b of boxes){
     box.min.set(b.l,b.lo,b.n);box.max.set(b.r,b.hi,b.f)
     if(ray.intersectBox(box,v))nearest=Math.min(nearest,v.distanceTo(ray.origin))
   }
 }
 return nearest
}
export function exposureAt(eye,boxes=[]){
 let shade=0
 for(const b of boxes){
   if(b.lo<eye.y+.01||b.lo>eye.y+5)continue
   const x=Math.max(0,eye.x-b.r,b.l-eye.x),z=Math.max(0,eye.z-b.f,b.n-eye.z)
   shade=Math.max(shade,1-ease(0,.75,Math.hypot(x,z)))
 }
 return 1-.56*shade
}
