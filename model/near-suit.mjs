// STRIDE v0.8.0 | ORBIT • close-range textile panels and harness hardware.
// All pieces in millimetres, bound to the original hip, thigh, patella and ankle frames.
import * as T from 'three'
import {batch,node} from './shapes.mjs'
const {sin,cos,PI,pow}=Math
export const cordura=[0x1e2637,.79,.012,.21,1],web=[0x202228,.82,.017,.29,1],inlay=[0x222832,.48,.36,.42,0,.55]
const stitch=[0x786e5e,.84,0],rail=[0x9c9b93,.33,.76,.42,0,.48],liner=[0x12161e,.81,.03,.29,1]
const cyan=[0x447d86,.42,.3],black=[0x101319,.72,.07]
function tack(b,a,c,n,r=.55,mat=stitch){
  const at=t=>a.map((v,i)=>v+(c[i]-v)*t)
  for(let j=0;j<n;j++)b.rod(at(j/n),at((j+.62)/n),r,mat,r,4)
}
function loop(b,x,y,z,w,h,g){
  const l=w/2,t=h/2
  b.box(x,y,z+4,w+4,h+4,7,black,4)
  b.box(x,y,z,w,h,7,rail,3)
  b.box(x,y,z-4,w-g*2,h-g*1.7,5,'void',2)
  for(const d of [-1,1]){
    b.box(x+l*d-d*g*.5,y,z-2,g,h-4,5,'titan',2)
    b.box(x,y+t*d-d*g*.5,z-3,w-5,g*.65,4,rail,1.5)
  }
}
function tape(b,x,y,z,w,h){
  b.box(x,y,z,w,h,8,web,2)
  for(const d of [-1,1]){
    b.box(x+d*(w/2-1.3),y,z-4,2.2,h-1,1.3,'seal',.5)
    tack(b,[x+d*(w/2-4),y-h/2+2,z-4.4],[x+d*(w/2-4),y+h/2-1,z-4.4],Math.round(h/5.2),.48)
  }
}
// The horizontal waist belt and two return straps are stitched through the chest facing.
// An open-sided quick release buckle, webbing roller, pivot caps and pull tab.
export function harness(parent,s){
  const mount=node(parent,'Harness • AX-04',0,264,-109)
  mount.rotation.x=1.178
  const b=batch(mount,s,'Lock and load paths')
  // Curved load-bearing fabric. The padded webbings are sewn to this shell.
  b.box(0,91,36,315,303,55,cordura,19)
  for(const d of [-1,1]){
    b.box(d*137,119,22,66,234,39,cordura,14,[-.05,0,-d*.11])
    b.box(d*122,121,7,25,229,17,'knit',7,[0,0,-d*.042])
    b.box(d*137,114,-1,3.5,223,3,cyan,1,[0,0,-d*.067])
    b.box(d*89,151,-9,66,253,19,liner,6)
    b.box(d*81,129,-13,74,219,15,web,6)
    b.box(d*58,105,-10,9,206,13,'knit',4)
    b.box(d*50,107,-14,2.5,202,6,'leather',1)
    tape(b,d*89,187,-22,47,154)
  }
  b.box(0,113,3,111,267,19,cordura,6)
  for(const d of [-1,1]){
    b.seam([[d*126,-19,3],[d*130,35,-1],[d*147,110,-1],[d*155,146,-1]],2.1,cyan)
    tack(b,[d*54,6,-5],[d*54,137,-5],23,.55)
    b.box(d*52,72,-4,3.4,131,2,'seal',.7)
  }
  b.box(0,0,0,310,60,17,black,6)
  b.box(0,-1,-7,307,51,11,web,3)
  for(const d of [-1,1]){
    tack(b,[-146,20*d,-13],[146,20*d,-13],57,.55)
    const x=d*89
    loop(b,x,-2,-17,69,40,8)
    tape(b,x,70,-23,47,152)
    b.box(x,2,-29,49,16,6,web,2)
    b.box(x,10,-30,46,2.5,3,liner,1)
    b.box(x,61,-27,46,40,3,web,1)
    for(const a of [-1,1]){
      tack(b,[x+a*19,44,-29.3],[x-a*19,77,-29.3],10,.64)
      tack(b,[x-19,60+17*a,-29.3],[x+19,60+17*a,-29.3],8,.58)
    }
    b.box(d*44,0,-16,27,42,14,'oxide',4)
    const wing=[[16,-24],[36,-24],[40,-20],[53,-18],[53,-12],[37,-10],[37,10],[53,14],[53,21],[32,27],[19,24],[16,13]]
    b.face(-21,wing.map(([x,y])=>[d*x,y]),9,rail,2)
    b.face(-26,[[20,-20],[31,-20],[32,12],[46,18],[32,20],[20,14]].map(([x,y])=>[x*d,y]),5,inlay,1)
  }
  b.face(-24,[[-14,-33],[14,-33],[17,-30],[17,-5],[22,1],[22,11],[12,19],[-12,19],[-22,11],[-22,1],[-17,-5],[-17,-30]],14,inlay,2.3)
  b.box(0,-12,-31,32,32,3,black,1.3)
  b.box(0,-15,-33,29,24,2,inlay,1)
  b.seam([[-7,-18,-34.6],[0,-13,-34.6],[7,-18,-34.6]],.67,stitch)
  for(const d of [-1,1]){
    b.rod([d*16,8,-31],[d*16,8,-34],3.5,'void',3.5,10)
    b.rod([d*16,8,-34],[d*16,8,-35],2.1,rail,2.1,6)
  }
  b.box(0,10,-33,26,12,6,rail,2)
  b.box(0,12,-36,22,10,6,black,2)
  b.box(0,28,-35,16,35,4,'accent',1,[-.18,0,0])
  b.box(0,43,-33,16,5,4,'accent',1)
  for(let i=0;i<7;i++)b.box(0,17+3.2*i,-39.3+.58*i,14,.74,.68,i===5?stitch:[0xb13d11,.68,.04])
  // Form the padded belt around the chest once, including the webs and keepers.
  const mesh=b.finish(),attrs=mesh.geometry.attributes
  const {position:q,normal:n,wear,finish}=attrs
  for(let i=0;i<q.count;i++){
    const x=q.getX(i),y=q.getY(i),z=q.getZ(i)
    const f=Math.max(y-.018,0),h=x*x/.0256
    q.setXYZ(i,x*(1+f*.92),y+.012*h,z+.044*h-.015*Math.sin(f*11))
    const ny=n.getY(i),nz=n.getZ(i)
    n.setXYZ(i,n.getX(i)-x*(.938*ny+3.44*nz),ny+.15*nz*Math.cos(f*11),nz)
    const cloth=finish.getW(i)>.5
    if(cloth&&z>-.021){
      const gap=Math.min(Math.abs(Math.abs(x)-.09)-.022,Math.abs(y)-.022)
      const ao=.51+.49*T.MathUtils.smoothstep(gap,-.008,.019)
      wear.setY(i,wear.getY(i)*ao)
    }
  }
  mesh.geometry.normalizeNormals();mesh.geometry.computeBoundingSphere()
}
// A continuous custom surface. Independent diagonal folds terminate against the band.
// At grazing angles the shadows and the stitched seam must move with the underlying fold.
export function trousers(b,d){
  const p=[],uv=[],idx=[],sh=[],n=42,rows=77
  function point(a,t,offset=0){
    const x=sin(a),z=-cos(a),h=t*458
    const band=Math.exp(-pow((h-251-13*x*d)/24,4))
    const f=99-34*t+8*sin(PI*t)-14*pow(1-t,6)-5*pow(t,6)
    const phase=.094*h+1.53*sin(2*a+.025*h)+.25*sin(.076*h+3*a)+d*.52*cos(.043*h+3*a)
    const pocket=Math.exp(-pow((t-.79)/.14,2))
    const fold=(1-.99*band)*(.93+.57*pocket)*(.73+.26*cos(a*3))
    const ridge=pow(.5+.5*cos(phase),3)
    const crease=pow(.5+.5*cos(phase-.94),6)
    const r=(f-3*band+fold*(10*ridge-11*crease+2.9*sin(1.63*phase+2*a)+2*cos(6*a+.02*h)))+offset
    const ao=(.96-.36*pow(t,5)-fold*(.48*crease-.089*ridge))*(1-.57*band)*(1-.35*Math.exp(-pow((t-.82)/.084,2)))
    return [4*d+x*r,20-h,z*(r+9)+6-11*sin(PI*t),ao]
  }
  for(let j=0;j<=rows;j++)for(let k=0;k<=n;k++){
    const a=k*2*PI/n,t=j/rows
    const [x,y,z,q]=point(a,t)
    p.push(x,y,z);sh.push(q)
    uv.push(8*k/n,6*t)
    if(j&&k<n){
      const i=(j-1)*(n+1)+k
      idx.push(i,i+1,i+n+1,i+1,i+n+2,i+n+1)
    }
  }
  const g=new T.BufferGeometry()
  for(const [name,array,k] of [['position',p,3],['mapping',uv,2],['shade',sh,1]])g.setAttribute(name,new T.Float32BufferAttribute(array,k))
  g.setIndex(idx);g.computeVertexNormals()
  const normal=g.attributes.normal
  for(let j=0;j<=rows;j++){
    const i=j*(n+1)
    const v=new T.Vector3().fromBufferAttribute(normal,i).add(new T.Vector3().fromBufferAttribute(normal,i+n)).normalize()
    for(const k of [i,i+n])normal.setXYZ(k,v.x,v.y,v.z)
  }
  b.add(g,0,0,0,cordura)
  for(const a of [-.58*d,.72*d]){
    const line=(shift,o)=>Array.from({length:61},(_,i)=>point(a+shift,.12+i*.013,o).slice(0,3))
    b.seam(line(0,1),2.2,liner,false,63)
    b.seam(line(0,2.4),1.25,cyan,false,65)
    for(let j=0;j<58;j+=2){
      const path=t=>point(a+.057,.12+t*.013,1.7).slice(0,3)
      b.rod(path(j),path(j+1),.66,stitch,.66,4)
    }
  }
}
export function cinch(g,s,d){
  const belt=node(g,'Thigh • cinch',4*d,-231,-4)
  belt.rotation.z=-.147*d
  const buckle=node(belt,'Side pull',d*43,0,-81)
  buckle.rotation.y=-d*.46
  const b=batch(buckle,s,'Keeper')
  loop(b,0,0,-11,38,48,6)
  b.box(0,0,-19,20,33,3,web,1)
  b.box(d*10,0,-20,7,33,6,'accent',2)
  for(let j=-2;j<=2;j++)b.box(d*10,j*5,-23.15,6,1,.8,[0xbd4916,.49,.2])
  b.finish()
  return belt
}
