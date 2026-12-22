// STRIDE v0.5.1 • AX-04 support sleeve, in the existing elbow frame (mm).
import * as T from 'three'
import {batch,D} from './shapes.mjs'
const {sin,cos,PI}=Math
const fabric=[0x242d40,.78,.02,0,1]
const insert=[0x435063,.48,.37,0,0,.23]
const trim=[0x22767c,.48,.27]
const alloy=[0x9ca4a8,.39,.62,0,0,.26]
// The packed garment is asymmetric: the centre of the roll sits 22 mm above the joint.
// Profiles are distance from hinge, X and Y radii, centre Y. Return the lip inside the sleeve.
const rings=[
 [-28,31,34,5],[-23,42,45,8],[-16,52,55,13],[-9,59,61,19],
 [-4,61,64,22],[5,64,67,22],[14,64.5,68,22],[20,63,66,21],
 [25,62,64,18],[29,60,61,16],[33,58,57,14],[38,53,52,12]
]
function polar(a,z,offset){
 let i=1
 while(i<rings.length-1&&z>rings[i][0])i++
 const [d,x,y,c]=rings[i-1],[end,X,Y,C]=rings[i],t=(z-d)/(end-d)
 return [(x+(X-x)*t+offset)*cos(a),c+(C-c)*t+(y+(Y-y)*t+offset)*sin(a),-z]
}
// A rounded strip whose ends taper along the circumference. The bevel is modelled and occluded.
function strip(b,m,a0,a1,left,right,base,h,steps=20,flare=0){
 const pos=[],idx=[],uv=[],ao=[]
 const bevel=[[0,-.26,.46],[.056,.42,.81],[.15,.94,1],[.39,1,1],[.7,.985,1],[.88,.91,.97],[.968,.35,.74],[1,-.24,.5]]
 const n=bevel.length
 for(let i=0;i<=steps;i++){
   const u=i/steps,edge=Math.min(1,i,steps-i)
   const a=T.MathUtils.lerp(a0,a1,u)*D
   for(let j=0;j<n;j++){
     const [v,level,light]=bevel[j],d=T.MathUtils.lerp(left(u),right(u),v)
     const z=d+flare*sin(u*PI)
     pos.push(...polar(a,z,base+h*(level*edge-.12*(1-edge))))
     ao.push(light*(.65+.35*edge));uv.push(a*1.25,z/52)
     const k=i*n+j
     if(i&&j)idx.push(k-n-1,k-n,k-1,k-1,k-n,k)
   }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('mapping',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('shade',new T.Float32BufferAttribute(ao,1))
 g.setIndex(idx);g.computeVertexNormals()
 b.add(g,0,0,0,m,null,1,.56)
}
export function elbowGuard(parent,surface){
 const b=batch(parent,surface,'ORBIT • support gusset')
 b.loft(rings.map(([d,x,y,c],i)=>[d,x,y,0,c,i===0||i===rings.length-1?.4:.86,1]),
   fabric,56,(a,z)=>[1+.006*sin(a*4+z*.18),.48*cos(3*a),1])
 // Two flexible channels, a bound edge and a topstitched hem.
 for(const d of [-8,1,27]){
   const line=Array.from({length:56},(_,i)=>polar(i*PI/28,d,.15))
   b.seam(line,d===27?1.22:1.42,d===27?'leather':'rubber',true,64)
 }
 for(let i=0;i<72;i++){
    const a=i*PI/36
    b.rod(polar(a,24.35,.27),polar(a+.045,24.35,.27),.36,'thread',.36,5)
 }
 for(const axis of [0,180]){
   // Dorsal and lateral guards are separate, leaving the inside of the elbow soft.
   const from=axis-34,to=axis+61
   const lo=u=>3.3-17*sin(u*PI)**.76+u*3
   const hi=u=>19+3*sin(u*PI)+u
   strip(b,'seal',from,to,lo,hi,-.46,3.2,34)
   strip(b,'coal',from+2,to-2,u=>lo(u)+1,u=>hi(u)-1,1.45,3.35,32)
   strip(b,insert,from+6,to-7,u=>lo(u)+4,u=>hi(u)-4,4,1.7,25)
   // Inlaid rail leading to the teal piping on the long forearm guard.
   strip(b,'oxide',axis+2,axis+47,()=>9,()=>16.2,5.16,1.42,16,-2.5)
   strip(b,trim,axis+4,axis+45,()=>11,()=>13.1,6.42,.66,15,-2.5)
   strip(b,alloy,axis-24,axis+15,u=>5-12*u,u=>13-15*u,5,1.8,16,-1)
   for(let k=0;k<3;k++)strip(b,'rubber',axis+14+k*9,axis+18+k*9,
      u=>-7+5*u+k*2,u=>4+2*u+k,5.47,1.6,4)
 }
 return b.finish()
}

// A low-profile cup follows the upper arm. Its overhanging edge runs over the flexible sleeve.
export function elbowCup(parent,surface){
 const b=batch(parent,surface,'ORBIT • elbow cup')
 // Local -Z points to the outside of the left arm. Keep a convex flexible skirt at the hinge.
 b.loft([[2,39,38,0,0,.62],[17,54,49],[23,54.6,49.6],[30,53,48,0,0,1,.84],
   [39,50,46,0,0,1,.77],[44,46,42,0,0,.72,.74],[46,43,40,0,0,.4,.7]],'grip',40)
 b.loft([[32,51,46,0,0,.5,.76],[37,52,47,0,0,.9,.72],[40,51,46,0,-1,1,.71],
   [49,46,41,-1,-1,.88,.68],[51,42,38,-1,-1,.64,.68]],'rubber',40)
 const plate=[[-40,-20],[-31,-33],[12,-35],[32,-25],[37,-12],[37,18],[27,31],[-25,33],[-40,22]]
 b.face(-51,plate,7,'oxide',2)
 b.face(-55,plate.map(([x,y])=>[.945*x,.93*y]),4,'shell',1.7)
 b.face(-57,[[-34,17],[-34,-13],[-26,-26],[7,-28],[26,-17],[28,11],[16,24],[-23,27]],5,'coal',1.5)
 b.face(-60,[[-30,12],[-30,-10],[-23,-19],[3,-22],[21,-12],[22,9],[12,20],[-20,20]],4,'leather',1.4)
 for(let i=-1;i<=1;i++){
   b.box(i*10-4,0,-62,6,30-5*Math.abs(i),3,'seal',1.2,[0,0,-.24])
   b.box(i*10-4,0,-63.3,3,26-5*Math.abs(i),1.75,'plate',.75,[0,0,-.24])
 }
 b.face(-58,[[-25,30],[10,28],[24,17],[22,25],[13,30]],2,alloy,.68)
 b.box(-15,-29.5,-57.5,16,2.3,2,'accent',.78,[0,0,-.06])
 for(const [x,y] of [[-33,21],[-33,-20],[30,-17],[29,17]]){
   b.rod([x,y,-56.7],[x,y,-58.1],2.85,'void',2.85,12)
   b.rod([x,y,-58],[x,y,-58.7],2.3,'titan',2.1,12)
   b.rod([x,y,-58.6],[x,y,-58.85],1.12,'seal',1.12,6)
 }
 const cup=b.finish()
 cup.position.set(0,-.008,-.302)
 cup.rotation.set(-.08,Math.PI/2,0)
 return cup
}
