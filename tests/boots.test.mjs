// STRIDE v0.8.0 | exercise the merged production meshes, not idealized dimensions.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createBodyRig} from '../model/body.mjs'
import {pilotBuild} from '../kit/body.mjs'

const rig=createBodyRig()
const boots=rig.legs.map(l=>l.shoe.getObjectByName('Flight boot • layered welt').geometry)
const point=(positions,i)=>new T.Vector3().fromBufferAttribute(positions,i)

test('Upright boots have separate, recessed closing surfaces and a rolled rim',()=>{
  for(const geo of boots){
    const positions=geo.attributes.position,idx=geo.index.array
    // Only consider upward horizontal faces over the ankle, ignoring the lace tab.
    const caps=new Map()
    for(let n=0;n<idx.length;n+=3){
      const [a,b,c]=[0,1,2].map(j=>point(positions,idx[n+j]))
      if(a.y<.06||a.y!==b.y||b.y!==c.y||Math.max(a.z,b.z,c.z)<-.04)continue
      const area=b.sub(a).cross(c.sub(a)).y/2
      if(area>0)caps.set(a.y,(caps.get(a.y)||0)+area)
    }
    const heights=[...caps].filter(([,area])=>area>.002).map(([y])=>y).sort((a,b)=>a-b)
    assert.equal(heights.length,2)
    assert.ok(heights[1]-heights[0]>.004)
    geo.computeBoundingBox()
    assert.ok(geo.boundingBox.max.y-heights[1]>.012)
    assert.ok(Math.abs(geo.boundingBox.min.y+pilotBuild.ankle)<1e-6)
    const rolled=new Set()
    for(let i=0;i<positions.count;i++){
      if(positions.getY(i)>.079&&positions.getZ(i)>0)rolled.add(positions.getY(i))
    }
    assert.ok(rolled.size>=6)
  }
})

test('Both boots use the matte leather and cloth finish exclusively below the shin',()=>{
  const check=(geo,boot)=>{
    const {finish,color}=geo.attributes
    let woven=0,hide=0
    for(let i=0;i<finish.count;i++){
      if(finish.getZ(i)!==-2)continue
      assert.ok(boot)
      assert.ok(finish.getX(i)>=.72&&finish.getY(i)<.05)
      assert.ok(color.getX(i)<color.getZ(i)&&color.getZ(i)<.15)
      if(finish.getW(i))woven++
      else hide++
    }
    if(boot)assert.ok(woven>300&&hide>300)
  }
  for(const geo of boots)check(geo,true)
  for(const l of rig.legs)for(const o of [l.thigh,l.joint,l.calf]){
    o.traverse(m=>{if(m.geometry?.attributes.finish)check(m.geometry,false)})
  }
})

