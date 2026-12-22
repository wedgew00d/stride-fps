import * as T from 'three'
import {makePlume} from './plume.mjs'
import {V} from './shapes.mjs'
// The host resolves a single intersection. A fixed pool only consumes the impact.
export function boxNormal(b,p){
 const faces=[p.x-b.min.x,b.max.x-p.x,p.y-b.min.y,b.max.y-p.y,p.z-b.min.z,b.max.z-p.z]
 const i=faces.map(Math.abs).indexOf(Math.min(...faces.map(Math.abs)))
 return V().setComponent(i>>1,i%2?1:-1)
}
const z=V(0,0,1)
export function impactField(scene){
 const dust=makePlume(scene,36),hot=makePlume(scene,128,true)
 const paint=new T.ShaderMaterial({
   vertexShader:`varying vec2 st;void main(){st=2.*uv-1.;
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 st;void main(){
    float a=atan(st.y,st.x),d=length(st)+.06*sin(a*7.)+.033*sin(a*11.);
    if(d>.86)discard;
    float l=(.44+.32*st.y)*smoothstep(.35,.48,d)*(1.-smoothstep(.57,.84,d));
    gl_FragColor=vec4(vec3(.072,.084,.089)+l*vec3(.91,.92,.93),1.);
   }`,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2
 })
 const marks=new T.InstancedMesh(new T.PlaneGeometry(.061,.061),paint,48)
 marks.count=0;marks.frustumCulled=false;marks.name='Range / impact marks';scene.add(marks)
 const events=[],d=new T.Object3D()
 let id=0,mark=0
 function add(position,normal,material){
   const scale=material==='plate'?1.16:material==='steel'?.78:.65
   const pos=position.clone().addScaledVector(normal,.004)
   const q=new T.Quaternion().setFromUnitVectors(z,normal)
   if(material!=='plate'){
     d.position.copy(pos);d.quaternion.copy(q);d.rotateZ(mark*1.41)
     d.scale.setScalar(.9+(mark%5)*.055);d.updateMatrix()
     marks.setMatrixAt(mark++%48,d.matrix)
     marks.count=Math.min(mark,48);marks.instanceMatrix.needsUpdate=true
   }
   if(events.length>=7)events.shift()
   const sparks=[],metal=material!=='dust'
   for(let j=0;j<(metal?16:7);j++){
     const a=j*2.4+id*4.832,b=.5+.5*Math.sin(19.24*j+4*id)
     const v=V(Math.cos(a),Math.sin(a),.28+.75*b).multiplyScalar((1.6+4*b)*scale).applyQuaternion(q)
     sparks.push({v,life:(metal?.12:.08)+.137*b})
   }
   events.push({pos,normal,metal,sparks,scale,t:0,id:id++})
 }
 function update(dt){
   dust.begin();hot.begin()
   for(let i=events.length-1;i>=0;i--){
     const e=events[i],t=e.t+=dt
     if(t>.44){events.splice(i,1);continue}
     const {pos:p,normal:h,scale:k,metal}=e
     if(t<.066){
       const d=(.52+t*2)*k
       hot.add(p.x,p.y,p.z,d,d,2,1,.61,.20,(metal?1.35:.35)*(1-t/.066)**2)
     }
     for(const {life,v} of e.sparks){
       if(t>=life)continue
       const a=t+.008,s=a*(1-.83*a)
       const x=p.x+v.x*s,y=p.y+v.y*s-6.3*a*a,z=p.z+v.z*s
       const r=(.018-.012*t/life)*k
       if(metal)hot.add(x,y,z,r,r,3,1,.78-t*1.45,.30,(1-t/life)*2.77,t,0,v.x*.022,(v.y-9.81*a)*.022,v.z*.022)
       else dust.add(x,y,z,r*2.7,r*2.7,2,.30,.244,.201,1-t/life)
     }
     for(let j=0;j<4;j++){
       const a=1-Math.exp(-t*(6+j*1.2)),u=a*(j+2)*.112*k
       const b=j*2.39+e.id*1.63,d=(.13+a*.55)*k
       dust.add(p.x+h.x*u+.15*a*Math.sin(b),p.y+h.y*u+.17*a*Math.cos(b)+.39*t,p.z+h.z*u,d,d,0,
          metal?.79:.74,metal?.81:.71,metal?.86:.64,(1-t/.44)**2*(metal?.53:.88),t*1.84,b)
     }
   }
   hot.end();dust.end()
 }
 function reset(){events.length=0;marks.count=mark=id=0;update(0)}
 return {add,update,reset,marks,get count(){return events.length}}
}
