// STRIDE v0.5.1 • left arm regression tests at the 120 Hz simulation sample rate.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createArsenal,STEP,boxWorld,spawn,PROFILES,step,newView,viewStep,sampleView} from '../kit/index.mjs'
import {createViewmodel} from '../model/index.mjs'
import {tape} from '../studio/clips.mjs'
import {initial,decode} from '../studio/panel.mjs'

const m=createViewmodel(),arm=m.arms.left
const vec=new T.Vector3(),mat=new T.Matrix4()
// Project both links. A joint centre by itself misses the bulging seam on the near sleeve.
// Axis order is shared by the ORBIT instances: distance down the forearm is -Z.
// Do not clip against X. This enforces bottom clearance even with an ultra-wide display.
const meshes=[]
function collect(link,fore){
 link.traverse(o=>{
   if(!o.geometry)return
   const p=o.geometry.attributes.position,coords=[]
   for(let i=0;i<p.count;i++){
     vec.fromBufferAttribute(p,i)
     if(!fore||-vec.z<=.060001)coords.push(vec.x,vec.y,vec.z)
   }
   if(coords.length)meshes.push({o,fore,coords:new Float32Array(coords)})
 })
}
collect(arm.fore,true)
collect(arm.upper,false)
function clearance(limit){
 let peak=-Infinity
 for(const {o,fore,coords:p} of meshes){
   if(!o.visible)continue
   const e=mat.multiplyMatrices(m.camera.projectionMatrix,o.matrixWorld).elements
   for(let i=0;i<p.length;i+=3){
     const x=p[i],y=p[i+1],z=p[i+2]
     if(fore&&-z>limit)continue
     const depth=e[3]*x+e[7]*y+e[11]*z+e[15]
     if(depth<m.camera.near)continue
     peak=Math.max(peak,(e[1]*x+e[5]*y+e[9]*z+e[13])/depth)
   }
 }
 return 360*(1+peak)
}
function draw(f,legacyElbow,presentation=false,extra={}){
 m.pose({...f,aspect:16/9,fps:!presentation,presentation,legacyElbow,...extra})
 m.scene.updateMatrixWorld()
}
function signature(){
 return [m.gun.root,m.gun.sight,m.gun.muzzle,m.arms.left.hand.root,m.arms.right.hand.root,m.arms.right.upper,m.arms.right.fore]
  .flatMap(obj=>obj.matrixWorld.toArray()).concat(m.camera.projectionMatrix.toArray())
}
for(const [name,hero] of [['shoot',false],['burst',false],['shoot',true]]){
 test('SR-17 • clear lower edge through kick and recovery / '+name+(hero?' C-T':' FPS'),()=>{
   const frames=tape(name,0),limit=hero?.035001:.060001
   let old=-Infinity,now=-Infinity,delta=0,wrist=0,previous,maxStep=0
   for(const [i,f] of frames.entries()){
     draw(f,true,hero)
     old=Math.max(old,clearance(limit))
     const ref=signature()
     draw(f,false,hero)
     now=Math.max(now,clearance(limit))
     const a=arm.state
     const out=signature()
     for(let j=0;j<ref.length;j++)delta=Math.max(delta,Math.abs(out[j]-ref[j]))
     assert.ok(a.error<1e-7&&Math.abs(a.wrist.distanceTo(a.elbow)-.268)<1e-7&&Math.abs(a.shoulder.distanceTo(a.elbow)-.308)<1e-7)
     wrist=Math.max(wrist,vec.set(0,0,-1).applyQuaternion(arm.hand.root.quaternion).angleTo(a.wrist.clone().sub(a.elbow))*180/Math.PI)
     if(i){
       const step=a.elbow.distanceTo(previous.elbow)*1000
       // A firing tick can displace the locked support socket by over 22 mm in ADS.
       // A large elbow step must be driven by that travel, not a pole flip.
       assert.ok(step<=Math.max(15,a.wrist.distanceTo(previous.wrist)*1000+1))
       assert.ok(a.bend.angleTo(previous.bend)<.12)
       maxStep=Math.max(maxStep,step)
     }
     previous=a
   }
   console.log('SR-17',name,hero?'C-T':'FPS',frames.length,'ticks. Peak vs bottom (px at 720p)',old.toFixed(2),'->',now.toFixed(2),'max transform delta',delta,'wrist (deg)',wrist.toFixed(2),'max step (mm)',maxStep.toFixed(2))
   assert.ok(old>20&&now<(hero?-2:-25))
   assert.ok(delta<1e-7&&wrist<65)
 })
}
test('VX-9 and free hands retain the same IK and twist. Aiming while the left hand is released does not apply tuck.',()=>{
 for(const [name,slot] of [['shoot',1],['burst',1],['open',0],['sticks',0],['reload',0],['melee',0]]){
   let checked=0
   for(const f of tape(name,slot)){
     draw(f,false)
     if(m.targets.left?.cradle)continue
     const a=arm.state,twist=arm.fore.quaternion.clone()
     draw(f,true)
     assert.ok(a.elbow.distanceTo(arm.state.elbow)<1e-8&&a.wrist.distanceTo(arm.state.wrist)<1e-8)
     assert.ok(twist.angleTo(arm.fore.quaternion)<1e-6)
     checked++
   }
   assert.ok(checked>2,name)
 }
})
test('ORBIT • visible guard components and old pad are mutually exclusive, geometry and normals are finite',()=>{
 const cup=arm.upper.getObjectByName('ORBIT • elbow cup'),band=arm.fore.getObjectByName('ORBIT • support gusset'),old=arm.upper.getObjectByName('ORBIT • classic pad')
 for(const mesh of [cup,band]){
   for(const a of Object.values(mesh.geometry.attributes))assert.ok(a.array.every(Number.isFinite))
   assert.equal(mesh.material,m.surfaces.mat)
 }
 for(const [baseline,legacy] of [[false,true],[false,false],[true,false],[false,false]]){
   draw(tape('shoot')[80],legacy,false,{baseline})
   assert.equal(old.visible,legacy||baseline)
   assert.equal(cup.visible,!old.visible)
   assert.equal(band.visible,cup.visible)
 }
})
test('Studio v0.5.0 migration keeps the clip, cue settings and edits. v0.5.1 also remembers the comparison.',()=>{
 const s={...initial(),clip:'burst',force:118,fx:false,tick:89,foley:false}
 s.left.twist=-9
 const obj={...s,version:'0.5.0'}
 delete obj.legacyElbow
 assert.deepEqual(decode(JSON.stringify(obj)),s)
 s.legacyElbow=true
 assert.deepEqual(decode(JSON.stringify(s)),s)
})

test('FLOW • full magazine fired in motion, hip to ADS and back, steady hand target and shoulder clearance',()=>{
 const tune=PROFILES.FLOW,body=spawn({},tune),view=newView(body,tune),gear=createArsenal(),world=boxWorld()
 world.add(0,-.5,-10,100,1,100)
 m.reset()
 let n=0,peak=-Infinity
 for(let i=-40;i<=440;i++){
   const cmd={forward:1,right:Math.sin(.021*i),aim:i>=90&&i<=310,fire:i>=0}
   body.events.length=0
   step(body,cmd,world,tune)
   viewStep(view,body,tune)
   const eye=sampleView(view,body)
   gear.queue(cmd)
   const events=gear.update(STEP)
   if(events.some(e=>e.type==='shot'))n++
   m.drive(gear.state,events,body.aiming,true,view,eye)
   draw({state:gear.state,eye,v:view,handling:m.handling,time:i*STEP,motion:.7,kind:'armed'},false)
   peak=Math.max(peak,clearance(.060001))
   assert.ok(arm.state.error<1e-7)
 }
 console.log('Moving FLOW hip/ADS blend',n,'shots, peak vs bottom (720p)',peak.toFixed(2))
 assert.equal(n,30)
 assert.ok(body.speed>1&&body.z<-5)
 assert.ok(peak<0)
})
