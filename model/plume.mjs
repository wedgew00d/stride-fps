// STRIDE v0.5.0. Camera-facing turbulent puffs and emissive jets, in metres.
// One stream per blend mode. Project the streak in view space to support Studio orbit.
import * as T from 'three'
const vertexShader=`
attribute vec4 xywh;
attribute vec4 vector;
attribute vec4 tint;
attribute vec4 look;
varying vec2 st;
varying vec4 c,fx;
void main(){
  vec4 base=modelViewMatrix*vec4(xywh.xyz,1.);
  vec2 dir=mat3(modelViewMatrix)[0].xy;
  vec3 tip=mat3(modelViewMatrix)*vector.xyz;
  float stretch=length(tip.xy);
  dir=stretch<.00001?vec2(cos(look.z),sin(look.z)):tip.xy/stretch;
  st=position.xy*2.;
  c=tint;fx=look;
  base.xy+=dir*position.x*(xywh.w+stretch)+vec2(-dir.y,dir.x)*position.y*vector.w;
  gl_Position=projectionMatrix*base;
}`
const fragmentShader=`
varying vec2 st;
varying vec4 c,fx;
float hash(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1013,.103,.0973));
 q+=dot(q,q.zyx+33.33);
 return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
void main(){
  vec2 p=st;
  float r2=dot(p,p);
  if(r2>=1.)discard;
  float edge=1.-r2,life=fx.y;
  vec3 col=c.rgb;
  float f=edge;
  if(fx.x<1.5){
    vec2 u=p*2.1+vec2(fx.w*21.37,-life*2.68);
    float a=noise(u);
    vec2 v=mat2(1.86,1.01,-1.01,1.86)*u+.7*a;
    float b=noise(v+life*1.7);
    float fb=a*.47+b*.3+.16*noise(v*2.37+b)+.07*noise(v*5.11);
    if(fx.x<.5){
     float q=length(p+vec2(fb-.51,b-.5)*.37);
     float density=smoothstep(.19,.82,fb+.27-.59*q);
     f=density*edge;
     col*=.66+.61*fb+.23*(noise(u+vec2(.2,-.3))-a);
    }else{
     float e=clamp(edge*1.53+1.68*(fb-.59)-.59,0.,1.);
     f=edge*(.19+e*1.6)*e;
     col=mix(col,vec3(1.,.89,.64),smoothstep(.45,1.,e)*edge);
    }
  }else if(fx.x<2.5)f=edge*edge*exp(-3.2*r2);
  else f=edge*edge*(1.+.7*st.x);
  gl_FragColor=vec4(col,c.a*f);
}`
export function makePlume(parent,count,add=false){
 const geo=new T.InstancedBufferGeometry(),unit=new T.PlaneGeometry(1,1)
 geo.index=unit.index
 geo.setAttribute('position',unit.getAttribute('position'))
 const entries=['xywh','vector','tint','look'].map(key=>{
   const a=new T.InstancedBufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage)
   geo.setAttribute(key,a);return a
 })
 const mesh=new T.Mesh(geo,new T.ShaderMaterial({transparent:true,depthWrite:false,
   blending:add?T.AdditiveBlending:T.NormalBlending,vertexShader,fragmentShader}))
 mesh.frustumCulled=false;mesh.visible=false;mesh.name=add?'Ignition / streaks':'Vapour / particulate'
 mesh.renderOrder=add?12:11
 parent.add(mesh)
 let n=0
 return {mesh,begin(){n=0},
  add(x,y,z,width,height,kind,red,green,blue,amp,age=0,seed=0,dx=0,dy=0,dz=0){
    if(n===count||amp<=.001)return
    entries[0].setXYZW(n,x,y,z,width)
    entries[1].setXYZW(n,dx,dy,dz,height)
    entries[2].setXYZW(n,red,green,blue,amp)
    entries[3].setXYZW(n,kind,age,seed*2.41,seed)
    n++
  },end(){
    mesh.visible=n>0
    geo.instanceCount=n
    if(n)for(const b of entries)b.needsUpdate=true
  }}
}
