import {classicRifle,classicPistol} from '../model/classic.mjs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createViewmodel,solveArm,worldTarget,fingerPose,lengths,wallClearance,exposureAt} from '../model/index.mjs'
import {tape,clips} from '../studio/clips.mjs'
import {decode,initial} from '../studio/panel.mjs'
import {createArsenal,STEP} from '../kit/index.mjs'
import {cabinHands,heightToMetres} from '../examples/pilot.mjs'
const model=createViewmodel(),camera=new T.PerspectiveCamera()
const V=(...v)=>new T.Vector3(...v)
const tol=1e-8,near=(x,y,t=tol)=>assert.ok(Math.abs(x-y)<t,x+' vs '+y)
const draw=(o,aspect=16/9,extra={})=>{
 const e=o.eye
 camera.position.set(e.x,e.y,e.z)
 camera.rotation.set(e.pitch,-e.yaw,e.roll,'YXZ');camera.updateMatrixWorld()
 return model.pose({...o,aspect,worldCamera:camera,...extra})
}
test('all pieces have finite positions, normals, indices and independent material channels',()=>{
 let tri=0
 model.scene.traverse(o=>{
  if(!o.isMesh||o.material!==model.surfaces.mat)return
  const g=o.geometry,n=g.attributes.position.count
  for(const a of ['position','normal','uv','finish','wear','color']){
   assert.equal(g.attributes[a].count,n)
   assert.ok(g.attributes[a].array.every(Number.isFinite))
  }
  assert.ok(g.index.array.every(i=>i<n));tri+=g.index.count/3
 })
 assert.ok(tri>80000);console.log('Full inventory excluding labels/glass/flash',tri)
})
for(const slot of [0,1])test('120 Hz pose sweep, slot '+slot+' • rigid bone lengths, poles and reachable goals',()=>{
 let max=0,turn=0,wrist=0,num=0,maxStep=0
 for(const name of Object.keys(clips)){
  const d=tape(name,slot)
  const previous=[]
  for(const [i,o] of d.entries()){
   draw(o);num++
   for(const [j,arm] of [model.arms.left,model.arms.right].entries()){
    const k=arm.state,hand=arm.hand
    near(k.shoulder.distanceTo(k.elbow),lengths[0])
    near(k.wrist.distanceTo(k.elbow),lengths[1])
    near(hand.root.position.distanceTo(k.wrist),0)
    max=Math.max(max,k.error)
    const err=V(0,0,-1).applyQuaternion(hand.root.quaternion).angleTo(k.wrist.clone().sub(k.elbow))*180/Math.PI
    wrist=Math.max(err,wrist)
    if(i){
     turn=Math.max(turn,k.bend.angleTo(previous[j].bend)*180/Math.PI)
     maxStep=Math.max(maxStep,k.elbow.distanceTo(previous[j].elbow))
    }
    previous[j]=k
    assert.ok(k.error<1e-6,name+' tick '+i+' residual '+k.error)
    assert.ok(err<80,name+' tick '+i+' wrist '+err)
   }
   if(o.plan)assert.ok(!model.gun.root.visible)
  }
 }
 console.log({slot,num,max,turn,wrist,maxStep})
 assert.ok(turn<22);assert.ok(maxStep<.095);assert.equal(Object.keys(clips).length,21)
})
test('full ADS stays on optical axis over recoil, all aspect ratios and pose offsets',()=>{
 const saved={...model.settings}
 for(const slot of [0,1]){
  const o=tape('aim',slot)[95]
  model.settings.x=36;model.settings.y=31;model.settings.pitch=-6
  for(const aspect of [.46,1,16/9,21/9]){
   for(const kick of [0,.48,1]){
    draw(o,aspect,{kick,v:{...o.v,ads:1}})
    const ndc=model.gun.sight.getWorldPosition(V()).project(model.camera)
    near(ndc.x,0);near(ndc.y,0)
   }
  }
 }
 Object.assign(model.settings,saved)
})
test('magazine, ammunition, charging handle, strike and swap follow gameplay ticks',()=>{
 for(const slot of [0,1]){
  const events=tape('reload',slot),at=k=>events.findIndex(o=>o.events.includes(k))
  const out=at('magOut'),incoming=at('magIn'),rack=at('rack')
  assert.equal(incoming,slot?104:140)
  assert.equal(out,slot?50:61)
  assert.equal(rack,slot?128:166)
  const distance=i=>{const g=draw(events[i]).gun;return g.mag.position.distanceTo(g.well.position)}
  near(distance(out-1),0);assert.ok(distance(out+24)>.09);near(distance(incoming),0)
  assert.ok(events[incoming-1].state.ammo[slot]<(slot?12:30))
  assert.equal(events[incoming].state.ammo[slot],slot?12:30)
  assert.ok(draw(events[rack]).gun.action.position.z>.03)
  const swap=tape('swap',slot),jab=tape('melee',slot)
  assert.equal(swap[49].state.slot,1-slot)
  assert.deepEqual(jab[39].events,['strike'])
  assert.equal(jab.filter(q=>q.events.includes('strike')).length,1)
  assert.ok(draw(jab[39]).arms.left.state.wrist.z<-.49)
 }
})
test('reload interrupt resets motion without granting a cancelled mag',()=>{
 const g=createArsenal(),o=tape('idle')[0];g.state.ammo[0]=4;g.queue({reload:true})
 for(let i=0;i<75;i++)g.update(STEP)
 const w=draw(o,1.6,{state:g.state}).gun
 assert.ok(w.mag.position.distanceTo(w.well.position)>.08)
 g.queue({melee:true})
 const events=g.update(STEP)
 assert.deepEqual(events.map(e=>e.type),['cancel','melee'])
 draw(o,1.6,{state:g.state});near(w.mag.position.distanceTo(w.well.position),0)
 assert.equal(g.state.ammo[0],4)
})
test('five articulated chains per hand, preset isolation and individual finger offset',()=>{
 const p=fingerPose('rifle');p[0][0]=0;assert.notEqual(fingerPose('rifle')[0][0],0)
 draw(tape('idle')[0])
 const hand=model.arms.right.hand
 for(const h of [hand,model.arms.left.hand]){
  assert.equal(h.digits.length,5)
  for(const chain of h.digits)assert.equal(chain.joints.length,3)
 }
 const pads=()=>hand.digits.map(chain=>chain.tip.getWorldPosition(V()))
 const old=pads()
 hand.pose('rifle',[null,[0,30,0,0]])
 const diff=pads().map((pt,i)=>pt.distanceTo(old[i]))
 assert.ok(diff[1]>.012);for(let i of [0,2,3,4])near(diff[i],0)
})
test('v041 vertical grips remain compatible with swappable weapon factories',()=>{
 const model=createViewmodel({weapons:[classicRifle,classicPistol]})
 const draw=o=>model.pose({...o,aspect:16/9,worldCamera:camera})
 for(const slot of [0,1]){
  for(const i of [0,23,70]){
   draw(tape('aim',slot)[i])
   const arms=[model.arms.right,...slot?[]:[model.arms.left]]
   for(const arm of arms){
    const grip=arm.side>0?model.gun.main:model.gun.front
    const local=o=>grip.worldToLocal(o.getWorldPosition(V()))
    near(local(arm.hand.contact).x,.017*arm.side,.003)
    for(const f of arm.hand.digits.slice(2))near(local(f.tip).x,-.017*arm.side,.004)
    assert.ok(local(arm.hand.digits[0].tip).x*arm.side<-.018)
    if(arm.side===1)assert.ok(local(arm.hand.digits[1].tip).z<-.031)
   }
  }
 }
})
test('IK/FK interpolation conserves lengths including unreachable, singular and near targets',()=>{
 const a=V(0,0,0)
 for(const goal of [V(),V(0,0,-1.6),V(.06,-.1,-.34)]){
  for(let i=0;i<=20;i++){
   const k=solveArm(a,goal,V(0,0,-1),{weight:i/20,fk:[V(0,-1,0),V(0,0,-1)]})
   near(k.shoulder.distanceTo(k.elbow),.308)
   near(k.elbow.distanceTo(k.wrist),.268)
   assert.ok(k.shift<=.076)
   if(goal.length()>1)assert.ok(k.error>.8)
  }
 }
})
test('world projection, wall retraction and shadow do not change game state',()=>{
 const c=new T.PerspectiveCamera()
 c.position.set(1,2,3);c.rotation.set(.35,.22,.01);c.updateMatrixWorld()
 const point=V(.14,-.09,-.55),p=worldTarget(c.matrixWorld.clone().multiply(new T.Matrix4().makeTranslation(...point.toArray())),c,'open')
 near(p.pos.distanceTo(point),0)
 c.position.set(0,0,0);c.rotation.set(0,0,0);c.updateMatrixWorld()
 const box={l:-.5,r:.5,n:-.45,f:-.31,lo:-1,hi:2}
 const d=wallClearance(c,[box]);near(d,.31)
 assert.equal(wallClearance(c,[]),Infinity)
 assert.ok(exposureAt(V(),[{...box,f:.51,lo:.5}])<.6)
 const o=tape('idle')[0],original=JSON.stringify(o)
 const z=draw(o).gun.root.position.z;assert.ok(draw(o,1.78,{distance:d}).gun.root.position.z>z)
 assert.equal(JSON.stringify(o),original)
})
test('cockpit sample uses moving sockets, world-space camera and independent pilot scale',()=>{
 const scene=new T.Scene(),hands=cabinHands(scene),c=new T.PerspectiveCamera()
 c.position.set(2,3,4);c.rotation.y=.75;c.updateMatrixWorld()
 const sockets={left:new T.Group(),right:new T.Group()}
 for(const [k,o] of Object.entries(sockets)){
  c.add(o);o.position.set(k==='left'?-.18:.18,-.16,-.45)
 }
 const a=hands(c,sockets,1),p=a.left.state.wrist.clone()
 sockets.left.position.y+=.025
 hands(c,sockets,1);near(p.distanceTo(a.left.state.wrist),.025)
 near(a.left.state.error,0);near(a.right.state.error,0);near(heightToMetres(.5),9)
})
test('JSON pose validates version, clip names, array bounds and control ranges',()=>{
 const a=initial()
 a.right.offsets[3][1]=-30;a.settings.x=15;a.cam.pan[0]=.1;a.tick=115
 assert.deepEqual(decode(JSON.stringify(a)),a)
 for(const invalid of [{version:'0.3.0'},{clip:'invalid'},{left:{...a.left,ik:130}},{lens:400},{cam:null}]){
  assert.throws(()=>decode(JSON.stringify({...a,...invalid})))
 }
})
