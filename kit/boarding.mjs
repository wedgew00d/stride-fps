// STRIDE v0.8.0. Seekable transitions, exactly one owner of the input at a time.
// Measures are deck local. CPU only. A host can provide a driver proxy or a real adapter.
import {clamp} from './controller.mjs'
import {smooth} from './contact.mjs'
import {driverLink} from './carrier.mjs'
const mix=(x,y,t)=>x+(y-x)*t
const shortest=r=>Math.atan2(Math.sin(r),Math.cos(r))
const clips={hatch:{latch:70,end:153},pilot:{latch:154,end:330}}
export function createBoarding({host,driver,flush=()=>{},emit=()=>{},floor=1.2,
  hatchZ=3.407,railZ=1.36,seatZ=.48,eye=1.388}){
 const link=driverLink(host,flush)
 let track,door,opened,stick,leaving,aboard,neutral,busy
 function reset(){
   if(link.driver)link.release()
   track=null;door=0;opened=false;stick={right:0,forward:0}
   leaving=aboard=neutral=false;busy=true
 }
 reset()
 function focus(s,docked=true){
   if(track)return track.reverse?null:link.driver?'exit':track.tick<track.clip.latch?'cancel':null
   if(!docked||!s.grounded||s.slide||Math.abs(s.x)>.95||Math.abs(s.y-floor)>.08)return null
   if(!opened&&s.z>hatchZ-.5&&s.z<=hatchZ+1.08)return 'hatch'
   if(opened&&s.z<railZ+1.13&&s.z>seatZ)return 'pilot'
   return null
 }
 function use(s,docked=true){
   const id=focus(s,docked)
   if(!id)return false
   if(id==='exit'||id==='cancel'){
     track.reverse=true
     if(id==='exit'){
       link.release();track.from={x:0,z:railZ,yaw:0,pitch:-.09};leaving=true;emit('undock')
     }else flush()
     return true
   }
   const from={x:s.x,z:s.z,pitch:s.pitch,yaw:shortest(s.yaw)}
   track={id,tick:0,clip:clips[id],from,reverse:false,seat:0}
   s.running=s.low=s.duckToggle=s.prevLow=s.aiming=s.airSlide=false
   s.vx=s.vy=s.vz=s.speed=s.queued=s.slide=s.runGrace=s.climbQueue=0
   s.pendingSlide=null;s.pending={}
   flush();emit('sling')
   return true
 }
 // A neutral at the end of a transition counts even when the next frame already has new input.
 function route(cmd){
   busy=!!(Math.abs(cmd.right||0)>.06||Math.abs(cmd.forward||0)>.06||cmd.fire||cmd.jump)
   if(link.driver){
     const q=link.read(cmd)
     stick.right=clamp(q.right||0,-1,1);stick.forward=clamp(q.forward||0,-1,1)
   }else stick.right=stick.forward=0
   if(track)return {}
   if(neutral){
     neutral=busy
     if(neutral)return {}
   }
   return cmd
 }
 function step(s,docked=true){
   if(!track){
     if(opened)door=clamp(door+(docked?1:-1)/63)
     return
   }
   const {id,from,clip,reverse}=track,seat=id==='pilot'
   const t=track.tick=clamp(track.tick+(reverse?-1:1),0,seat?clip.latch:clip.end)
   const align=smooth(0,37,t),sit=track.seat=seat?smooth(62,111,t):0
   s.x=mix(from.x,0,align)
   s.z=mix(mix(from.z,seat?railZ:hatchZ,align),seatZ,sit)
   s.y=floor;s.yaw=from.yaw*(1-align)
   s.pitch=mix(from.pitch,seat?-.334:-.315,align)
   if(seat){
     s.pitch=mix(s.pitch,-.064,smooth(101,149,t))
     if(!reverse&&t===44||reverse&&t===58)emit('grip')
     if(!reverse&&t===110)emit('contact-pilot')
     if(!reverse&&t===clip.latch&&!link.driver){
       link.set(driver);if(!busy)link.read({})
       aboard=true;emit('online')
     }
     door=clamp(door+((docked&&t<51)?1:-1)/62)
   }else{
     door=smooth(71,132,t)
     if(!reverse&&t===49)emit('grip')
     if(t===70){opened=true;emit('hiss')}
     if(t===132)emit('pawl')
   }
   if((!seat&&t===clip.end)||(reverse&&t===0)){
     if(leaving){s.z=railZ;s.x=0;s.yaw=0;s.pitch=-.09}
     leaving=false;track=null;flush();neutral=busy
   }
 }
 function view(e,aspect=16/9){
   if(!track)return
   const {id,tick:t,clip,seat}=track
   const w=smooth(0,37,t)*(1-smooth(clip.end-35,clip.end,t))
   const lens= Math.max(61,Math.min(107,360/Math.PI*Math.atan(.61/aspect)))
   e.roll*=1-w
   e.fov=mix(e.fov,mix(Math.max(69,lens),lens,smooth(84,150,t)),w)
   e.y=mix(e.y,floor+mix(1.634,eye,seat)-(id==='pilot'?.058*Math.sin(Math.PI*seat):0),w)
 }
 return {reset,focus,use,route,step,view,get track(){return track},get door(){return door},
   get opened(){return opened},get driver(){return link.driver},get stick(){return stick},get aboard(){return aboard}}
}
