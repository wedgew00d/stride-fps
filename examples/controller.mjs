// Run with Node. No Three.js or browser needed.
import {createHumanFPS,flatWorld,STEP,createArsenal} from '../kit/index.mjs'
const pilot=createHumanFPS(flatWorld(),{name:'FLOW'})
const weapon=createArsenal()
for(let i=0;i<160;i++){
 const input={forward:1,run:true,jump:i===40,lowTap:i===63,fire:i>73&&i<90}
 weapon.queue(input)
 pilot.update(input,STEP,()=>{
   for(const event of weapon.update(STEP,!pilot.body.climb))console.log(i,event.type,event.ammo)
 })
 if([39,40,63,120].includes(i))console.log(i,pilot.state,pilot.body.speed.toFixed(2))
}
