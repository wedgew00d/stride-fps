// STRIDE 0.8.0 | Body Awareness. Render-only leg targets. Y up, -Z forward, metres.
// Feed every fixed step, including those falling between two draws. Never writes to player/view.
import {STEP,clamp,damp} from './controller.mjs'
import {smooth} from './contact.mjs'
const {sin,cos,PI,hypot,max,min,abs}=Math
const mix=(a,b,t)=>a+(b-a)*t
export const pilotBuild=Object.freeze({thigh:.451,shin:.444,stance:.112,ankle:.096,hips:.954})
export function seatWeight(track){
 if(track?.id!=='pilot')return 0
 if(track.seat!=null)return track.seat
 const {tick,clip}=track
 return smooth(6,64,tick)*(1-smooth(clip.latch+5,clip.end-3,tick))
}
// Contact on a box top. A host may instead supply a ray cast against a walkable mesh.
export function deckProbe(world){
 return (x,y,z)=>{
   let top=-Infinity
   for(const b of world.boxes)if(x>=b.l&&x<=b.r&&z>=b.n&&z<=b.f&&b.hi<=y+.39&&b.hi>top)top=b.hi
   return top
 }
}
export function createBodyMotion({floor,build=pilotBuild}={}){
 let run,pace,low,air,glide,boost,side,fore,landing,stepIndex,last,stride,bend
 const plants=[null,null],previous=[null,null]
 function reset(){
   run=pace=low=air=glide=boost=side=landing=bend=0
   fore=1;stepIndex=last=-1;stride=0;plants.fill(null);previous.fill(null)
 }
 reset()
 function step(s,v,track=null){
   if(s.tick<last)reset()
   const angle=s.yaw,cs=cos(angle),sn=sin(angle)
   const dx=s.vx*cs+s.vz*sn,df=s.vx*sn-s.vz*cs,speed=s.speed
   const walking=s.grounded&&!s.slide&&!s.climb&&!track
   const climb=s.climb,up=climb?.fraction||0,hook=sin(up*PI)
   const seat=seatWeight(track)
   const once=s.tick!==last
   if(once){
     last=s.tick
     const to=(a,b,k=19)=>damp(a,b,k,STEP)
     if(s.events?.some(e=>e.tick===s.tick&&e.type==='land'))landing=1
     landing=to(landing,0,14)
     bend=to(bend,landing,34)
     pace=to(pace,walking?smooth(.09,2.1,speed):0,walking?25:17)
     run=to(run,s.running?1:0)
     low=to(low,s.low&&!s.airSlide&&!s.slide?1:0)
     glide=to(glide,s.slide?1:0,21)
     boost=to(boost,s.airSlide?1:0,20)
     air=to(air,!s.grounded&&!climb?1:0,22)
     if(speed>.08){
       side=to(side,dx/speed,32);fore=to(fore,df/speed,32)
     }
     if(walking)stride=s.stride
     if(!walking||speed<.14||Math.abs(Math.floor(stride)-stepIndex)>1)plants.fill(null)
     stepIndex=Math.floor(stride)
   }
   const phase=stride*PI
   const carry=(1-glide)*(1-seat)
   // While the hands push down on the ledge, fold at the waist. The existing camera
   // and lip targets both drop relative to the capsule before the feet clear the edge.
   const press=climb?(climb.ladder?smooth(.535,.636,up)*(1-smooth(.651,.766,up)):
     smooth(.357,.492,up)*(1-smooth(.531,.674,up))):0
   let y=mix(build.hips,.458,low)-press*(climb?.ladder ? .105 : .197)
   y=mix(y,.211,glide)-bend*.125*(1-glide)-hook*.20-air*.092*(1-glide)
   y-=pace*(.044+.03*run+.021*cos(phase*2-.7))
   const pelvis=[-.022*sin(phase+.6)*pace,mix(y,.849,seat),mix(.069+.097*low+.055*glide+.026*hook,.058,seat)]
   const feet=[]
   for(const [i,d] of [-1,1].entries()){
     const q=(stride+i)%2
     const span=mix(mix(1/.60,1/.47,run),1/.88,low)
     const duration=mix(.37,.29,run)
     const reach=span*duration*.5
     const swing=clamp((q-duration)/(2-duration)),lift=sin(PI*swing)
     let along=(reach-span*q)
     if(q>duration){
       const t=swing
       along=mix(reach-span*duration,reach,t*t*(3-2*t))-(.16+.083*run)*sin(2*PI*t)
     }
     const neutral=-.045+d*.092
     let x=d*(.167+low*.019)+side*along*pace
     let z=neutral*(1-.74*pace)-fore*along*pace
     let h=(.117+.245*run)*lift*lift*pace*(1-.38*low)
     let tip=-.61*run*lift*pace*(1-swing)
     let toe=-d*(.233+.083*low)
     // At each audible strike, pin the sole in world space for the support interval.
     const planted=walking&&pace>.78&&q<duration&&speed>.35
     if(planted){
       const p=plants[i]??(plants[i]={x:s.x+cs*x-sn*z,z:s.z+sn*x+cs*z,yaw:toe-angle})
       const X=p.x-s.x,Z=p.z-s.z
       if(hypot(X,Z)<.62&&abs(p.yaw+angle)<.66){
         x=X*cs+Z*sn;z=Z*cs-X*sn;toe=p.yaw+angle
       }else plants[i]=null
     }else plants[i]=null
     if(air>0){
       const tuck=clamp(.5+s.vy*.058)
       const lead=d<0
       x=mix(x,d*.151,air)
       z=mix(z,(lead?-.13*tuck:.17*tuck)+.081,air)
       h=mix(h,.036+(lead?.28:.19)*tuck,air)
       tip=mix(tip,-.38*tuck,air)
     }
     if(boost||glide){
       const w=clamp(boost*(1-glide)+glide),lead=d<0
       x=mix(x,d*(lead?.127:.206),w)
       z=mix(z,(lead?-.728:-.503)+.17*boost,w)
       h=mix(h,.013+.14*air,w)
       tip=mix(tip,lead?1.08:.77,w)
       toe=mix(toe,-d*.24,w)
     }
     if(climb){
       const cycle=up*(climb.ladder?8:2)*PI+i*PI
       const k=smooth(0,.14,up)*(1-smooth(.78,1,up))
       z=mix(z,-.082-.052*cos(cycle),k)
       x=mix(x,d*.135,k)
       h=mix(h,.244+.158*sin(cycle),k)
       tip=mix(tip,-.17,k)
     }
     x=mix(x,d*.155,seat);z=mix(z,-.435+d*.034,seat)
     h=mix(h,.309,seat);tip=mix(tip,.285,seat)
     // A low obstacle beneath the toe lifts the entire rigid boot. Far drops do not extend a leg.
     let roll=0,sole=0
     const cx=s.x+cs*x-sn*z,cz=s.z+sn*x+cs*z
     const slope=floor?.gradient?.(cx,s.y,cz)
     if(slope&&walking&&seat===0){
       const dy=floor(cx,s.y,cz)-s.y
       const weight=1-smooth(.012,.116,h)
       const dz=sn*sin(toe)+cs*cos(toe)
       const dx=sn*cos(toe)-cs*sin(toe)
       sole=-Math.atan(slope*dz)*weight
       roll=Math.atan(slope*dx)*weight
       h+=clamp(dy,-.165,.32)+build.ankle*(Math.hypot(1,slope)-1)*weight
     }else if(floor&&walking&&seat===0){
       let top=-Infinity
       for(const local of [-.168,0,.054]){
         const fx=x+sin(toe)*local,fz=z+cos(toe)*local
         top=max(top,floor(s.x+cs*fx-sn*fz,s.y,s.z+sn*fx+cs*fz))
       }
       if(Number.isFinite(top))h+=clamp(top-s.y,-.065,.37)
     }
     const base=build.ankle*cos(tip)+max(.080*sin(tip),-.216*sin(tip))
     const ankle=[x,h+base,z]
     // The contact phase owns planted soles. Free soles get a bounded transfer
     // during a forced change of action or direction, including a mid-air slide.
     const prev=previous[i]
     if(prev&&once&&!planted){
       const delta=hypot(...ankle.map((n,k)=>n-prev[k]))
       const w=min(1,.092/max(delta,1e-6))
       for(let k=0;k<3;k++)ankle[k]=mix(prev[k],ankle[k],w)
       ankle[1]=max(base,ankle[1])
     }
     previous[i]=ankle.slice()
     const u=x-(pelvis[0]+build.stance*d),w=z-pelvis[2],len=build.thigh+build.shin-.004
     // Share the limited reach across the pelvis before solving either knee.
     if(walking)pelvis[1]=min(pelvis[1],ankle[1]+Math.sqrt(max(.21,len*len-u*u-w*w)))
     feet.push({side:d,ankle,toe,tip:tip+sole,roll,planted:!!plants[i],lift:h})
   }
   return {x:s.x,y:s.y,z:s.z,yaw:angle,pelvis,feet,build,seat,glide,air,low,pace,
    roll:-side*.064*pace-.047*sin(phase)*pace-.09*glide,
    lean:mix(-.12-.105*run-.24*low+.23*glide-.13*hook-.23*press,-.065,seat),
    twist:carry*(.087*sin(phase+.32)*pace+.042*side*pace)+glide*.129,
    pitch:s.pitch,drop:v?.drop||0,sway:sin(phase)*pace}
 }
 return {reset,step}
}
