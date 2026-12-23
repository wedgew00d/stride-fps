import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector3,Euler} from 'three'
import {trainer,BOARD,makeDeck} from '../src/trainer.mjs'
import {carrierFrame,bayDeck,driverLink,createBoarding,spawn,PROFILES,STEP,step,createBodyMotion,seatWeight,boxWorld} from '../kit/index.mjs'
const near=(a,b,eps=1e-7)=>assert.ok(Math.abs(a-b)<eps,a+' != '+b)
const seq=(n,fn)=>{for(let i=0;i<n;i++)fn(i)}
const walk={forward:1}
function rig(profile='FLOW',origin=BOARD){
 const events=[],t=trainer({emit:k=>events.push(k)}),s=spawn(origin,PROFILES[profile])
 function run(n,input={}){
   seq(n,()=>{
     s.events.length=0;step(s,t.board.route(input),t.world,PROFILES[profile]);t.step(s)
     assert.ok(Math.abs(t.f.yaw)<.26&&Math.abs(t.f.bank)<.15,'heading bound')
     assert.ok(Object.values(t.f).every(v=>typeof v==='boolean'||Number.isFinite(v)))
   })
 }
 function dock(){
   run(279,walk);run(17);assert.equal(t.focus(s),'hatch')
   t.use(s);run(160);assert.equal(t.board.door,1)
   run(80,walk);run(12);assert.equal(t.focus(s),'pilot')
 }
 function depart(){
   dock();t.use(s);run(153);assert.equal(t.board.driver,null);run(1);assert.ok(t.board.driver)
   run(5);assert.equal(t.board.door,0)
 }
 return {t,s,dock,run,events,depart}
}
test('carrier basis agrees with Three YZX and preserves point velocities including rotation',()=>{
 const p={x:.83,y:1.44,z:-.67},base={x:4,y:6,z:-7,yaw:1.1,bank:.09}
 const at=carrierFrame(base),next=carrierFrame({...base,x:4.05,yaw:1.125},at.snapshot),v=next.velocity(p)
 const ref=new Vector3(...Object.values(p)).applyEuler(new Euler(0,1.1,.09,'YZX')).add(new Vector3(4,6,-7))
 for(const k of ['x','y','z']){
   near(at.world(p)[k],ref[k]);near(at.local(at.world(p))[k],p[k])
   near(v[k],(next.world(p)[k]-ref[k])/STEP)
 }
})
test('bay transfer does not mistake eye elevation for foot elevation',()=>{
 const bay={move:(p,x,z,r,h)=>({x:p.x+x,z:p.z+z,y:h+2}),floorAt:()=>2}
 assert.deepEqual(bayDeck(bay).moveXZ({x:1,z:0},0,-1),{x:1,z:-1,y:2})
})
test('driver transfer is idempotent and axes stay muted before a neutral sample',()=>{
 const changes=[],port=driverLink({setDriver:q=>changes.push(q)}),d=()=>{}
 port.set(d);port.set(d);assert.deepEqual(port.read(walk),{})
 assert.deepEqual(port.read({fire:true}),{});port.read({});assert.equal(port.read(walk),walk)
 port.release();port.release();assert.deepEqual(changes,[d,null]);assert.equal(port.read({}),null)
})
test('ramp runs continuously at 1:4, soles follow its normal, step back down to level deck',()=>{
 const {t,s,run}=rig(),motion=createBodyMotion({floor:t.world.floor})
 let samples=0
 seq(240,()=>{
   run(1,walk);assert.ok(s.grounded)
   const frame=motion.step(s,{})
   if(s.z>5.65&&s.z<9){
     near(s.y,(9.7-s.z)*.25);if(frame.feet.some(f=>f.planted&&f.tip>.15))samples++
   }
 })
 assert.ok(samples>5);run(320,{forward:-1});near(s.y,0)
})
test('stair bypass has six independent risers without jumping',()=>{
 const {s,run}=rig('FLOW',{...BOARD,x:2.16})
 const heights=new Set()
 seq(245,()=>{run(1,walk);assert.ok(s.grounded);heights.add(s.y.toFixed(2))})
 assert.equal(heights.size,7);near(s.y,1.2)
})
test('cancelling a handle or seat before the latch restores the exact standing pose and driver',()=>{
 const {s,t,run}=rig();run(260,walk);run(13)
 for(const [i,n] of [55,107].entries()){
   const pose={...s}
   t.use(s);run(n);assert.equal(t.focus(s),'cancel')
   t.use(s);run(n+1);assert.equal(t.board.driver,null);assert.equal(t.board.track,null)
   for(const k of ['x','z','yaw','pitch'])near(s[k],pose[k])
   run(76);near(t.board.door,i)
   if(!i){t.use(s);run(178);run(80,walk);run(24)}
 }
})
test('pilot ingress raises the seat exactly once and the hatch cannot reopen in motion',()=>{
 const {s,t,run,dock,events}=rig();dock()
 t.use(s);let weight=0
 seq(314,()=>{run(1);const w=seatWeight(t.board.track);assert.ok(w>=weight);weight=w})
 near(weight,1)
 assert.equal(events.filter(e=>e==='online').length,1)
 t.use(s);run(161);assert.ok(t.returning);assert.equal(t.focus(s),null);near(t.board.door,0)
 run(330);near(t.board.door,1)
})
for(const mode of ['CORE','SNAP','FLOW'])test(mode+' • approach, launch, ring pass, release, walk and jump in return frame, disembark',()=>{
 const {s,t,run,depart}=rig(mode);depart()
 run(560,walk);assert.equal(t.f.count,3);assert.equal(t.f.z,-55)
 t.use(s);run(163);assert.ok(t.returning&&!t.board.driver)
 const a=t.frame.world(s);run(16,{jump:true,right:1})
 assert.ok(!s.grounded&&s.x>0);assert.ok(t.frame.world(s).z>a.z)
 run(103,{forward:-1});assert.ok(s.z<2.6&&s.grounded)
 run(431);run(300,{forward:-1});assert.ok(t.done);near(s.y,0)
 t.reset();assert.equal(t.done,false);assert.equal(t.board.driver,null);near(t.f.z,0)
})
test('gate miss can be corrected while held at gate, early return permits reboarding',()=>{
 const {s,t,run,depart}=rig();depart();run(243,{forward:1,right:1})
 assert.ok(t.f.miss);assert.equal(t.f.count,0)
 run(106,{forward:1,right:-1});assert.equal(t.f.count,1)
 t.use(s);run(713);assert.equal(t.focus(s),'pilot')
 t.use(s);run(180);run(572,walk)
 assert.equal(t.f.count,3)
})
test('cancel before a simulation frame and repeated interaction do not create a second seat',()=>{
 const {s,t,run}=rig();run(269,walk)
 assert.ok(t.use(s));assert.ok(t.use(s));assert.equal(t.use(s),false)
 run(1);assert.equal(t.board.track,null);assert.equal(t.board.door,0)
})
test('walking capsule never penetrates the cabin roof',()=>{
 const {s,t,run,dock}=rig();dock()
 run(1,{jump:true});seq(140,()=>{run(1);assert.ok(s.y+s.height<=3.7+1e-6)})
 assert.ok(s.grounded)
})
test('a fresh forward press on the first frame after hatch and seat is accepted',()=>{
 const {t,s,run}=rig()
 run(268,walk);run(15);t.use(s);run(153)
 const z=s.z;run(1,walk);assert.ok(s.z<z)
 run(74,walk);run(14);t.use(s);run(154);run(1,walk)
 assert.ok(t.f.z<0)
})
test('a held stick across the latch remains muted until it has returned to rest',()=>{
 const {s,t,run,dock}=rig();dock()
 t.use(s);run(185,walk);near(t.f.z,0)
 run(1);run(1,walk);assert.ok(t.f.z<0)
})
