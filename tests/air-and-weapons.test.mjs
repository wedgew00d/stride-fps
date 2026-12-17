import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createArsenal, meleeTarget, visibleThroughBoxes, flatWorld, createHumanFPS, STEP, PROFILES, advance, spawn} from '../kit/index.mjs'
import {course,START,freshRun,race} from '../src/course.mjs'

const run={forward:1,run:true}
const near=(a,b,e=1e-7)=>assert.ok(Math.abs(a-b)<e,a+' vs '+b)
const ticks=(p,n,c={})=>{for(let i=0;i<n;i++)p.update(c,STEP)}
function flight(name,at=-1,secondJump=false,override={}){
  const p=createHumanFPS(flatWorld(),{name,controller:override})
  ticks(p,40,run)
  const from=p.body.z,track=[],events=[]
  for(let i=0;i<120;i++){
    const frame=p.update({...run,jump:i===0||secondJump&&i===76,lowTap:i===at},STEP)
    events.push(...frame.map(e=>e.type))
    const b=p.body
    track.push({y:b.y,vy:b.vy,eye:p.camera().y,speed:b.speed})
    if(i>0&&b.grounded)break
  }
  return {p,track,events,distance:from-p.body.z}
}
for(const name of Object.keys(PROFILES)){
  test(name+' airborne slide changes horizontal speed, not the arc, landing tick or head height abruptly',()=>{
    const ref=flight(name),trial=flight(name,23)
    assert.equal(ref.track.length,trial.track.length)
    for(const [i,a] of ref.track.entries()){
      const b=trial.track[i]
      near(a.y,b.y);near(a.vy,b.vy)
      assert.ok(Math.abs(a.eye-b.eye)<.047)
    }
    const t=PROFILES[name]
    near(trial.track[23].speed,t.run+t.airKick)
    near(trial.p.body.speed,trial.track[23].speed)
    assert.ok(trial.distance>ref.distance)
    assert.equal(trial.p.state,'SLIDE')
    assert.deepEqual(trial.events.filter(a=>a!=='foot'),['jump','airSlide','slide','land'])
    if(name==='FLOW'){near(ref.distance,6.23333333);near(trial.distance,7.37333333)}
  })
}
test('a jump buffered during the slide takes off with full horizontal speed, then rearms the air move',()=>{
  const {p}=flight('FLOW',23,true)
  const before=p.body.speed
  p.update(run,STEP)
  assert.ok(!p.body.grounded&&p.body.vy>0);near(before,p.body.speed)
  const e=p.update({...run,lowTap:true},STEP)
  assert.equal(e[0].type,'airSlide')
  near(p.body.speed,p.tune.airCap)
})
test('one forward launch per flight including simultaneous jump and crouch, no repeat stacking',()=>{
  const p=createHumanFPS(flatWorld(),{name:'FLOW'},{yaw:Math.PI/2,pitch:-1.1})
  const all=[]
  for(let i=0;i<60;i++)all.push(...p.update({jump:i===0,lowTap:i%5===0},STEP).map(e=>e.type))
  assert.equal(all.filter(x=>x==='airSlide').length,1)
  assert.equal(p.state,'AIR SLIDE')
  near(p.body.speed,11.75);near(p.body.vz,0);assert.ok(p.body.x>5)
})
test('air steering honors the explicit slide direction, zero tuning preserves the older crouch',()=>{
  const p=createHumanFPS(flatWorld())
  p.update({jump:true},STEP)
  p.update({slideDir:{right:-1,forward:0}},STEP/2)
  p.update({},STEP/2)
  near(p.body.vz,0);assert.ok(p.body.vx<-9)
  const old=flight('FLOW',23,false,{airKick:0})
  assert.ok(!old.events.includes('airSlide'));assert.equal(old.p.state,'CROUCH')
})
test('showcase FLOW air slide goes under the beam and a second one clears the jump gate',()=>{
  const s=spawn(START,PROFILES.FLOW),w=course().world,r=freshRun()
  let prev=s.z
  for(let f=140;f<=281;f++)advance(s,{...run,jump:[158,221,239].includes(f),lowTap:[164,227,256].includes(f)},1/30,w,PROFILES.FLOW,q=>{
    race(r,q,prev);prev=q.z
    assert.ok(w.clear(q.x,q.y,q.z,PROFILES.FLOW.radius,q.height))
  })
  assert.equal(r.next,4)
})
test('upper deck airborne slide cannot carry the player out of the arena',()=>{
  const p=createHumanFPS(course().world,{name:'FLOW'},{x:15.3,y:2.1,z:-5,yaw:Math.PI/2})
  p.update({jump:true,lowTap:true},STEP)
  ticks(p,150,run)
  assert.ok(p.body.x<18&&p.body.y>=0)
})
function feed(g,n,cmd={},enabled=true){
  const all=[]
  g.queue(cmd)
  for(let i=0;i<n;i++)all.push(...g.update(STEP,enabled).map(e=>e.type))
  return all
}
test('held primary fires automatically, changes only the active magazine, and auto-reloads empty',()=>{
  const g=createArsenal()
  const events=feed(g,446,{fire:true})
  assert.equal(events.filter(x=>x==='shot').length,30)
  assert.deepEqual(g.state.ammo,[0,12])
  const reload=feed(g,196)
  assert.deepEqual(reload,['reload','magOut','magIn','rack','ready'])
  assert.deepEqual(g.state.ammo,[30,12])
  assert.deepEqual(feed(g,100,{reload:true}),[])
})
test('pistol is semiautomatic and each slot retains its own count across switches and reloads',()=>{
  const g=createArsenal()
  feed(g,19,{shot:true})
  assert.deepEqual(feed(g,60,{swap:true}),['swap','equip','ready'])
  assert.deepEqual(feed(g,100,{fire:true}),['shot'])
  feed(g,1);feed(g,2,{fire:true})
  assert.deepEqual(g.state.ammo,[29,10])
  feed(g,62,{swap:true});feed(g,190,{reload:true})
  assert.deepEqual(g.state.ammo,[30,10])
  feed(g,55,{swap:true});feed(g,145,{reload:true})
  assert.deepEqual(g.state.ammo,[30,12])
})
test('reload interrupt before and after insertion retains the correct ammo, and strike occurs once',()=>{
  for(const [n,left] of [[78,29],[137,30]]){
    const g=createArsenal()
    feed(g,17,{shot:true});feed(g,n,{reload:true})
    const events=feed(g,58,{melee:true})
    assert.deepEqual(events,['cancel','melee','strike','ready'])
    assert.equal(g.state.ammo[0],left)
  }
  const g=createArsenal()
  feed(g,1,{shot:true});feed(g,50,{reload:true})
  feed(g,60,{swap:true});assert.deepEqual(g.state.ammo,[29,12]);assert.equal(g.state.slot,1)
})
test('climbing clears pending attacks and no shot or punch leaks into the landing',()=>{
  const g=createArsenal()
  feed(g,12,{melee:true})
  assert.deepEqual(feed(g,65,{shot:true},false),[])
  assert.deepEqual(feed(g,65),[])
  assert.deepEqual(g.state.ammo,[30,12])
})
test('short trigger edge survives a render frame with no physics; a late melee input queues a swap',()=>{
  const g=createArsenal()
  g.queue({shot:true})
  assert.deepEqual(feed(g,1),['shot'])
  feed(g,43,{melee:true})
  assert.deepEqual(feed(g,70,{swap:true}),['ready','swap','equip','ready'])
  assert.equal(g.state.slot,1)
})
test('nearby strikes choose a single visible target inside the arc and respect obstructions',()=>{
  const eye={x:0,y:1.6,z:0,yaw:0,pitch:0}
  const q=(x,z)=>({x,y:1.6,z})
  const a=q(.07,-1.2),b=q(.5,-1.7)
  assert.equal(meleeTarget(eye,[b,a]),a)
  assert.equal(meleeTarget(eye,[q(0,1),q(0,-2.23),q(-1,-.1),{...a,hit:true}]),null)
  const w=flatWorld()
  w.add(0,1.6,-.55,3,2,.12)
  assert.equal(meleeTarget(eye,[a,b],(a,b)=>visibleThroughBoxes(w.boxes,a,b)),null)
})
