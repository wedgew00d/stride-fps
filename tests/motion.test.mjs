import {test} from 'node:test'
import assert from 'node:assert/strict'
import {spawn,PROFILES,turn,advance,step,STEP} from '../kit/controller.mjs'
import {boxWorld,flatWorld} from '../kit/world.mjs'
import {newView,viewStep,sampleView} from '../kit/view.mjs'
import {measure} from '../kit/bench.mjs'
import {autopilot} from '../src/demo.mjs'
import {START,course,freshRun,race} from '../src/course.mjs'
const t=PROFILES.CORE
const run={forward:1,run:true}
const near=(a,b,eps=1e-7)=>assert.ok(Math.abs(a-b)<eps,a+' != '+b)
function ticks(s,w,n,c={},p=t){
  for(let i=0;i<n;i++)step(s,c,w,p)
}
test('reproducible profile benchmarks and an independent config',()=>{
  const m=Object.values(PROFILES).map(measure)
  assert.deepEqual(m.map(u=>u.start),[175,125,192])
  assert.deepEqual(m.map(u=>u.distance),[.6,.35,.8])
  assert.deepEqual(m.map(u=>u.reverse),[117,75,133])
  assert.deepEqual(m.map(u=>u.carry),[5.72,4.83,7.14])
  assert.deepEqual(m.map(u=>u.height),[1.13,.98,1.23])
  const custom={...t,brake:99}
  assert.ok(measure(custom).distance<.6)
  assert.equal(t.brake,63)
})
test('same held inputs and jump edge at 24/30/60/75/90/120/144/240 Hz',()=>{
  for(const profile of Object.values(PROFILES)){
    const world=flatWorld()
    let ref
    for(const rate of [24,30,60,75,90,120,144,240]){
      const s=spawn({},profile),events=[]
      for(let f=0;f<3*rate;f++){
        const list=advance(s,{...run,low:f>=rate&&f<rate*2,jump:f===2*rate},1/rate,world,profile)
        events.push(...list.map(e=>e.type+'@'+e.tick))
      }
      assert.equal(s.tick,360)
      const shot=[s.x,s.y,s.z,s.vx,s.vy,s.vz,events]
      if(!ref)ref=shot
      assert.deepEqual(shot,ref)
    }
  }
})
test('diagonal is normalized, analog magnitude is kept, aim cancels sprint',()=>{
  const s=spawn(),world=flatWorld()
  ticks(s,world,60,{...run,right:1})
  near(s.speed,t.run);near(s.vx,-s.vz)
  ticks(s,world,40,{...run,aim:true});near(s.speed,t.aim)
  ticks(s,world,40,{right:.5});near(s.speed,t.walk*.5)
  ticks(s,world,60,{});assert.equal(s.speed,0)
})
test('mouse deltas apply immediately without dt, look changes do not steer a ballistic jump',()=>{
  const s=spawn(),world=flatWorld()
  ticks(s,world,44,run)
  step(s,{jump:true},world)
  turn(s,.58,-3.5);near(s.yaw,.58);near(s.pitch,-1.51)
  ticks(s,world,20)
  near(s.vx,0);near(s.vz,-t.run)
})
test('variable FOV, view motion, aspect and view sampling do not write the controller',()=>{
  const s=spawn(),w=flatWorld(),v=newView(s,t)
  for(let i=0;i<140;i++){
    advance(s,{...run,jump:i===41},1/144,w,t,(p,k)=>viewStep(v,p,t,k))
    const copy=structuredClone(s)
    for(const ratio of [.45,1,16/9,2.145]){
      const main=sampleView(v,s,{fov:111,aspect:ratio,motion:1.27})
      assert.ok(Object.values(main).every(Number.isFinite))
      sampleView(v,s,{fov:80,aspect:ratio,motion:0})
    }
    assert.deepEqual(s,copy)
  }
})
test('a substep jump is kept and consumed once, large dt is bounded',()=>{
  const w=flatWorld(),s=spawn()
  assert.equal(advance(s,{jump:true},STEP*.4,w).length,0)
  assert.equal(advance(s,{},STEP*.6,w)[0].type,'jump')
  advance(s,{},.9,w);assert.equal(s.tick,16)
  assert.ok(!s.events.some(e=>e.type==='jump'))
})
test('jump at the edge, expiry after walking off, and no extra mid-air jump',()=>{
  const w=boxWorld();w.add(0,-.5,1,3,1,2)
  for(const [gap,valid] of [[8,true],[14,false]]){
    const s=spawn({z:.5})
    while(s.grounded)step(s,run,w)
    ticks(s,w,gap,run);step(s,{jump:true},w);step(s,{jump:true},w)
    assert.equal(s.events.filter(e=>e.type==='jump').length,+valid)
  }
})
test('early jump/slide near the ground and long-held crouch',()=>{
  for(const action of ['jump','low']){
    const w=flatWorld(),s=spawn()
    ticks(s,w,30,run);step(s,{...run,jump:true},w)
    ticks(s,w,67,run)
    assert.ok(!s.grounded)
    step(s,{...run,[action]:true},w)
    ticks(s,w,11,{...run,low:action==='low'})
    if(action==='jump'){assert.ok(s.vy>0);assert.equal(s.events.filter(e=>e.type==='jump').length,2)}
    else{
      assert.ok(s.slide>0)
      ticks(s,w,148,{...run,low:true})
      assert.equal(s.events.filter(e=>e.type==='slide').length,1)
      assert.ok(s.low&&!s.slide)
    }
  }
})
test('late crouch release and jump below the low beam do not push eye through concrete',()=>{
  const s=spawn({...START,z:2.1}),w=course().world,v=newView(s,t)
  ticks(s,w,50,run);near(s.z,.86,.0001)
  ticks(s,w,35,{...run,low:true})
  assert.ok(Math.abs(s.z)<.3&&s.low)
  for(let i=0;i<20;i++){
    advance(s,{...run,jump:i===0},STEP,w,t,(r,k)=>viewStep(v,r,t,k))
    const eye=sampleView(v,s)
    assert.ok(eye.y<1.31);assert.ok(s.grounded&&s.low)
  }
  ticks(s,w,40,run);assert.ok(!s.low);assert.equal(s.y,0)
})
test('wall preserves the tangent, not the inward component',()=>{
  const s=spawn(),w=flatWorld()
  w.add(1.5,1,0,1,2,40)
  ticks(s,w,90,{...run,right:1})
  near(s.x,1-t.radius,2e-5)
  near(s.vx,0);assert.ok(s.z< -3)
})
test('stair height, step limit and head clearance during a step',()=>{
  for(const [height,top,allowed] of [[.39,9,true],[.40,9,false],[.28,2,false]]){
    const w=flatWorld(),s=spawn()
    w.add(0,height/2,-3,2,height,4)
    w.add(0,top+.2,-3,2,.4,4)
    ticks(s,w,41,run);near(s.y,allowed?height:0)
    assert.equal(s.z< -1,allowed)
    assert.ok(w.clear(s.x,s.y,s.z,t.radius,s.height))
  }
})
test('ten steps up and down cause no false landing or missed tread',()=>{
  const w=course().world,s=spawn({x:12.7,z:7})
  ticks(s,w,446,run)
  assert.equal(s.events.filter(e=>e.type==='stepHeight').length,20)
  assert.equal(s.events.filter(e=>e.type==='land').length,0)
  assert.ok(s.grounded);near(s.y,0)
})
test('ceiling clamps an upward jump without teleporting',()=>{
  const w=flatWorld(),s=spawn()
  w.add(0,2.45,0,10,.4,10)
  let highest=0
  for(let i=0;i<150;i++){step(s,{jump:i===0},w);highest=Math.max(highest,s.y)}
  near(highest,2.25-t.height);assert.ok(s.grounded)
})
test('an ordered timed run completes on all three profiles including an actual slide and jump',()=>{
  const w=course().world
  for(const p of Object.values(PROFILES)){
    const s=spawn(START,p),r=freshRun(),gates=[]
    for(let i=0;i<1000&&!r.finish;i++){
      const z=s.z
      step(s,autopilot(s,p),w,p)
      const gate=race(r,s,z)
      if(gate)gates.push(gate)
      if(gate==='SLIDE')assert.ok(s.slide>0)
      if(gate==='JUMP')assert.ok(s.y>.9)
      assert.ok(w.clear(s.x,s.y,s.z,p.radius,s.height))
    }
    assert.deepEqual(gates,['START','SLIDE','JUMP','FINISH'])
    assert.ok(r.finish>r.start&&r.time>4&&r.time<5)
  }
})
test('cannot earn the finish by bypassing a gate',()=>{
  const r=freshRun()
  race(r,{z:10.9,x:0,y:0,tick:56},11.1)
  race(r,{z:-.01,x:6,y:0,tick:200},.02)
  race(r,{z:-14.1,x:0,y:1,tick:450},-13.9)
  race(r,{z:-30.1,x:0,y:0,tick:630},-29.9)
  assert.equal(r.next,1);assert.equal(r.finish,0)
})
test('arbitrary movement stays finite and clear of obstacles after each tick',()=>{
  const w=course().world
  let seed=9339
  const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  for(const p of Object.values(PROFILES)){
    const s=spawn(START,p)
    for(let j=0;j<360;j++){
      s.yaw+=rng()*2-1
      const c={run:rng()>.2,forward:1,right:rng()*2-1,low:rng()<.2}
      const jump=rng()<.24
      for(let i=0;i<54;i++){
        s.events.length=0;step(s,{...c,jump:jump&&!i},w,p)
        assert.ok(Number.isFinite(s.speed)&&Math.abs(s.x)<18&&Math.abs(s.z)<42&&s.y>=0)
        assert.ok(w.clear(s.x,s.y,s.z,p.radius,s.height),JSON.stringify(s))
      }
    }
  }
})

