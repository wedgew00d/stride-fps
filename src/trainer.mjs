// VT-08 Kestrel • local collision scene & flight lane. No rendering or browser APIs.
import {clamp,damp,STEP} from '../kit/controller.mjs'
import {boxWorld} from '../kit/world.mjs'
import {createBoarding} from '../kit/boarding.mjs'
import {carrierFrame} from '../kit/carrier.mjs'
import {smooth} from '../kit/contact.mjs'
export const BOARD={x:0,z:13.3,pitch:.035}
export const checkpoints=[{x:0,d:14},{x:-2.15,d:31},{x:2.15,d:48}]
export function makeDeck(){
 const w=boxWorld()
 const add=(...a)=>w.add(...a,'steel')
 add(0,-.3,12,16,.6,18)
 add(0,.6,2.8,6.8,1.2,4.2)
 add(0,.8,-.6,2.5,.8,2.6)
 const ramp=add(0,.6,7.3,2.64,1.2,4.8)
 ramp.slope=-.25;ramp.heightAt=(_,z)=>clamp((9.7-z)*.25,0,1.2)
 for(let i=0;i<6;i++)add(2.17,.1*(i+1),9.3-.8*i,1.44,.2*(i+1),.8)
 for(const x of [-1.39,1.39,2.95])add(x,1.6,7.3,.105,3.2,4.8).noShadow=true
 for(const i of [-1,1]){
   add(i*3.38,2,3.42,.09,4,3).noShadow=true
   add(i*1.105,2.79,.55,.21,3.26,4.5)
   add(i*2.32,2.66,2.66,2.17,3,.23)
   add(i*7.9,1.6,12,.15,3.2,18)
 }
 add(0,1.6,20.87,16,3.2,.21)
 // The outer dock rail has a single 6.8 m cut-out.
 for(const i of [-1,1])add(i*5.7,1.6,3.1,4.6,3.2,.2)
 add(0,2.48,-.06,2.31,2.9,2.14)
 add(0,3.925,.78,2.5,.45,4.51)
 const door=add(0,2.48,2.852,2.13,2.9,.614)
 const floor=(x,y,z)=>{
   let high=-Infinity
   for(const b of w.boxes){
     if(b.noShadow||x<b.l||x>b.r||z<b.n||z>b.f)continue
     const h=b.heightAt?b.heightAt(x,z):b.hi
     if(h<=y+.391&&h>high)high=h
   }
   return high
 }
 floor.gradient=(x,y,z)=>x>=ramp.l&&x<=ramp.r&&z>=ramp.n&&z<=ramp.f?ramp.slope:0
 return {...w,floor,seal(closed){door.lo=closed?1.03:5;door.hi=closed?3.93:5}}
}
export function trainer({emit=()=>{},flush=()=>{}}={}){
 const world=makeDeck()
 let f,last,returning,frame,driver,done
 const board=createBoarding({emit,flush,host:{setDriver(next){driver=next}},driver:{id:'VT-08'}})
 function reset(){
   board.reset();world.seal(true)
   f={x:0,y:0,z:0,yaw:0,bank:0,v:0,lateral:0,count:0,power:0,angle:0,miss:false,time:0}
   frame=carrierFrame(f);last=frame.snapshot;returning=null;done=false
 }
 reset()
 function step(s){
   board.step(s,!returning)
   f.time+=STEP
   const {stick}=board
   if(driver){
     f.v=damp(f.v,stick.forward*(stick.forward<0?8:13),3.3,STEP)
     f.lateral=damp(f.lateral,stick.right*5.1,5,STEP)
     f.x=clamp(f.x+f.lateral*STEP,-6,6)
     f.z=clamp(f.z-f.v*STEP,-55,0)
     f.miss=false
     const cp=checkpoints[f.count]
     if(cp&&-f.z>=cp.d){
       if(Math.abs(f.x-cp.x)<=3.45){
         f.count++;emit(f.count===3?'finish':'gate')
       }else{f.z=-cp.d;f.miss=true}
     }
     if((f.z<=-55||f.miss)&&f.v>0||f.z>=0&&f.v<0)f.v=0
     if(Math.abs(f.x)>=6&&Math.sign(f.lateral)===Math.sign(f.x))f.lateral=0
     const lift=smooth(0,10,-f.z)
     f.y=damp(f.y,.6+lift*(2.8+.28*Math.sin(f.z*.32))+.065*Math.sin(s.tick*.018),3.2,STEP)
     f.yaw=damp(f.yaw,-.039*f.lateral+.045*Math.sin(-f.z*.14)*lift,3.2,STEP)
     f.bank=damp(f.bank,-.026*f.lateral,4.8,STEP)
   }else if(returning){
     const q=returning,t=clamp(++q.tick/q.end),k=1-smooth(0,.96,t)
     // Ease back to the exact dock transform; keep the sill sealed until fully stopped.
     for(const key of ['x','z','yaw','bank'])f[key]=q[key]*k
     f.y=q.y*(1-smooth(.21,1,t))+.52*Math.sin(t*Math.PI)
     f.v=t<.96?-q.z*6*(t/.96)*(1-t/.96)/(.96*q.end*STEP):0;f.lateral=0
     if(t>=1){f.y=0;returning=null;emit('pawl')}
   }
   f.power=damp(f.power,(driver||returning)? .45+.55*clamp(Math.abs(f.v)/13):0,3.4,STEP)
   f.angle=(f.angle+STEP*(1+f.power*17))%(2*Math.PI)
   frame=carrierFrame(f,last);last=frame.snapshot
   world.seal(board.door<.98||!!returning)
   if(!done&&f.count===3&&!board.track&&!returning&&s.z>=9.87&&s.y<.05&&s.grounded){
     emit('finish');done=true
   }
 }
 function use(s){
   const held=!!driver
   if(!board.use(s,!returning))return false
   if(held)returning={...f,tick:0,end:Math.ceil(245+Math.abs(f.z)*7)}
   return true
 }
 return {board,world,use,step,reset,focus:s=>board.focus(s,!returning),get frame(){return frame},
   get f(){return f},get returning(){return !!returning},get done(){return done}}
}
