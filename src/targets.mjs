import * as T from 'three'
import {meleeTarget} from '../kit/arsenal.mjs'
import {visibleThroughBoxes} from '../kit/assist.mjs'
import {plates} from './course.mjs'
import {impactField,boxNormal} from '../model/impacts.mjs'
import {paint} from './art.mjs'
export function targets(scene,world,feedback=()=>{}){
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
  const effects=impactField(scene)
  const solids=world.boxes.map(b=>new T.Box3(new T.Vector3(b.l,b.lo,b.n),new T.Vector3(b.r,b.hi,b.f)))
  const point=new T.Vector3(),ray=new T.Ray()
  function fire(camera){
    ray.origin.copy(camera.position)
    camera.getWorldDirection(ray.direction)
    let closest=160,hit=null
    let wall=-1
    for(let i=0;i<solids.length;i++){
      const b=world.boxes[i]
      if(b.dynamic){solids[i].min.y=b.lo;solids[i].max.y=b.hi}
      if(!ray.intersectBox(solids[i],point))continue
      const d=point.distanceTo(ray.origin)
      if(d<closest){closest=d;wall=i}
    }
    for(const t of list){
      if(t.hit||Math.abs(ray.direction.z)<1e-6)continue
      const q=t.mesh.position,d=(q.z-ray.origin.z)/ray.direction.z
      if(d<=0||d>=closest)continue
      ray.at(d,point)
      if(point.distanceToSquared(q)<=.55**2){hit=t;closest=d}
    }
    if(closest<150){
      ray.at(closest,point)
      const normal=hit?new T.Vector3(0,0,-Math.sign(ray.direction.z)):boxNormal(solids[wall],point)
      const material=hit?'plate':world.boxes[wall].material==='steel'?'steel':'dust'
      effects.add(point,normal,material);effects.update(0);feedback(material)
    }
    return impact(hit)
  }
  function melee(eye){
    const hit=meleeTarget(eye,list,(a,b)=>visibleThroughBoxes(world.boxes,a,b))
    if(hit){
      effects.add(hit.mesh.position,new T.Vector3(0,0,1),'plate');effects.update(0)
    }
    return impact(hit)
  }
  function impact(hit){
    if(hit){hit.hit=true;hit.mesh.material=down}
    return !!hit
  }
  function anim(dt){
    for(const t of list)if(t.hit){
      t.mesh.rotation.x=Math.max(-Math.PI/2,t.mesh.rotation.x-dt*5.8)
      t.mesh.scale.setScalar(Math.max(.24,t.mesh.scale.x-dt*3.7))
    }
    effects.update(dt)
  }
  function reset(){
    for(const t of list){t.hit=false;t.mesh.material=normal;t.mesh.rotation.x=0;t.mesh.scale.setScalar(1)}
    effects.reset()
  }
  return {fire,melee,anim,reset,list,effects}
}
