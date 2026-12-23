// STRIDE v0.7.0. Check the *surface* against the lower frustum plane.
// For the complete hold, test an infinitely wide picture. Before the rifle is stowed
// a portrait view may also exclude a whole sleeve at a side plane. No near clip or occlusion.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {pilotControls,pilotView,pilotSeat,contactPose,createViewmodel} from '../model/index.mjs'
import {PILOT,DECK,B,CONSOLE,jobs,createRelay} from '../src/relay.mjs'
import {PROFILES,spawn,sampleView,newView,viewStep} from '../kit/index.mjs'
import {course} from '../src/course.mjs'
import {tape} from '../studio/clips.mjs'
import {decode,initial} from '../studio/panel.mjs'

const m=createViewmodel(),stand=new T.Group(),cam=new T.PerspectiveCamera(70,1,.046,459)
stand.position.set(B,DECK,CONSOLE)
const seat=pilotControls(stand),clip=jobs[3].clip,settings=PROFILES.FLOW
const idle=[tape('idle',0)[10],tape('idle',1)[10]]
const arms=[m.arms.left,m.arms.right],sides=['left','right']
const surfaces=[]
for(const arm of arms){
 for(const [root,kind] of [[arm.upper,'upper'],[arm.fore,'fore'],[arm.twist,'wrist'],[arm.hand.root,'glove']]){
   root.traverse(obj=>{
     if(!obj.geometry)return
     const points=obj.geometry.getAttribute('position')
     const coords=[],rim=[]
     for(let i=0;i<points.count;i++){
       const x=points.getX(i),y=points.getY(i),z=points.getZ(i)
       coords.push(x,y,z)
       if(kind==='upper'||kind==='fore'&&z>=-.060001)rim.push(x,y,z)
     }
     surfaces.push({obj,side:arm.side,kind,coords:new Float32Array(coords),rim:new Float32Array(rim)})
   })
 }
}
function gap(what,lateral=false){
 let min=Infinity,count=0
 const rad=m.camera.fov*Math.PI/360,cy=-Math.cos(rad),cz=Math.sin(rad)
 const hf=Math.atan(1/m.camera.projectionMatrix.elements[0])
 for(const {obj,kind,side,coords,rim} of surfaces){
   if(!obj.visible||what==='glove'&&kind!=='glove')continue
   const e=obj.matrixWorld.elements,p=what==='elbow'?rim:coords
   // One separating plane must work for the full mesh (not a different plane per vertex).
   function plane(x,y,z){
     const a=e[0]*x+e[1]*y+e[2]*z,b=e[4]*x+e[5]*y+e[6]*z
     const c=e[8]*x+e[9]*y+e[10]*z,d=e[12]*x+e[13]*y+e[14]*z
     let g=Infinity
     for(let j=0;j<p.length;j+=3)g=Math.min(g,p[j]*a+p[j+1]*b+p[j+2]*c+d)
     return g
   }
   count+=p.length
   const bottom=plane(0,cy,cz)
   const edge=lateral?plane(Math.cos(hf)*side,0,Math.sin(hf)):-Infinity
   min=Math.min(min,Math.max(bottom,edge))
 }
 assert.ok(count>300)
 return min
}
function pose(eye,track,aspect=16/9,slot=0,armed=true){
 pilotView(eye,track,DECK)
 cam.position.set(eye.x,eye.y,eye.z)
 cam.rotation.set(eye.pitch,-eye.yaw,eye.roll,'YXZ')
 cam.aspect=aspect;cam.fov=eye.fov;cam.updateProjectionMatrix();cam.updateMatrixWorld()
 const contact=contactPose(cam,track,seat.hands)
 m.pose({...idle[slot],eye,aspect,kind:armed?'armed':'relax',fps:true,worldCamera:cam,contact})
 m.scene.updateMatrixWorld()
 assert.ok(m.arms.root.visible)
 for(const arm of arms){
   assert.ok(arm.hand.root.visible)
   const {shoulder,elbow,wrist}=arm.state
   assert.ok(Math.abs(elbow.distanceTo(shoulder)-.308)<1e-7)
   assert.ok(Math.abs(elbow.distanceTo(wrist)-.268)<1e-7)
 }
 return contact
}
function checkSockets(){
 let error=0
 for(const [i,arm] of arms.entries()){
   const centre=new T.Vector3(-.034*arm.side,.004,-.079)
   arm.hand.root.localToWorld(centre);centre.applyMatrix4(cam.matrixWorld)
   const anchor=seat.hands[sides[i]].socket.getWorldPosition(new T.Vector3())
   error=Math.max(error,centre.distanceTo(anchor))
 }
 return error
}
test('PILOT • at full throw, no glove, sleeve or arm is inside the lower frustum',()=>{
 let margin=Infinity,error=0
 for(let i=0;i<=120;i++){
   const a=i*Math.PI/60
   seat.drive(i?Math.cos(a):0,i?Math.sin(a):0)
   const eye={...idle[0].eye,x:B,y:DECK+settings.eye,z:CONSOLE+pilotSeat.setback,yaw:0,pitch:-.265,roll:0,fov:96}
   pose(eye,{tick:clip.latch,clip},i%2===0?32/9:390/844)
   assert.equal(m.camera.fov,pilotSeat.lens)
   error=Math.max(error,checkSockets())
   margin=Math.min(margin,gap('all'))
 }
 console.log('Hold • all arm surfaces / signed bottom plane margin (mm)',(margin*1000).toFixed(3),'max socket drift (m)',error)
 assert.ok(margin>.015);assert.ok(error<1e-7)
})
test('PILOT • both elbows and proximal sleeves on approach, return, cancellation and re-entry',()=>{
 let margin=Infinity,where,drift=0,count=0
 for(const [aspect,hfov,slot,armed,cancel] of [
   [16/9,103,0,true,false],[32/9,118,0,true,false],[4/3,80,1,true,false],
   [390/844,118,1,true,false],[390/844,118,0,true,true],[844/390,103,0,false,false]
 ]){
    const {world}=course(),r=createRelay(world),s=spawn(PILOT,settings),v=newView(s,settings)
    r.reset(true)
    seat.drive()
    assert.ok(r.begin(r.focus(s,settings),s,settings))
    let sawHand=false
    while(r.current){
      const c=r.current,t=c.tick
      const eye=sampleView(v,s,{aspect,fov:hfov})
      const contact=pose(eye,c,aspect,slot,armed)
      const value=gap('elbow',aspect<1&&contact.stash<1)
      if(value<margin){margin=value;where={aspect,hfov,slot,armed,t}}
      if(t>47&&t<60&&gap('glove')<0)sawHand=true
      if(t>=60&&t<=83){
         assert.equal(contact.projection,1)
         drift=Math.max(drift,checkSockets())
      }
      if(c.holding||cancel&&t===77)r.release()
      r.step(s);viewStep(v,s,settings)
      assert.ok(++count<1100)
    }
    if(aspect>1.5)assert.ok(sawHand)
    if(cancel)assert.equal(s.z,PILOT.z)
 }
 console.log('Entry/exit •',count,'ticks, elbow + 60 mm of forearm, minimum (mm)',(margin*1000).toFixed(3),where,'grip drift (m)',drift)
 assert.ok(drift<1e-7)
 assert.ok(margin>0)
})
test('PILOT • old pose data can be loaded, and a normal reset closes the gate',()=>{
 const prior={...initial(),version:'0.6.0',clip:'sticks'}
 assert.equal(decode(JSON.stringify(prior)).clip,'sticks')
 const {world}=course(),r=createRelay(world)
 r.reset(true);assert.equal(r.door.lo,2.476)
 r.reset();assert.equal(r.door.lo,0);assert.equal(r.state.phase,0)
})

test('PILOT • offset approaches and moving-stick releases in both directions',()=>{
 let min=Infinity,error=0,count=0
 for(const sign of [-1,1]){
  for(const angle of [-.06,-.71]){
   const {world}=course(),r=createRelay(world)
   r.reset(true)
   const s=spawn({...PILOT,x:B+sign*.55,z:CONSOLE+1.14,yaw:-sign*.47,pitch:angle},settings)
   const v=newView(s,settings)
   assert.ok(r.begin(r.focus(s,settings),s,settings))
   let ticks=0
   while(r.current){
     const t=r.current.tick
     if(r.current.holding){
       r.drive({right:sign,forward:-1})
       if(++ticks===31)r.release()
     }
     seat.drive(r.state.u,r.state.v)
     const eye=sampleView(v,s,{aspect:32/9,fov:118})
     pose(eye,r.current,32/9)
     min=Math.min(min,gap('elbow'))
     if(t>=60&&t<=83)error=Math.max(error,checkSockets())
     r.step(s);viewStep(v,s,settings)
     assert.ok(++count<800)
   }
   assert.equal(r.current,null)
   assert.equal(s.x,B)
  }
 }
 console.log('Offset •',count,'ticks, margin (mm)',(min*1000).toFixed(3),'worst drift (m)',error)
 assert.ok(min>0);assert.ok(error<1e-7)
})
