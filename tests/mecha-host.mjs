// Optional interoperability test. node tests/mecha-host.mjs /path/to/mecha/dist/kit
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {pilotPort} from '../examples/pilot-port.mjs'
import {spawn,PROFILES} from '../portable/Stride-v080.mjs'
const {createSession,release,BaySpace,MechaScale}=await import(pathToFileURL(resolve(process.argv[2],'flight.mjs')))
assert.equal(release,'0.3.3')
assert.equal(MechaScale.height,18)
const bay=BaySpace.enlarged,{x,front,height,top,count}=bay.stair
for(const drive of ['A','B']){
 const session=createSession({drive,record:true}),original=session.pilot
 let flush=0
 const port=pilotPort({session,bay,flush:()=>flush++})
 let p={x,z:front+.38},heights=new Set([0])
 for(let i=0;i<110;i++){
   p=port.ground.moveXZ(p,0,-.05)
   const check=bay.move(p,0,0,.305,1.65)
   assert.ok(Math.abs(p.y+1.65-check.y)<1e-6)
   heights.add(+p.y.toFixed(5))
 }
 assert.ok(Math.abs(p.y-height)<.0001&&p.z<top)
 assert.equal(heights.size,count+1)
 const s=spawn({z:3.68,y:1.2},PROFILES.FLOW)
 function run(n,cmd){
   for(let i=0;i<n;i++){
     port.command(s,{...cmd,interact:i===0&&cmd?.interact},true)
     port.afterWalk(s,true,()=>({x:session.ticks*.03,y:0,z:0}))
   }
 }
 run(156,{interact:true})
 s.z=1.37
 run(153,{interact:true})
 assert.equal(session.ticks,0)
 run(1,{forward:1})
 assert.equal(session.ticks,1)
 run(8,{forward:1})
 assert.equal(session.save().tape.at(-1).z,0)
 run(1,{})
 run(60,{right:.5,forward:.75})
 const q=session.save().tape.at(-1)
 assert.equal(q.z,.75);assert.equal(q.x,.5)
 const tick=session.ticks
 run(158,{interact:true})
 assert.equal(session.ticks,tick);assert.equal(session.pilot,original)
 session.step()
 assert.equal(session.save().tape.at(-1).z,0)
 assert.equal(port.board.driver,null)
 assert.equal(flush,6)
 console.log('STRIDE 0.8.0 → Mecha Action Lab',release,drive,{stairs:count,height,controlledTicks:tick,flush},'identity retained, detached input neutral')
}
