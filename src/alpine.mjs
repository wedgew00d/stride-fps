import * as T from 'three'
import {batch,randomSeed,noiseMap} from './art.mjs'
import {clamp} from '../kit/controller.mjs'
const PI=Math.PI
const sun=new T.Vector3(.78,.66,-.54).normalize()
export function alpine(scene,renderer,small=false){
  const wind=[]
  const sky=new T.Mesh(new T.SphereGeometry(405,40,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{sun:{value:sun},noiseTex:{value:noiseMap()}},
    vertexShader:`varying vec3 v;
    void main(){ v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader:`varying vec3 v;
    uniform vec3 sun;
    uniform sampler2D noiseTex;
    float fbm(vec2 p){
      float s=0.,a=.51;
      for(int i=0;i<6;i++){
        s+=a*texture2D(noiseTex,p).r;
        p=mat2(1.72,1.18,-1.18,1.72)*p+.27;
        a*=.51;
      }return s;
    }
    void main(){
      vec3 d=normalize(v);
      float h=max(.0,d.y);
      float cosA=max(dot(d,sun),0.);
      vec3 c=mix(vec3(.93,.93,.83),vec3(.155,.496,.756),1.-exp(-3.9*h));
      c=mix(c,vec3(.016,.129,.34),smoothstep(.23,1.,h));
      vec2 u=d.xz/max(.055,h+.07)*vec2(.003,.006)+vec2(.4,.24);
      float cloud=fbm(u*1.7);
      float den=smoothstep(.30,.56,cloud)*smoothstep(.05,.22,h);
      c=mix(c,mix(vec3(.77,.85,.91),vec3(1.,.99,.96),smoothstep(.32,.49,cloud)),den*.91);
      c+=vec3(1.,.81,.57)*(.13*pow(cosA,4.)+.44*pow(cosA,24.)+1.2*pow(cosA,200.)+3.*smoothstep(.9993,.9997,cosA));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`
  }))
  sky.renderOrder=-10;scene.add(sky)
  scene.background=new T.Color(0xcde2ed)
  scene.fog=new T.FogExp2(0xc3dae6,.009)
  const key=new T.DirectionalLight(0xffefd6,2.52)
  key.position.copy(sun).multiplyScalar(78);key.position.z-=9
  key.target.position.set(0,0,-9)
  key.castShadow=true
  key.shadow.mapSize.setScalar(small?1024:2048)
  Object.assign(key.shadow.camera,{left:-34,right:34,top:29,bottom:-29,near:10,far:146})
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.bias=-.00017;key.shadow.normalBias=.028;key.shadow.radius=2
  scene.add(key,key.target,new T.HemisphereLight(0xc7e8ff,0xa3988d,1.94))
  const fill=new T.DirectionalLight(0xd4efff,.36)
  fill.position.set(-2,.7,4);scene.add(fill)
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
  renderer.shadowMap.autoUpdate=false
  renderer.shadowMap.needsUpdate=true
  const rng=randomSeed(8401),lattice=Float32Array.from({length:65536},()=>rng()*2-1)
  const lerp=(a,b,t)=>a+(b-a)*t
  function noise(x,y){
    const i=Math.floor(x),j=Math.floor(y)
    const at=(x,y)=>lattice[(x&255)+(y&255)*256]
    return lerp(lerp(at(i,j),at(i+1,j),x-i),lerp(at(i,j+1),at(i+1,j+1),x-i),y-j)
  }
  // Three ridgelines. Snow cover follows the facet slope, with rocky streaks on steep faces.
  for(let layer=0;layer<3;layer++){
    const N=small?272:448,D=small?18:29,mid=[220,144,85][layer],grid=[]
    for(let i=0;i<=N;i++){
      const col=[]
      for(let j=0;j<=D;j++){
        const a=i/N*2*PI, s=Math.sin(a),c=-Math.cos(a), u=j/D
        const r=mid*(.57+.56*u)
        const x=s*r,z=c*r
        const nx=x/mid,nz=z/mid
        let ridge=.18+.15*noise(nx*3+layer*33,nz*3)+.12*(1-Math.abs(noise(nx*7,nz*7+layer*13)))
        for(let k=14;k<380;k*=2)ridge+=(1-Math.abs(noise(nx*k,nz*k+31))-.55)*.94/k
        ridge+=.16*Math.pow(Math.max(0,Math.cos(a*6+layer*2-2)),6)
        const y=mid*(ridge-[.004,.068,.219][layer]-.86*Math.abs(u-.73))
        col.push(new T.Vector3(x,y,z))
      }
      grid.push(col)
    }
    const pos=[],colors=[],uv=[]
    function tri(a,b,c){
      const n=new T.Triangle(a,b,c).getNormal(new T.Vector3())
      if(n.y<0)n.negate()
      const elevation=(a.y+b.y+c.y)/(3*mid)
      const snow=clamp((elevation+n.y*.27+noise(a.x*.07,a.z*.06)*.044-.368+layer*.024)*19)
      const diffuse=.14+.85*Math.max(0,n.dot(sun))
      const col=new T.Color(0x354962).lerp(new T.Color(0x8294a0),diffuse*.7)
      col.lerp(new T.Color(0xabc6df).lerp(new T.Color(0xfff8e8),diffuse),snow)
      col.multiplyScalar(.75+diffuse*.28+noise(a.x*.16,a.z*.14)*.05)
      col.lerp(new T.Color(0xc2ddeb),clamp([.52,.345,.20][layer]+Math.max(.0,.175-elevation)*2.22,0,.97))
      for(const v of [a,b,c]){pos.push(v.x,v.y,v.z);colors.push(col.r,col.g,col.b);uv.push((v.x+v.z*.41+v.y*.11)/48,v.y/48)}
    }
    for(let i=0;i<N;i++)for(let j=0;j<D;j++){
      const a=grid[i][j],b=grid[i+1][j],c=grid[i][j+1],d=grid[i+1][j+1]
      tri(a,b,d);tri(d,c,a)
    }
    const geom=new T.BufferGeometry()
    geom.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geom.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    const cliff=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false})
    cliff.onBeforeCompile=shader=>{
      shader.uniforms.detailMap={value:sky.material.uniforms.noiseTex.value}
      shader.vertexShader='varying vec2 cliffUV;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncliffUV=uv;')
      shader.fragmentShader='varying vec2 cliffUV;uniform sampler2D detailMap;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        vec2 p=cliffUV;
        float d=.57*texture2D(detailMap,p*.16).r+.3*texture2D(detailMap,p*.47).r+.13*texture2D(detailMap,p).r;
        diffuseColor.rgb*=1.+(d-.31)*.19;
        float snow=smoothstep(.46,.72,d+.20*clamp(p.y,.0,1.));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.885,.936,.955),snow*.22);`)
    }
    const m=new T.Mesh(geom,cliff)
    scene.add(m)
  }
  const far=batch(scene),metal=new T.MeshLambertMaterial({vertexColors:true})
  const white=0xf1f5f6,red=0xe85624,blue=0x314457
  for(const [x,y,z,r,angle] of [[28,14,-24,10,-.52],[54,20,-56,12,-.47],[-22,15,-54,11,.63],[-40,21,8,13,1.8],[29,9,34,9,2.84],[-2,11,64,9,2.99]]){
    far.rod([x,-42,z],[x,y,z],r*.086,white,metal,r*.035,12)
    far.rod([x,y-4,z],[x,y-3.55,z],r*.041,red,metal,r*.04)
    far.box(x,y,z,1.18,1.22,3.35,white,metal,[0,angle,0])
    far.box(x,y+.62,z,.76,.085,2,blue,metal,[0,angle,0])
    const hub=new T.Group();hub.position.set(x,y,z);hub.rotation.y=angle;scene.add(hub)
    const rotor=new T.Group();rotor.position.z=1.91;hub.add(rotor)
    const blades=batch(rotor)
    for(let i=0;i<3;i++){
      const a=i*2*PI/3
      const p=(s,x=0)=>[Math.sin(a)*r*s+Math.cos(a)*x,Math.cos(a)*r*s-Math.sin(a)*x,0]
      blades.rod(p(.01),p(.24,-.12),r*.016,white,metal,r*.036,6)
      blades.rod(p(.24,-.12),p(.89,.12),r*.036,white,metal,r*.012,6)
      blades.rod(p(.89,.12),p(1,.16),r*.012,red,metal,r*.007,6)
    }
    blades.rod([0,0,-.47],[0,0,.57],.58,white,metal,.28)
    blades.finish(false)
    rotor.rotation.z=rng()*6
    wind.push(rotor)
  }
  far.finish(false)
  return dt=>{for(const o of wind)o.rotation.z+=dt*.32}
}
