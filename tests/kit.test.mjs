import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createViewmodel,createHand,createSurfaces,createRifle,createPistol} from '../model/index.mjs'
import {createTorch} from '../examples/prop.mjs'
import {tape,clips} from '../studio/clips.mjs'
import {transferPilot} from '../examples/pilot.mjs'
import {createArsenal} from '../kit/index.mjs'

test('no firearm required for gloves, props or cockpit',()=>{
 const m=createViewmodel({weapons:[]})
 const o=tape('open')[30]
 m.pose({...o,kind:'relax',aspect:1.5})
 const torch=createTorch(m)
 const seat=torch(true,0)
 assert.equal(m.guns.length,0)
 assert.equal(m.flash.sprite.visible,false)
 assert.ok(m.arms.right.state.error<1e-8)
 const old=m.arms.right.state.wrist.clone()
 torch(true,1)
 assert.ok(old.distanceTo(m.arms.right.state.wrist)>1e-4)
 torch(false)
 assert.ok(!seat.visible)
 m.pose({...o,kind:'sticks',phase:.5,aspect:1.5})
 for (const arm of [m.arms.left,m.arms.right])assert.ok(arm.state.error<1e-8)
 assert.ok(m.sticks.every(s=>s.visible))
 m.dispose()
})
test('one glove without an arm, custom hand and receiver factories, guns without arms',()=>{
 const surface=createSurfaces({accent:'#66d0c2'}),hand=createHand(new T.Group(),surface,-1)
 hand.pose('stick')
 assert.equal(hand.digits[2].angles[2],53)
 const factory=(root,m,s)=>{const glove=createHand(root,m,s);glove.root.name='Pilot glove '+s;return glove}
 const gun=(parent,surf)=>{const w=createRifle(parent,surf);w.root.name='Variant';return w}
 const m=createViewmodel({handFactory:factory,weapons:[gun,createPistol]})
 const o=tape('idle')[0]
 m.pose({...o,aspect:1.6})
 assert.equal(m.gun.root.name,'Variant')
 assert.equal(m.arms.left.hand.root.name,'Pilot glove -1')
 const only=createViewmodel({arms:false})
 only.pose({...o,aspect:1.6})
 assert.ok(only.gun.root.visible&&!only.arms)
 surface.dispose();m.dispose();only.dispose()
})
test('close wall and portrait sweeps: no detached wrist at default grip offsets',()=>{
 const m=createViewmodel(),c=new T.PerspectiveCamera()
 for (const slot of [0,1])for (const name of Object.keys(clips))for (const o of tape(name,slot)){
  const e=o.eye
  c.position.set(e.x,e.y,e.z);c.rotation.set(e.pitch,-e.yaw,e.roll,'YXZ');c.updateMatrixWorld()
  for(const [aspect,distance] of [[.46,1],[16/9,.27],[.46,.27]]){
   m.pose({...o,aspect,distance,worldCamera:c})
   for(const arm of [m.arms.left,m.arms.right]){
    assert.ok(arm.state.error<1e-6,name+' '+slot+' '+aspect+' '+distance+' '+arm.state.error)
   }
  }
 }
 m.dispose()
})
test('driver hand-off consumes pending commands without resetting ammunition',()=>{
 const k=createArsenal(),d=()=>({x:0}),events=[]
 k.state.ammo[0]=11
 k.queue({shot:true,fire:true})
 transferPilot({setDriver(f){assert.equal(f,d);events.push('driver')}},d,{clear(){events.push('clear')}},k)
 assert.deepEqual(events,['clear','driver'])
 assert.equal(k.update(1/120,true).length,0)
 assert.equal(k.state.ammo[0],11)
})
