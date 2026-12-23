// STRIDE v0.8.0 | Validate actual opening vertices, not just the joint centre.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createBodyDisplay} from '../src/body-display.mjs'
import {createSurfaces} from '../model/surfaces.mjs'
import {createBodyRig,createLegFraming} from '../model/index.mjs'
import {PROFILES,spawn,newView,step,viewStep,sampleView,flatWorld} from '../kit/index.mjs'
import {tape} from '../studio/clips.mjs'
import {decode,initial} from '../studio/panel.mjs'
const scene=new T.Scene(),world=flatWorld(),weapon={scene,surfaces:createSurfaces()}
const body=createBodyDisplay({scene,world,weapon}),{rig}=body
const cam=new T.PerspectiveCamera(70,16/9,.025,160),mat=new T.Matrix4()
const v=new T.Vector4(),vp=new T.Matrix4()
const hems=rig.legs.map(l=>{
 const mesh=l.thigh.getObjectByName('Vector weave • thigh')
 const pos=mesh.geometry.attributes.position,indices=[]
 for(let i=0;i<pos.count;i++)if(Math.abs(pos.getY(i)-.020)<1e-6)indices.push(i)
 assert.equal(indices.length,43)
 return {mesh,pos,indices}
})
function project(){
 assert.ok(!rig.core.waist.visible&&!rig.core.head.visible&&!rig.core.torso.visible&&!rig.bib.visible)
 vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
 let worst=-Infinity
 for(const {mesh,pos,indices} of hems){
   mat.multiplyMatrices(vp,mesh.matrixWorld)
   for(const i of indices){
     v.set(pos.getX(i),pos.getY(i),pos.getZ(i),1).applyMatrix4(mat)
     if(v.w>cam.near)worst=Math.max(worst,(1+v.y/v.w)*360)
   }
 }
 return worst
}
function camera(e,aspect=16/9,fov=e.fov){
 cam.position.set(e.x,e.y,e.z);cam.rotation.set(e.pitch,-e.yaw,e.roll,'YXZ')
 cam.aspect=aspect;cam.fov=fov;cam.updateProjectionMatrix();cam.updateMatrixWorld()
}
test('Range: hems below frame through the whole look sweep, run, ground and air slides, jump, crouch and ADS',()=>{
 let peak=-Infinity,n=0
 const profile=PROFILES.FLOW
 for(const [aspect,fov] of [[21/9,80],[16/9,103],[16/9,118],[390/844,118],[1,103]]){
   const s=spawn({pitch:0,yaw:1.17},profile),view=newView(s,profile)
   body.reset(s,view)
   for(let i=0;i<630;i++){
     s.pitch=i<100?1.51-3.02*i/99:i<510?-1.51:-1.51+1.85*(i-510)/119
     s.events.length=0
     const run=i>=184&&i<493
     step(s,{forward:+run,run,lowTap:[104,161,236,393].includes(i),jump:i===373,aim:i>=531},world,profile)
     viewStep(view,s,profile);body.tick(s,view)
     camera(sampleView(view,s,{aspect,fov}),aspect)
     body.draw(cam,null,{body:true})
     const p=project()
     assert.ok(p<0,'seam enters viewport '+[p,aspect,i])
     peak=Math.max(p,peak);n++
     for(const l of rig.legs){
       for(const key of ['thigh','calf','shoe'])assert.equal(l[key].scale.y,1)
       const down=new T.Vector3(0,-.451,0).applyMatrix4(l.thigh.matrix)
       assert.ok(down.distanceTo(l.joint.position)<1e-6)
     }
   }
 }
 console.log({rangeSamples:n,peakPixels720p:peak})
})
test('Grip camera and contact leg poses survive binding. Full rig returns to its original pose on the next evaluation',()=>{
 const frame=createLegFraming(),other=createBodyRig({surfaces:weapon.surfaces})
 let n=0,peak=-Infinity
 for(const clip of ['ladder','mantle','sticks','land','slide','air']){
   for(const o of tape(clip)){
     const p=o.body
     for(const pitch of [o.eye.pitch,-1.51]){
       camera({...o.eye,pitch},.46,96)
       const lens=cam.projectionMatrix.clone(),world=cam.matrixWorld.clone()
       rig.pose(p,{upper:false,includeSeat:false})
       const knee=rig.legs[0].joint.matrix.clone(),sole=rig.legs[1].shoe.matrix.clone()
       frame(rig,cam)
       const y=project()
       assert.ok(y<0,clip+' '+y);peak=Math.max(peak,y);n++
       assert.ok(lens.equals(cam.projectionMatrix)&&world.equals(cam.matrixWorld))
       assert.ok(knee.equals(rig.legs[0].joint.matrix)&&sole.equals(rig.legs[1].shoe.matrix))
       rig.pose(p);other.pose(p)
       assert.ok(rig.core.torso.visible&&rig.core.waist.visible&&rig.core.head.visible&&!rig.bib.visible)
       assert.ok(other.root.matrix.equals(rig.root.matrix)&&other.legs[0].shoe.matrixWorld.equals(rig.legs[0].shoe.matrixWorld))
     }
   }
 }
 console.log({clipSamples:n,peakPixels720p:peak})
 other.dispose()
})
test('v0.7.2 Studio files migrate without changes to grips, view or timing',()=>{
 const old=initial();old.version='0.7.2';old.look='body';old.tick=44;old.clip='slide'
 assert.deepEqual(decode(JSON.stringify(old)),{...old,version:'0.8.0'})
})
