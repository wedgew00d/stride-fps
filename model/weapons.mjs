// STRIDE v0.4.4 • C-T DROP   /   SR-17 & VX-9 AURORA
import * as T from 'three'
import {node,batch,print} from './shapes.mjs'
import sr from './ct-sr.mjs'
import vx from './ct-vx.mjs'
import {piece} from './packed.mjs'

function display(parent,pistol){
 const label=print(parent,pistol?[0,11,46.96]:[3,49.8,7.28],pistol?24:20,pistol?13:10.5,[0,0,0],()=>{})
 let prior
 if(label)label.obj.name='AURORA / live counter'
 return n=>{
   if(!label||n===prior)return
   const g=label.ctx,h=g.canvas.height;prior=n
   g.clearRect(0,0,512,h)
   g.fillStyle=n<(pistol?4:7)?'#ff7942':'#affff7'
   g.shadowColor=g.fillStyle;g.shadowBlur=10
   g.font='italic bold '+Math.round(h*1.12)+'px Barlow, sans-serif'
   g.textAlign='center'
   g.fillText(String(n).padStart(2,'0'),256,h*.555,451)
   label.tex.needsUpdate=true
 }
}
function optics(root){
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
   uniforms:{ads:{value:0}},
   vertexShader:`varying vec2 pt; varying vec3 view;
   void main(){pt=(position.xy-vec2(0.,.0848))/vec2(.0228,.0205);vec4 v=modelViewMatrix*vec4(position,1.);
    view=normalize((vec4(-v.xyz,0.)*modelViewMatrix).xyz);gl_Position=projectionMatrix*v;}`,
   fragmentShader:`varying vec2 pt; varying vec3 view;uniform float ads;
   void main(){
    vec2 p=pt+view.xy*.59;
    float f=smoothstep(.56,1.18,length(pt*.87));
    float sheen=exp(-4.*pow(abs(p.x+p.y*.46+.38),2.));
    vec3 col=mix(vec3(.004,.011,.018),vec3(.033,.145,.17),sheen*.62+.17*p.y);
    float pane=1.-smoothstep(-.54,-.50,-p.y+.26*p.x);
    col=col*vec3(.84,.85,.90)+pane*vec3(.012,.027,.033);
    col+=vec3(.07,.13,.15)*.15*exp(-180.*pow(abs(p.x-.48*p.y+.79),2.));
    float sky=smoothstep(.11,.14,p.y+p.x*.16);
    col+=vec3(.010,.023,.026)*sky*sheen;
    float coating=exp(-13.*abs(length(pt+vec2(.025,.055))-.94));
    col+=vec3(.008,.027,.042)*coating;
    col*=1.-f*.77;
    gl_FragColor=vec4(col,mix(.89+f*.10,.047+.13*f,ads));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`})
 const lens=piece(sr,'lens',root,mat,'OS-03 / coated optic')
 lens.position.z=.017;return lens
}
function aurora(parent,surface,pistol){
 const data=pistol?vx:sr,root=node(parent,pistol?'VX-9':'SR-17')
 const main=node(root,'Primary seat',0,pistol?-69:-87,pistol?2:5)
 main.rotation.x=pistol?-.21:-.16
 const front=node(root,'Support seat',pistol?0:-68,pistol?-69:-51,pistol?0:-253)
 front.rotation.x=pistol?-.21:0
 const well=node(root,'Magazine well',0,pistol?-68:-71,pistol?0:-118)
 well.rotation.x=pistol?-.21:.093
 const mag=node(root,'Magazine')
 const magSeat=node(mag,'Load socket',0,pistol?-78:-61,pistol?0:-8)
 const action=node(root,pistol?'Slide':'Charging handle')
 const sight=node(root,'Sight line',0,pistol?40:84.8,pistol?-5:-34)
 const muzzle=node(root,'Muzzle',0,pistol?9:0,pistol?-193:-511)
 const port=node(root,'Ejection port',pistol?14:32,pistol?13:22,pistol?-76:-78)
 const trigger=node(root,'Trigger',0,pistol?-18:-38,pistol?-49:-39)
 const body=piece(data,'base',root,surface,root.name+' / C-T')
 piece(data,'action',action,surface,'AURORA / action')
 // Store attachment space in the mesh. Parents retain the animation contract of the existing Kit.
 const moving=piece(data,'mag',mag,surface,'AURORA / pack')
 moving.quaternion.copy(well.quaternion).invert()
 moving.position.copy(well.position).negate().applyQuaternion(moving.quaternion)
 piece(data,'trigger',trigger,surface,'AURORA / trigger').position.copy(trigger.position).negate()
 if(pistol){
   const carrier=batch(mag,surface,'VX-9 / insert')
   carrier.box(0,-20,0,22,65,34,'gun',2.2)
   for(let j=0;j<4;j++)carrier.box(-11,-8*j+3,0,1.6,2,18,'seal',.7)
   carrier.box(0,9,0,20,4,29,'seal',1)
   carrier.finish()
 }
 // Interchange two inserts at the belt. Both shells reuse the same buffers.
 const used=node(mag,'Outgoing / A')
 for(const c of [...mag.children])if(c!==magSeat&&c!==used)used.add(c)
 const fresh=used.clone();mag.add(fresh);fresh.name='Incoming / B';fresh.visible=false
 for(const [i,part] of [used,fresh].entries()){
   const b=batch(part,surface,'AURORA / witness marks')
   const x=pistol?11.27:19.7,y=pistol?-12:11
   for(const j of [-1,1]){
     for(let k=0;k<=i;k++)b.box(j*x,y+k*4,pistol?-.5:-7,.74,2.31,pistol?21:30,i?'wireBlue':'accent',.31)
   }
   // Top of the pack is exposed during the return stroke.
   if(pistol){
     b.box(0,9.8,-1,18,6,27,'oxide',1.4)
     b.box(0,12.7,-1,8,1.9,25,i?'bronze':'coal',.83)
     for(const x of [-9,9])b.box(x,8.6,4,2.7,10,17,'gun',1)
     for(const x of [-11.24,11.24])b.box(x,-35,-4,1.9,20,4,'coal',.62)
   }else{
     for(const x of [-19.76,19.76]){
       b.box(x,21,-6,1.42,4,36,'gun',.52)
       b.box(x,6,-6,1.06,1.8,34,'seal',.52)
     }
     b.box(0,31,-6,29,6,49,'oxide',1.85)
     b.box(-4,35,-6,8,3,42,i?'bronze':'coal',1.2)
   }
   b.finish()
 }
 const exchange=isFresh=>{used.visible=!isFresh;fresh.visible=isFresh}
 const lens=pistol?null:optics(root)
 const readout=display(pistol?action:root,pistol)
 return {root,body,mag,well,magSeat,action,main,front,trigger,muzzle,port,sight,pistol,lens,readout,exchange,used,fresh,style:'C-T'}
}
export const createRifle=(parent,surface)=>aurora(parent,surface,false)
export const createPistol=(parent,surface)=>aurora(parent,surface,true)
export function createSticks(parent,surface){
 return [-1,1].map(s=>{
  const root=node(parent,'Flight control',s*162,-119,-465),b=batch(root,surface)
  b.rod([0,-103,0],[0,48,0],17,'rubber',16,24)
  for(let i=0;i<5;i++)b.rod([0,-95+i*7,0],[0,-90+i*7,0],37-i*4,'coal',34-i*4,18)
  b.box(0,48,0,50,38,53,'oxide',6,[-.18,0,0])
  b.box(0,63,0,43,9,45,'shell',3,[-.18,0,0])
  b.rod([0,65,2],[0,72,2],10,'accent',9,16);b.box(0,56,27,22,3,3,'light',.75)
  b.finish();root.rotation.x=-.13;return root
 })
}
