// STRIDE v0.6.0 • standalone Kit check. Host supplies one three@0.170.0.
import {strict as assert} from 'node:assert'
import * as T from 'three'
import {VERSION,createHumanFPS,flatWorld,STEP} from '../portable/Stride-v060.mjs'
import {createViewmodel} from '../portable/Stride-Arms-v060.mjs'
import {tape} from '../studio/clips.mjs'
import {cabinHands} from './pilot.mjs'
assert.equal(VERSION,'0.6.0')
const pilot=createHumanFPS(flatWorld(),{name:'FLOW'})
for(let i=0;i<60;i++)pilot.update({forward:1,run:true},STEP)
assert.ok(pilot.body.speed>9)
const view=createViewmodel(),worldCamera=new T.PerspectiveCamera()
for(const slot of [0,1]){
  const frame=tape('idle',slot)[0]
  view.pose({...frame,aspect:16/9,worldCamera,presentation:true})
  assert.equal(view.gun.root.name,slot?'VX-9':'SR-17')
  assert.equal(view.gun.root.visible,true)
  for(const arm of [view.arms.right,view.arms.left])assert.ok(arm.state.error<1e-6)
}
const seat=new T.Scene(),pilotRig=cabinHands(seat)
const left=new T.Object3D(),right=new T.Object3D()
left.position.set(-.18,-.11,-.38);right.position.set(.18,-.11,-.38)
for(const weight of [0,.5,1])pilotRig(worldCamera,{left,right},weight)
view.dispose()
console.log('STRIDE',VERSION,'FLOW / optional arms / SR-17 / VX-9 / cabin grip OK')
import {connectControl} from './contact.mjs'
const drivers=[]
const socket=new T.Group()
socket.position.set(.15,-.21,-.44)
const control=connectControl(socket,()=>true,()=>true,id=>drivers.push(id))
const eye={x:0,y:0,z:0,yaw:0,pitch:-.2}
assert.ok(control.offer(eye))
assert.ok(control.use(eye))
for(let i=0;i<90;i++)control.tick()
assert.ok(control.piloting)
const a=control.pose(worldCamera).right.pos.clone()
socket.position.x+=.035
assert.ok(Math.abs(control.pose(worldCamera).right.pos.x-a.x-.035)<1e-6)
control.use(eye)
for(let i=0;i<80;i++)control.tick()
assert.deepEqual(drivers,['none','control','none','human'])
assert.equal(control.pose(worldCamera),null)
console.log('World socket / grip / control handover / release OK')
