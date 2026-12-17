// Aim at the centre of visible training targets only. No change to the hit ray.
// Threshold = angle from view centre, in degrees. A zero gain, zero angle or zero range disables it.
import {controls} from './gestures.mjs'
const rad=Math.PI/180
const delta=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b))
const clamp=x=>Math.max(0,Math.min(x,1))
export function assistTarget(eye,targets,options=controls,visible=()=>true,previous=null){
  const angle=(options.assistAngle??controls.assistAngle)*rad
  const maxDist=options.assistRange??controls.assistRange
  const strength=(options.assistStrength??controls.assistStrength)*.01
  if(options.assist===false||!strength||angle<=0||maxDist<=0)return null
  let best=null,score=Infinity
  const sin=Math.sin(eye.pitch),cos=Math.cos(eye.pitch)
  for(const q of targets){
    if(q.hit||q.enabled===false)continue
    const x=q.x-eye.x,y=q.y-eye.y,z=q.z-eye.z
    const d=Math.hypot(x,y,z)
    if(d<.25||d>maxDist)continue
    const dot=(cos*(x*Math.sin(eye.yaw)-z*Math.cos(eye.yaw))+y*sin)/d
    if(dot<Math.cos(angle))continue
    const err=Math.acos(Math.min(1,dot)),rank=err*(previous===q?.84:1)
    if(rank>=score||!visible(eye,q))continue
    const unit=clamp(1-err/angle)
    const weight=strength*(.23+.77*unit*unit*(3-2*unit))
    best={target:q,weight,angle:err/rad,distance:d,
      yaw:delta(Math.atan2(x,-z),eye.yaw),pitch:Math.atan2(y,Math.hypot(x,z))-eye.pitch}
    score=rank
  }
  return best
}
export function aimCorrection(hit,dt,ads=1,manual=0){
  if(!hit||dt<=0)return {yaw:0,pitch:0}
  // Fast turns and deliberate break-away override magnetism; retain raw input response.
  const escape=clamp(1-Math.abs(manual)/(dt*2.25))
  const power=hit.weight*clamp(ads)*escape
  const amount=Math.min(1-Math.exp(-17*power*dt),dt*power*1.58/Math.max(.00001,hit.angle*rad))
  return {yaw:hit.yaw*amount,pitch:hit.pitch*amount}
}
export function visibleThroughBoxes(boxes,eye,target){
  // Segment vs slab intersection. The target and camera must both be on the visible side.
  for(const b of boxes){
    let enter=.0001,leave=.9999
    for(const [axis,min,max] of [['x',b.l,b.r],['y',b.lo,b.hi],['z',b.n,b.f]]){
      const origin=eye[axis],dir=target[axis]-origin
      if(Math.abs(dir)<1e-9){
        if(origin<min||origin>max){enter=1;break}
      }else{
        const a=(min-origin)/dir,c=(max-origin)/dir
        enter=Math.max(enter,Math.min(a,c))
        leave=Math.min(leave,Math.max(a,c))
        if(enter>leave)break
      }
    }
    if(enter<=leave)return false
  }
  return true
}
