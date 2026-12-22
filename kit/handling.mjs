// STRIDE 0.5.0 · input is the completed 120 Hz tick. No scene or audio context.
// Immutable shot records make a paused frame identical after a backwards seek.
const cap=x=>Math.min(1,Math.max(0,x))
const smooth=x=>cap(x)**2*(3-2*cap(x))
const slope=(x,a,b)=>smooth((x-a)/(b-a))
export function createHandling(){
 let tick,shots,serial,lastAim,dry,previous,returnTick,dip,closing,reloadStep
 function reset(){
   tick=0;shots=[];serial=0;lastAim=dry=false;previous='ready';returnTick=-100;dip=closing=reloadStep=0
 }
 reset()
 function advance(state,events,aim=false,enabled=true,origin){
   tick++
   const cues=[]
   const cue=(type,slot=state.slot,variant=serial)=>cues.push({tick,type,slot,variant})
   shots=enabled?shots.filter(s=>tick-s.tick<=78):[]
   if(enabled&&aim!==lastAim&&state.action==='ready')cue(aim?'raise':'lower')
   lastAim=enabled&&aim
   for(const e of events){
     switch(e.type){
       case 'shot':
        serial++
        shots.push({tick,slot:e.slot,id:serial,round:e.ammo,origin})
        cue('shot',e.slot)
        break
       case 'cancel':
        dip=Math.min(1,reloadStep*6,(1-reloadStep)*6);returnTick=tick;closing=2
        break
       case 'ready':
        if(previous==='swap'||previous==='reload'){
          returnTick=tick;closing=previous==='reload'?1:0;dip=1
        }
        break
       case 'reload':dry=e.ammo===0;cue('reload');break
       case 'rack':cue(dry?'release':'rack');break
       case 'swap':case 'equip':case 'magIn':case 'magOut':cue(e.type,e.slot);break
     }
   }
   if(state.action==='reload'){
     if(previous==='reload'&&reloadStep<.475&&state.progress>=.475)cue('pouch')
     reloadStep=state.progress
   }else dry=false
   if(!enabled)dip=0
   previous=state.action
   return {tick,cues,shots,dry,cancelFrom:reloadStep,returnAge:(tick-returnTick)/120,closing,dip}
 }
 return {advance,reset}
}
// A short push into the shoulder and the slower rotation of the wrist overlap.
// Treat consecutive impulses separately. Stop adding them as soon as they settle.
export function sampleHandling(h,slot,amount=1){
 let ready=0,lift=0,back=0,bank=0,side=0,slide=0,finger=0,heat=0,age=Infinity,seed=0
 for(const s of h.shots){
   if(s.slot!==slot)continue
   const t=(h.tick-s.tick)/120
   if(t<0)continue
   const k=(s.id*7+slot*3)%11,z=k/5-1
   age=t;seed=s.id;heat+=Math.exp(-t*5.5)
   ready=Math.max(ready,slope(t,-.012,.045)*(1-slope(t,.157,.317)))
   if(t>.38)continue
   const a=t+.005,d=slot?1.12:1
   const pulse=(x,m)=>x/m*Math.exp(1-x/m)
   const power=(1+z*.06)*amount
   const push=pulse(a,.014*d)
   const flip=pulse(a,.032*d)
   const ring=Math.exp(-19*a/d)*Math.sin(59*a/d)
   const stop=pulse(Math.max(0,a-.052*d),.039*d)
   const sweep=(flip-.27*stop)*(1-slope(t,.24,.38))
   back+=power*(push*.86+.19*flip-.115*stop)
   lift+=power*(sweep+.088*ring+.055*pulse(a,.096))
   bank+=power*((.55+.55*z)*sweep+.32*ring)
   side+=power*((z*.78-.21)*sweep+.16*ring)
   slide=Math.max(slide,slope(a,0,.016)*(1-slope(a,.025,slot?.079:.065)))
   finger=Math.max(finger,1-slope(t,.034,.092))
 }
 const t=h.returnAge
 const settle=t>=0&&t<.25?Math.sin(t*37)*Math.exp(-16*t)*h.dip:0
 return {age,ready,seed,heat,slide,finger,lift,back,bank,side,settle,dry:h.dry,closing:h.closing,
   flash:(1-slope(age,.008,.056))*(1-.48*slope(age,0,.018))}
}
