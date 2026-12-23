// STRIDE 0.8.0 — whole-body, projection and motion regression.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {newView,createHumanFPS,createBodyMotion,flatWorld,deckProbe,seatWeight,STEP,spawn,PROFILES} from '../kit/index.mjs'
import {createBodyRig,solveLeg} from '../model/body.mjs'
import {tape,clips} from '../studio/clips.mjs'
import {initial,decode} from '../studio/panel.mjs'
import {pilotSeat} from '../model/pilot.mjs'
const rig=createBodyRig()
const near=(x,y,eps=1e-8)=>assert.ok(Math.abs(x-y)<eps,`${x} vs ${y}`)
test('The 120 Hz movement, view, events and aim are identical with and without a body',()=>{
 for(const name of Object.keys(PROFILES)){
  const world=flatWorld(),a=createHumanFPS(world,{name}),b=createHumanFPS(world,{name})
  const m=createBodyMotion({floor:deckProbe(world)})
  for(let i=0;i<390;i++){
    const cmd={forward:i%188<100?1:-.3,run:true,right:i%90<47?.4:0,jump:i%75===24,
      lowTap:i%75===38,aim:i%113>87}
    const dt=STEP*(1+i%5)
    a.look(.008,-.001);b.look(.008,-.001)
    a.update(cmd,dt);b.update(cmd,dt,s=>m.step(s,b.view))
    assert.deepEqual(b.body,a.body);assert.deepEqual(b.camera(),a.camera())
  }
 }
})
test('Stationary ground, crouch and moving foot strikes hold the heel and toe on the deck',()=>{
 let n=0,max=0
 for(const name of ['idle','crouch','walk','sprint']){
   let prev=[null,null]
   for(const o of tape(name)){
     rig.pose(o.body)
     for(const [i,l] of rig.legs.entries()){
       const f=o.body.feet[i]
       if(!f.planted&&name!=='idle'&&name!=='crouch'){prev[i]=null;continue}
       const now=[.057,-.197].map(z=>new T.Vector3(0,-.096,z).applyMatrix4(l.shoe.matrixWorld))
       for(const [k,x] of now.entries()){
         near(x.y,0)
         if(prev[i]&&f.planted){max=Math.max(max,prev[i][k].distanceTo(x));n++}
       }
       prev[i]=now
     }
   }
 }
 console.log('Locked sole samples',n,'max drift',max,'m')
 assert.ok(n>100&&max<1e-6)
})
test('Movement clips keep the two bone lengths, joint continuity and ground clearance',()=>{
 let peak=0,samples=0,low=Infinity
 for(const name of Object.keys(clips)){
   const old=[]
   for(const o of tape(name)){
     const p=o.body
     for(const [i,f] of p.feet.entries()){
       const {hip,knee,ankle}=solveLeg(p,f)
       near(hip.distanceTo(knee),p.build.thigh);near(knee.distanceTo(ankle),p.build.shin)
       if(old[i])peak=Math.max(peak,old[i].distanceTo(ankle))
       old[i]=ankle
       const q=new T.Quaternion().setFromEuler(new T.Euler(f.tip,f.toe,0,'YXZ'))
       for(const z of [-.204,.07])low=Math.min(low,p.y+ankle.y+new T.Vector3(0,-.096,z).applyQuaternion(q).y)
       samples++
     }
   }
 }
 console.log('Whole-body tape',Object.keys(clips).length,'clips',samples,'ankles, peak local travel',peak,'m. Minimum sole Y',low)
 assert.ok(peak<.093&&low>-.0001)
})
test('Air slide extends a leg without cancelling ascent and landing compresses the pelvis',()=>{
 const air=tape('air'),jump=tape('jump')
 assert.ok(air[54].body.feet[0].ankle[2]<jump[54].body.feet[0].ankle[2]-.20)
 near(air[54].body.y,jump[54].body.y)
 const land=tape('land'),index=land.findIndex(o=>o.s.y===0)
 assert.ok(index>0)
 assert.ok(land[index+5].body.pelvis[1]<land.at(-1).body.pelvis[1]-.038)
})
test('Seat and feet rewind from the same latch without ever lifting the visor into the forward view',()=>{
 const t=tape('sticks'),a=t[132].body
 for(const k of [0,1,25,42,64,76,78]){
   const tr={id:'pilot',tick:k,clip:{latch:78,end:139}}
   near(seatWeight(tr),seatWeight({...tr,back:true}))
 }
 near(a.seat,1);near(t.at(-1).body.seat,0)
 rig.pose(a)
 const world=rig.legs.map(l=>l.shoe.matrixWorld.toArray())
 const theta=pilotSeat.lens*Math.PI/360
 let gap=Infinity
 for(const l of rig.legs)for(const group of [l.joint,l.calf,l.shoe,l.thigh])group.traverse(obj=>{
   if(!obj.isMesh)return
   const pos=obj.geometry.attributes.position
   for(let i=0;i<pos.count;i++){
     const p=new T.Vector3().fromBufferAttribute(pos,i).applyMatrix4(obj.matrixWorld)
     gap=Math.min(gap,(pilotSeat.eye-p.y)*Math.cos(theta)+(p.z-pilotSeat.setback)*Math.sin(theta))
   }
 })
 console.log('Seated legs, minimum bottom-plane clearance',gap,'m')
 assert.ok(gap>.1)
 rig.pose(t[54].body);rig.pose(a)
 assert.deepEqual(rig.legs.map(l=>l.shoe.matrixWorld.toArray()),world)
})
test('Shoe samples pick the upper deck and ignore a high ceiling',()=>{
 const w=flatWorld();w.add(1,.09,0,1,.18,1);w.add(1,2.3,0,1,.2,1)
 const plane=deckProbe(w)
 near(plane(1,0,0),.18);near(plane(-1,0,0),0)
 const s=spawn({x:1}),m=createBodyMotion({floor:plane})
 const f=m.step(s,newView(s,PROFILES.FLOW))
 for(const foot of f.feet)near(foot.lift,.18)
})
test('Body data and pose round-trip, including the previous 0.6.1 inspector',()=>{
 const old={...initial(),version:'0.6.1',look:'orbit',clip:'sticks',tick:132}
 const cur=decode(JSON.stringify(old));assert.equal(cur.version,'0.8.0');assert.equal(cur.tick,132)
 cur.look='body';cur.cam.range=7.25;assert.deepEqual(decode(JSON.stringify(cur)),cur)
 assert.deepEqual(tape('sprint')[67].body,tape('sprint')[67].body)
})
