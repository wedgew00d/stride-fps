import { findClimb, climbTick } from './traversal.mjs'
// STRIDE 0.3.0 — metres, seconds, radians. Right handed, Y up, yaw 0 looks down -Z.
// No renderer, DOM, clock or shared character state. Input + world adapter → motion + events.
export const STEP=1/120
export const clamp=(n,lo=0,hi=1)=>Math.max(lo,Math.min(hi,n))
export const damp=(x,to,k,dt)=>x+(to-x)*(1-Math.exp(-k*dt))
const core={
  walk:5.28, run:8.95, duck:2.72, aim:2.46, back:.85,
  accel:58, runAccel:52, brake:63, reverse:80,
  jump:7.25, gravity:23.2, air:16.8, airCap:10.6,airKick:1.65,
  grace:.092, buffer:.126, slideThreshold:6.4, slideKick:1.30, slideCap:10.45,
  slideBuffer:.115, slideTime:.67, slideDrag:.61, slideTurn:1.21, slideCooldown:.94,
  slideWait:.31, climbReach:1.08, mantleHeight:2.45, ladderHeight:4.6,
  radius:.305, height:1.81, lowHeight:1.16, stepUp:.39, stepDown:.34,
  eye:1.666, lowEye:1.033, slideEye:.866
}
export const PROFILES=Object.freeze({
  CORE:Object.freeze(core),
  SNAP:Object.freeze({...core,walk:5.08,run:8.55,accel:77,runAccel:70,brake:94,reverse:115,
    jump:6.95,gravity:24.6,air:10,airCap:9.7,airKick:1.05,slideTime:.54,slideDrag:.95,slideKick:.9,slideCap:9.55}),
  FLOW:Object.freeze({...core,walk:5.48,run:9.35,accel:54,runAccel:50,brake:52,reverse:74,
    jump:7.45,gravity:22.6,air:22,airCap:12.2,airKick:2.4,slideKick:2.05,slideCap:11.8,
    slideTime:.83,slideDrag:.32,slideTurn:1.47,slideCooldown:.90})
})
export function spawn({x=0,y=0,z=0,yaw=0,pitch=0,grounded=true}={},t=core){
  return {x,y,z,yaw,pitch,grounded,vx:0,vy:0,vz:0,speed:0,material:'stone',
    height:t.height,low:false,prevLow:false,duckToggle:false,holdSlide:false,slide:0,cooldown:0,queued:0,
    airSlide:false,airUsed:false,pendingSlide:null,fixedSlide:false,slideX:0,slideF:1,runGrace:0,climb:null,climbQueue:0,
    pending:{},stride:0,
    grace:grounded?t.grace:0,running:false,aiming:false,tick:0,clock:0,events:[]}
}
export function turn(s,dx,dy){
  s.yaw+=dx
  s.pitch=clamp(s.pitch+dy,-1.51,1.51)
}
function emit(s,type,intensity=1){
  s.events.push({type,intensity,tick:s.tick,material:s.material,x:s.x,y:s.y,z:s.z})
}
function groundDrive(s,t,dx,dz,speed,sprint){
  const idle=dx===0&&dz===0, reverse=s.vx*dx+s.vz*dz<-.05
  const a=idle?t.brake:reverse?t.reverse:sprint?t.runAccel:t.accel
  const ax=dx*speed-s.vx,az=dz*speed-s.vz
  const f=Math.min(1,a*STEP/(Math.hypot(ax,az)||1))
  s.vx+=ax*f
  s.vz+=az*f
}
function airDrive(s,t,dx,dz,speed){
  // Only add the missing component along the wish direction. A look turn alone cannot
  // rotate velocity. The cap limits diagonal gain without cutting existing momentum.
  const mag=Math.hypot(dx,dz)
  if(mag<.01)return
  const dot=(s.vx*dx+s.vz*dz)/mag
  const gain=clamp(speed*mag-dot,0,t.air*STEP*mag)
  s.vx+=dx*gain/mag
  s.vz+=dz*gain/mag
  const limit=Math.max(t.airCap,s.speed)
  const scale=limit/Math.max(limit,Math.hypot(s.vx,s.vz))
  s.vx*=scale
  s.vz*=scale
}
function beginClimb(s,plan,t){
  s.climb=plan
  s.vx=s.vy=s.vz=s.speed=s.grace=s.queued=s.climbQueue=s.slide=s.runGrace=0
  s.height=t.height
  s.airSlide=s.airUsed=s.grounded=s.duckToggle=s.low=s.aiming=s.running=false
  s.pendingSlide=null
  s.ceiling=Infinity
  emit(s,'grab',plan.rise)
}
function launchSlide(s,t,right,forward,forced){
  // A double-tap explicitly chooses the new heading, even when the old velocity is transverse.
  // An ordinary crouch during a run preserves the actual direction of travel.
  const v=Math.min(t.slideCap,s.speed+t.slideKick)
  if(forced){
    const sin=Math.sin(s.yaw),cos=Math.cos(s.yaw)
    s.vx=(cos*right+sin*forward)*v
    s.vz=(sin*right-cos*forward)*v
  }else{
    const gain=Math.max(1,v/Math.max(.001,s.speed))
    s.vx*=gain;s.vz*=gain
  }
  const length=Math.hypot(right,forward)
  s.fixedSlide=forced
  s.slideX=length?right/length:0
  s.slideF=length?forward/length:1
  s.slide=t.slideTime;s.cooldown=t.slideCooldown
  s.duckToggle=false;s.pendingSlide=null
  emit(s,'slide')
}
// A horizontal impulse once per flight. Never write vertical speed or gravity here.
// C follows the horizontal view, preserving some strafe. A double-tap picks an exact heading.
function launchAirSlide(s,t,dir,holdOnly){
  const x=dir?.right||0, f=dir?.forward||0, norm=Math.hypot(x,f)
  const side=norm?x/norm:0, front=norm?f/norm:1
  const cs=Math.cos(s.yaw),sn=Math.sin(s.yaw)
  const dx=cs*side+sn*front,dz=sn*side-cs*front
  const speed=Math.max(s.speed,Math.min(t.airCap,Math.max(t.run,s.speed)+t.airKick))
  const lateral=norm?0:clamp((s.vz*dx-s.vx*dz)*.42,-speed*.4,speed*.4)
  const along=Math.sqrt(Math.max(0,speed*speed-lateral*lateral))
  s.vx=dx*along-dz*lateral
  s.vz=dz*along+dx*lateral
  s.airSlide=s.airUsed=true
  s.duckToggle=false;s.pendingSlide=null;s.holdSlide=holdOnly
  s.slideX=side;s.slideF=front;s.fixedSlide=!!norm
  emit(s,'airSlide',speed)
}
export function step(s,input,world,t=core){
  const dt=STEP
  s.tick++
  if(s.climb){
    climbTick(s,world,t,dt,emit)
    return s
  }
  if(input.interact)s.climbQueue=.21
  if(s.climbQueue>0){
    const plan=findClimb(s,world,t)
    if(plan){beginClimb(s,plan,t);return s}
    s.climbQueue=Math.max(0,s.climbQueue-dt)
  }
  if(input.jump)s.queued=t.buffer
  const rx=input.right||0, ry=input.forward||0
  const norm=Math.max(1,Math.hypot(rx,ry))
  let right=rx/norm,forward=ry/norm
  const cs=Math.cos(s.yaw),sn=Math.sin(s.yaw)
  s.grace=s.grounded?t.grace:Math.max(0,s.grace-dt)
  s.cooldown=Math.max(0,s.cooldown-dt)
  s.runGrace=s.running&&s.speed>t.slideThreshold?.10:Math.max(0,s.runGrace-dt)
  const held=!!input.low
  const canStand=()=>world.clear(s.x,s.y,s.z,t.radius,t.height)
  if(input.stand)s.duckToggle=false
  const sprintIntent=(input.omni||input.run&&forward>.38)&&!input.aim
  const press=input.lowTap||input.lowPress||held&&!s.prevLow
  const forced=input.slideDir
  const canJumpNow=s.queued>0&&(s.grounded||s.grace>0)&&canStand()
  const airRequest=t.airKick>0&&(!s.grounded||canJumpNow)&&(press||forced)
  if(s.airSlide&&s.holdSlide&&!held)s.airSlide=false
  if(airRequest){
    if(!s.airUsed)launchAirSlide(s,t,forced,!!(!input.lowTap&&!forced))
  }else if(input.lowTap&&(s.duckToggle||s.slide||s.pendingSlide)){
    s.duckToggle=false;s.slide=0;s.pendingSlide=null
  }else if((press||forced)&&!s.slide){
    const blocked=s.grounded&&s.speed<1&&
      !world.clear(s.x+(cs*right+sn*forward)*.09,s.y,s.z+(sn*right-cs*forward)*.09,t.radius,t.height)
    const wantsSlide=!blocked&&(forced||s.speed>t.slideThreshold||sprintIntent||s.runGrace>0)
    const grace=!s.grounded?t.slideBuffer:t.slideWait
    if(wantsSlide&&t.slideTime>0&&s.cooldown<=grace){
      const len=forced?Math.hypot(forced.right,forced.forward):0
      s.duckToggle=false
      s.pendingSlide={seconds:grace,forced:!!len,
        x:len?forced.right/len:right,f:len?forced.forward/len:forward,
        latch:!!input.lowTap,holdOnly:!input.lowTap&&!forced}
    }else if(input.lowTap)s.duckToggle=true
  }
  if(!held&&s.pendingSlide?.holdOnly)s.pendingSlide=null
  if(s.pendingSlide){
    const q=s.pendingSlide
    // Let the motor reach speed before lowering the body, even on the very first run tick.
    if(s.grounded&&!s.cooldown&&s.speed>t.slideThreshold){
      s.holdSlide=q.holdOnly
      launchSlide(s,t,q.x,q.f,q.forced)
    }else if((q.seconds-=dt)<=0||input.aim){
      s.duckToggle=q.latch
      s.pendingSlide=null
    }else if(q.forced||!right&&!forward){
      right=q.x;forward=q.f
    }
  }
  s.prevLow=held
  if(!s.grounded||s.speed<3.35||s.slide&&s.holdSlide&&!held)s.slide=0
  if(canJumpNow){
    s.vy=t.jump
    s.grounded=false
    s.grace=s.queued=s.slide=0
    s.duckToggle=false;s.pendingSlide=null
    emit(s,'jump')
  }
  s.queued=Math.max(0,s.queued-dt)
  s.low=!!(s.airSlide||s.slide||s.duckToggle||held&&!s.pendingSlide||s.low&&!canStand())
  s.height=s.low?t.lowHeight:t.height
  s.aiming=!!input.aim
  const omni=!!input.omni||!!s.pendingSlide?.forced
  const sprint=(omni||input.run&&forward>.38||!!s.pendingSlide)&&!s.aiming&&!s.low&&!!(forward||right)
  const speed=(s.airSlide?t.run:s.aiming?t.aim:s.low?t.duck:sprint?t.run:t.walk)*(forward<0&&!omni?t.back:1)
  const dx=cs*right+sn*forward,dz=sn*right-cs*forward
  if(s.slide>0){
    s.slide=Math.max(0,s.slide-dt)
    const friction=Math.exp(-dt*(t.slideDrag+.52*(1-s.slide/t.slideTime)))
    const bend=s.fixedSlide?0:(right*s.slideF-forward*s.slideX)*t.slideTurn*dt, x=s.vx
    s.vx=(x-s.vz*bend)*friction
    s.vz=(s.vz+x*bend)*friction
  }else if(s.grounded)groundDrive(s,t,dx,dz,speed,sprint)
  else airDrive(s,t,dx,dz,speed)
  const wasGrounded=s.grounded, oldY=s.y
  const impact=Math.max(0,-s.vy+dt*t.gravity)
  world.move(s,t,dt)
  s.speed=Math.hypot(s.vx,s.vz)
  s.running=sprint&&s.grounded
  if(!s.grounded)s.slide=0
  else{
    if(s.airSlide&&s.speed>3.35&&t.slideTime>0){
      // Reuse current horizontal velocity. Do not apply a second kick on contact.
      s.slide=t.slideTime;s.cooldown=t.slideCooldown
      emit(s,'slide')
    }
    s.airSlide=s.airUsed=false
  }
  if(s.pendingSlide&&s.grounded&&s.speed<.02&&!world.clear(s.x+dx*.09,s.y,s.z+dz*.09,t.radius,t.height)){
    // If a wall already stopped the player, do not spend the buffer running into it.
    s.duckToggle=s.pendingSlide.latch
    s.pendingSlide=null
  }
  if(!wasGrounded&&s.grounded&&impact>2.7)emit(s,'land',impact)
  if(wasGrounded&&s.grounded&&Math.abs(oldY-s.y)>.002)emit(s,'stepHeight',s.y-oldY)
  if(s.grounded&&!s.slide){
    const last=s.stride
    s.stride+=s.speed*(s.low?.88:s.running?.47:.60)*dt
    if(Math.floor(last)!==Math.floor(s.stride)&&s.speed>1.1)emit(s,'foot',s.speed)
  }
  return s
}
// One call per displayed frame. Store press edges across zero-tick frames.
// The callback receives all tick events even when a render spans multiple ticks.
export function advance(s,input,dt,world,t=core,afterTick){
  s.events.length=0
  const cmd={...input}
  const edges=['jump','interact','lowTap','lowPress','slideDir','stand']
  for(const key of edges)if(input[key])s.pending[key]=input[key]
  s.clock+=clamp(dt,0,.125)
  while(s.clock+1e-10>=STEP){
    const offset=s.events.length
    for(const key of edges){cmd[key]=s.pending[key];s.pending[key]=false}
    step(s,cmd,world,t)
    s.clock-=STEP
    afterTick?.(s,offset)
  }
  return s.events
}
export function locomotion(s){
  return s.climb?(s.climb.ladder?'CLIMB':'MANTLE'):s.airSlide?'AIR SLIDE':s.slide?'SLIDE':!s.grounded?(s.vy>0?'JUMP':'AIR'):s.low?'CROUCH':s.aiming?'ADS':
    s.speed<.04?'IDLE':s.running?'SPRINT':'MOVE'
}

