import {micro} from './grain.mjs'
import * as T from 'three'
// RGB is sRGB. Independent parameters for dielectric roughness, metalness, trim, weave and edge abrasion.
export const finishes={
 wireBlue:[0x55b6bb,.37,.39],void:[0x090e13,.80,.04], seal:[0x151b21,.86,0],rubber:[0x222830,.78,0],rubber2:[0x343d44,.70,.04],
 gun:[0x384550,.35,.76,0,0,.26],oxide:[0x202934,.48,.6,0,0,.20],titan:[0x818e96,.31,.85,0,0,.30],
 chrome:[0xbfc6c5,.26,.94,0,0,.16],bronze:[0xc18b52,.36,.81,0,0,.20],
 paint:[0xc6c9bf,.44,.36,0,0,.14], fog:[0x879498,.44,.48,0,0,.20], shell:[0x50606c,.43,.4,0,0,.2],
 coal:[0x27303a,.57,.17,0,0,.16], plate:[0x38434b,.51,.27,0,0,.17],
 leather:[0x20232a,.606,.025,-1,0,.035],grip:[0x12161e,.756,.02,-1,0,.025],
 knit:[0x1f2531,.74,0,0,1],fabric:[0x293344,.79,.01,0,1],band:[0x1b2126,.88,.01,0,1],
 thread:[0x5a6269,.76,.05],accent:[0xff591d,.44,.32,1,0,.13],
 light:[0x87f8f3,.23,.1,2], ivory:[0xeee9d9,.61,.06]
}
export function createSurfaces({accent='#ff6025',cloth='#39414a'}={}){
 const paint=micro(false),weave=micro(true),hide=micro('hide')
 const tone=new T.Color(0x39414a),inverse=new T.Color(1/tone.r,1/tone.g,1/tone.b)
 const u={trim:{value:new T.Color(accent)},clothTone:{value:new T.Color(cloth).multiply(inverse)},
   hideTex:{value:hide},grainTex:{value:paint},twillTex:{value:weave},contactRidge:{value:Array.from({length:4},()=>new T.Vector3(5,5,5))},contacts:{value:[new T.Vector3(5,5,5),new T.Vector3(5,5,5)]}}
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:1,envMapIntensity:.90})
 mat.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,u)
   shader.vertexShader='attribute vec4 finish; attribute vec2 wear; varying vec4 vFinish; varying vec2 vWear,vTile; varying vec3 labPos;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\nvFinish=finish;vWear=wear;vTile=uv*((finish.z>.1&&finish.z<.5)?(finish.z<.36?.322:.093):mix(.42,.65,finish.w));labPos=(modelMatrix * vec4(position,1.)).xyz;')
   shader.fragmentShader='uniform vec3 trim,clothTone,contacts[2],contactRidge[4];uniform sampler2D grainTex,twillTex,hideTex;varying vec4 vFinish; varying vec2 vWear,vTile; varying vec3 labPos;\n'+shader.fragmentShader
    .replace('#include <color_fragment>',`
     #include <color_fragment>
     vec4 ink=mix(texture2D(grainTex,vTile),texture2D(twillTex,vTile),vFinish.w);
     // The boot collar, matte leather and fabric have a soft specular response.
     // -1 remains the original glove leather. -2 selects the boot material.
     float boot=1.-step(-1.5,vFinish.z);
     float hide=step(vFinish.z,-.5)*(1.-boot*vFinish.w);
     vec4 flesh=texture2D(hideTex,vTile*.725);
     ink=mix(ink,flesh,hide);
     vec4 dirt=texture2D(grainTex,vTile*.235);
     vec4 marks=texture2D(grainTex,vTile*.61+vec2(.137,.231));
     float scuff=vWear.x*smoothstep(.23,.79,ink.a+dirt.b*.45-.205);
     float hard=smoothstep(.09,.48,vFinish.y);
     float line=smoothstep(.805,.96,marks.a)*hard;
     // Tonal variation on milled surfaces. Keep enamel, optic glass and LEDs clean.
     float patina=smoothstep(.26,.65,dirt.b);
     float burnish=hard*(.48+.52*scuff);
     diffuseColor.rgb*=1.+(patina-.53)*burnish*.28;
     if(vFinish.z>.5&&vFinish.z<1.5)diffuseColor.rgb=trim;
     diffuseColor.rgb*=mix(vec3(1.),clothTone,vFinish.w);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.58,.56,.52),min(1.,scuff*.78+line*.16));
     diffuseColor.rgb*=max(.43,1.+(ink.b-.5)*mix(.82,1.89,vFinish.w)+(marks.b-.5)*.51+(dirt.b-.5)*.32);
     diffuseColor.rgb*=1.+hide*((flesh.b-.5)*.85-.066);
     // 0.21/0.29 are the close-view woven panels, 0.42 is chipped enamel or hardware.
     // Keep the hand and weapon material values unchanged.
     float suit=step(.10,vFinish.z)*(1.-step(.49,vFinish.z));
     float weave=suit*vFinish.w;
     float paint=suit*(1.-vFinish.w);
     float pick=ink.b-.5;
     float spots=smoothstep(.59,.895,marks.a+(.5-dirt.b)*.7);
     diffuseColor.rgb*=max(.36,1.+weave*(pick*1.35+(dirt.b-.5)*.73-.13)+paint*((dirt.b-.5)*.49-.19*spots));
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.5,.44),paint*(.64*scuff+.095*line));
     float dst=min(distance(labPos,contacts[0]),distance(labPos,contacts[1]));
     float occ=mix(.46,1.,smoothstep(.009,.081,dst));
     float fingerDist=min(distance(labPos,contactRidge[0]),distance(labPos,contactRidge[1]));
     float thumbDist=min(distance(labPos,contactRidge[2]),distance(labPos,contactRidge[3]));
     occ*=mix(.54,1.,smoothstep(.009,.043,fingerDist))*mix(.66,1.,smoothstep(.004,.031,thumbDist));
     diffuseColor.rgb*=occ*pow(max(.05,vWear.y),.72);`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(vFinish.x+.028+.34*(ink.b-.5)+.31*(marks.b-.5)+.15*(dirt.b-.5)+.028*weave+.137*spots*paint-scuff*.13-line*.095+.052*burnish*(patina-.5),.19,1.);')
    .replace('#include <metalnessmap_fragment>','float metalnessFactor=mix(vFinish.y,.92,scuff);')
    .replace('#include <normal_fragment_maps>',`
     vec3 dpdx=dFdx(vViewPosition), dpdy=dFdy(vViewPosition);
     vec2 dudx=dFdx(vTile),dudy=dFdy(vTile);
     vec3 tu=dpdx*dudy.y-dpdy*dudx.y;
     vec3 tdir=length(tu)>1e-10?normalize(tu):normalize(abs(normal.y)<.93?cross(vec3(0.,1.,0.),normal):cross(vec3(1.,0.,0.),normal));
     vec2 slope=((ink.rg-.5)+(marks.rg-.5)*.45)*(mix(.45,.75,vFinish.w)+.32*hide);
     normal=normalize(normal+tdir*slope.x+cross(normal,tdir)*slope.y);
     if(vFinish.z>1.5)totalEmissiveRadiance=diffuseColor.rgb*1.7;`)
    .replace('#include <aomap_fragment>',`
     reflectedLight.indirectDiffuse*=vWear.y*occ;
     float sheen=mix(1.,.245+.27*pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.),boot);
     reflectedLight.indirectSpecular*=vWear.y*occ*sheen;
     reflectedLight.directSpecular*=mix(.28,1.,vWear.y)*(1.-.71*weave)*sheen;`)
    .replace('#include <opaque_fragment>',`
     // Soft shoulder for close specular reflections, independent of host tone mapping.
     if(vFinish.z<1.5){
       outgoingLight *= mix(.84,.96,hard);
       outgoingLight*=1.-.115*weave+.05*paint;
       vec3 hi=max(outgoingLight-.25,vec3(0.));
       outgoingLight=min(outgoingLight,vec3(.25))+hi/(1.+hi*1.27);
     }
     #include <opaque_fragment>`)
 }
 return {mat,u,setAccent:hex=>u.trim.value.set(hex),setCloth:hex=>u.clothTone.value.set(hex).multiply(inverse),
 dispose(){mat.dispose();paint.dispose();weave.dispose();hide.dispose()}}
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
