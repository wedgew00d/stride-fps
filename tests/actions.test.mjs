import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  createHumanFPS, flatWorld, PROFILES, STEP, controls, movementKeys, buttonState,
  assistTarget, aimCorrection, visibleThroughBoxes, findClimb
} from '../kit/index.mjs'
import { course } from '../src/course.mjs'

const run={forward:1,run:true}
const eps=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<e,a+' vs '+b)
const ticks=(p,n,input={})=>{for(let i=0;i<n;i++)p.update(input,STEP)}
function pair(k,key,t){
  k.press(key,t);k.release(key,t+40);k.press(key,t+120)
}
for(const [key,dx,dz] of [['KeyW',0,-1],['KeyS',0,1],['KeyD',1,0],['KeyA',-1,0]]){
  test(key+' double press runs, release gap and second pair slide in the same direction',()=>{
    const k=movementKeys(),p=createHumanFPS(flatWorld())
    pair(k,key,0)
    for(let i=0;i<40;i++)p.update(k.read(121+i*1000*STEP),STEP)
    assert.equal(p.state,'SPRINT');eps(p.body.speed,p.tune.run)
    k.release(key,455);ticks(p,7,k.read(512))
    k.press(key,517);ticks(p,6,k.read(519));k.release(key,569)
    ticks(p,5,k.read(570));k.press(key,611)
    const cmd=k.read(612)
    assert.ok(cmd.slideDir)
    p.update(cmd,STEP)
    ticks(p,15,k.read(620))
    assert.equal(p.state,'SLIDE')
    eps(p.body.vx,dx*p.body.speed);eps(p.body.vz,dz*p.body.speed)
    assert.equal(k.read(650).slideDir,null)
  })
}
test('W held during D,D yields a rightward slide without residual forward drift',()=>{
  const k=movementKeys(),p=createHumanFPS(flatWorld())
  pair(k,'KeyW',0);ticks(p,70,k.read(140))
  pair(k,'KeyD',800)
  const z=p.body.z
  p.update(k.read(921),STEP);ticks(p,45,k.read(940))
  assert.equal(p.state,'SLIDE');eps(p.body.z,z);assert.ok(p.body.x>3)
})
test('ignore key repeat, mismatched keys, slow pairs, disabled pairs and expired running state',()=>{
  for(const mode of ['repeat','mixed','slow','disabled']){
    const k=movementKeys({doubleTap:mode!=='disabled',tapMs:180})
    k.press('KeyW',0)
    if(mode!=='repeat')k.release('KeyW',12)
    k.press(mode==='mixed'?'KeyA':'KeyW',mode==='slow'?181:100)
    assert.equal(k.read(182).omni,false)
  }
  const k=movementKeys({tapMs:160})
  pair(k,'KeyW',0);k.release('KeyW',140)
  assert.equal(k.read(150).omni,true);assert.equal(k.read(310).omni,false)
  pair(k,'KeyW',320)
  const o=k.read(450)
  assert.equal(o.omni,true);assert.equal(o.slideDir,null)
  k.clear();assert.equal(k.read(471).omni,false)
})
test('two pairs between display updates produce one sprint and one buffered slide',()=>{
  const k=movementKeys(),p=createHumanFPS(flatWorld())
  pair(k,'KeyS',0);k.release('KeyS',139)
  pair(k,'KeyS',166);k.release('KeyS',310)
  let slides=0
  for(let i=0;i<150;i++){
    const events=p.update(k.read(320+i*1000/240),1/240)
    slides+=events.filter(e=>e.type==='slide').length
  }
  assert.equal(slides,1);assert.equal(p.state,'SLIDE');assert.ok(p.body.z>3)
})
test('tap C at rest toggles, even across a frame shorter than one fixed step',()=>{
  const p=createHumanFPS(flatWorld())
  p.update({lowTap:true},STEP/2);p.update({},STEP/2)
  ticks(p,30);assert.equal(p.state,'CROUCH')
  p.update({lowTap:true},STEP);assert.equal(p.state,'IDLE')
})
test('a short crouch at 0, 83 and 225 ms into a run is enough for a full slide on every profile',()=>{
  for(const name of Object.keys(PROFILES))for(const pre of [0,10,27]){
    const p=createHumanFPS(flatWorld(),{name})
    ticks(p,pre,run)
    let slides=0,frames=0
    for(let i=0;i<155;i++){
      const events=p.update({...run,lowTap:i===0},STEP)
      slides+=events.filter(e=>e.type==='slide').length
      frames+=Number(p.body.slide>0)
    }
    assert.equal(slides,1)
    assert.ok(frames>=p.tune.slideTime/STEP-1.01)
    assert.equal(p.state,'SPRINT')
  }
})
test('a second C cancels slide or pending request, a beam prevents unsafe standing',()=>{
  const p=createHumanFPS(flatWorld())
  p.update({...run,lowTap:true},STEP);assert.ok(p.body.pendingSlide)
  p.update({...run,lowTap:true},STEP);ticks(p,40,run);assert.equal(p.state,'SPRINT')
  p.update({...run,lowTap:true},STEP);assert.equal(p.state,'SLIDE')
  p.update({...run,lowTap:true},STEP);assert.equal(p.state,'SPRINT')
  const w=flatWorld(),c=createHumanFPS(w)
  c.update({lowTap:true},STEP);w.add(0,1.5,0,2,.3,2)
  c.update({lowTap:true},STEP);assert.equal(c.state,'CROUCH')
  ticks(c,90,{forward:1});assert.equal(c.state,'MOVE')
})
test('toggle by default on all devices and explicit hold option for both actions',()=>{
  assert.ok(controls.toggleAim&&controls.toggleLow)
  for(const id of ['mouse','pad','touch']){
    for(const hold of [true,false]){
      const b=buttonState({toggleAim:!hold,toggleLow:!hold}),p=createHumanFPS(flatWorld())
      for(let i=0;i<2;i++){
        b.press('aim',id);b.press('low',id)
      }
      p.update(b.read(),STEP);assert.ok(p.body.aiming&&p.body.low)
      b.release('low',id);b.release('aim',id)
      p.update(b.read(),STEP)
      assert.equal(p.body.low,!hold);assert.equal(p.body.aiming,!hold)
      if(!hold){
        b.press('low',id);b.press('aim',id);p.update(b.read(),STEP)
        assert.ok(!p.body.low&&!p.body.aiming)
      }
    }
  }
})
const eye={x:0,y:1.6,z:0,yaw:0,pitch:0}
const at=(degrees,d=10)=>({x:d*Math.sin(degrees*Math.PI/180),y:1.6,z:-d*Math.cos(degrees*Math.PI/180)})
test('assist checks angle, range, enabled and hit flags, occlusion and closest candidate',()=>{
  const a=at(4),b=at(-2)
  eps(assistTarget(eye,[a,b]).angle,2)
  assert.equal(assistTarget(eye,[a,b],controls,(_,q)=>q!==b).target,a)
  for(const o of [{assist:false},{assistStrength:0},{assistAngle:1.99},{assistRange:9.9}])
    assert.equal(assistTarget(eye,[a,b],o),null)
  assert.equal(assistTarget(eye,[{...b,hit:true},{...a,enabled:false},at(178),at(5.01)]),null)
  const w=flatWorld();w.add(0,1.6,-4,2,2,.3)
  assert.equal(visibleThroughBoxes(w.boxes,eye,a),false)
  assert.equal(visibleThroughBoxes(w.boxes,eye,at(0,2)),true)
  assert.equal(visibleThroughBoxes(w.boxes,eye,at(35)),true)
})
test('assist strength, angular wrap, intentional flicks, hip fire and near-centre convergence',()=>{
  const q=at(-179)
  const e={...eye,yaw:179*Math.PI/180}
  const a=assistTarget(e,[q]),b=assistTarget(e,[q],{assistStrength:90})
  eps(a.yaw,Math.PI/90)
  const move=aimCorrection(a,1/60)
  assert.ok(move.yaw>0&&move.yaw<a.yaw&&move.yaw<aimCorrection(b,1/60).yaw)
  assert.equal(aimCorrection(a,1/60,0).yaw,0)
  assert.equal(aimCorrection(a,1/60,1,.2).yaw,0)
  assert.equal(aimCorrection(null,1/60).pitch,0)
})
function climb(p,w,ladder=false){
  const events=p.update({interact:true},STEP).map(e=>e.type)
  assert.equal(p.body.climb?.ladder,ladder)
  for(let i=0;i<260&&p.body.climb;i++){
    events.push(...p.update({forward:1},STEP).map(e=>e.type))
    const b=p.body
    assert.ok(w.clear(b.x,b.y,b.z,p.tune.radius,p.tune.height))
  }
  assert.equal(events[0],'grab');assert.ok(events.includes('pull'))
  assert.equal(events.at(-1),'climbEnd');assert.equal(p.body.grounded,true)
  return events
}
test('two independent E presses climb the front faces to 2.05 m and 4.20 m',()=>{
  const {world}=course(),p=createHumanFPS(world,{}, {x:6.75,z:10.6})
  climb(p,world);eps(p.body.y,2.05)
  ticks(p,35,{forward:1});climb(p,world);eps(p.body.y,4.2)
  assert.equal(findClimb(p.body,world,p.tune),null)
})
test('4.20 m side climb and roof access through the rail opening',()=>{
  const {world}=course(),p=createHumanFPS(world,{},{x:9.55,z:5.6,yaw:-Math.PI/2})
  const events=climb(p,world,true);eps(p.body.y,4.2)
  assert.equal(events.filter(type=>type==='grip').length,3)
  p.reset({x:6.75,z:3.5,yaw:Math.PI})
  assert.equal(findClimb(p.body,world,p.tune),null)
  p.reset({x:9.55,z:6.5,yaw:-Math.PI/2})
  assert.equal(findClimb(p.body,world,p.tune),null)
  p.reset({x:8.4,z:-4,yaw:Math.PI/2})
  climb(p,world);eps(p.body.y,2.1)
})
test('climb requires a clear facing edge, the correct tag, safe ceiling and reachable top',()=>{
  const w=flatWorld(),p=createHumanFPS(w)
  const b=w.add(0,1.5,-2,3,3,2)
  const check=()=>findClimb(p.body,w,p.tune)
  assert.equal(check(),null)
  b.climbable=true;assert.equal(check(),null)
  b.climbable='ladder';assert.ok(check())
  p.reset({yaw:Math.PI});assert.equal(check(),null)
  p.reset({z:1.5});assert.equal(check(),null)
  p.reset({x:1.45});assert.equal(check(),null)
  p.reset();w.add(0,4.5,-1.6,1,.4,1)
  assert.equal(check(),null)
})
test('E can be queued approaching a box, and a new obstacle interrupts without clipping',()=>{
  const w=flatWorld(),p=createHumanFPS(w,{}, {z:.7})
  w.add(0,1,-2,4,2,2).climbable=true
  p.update({interact:true,forward:1},STEP)
  assert.ok(!p.body.climb)
  ticks(p,14,{forward:1});assert.ok(p.body.climb)
  w.add(0,2.7,-1.5,1,.2,1)
  const events=[]
  for(let i=0;i<125;i++){
    events.push(...p.update({},STEP).map(e=>e.type))
    assert.ok(w.clear(p.body.x,p.body.y,p.body.z,p.tune.radius,p.body.height))
  }
  assert.ok(events.includes('climbAbort')&&events.includes('land'))
  assert.ok(!p.body.climb);assert.ok(p.body.y<.001)
})
