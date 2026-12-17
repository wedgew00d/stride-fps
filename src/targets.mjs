import * as T from 'three'
import {meleeTarget} from '../kit/arsenal.mjs'
import {visibleThroughBoxes} from '../kit/assist.mjs'
import {plates} from './course.mjs'
import {paint,randomSeed} from './art.mjs'
export function targets(scene,world){
  const tex=paint(256,256,(g,w,h)=>{
    g.translate(w/2,h/2)
    for(const [r,c] of [[127,'#152637'],[116,'#e3ede9'],[106,'#162332'],[94,'#f63714'],[81,'#061421'],[55,'#ff4c20'],[29,'#ffbe39'],[16,'#fffcda']]){
      g.fillStyle=c;g.beginPath();g.arc(0,0,r,0,2*Math.PI);g.fill()
    }
    for(let i=0;i<4;i++){g.fillStyle='#fff4df';g.fillRect(65,-4,44,8);g.rotate(Math.PI/2)}
  })
  const normal=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide})
  const down=new T.MeshBasicMaterial({color:0x65ffdc,side:T.DoubleSide})
  const geometry=new T.CircleGeometry(.55,40)
  const list=plates.map(([x,y,z])=>{
    const mesh=new T.Mesh(geometry,normal)
    mesh.position.set(x,y,z)
    scene.add(mesh)
    return {mesh,x,y,z,hit:false}
  })
  const rand=randomSeed(822)
  const bits=[],verts=new Float32Array(3*80)
  const geom=new T.BufferGeometry(),attr=new T.BufferAttribute(verts,3).setUsage(T.DynamicDrawUsage)
  geom.setAttribute('position',attr);geom.setDrawRange(0,0)
  const sparks=new T.Points(geom,new T.PointsMaterial({color:0xffd376,size:.056,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
  sparks.frustumCulled=false;scene.add(sparks)
  const solids=world.boxes.map(b=>new T.Box3(new T.Vector3(b.l,b.lo,b.n),new T.Vector3(b.r,b.hi,b.f)))
  const point=new T.Vector3(),ray=new T.Ray()
  function fire(camera){
    ray.origin.copy(camera.position)
    camera.getWorldDirection(ray.direction)
    let closest=160,hit=null
    for(const b of solids)if(ray.intersectBox(b,point))closest=Math.min(closest,point.distanceTo(ray.origin))
    for(const t of list){
      if(t.hit||Math.abs(ray.direction.z)<1e-6)continue
      const q=t.mesh.position,d=(q.z-ray.origin.z)/ray.direction.z
      if(d<=0||d>=closest)continue
      ray.at(d,point)
      if(point.distanceToSquared(q)<=.55**2){hit=t;closest=d}
    }
    if(closest<150)ray.at(closest-.01,point)
    return impact(hit,closest<150)
  }
  function melee(eye){
    const hit=meleeTarget(eye,list,(a,b)=>visibleThroughBoxes(world.boxes,a,b))
    if(hit)point.copy(hit.mesh.position)
    return impact(hit,!!hit)
  }
  function impact(hit,draw){
    if(hit){hit.hit=true;hit.mesh.material=down}
    if(draw){
      for(let i=0;i<(hit?24:9);i++){
        if(bits.length>=80)bits.shift()
        bits.push({x:point.x,y:point.y,z:point.z,vx:(rand()-.5)*4,vy:rand()*3,vz:(rand()-.5)*4,t:.09+rand()*.20})
      }
    }
    return !!hit
  }
  function anim(dt){
    for(const t of list)if(t.hit){
      t.mesh.rotation.x=Math.max(-Math.PI/2,t.mesh.rotation.x-dt*5.8)
      t.mesh.scale.setScalar(Math.max(.24,t.mesh.scale.x-dt*3.7))
    }
    for(let i=bits.length-1;i>=0;i--){
      const p=bits[i]
      if((p.t-=dt)<0){bits.splice(i,1);continue}
      p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vy-=12*dt
    }
    bits.forEach((p,i)=>attr.setXYZ(i,p.x,p.y,p.z))
    attr.needsUpdate=bits.length>0;geom.setDrawRange(0,bits.length)
  }
  function reset(){
    for(const t of list){t.hit=false;t.mesh.material=normal;t.mesh.rotation.x=0;t.mesh.scale.setScalar(1)}
    bits.length=0;anim(0)
  }
  return {fire,melee,anim,reset,list}
}
