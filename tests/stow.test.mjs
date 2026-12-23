// STRIDE v0.7.1 • viewmodel transport and handoff
import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createArsenal,createStow,STEP} from '../kit/index.mjs'
import {createViewmodel} from '../model/index.mjs'
import {tape} from '../studio/clips.mjs'
import {decode,initial} from '../studio/panel.mjs'
const model=createViewmodel()
const advance=(c,n,slot=0)=>{for(let i=0;i<n;i++)c.step(slot)}
const read=(c,slot)=>{let i=0;do{c.step(slot);i++}while(i<100&&c.amount>0&&c.amount<1);return i}
test('Stow and raise have distinct mass, first and last ticks ease and input gates immediately',()=>{
 for(const slot of [0,1]){
  const c=createStow()
  assert.ok(c.ready&&c.visible)
  c.request('hidden')
  assert.ok(!c.ready&&c.visible&&c.amount===0)
  c.step(slot);assert.ok(c.amount>0&&c.amount<.002)
  const down=read(c,slot)+1
  assert.ok(!c.visible&&!c.ready)
  c.request('armed');assert.ok(!c.visible&&!c.ready)
  const up=read(c,slot)
  console.log({slot,down,up})
  assert.ok(c.ready&&up>down&&down>30&&up<50)
 }
})
test('Request reversal preserves pose and rate, even on repeated presses',()=>{
 for(const slot of [0,1])for(let at=1;at<=46;at++){
   const c=createStow();c.request('hidden');advance(c,at,slot)
   let before=c.amount
   c.request('armed')
   assert.equal(before,c.amount)
   for(let i=0;i<58;i++){
     c.step(slot)
     assert.ok(Math.abs(c.amount-before)<.05)
     before=c.amount
   }
   assert.ok(c.ready&&c.amount===0&&c.visible)
 }
})
test('Empty hands and armed grips trade places only outside the frame',()=>{
 const c=createStow()
 for(const target of ['relax','armed','hidden','relax','hidden','armed']){
  c.request(target)
  for(let i=0;i<100;i++){
   const before=c.kind
   c.step()
   if(before!==c.kind)assert.ok(!c.visible)
  }
  assert.equal(c.ready,target==='armed')
  if(target!=='hidden')assert.equal(c.kind,target)
 }
})
test('Action on V is cancelled just once. Pose retains the correct magazine and round count until off screen',()=>{
 for(const t of [49,132]){
   const c=createStow(),g=createArsenal()
   g.state.ammo[0]=6;g.queue({reload:true})
   for(let i=0;i<t;i++)g.update(STEP,true)
   const saved=structuredClone(g.state)
   c.request('hidden',g.state)
   g.update(0,false);g.clearInput();assert.equal(g.state.action,'ready')
   assert.deepEqual(c.pose,saved)
   assert.equal(g.state.ammo[0],t===49?6:30)
   c.step();c.request('armed',g.state)
   advance(c,15);assert.deepEqual(c.pose,saved)
   advance(c,90);assert.equal(c.pose,null);assert.ok(c.ready)
 }
})
function pose(o,lower,aspect=16/9){
 model.pose({...o,aspect,lower,fps:true})
 model.scene.updateMatrixWorld(true)
 return ['left','right'].map(side=>model.gun.root.worldToLocal(model.arms[side].hand.contact.getWorldPosition(new T.Vector3())))
}
test('Grip sockets, trigger, lens, magazine and rest pose stay coherent during transport',()=>{
 for(const slot of [0,1])for(const [name,frame] of [['idle',14],['aim',92],['reload',76]]){
  const o=tape(name,slot)[frame],basis=pose(o,0)
  const lens=model.camera.projectionMatrix.clone(),start=model.gun.root.matrixWorld.clone()
  for(const u of [.13,.35,.62,.95,.82,.41,.17,.02,0]){
   const grips=pose(o,u)
   for(const [i,a] of grips.entries())assert.ok(a.distanceTo(basis[i])<1e-7,slot+' '+name+' '+a.distanceTo(basis[i]))
   assert.deepEqual(lens,model.camera.projectionMatrix)
  }
  model.gun.root.matrixWorld.elements.forEach((v,i)=>assert.ok(Math.abs(v-start.elements[i])<1e-7))
 }
})
test('Both guns and both arms clear the viewport before the visibility switch',()=>{
 const v=new T.Vector3(),matrix=new T.Matrix4(),vp=new T.Matrix4()
 for(const slot of [0,1])for(const aspect of [390/844,16/9,21/9])for(const name of ['idle','aim']){
  pose(tape(name,slot)[92],.99,aspect)
  vp.multiplyMatrices(model.camera.projectionMatrix,model.camera.matrixWorldInverse)
  let top=-Infinity,num=0
  for(const root of [model.gun.root,model.arms.root])root.traverseVisible(mesh=>{
   if(!mesh.isMesh)return
   matrix.multiplyMatrices(vp,mesh.matrixWorld)
   const a=mesh.geometry.attributes.position
   for(let i=0;i<a.count;i++){
    v.fromBufferAttribute(a,i).applyMatrix4(matrix)
    if(v.z>1||v.z< -1||Math.abs(v.x)>1)continue
    top=Math.max(top,v.y);num++
   }
  })
  assert.ok(top< -1,JSON.stringify({slot,aspect,name,top,num}))
 }
})
test('Older Studio settings import under v0.7.1 without rescaling poses',()=>{
 const s=initial()
 assert.deepEqual(decode(JSON.stringify({...s,version:'0.7.0'})),s)
})
