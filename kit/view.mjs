import {STEP,clamp,damp} from './controller.mjs'
// This state is disposable. Presentation never writes to the character or aim angles.
export function newView(s,t){
  return {eye:t.eye,lift:0,drop:0,dropV:0,bob:0,lean:0,fast:0,ads:0,slide:0,climbing:0,
    prev:[s.x,s.y,s.z],prevEye:t.eye,prevLift:0,prevDrop:0,prevStride:0}
}
export function viewStep(v,s,t,offset=0){
  const dt=STEP
  v.prevEye=v.eye
  v.prevLift=v.lift
  v.prevDrop=v.drop
  for(let i=offset;i<s.events.length;i++){
    const e=s.events[i]
    if(e.type==='stepHeight')v.lift=clamp(v.lift-e.intensity,-.4,.32)
    if(e.type==='land')v.dropV=-Math.min(5.3,e.intensity*.47)
    if(e.type==='climbEnd')v.dropV=-1.7
    if(e.type==='jump')v.dropV=-.85
  }
  v.dropV+=(-410*v.drop-32*v.dropV)*dt
  v.drop+=v.dropV*dt
  v.lift=damp(v.lift,0,21,dt)
  v.eye=damp(v.eye,s.airSlide?t.eye-.046:s.slide?t.slideEye:s.low?t.lowEye:t.eye,s.airSlide?10:s.slide?24:18,dt)
  v.ads=damp(v.ads,s.aiming?1:0,24,dt)
  v.bob=damp(v.bob,s.grounded&&!s.slide?clamp(s.speed/6.5):0,14,dt)
  v.fast=damp(v.fast,s.running||s.slide||!s.grounded?clamp((s.speed-4.9)/(t.run-4.9)):0,13,dt)
  v.climbing=damp(v.climbing,s.climb?1:0,s.climb?32:17,dt)
  v.slide=damp(v.slide,s.airSlide?.74:s.slide?1:0,19,dt)
  v.lean=damp(v.lean,clamp((Math.cos(s.yaw)*s.vx+Math.sin(s.yaw)*s.vz)/6.8,-1,1),16,dt)
  v.prev[0]=v.px??v.prev[0];v.prev[1]=v.py??v.prev[1];v.prev[2]=v.pz??v.prev[2]
  v.px=s.x;v.py=s.y;v.pz=s.z
  v.prevStride=v.stride||0
  v.stride=s.stride
}
export function sampleView(v,s,{motion=.7,fov=103,fovGain=6.4,aspect=16/9}={}){
  const u=clamp(s.clock/STEP),mix=(a,b)=>a+(b-a)*u
  const p=mix(v.prevStride,v.stride||0)*Math.PI
  const weight=v.bob*motion*(1-v.ads*.9)
  const dx=Math.sin(p)*.022*weight, drop=mix(v.prevDrop,v.drop)*motion
  const hf=fov+(v.fast*fovGain+(s.airSlide?2.1*v.slide:0)*motion)*(1-v.ads)-v.ads*23
  const vf=360/Math.PI*Math.atan(Math.tan(hf*Math.PI/360)/(16/9))
  const f=s.climb?.fraction||0
  const pull=Math.sin(Math.PI*f)
  const shift=s.climb?.ladder?Math.sin(f*7*Math.PI)*pull:0
  // Keep the lip in view through hand contact. Compress the torso on the pull, after the reach.
  const catchUp=clamp((f-.17)/.21)
  const compress=s.climb?.ladder?.51:(.51+.17*(1-f))*catchUp*catchUp*(3-2*catchUp)
  const reach=s.climb&&!s.climb.ladder?.125*Math.sin(Math.PI*clamp(f/.34))**2:0
  const eye=mix(v.prevEye,v.eye)+mix(v.prevLift,v.lift)+drop+Math.sin(p*2-.56)*.019*weight-pull*compress+shift*.041*motion
  return {
    x:mix(v.prev[0],s.x)+Math.cos(s.yaw)*dx,
    y:Math.min(mix(v.prev[1],s.y)+eye,(s.ceiling??Infinity)-.08),
    z:mix(v.prev[2],s.z)+Math.sin(s.yaw)*dx,
    yaw:s.yaw,pitch:s.pitch+drop*.09+(reach-.22*pull+.105*Math.sin(f*2*Math.PI))*motion+Math.sin(2*p)*.0012*weight,
    roll:motion*(shift*.027-.021*pull-v.lean*.022-v.slide*.038+Math.sin(p)*v.bob*.004)*(1-v.ads*.82),
    fov:Math.min(96,vf+Math.max(0,1.23-aspect)*22),phase:p,weight,drop
  }
}
