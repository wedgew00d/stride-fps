// STRIDE v0.5.0 | Weapon Handling acceptance tests
import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createArsenal,STEP,WEAPONS} from '../kit/index.mjs'
import {createHandling,sampleHandling} from '../kit/handling.mjs'
import {tape} from '../studio/clips.mjs'
import {createViewmodel,impactField,boxNormal} from '../model/index.mjs'
import {initial,decode} from '../studio/panel.mjs'
import {renderVoice,keyOf,HZ,types,ceiling} from '../model/foley.mjs'
const m=createViewmodel(),V=()=>new T.Vector3()
function pose(o,extras={}){return m.pose({...o,aspect:16/9,...extras})}
test('handing 21 shots to the mixer never duplicates the last one, even on uneven render boundaries',()=>{
 for(const block of [1,2,4,5,13,16]){
   const d=createHandling(),g=createArsenal(),ids=[],sounds=[]
   for(let j=0;j<312;j+=block){
     for(let i=j;i<Math.min(312,j+block);i++){
       g.queue({fire:true})
       const events=g.update(STEP)
       const old=JSON.stringify(g.state)
       const h=d.advance(g.state,events)
       assert.equal(JSON.stringify(g.state),old)
       assert.ok(h.shots.length<=6)
       for(const e of events)if(e.type==='shot')ids.push(i+1)
       for(const e of h.cues)sounds.push([e.tick,e.type,e.variant])
     }
   }
   assert.deepEqual(ids,Array.from({length:21},(_,i)=>1+15*i))
   assert.deepEqual(sounds,ids.map((tick,i)=>[tick,'shot',i+1]))
 }
})
for(const slot of [0,1]){
 test(WEAPONS[slot].id+' • bolt, body and barrel have distinct envelopes',()=>{
   const driver=createHandling(),a=createArsenal(),curve=[]
   a.state.slot=slot
   a.queue({shot:true})
   for(let i=0;i<65;i++)curve.push(sampleHandling(driver.advance(a.state,a.update(STEP)),slot))
   function peak(k){return curve.findIndex(x=>x[k]===Math.max(...curve.map(s=>s[k])))}
   assert.ok(peak('back')<peak('lift')&&peak('slide')<peak('lift'))
   assert.equal(curve[10].slide,0);assert.equal(curve[8].flash,0)
   assert.ok(curve[12].lift>.05&&curve[28].lift<.05)
   assert.equal(curve.at(-1).lift,0)
   console.log(WEAPONS[slot].id,'back, slide, lift peaks (120 Hz)',...['back','slide','lift'].map(peak))
 })
 test(WEAPONS[slot].id+' • dry stop persists after seating, release is not doubled',()=>{
   for(const clip of ['reload','empty']){
     const data=tape(clip,slot)
     const cues=data.flatMap(o=>o.handling.cues.map(e=>e.type))
     assert.deepEqual(cues.filter(x=>x!=='shot'),['reload','magOut','pouch','magIn',clip==='empty'?'release':'rack'])
     const seat=data.findIndex(o=>o.events.includes('magIn'))
     const release=data.findIndex(o=>o.events.includes('rack'))
     for(let i=seat;i<=release;i++){
       const g=pose(data[i]).gun
       assert.equal(data[i].state.ammo[slot],WEAPONS[slot].capacity)
       if(clip==='empty')assert.ok(g.action.position.z>.03)
       if(i===seat&&clip==='reload')assert.equal(g.action.position.z,0)
     }
     assert.equal(pose(data.at(-1)).gun.action.position.z,0)
   }
 })
 test(WEAPONS[slot].id+' • all firing events in the drill retain the sight through ADS and the swap',()=>{
   for(const f of tape('drill',slot)){
     for(const aspect of [16/9,.46]){
       const a=pose(f,{aspect})
       if(f.v.ads>.9999){
         const q=a.gun.sight.getWorldPosition(V()).project(a.camera)
         assert.ok(Math.hypot(q.x,q.y)<1e-8)
       }
       if(f.events.includes('shot'))assert.ok(a.flash.light.intensity>0)
       if(f.events.includes('equip'))assert.equal(+a.gun.pistol,1-slot)
     }
   }
 })
 test(WEAPONS[slot].id+' • deterministic case ejection, VFX solo and historical transform',()=>{
   const a=tape('shoot',slot),i=53
   const frame=()=>{
     pose(a[i])
     const b=m.flash.brass[slot]
     assert.ok(b.visible&&b.count===1)
     return [...b.instanceMatrix.array.slice(0,16),...m.gun.root.matrixWorld.elements]
   }
   const ref=frame()
   pose(a[99]);pose(a[0]);assert.deepEqual(frame(),ref)
   pose(a[i],{vfx:false});assert.equal(m.flash.group.visible,false)
   assert.deepEqual(m.gun.root.matrixWorld.elements,ref.slice(16))
   pose(a[i],{baseline:true});assert.notDeepEqual(m.gun.root.matrixWorld.elements,ref.slice(16))
   assert.equal(m.flash.group.visible,false)
   assert.deepEqual(frame(),ref)
 })
 test(WEAPONS[slot].id+' • cancel and traversal do not emit a delayed seat or rack',()=>{
   for(const next of ['shot','melee','swap','climb']){
     const d=createHandling(),g=createArsenal(),cues=[]
     g.state.slot=slot;g.state.ammo[slot]=7
     for(let i=0;i<242;i++){
       g.queue({reload:!i,[next]:i===70})
       const can=next!=='climb'||i!==70
       const f=d.advance(g.state,g.update(STEP,can),false,can)
       cues.push(...f.cues.map(c=>c.type))
     }
     assert.ok(!cues.includes('magIn')&&!cues.includes('rack'))
     assert.equal(g.state.ammo[slot],next==='shot'?6:7)
   }
 })
}
test('48 kHz stereo bank is reproducible, gain bounded, four shot variants per weapon',()=>{
 assert.equal(HZ/120,400)
 for(const type of types)for(const slot of [0,1]){
   const e={type,slot}
   const [l,r]=renderVoice(e)
   assert.deepEqual(renderVoice(e),[l,r])
   assert.notDeepEqual(l,r)
   for(const channel of [l,r])assert.ok(channel.every(a=>Number.isFinite(a)&&Math.abs(a)<=.9))
   if(type==='shot'){
     const seq=Array.from({length:4},(_,variant)=>({...e,variant}))
     assert.equal(new Set(seq.map(keyOf)).size,4)
     assert.notDeepEqual(l,renderVoice(seq[1])[0])
     assert.ok(l.slice(0,48).some(v=>Math.abs(v)>.2))
   }
 }
 for(let i=-80;i<80;i++)assert.ok(Math.abs(ceiling(i*.1))<=.622)
})
test('impact directions and transient budgets',()=>{
 const b=new T.Box3(new T.Vector3(-1,-1,-1),new T.Vector3(1,1,1))
 const sc=new T.Scene(),fx=impactField(sc)
 for(let i=0;i<83;i++){
   const p=V().setComponent(i%3,i%2?1:-1)
   assert.deepEqual(boxNormal(b,p),p)
   fx.add(p,p,i%2?'dust':'steel')
 }
 fx.update(.012)
 assert.equal(fx.count,7);assert.equal(fx.marks.count,48)
 fx.update(.55);assert.equal(fx.count,0)
 fx.reset();assert.equal(fx.marks.count,0)
})
test('0.4.4 pose migration and Studio drill scrubbing beyond tick 400',()=>{
 const s=initial(),legacy={...s,version:'0.4.4'}
 for(const k of ['force','fx','baseline','report','foley'])delete legacy[k]
 assert.deepEqual(decode(JSON.stringify(legacy)),s)
 s.clip='drill';s.tick=621;s.force=117;s.fx=false
 assert.deepEqual(decode(JSON.stringify(s)),s)
})
test('range hip fire • SR-17 muzzle stays below the hit marker during each impulse',()=>{
 let nearest=-2,previous=-2
 for(const f of tape('shoot',0)){
   pose(f,{fps:true})
   const p=m.gun.muzzle.getWorldPosition(V()).project(m.camera)
   nearest=Math.max(nearest,p.y)
   pose(f,{fps:true,baseline:true})
   previous=Math.max(previous,m.gun.muzzle.getWorldPosition(V()).project(m.camera).y)
 }
 console.log('SR-17 muzzle centre, pixels below aim at 720p',Math.round(-360*nearest))
 assert.ok(nearest<-.09)
})
test('hands return from the pouch when an interrupted partial reload immediately fires',()=>{
 for(const slot of [0,1]){
    const gear=createArsenal(),base=tape('idle',slot)[0],driver=createHandling()
    gear.state.slot=slot;gear.state.ammo[slot]=5;gear.queue({reload:true})
    let before,now
    function frame(){
      const h=driver.advance(gear.state,gear.update(STEP))
      pose({...base,handling:h,state:gear.state},{fps:true})
      for(const a of [m.arms.left,m.arms.right])assert.ok(a.state.error<1e-6)
      return m.arms.left.state.wrist.clone()
    }
    while(gear.state.progress<.46)before=frame()
    gear.queue({shot:true});now=frame()
    assert.equal(gear.state.ammo[slot],4)
    assert.ok(now.distanceTo(before)<.11)
    for(let i=0;i<24;i++)now=frame()
    assert.ok(now.y>before.y+.08)
 }
})
