// STRIDE v0.7.0 | external camera. Sample the shoulder, elbow and grip for both weapons.
import {strict as assert} from 'node:assert'
import * as T from 'three'
import {createBodyRig} from '../model/body.mjs'
import {createViewmodel} from '../model/viewmodel.mjs'
import {tape,clips} from '../studio/clips.mjs'
const m=createViewmodel(),rig=createBodyRig({surfaces:m.surfaces}),cam=new T.PerspectiveCamera()
let count=0,maxError=0,maxOffset=0
for(const slot of [0,1]){
 for(const clip of Object.keys(clips)){
  if(clip==='sticks')continue // grip fixture is the range model; covered by the browser test
  let error=0,move=0,peak=''
  for(const [t,o] of tape(clip,slot).entries()){
   if(!['ladder','mantle'].includes(clip)&&t%4!==0)continue
   cam.position.set(o.eye.x,o.eye.y,o.eye.z)
   cam.rotation.set(o.eye.pitch,-o.eye.yaw,o.eye.roll,'YXZ')
   cam.updateMatrixWorld()
   rig.pose(o.body,{inverse:cam.matrixWorldInverse})
   const joints=rig.joints()
   m.pose({...o,joints,aspect:16/9,worldCamera:cam})
   for(const side of ['left','right']){
     const a=m.arms[side].state,offset=joints[side].distanceTo(a.shoulder)
     if(a.error>error){error=a.error;peak=side+'@'+t}
     move=Math.max(move,offset)
     assert.ok(Math.abs(a.shoulder.distanceTo(a.elbow)-.308)<1e-6)
     assert.ok(Math.abs(a.elbow.distanceTo(a.wrist)-.268)<1e-6)
     count++
   }
  }
  console.log(slot,clip,'wrist mm',+(1000*error).toFixed(3),'shoulder mm',+(1000*move).toFixed(3),error>1e-5?peak:'')
  maxError=Math.max(error,maxError);maxOffset=Math.max(move,maxOffset)
 }
}
console.log({count,maxError,maxOffset})
assert.ok(maxError<.00001,'hand target error')
assert.ok(maxOffset<=.064001,'shoulder extension')
m.dispose();rig.dispose()
