import { test } from 'node:test'
import assert from 'node:assert/strict'
import {createHumanFPS,flatWorld,PROFILES,VERSION,STEP} from '../kit/index.mjs'

test('high-level factory loads a JSON profile and keeps independent body state', () => {
  const a = createHumanFPS(flatWorld(), JSON.parse(JSON.stringify({
    name:'FLOW', controller:{ ...PROFILES.FLOW, run:9.5 }, options:{ sense:80,auto:true }
  })), {x:2,z:1})
  const b = createHumanFPS(flatWorld())
  for (let i=0; i<90; i++) a.update({forward:1},1/60)
  assert.equal(a.body.speed,9.5)
  assert.equal(a.state,'SPRINT')
  assert.equal(b.body.speed,0)
  assert.equal(b.state,'IDLE')
  assert.equal(b.tune.run,8.95)
  a.mouse(100,0)
  assert.ok(Math.abs(a.camera().yaw-.136)<1e-8)
  a.reset()
  assert.equal(a.body.x,2)
  assert.equal(a.body.z,1)
  assert.equal(a.camera().yaw,0)
  assert.equal(VERSION,'0.4.1')
})
test('presentation can be sampled many times, movement events still occur only once', () => {
  const player=createHumanFPS(flatWorld())
  let ticks=0
  const events=player.update({jump:true},4*STEP,()=>ticks++)
  for(let i=0;i<9;i++)player.camera(4/3)
  assert.equal(ticks,4)
  assert.deepEqual(events.map(e=>e.type),['jump'])
  assert.deepEqual(player.update({},STEP),[])
})
test('missing world or invalid tuning fails explicitly', () => {
  assert.throws(()=>createHumanFPS({}),TypeError)
  assert.throws(()=>createHumanFPS(flatWorld(),{name:'unknown'}),RangeError)
  assert.throws(()=>createHumanFPS(flatWorld(),{controller:{gravity:0}}),RangeError)
})
test('portable factory exposes a climb prompt and supports an interact press shorter than one tick',()=>{
  const w=flatWorld()
  w.add(0,1,-2,3,2,2).climbable=true
  const p=createHumanFPS(w)
  assert.equal(p.ledge().rise,2)
  p.update({interact:true},STEP*.3);p.update({},STEP*.7)
  assert.equal(p.state,'MANTLE')
  assert.equal(p.ledge(),null)
  for(let i=0;i<100;i++)p.update({},STEP)
  assert.equal(p.body.y,2)
})
test('portable assist obeys ADS, visibility, target state and manual turn priority',()=>{
  const w=flatWorld()
  const q={x:.63,y:1.666,z:-10}
  const p=createHumanFPS(w)
  const focus=()=>{p.update({aim:true},.05);return p.assist([q],.05)}
  p.update({},.05)
  assert.equal(p.assist([q],.05),null)
  assert.equal(focus().target,q)
  assert.ok(p.camera().yaw>0)
  p.look(-.21,0);p.look(.21,0)
  const before=p.body.yaw
  focus()
  assert.equal(p.body.yaw,before)
  q.hit=true;assert.equal(focus(),null);q.hit=false
  w.add(0,1,-3,2,2,1);assert.equal(focus(),null)
  p.reset();assert.equal(p.camera().yaw,0)
  assert.equal(p.options.touch,100);assert.equal(p.options.pad,100)
})
