// RELAY 06 • playable host for the reusable kit. Every attachment is in world metres.
// The shutter only travels up. Its XZ footprint stays in the same boxWorld cells.
import {focusContact,createContactTrack,smooth} from '../kit/contact.mjs'
import {pilotSeat} from '../model/pilot.mjs'
import {clamp,STEP} from '../kit/controller.mjs'
export const A=-8.9, B=-7.35, PANEL=14.80, DECK=1.28, LIP=11.42, CONSOLE=9.03
export const RELAY={x:A,z:PANEL+1.07,pitch:-.21}
export const PILOT={x:B,y:DECK,z:CONSOLE+.82,pitch:-.35}
export const marks=[[-.53,.18],[.44,-.23],[.20,.29]]
const front={x:0,y:0,z:1}
export const jobs=[
  ['cell','セルを装着',-.302,1.396,.149,-.118,-.41,118,166],
  ['push','起動ボタンを押す',.104,1.505,.081,.035,-.29,69,119],
  ['lever','レバーを引く',.309,1.535,.164,.164,-.41,98,151],
  ['pilot','操縦桿を握る',0,DECK+1.34,0,0,-.265,78,139]
].map(([id,title,x,y,z,dx,pitch,latch,end],i)=>{
 const pilot=i===3,cx=pilot?B:A,cz=pilot?CONSOLE:PANEL
 return {id,title,action:id,owner:'relay',normal:front,x:cx+x,y,z:cz+z,range:pilot?1.49:1.44,
   height:.76,facing:.54,stand:{x:cx+dx,z:cz+(pilot?pilotSeat.setback:.60),pitch},clip:{latch,end,hold:pilot}}
})
export function createRelay(world,emit=()=>{}){
 const solid=(...p)=>world.add(...p,'steel')
 solid(A,1.46,PANEL-.29,1.10,2.92,.58)
 solid(A,.53,PANEL+.094,1.10,1.06,.188)
 solid(B+1.20,1.46,PANEL-.29,.40,2.92,.58)
 solid(B,2.8,PANEL-.29,2,.64,.58)
 solid(B,3.06,PANEL-.29,3.5,.34,.72)
 const door=solid(B,1.24,PANEL-.24,2,2.48,.125)
 door.dynamic=true
 const deck=solid(B,DECK/2,LIP-1.92,2.78,DECK,3.84)
 deck.climbable=true
 solid(B,DECK+.46,CONSOLE-.12,1.44,.92,.46)
 for(const side of [-1,1]){
    solid(B+side*.384,DECK+.973,CONSOLE+.206,.166,.115,.238)
    solid(B+side*pilotSeat.side,DECK+.951,CONSOLE-.004,.216,.112,.44)
    solid(B+side*1.095,DECK+1.58,CONSOLE-.733,.274,1.58,.308)
 }
 solid(B,DECK+1.31,7.821,2.32,2.62,.18)
 for(const side of [-1,1])solid(B+side*1.32,DECK+.47,LIP-2.06,.104,.94,3.48)
 const state={}
 let from=null,drive={},gateTick=0
 const track=createContactTrack((name,c)=>{
    if(name==='begin')emit('sling')
    if(name==='commit'){
      if(c.id!=='pilot')state.phase++
      else if(state.score===marks.length)Object.assign(state,{x:0,y:0,score:0,dwell:0,pulse:0})
      emit('contact-'+c.id)
    }
    if(name==='end'){drive={};emit('undock')}
 })
 function reset(atPilot=false){
   track.reset();gateTick=0;drive={}
   Object.assign(state,{phase:0,door:0,x:0,y:0,u:0,v:0,score:0,dwell:0,pulse:0})
   door.lo=0
   if(atPilot){state.phase=3;state.door=1;gateTick=135;door.lo=2.476}
 }
 reset()
 function focus(s,t){
   if(track.current||!s.grounded||s.slide||s.low||s.climb||Math.abs(s.y-(state.phase===3?DECK:0))>.01)return null
   const q=jobs[state.phase],at=q.stand
   if(Math.abs(s.x-at.x)>(q.id==='pilot'?.69:.87)||Math.cos(s.yaw)<.43)return null
   const eye={x:s.x,y:s.y+t.eye,z:s.z,yaw:s.yaw,pitch:s.pitch}
   const hit=focusContact(eye,[q],{boxes:world.boxes})
   if(!hit)return null
   // Check the entire short alignment path before accepting a use.
   const steps=Math.ceil(Math.hypot(at.x-s.x,at.z-s.z)/.05)
   for(let i=1;i<=steps;i++)if(!world.clear(s.x+(at.x-s.x)*i/steps,s.y,s.z+(at.z-s.z)*i/steps,t.radius,t.height))return null
   return hit
 }
 function begin(shown,s,t){
   const now=focus(s,t)
   if(!now||!track.begin(shown,now,now.clip))return false
   from={x:s.x,z:s.z,yaw:Math.atan2(Math.sin(s.yaw),Math.cos(s.yaw)),pitch:s.pitch,to:now.stand}
   s.pending={};s.queued=s.climbQueue=s.vx=s.vz=s.speed=s.runGrace=0
   s.pendingSlide=null;s.running=s.aiming=false
   return true
 }
 function pilot(c){
   const pilot=c?.holding
   const right=pilot?drive.right||0:0,forward=pilot?drive.forward||0:0
   const n=Math.max(1,Math.hypot(right,forward))
   state.u+=(right/n-state.u)*.16;state.v+=(forward/n-state.v)*.16
   state.pulse=Math.max(0,state.pulse-STEP)
   if(!pilot||state.score>=marks.length)return
   state.x=clamp(state.x+state.u*STEP*.95,-.92,.92)
   state.y=clamp(state.y+state.v*STEP*.95,-.39,.39)
   const [x,y]=marks[state.score]
   if(Math.hypot(x-state.x,y-state.y)<.115)state.dwell++
   else state.dwell=0
   if(state.dwell>=26){
     state.score++;state.dwell=0;state.pulse=.36
     emit(state.score===marks.length?'finish':'align')
   }
 }
 function step(s){
   const c=track.current
   if(c){
     const t=smooth(0,40,c.tick+(c.back?-1:1))
     s.x=from.x+(from.to.x-from.x)*t;s.z=from.z+(from.to.z-from.z)*t
     s.yaw=from.yaw*(1-t);s.pitch=from.pitch+(from.to.pitch-from.pitch)*t
     track.step()
     if(!c.back&&c.tick===(c.id==='pilot'?74:56)&&c.id!=='push')emit('pawl')
   }
   if(state.phase>=3&&gateTick<135){
     state.door=smooth(7,135,++gateTick)
     door.lo=2.476*state.door
     if(gateTick===135)emit('stop-gate')
   }
   pilot(track.current)
 }
 return {state,door,deck,focus,begin,step,reset,release:track.release,drive(cmd){drive=cmd},get current(){return track.current}}
}
// Motion of the socket itself, sampled independently of the presentation frame rate.
export function sampleRelay(state,c){
 const t=id=>c?.id===id?c.tick:0
 const load=state.phase>=1?1:smooth(73,105,t('cell'))
 const lift=smooth(57,79,t('cell'))*(1-smooth(100,118,t('cell')))
 const lever=state.phase>=3?1:smooth(59,98,t('lever'))
 const angle=.82+lever*1.50
 return {load,lift,angle,depth:smooth(58,69,t('push'))*(1-smooth(74,87,t('push'))),
   cell:[A-.302+load*.202,1.396+lift*.071,PANEL+.149+lift*.136],
   lever:[A+.309,1.415+.176*Math.cos(angle),PANEL+.034+.176*Math.sin(angle)]}
}
