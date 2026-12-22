import * as T from 'three'
import {node,batch,print,D} from './shapes.mjs'
import {setFingerPose,DIGITS} from './fingers.mjs'
export function createHand(parent,surface,side=1){
 const g=node(parent,side>0?'R.wrist':'L.wrist'),s=side
 const {loft,box,side:panel,oval,seam,rod,finish}=batch(g,surface,'Glove / palm')
 // Radial and ulnar sides deliberately have unequal bulk. Cross sections turn into the finger webs.
 loft([[-18,22,26,0,0,.63],[-3,25,30,0,0,.81],[8,24,32,0,-.7],[22,22,36,-1*s,0],
 [39,21,41,0,1],[58,19,43,0,2],[72,17,43,0,1],[80,15,42,0,1,.88],[88,12,38,0,2,.69],[93,8,27,0,4,.55]],'knit',32)
 // Thenar, hypothenar and the bridge around the base of the thumb.
 // Long inset from the wrist to the thumb web. No separate spherical thenar pad.
 loft([[-2,9,10,-s*9,11,.60],[3,11,13,-s*11,12,.76],[10,13.1,16,-s*11.6,13,.87],
   [19,14.1,18.5,-s*12.3,14,.9],[30,14,19.8,-s*12.5,15,.94],[42,12.4,17.5,-s*12,16,.9],
   [54,9,15,-s*12,17,.8],[63,5,12,-s*10,14,.68],[71,3,6,-s*10,13,.56]],'leather',28,
   (a,z)=>[1+.023*Math.sin(z*.53+.77*Math.cos(2*a)),.7*Math.cos(a*3),.96])
 const piping=[[-23,7,-5],[-25.5,8,-13],[-26.66,10,-23],[-26.62,11,-32],[-25,10,-39],[-23,8,-47],[-21,6,-55]]
 const welt=piping.map(([x,y,z])=>[s*x,y,z])
 seam(welt,.84,'grip')
 for(let j=0;j<6;j++){
   const a=welt[j],b=welt[j+1]
   const pos=t=>[s*-1+a[0]*(1-t)+b[0]*t,a[1]*(1-t)+b[1]*t-1.24,a[2]*(1-t)+b[2]*t]
   for(let k=0;k<2;k++)rod(pos(.08+.5*k),pos(.38+.5*k),.28,'thread',.29,5)
 }
 oval(-s*13,-16,-41,10,20,32,'rubber',[.16,0,0],.84)
 oval(-s*15,0,-66,6,33,12,'grip')
 for(let j=0;j<4;j++)oval(-s*18,22-j*14,-62,4.6,6.5,16,'rubber')
 // Shaped back panel, underlay, perimeter stitching and staggered knuckle cups.
 panel(19*s,[[-14,28],[-34,35],[-56,32],[-70,17],[-67,-24],[-40,-36],[-16,-24]],6,'leather',2)
 panel(22*s,[[-18,21],[-36,28],[-57,23],[-62,8],[-58,-18],[-40,-29],[-21,-18]],4,'grip',1.3)
 for(const d of [0,14]){
   const blade=[[-(16+d),-16],[-(19+d),3],[-(27+d),22],[-(37+d),25],[-(29+d),7],[-(25+d),-11],[-(20+d),-21]]
   panel(24*s,blade,3.6,'seal',1.27)
   panel(26*s,blade,1.45,'titan',.56)
   rod([s*26,13,-(27+d)],[s*27.28,13,-(27+d)],1.56,'oxide',1.31,9)
 }
 for(let edge of [-1,1]){
  seam([[s*14,edge*25,-7],[s*19,edge*30,-23],[s*19,edge*36,-43],[s*15,edge*37,-62],[s*11,edge*40,-73]],1.1,'rubber')
  for(let k=0;k<8;k++)rod([s*22.45,edge*(24+k*.7),-19-k*3.3],[s*22.45,edge*(24.5+k*.7),-21-k*3.3],.45,'thread',.45,5)
 }
 // A crescent reinforcement follows the radial ridge into the thumb web.
 const path=[]
 for(let n=0;n<=22;n++){
    const t=n/22,x=18.3-7.9*t,y=19.6+19.2*Math.sin(t*1.925)
    path.push([s*x,y,-8-65*t])
 }
 seam(path,1.42,'leather')
 const stitch=(n,r,z=0)=>{const [x,y,d]=path[n];return [x+s*r,y+.92,d+z]}
 for(let n=0;n<22;n++)rod(stitch(n,.46),stitch(n+1,.46,.85),.31,'thread',.285,5)
 // Flexible ballistic cloth flanking the index knuckle.
 for(let i=0;i<4;i++){
   const row=[]
   for(let j=0;j<12;j++){
    const a=j/11
    row.push([s*(14.4-14*a),30.1+10.5*Math.sin(a*1.73)+i*.8,-27-i*4.25-5.6*Math.sin(2.9*a)])
   }
   seam(row,.76,i%2?'grip':'leather')
 }
 // Ribbed stretch cuff, tab, orange keeper and crimped edge.
 loft([[-29,19,21,0,0,.62],[-26,24,26],[-22,28,31],[-13,29,32],[-6,29,33],[1,28,32],[6,25,31],[8,24,31,0,0,.66]],'band',32)
 for(const [z,r,m,l] of [[-20,30.6,'rubber',3],[-17,32,'knit',11],[-6,30,'seal',2],[-3,30,'gun',2],[1,29,'rubber',2]]){
   loft([[z,r-1,r+3],[z+.6,r,r+4],[z+l-.5,r,r+4],[z+l,r-1,r+3]],m,32)
 }
 // Clasp rides on the sleeve. A flexible welt fills the carpal joint.
 for(const z of [4,7,10]){
    seam([[s*17,23,-z-1],[s*24,11,-z],[s*25.6,-1,-z],[s*22,-21,-z-3],[s*12,-29,-z-6]],1.3,'leather')
 }
 const sizes=[[34,30,24],[37,24,20],[41,26,21],[38,25,20],[34,21,18]]
 const origin=[[-9*s,21,-29],[-2*s,33,-85],[-1*s,11,-89],[-2*s,-11,-86],[-3*s,-31,-81]]
 const digits=sizes.map((lens,i)=>{
  const joints=[],name=DIGITS[i],r=[13.3,10.5,10.95,10.38,9.25][i]
  const [x,y,z]=origin[i]
  if(i){
    oval(s*12,y,z+9,10.3,r*1.04,18,'leather',[0,-s*.19,0])
    oval(s*17,y,z+11,7.5,r*.91,14,'coal',[0,-s*.22,0])
    oval(s*20,y,z+11,5.2,r*.76,11,'leather',[0,-s*.22,0])
    panel(24.2*s,[[z+4,y],[z+9,y+6],[z+15,y+6],[z+19,y+2],[z+13,y-6],[z+8,y-5]],2.6,'gun',.94)
    rod([s*25,y,z+12],[s*25.7,y,z+12],1.57,'seal',1.44,9)
    for(let n=0;n<2;n++)box(s*21,y,z+28+n*4,3,r*1.22,2.3,'rubber2',.9)
  }
  let p=g
  for(let j=0;j<3;j++){
    const L=lens[j],w=r*(1-j*.068),h=w*(i===0?.95:.945)
    const bone=node(p,name+'.'+j,...(j?[0,0,-lens[j-1]]:origin[i]))
    joints.push(bone)
    const q=batch(bone,surface,name+' / '+j),tip=j===2
    if(!i){
     // The first phalanx carries the soft gusset, not just a cap at the joint.
     const R=[17.92,13.5,11.33][j],end=[13.72,11.25,9.4][j]
     const sect=[]
     for(let k=0;k<=18;k++){
       const t=k/18,d=R+(end-R)*t,fold=.043*Math.pow(Math.sin(t*8.6+j),6)
       sect.push([t*L,d*(1-fold),d*(j?.98:1.09)*(1-fold),s*(1-t)*(j?0:4.2),j?0:-5.4*(1-t),1-2*fold,.91])
     }
     if(j)sect.unshift([-R*.79,R*.62,R*.64,0,0,.68],[-R*.51,R*.91,R*.97,0,0,.84])
     else sect.unshift([-27,11.4,11.6,s*7,-10,.55],[-18,15.6,16.1,s*6,-8,.71],[-9,17.63,19.8,s*5,-6.8,.88])
     sect.push([L+end*.47,end*.84,end*.83,0,0,.94],[L+end*.79,end*.57,end*.56],[L+end*.93,end*.26,end*.24])
     q.loft(sect,'leather',26,(a,d)=>[1+.024*Math.sin(a*3+d*.58)+.018*Math.cos(a*6+d*.33),Math.sin(2*a+d*.28)*.64,1])
     const xyz=(t,ang,e=0)=>{
       const r=R+(end-R)*t+e
       return [-s*(r*Math.cos(ang)-(1-t)*(j?0:4.2)),r*Math.sin(ang)*(j?.98:1.09)-(j?0:5.4*(1-t)),-t*L]
     }
     for(const angle of [-1.33,.36,2.23]){
       const curve=Array.from({length:10},(_,k)=>xyz(.1*k,angle+.11*Math.sin(.35*k)))
       q.seam(curve,.54,'grip')
       for(let k=1;k<9;k++)q.rod(curve[k],xyz(k*.1+.057,angle+.11*Math.sin(.35*k),.43),.3,'thread',.28,5)
     }
     if(j!==2){
       // Rolled edge and flex pleats on the other side of the thumb.
       for(let k=0;k<3;k++){
          const row=Array.from({length:12},(_,n)=>xyz(.29+k*.185+.09*Math.sin(n*.27),1.39+n*.165,.12))
          q.seam(row,.52,'grip')
       }
     }
     if(j===0){
       // Two thin, curved titanium leaves stitched to the radial side of the glove.
       for(const [t0,len] of [[.13,.257],[.48,.20]]){
         const arc=(t,e)=>Array.from({length:13},(_,i)=>xyz(t+.13*Math.sin(i*.25),-1.87+i*.132,e))
         q.seam(arc(t0+.095,.45),4.32,'grip')
         for(const [layer,mat] of [[.83,'gun'],[1.61,'titan']]){
           const g=new T.BufferGeometry(),P=[],I=[]
           for(let k=0;k<13;k++){
             const a=-1.82+.125*k,st=t0+.11*Math.sin(k*.23),span=len*(.53+.47*Math.sin(k*.265))
             for(const [u,v] of [[-.065,0],[0,2.25],[.22,2.62],[.80,2.46],[1,2],[1.045,-.43]])P.push(...xyz(st+u*span,a,v+layer))
             if(k)for(let i=0;i<5;i++){
              const p=6*k+i,ix=[p-6,p,p+1,p-6,p+1,p-5]
              I.push(...(s>0?ix:ix.reverse()))
             }
           }
           g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals()
           q.add(g,0,0,0,mat,null,1,.35)
         }
         const p=xyz(t0+.2,-.70,3),e=xyz(t0+.2,-.70,4.45)
         q.rod(p,e,1.4,'seal',1.34,8)
       }
     }else{
       for(const d of [.16,.3])q.seam(Array.from({length:8},(_,k)=>xyz(d+.05*Math.sin(k*.65),-1.7+k*.32)),.58,'grip')
     }
     q.finish();p=bone;continue
    }
    q.loft([[-.74*w,.44*w,.53*h,0,0,.58],[-.44*w,.85*w,.87*h,0,0,.82],
     [0,w,h],[L*.24,w*.98,h*.97],[L*.63,w*.955,h*.96],[L*.83,w*.99,h*.99],
     [L,w*(tip?.9:1),h*(tip?.91:1)],[L+w*.46,w*.77,h*.78,0,0,tip?1:.81],
     [L+w*(tip?.85:.7),w*.38,h*.44,0,0,tip?1:.65],[L+w*(tip?.94:.78),w*.15,h*.18,0,0,.74]],tip?'leather':'knit',20,(a,d)=>[1+.043*Math.sin(.82*d+.77*Math.cos(a))+.013*Math.cos(3*a),.64*Math.sin(2*a+d*.2),.93+.07*Math.sin(.82*d+.77*Math.cos(a))])
    if(!tip){
     q.oval(s*w*.73,0,-L*.48,.36*w,h*.83,L*.44,'leather')
     q.side(s*w,[[-L*.18,-h*.45],[-L*.30,h*.66],[-L*.62,h*.54],[-L*.78,h*.06],[-L*.64,-h*.66]],2.6,'rubber',.94)
     for(let k=0;k<3;k++)q.box(s*w*1.11,0,-L*(.31+k*.125),1,h*.89,1,'rubber',.34)
     q.oval(-s*w*.8,0,-L*.42,w*.22,h*.76,L*.37,'grip')
    }else{
     q.oval(-s*w*.65,0,-L*.68,.39*w,h*.86,L*.64,'grip')
     q.oval(s*w*.67,0,-L*.61,.39*w,h*.77,L*.58,'rubber2')
     q.seam([[s*w*.84,h*.54,-L*.34],[s*w,0,-L*.48],[s*w*.85,-h*.56,-L*.29]],.72,'rubber')
    }
    q.seam([[s*w*.5,h*.82,-L*.13],[s*w*.46,h*.9,-L*.43],[s*w*.5,h*.79,-L*.86]],.52,'rubber2')
    q.finish();p=bone
  }
  return {name,joints,tip:node(p,name+'.pad',-s*r*.62,0,-lens[2]*.77),lengths:lens}
 })
 finish()
 const hand={root:g,digits,side,contact:node(g,'Palm contact',-s*20,0,-65)}
 hand.pose=(p,offsets,brace=0)=>{
   digits[0].joints[0].position.set(-s*.009,s<0?.021+.006*brace:.021,-.029-(s<0?.0105*brace:0))
   setFingerPose(hand,p,offsets)
 }
 hand.pose('relax')
 return hand
}
