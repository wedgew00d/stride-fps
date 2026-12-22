// STRIDE v0.4.4 • geometry, pivot and presentation regressions for the C-T models.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createViewmodel,createRifle,createPistol,createSurfaces,createArms,mechanism,GRIPS} from '../model/index.mjs'
import {tape,clips} from '../studio/clips.mjs'
import {decode,initial} from '../studio/panel.mjs'
import {WEAPONS} from '../kit/arsenal.mjs'
const m=createViewmodel(),cam=new T.PerspectiveCamera(),V=(...v)=>new T.Vector3(...v)
const near=(x,y,t=1e-7)=>assert.ok(Math.abs(x-y)<t,x+' vs '+y)
function pose(frame,studio=false,aspect=16/9){
 const e=frame.eye
 cam.position.set(e.x,e.y,e.z)
 cam.rotation.set(e.pitch,-e.yaw,e.roll,'YXZ');cam.updateMatrixWorld()
 m.pose({...frame,aspect,presentation:studio,worldCamera:cam})
 m.scene.updateMatrixWorld()
 return m.gun
}
test('ORBIT • same packed geometry for both forearms, independent IK and labels',()=>{
 const arms=createArms(new T.Group(),createSurfaces())
 const find=a=>a.fore.getObjectByName('ORBIT • 04')
 const l=find(arms.left),r=find(arms.right)
 assert.equal(l.children[0].geometry,r.children[0].geometry)
 for(const o of [l,r]){
  assert.ok(o.getObjectByName('04'))
  const g=o.children[0].geometry
  assert.ok(g.attributes.position.count>30000)
  assert.ok(g.attributes.finish.array.some((x,i)=>i%4===3&&x===1))
  assert.ok(g.attributes.wear.array.some((x,i)=>i%2&&x<.7))
 }
 assert.notEqual(arms.left.hand.digits[0].joints[2],arms.right.hand.digits[0].joints[2])
})
for(const slot of [0,1]){
 test('C-T • shoulder, wrist, ADS and release sweep at studio framing / '+slot,()=>{
   let max=0,step=0,delta=0,n=0
   for(const name in clips){
    let prev=null
    for(const frame of tape(name,slot)){
     const g=pose(frame,true)
     for(const [i,a] of [m.arms.left,m.arms.right].entries()){
      const k=a.state
      near(k.shoulder.distanceTo(k.elbow),.308)
      near(k.wrist.distanceTo(k.elbow),.268)
      near(k.error,0)
      max=Math.max(max,V(0,0,-1).applyQuaternion(a.hand.root.quaternion).angleTo(k.wrist.clone().sub(k.elbow))*180/Math.PI)
      if(prev){
       step=Math.max(step,prev[i].elbow.distanceTo(k.elbow))
       delta=Math.max(delta,prev[i].bend.angleTo(k.bend)*180/Math.PI)
      }
     }
     if(frame.plan)assert.equal(g.root.visible,false)
     prev=[m.arms.left.state,m.arms.right.state]
     n++
    }
   }
   console.log('C-T',slot,{n,max,step,delta})
   assert.ok(max<80&&delta<22&&step<.095)
 })
 test('C-T • physical contact sides in gun space / '+slot,()=>{
   const seq=tape('aim',slot)
   for(const i of [0,24,110])for(const studio of [false,true]){
    const gun=pose(seq[i],studio)
    const left=m.arms.left.hand,right=m.arms.right.hand
    const point=o=>gun.root.worldToLocal(o.getWorldPosition(V()))
    const main=o=>gun.main.worldToLocal(o.getWorldPosition(V()))
    near(main(right.contact).x,.017,.003)
    for(const digit of right.digits.slice(2))near(main(digit.tip).x,-.017,.004)
    assert.ok(main(right.digits[0].tip).x<-.018&&main(right.digits[1].tip).z<-.031)
    const thumb=point(left.digits[0].tip),palm=point(left.contact)
    if(!slot){
     near(palm.y,-.028,.003);near(palm.z,-.285,.003)
     near(thumb.x,-.049,.004);near(thumb.z,-.342,.004)
     assert.ok(thumb.y>.014&&thumb.y<.029)
     for(const finger of left.digits.slice(1))near(point(finger.tip).x,.044,.004)
     const ray=new T.Raycaster(left.digits[0].tip.getWorldPosition(V()),V(1,0,0).transformDirection(gun.root.matrixWorld))
     const d=ray.intersectObject(gun.body,false)[0]?.distance
     assert.ok(d>=.004&&d<.016,'thumb pad clearance '+d)
    }else{
     assert.ok(thumb.x<-.019&&thumb.z<-.047)
     assert.ok(palm.x<-.025&&palm.y<-.075)
     for(const finger of left.digits.slice(1))assert.ok(point(finger.tip).z<-.033)
    }
   }
 })
 test('C-T • unobstructed sight line, no displacement at rest / '+slot,()=>{
   const o=tape('aim',slot)[110]
   for(const aspect of [16/9,21/9,9/16]){
    const gun=pose({...o,v:{...o.v,ads:1}},true,aspect)
    const p=gun.sight.getWorldPosition(V()).project(m.camera)
    near(p.x,0);near(p.y,0)
    const ray=new T.Raycaster(V(),V(0,0,-1))
    assert.equal(ray.intersectObject(gun.root,true).filter(h=>h.object!==gun.lens).length,0)
   }
 })
 test('C-T • live counter follows active slot and the existing insert tick / '+slot,()=>{
   const w=(slot?createPistol:createRifle)(new T.Group(),createSurfaces())
   let shown
   w.readout=n=>{shown=n}
   for(const f of tape('reload',slot)){
    mechanism(w,f.state,0)
    assert.equal(shown,f.state.ammo[slot])
    if(f.events.includes('magIn')){
     assert.equal(shown,WEAPONS[slot].capacity)
     near(w.mag.position.distanceTo(w.well.position),0)
    }
   }
   const state=tape('idle',slot)[0].state
   mechanism(w,state,0,{mag:1,slide:1})
   assert.ok(w.mag.position.distanceTo(w.well.position)>.1)
   assert.ok(w.action.position.z>.03)
   mechanism(w,state,0)
   near(w.mag.position.distanceTo(w.well.position),0)
   near(w.action.position.z,0)
 })
}
test('Studio migration accepts v041, saves C-T and preserves finger edits',()=>{
 const stamp=initial()
 stamp.look='fps';stamp.left.offsets[0][2]=-14
 assert.deepEqual(decode(JSON.stringify({...stamp,version:'0.4.1'})),stamp)
 stamp.look='drop';stamp.left.grip='cradle'
 assert.ok(GRIPS.cradle.length===5)
 assert.deepEqual(decode(JSON.stringify(stamp)),stamp)
})

