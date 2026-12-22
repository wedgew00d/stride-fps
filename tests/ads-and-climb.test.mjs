import {classicRifle} from '../model/classic.mjs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createViewmodel} from '../model/index.mjs'
import {tape} from '../studio/clips.mjs'
import {decode,initial} from '../studio/panel.mjs'

const m=createViewmodel(),cam=new T.PerspectiveCamera()
const V=(...args)=>new T.Vector3(...args)
function draw(o,aspect=16/9,fov=70.53){
 const e=o.eye
 cam.position.set(e.x,e.y,e.z);cam.rotation.set(e.pitch,-e.yaw,e.roll,'YXZ')
 cam.fov=fov;cam.updateMatrixWorld()
 m.pose({...o,aspect,worldCamera:cam})
 m.scene.updateMatrixWorld()
}
test('SR-17 raised stock treads, optic inner lip and fore-end have real surface clearance',()=>{
 draw(tape('idle')[0])
 const gun=classicRifle(new T.Group(),m.surfaces).root,ray=new T.Raycaster()
 function clearance(p,d,lo,hi){
  ray.set(gun.localToWorld(V(...p).multiplyScalar(.001)),V(...d).transformDirection(gun.matrixWorld))
  const hits=ray.intersectObject(gun,true)
  assert.ok(hits.length>=2)
  const gap=1000*(hits[1].distance-hits[0].distance)
  assert.ok(gap>lo&&gap<hi,'surface separation '+gap+' mm at '+p)
 }
 for(const side of [-1,1]){
  for(const z of [126.7,154.2,189.1])clearance([side*13,38,z],[0,-1,0],.68,.76)
  clearance([0,79,-72],[side,0,0],.45,.60)
  clearance([side*40,11,-223.3],[-side,0,0],.38,.52)
 }
})
test('ADS stops drifting at the final subpixel, preserves trajectory, and keeps recoil',()=>{
 for(const slot of [0,1]){
  const o=tape('aim',slot)[110]
  const sample=(ads,kick=0)=>{
   const v={...o.v,ads}
   draw({...o,v,kick,time:ads*100,swayX:.016,swayY:-.015})
   assert.equal(v.ads,ads)
   const at=m.gun.sight.getWorldPosition(V()).project(m.camera)
   if(ads>.9999)assert.ok(Math.hypot(at.x,at.y)<1e-8)
   return [...m.gun.root.matrixWorld.elements,m.camera.fov]
  }
  assert.deepEqual(sample(.99991),sample(1))
  assert.notDeepEqual(sample(.98),sample(1))
  assert.notDeepEqual(sample(1,.6),sample(1))
 }
})
function topY(hand){
 let y=-Infinity
 const proj=new T.Matrix4(),pt=V()
 hand.root.traverse(obj=>{
  if(!obj.isMesh)return
  const position=obj.geometry.attributes.position
  proj.multiplyMatrices(m.camera.projectionMatrix,obj.matrixWorld)
  for(let i=0;i<position.count;i++)y=Math.max(y,pt.fromBufferAttribute(position,i).applyMatrix4(proj).y)
 })
 return y
}
for(const clip of ['mantle','ladder'])test(clip+' • after releasing the edge no part of either glove comes back before landing',()=>{
 const frames=tape(clip),end=frames.findLastIndex(o=>o.plan)
 for(const [aspect,fov] of [[16/9,70.53],[.46,96]]){
  const max=[-Infinity,-Infinity]
  let samples=0
  for(const o of frames){
   if(!o.plan)continue
   draw(o,aspect,fov)
   for(const [i,arm] of [m.arms.left,m.arms.right].entries()){
    const u=o.plan.fraction
    if(u>.17&&u<.4)max[i]=Math.max(max[i],arm.hand.contact.getWorldPosition(V()).project(m.camera).y)
    if(u>=(clip==='ladder'?.753:.63)){
     samples++
     assert.ok(topY(arm.hand)<-1,'glove visible at '+u+' / '+fov)
    }
   }
  }
  assert.ok(max.every(x=>x>-.6)&&samples>=50)
 }
 for(const slot of [0,1])for(const kind of ['armed','relax']){
  const seq=tape(clip,slot)
  draw({...seq[end],kind})
  const both=[m.arms.left,m.arms.right]
  const hands=both.map(a=>a.hand.root.matrixWorld.clone())
  assert.ok(!m.gun.root.visible)
  draw({...seq[end+1],kind})
  for(const [i,a] of both.entries()){
    assert.ok(hands[i].elements.every((x,j)=>Math.abs(x-a.hand.root.matrixWorld.elements[j])<1e-7))
  }
  draw({...seq[end+24],kind})
  assert.equal(m.gun.root.visible,kind==='armed')
  assert.ok(both.every(a=>a.state.error<1e-7))
 }
})
test('v0.4.0 Studio pose JSON remains readable',()=>{
 const state=initial()
 state.clip='ladder';state.tick=192;state.right.offsets[2][2]=14
 assert.deepEqual(decode(JSON.stringify({...state,version:'0.4.0'})),state)
})
