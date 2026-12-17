// Y-up static ledge traversal. An adapter may provide world.findClimb(body,tuning)
// instead of boxes. A climb path is always checked before the body leaves the floor.
const limit=x=>Math.min(1,Math.max(0,x))
const smooth=x=>limit(x)**2*(3-2*limit(x))
const mix=(a,b,t)=>a+(b-a)*t
export function climbPoint(plan,fraction){
  const {x,y,z,ax,az,tx,ty,tz,ladder}=plan
  const approach=smooth(fraction/(ladder?.13:.21))
  // Raise the whole cylinder to ledge height before crossing the lip.
  const lift=smooth((fraction-.07)/(ladder?.72:.58))
  const over=smooth((fraction-(ladder?.79:.65))/(ladder?.21:.35))
  return {x:mix(mix(x,ax,approach),tx,over),y:mix(y,ty,lift),z:mix(mix(z,az,approach),tz,over)}
}
function safe(plan,world,t){
  const count=Math.ceil((plan.rise+2*plan.gap+1.1)*28)
  for(let i=0;i<=count;i++){
    const p=climbPoint(plan,i/count)
    if(!world.clear(p.x,p.y,p.z,t.radius,t.height))return false
  }
  return true
}
export function findClimb(s,world,t){
  if(s.climb||s.slide||!t.climbReach)return null
  if(world.findClimb)return world.findClimb(s,t)
  if(!world.boxes)return null
  let result=null,best=Infinity
  const fx=Math.sin(s.yaw),fz=-Math.cos(s.yaw),r=t.radius
  for(const b of world.boxes){
    if(!b.climbable)continue
    const rise=b.hi-s.y
    if(rise<t.stepUp+.04||rise>t.ladderHeight||b.lo>s.y+.16)continue
    const outsideX=s.x<b.l?-1:s.x>b.r?1:0
    const outsideZ=s.z<b.n?-1:s.z>b.f?1:0
    // Avoid snapping around a corner or climbing a wall from the back.
    if(!!outsideX===!!outsideZ)continue
    const nx=outsideX,nz=outsideZ
    const facing=-(fx*nx+fz*nz)
    if(facing<.49)continue
    const gap=(nx?Math.abs(s.x-(nx<0?b.l:b.r)):Math.abs(s.z-(nz<0?b.n:b.f)))-r
    if(gap<-.002||gap>t.climbReach)continue
    const ladder=b.climbable==='ladder'&&rise>t.mantleHeight
    // Optional restrictions let art define the wall faces and usable span of the rungs.
    if(ladder&&b.ladderAxis&&b.ladderAxis!==(nx?'x':'z'))continue
    if(ladder&&Math.abs(nx?s.z-(b.n+b.f)/2:s.x-(b.l+b.r)/2)>(b.ladderHalfWidth??Infinity))continue
    if(!ladder&&rise>t.mantleHeight)continue
    if(!s.grounded&&s.vy< -10)continue
    const score=gap+.8*(1-facing)
    if(score>=best)continue
    const move=gap-.018
    const ax=s.x-nx*move,az=s.z-nz*move
    const tx=s.x-nx*(gap+r+r+.145),tz=s.z-nz*(gap+r+r+.145)
    if(tx<b.l+r||tx>b.r-r||tz<b.n+r||tz>b.f-r)continue
    const duration=ladder?.42+rise*.32:.31+.17*rise+.086*gap
    const plan={x:s.x,y:s.y,z:s.z,ax,az,tx,ty:b.hi,tz,
      rise,ladder,duration,material:b.material,gap,elapsed:0,fraction:0}
    if(!safe(plan,world,t))continue
    best=score;result=plan
  }
  return result
}
export function climbTick(s,world,t,dt,emit){
  const plan=s.climb
  const before=plan.fraction
  plan.elapsed+=dt
  const f=plan.fraction=limit(plan.elapsed/plan.duration)
  const p=climbPoint(plan,f)
  if(!world.clear(p.x,p.y,p.z,t.radius,t.height)){
    s.climb=null;s.vy=0;s.grounded=false
    emit(s,'climbAbort')
    return
  }
  s.x=p.x;s.y=p.y;s.z=p.z
  if(plan.ladder)for(const at of [.26,.44,.61])if(before<at&&f>=at)emit(s,'grip')
  if(before<.70&&f>=.70)emit(s,'pull')
  if(f>=1){
    s.climb=null;s.grounded=true;s.material=plan.material
    s.grace=t.grace
    emit(s,'climbEnd',plan.rise)
  }
}
