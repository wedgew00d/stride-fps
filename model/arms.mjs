import * as T from 'three'
import {node,batch,V,D,print} from './shapes.mjs'
import {solveArm,linkFrame} from './ik.mjs'
import {createHand} from './hand.mjs'
const {sin,cos,pow}=Math
function cloth(b,upper,s){
 const rings=[],N=upper?66:58
 for(let j=0;j<=N;j++){
   const u=j/N,z=upper?-31+u*347:-17+u*268
   const bulk=upper?57+11*sin(u*4.18+.24)-24*pow(1-u,19)-8*pow(u,7):51+9.7*sin(u*4.04+.15)-11*u-11*pow(1-u,16)
   const rr=bulk*(1+.036*sin(8*u))
   rings.push([z,rr*.92,rr,2*s*sin(u*4),upper?-4*sin(u*3):3*sin(u*6),.96-.26*pow(u,8),.95])
 }
 b.loft(rings,'fabric',40,(a,z)=>{
   const v=z+13*sin(a*2+z*.047)+9*cos(a-z*.048)
   const t=(.37+.63*(upper?z/320:1-z/310))
   const crease=.05*sin(a*3-z*.028)-t*(.084*pow(.5+.5*cos(v*.19),5)+.09*pow(.5+.5*cos(v*.092+2.7),10))+.025*sin(.178*z-a*3)
   return [1+crease,3*sin(3*a+z*.083),Math.min(1,.96+1.65*crease)]
 })
}
function cuff(b,n,r,w,m,shrink=0){
 b.loft([[n,r-2,r+1,0,0,.58],[n+1.6,r,r+3],[n+3,r+.35,r+3.35],[n+w-2,r-shrink,r+3-shrink],[n+w,r-2-shrink,r+1-shrink,0,0,.69]],m,32)
}
function shell(b,s,profile,r,width,m,center=0){
 b.side(r*s,profile.map(([z,y])=>[-z,y+center]),width,m,1.35)
}
function sleeve(upper,fore,wrist,surface,s){
 let b=batch(upper,surface,'Flight sleeve / upper')
 cloth(b,true,s)
 cuff(b,69,65,34,'band');cuff(b,73,65.7,5,'rubber');cuff(b,93,65,5,'knit')
 b.box(s*63,0,-87,10,42,48,'rubber',4)
 b.box(s*69,0,-87,5,33,34,'plate',2)
 for(let k=-1;k<2;k++)b.box(s*72,0,-87+k*8,1.5,23,3,k?'thread':'accent',.6,[.24,0,0])
 shell(b,s,[[119,-33],[125,34],[177,42],[218,18],[216,-26],[185,-41]],53,15,'leather')
 shell(b,s,[[127,-30],[131,31],[170,35],[194,19],[200,-24],[167,-35]],61,6,'knit')
 for(const edge of [-1,1]){
   b.seam([[s*60,edge*33,-120],[s*63,edge*37,-157],[s*60,edge*34,-187],[s*57,edge*21,-209]],1.25,'rubber')
   for(let j=0;j<12;j++)b.rod([s*64,edge*27,-136-j*4],[s*64,edge*27,-138-j*4],.5,'thread',.5,5)
 }
 b.box(65*s,0,-161,6,53,35,'seal',2.5)
 print(upper,[68.5*s,0,-161],30,42,[0,s*Math.PI/2,0],(g,w,h)=>{
   g.fillStyle='#d8d3bf';g.font='bold 502px Barlow, sans-serif';g.fillText(s>0?'17':'04',22,h*.44,460)
   g.fillStyle='#e96a32';g.fillRect(18,h*.84,470,45)
 })
 cuff(b,248,48.5,17,'band',1)
 b.oval(0,0,-302,47,50,52,'knit')
 b.oval(23*s,-8,-302,32,50,59,'rubber')
 b.oval(35*s,-8,-303,25,46,53,'coal')
 b.oval(43*s,-10,-301,19,38,45,'plate')
 for(let i=-1;i<=1;i++)b.box(s*62,-10,-301+i*12,3,45,5,'seal',1,[.24,0,0])
 b.finish()
 b=batch(fore,surface,'Flight sleeve / lower')
 cloth(b,false,s)
 cuff(b,43,56,24,'band');cuff(b,46,57,3.8,'rubber');cuff(b,60,56,4,'knit')
 cuff(b,154,48.5,23,'band',4);cuff(b,156,49,5,'rubber',1);cuff(b,170,46,3,'knit')
 // Long segmented impact guard, floating over the sleeve with a soft gasket.
 const p=[[52,-30],[59,33],[93,42],[148,31],[180,17],[181,-20],[143,-34],[82,-38]]
 shell(b,s,p,44,14,'seal')
 shell(b,s,[[54,-26],[62,30],[90,38],[147,27],[175,15],[174,-17],[145,-31],[85,-35]],51,9,'coal')
 shell(b,s,[[61,-22],[65,24],[90,32],[128,24],[141,10],[133,-21],[86,-29]],55,7,'plate')
 shell(b,s,[[69,-14],[75,17],[92,21],[119,15],[129,6],[122,-14],[88,-18]],58,2,'rubber')
 for(let i=0;i<4;i++)b.box(60*s,0,-85-9*i,2,27-2*i,4,'seal',.9,[.28,0,0])
 shell(b,s,[[144,-21],[154,16],[164,10],[153,-20]],56,2.5,'accent')
 for(const [z,y] of [[69,-22],[80,25],[158,-13]]){
   b.rod([s*54,y,-z],[s*60,y,-z],3.4,'titan',3,8)
   b.rod([s*60,y,-z],[s*60.3,y,-z],1.6,'void',1.6,6)
 }
 b.seam([[-12*s,52,-9],[-8*s,57,-52],[-5*s,58,-95],[-6*s,46,-157],[-5*s,38,-210]],1.65,'knit')
 // Sewn-in reinforcement running up the inner face. Shallow darts break the roll of the sleeve.
 for(const r of [-1,1]){
   const line=[[-s*33,41*r,-68],[-s*36,43*r,-83],[-s*34,42*r,-105],[-s*31,38*r,-126],[-s*29,35*r,-154]]
   b.seam(line,1.35,'rubber')
   for(let i=0;i<14;i++){
     const x=-s*(35-i*.45),y=r*(43-i*.49),z=-82-5*i
     b.rod([x,y,z],[x,y,z-2.8],.56,'thread',.56,5)
   }
 }
 for(let j=0;j<5;j++)b.box(-s*14,49, -157-j*3,11,2.1,1.8,j===0?'accent':'plate',.55,[-.18,-.24,.35*s])
 cuff(b,183,43,15,'knit',2);cuff(b,195,41,17,'rubber',2)
 cuff(b,208,39,28,'band',4);cuff(b,210,40,6,'accent',1)
 cuff(b,221,38,8,'rubber',1);cuff(b,231,36,10,'knit',2)
 b.oval(0,0,-245,33,35,35,'band')
 b.finish()
 b=batch(wrist,surface,'Pressure seal / twist')
 cuff(b,-49,38,24,'rubber',3)
 cuff(b,-45,39,8,'knit',1)
 cuff(b,-35,38,4,'plate',1)
 b.box(s*37,0,37,8,41,27,'coal',2)
 b.box(s*42,0,37,4,30,18,'seal',1.7)
 b.box(s*44,4,37,2,16,4,'accent',.7)
 b.finish()
}
export function createArm(parent,surface,side,handFactory=createHand){
 const s=side,root=node(parent,s>0?'Right':'Left')
 const upper=node(root,'Shoulder'),fore=node(root,'Elbow'),twist=node(root,'Pronation')
 const hand=handFactory(root,surface,s)
 sleeve(upper,fore,twist,surface,s)
 const shoulder=V(s*.182,-.175,s<0?.085:.122),pole=V(.47*s,-1,.22)
 const fk=[V(.28*s,-.95,-.22),V(-.16*s,.23,-.96)]
 const api={root,upper,fore,twist,hand,shoulder,pole,fk,side,weight:1,roll:0,
 solve(target,options={}){
   const origin=(options.shoulder||shoulder).clone()
   const facing=V(0,0,-1).applyQuaternion(target.rot)
   const axis=target.pos.clone().sub(origin).normalize()
   const elbow=(options.pole||pole).clone()
   const across=facing.clone().addScaledVector(axis,-facing.dot(axis))
   // Bias the bend plane toward wrist alignment. Retain an outward, ventral elbow pole.
   elbow.addScaledVector(across,-1.32)
   // Project onto an outward half-plane. The down direction alone is ambiguous above the head.
   const lateral=V(s,0,0).addScaledVector(axis,-s*axis.x).normalize()
   const down=V().crossVectors(axis,lateral).multiplyScalar(s)
   const elevation=Math.max(0,axis.y)
   const fan=Math.max(.42+.67*elevation,elbow.dot(lateral))
   const inclination=elbow.dot(down)*(1-.81*elevation*elevation)
   elbow.copy(lateral).multiplyScalar(fan).addScaledVector(down,inclination)
   const k=solveArm(origin,target.pos,elbow,{fk:options.fk||fk,weight:options.weight??api.weight,prior:api.state?.bend,reach:options.reach??.098})
   const hint=V(1,0,0).applyQuaternion(target.rot)
   linkFrame(upper,k.shoulder,k.elbow,V(1,0,0))
   linkFrame(fore,k.elbow,k.wrist,V(1,0,0).lerp(hint,.40))
   fore.rotateZ(api.roll)
   linkFrame(twist,k.wrist,k.wrist.clone().add(k.wrist.clone().sub(k.elbow)),hint)
   twist.rotateZ(api.roll*.47)
   hand.root.position.copy(k.wrist);hand.root.quaternion.copy(target.rot)
   hand.pose(target.pose,options.offsets)
   api.state=k;return k
 }}
 return api
}
export function createArms(parent,surface,handFactory){
 const root=node(parent,'Flight suit / AX-04')
 return {root,left:createArm(root,surface,-1,handFactory),right:createArm(root,surface,1,handFactory)}
}
