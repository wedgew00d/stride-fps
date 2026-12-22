import * as T from 'three'
// RGB is sRGB. Independent parameters for dielectric roughness, metalness, trim, weave and edge abrasion.
export const finishes={
 void:[0x090e13,.80,.04], seal:[0x151b21,.86,0],rubber:[0x222830,.78,0],rubber2:[0x343d44,.70,.04],
 gun:[0x384550,.35,.76,0,0,.26],oxide:[0x202934,.48,.6,0,0,.20],titan:[0x818e96,.31,.85,0,0,.30],
 chrome:[0xbfc6c5,.26,.94,0,0,.16],bronze:[0xc18b52,.36,.81,0,0,.20],
 paint:[0xc6c9bf,.44,.36,0,0,.14], fog:[0x879498,.44,.48,0,0,.20], shell:[0x50606c,.43,.4,0,0,.2],
 coal:[0x27303a,.57,.17,0,0,.16], plate:[0x38434b,.51,.27,0,0,.17],
 leather:[0x26292c,.63,.03,0,0,.1],grip:[0x11151a,.79,.02,0,0,.08],
 knit:[0x282f36,.83,0,0,1],fabric:[0x39414a,.8,.01,0,1],band:[0x1b2126,.88,.01,0,1],
 thread:[0x767c77,.76,.05],accent:[0xff591d,.44,.32,1,0,.13],
 light:[0x87f8f3,.23,.1,2], ivory:[0xeee9d9,.61,.06]
}
function micro(weave){
 const size=256,data=new Uint8Array(size*size*4)
 let seed=53773
 const noise=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
 const H=new Float32Array(size*size)
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const i=x+y*size,a=x*Math.PI/4,b=y*Math.PI/4
   H[i]=weave?Math.sin(a+b)*.32+Math.sin(a-b)*.13+Math.cos(b*2)*.12+noise()*.28:noise()*.45+Math.sin(a*.125+b*.0625)*.09+Math.sin(b*2)*.04
   data[4*i+2]=Math.floor(126+H[i]*62)
   data[4*i+3]=Math.round(noise()*255)
 }
 for(let i=0;i<H.length;i++){
   data[i*4]=128+100*(H[i]-H[(i&~255)|((i+1)&255)])
   data[i*4+1]=128+100*(H[i]-H[(i+256)&65535])
 }
 const tex=new T.DataTexture(data,size,size)
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.generateMipmaps=true
 tex.minFilter=T.LinearMipMapLinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true
 return tex
}
export function createSurfaces({accent='#ff6025',cloth='#39414a'}={}){
 const paint=micro(false),weave=micro(true)
 const tone=new T.Color(0x39414a),inverse=new T.Color(1/tone.r,1/tone.g,1/tone.b)
 const u={trim:{value:new T.Color(accent)},clothTone:{value:new T.Color(cloth).multiply(inverse)},
   grainTex:{value:paint},twillTex:{value:weave},contacts:{value:[new T.Vector3(5,5,5),new T.Vector3(5,5,5)]}}
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:1,envMapIntensity:.78})
 mat.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,u)
   shader.vertexShader='attribute vec4 finish; attribute vec2 wear; varying vec4 vFinish; varying vec2 vWear,vTile; varying vec3 labPos;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\nvFinish=finish;vWear=wear;vTile=uv*mix(.79,.72,finish.w);labPos=(modelMatrix * vec4(position,1.)).xyz;')
   shader.fragmentShader='uniform vec3 trim,clothTone,contacts[2];uniform sampler2D grainTex,twillTex;varying vec4 vFinish; varying vec2 vWear,vTile; varying vec3 labPos;\n'+shader.fragmentShader
    .replace('#include <color_fragment>',`
     #include <color_fragment>
     vec4 ink=mix(texture2D(grainTex,vTile),texture2D(twillTex,vTile),vFinish.w);
     float scuff=vWear.x*smoothstep(.39,.82,ink.a+ink.b*.27);
     if(vFinish.z>.5&&vFinish.z<1.5)diffuseColor.rgb=trim;
     diffuseColor.rgb*=mix(vec3(1.),clothTone,vFinish.w);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.43,.45,.45),scuff*.74);
     diffuseColor.rgb*=vWear.y*(1.+(ink.b-.525)*mix(.48,2.04,vFinish.w));
     float stain=texture2D(grainTex,vTile*.092).a;
     diffuseColor.rgb*=1.+(stain-.5)*mix(.054,.114,vFinish.w);
     float dst=min(distance(labPos,contacts[0]),distance(labPos,contacts[1]));
     float occ=mix(.55,1.,smoothstep(.014,.082,dst));
     diffuseColor.rgb*=occ;`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(vFinish.x+.32*(ink.b-.53)-scuff*.17,.15,1.);')
    .replace('#include <metalnessmap_fragment>','float metalnessFactor=mix(vFinish.y,.92,scuff);')
    .replace('#include <normal_fragment_maps>',`
     vec3 dpdx=dFdx(vViewPosition), dpdy=dFdy(vViewPosition);
     vec2 dudx=dFdx(vTile),dudy=dFdy(vTile);
     vec3 tu=dpdx*dudy.y-dpdy*dudx.y;
     vec3 tdir=length(tu)>1e-10?normalize(tu):normalize(abs(normal.y)<.93?cross(vec3(0.,1.,0.),normal):cross(vec3(1.,0.,0.),normal));
     vec2 slope=(ink.rg-.5)*mix(.32,.8,vFinish.w);
     normal=normalize(normal+tdir*slope.x+cross(normal,tdir)*slope.y);
     if(vFinish.z>1.5)totalEmissiveRadiance=diffuseColor.rgb*1.7;`)
    .replace('#include <aomap_fragment>','reflectedLight.indirectDiffuse*=vWear.y*occ; reflectedLight.indirectSpecular*=vWear.y*occ;')
 }
 return {mat,u,setAccent:hex=>u.trim.value.set(hex),setCloth:hex=>u.clothTone.value.set(hex).multiply(inverse),
 dispose(){mat.dispose();paint.dispose();weave.dispose()}}
}
// Local lat-long radiance map. The strip lights become a filtered specular lobe through Three's PMREM.
export function lightTent(){
 const w=256,h=128,d=new Uint16Array(w*h*4)
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const u=i/w,v=j/h,k=(i+j*w)*4
  let f=v<.48?.065:.25+.31*v
  if(v>.61&&v<.88&&((u>.12&&u<.29)||(u>.65&&u<.73)))f+=3.5
  if(v>.49&&v<.55&&u<.5)f+=1.7
  if(v>.32&&v<.71&&Math.abs(u-.45)<.026)f+=3.6
  ;[v<.48?1.2:.86,1,v<.48?.83:1.13].forEach((c,n)=>d[k+n]=T.DataUtils.toHalfFloat(f*c))
  d[k+3]=T.DataUtils.toHalfFloat(1)
 }
 const map=new T.DataTexture(d,w,h,T.RGBAFormat,T.HalfFloatType)
 map.mapping=T.EquirectangularReflectionMapping;map.needsUpdate=true
 return map
}
