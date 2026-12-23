// STRIDE v0.8.0 / VT-08. The cockpit, undercarriage and deck all use the simulation's metre.
import * as T from 'three'
import {alpine} from './alpine.mjs'
import {batch,paint,label,surface,decal,noiseMap} from './art.mjs'
import {pilotControls} from '../model/pilot.mjs'
import {contactPose} from '../model/contact.mjs'
import {rot,blendTarget} from '../model/interaction.mjs'
import {smooth} from '../kit/contact.mjs'
import {checkpoints} from './trainer.mjs'

const PI=Math.PI,half=PI/2
const steel=0x536477,ink=0x182638,black=0x0b141c,frost=0xdfe5e4,gray=0x9aaaba,
 orange=0xf96017,light=0xc2fff5,aqua=0x5affed
const sides=[-1,1]
function group(root,x=0,y=0,z=0){
 const m=new T.Group();m.position.set(x,y,z);root.add(m);return m
}
// Cross-sections are deliberately faceted and taper at the bow.
function shell(rows){
 const v=[],n=rows[0].length
 for(let j=1;j<rows.length;j++)for(let k=0;k<n;k++){
   const a=rows[j-1],b=rows[j],i=(k+1)%n
   v.push(...a[k],...a[i],...b[i],...a[k],...b[i],...b[k])
 }
 for(const a of [rows[0],rows[rows.length-1]])for(let i=1;i<n-1;i++)v.push(...a[0],...a[i],...a[i+1])
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(v,3))
 g.setAttribute('uv',new T.BufferAttribute(new Float32Array(v.length/3*2),2))
 g.computeVertexNormals()
 return g
}
function section(z,y,h,w,c=.1){
 return [[-w+c,y],[w-c,y],[w,y+c],[w,y+h-c],[w-c,y+h],[-w+c,y+h],[-w,y+h-c],[-w,y+c]].map(([x,y])=>[x,y,z])
}
function water(root){
 const opt={time:{value:0},ripple:{value:noiseMap()}}
 const ocean=new T.Mesh(new T.PlaneGeometry(450,450),new T.ShaderMaterial({
   uniforms:opt,
   vertexShader:`varying vec3 wp;
   void main(){wp=position.xzy*vec3(1.,0.,-1.);
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`uniform float time;uniform sampler2D ripple;varying vec3 wp;
   void main(){
     vec2 uv=wp.xz*vec2(.014,.082);
     float t=time*.012;
     float a=texture2D(ripple,uv+vec2(t,-t)).r;
     float b=texture2D(ripple,uv*.31+vec2(-t,t)).r;
     float d=length(wp.xz);
     vec3 c=mix(vec3(.015,.11,.145),vec3(.114,.39,.446),.28+a*.35+b*.34);
     c+=vec3(1.,.91,.65)*smoothstep(.5,.74,a*.47+b*.53)*(.17+1.6*exp(-abs(wp.x+wp.z*.94-11.)*.19));
     c=mix(c,vec3(.53,.69,.8),smoothstep(22.,129.,d));
     gl_FragColor=vec4(c,1.);
     #include <colorspace_fragment>
   }`}))
 ocean.rotation.x=-half;ocean.position.y=-2.63;root.add(ocean)
 return t=>opt.time.value=t
}
export function flightArt(renderer,small,trainer,envMap){
 const scene=new T.Scene()
 const wind=alpine(scene,renderer,small)
 const outer=group(scene)
 for(const o of [...scene.children])if(o!==outer&&!o.isLight&&!o.isCamera&&
   (o.isGroup||o.isMesh&&!o.material?.isShaderMaterial))outer.add(o)
 const lake=water(outer)
 const hull=group(scene),pad=group(outer),rotors=[]
 const pl=new T.MeshStandardMaterial({vertexColors:true,metalness:.35,roughness:.47,envMap,envMapIntensity:.6,map:surface(false)})
 const bare=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,metalness:.4,roughness:.4,envMap,envMapIntensity:.64})
 const kit=new T.MeshLambertMaterial({vertexColors:true,map:surface(true)})
 const flat=new T.MeshBasicMaterial({vertexColors:true})
 const glass=new T.MeshStandardMaterial({color:0x296079,transparent:true,opacity:.23,envMap,metalness:.62,roughness:.18,depthWrite:false})
 const stamp=(p,text,x,y,z,w,h,color='#e8f3f2',bg='',r=[0,0,0],lit=true)=>decal(p,label(text,color,bg,w/h,.86,true),x,y,z,w,h,r,lit)
 const beam=(b,x,y,z,X,Y,Z,r=.045,c=steel)=>b.rod([x,y,z],[X,Y,Z],r,c,pl,r,10)
 function dock(){
   const b=batch(pad),box=b.box
   box(0,-.56,12,16,1.12,18,steel,kit,null,0,2)
   box(0,.55,3.95,6.8,1.3,1.9,gray,kit,null,0,1.58)
   box(0,.55,2.73,3.3,1.3,.54,ink,pl)
   box(0,.49,7.327,2.64,.22,Math.hypot(1.2,4.8),steel,kit,[Math.atan(.25),0,0],0,.84)
   for(let n=0;n<6;n++){
     const y=.2*(n+1),z=9.3-.8*n
     box(2.17,y-.11,z,1.44,.22,.8,steel,kit)
     box(2.17,y-.026,z+.39,1.43,.052,.028,orange,pl)
   }
   for(const d of sides){
     box(1.21*d,.608,7.3,.105,.015,4.94,orange,pl,[Math.atan(.25),0,0])
     box(1.07*d,.613,7.3,.022,.01,4.94,frost,pl,[Math.atan(.25),0,0])
     box(d*1.24,.006,14.86,.065,.012,10.2,frost,pl)
     box(d*5.74,.006,12,.10,.01,17.9,orange,pl)
     for(let i=0;i<7;i++){
       box(d*4.37,.008,10.43+i*.45,1,.01,.23,orange,pl,[0,-d*.53,0])
       box(d*6.67,1.25,3.22+i*2.8,.13,2.5,.13,ink,pl)
       box(d*6.67,2.47,3.22+i*2.8,.193,.117,.198,orange,pl)
       box(d*6.67,2.54,3.22+i*2.8,.15,.061,.15,light,flat)
     }
     for(let i=0;i<12;i++){
       const y=1.18,z=3.42+i*1.51
       box(d*7.83,.56,z,.108,1.12,.108,gray,pl)
       box(d*7.83,y,z,.15,.052,.15,aqua,flat)
     }
     for(const y of [.3,.72,1.08])beam(b,7.83*d,y,3.14,7.83*d,y,20.78,.036,y>1?orange:gray)
     for(const x of [3.25,4.25,5.25,6.25,7.25]){
       box(d*x,.53,3.12,.09,1.06,.09,steel,pl)
       box(d*x,-2.03,3.66,.21,2.03,.64,ink,pl)
     }
     for(const y of [.54,1.09])beam(b,3.18*d,y,3.13,7.86*d,y,3.13,.047,y>1?orange:gray)
     box(d*3.34,1.74,3.97,.075,1.1,1.83,ink,pl)
     box(d*3.34,2.32,3.97,.104,.074,1.83,orange,pl)
     for(let i=0;i<3;i++){
       box(d*1.81,1.205,3.26+i*.32,.92,.01,.13,orange,pl,[0,-d*.37,0])
     }
     box(d*1.68,-.39,.17,1.36,1.64,5.84,ink,kit)
     box(d*1.68,.48,.17,1.18,.1,5.84,gray,pl)
     for(let i=0;i<7;i++)box(d*2.22,.51,2.5-i*.78,.22,.075,.36,orange,pl)
   }
   for(const x of [-1.39,1.39,2.95]){
     for(let i=0;i<5;i++){
       const y=i*.30,z=9.7-1.2*i
       box(x,y+.48,z,.094,1.02,.094,ink,pl)
       box(x,y+.21,z,.112,.17,.108,orange,pl)
       box(x,y+.81,z,.103,.047,.127,light,flat)
       box(x,y+.014,z,.157,.085,.226,steel,pl)
     }
     for(const h of [.14,.6,.962])beam(b,x,h,9.7,x,h+1.2,4.9,h===.962?.045:.03,h===.962?orange:gray)
   }
   for(let i=0;i<3;i++)for(const d of sides){
     const z=9-1.52*i
     box(d*.205,.616+(7.3-z)*.25,z,.46,.012,.075,frost,pl,[Math.atan(.25),-d*.425,0])
   }
   box(0,.58,20.8,15.86,1.16,.09,ink,pl)
   box(0,1.18,20.8,15.86,.052,.104,orange,pl)
   for(let i=0;i<4;i++)for(const d of sides){
     const x=(4.4+i*.45)*d,z=17-i*1.28
     box(x,.63,z,1.85,1.24,1.22,i===2?orange:steel,kit,null,.054)
     box(x,.72,z+.598,1.58,.98,.072,ink,pl)
     for(const k of sides)box(x+.64*k,.66,z+.645,.053,1.21,.042,gray,pl)
   }
   b.finish()
   stamp(pad,'BOARD   /   08',0,.018,10.55,1.74,.55,'#f6f2df','',[-half,0,0])
 }
 dock()
 function machine(){
   const b=batch(hull),box=b.box
   const body=(rows,c)=>b.add(shell(rows),0,0,0,c,bare)
   body([section(-2.56,1.55,.42,.65,.16),section(-1.41,.76,.98,1.31,.25),section(-.21,.77,.379,1.31,.132),section(1.58,.82,.31,1.34,.12),section(2.68,1,.19,1.12,.073)],ink)
   body([section(-2.59,1.84,.22,.69,.09),section(-1.4,1.53,.52,1.35,.18),section(-.68,1.24,.67,1.36,.18)],frost)
   body([section(-1.42,3.73,.19,.83,.08),section(-.24,3.7,.48,1.28,.16),section(1.82,3.69,.45,1.29,.16),section(2.9,3.59,.32,1.28,.11)],frost)
   box(0,3.671,.78,2.12,.094,3.16,ink,kit,null,.03)
   box(0,1.151,1.163,2.15,.098,3.53,steel,kit,null,0,.64)
   for(const d of sides){
     const x=d*1.23
     for(let j=0;j<2;j++){
       const z=j?1.99:-1.25
       beam(b,d*.99,1.33,z,d*1.57,.69,z+.34,.119,black)
       beam(b,d*1.39,1.17,z+.23,d*1.69,.64,z+.34,.08,gray)
       box(d*1.66,.607,z+.33,.54,.14,.72,steel,pl,null,.06)
       box(d*1.66,.711,z+.33,.4,.076,.5,orange,pl,null,.03)
     }
     // Outboard armour wraps around the footwell without crossing the cabin floor.
     box(d*1.213,1.558,.684,.402,.684,2.93,frost,pl,null,.084)
     box(d*1.406,1.476,.548,.062,.082,2.39,orange,pl,null,.017)
     box(d*1.414,1.726,-.108,.039,.212,1.024,ink,pl,null,.019)
     for(let j=0;j<7;j++)box(d*1.444,1.726,.283-j*.124,.018,.173,.058,gray,pl,[-.286,0,0])
     box(d*.638,2.045,-1.792,.096,.055,1.132,ink,pl,[0,-d*.168,0],.017)
     box(d*.502,2.065,-1.692,.036,.028,1.004,orange,pl,[0,-d*.168,0],.012)
     box(d*.497,4.16,.852,.463,.16,1.578,steel,pl,null,.037)
     box(d*.517,4.151,-.218,.319,.096,.549,orange,pl,[-.18,0,0],.028)
     for(let j=0;j<9;j++)box(d*.49,4.25,.279+j*.139,.335,.039,.092,black,pl,null,.017)
     box(d*1.024,3.944,.208,.109,.107,2.11,orange,pl,null,.027)
     beam(b,d*.845,3.705,-1.363,d*1.014,2.073,-1.968,.039,orange)
     beam(b,d*.945,2.054,.02,d*.935,3.67,.02,.07,steel)
     for(let j=0;j<6;j++)box(d*.512,1.801,-2.47,.074,.069,.253,black,pl,[0,-d*.417,0],.019)
     // Trussed pylons, clipped forward canards and twin lift nacelles.
     for(const z of [-.88,1.23]){
       box(d*1.88,2.36,z,1.69,.31,.55,ink,pl,[0,d*.24,d*.12],.068)
       box(d*1.88,2.53,z,1.64,.12,.51,frost,pl,[0,d*.24,d*.12],.045)
     }
     const rotor=group(hull,3.23*d,2.68,.31)
     rotor.rotation.z=d*.095;rotor.rotation.x=-.14
     const ring=batch(rotor)
     const hoop=(r,t,c,y=0,a=0,arc=2*PI)=>ring.add(new T.TorusGeometry(r,t,8,56,arc),0,y,0,c,pl,[half,0,a])
     hoop(1.43,.178,ink);hoop(1.42,.103,frost,.136)
     hoop(1.464,.076,orange,-.115);hoop(1.58,.035,steel)
     for(let j=0;j<8;j++){
       const a=j*PI*.25
       hoop(1.539,.092,j%3===0?orange:frost,.064,a+.016,.734)
       ring.box(1.49*Math.cos(a),0,-1.49*Math.sin(a),.337,.395,.111,steel,pl,[0,a,0],.023)
       if(j%2===0)beam(ring,0,-.09,0,1.32*Math.cos(a),-.08,1.32*Math.sin(a),.058,gray)
     }
     ring.finish()
     const fan=group(rotor),f=batch(fan)
     rotors.push(fan)
     for(let k=0;k<14;k++){
       const a=k/14*2*PI
       f.box(.742*Math.cos(a),0,-.742*Math.sin(a),1.02,.038,.218,ink,pl,[.28,a-.16,0],.016)
       f.box(1.147*Math.cos(a),.018,-1.147*Math.sin(a),.068,.045,.19,orange,pl,[.28,a-.16,0])
     }
     f.rod([0,-.21,0],[0,.183,0],.344,steel,pl,.31,24)
     f.rod([0,.18,0],[0,.34,0],.31,orange,pl,.22,24)
     f.rod([0,.34,0],[0,.44,0],.223,ink,pl,.065,24)
     f.finish(false)
     box(d*1.53,3.42,1.67,.18,1.96,.84,ink,pl,[-.41,0,d*-.24],.067)
     box(d*1.76,4.219,1.33,.203,.33,.86,orange,pl,[-.41,0,d*-.24],.05)
     box(d*1.80,4.406,1.46,.16,.039,.472,light,flat)
     box(x,2.46,1.51,.32,2.42,2.44,ink,kit,null,.13)
     box(1.409*d,2.54,1.225,.095,1.952,1.525,frost,pl,null,.04)
     box(1.432*d,2.41,2.17,.156,2.19,.28,orange,pl,null,.054)
     box(.996*d,2.63,2.54,.33,2.276,.499,steel,pl,null,.072)
     box(d*1.103,2.61,2.794,.51,2.078,.217,ink,pl,null,.084)
     box(d*1.214,2.64,2.879,.273,1.98,.207,frost,pl,null,.064)
     for(let n=0;n<7;n++)box(d*1.178,1.79+n*.067,2.981,.187,.031,.019,black,pl,[0,0,-d*.153])
     box(d*.931,2.65,2.92,.118,1.571,.107,black,pl,null,.034)
     box(d*.931,2.62,2.979,.036,1.258,.016,aqua,flat)
     box(d*.99,2.34,.635,.069,2.06,.53,steel,pl,null,.023)
     box(d*.968,2.3,1.632,.095,2.12,1.43,ink,kit,null,.04)
     for(const h of [1.34,3.44])box(.903*d,h,1.45,.107,.075,2.13,light,flat)
     for(let j=0;j<8;j++)box(.83*d,1.207,.843+j*.232,.055,.012,.142,orange,pl)
     for(const z of [.872,1.998]){
       box(d*.897,1.48,z,.201,.57,.227,steel,pl,null,.045)
       box(d*.778,1.51,z,.047,.258,.207,ink,pl,null,.024)
     }
     box(.98*d,2.37,-.04,.106,2.52,.14,ink,pl,null,.032)
     beam(b,d*.825,3.77,-1.3,d*1.08,2.046,-1.985,.095,ink)
     beam(b,d*.845,3.77,-1.238,d*1.10,2.046,-1.905,.032,gray)
     beam(b,d*1.08,2.046,-1.985,d*.91,2.034,.34,.114,black)
     beam(b,d*.795,3.664,-1.22,d*1.102,3.67,.409,.094,steel)
     box(d*.998,3.26,.276,.268,.536,.202,frost,pl,[0,0,d*.26],.031)
     box(d*.92,3.18,.374,.082,.288,.026,aqua,flat,[0,0,d*.26])
     for(let i=0;i<6;i++)box(d*.56,4.067,-.1+i*.27,.415,.169,.156,ink,pl,[.25,0,0],.034)
     box(d*.74,1.84,-2.238,.366,.125,.248,black,pl,[0,-d*.51,0],.035)
     box(d*.74,1.84,-2.373,.328,.044,.135,light,flat,[0,-d*.51,0],.018)
   }
   box(0,2.058,-1.649,.803,.064,1.107,ink,pl,null,.026)
   box(0,2.103,-1.632,.632,.055,.822,steel,pl,null,.022)
   for(let i=0;i<7;i++)box(0,2.138,-1.901+i*.097,.517,.028,.06,black,pl,[.22,0,0],.008)
   box(0,1.83,-2.532,.976,.097,.071,black,pl,null,.029)
   box(0,1.83,-2.575,.734,.019,.02,aqua,flat)
   box(0,3.752,-1.364,1.537,.127,.17,ink,pl,null,.044)
   box(0,3.75,-1.457,.691,.027,.045,light,flat)
   box(0,4.147,.465,.315,.294,1.201,frost,pl,null,.062)
   box(0,4.269,.198,.267,.072,.548,black,pl,null,.036)
   box(0,4.304,.198,.193,.023,.302,orange,pl,null,.011)
   box(0,3.585,2.736,1.902,.228,.449,black,pl,null,.086)
   box(0,3.676,2.908,1.641,.175,.176,steel,pl,null,.05)
   for(let i=-3;i<=3;i++)box(i*.161,3.48,2.949,.13,.027,.017,light,flat)
   const pane=new T.Mesh(new T.PlaneGeometry(2.03,1.86),glass)
   pane.rotation.x=.377;pane.position.set(0,2.89,-1.65);pane.material.side=T.DoubleSide;hull.add(pane)
   // Exterior tinted visor. Separate outer and inner face finishes for legibility.
   const tint=new T.MeshStandardMaterial({color:0x103244,envMap,metalness:.58,roughness:.19,side:T.BackSide})
   const visor=new T.Mesh(pane.geometry,tint);visor.position.copy(pane.position);visor.position.z-=.016;visor.rotation.copy(pane.rotation);hull.add(visor)
   for(const d of sides){
     const flank=new T.Mesh(new T.PlaneGeometry(1.72,1.565),tint)
     flank.position.set(d*.981,2.891,-.688);flank.rotation.y=-d*half;hull.add(flank)
     stamp(hull,'VT  /  08',1.462*d,2.92,1.186,.98,.371,'#22313a','',[0,d*half,0])
   }
   stamp(hull,'KESTREL    /    VT – 08',0,3.677,3.001,1.064,.124)
   stamp(hull,'08',0,1.948,-2.598,.264,.18,'#192b39','',[0,PI,0])
   b.finish()
 }
 machine()

 const doors=sides.map(d=>{
   const o=group(hull),b=batch(o),x=.426*d
   b.box(x,2.355,2.69,.852,2.298,.174,ink,pl,null,.048)
   if(d<0)b.box(0,2.365,2.637,.096,2.231,.086,black,pl)
   b.box(x,2.371,2.761,.788,2.114,.077,steel,pl,null,.052)
   b.box(x,3.00,2.786,.733,.742,.068,frost,pl,null,.041)
   b.box(x,2.998,2.823,.636,.483,.052,ink,pl,null,.051)
   b.box(x,2.997,2.846,.581,.419,.033,0x0b2532,pl,null,.045)
   b.box(x,2.269,2.788,.729,.633,.083,gray,pl,null,.042)
   b.box(x,1.607,2.78,.712,.544,.106,ink,pl,null,.034)
   b.box(.057*d,2.399,2.835,.038,1.98,.022,orange,pl)
   b.box(x,1.924,2.845,.736,.102,.031,black,pl)
   for(let j=0;j<5;j++){
     b.box(x+(j-2)*.133,1.924,2.864,.06,.104,.018,orange,pl,[0,0,-d*.45])
     b.box(x,1.469+j*.066,2.842,.515,.036,.027,steel,pl,[.15,0,0])
   }
   for(const y of [1.416,2.096,2.581,3.28])for(const k of sides)
     b.rod([x+k*.313,y,2.823],[x+k*.313,y,2.853],.019,black,pl,.017,6)
   b.finish(false)
   if(d>0){
     stamp(o,'08',.438,2.386,2.839,.405,.323,'#1b2a36')
     stamp(o,'RESCUE   /   PULL',.44,2.116,2.837,.48,.079,'#ecf5f3','#23313b')
   }else stamp(o,'◀',-.537,2.31,2.838,.133,.114,'#182736')
   return o
 })
 const latch=group(doors[0],-.241,2.544,2.944),rail=group(hull,-.356,2.517,.898)
 for(const [i,o] of [latch,rail].entries()){
   const b=batch(o),h=i?.252:.171
   b.rod([0,-h,0],[0,h,0],.018,orange,pl,.021,16)
   for(const d of sides){
     b.rod([0,d*h,0],[0,d*h,-.146],.032,ink,pl)
     b.box(0,d*h,-.05,.096,.084,.165,steel,pl,null,.022)
     b.box(0,d*h,.037,.054,.013,.009,aqua,flat)
     b.rod([0,d*(h-.04),0],[0,d*(h-.025),0],.027,black,pl)
   }
   for(let j=-5;j<=5;j++)b.rod([0,j*.019,0],[0,j*.019+.003,0],.0215,ink,pl)
   if(!i)for(const d of sides)b.box(0,d*h,-.166,.071,.056,.196,black,pl,null,.017)
   if(i)b.box(0,0,-.167,.123,.681,.084,black,pl,null,.037)
   b.finish(false)
 }
 function consoleArt(){
   const b=batch(hull),box=b.box
   const base=group(hull,0,.994,0),ctrl=pilotControls(base)
   for(const {side:d,socket} of ctrl.sticks){
     const h=batch(socket)
     h.rod([0,-.152,0],[0,.049,0],.017,black,pl)
     for(let j=-3;j<4;j++)h.rod([0,j*.015,0],[0,j*.015+.003,0],.0176,steel,pl)
     h.rod([0,-.092,0],[0,-.063,0],.024,steel,pl,.018)
     h.box(0,.063,0,.063,.047,.065,ink,pl,null,.01)
     h.box(0,.082,0,.053,.016,.061,gray,pl,null,.006)
     h.rod([-d*.012,.069,.031],[-d*.012,.069,.038],.01,orange,pl)
     h.box(d*.013,.069,.034,.013,.006,.004,aqua,flat)
     h.finish(false)
     const x=d*.325
     for(let i=0;i<5;i++)b.rod([x,1.981+i*.014,.108],[x,1.995+i*.014,.108],.085-.012*i,i?black:gray,pl,.073-.012*i)
     box(x,1.91,.121,.201,.111,.365,steel,pl,null,.022)
     box(d*.358,1.893,.352,.191,.114,.244,ink,pl,null,.025)
     box(d*.358,1.957,.368,.18,.048,.231,black,pl,null,.015)
     box(d*.321,1.424,-.023,.176,.42,.32,ink,pl,null,.026)
     box(d*.407,1.571,.106,.141,.64,.542,ink,kit,null,.03)
     box(d*.737,1.392,.063,.192,.38,.407,ink,pl,null,.038)
     box(d*.712,1.759,.074,.337,.403,.677,steel,pl,null,.044)
     box(d*.721,1.984,.057,.305,.078,.606,black,pl,null,.018)
     for(let k=0;k<6;k++){
       for(let j=0;j<4;j++)box(d*(.622+j*.066),2.034,.3-k*.085,.048,.022,.052,(j+k)%9===0?orange:steel,pl,null,.006)
       box(d*.862,2.013,.3-k*.085,.008,.014,.031,k%4?aqua:orange,flat)
     }
     box(d*.644,2.023,-.431,.492,.286,.312,black,pl,[-.16,0,0],.044)
     box(d*.644,2.029,-.277,.435,.248,.053,steel,pl,[-.16,0,0],.022)
     for(const k of sides)box(d*.645+k*.212,2.024,-.236,.017,.144,.012,k>0?orange:aqua,flat,[-.16,0,0])
     const decalMap=paint(448,256,(g,w,h)=>{
       g.fillStyle='#071821';g.fillRect(0,0,w,h)
       g.fillStyle='#8fffee';g.font='bold 38px Barlow';g.fillText(d<0?'L   /   POWER':'R   /   VECTORS',22,51)
       g.strokeStyle='#9de3e7';g.lineWidth=6
       for(let i=0;i<3;i++){
         const x=i*136+85
         g.beginPath();g.arc(x,157,49,.78*PI,2.12*PI);g.stroke()
         g.fillStyle=i===0?'#ff7631':'white';g.fillText(['86','97','92'][i],x-17,166)
       }
     })
     decal(hull,decalMap,d*.644,2.028,-.244,.383,.206,[-.16,0,0],false)
   }
   box(0,1.592,-.534,1.82,.788,.613,ink,kit,null,.06)
   box(0,1.946,-.604,1.91,.251,.658,black,pl,null,.055)
   box(0,2.018,-.519,.779,.338,.452,ink,pl,[-.242,0,0],.044)
   box(0,2.006,-.311,.739,.296,.064,black,pl,[-.242,0,0],.021)
   box(0,2.17,-.32,.846,.069,.276,steel,pl,null,.021)
   box(0,2.186,-.278,.793,.054,.232,black,pl,null,.018)
   for(let j=-16;j<=16;j++)box(j*.021,2.183,-.158,.009,j%4?.009:.025,.006,j?aqua:orange,flat)
   for(let j=0;j<9;j++)box(0,1.425+j*.036,-.217,.692,.018,.048,steel,pl)
   box(0,3.537,-.624,1.44,.216,.521,black,pl,null,.07)
   box(0,3.466,-.39,.852,.151,.13,steel,pl,null,.022)
   for(let j=-7;j<=7;j++)box(.047*j,3.449,-.317,.034,.032,.026,j%4?ink:orange,pl)
   b.finish()
   const lcd=paint(640,224,()=>{})
   decal(hull,lcd,0,2.006,-.272,.652,.228,[-.242,0,0],false)
   const g=lcd.image.getContext('2d')
   let last
   function display(f){
     const speed=Math.round(Math.hypot(f.v,f.lateral)*3.6),height=f.y.toFixed(1)
     const id=[speed,height,f.count,!!trainer.board.driver,trainer.returning].join('-')
     if(id===last)return
     last=id
     g.fillStyle='#04131e';g.fillRect(0,0,640,224)
     g.fillStyle='#80fff0';g.font='bold 29px Barlow'
     g.fillText('VT–08      /      '+(trainer.board.driver?'MANUAL':trainer.returning?'AUTO RETURN':'STANDBY'),24,42)
     g.fillText('KM/H',112,123);g.fillText('M',350,123);g.fillText('GATES',528,44)
     g.font='bold 72px Barlow';g.fillStyle='white'
     g.fillText(String(speed).padStart(2,'0'),22,133);g.fillText(height,224,133);g.fillText(f.count+' / 3',486,133)
     for(let j=0;j<36;j++){g.fillStyle=j<speed*.72?'#ff8042':'#275061';g.fillRect(26+j*16.5,170,13,22)}
     lcd.needsUpdate=true
   }
   // Project flight instruments on the canopy. Redraw only on readout changes.
   const hud=paint(896,436,()=>{})
   const combiner=decal(hull,hud,0,2.602,-1.225,2.223,1.082,[0,0,0],false)
   const h=hud.image.getContext('2d')
   let lastRead
   function glassHUD(f){
     combiner.visible=!!trainer.board.driver
     if(!combiner.visible)return
     const k=Math.round(Math.hypot(f.v,f.lateral)*3.6),height=f.y.toFixed(1)
     const id=[k,height,f.count,Math.round(f.x*3)].join(':')
     if(lastRead===id)return
     lastRead=id
     h.clearRect(0,0,896,436)
     h.fillStyle='#041b2ebd';h.strokeStyle='#94fff1';h.lineWidth=3
     for(const d of sides){
       const x=448+237*d
       h.fillRect(x-58,266,116,61);h.fillStyle='#b9fffc'
       h.fillRect(x+56*d,267,3,59)
       h.textAlign='center';h.font='700 40px Barlow'
       h.fillText(d<0?String(k).padStart(2,'0'):height,x-18,311)
       h.font='700 21px Barlow';h.fillText(d<0?'KM/H':'M',x+31,309)
       for(let i=0;i<5;i++)h.fillRect(x-55*d,246-i*18,d*(i%2?11:21),3)
       h.fillStyle='#041b2ebd'
     }
     h.fillRect(275,37,346,44);h.fillStyle='#a6fdf0'
     for(let j=-9;j<=9;j++)h.fillRect(447+j*17,75,2,j%3?-9:-18)
     const dx=checkpoints[f.count]?.x||0
     h.fillStyle='#ff923e';h.fillRect(444+17*(dx-f.x),46,8,34)
     h.fillStyle='white';h.fillRect(444,35,8,11)
     hud.needsUpdate=true
   }
   return {ctrl,display,glassHUD}
 }
 const {ctrl,display,glassHUD}=consoleArt()
 const cushion=group(hull)
 {
   const b=batch(cushion)
   b.box(0,1.61,.517,.537,.192,.506,ink,pl,null,.053)
   b.box(0,1.69,.517,.481,.073,.461,black,kit,null,.031)
   b.rod([0,1.202,.517],[0,1.561,.517],.144,steel,pl)
   b.finish(false)
 }
 const gates=checkpoints.map(({x,d},i)=>{
   const root=group(outer,x,5.63,-d),b=batch(root)
   const lit=new T.MeshBasicMaterial({vertexColors:true})
   for(const s of sides){
     const x=s*5.49
     b.rod([x,-9,0],[x,-2.8,0],.431,ink,pl,.278)
     b.rod([x,-7.6,0],[x,-6.7,0],.53,orange,pl)
     for(let j=-4;j<=4;j++){
       const a=j*.229,r=5.87
       const place=(radius,w,h,l,c,m)=>b.box(s*radius*Math.cos(a),radius*Math.sin(a),0,w,h,l,c,m,[0,0,s*a],.035)
       place(r,.512,1.38,.64,ink,pl)
       place(r-.113,.439,1.173,.757,j%3?orange:frost,pl)
       place(r-.398,.131,1.218,.8,0xffffff,lit)
     }
     b.box(x*1.163,.38,0,1.21,1.76,.43,black,pl,null,.085)
     stamp(root,'0'+(i+1),x*1.163,.49,.224,1.083,1.26,'#faffff','',undefined,false)
     for(let j=0;j<3;j++)b.box(x*1.163,-.104-j*.117,.224,.91,.032,.017,0xffffff,lit)
   }
   b.finish(false)
   return lit
 })
 const beacon=group(outer)
 {
   const b=batch(beacon)
   for(const s of sides)for(let j=0;j<=13;j++){
     const x=s*(4.14+.73*Math.cos(j*.41)),z=-5-j*4
     b.rod([x,-2.7,z],[x,-1.75,z],.169,ink,pl,.13)
     b.rod([x,-1.759,z],[x,-1.54,z],.14,orange,pl)
     b.rod([x,-1.54,z],[x,-1.43,z],.145,aqua,flat)
   }
   b.finish(false)
 }
 const coverCam=new T.PerspectiveCamera(38,1,.054,425)
 let previousTime=0
 function renderCover(aspect){
   const c=coverCam,port=aspect<1
   c.clearViewOffset()
   c.position.set(-7.05,5.78,-10.31);c.lookAt(-.06,2.24,.4)
   c.aspect=aspect;c.fov=port?2*Math.atan(.51/aspect)*180/PI:Math.max(31,2*Math.atan(.694/aspect)*180/PI)
   c.setViewOffset(aspect*1000,1000,port?0:aspect*237,port?205:0,aspect*1000,1000)
   c.updateProjectionMatrix()
   renderer.clear();renderer.render(scene,c)
 }
 function sync(camera){
   const {board,f}=trainer,t=board.track?.tick||0,sit=board.track?.seat||0
   const dt=f.time-previousTime;previousTime=f.time
   wind(dt);lake(f.time)
   outer.rotation.set(0,f.yaw,f.bank,'YZX')
   outer.quaternion.invert()
   outer.position.set(-f.x,-f.y,-f.z).applyQuaternion(outer.quaternion)
   rotors.forEach((r,i)=>r.rotation.y=(i?1:-1)*f.angle)
   doors.forEach((o,i)=>o.position.x=(i?1:-1)*board.door*.877)
   latch.position.z=2.944+(board.track?.id==='hatch'?.042*smooth(51,69,t):0)
   gates.forEach((m,i)=>m.color.set(i<f.count?0x54d2c2:i===f.count?0xf9ffde:0xff8033))
   ctrl.drive(board.stick.right,board.stick.forward)
   cushion.position.y=-.634*(1-sit)
   display(f);glassHUD(f)
   if(!board.track)return null
   if(board.track.id==='hatch'){
     const grip=contactPose(camera,board.track,{
       left:{socket:latch,twist:rot(-.09,-.115,0),start:18,touch:49,open:76,clear:101}
     })
     grip.left.cradle=.72*smooth(22,45,t)*(1-smooth(74,103,t))
     return grip
   }
   const {left,right}=ctrl.hands
   const pose=contactPose(camera,board.track,{
     left:{...left,start:76,touch:111,open:244,clear:283},
     right:{...right,start:73,touch:106,open:244,clear:280}
   })
   if(t<86){
     const grip=contactPose(camera,board.track,{left:{socket:rail,start:17,touch:44,open:58,clear:84}})
     pose.left=blendTarget(grip.left,pose.left,smooth(69,86,t))
     pose.left.cradle=.64*smooth(20,42,t)*(1-smooth(55,80,t))
   }
   return pose
 }
 return {scene,outer,renderCover,sync,latch,rail,ctrl}
}
