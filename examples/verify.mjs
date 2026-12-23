// STRIDE v0.7.3 • standalone Kit check. Host supplies one three@0.170.0.
import {strict as assert} from 'node:assert'
import * as T from 'three'
import {VERSION,createHumanFPS,flatWorld,STEP} from '../portable/Stride-v073.mjs'
import {createViewmodel} from '../portable/Stride-Arms-v073.mjs'
import {tape} from '../studio/clips.mjs'
import {cabinHands} from './pilot.mjs'
assert.equal(VERSION,'0.7.3')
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
import {createArmrestRig} from './armrests.mjs'
const hull=new T.Group(),cameraParent=new T.Group()
const rig=createArmrestRig(hull)
cameraParent.add(worldCamera)
cameraParent.position.set(2,-3,-8)
cameraParent.rotation.set(.26,-.23,.1)
const held={tick:78,clip:rig.clip}
for(let i=0;i<20;i++){
 const a=i/20*Math.PI*2
 hull.position.set(-3,2.1,3+i*.1)
 hull.rotation.set(.4*Math.sin(a),a,.17)
 const pose=rig.sample(worldCamera,held,Math.cos(a),Math.sin(a))
 for(const [j,k] of ['left','right'].entries()){
   const side=2*j-1,arm=new T.Vector3(-.034*side,.004,-.079)
   arm.applyQuaternion(pose[k].rot).add(pose[k].pos)
   assert.ok(arm.y<0&&worldCamera.fov===61)
   worldCamera.localToWorld(arm)
   assert.ok(arm.distanceTo(rig.sticks[j].socket.getWorldPosition(new T.Vector3()))<1e-7)
 }
}
console.log('Armrests / moving cabin / parented camera / both grip centres OK')

import {createPilot} from './body.mjs'
const room=new T.Scene(),pilotBody=createPilot(flatWorld(),room)
const sample=pilotBody.update({forward:1,run:true},STEP*8)
assert.strictEqual(sample.z,pilotBody.player.body.z)
assert.ok(sample.z<0&&sample.feet.length===2)
assert.equal(pilotBody.suit.core.head.visible,true)
assert.ok(pilotBody.suit.legs.every(l=>l.state.error<1e-5))
pilotBody.reset({z:3})
assert.equal(pilotBody.frame.z,3)
const inspection=new T.PerspectiveCamera(71,16/9,.025,100)
inspection.position.set(0,1.666,3)
inspection.rotation.x=-1.45
inspection.updateMatrixWorld()
pilotBody.frameFeet(inspection)
const heldPose=pilotBody.suit.root.matrix.clone()
pilotBody.frameFeet(inspection)
assert.ok(pilotBody.suit.root.matrix.equals(heldPose))
assert.ok(!pilotBody.suit.bib.visible&&!pilotBody.suit.core.torso.visible)
pilotBody.update({},STEP)
assert.ok(pilotBody.suit.core.torso.visible)
console.log('Feet-only pass / repeated draw / return to whole body OK')
pilotBody.dispose()
assert.equal(room.children.length,0)
console.log('Body / 120 Hz / leg IK / reset / disposal OK')

import {createCarryHost} from './stow.mjs'
for(const slot of [0,1]){
 const host=createCarryHost(),data=tape('stow',slot)
 host.gear.state.slot=slot
 for(let i=0;i<data.length;i++){
  if(i===18)host.set('hidden')
  if(i===113)host.set('armed')
  host.step()
  assert.equal(host.pose.lower,data[i].stow)
 }
 assert.ok(host.carry.ready)
}
console.log('Portable stow and first-person Studio preview match for both slots')
