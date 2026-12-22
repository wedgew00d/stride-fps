// STRIDE v0.5.1 • standalone Kit check. Host supplies one three@0.170.0.
import {strict as assert} from 'node:assert'
import * as T from 'three'
import {VERSION,createHumanFPS,flatWorld,STEP} from '../portable/Stride-v051.mjs'
import {createViewmodel} from '../portable/Stride-Arms-v051.mjs'
import {tape} from '../studio/clips.mjs'
import {cabinHands} from './pilot.mjs'
assert.equal(VERSION,'0.5.1')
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
