// STRIDE v0.8.0 • 120 Hz. Zero Three.js imports. Supply step() one sample per tick.
// Feed gear events to the host weapon and audio layers immediately, before the next step.
import {STEP,createStow,createArsenal} from '../portable/Stride-v080.mjs'
export function createCarryHost(){
 const gear=createArsenal(),carry=createStow()
 let block=false
 return {gear,carry,
   set(target){
     if(carry.target===target)return
     carry.request(target,gear.state)
     if(target!=='armed')gear.update(0,false)
     gear.clearInput()
     block=true
   },
   step(input={},enabled=true){
     if(!input.fire)block=false
     if(!carry.ready||!enabled)block=!!input.fire
     else gear.queue(block?{...input,fire:false,shot:false}:input)
     carry.step(gear.state.slot)
     return gear.update(STEP,enabled&&carry.ready)
   },
   get pose(){
     return {state:carry.pose||gear.state,kind:carry.kind,lower:carry.amount}
   }
 }
}
