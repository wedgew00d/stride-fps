// STRIDE · optional, deterministic action layer. Time in seconds. A training range supplies
// spare magazines without limit. Hosts resolve "shot" and "strike" in their own world.
export const WEAPONS=Object.freeze([
  Object.freeze({id:'SR-17',automatic:true,capacity:30,interval:.117,reload:1.46,insert:.69}),
  Object.freeze({id:'VX-9',automatic:false,capacity:12,interval:.179,reload:1.08,insert:.65})
])
const timing={swap:.40,melee:.445}
const eps=1e-9
export function createArsenal(){
  const s={},events=[]
  let pending,held,requested,life,trigger
  function emit(kind){events.push({type:kind,slot:s.slot,ammo:s.ammo[s.slot]})}
  function ready(){
    s.action='ready'
    s.elapsed=s.duration=s.progress=0
  }
  function clearInput(){
    pending={};requested=null;life=trigger=0;held=false
  }
  function reset(){
    clearInput()
    s.slot=0
    s.ammo=WEAPONS.map(w=>w.capacity)
    s.lock=0;events.length=0
    ready()
  }
  function queue(cmd={}){
    for(const k of ['reload','swap','melee'])if(cmd[k])pending[k]=true
    if(cmd.shot||cmd.fire&&!held)pending.shot=true
    held=!!cmd.fire
  }
  function begin(kind){
    s.action=kind;s.progress=s.elapsed=0
    s.duration=kind==='reload'?WEAPONS[s.slot].reload:timing[kind]
    trigger=0;life=0;requested=null
    emit(kind)
  }
  function animate(dt){
    if(s.action==='ready')return
    const prev=s.progress
    s.elapsed+=dt
    const u=s.progress=Math.min(1,s.elapsed/s.duration)
    const cross=t=>prev<t-eps&&u>=t-eps
    if(s.action==='reload'){
      const w=WEAPONS[s.slot]
      if(cross(.235))emit('magOut')
      if(cross(w.insert)){
        s.ammo[s.slot]=w.capacity
        emit('magIn')
      }
      if(cross(.835))emit('rack')
    }else if(s.action==='swap'&&cross(.5)){
      s.slot=1-s.slot;emit('equip')
    }else if(s.action==='melee'&&cross(.32))emit('strike')
    if(u>=1-eps){ready();emit('ready')}
  }
  function update(dt,enabled=true){
    events.length=0
    s.lock=Math.max(0,s.lock-dt)
    if(!enabled){clearInput();ready();return events}
    animate(dt)
    const req=pending.melee?'melee':pending.swap?'swap':pending.reload?'reload':null
    if(req){requested=req;life=.17}
    if(pending.shot)trigger=.145
    const w=WEAPONS[s.slot]
    // A reload can be interrupted. The new magazine is only usable once it seats.
    if(s.action==='reload'&&(req==='melee'||req==='swap'||pending.shot&&s.ammo[s.slot]>0)){
      ready();emit('cancel')
    }
    if(s.action==='ready'&&requested){
      if(requested!=='reload'||s.ammo[s.slot]<w.capacity)begin(requested)
      requested=null
    }
    if(s.action==='ready'&&s.lock<=eps){
      if(!s.ammo[s.slot])begin('reload')
      else if(trigger>0||w.automatic&&held){
        s.ammo[s.slot]--;s.lock=w.interval;trigger=0
        emit('shot')
      }
    }
    if((life-=dt)<=0)requested=null
    trigger=Math.max(0,trigger-dt)
    pending={}
    return events
  }
  reset()
  return {state:s,queue,update,reset,clearInput,get current(){return WEAPONS[s.slot]}}
}

// Score one visible target in the short forward arc when the fist actually connects.
export function meleeTarget(eye,targets,visible=()=>true,reach=2.2,halfAngle=34){
  const c=Math.cos(eye.pitch),fx=c*Math.sin(eye.yaw),fz=-c*Math.cos(eye.yaw),fy=Math.sin(eye.pitch)
  const threshold=Math.cos(halfAngle*Math.PI/180)
  let best=null,score=Infinity
  for(const q of targets){
    if(q.hit||q.enabled===false)continue
    const dx=q.x-eye.x,dy=q.y-eye.y,dz=q.z-eye.z,d=Math.hypot(dx,dy,dz)
    if(d>reach||d<.001)continue
    const dot=(fx*dx+fy*dy+fz*dz)/d
    const rank=d+3*(1-dot)
    if(dot>=threshold&&rank<score&&visible(eye,q)){
      best=q;score=rank
    }
  }
  return best
}
