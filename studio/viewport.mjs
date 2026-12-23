import * as T from 'three'
import {V,node,batch} from '../model/shapes.mjs'
import deckURL from './deck-data.mjs'
export function background(changed){
 const deck=new T.TextureLoader().load(deckURL,()=>changed?.())
 deck.minFilter=T.LinearMipMapLinearFilter
 const scene=new T.Scene(),camera=new T.Camera()
 const mat=new T.ShaderMaterial({
  uniforms:{deck:{value:deck},shade:{value:0},aspect:{value:1}},depthWrite:false,depthTest:false,
  vertexShader:'varying vec2 xy;void main(){xy=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`varying vec2 xy;uniform float shade,aspect;uniform sampler2D deck;
  void main(){
    if(shade>1.5) {
      vec2 q=(xy-.5)*min(vec2(1.),vec2(aspect*.5625,1.77778/aspect))+.5;
      vec3 plate=texture2D(deck,q,1.16).rgb;
      gl_FragColor=vec4(plate*(1.-.19*dot(xy-.5,xy-.5)),1.);
      return;
    }
    vec2 p=(xy-.5)*vec2(aspect,1.);
    float l=clamp(1.0-length(p*vec2(.92,1.26)),0.,1.);
    vec3 color=mix(vec3(.07,.101,.131),vec3(.315,.379,.399),l);
    color+=.035*xy.y;
    float h=.42-xy.y;
    if(h>.001){
      vec2 q=vec2(p.x,.28)/h*4.;
      vec2 d=abs(fract(q-.5)-.5)/max(fwidth(q),vec2(.01));
      float line=1.-min(1.,min(d.x,d.y));
      color=mix(color,vec3(.50,.61,.67),.23*line*smoothstep(.025,.31,h));
    }
    color=mix(color,vec3(.68,.71,.69)+.16*l,max(0.,shade));
    color*=1.+min(0.,shade)*.48;
    color+=(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;
    gl_FragColor=vec4(color,1.);
  }`})
 const plane=new T.Mesh(new T.PlaneGeometry(2,2),mat);plane.frustumCulled=false;scene.add(plane)
 return (r,aspect,shade)=>{mat.uniforms.shade.value=shade;mat.uniforms.aspect.value=aspect;r.render(scene,camera)}
}
export function targetsOverlay(scene){
 const root=node(scene,'Diagnostics')
 const line=(i,c,kind)=>{
   const geom=new T.BufferGeometry()
   geom.setAttribute('position',new T.BufferAttribute(new Float32Array(3*200),3))
   const m={color:c,transparent:true,opacity:.94,depthTest:false,depthWrite:false}
   const o=kind?new T.Points(geom,new T.PointsMaterial({...m,size:kind,sizeAttenuation:false})):new T.LineSegments(geom,new T.LineBasicMaterial(m))
   o.frustumCulled=false;o.renderOrder=80+i;root.add(o)
   return p=>{
     const position=geom.attributes.position
     p.forEach((v,i)=>position.setXYZ(i,v.x,v.y,v.z));geom.setDrawRange(0,p.length);position.needsUpdate=true
   }
 }
 const links=line(0,0x81fbe9),tips=line(1,0xff7429,7),sockets=line(2,0xffdc55,11),joints=line(3,0xc2f4ff,4)
 const p=o=>o.getWorldPosition(V())
 return (m,mode,rig)=>{
  root.visible=!!(mode.bones||mode.targets||mode.tips)
  if(!root.visible)return
  const edges=[],fingers=[],marks=[],points=[]
  for(const arm of [m.arms.left,m.arms.right]){
    const k={...arm.state}
    for(const name of ['shoulder','elbow','wrist','goal'])k[name]=m.arms.root.localToWorld(k[name].clone())
    if(mode.bones){
      edges.push(k.shoulder,k.elbow,k.elbow,k.wrist)
      points.push(k.shoulder,k.elbow,k.wrist)
    }
    for(const chain of arm.hand.digits){
      const [a,b,c,d]=[...chain.joints,chain.tip].map(p)
      if(mode.bones){edges.push(k.wrist,a,a,b,b,c,c,d);points.push(a,b,c)}
      if(mode.tips)fingers.push(d)
    }
    if(mode.targets)marks.push(k.goal)
    if(mode.tips)fingers.push(p(arm.hand.contact))
  }
  if(mode.targets&&m.gun.root.visible)marks.push(...[m.gun.main,m.gun.front,m.gun.muzzle,m.gun.sight,m.gun.magSeat].map(p))
  if(rig){
    const origin=p(rig.core.waist),neck=p(rig.core.head)
    if(mode.bones)edges.push(origin,neck)
    for(const l of rig.legs){
      const hip=p(l.thigh),knee=p(l.joint),heel=p(l.shoe),toe=l.shoe.localToWorld(V(0,-.095,-.18))
      if(mode.bones){edges.push(origin,hip,hip,knee,knee,heel,heel,toe);points.push(hip,knee,heel)}
      if(mode.targets)marks.push(heel)
      if(mode.tips)fingers.push(toe,l.shoe.localToWorld(V(0,-.095,.045)))
    }
  }
  links(edges);tips(fingers);sockets(marks);joints(points)
 }
}
export function ledgeGuide(scene,surfaces){
 const root=node(scene,'Contact fixtures'),wall=node(root,'Edge'),ladder=node(root,'Rungs')
 let b=batch(wall,surfaces)
 b.box(0,0,-130,700,35,260,'coal',3)
 b.box(0,17,-10,696,2,16,'accent',1);b.finish()
 b=batch(ladder,surfaces)
 for(let i=0;i<12;i++)b.box(0,220+i*331,65,900,64,130,'gun',8)
 b.finish()
 return (plan,cam)=>{
   root.visible=!!plan
   if(plan){
     root.matrixAutoUpdate=false;root.matrix.copy(cam.matrixWorldInverse).multiply(new T.Matrix4().makeTranslation(0,0,-.55))
     root.matrixWorldNeedsUpdate=true;wall.position.y=plan.ty-.017;ladder.visible=!!plan.ladder
   }
 }
}
