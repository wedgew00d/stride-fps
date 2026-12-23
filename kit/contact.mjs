// STRIDE 0.6 • portable interaction selection & timeline. Metres, Y up, -Z forward.
// Request the same action that was offered to the player. Don't retarget an edge.
import {visibleThroughBoxes} from './assist.mjs'
export function focusContact(eye,sockets,{boxes=[],visible,previous}={}){
  let pick=null,rank=Infinity
  const cp=Math.cos(eye.pitch),fx=Math.sin(eye.yaw)*cp,fy=Math.sin(eye.pitch),fz=-Math.cos(eye.yaw)*cp
  for(const q of sockets){
    if(q.enabled===false)continue
    const x=q.x-eye.x,y=q.y-eye.y,z=q.z-eye.z,dist=Math.hypot(x,y,z)
    if(dist<.04||dist>(q.range??1.25)||Math.abs(y)>(q.height??.65))continue
    const dot=(fx*x+fy*y+fz*z)/dist
    if(dot<(q.facing??.78))continue
    if(q.normal&&x*q.normal.x+y*q.normal.y+z*q.normal.z>=0)continue
    if(!(visible?visible(eye,q):visibleThroughBoxes(boxes,eye,q)))continue
    const score=1-dot+.08*dist-(previous?.id===q.id?.035:0)
    if(score<rank-1e-8||Math.abs(score-rank)<1e-8&&q.id<pick.id){
      pick={...q,dist};rank=score
    }
  }
  return pick
}
export const sameContact=(a,b)=>!!a&&!!b&&a.id===b.id&&a.action===b.action&&a.owner===b.owner
export function smooth(a,b,time){
  const k=Math.max(0,Math.min(1,(time-a)/(b-a)))
  return k*k*(3-2*k)
}
// Integer tick events. A press before latch rewinds, one during a hold releases.
// A host can advance any number of ticks before drawing. Seeking the pose is silent.
export function createContactTrack(emit=()=>{}){
  let current=null
  function begin(shown,now,clip){
    if(current||!sameContact(shown,now)||!clip)return false
    const {latch,end,hold=false}=clip
    if(!Number.isInteger(latch)||!Number.isInteger(end)||latch<1||end<=latch)throw RangeError('Expected 0 < latch < end in integer ticks')
    current={id:now.id,action:now.action,owner:now.owner,clip:{latch,end,hold},tick:0,latched:false,holding:false,back:false}
    emit('begin',current)
    return true
  }
  function release(){
    const c=current
    if(!c||c.back)return
    if(c.holding){c.holding=false;emit('release',c)}
    else if(!c.latched){c.back=true;emit('cancel',c)}
  }
  function step(){
    const c=current
    if(!c||c.holding)return
    c.tick+=c.back?-1:1
    if(!c.back&&c.tick===c.clip.latch){
      c.latched=true;c.holding=c.clip.hold
      emit('commit',c)
    }
    if(c.tick<=0||c.tick>=c.clip.end){
      current=null;emit('end',c)
    }
  }
  return {get current(){return current},begin,step,release,reset(){current=null}}
}
