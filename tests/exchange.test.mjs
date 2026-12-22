// STRIDE v0.4.4 • image-space test of magazine clearance, mechanism timing and grip.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createViewmodel,exchangeTime} from '../model/index.mjs'
import {createArsenal,STEP,WEAPONS} from '../kit/index.mjs'
import {tape} from '../studio/clips.mjs'
import {initial,decode} from '../studio/panel.mjs'
const m=createViewmodel(),cam=new T.PerspectiveCamera(),matrix=new T.Matrix4()
const V=(...p)=>new T.Vector3(...p)
function pose(frame,aspect=16/9,angle=50,presentation=false){
  m.settings.fov=angle
  m.pose({...frame,worldCamera:cam,aspect,presentation})
  m.scene.updateMatrixWorld()
  return m.gun
}
// Projection of every visible vertex, including the protruding insert and hand pads.
// The top edge must move below -1 NDC. Merely toggling visibility would fail.
function highest(root){
 let high=-Infinity,n=0,front=Infinity
 root.traverseVisible(node=>{
   if(!node.isMesh)return
   const p=node.geometry.attributes.position.array,t=matrix.multiplyMatrices(m.camera.projectionMatrix,node.matrixWorld).elements
   n+=p.length/3
   for(let i=0;i<p.length;i+=3){
     const x=p[i],y=p[i+1],z=p[i+2],w=t[3]*x+t[7]*y+t[11]*z+t[15]
     high=Math.max(high,(t[1]*x+t[5]*y+t[9]*z+t[13])/w)
     front=Math.min(front,w)
   }
 })
 assert.ok(n>1000&&front>m.camera.near)
 return high
}
for(const slot of [0,1]){
 const seq=tape('reload',slot),w=WEAPONS[slot]
 const event=name=>seq.findIndex(f=>f.events.includes(name))
 const pull=event('magOut'),seat=event('magIn')
 test(w.id+' • hand and entire pack pass below the frame at 120 Hz',()=>{
  const samples=[]
  for(const aspect of [16/9,21/9,9/16])for(const presentation of [false,true])for(const angle of [36,50,72]){
   const gone=[],both=[]
   for(let i=pull;i<=seat;i++){
     const g=pose(seq[i],aspect,angle,presentation)
     assert.ok(g.root.visible&&g.mag.visible&&m.arms.root.visible&&m.arms.left.hand.root.visible)
     const y=highest(g.mag)
     if(y<-1){
       gone.push(i)
       if(highest(m.arms.left.hand.root)<-1)both.push(i)
     }
   }
   const describe=[w.id,aspect,angle,presentation].join(' ')
   assert.ok(gone[0]>pull&&gone.at(-1)<seat,describe)
   assert.equal(gone.at(-1)-gone[0]+1,gone.length,describe)
   assert.ok(both.length>=12,describe+' count='+both.length)
   samples.push(both.length)
   if(aspect===16/9&&angle===50&&!presentation)
      console.log(w.id,'16:9 / FOV 50 • magazine below bottom edge',gone[0],gone.at(-1),'both',both.length,'ticks')
  }
  console.log(w.id,'18 views • fully offscreen time in ticks',Math.min(...samples),Math.max(...samples))
 })
 test(w.id+' • two shells change below the view, route returns along a different arc, scrub and insert are deterministic',()=>{
  const states=[]
  let last=false,exchanges=0,step=0,prior,transit=0
  for(const [i,f] of seq.entries()){
   const g=pose(f)
   const p=g.mag.getWorldPosition(V())
   if(prior)step=Math.max(step,p.distanceTo(prior))
   prior=p
   assert.notEqual(g.used.visible,g.fresh.visible)
   if(!last&&g.fresh.visible){
     assert.ok(highest(g.mag)<-1&&highest(m.arms.left.hand.root)<-1)
     exchanges++
   }
   last=g.fresh.visible
   const d=g.mag.position.distanceTo(g.well.position)
   if(i<pull||i>=seat)assert.ok(d<1e-8)
   if(i===seat)assert.equal(f.state.ammo[slot],w.capacity)
   if(i<seat)assert.ok(f.state.ammo[slot]<w.capacity)
   if(i>pull+2&&i<seat-2)transit=Math.max(transit,d)
   states.push([...g.mag.matrixWorld.elements,...m.arms.left.hand.root.matrixWorld.elements,last])
  }
  assert.equal(exchanges,1)
  assert.ok(transit>.33&&step<.096,JSON.stringify({transit,step}))
  const a=Math.round(pull+(seat-pull)*.40),b=Math.round(pull+(seat-pull)*.60)
  assert.ok(states[b][12]-states[a][12]>.06)
  for(const i of [seat,a,b,0,b,seat-1,pull,b,a]){
    const g=pose(seq[i])
    assert.deepEqual([...g.mag.matrixWorld.elements,...m.arms.left.hand.root.matrixWorld.elements,g.fresh.visible],states[i])
  }
 })
 test(w.id+' • interruption while exchanging restores the seated pack with the correct ammo',()=>{
  for(const request of ['melee','swap','shot','climb'])for(const progress of [.425,.496,.73]){
   const a=createArsenal();a.state.slot=slot;a.state.ammo[slot]=4
   a.queue({reload:true});a.update(STEP)
   while(a.state.progress<progress)a.update(STEP)
   const draw=()=>pose({...seq[0],state:a.state})
   const g=draw()
   const expected=progress<w.insert?4:w.capacity
   assert.equal(a.state.ammo[slot],expected)
   if(progress<w.insert)assert.ok(highest(g.mag)<-1)
   a.queue({[request]:true});a.update(STEP,request!=='climb')
   draw()
   assert.notEqual(a.state.action,'reload')
   assert.ok(g.mag.position.distanceTo(g.well.position)<1e-8)
   assert.equal(g.fresh.visible,false)
   assert.equal(a.state.ammo[slot],expected-(request==='shot'?1:0))
  }
 })
}
test('VX-9 • four fingers wrap the outside of the firing hand and stay registered through sight and recoil',()=>{
 const rigA=m.arms.left.hand,rigB=m.arms.right.hand
 const frames=[...tape('aim',1),...tape('burst',1)]
 for(const f of frames){
  const g=pose(f),relative=o=>g.main.worldToLocal(o.getWorldPosition(V())).multiplyScalar(1000)
  const t=relative(rigA.digits[0].tip)
  assert.ok(t.y>50&&t.z< -40&&t.x< -19)
  for(let j=1;j<=4;j++){
   const digit=rigA.digits[j],base=relative(digit.joints[0]),tip=relative(digit.tip)
   const bend=relative(digit.joints[1])
   assert.ok(base.x< -35&&tip.x>10&&bend.z< -54&&tip.z>bend.z+3)
   const other=rigB.digits[Math.min(j+1,4)]
   const gap=bend.distanceTo(relative(other.joints[1]))
   assert.ok(gap<35&&gap>15,'finger '+j+' gap '+gap)
   if(j>1)assert.ok(tip.y<relative(rigA.digits[j-1].tip).y-14)
  }
 }
})
test('v043 studio poses migrate and the pause band is inside the exchange window',()=>{
 const s=initial()
 assert.deepEqual(decode(JSON.stringify({...s,version:'0.4.3'})),s)
 for(const w of WEAPONS){
  const x=exchangeTime((.235+w.insert)/2,w.insert)
  assert.ok(x.release>.95&&x.belt===1)
 }
})
