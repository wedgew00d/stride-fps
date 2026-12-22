// STRIDE v0.5.0. Short flash follows the muzzle. Brass and smoke leave their
// sockets in the original frame. Motion comes entirely from time since the shot.
import * as T from 'three'
import {createFlash as reference} from './vfx044.mjs'
import {makePlume} from './plume.mjs'
import {sampleHandling} from '../kit/handling.mjs'
import {V} from './shapes.mjs'
import {handlingTransform} from './animation.mjs'
import {ease} from './interaction.mjs'

function casing(parent,pistol){
 const profile=pistol?[[0,-9],[4.47,-9],[4.84,-8.7],[4.84,-7.8],[4.2,-7.53],[4.2,-6.95],[4.8,-6.24],[4.65,9.3],[4.1,9.3],[3.9,9],[3.9,-6],[0,-6]]:
 [[0,-21],[4.5,-21],[4.85,-20.66],[4.85,-19.8],[4.1,-19.5],[4.1,-18.8],[4.85,-17.9],[4.48,14],[3.27,17],[3.27,21.7],[2.83,21.7],[2.83,21.4],[2.83,4],[0,4]]
 const geo=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r*.001,y*.001)),16)
 const col=[]
 for(let i=0;i<geo.attributes.position.count;i++){
   const n=i%profile.length
   col.push(...(n>profile.length-4?[.085,.046,.014]:n<=1?[.47,.29,.086]:n===3||n===4?[.38,.20,.06]:[.98,.6,.19]))
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(col,3))
 const mesh=new T.InstancedMesh(geo,new T.MeshStandardMaterial({vertexColors:true,metalness:.82,roughness:.285}),7)
 mesh.name=pistol?'VX / spent brass':'SR / spent brass'
 mesh.frustumCulled=false;mesh.visible=false;mesh.count=0
 parent.add(mesh)
 return mesh
}
const rand=(x)=>{const a=Math.sin(128.25*x+4.2)*5432.12;return a-Math.floor(a)}
function sample(w,shot,opts){
 if(!shot.origin)return {pos:w.root.position,r:w.root.quaternion}
 const {eye,v}=shot.origin
 const o={distance:1,motion:.7,swayX:0,swayY:0,...opts,time:opts.time-(opts.handling.tick-shot.tick)/120,kick:0}
 return handlingTransform(w,{action:'ready',slot:shot.slot,progress:0},v,eye,o,{belt:0},0,null)
}
export function createFlash(scene){
 const base=reference(scene),{light,sprite}=base
 const group=new T.Group();group.name='Weapon effects';scene.add(group)
 const smoke=makePlume(group,28),fire=makePlume(group,24,true)
 const brass=[casing(group,false),casing(group,true)],dummy=new T.Object3D()
 light.color.set(0xff9f52);light.distance=.92
 return {sprite,light,group,brass,
 update(w,power,camera,opts,guns){
   const h=opts?.handling
   group.visible=!!h&&!opts.baseline&&opts.vfx!==false
   // Keep the light in the program to avoid re-compiling all PBR materials at the first flash.
   light.visible=true;light.intensity=0;sprite.visible=false
   light.distance=opts?.baseline?.68:.92
   light.color.set(opts?.baseline?0xff8b3f:0xff9f52)
   if(!group.visible){
     if(opts?.vfx!==false&&power>.005){base.update(w,power,camera);light.visible=true}
     return
   }
   smoke.begin();fire.begin()
   for(const g of brass){g.visible=false;g.count=0}
   const a=sampleHandling(h,opts.state.slot),pistol=w.pistol,ads=opts.v.ads
   const t=opts.catchFlash&&a.age<.135?Math.min(.009,a.age):a.age
   const energy=opts.catchFlash&&t<=.009?1:a.flash
   const muzzle=w.muzzle.getWorldPosition(V()),q=w.root.getWorldQuaternion(new T.Quaternion())
   const haze=1-.67*ads
   if(energy>.005){
     const size=(pistol?.78:1)*(.88+.27*rand(a.seed))*(1+Math.min(1,t*33)*.52)
     const bright=energy*(1-.65*ads)
     const pos=muzzle.clone().add(V(0,0,-.019).applyQuaternion(q))
     light.position.copy(muzzle).add(V(-.079,.071,.084).applyQuaternion(q))
     light.intensity=(pistol?.31:.52)*energy*(1-.37*ads)
     const puff=(p,d,l,k,r,g,b,n,j,vec=V())=>fire.add(p.x,p.y,p.z,d*size,l*size,k,r,g,b,n*bright,t*15,j,vec.x,vec.y,vec.z)
     puff(pos,.36,.36,2,1,.32,.053,.93,a.seed)
     puff(pos,.128,.128,2,1,.86,.44,2,a.seed)
     for(let i=0;i<7;i++){
       const seed=a.seed*19+i,angle=i*2.4+.77*seed+rand(seed)*.53
       const radius=(.044+rand(seed+48)*.077)*size*(i===0?0:1)
       const v=V(Math.sin(angle)*radius,Math.cos(angle)*radius,i===0?-.236*size:-(.04+rand(seed)*.069)*size).applyQuaternion(q)
       const center=pos.clone().addScaledVector(v,.43+t*3)
       puff(center,.05,i===0?.087:.025+.022*rand(seed),1,1,.38+.2*rand(seed),.049,i===0?1.7:1.14,seed,v)
     }
   }
   for(const shot of h.shots){
     const gun=guns[shot.slot],p=gun.pistol,age=(h.tick-shot.tick)/120,id=shot.id
     if(age<0||age>.65)continue
     const tr=sample(gun,shot,opts),seed=rand(id)
     const start=gun.muzzle.position.clone().applyQuaternion(tr.r).add(tr.pos)
     const port=(gun.port?.position.clone()||V(.022,.017,-.089)).applyQuaternion(tr.r).add(tr.pos)
     const life=age/.643
     const fog=(1-life)**2*ease(.005,.057,age)*haze
     // The spent gases separate into a fast jet and a slowly rolling crown.
     for(let j=0;j<3;j++){
       const b=rand(id*5+j),age2=age*(1-.18*j),scale=1-Math.exp(-age2*8)
       const ctr=start.clone().add(V((b-.4)*.087*scale,.045*j*scale+.215*age,-(.124+.09*b)*scale).applyQuaternion(tr.r))
       ctr.x+=.065*age+.014*Math.sin(age*13+id+j)*scale
       const d=(p?.73:1)*(.07+.243*scale)*(1-.12*j)
       const hot=Math.max(0,1-age*14)
       smoke.add(ctr.x,ctr.y,ctr.z,d,d*1.13,0,.80+hot*.24,.833-hot*.09,.846-hot*.32,fog*(.43+.09*j),life,id*7+j)
     }
     const u=age-(p?.014:.012)
     if(u<0)continue
     const b=brass[shot.slot]
     const dir=V((p?1.22:1.63)+seed*.33,.64+rand(id+9)*.49,.24+seed*.28).applyQuaternion(tr.r)
     dummy.position.copy(port).addScaledVector(dir,u)
     dummy.position.y-=4.905*u*u
     dummy.rotation.set(1.53+u*31+seed,u*(22+seed*30),.23+u*(33+seed*16))
     dummy.updateMatrix();b.setMatrixAt(b.count++,dummy.matrix);b.visible=true
     if(u<.32){
       const d=.028+.102*(1-Math.exp(-u*8))
       smoke.add(port.x+.13*u,port.y+.27*u,port.z,d,d*1.3,0,.83,.86,.92,.38*(1-u/.32)**2,haze*u*4,id+55)
     }
     for(let j=0;j<3&&age<.128;j++){
       const k=id*7+j,vel=V(3*rand(k)-1.5,rand(k+3)*2.5-1,-2.7*rand(k+1)).applyQuaternion(tr.r)
       const pt=start.clone().addScaledVector(vel,age)
       fire.add(pt.x,pt.y,pt.z,.004,.0037,3,1,.61,.28,haze*(1-age/.128),age,k,vel.x*.012,vel.y*.012,vel.z*.012)
     }
   }
   for(const b of brass)if(b.visible)b.instanceMatrix.needsUpdate=true
   smoke.end();fire.end()
 }}
}
