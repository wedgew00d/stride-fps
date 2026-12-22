// Historical fixture: checked-in v0.3.0 portable/Stride-v030.mjs at a133337.
// Compare all public motion output after *every* update. Physics and presentation are observed separately.
import * as old from './fixtures/Stride-v030.mjs'
import * as now from '../kit/index.mjs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
test('0.3.0 portable API preserved and movement has no Three.js dependency',()=>{
 for(const k of Object.keys(old))assert.equal(typeof now[k],typeof old[k],k)
 assert.equal(old.VERSION,'0.3.0')
 assert.deepEqual(now.PROFILES,old.PROFILES);assert.deepEqual(now.WEAPONS,old.WEAPONS)
 assert.deepEqual(now.controls,old.controls)
 const bytes=readFileSync(new URL('fixtures/Stride-v030.mjs',import.meta.url))
 assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),'ecb7e59827e85578ec77f9bcb85d230f3494a449')
})
for(const name of ['CORE','SNAP','FLOW'])test(name+' replays 1,200 original frames with weapons, inputs and camera',()=>{
 const make=kit=>{
   const p=kit.createHumanFPS(kit.flatWorld(),{name})
   const g=kit.createArsenal(),keys=kit.movementKeys(p.options)
   return (f,dt)=>{
    if([0,4,65,68].includes(f))keys.press('KeyW',f*16,p.body.running)
    if([2,64,66,90].includes(f))keys.release('KeyW',f*16)
    const input=f<90?keys.read(f*16):{forward:f%302>60?1:0,run:f%403>155,
      right:f%109<56?-.36:.27,aim:f%360>315,jump:f%127===57,lowTap:f%172===31,
      fire:f%87<26,reload:f%257===109,melee:f%383===137,swap:f%389===299}
    const events=[]
    g.queue(input);p.mouse(Math.sin(f*.04)*3,Math.cos(f*.01))
    const motion=p.update(input,dt,(s)=>{for(const e of g.update(kit.STEP))events.push({...e})})
    const a=p.assist([{x:p.body.x+.1,y:1.58,z:p.body.z-8}],dt,()=>true)
    return {body:p.body,motion,pose:p.state,eye:p.camera(f%2?.57:1.77),gear:g.state,events,angle:a?.angle}
   }
 }
 const a=make(old),b=make(now)
 for(let i=0;i<1200;i++){
  const dt=[1/144,1/60,1/120,1/75,1/30,0,.008][i%7]
  assert.deepEqual(a(i,dt),b(i,dt),'Different at frame '+i)
 }
})
