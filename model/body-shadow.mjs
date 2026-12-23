// Local moving silhouette. The large baked Alpine shadow map stays untouched.
// Project only onto walkable horizontal faces. Distances here are metres.
import * as T from 'three'
import {V,node} from './shapes.mjs'
export function createBodyShadow({world,scene,small=false,direction=V(.78,.66,-.54)}){
 const size=small?192:320
 const map=new T.WebGLRenderTarget(size,size,{depthBuffer:false,generateMipmaps:false})
 const stage=new T.Scene(),cam=new T.OrthographicCamera(-1.48,1.48,1.48,-1.48,.03,8)
 const white=new T.MeshBasicMaterial({side:T.DoubleSide,depthTest:false,depthWrite:false})
 stage.overrideMaterial=white
 const root=node(scene,'Moving shadow'),plates=[],matrix=new T.Matrix4()
 const sun=direction.clone().normalize(),color=new T.Color()
 const soles=[V(),V()]
 const uniform={mapTex:{value:map.texture},texel:{value:1/size},lightVP:{value:matrix},soles:{value:soles}}
 const material=new T.ShaderMaterial({uniforms:uniform,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,
 vertexShader:`varying vec3 w;
 void main(){vec4 p=modelMatrix*vec4(position,1.); w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
 fragmentShader:`varying vec3 w; uniform sampler2D mapTex; uniform mat4 lightVP; uniform vec3 soles[2]; uniform float texel;
 void main(){
   vec2 uv=(lightVP*vec4(w,1.)).xy*.5+.5;
   if(any(greaterThan(abs(uv-.5),vec2(.494))))discard;
   float h=clamp((soles[0].y+soles[1].y)*.5-w.y,0.,1.);
   float b=texel*(1.04+h*1.84);
   float s=texture2D(mapTex,uv).r*2.;
   for(int i=0;i<6;i++){
     float a=float(i)*1.047198;
     s+=texture2D(mapTex,uv+b*vec2(cos(a),sin(a))).r;
   }
   float k=s*(.057-.02*h);
   for(int i=0;i<2;i++){
     vec3 d=soles[i]-w;
     k+=.43*exp(-dot(d.xz,d.xz)*52.)*(1.-smoothstep(.025,.24,abs(d.y)));
   }
   gl_FragColor=vec4(.055,.096,.138,min(.68,k));
 }`})
 // Cheap arm casters track the shoulder, elbow, wrist and barrel in the world pose.
 const cast=node(stage,'Silhouette • upper limbs'),long=new T.CylinderGeometry(1,1,1,9)
 const rods=Array.from({length:10},()=>{const o=new T.Mesh(long,white);cast.add(o);return o})
 const up=V(0,1,0),axis=V()
 let used=0
 function rod(a,b,r){
   const part=rods[used++]
   part.visible=true;axis.copy(b).sub(a)
   part.scale.set(r,axis.length()+r*.72,r)
   part.position.copy(a).lerp(b,.5);part.quaternion.setFromUnitVectors(up,axis.normalize())
 }
 const ground=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
 function draw(renderer,rig,p,{lower=0,armed=true,pistol=false,rifle=null,arms=null,orientation=null}={}){
   const {root:body,legs,core}=rig
   if(!(root.visible=p.y> -1))return
   used=0
   const pos=V(p.x,p.y,p.z)
   for(let i=0;i<2;i++){
     soles[i].set(0,-.094,-.057).applyMatrix4(legs[i].shoe.matrixWorld)
   }
   let n=0
   const floor=p.y+.045
   for(const o of world.boxes){
     if(o.noShadow||!o.heightAt&&o.hi>floor||o.hi<floor-5||o.l>p.x+1.8||o.r<p.x-7.7||o.n>p.z+6||o.f<p.z-1.8)continue
     const x=Math.max(p.x-7.7,o.l),xx=Math.min(p.x+1.8,o.r),z=Math.max(p.z-1.8,o.n),zz=Math.min(p.z+6,o.f)
     if(!plates[n]){const a=new T.Mesh(ground,material);a.renderOrder=4;plates.push(a);root.add(a)}
     const plane=plates[n++]
     plane.visible=true
     const slope=o.slope||0
     plane.rotation.x=-Math.atan(slope)
     plane.scale.set(xx-x,1,(zz-z)*Math.hypot(1,slope))
     const mid=(zz+z)/2
     plane.position.set((xx+x)/2,(o.heightAt?o.heightAt((xx+x)/2,mid):o.hi)+.027,mid)
   }
   for(let i=n;i<plates.length;i++)plates[i].visible=false
   if(!n)return
   cast.matrixAutoUpdate=false;cast.matrix.copy(body.matrix);cast.matrixWorldNeedsUpdate=true
   const torso=core.torso,fromView=orientation?body.matrix.clone().invert().multiply(orientation):null
   const eyePoint=v=>v.clone().applyMatrix4(fromView)
   // The hand solver stores local points. V rotates the completed rig at its root.
   const handPoint=v=>eyePoint(v.clone().applyMatrix4(arms.root.matrix))
   // Below the frame, smoothly return the shadow to hanging arms and a chest sling.
   const rest=T.MathUtils.smoothstep(lower,.43,.985)
   for(const d of [-1,1]){
     const shoulder=V(.19*d,.50,0).applyMatrix4(torso.matrix)
     const k=arms?.[d<0?'left':'right'].state
     const elbow=shoulder.clone().add(V(.1*d,-.27,-.04))
     const hand=shoulder.clone().add(V(d*.09,-.52,-.18))
     if(k&&fromView&&rest<1){
       elbow.lerp(handPoint(k.elbow),1-rest)
       hand.lerp(handPoint(k.wrist),1-rest)
     }
     rod(shoulder,elbow,.072);rod(elbow,hand,.062)
     if(k&&fromView&&rest<1)rod(hand,handPoint(k.wrist.clone().lerp(k.elbow,-.33)).lerp(hand,rest),.049)
   }
   if(armed&&rifle?.root.visible&&fromView&&rest<1){
     const sling=V(0,.18,0).applyMatrix4(torso.matrix)
     const muzzle=eyePoint(rifle.muzzle.getWorldPosition(V())).lerp(sling,rest)
     const mid=eyePoint(rifle.main.getWorldPosition(V())).lerp(sling,rest)
     rod(mid,muzzle,pistol?.036:.047)
     if(!pistol){
       rod(mid,mid.clone().lerp(muzzle,-.44),.055)
       const well=mid.clone().lerp(muzzle,.28)
       rod(well,well.clone().add(V(0,-.162*(1-rest),0)),.044)
     }
   }
   for(let i=used;i<rods.length;i++)rods[i].visible=false
   pos.y+=.84;cam.position.copy(pos).addScaledVector(sun,4);cam.lookAt(pos);cam.updateMatrixWorld()
   matrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
   const save=renderer.getRenderTarget(),alpha=renderer.getClearAlpha()
   renderer.getClearColor(color)
   const parent=body.parent,visible=core.head.visible
   const was=body.visible,bib=rig.bib.visible;rig.bib.visible=false
   stage.add(body);body.visible=core.waist.visible=core.head.visible=core.torso.visible=true
   try{
     renderer.setRenderTarget(map);renderer.setClearColor(0,0);renderer.clear()
     renderer.render(stage,cam)
   }finally{
     stage.remove(body);parent?.add(body)
     core.waist.visible=core.head.visible=core.torso.visible=visible;body.visible=was;rig.bib.visible=bib
     renderer.setRenderTarget(save);renderer.setClearColor(color,alpha)
   }
 }
 return {root,draw,dispose(){root.removeFromParent();map.dispose();material.dispose();white.dispose();ground.dispose();long.dispose()}}
}
