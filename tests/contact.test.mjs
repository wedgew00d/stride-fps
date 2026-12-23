// STRIDE v0.7.0 • contact arbitration, transactions, world-space rig.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createContactTrack,focusContact,visibleThroughBoxes,spawn,PROFILES,findClimb,createHumanFPS,flatWorld} from '../kit/index.mjs'
import {createViewmodel,fingerTip,contactPose,contactTarget} from '../model/index.mjs'
import {course} from '../src/course.mjs'
import {A,B,PANEL,LIP,DECK,CONSOLE,jobs,createRelay,RELAY,sampleRelay} from '../src/relay.mjs'
import {decode,initial} from '../studio/panel.mjs'
const t=PROFILES.FLOW
function setup(){
 const {world}=course(),events=[],r=createRelay(world,e=>events.push(e)),s=spawn(RELAY,t)
 const run=n=>{for(let j=0;j<n;j++)r.step(s)}
 const begin=()=>r.begin(r.focus(s,t),s,t)
 function boot(i){
   for(let k=0;k<i;k++){assert.equal(begin(),true);run(250)}
 }
 return {world,events,r,s,run,begin,boot}
}
test('Off-axis, obstructed, too high and rear contacts do not steal the focus',()=>{
 const eye={x:0,y:1,z:0,yaw:0,pitch:0}
 const point={id:'a',x:0,y:1,z:-.76}
 const q={...point,id:'b'},obs={l:-.3,r:.3,n:-.4,f:-.2,lo:.5,hi:1.3}
 assert.equal(focusContact(eye,[q,point]).id,'a')
 assert.equal(focusContact(eye,[point,q],{previous:q}).id,'b')
 assert.equal(focusContact(eye,[q],{boxes:[obs]}),null)
 for(const bad of [{z:.7},{x:.74},{z:-1.5},{y:2.1},{enabled:false},{normal:{x:0,y:0,z:-1}}])
   assert.equal(focusContact(eye,[{...point,...bad}]),null)
})
test('A different prompt, owner or action must wait for a new edge',()=>{
 const clip={latch:5,end:9},q={id:'gate',action:'open',owner:'fps'}
 const changes=[],track=createContactTrack((e,c)=>changes.push(e+c.tick))
 for(const change of [{id:'cell'},{owner:'menu'},{action:'close'}])assert.equal(track.begin(q,{...q,...change},clip),false)
 assert.ok(track.begin(q,q,clip))
 assert.equal(track.begin(q,q,clip),false)
 for(let i=0;i<17;i++){track.step();if(i===4)track.release()}
 assert.deepEqual(changes,['begin0','commit5','end9'])
})
test('No interaction through a wall or while sliding, climbing or in flight',()=>{
 const {world,s,r}=setup(),old=r.focus(s,t)
 assert.equal(old.id,'cell')
 for(const field of [{low:true},{slide:1},{grounded:false},{climb:{}},{yaw:Math.PI},{y:1.3}])
   assert.equal(r.focus({...s,...field},t),null)
 // Keep the hands clear if the approach is blocked after showing a valid prompt.
 world.add(s.x,.6,PANEL+.43,.56,1.2,.06)
 assert.equal(r.begin(old,s,t),false)
})
test('Cell, switch, lever • cancel on the last tick, retry and commit exactly once',()=>{
 for(let j=0;j<3;j++){
   const {s,r,run,begin,boot,events}=setup();boot(j)
   const c=jobs[j],x=s.x,z=s.z
   assert.ok(begin());run(c.clip.latch-1)
   assert.equal(r.state.phase,j)
   r.release();run(c.clip.latch)
   assert.equal(r.current,null);assert.equal(r.state.phase,j)
   assert.equal(s.x,x);assert.equal(s.z,z)
   assert.deepEqual(sampleRelay(r.state,null).cell,[A-.302+(j?.202:0),1.396,PANEL+.149])
   assert.ok(begin());run(c.clip.latch);r.release();run(180)
   assert.equal(r.state.phase,j+1)
   assert.equal(events.filter(e=>e==='contact-'+c.id).length,1)
 }
})
test('The same moving shutter blocks the cylinder, aim ray and interaction until clear',()=>{
 const {world,r,begin,run,boot}=setup();boot(2)
 const clear=()=>world.clear(B,0,PANEL-.24,t.radius,t.height)
 const see=()=>visibleThroughBoxes(world.boxes,{x:B,y:1,z:PANEL+1},{x:B,y:1,z:PANEL-1})
 assert.equal(clear(),false);assert.equal(see(),false)
 assert.ok(begin());run(98+72)
 assert.equal(clear(),false);assert.equal(see(),true)
 run(86);assert.ok(clear()&&see())
 const dock=spawn({x:B,z:LIP+.67},t)
 assert.ok(findClimb(dock,world,t));assert.equal(findClimb(dock,world,t).ty,DECK)
 r.reset();assert.ok(!clear()&&!see())
})
test('Pilot handover, partial progress and release cannot reuse input or reset the holder',()=>{
 const {s,r,run,begin,boot,events}=setup();boot(3)
 Object.assign(s,{x:B,y:DECK,z:CONSOLE+.6,pitch:-.32})
 assert.ok(begin());run(80)
 assert.ok(r.current.holding)
 r.drive({right:-1});run(66);r.drive({forward:1});run(24);r.drive({});run(45)
 assert.equal(r.state.score,1)
 r.release();run(75)
 assert.equal(r.current,null)
 assert.equal(events.filter(e=>e==='align').length,1)
 assert.ok(begin());run(100)
 assert.equal(r.state.score,1);assert.ok(Math.abs(r.state.u)+Math.abs(r.state.v)<.00001)
 r.release();run(90)
 r.reset();assert.equal(r.state.score,0);assert.equal(r.state.phase,0)
})
test('A world-space index pad stays on a moving switch through camera translation and rotation',()=>{
 const m=createViewmodel(),hand=m.arms.right.hand,cam=new T.PerspectiveCamera(),socket=new T.Object3D()
 const tip=fingerTip(hand)
 for(let tick=0;tick<=70;tick++){
   const f=tick/70
   cam.position.set(3+.1*f,2,6);cam.rotation.set(-.23,.12*f,.04,'YXZ')
   socket.position.set(3.1,1.81,5.5-.017*f);socket.rotation.z=.38*f
   const goal=contactTarget(socket,cam,1,{tip})
   const k=m.arms.right.solve(goal);assert.ok(k.error<1e-7)
   const index=hand.digits[1],d=new T.Vector3(0,0,-index.lengths[2]*.001-.0087)
   index.joints[2].localToWorld(d);d.applyMatrix4(cam.matrixWorld)
   assert.ok(d.distanceTo(socket.position)<1e-6)
 }
 m.dispose()
})
test('Both hands stay coupled to separate tilted stick sockets. Bone lengths remain unchanged',()=>{
 const m=createViewmodel(),cam=new T.PerspectiveCamera(),links={left:{socket:new T.Object3D()},right:{socket:new T.Object3D()}}
 cam.position.set(B,DECK+t.eye,CONSOLE+.48);cam.rotation.x=-.265
 const clip=jobs[3].clip
 for(let i=0;i<=120;i++){
   const angle=Math.sin(i*Math.PI/60)*.27
   for(const [k,sign] of [['left',-1],['right',1]]){
     const o=links[k].socket
     o.rotation.set(angle,0,-angle*sign)
     o.position.set(0,.14,0).applyQuaternion(o.quaternion).add(new T.Vector3(B+sign*.195,DECK+1.187,CONSOLE))
   }
   const p=contactPose(cam,{clip,tick:78},links)
   assert.equal(p.projection,1)
   for(const [k,sign] of [['left',-1],['right',1]]){
     const arm=m.arms[k],state=arm.solve(p[k])
     const centre=new T.Vector3(-.034*sign,.004,-.079)
     arm.hand.root.localToWorld(centre);centre.applyMatrix4(cam.matrixWorld)
     assert.ok(centre.distanceTo(links[k].socket.position)<1e-6)
     assert.ok(Math.abs(state.elbow.distanceTo(state.shoulder)-.308)<1e-7)
     assert.ok(Math.abs(state.elbow.distanceTo(state.wrist)-.268)<1e-7)
   }
 }
 m.dispose()
})
test('Host profile remains backward compatible. Previous Studio pose imports with legacy elbow intact',()=>{
 assert.equal(createHumanFPS(flatWorld()).tune.run,PROFILES.CORE.run)
 assert.equal(createHumanFPS(flatWorld(),{name:'FLOW'}).tune.run,PROFILES.FLOW.run)
 const old={...initial(),version:'0.5.1',legacyElbow:true}
 const converted=decode(JSON.stringify(old))
 assert.equal(converted.version,'0.7.0');assert.equal(converted.legacyElbow,true)
})
