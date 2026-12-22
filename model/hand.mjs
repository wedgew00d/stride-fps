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
 oval(-s*12,17,-34,15,25,32,'leather',[-.27,0,0],.92,20)
 oval(-s*13,-16,-41,10,20,32,'rubber',[.16,0,0],.84)
 oval(-s*15,0,-66,6,33,12,'grip')
 for(let j=0;j<4;j++)oval(-s*18,22-j*14,-62,4.6,6.5,16,'rubber')
 // Shaped back panel, underlay, perimeter stitching and staggered knuckle cups.
 panel(19*s,[[-14,28],[-34,35],[-56,32],[-70,17],[-67,-24],[-40,-36],[-16,-24]],6,'leather',2)
 panel(22*s,[[-18,21],[-36,28],[-57,23],[-62,8],[-58,-18],[-40,-29],[-21,-18]],4,'plate',1.3)
 panel(24*s,[[-21,18],[-38,24],[-46,22],[-50,10],[-44,-21],[-38,-23],[-24,-15]],2,'coal',1)
 for(let j=0;j<3;j++)panel(25.4*s,[[-28-6*j,15],[-31-6*j,15],[-35-5*j,-13],[-32-5*j,-13]],1,j?'rubber':'accent',.18)
 for(let edge of [-1,1]){
  seam([[s*14,edge*25,-7],[s*19,edge*30,-23],[s*19,edge*36,-43],[s*15,edge*37,-62],[s*11,edge*40,-73]],1.1,'rubber')
  for(let k=0;k<8;k++)rod([s*22.45,edge*(24+k*.7),-19-k*3.3],[s*22.45,edge*(24.5+k*.7),-21-k*3.3],.45,'thread',.45,5)
 }
 // Ribbed stretch cuff, tab, orange keeper and crimped edge.
 loft([[-28,30,35,0,0,.71],[-24,32,36],[-13,30,34],[-6,29,33],[1,28,32],[6,25,31],[8,24,31,0,0,.66]],'band',32)
 for(const [z,r,m,l] of [[-22,32,'rubber',3],[-17,32,'knit',11],[-6,30,'seal',2],[-3,30,'accent',2],[1,29,'rubber',2]]){
   loft([[z,r-1,r+3],[z+.6,r,r+4],[z+l-.5,r,r+4],[z+l,r-1,r+3]],m,32)
 }
 box(30*s,1,12,7,43,24,'leather',2)
 box(34*s,3,11,3,36,17,'seal',1)
 box(36*s,8,11,1.4,12,12,'accent',.5)
 for(let j=0;j<3;j++)box(36*s,-3-j*4,11,1.6,1.5,10,'plate',.3)
 const sizes=[[34,30,24],[37,24,20],[41,26,21],[38,25,20],[34,21,18]]
 const origin=[[-9*s,21,-29],[-2*s,33,-85],[-1*s,11,-89],[-2*s,-11,-86],[-3*s,-31,-81]]
 const digits=sizes.map((lens,i)=>{
  const joints=[],name=DIGITS[i],r=[13.3,10.5,10.95,10.38,9.25][i]
  const [x,y,z]=origin[i]
  if(i){
    oval(s*12,y,z+9,10.3,r*1.04,18,'leather',[0,-s*.19,0])
    oval(s*17,y,z+11,7.5,r*.91,14,'coal',[0,-s*.22,0])
    oval(s*20,y,z+11,5.2,r*.76,11,'plate',[0,-s*.22,0])
    box(s*24.6,y,z+11,2.4,r*.98,6,'rubber',.9,[0,-s*.22,0])
    box(s*24.1,y,z+16,1.2,r*.82,1.65,i===1?'accent':'shell',.35)
    for(let n=0;n<2;n++)box(s*21,y,z+28+n*4,3,r*1.22,2.3,'rubber2',.9)
  }
  let p=g
  for(let j=0;j<3;j++){
    const L=lens[j],w=r*(1-j*.068),h=w*(i===0?.95:.945)
    const bone=node(p,name+'.'+j,...(j?[0,0,-lens[j-1]]:origin[i]))
    joints.push(bone)
    const q=batch(bone,surface,name+' / '+j),tip=j===2
    q.loft([[-.74*w,.44*w,.53*h,0,0,.58],[-.44*w,.85*w,.87*h,0,0,.82],
     [0,w,h],[L*.24,w*.98,h*.97],[L*.63,w*.955,h*.96],[L*.83,w*.99,h*.99],
     [L,w*(tip?.9:1),h*(tip?.91:1)],[L+w*.46,w*.77,h*.78,0,0,tip?1:.81],
     [L+w*(tip?.85:.7),w*.38,h*.44,0,0,tip?1:.65],[L+w*(tip?.94:.78),w*.15,h*.18,0,0,.74]],tip?'leather':'knit',16)
    if(!tip){
     q.oval(s*w*.73,0,-L*.48,.36*w,h*.83,L*.44,'leather')
     q.box(s*w,0,-L*.45,2.3,h*1.19,L*.53,i?'rubber2':'coal',1.08)
     for(let k=0;k<3;k++)q.box(s*w*1.11,0,-L*(.31+k*.125),1,h*.89,1,'rubber',.34)
     q.oval(-s*w*.8,0,-L*.42,w*.22,h*.76,L*.37,'grip')
    }else{
     q.oval(-s*w*.65,0,-L*.68,.39*w,h*.86,L*.64,'grip')
     q.oval(s*w*.67,0,-L*.61,.39*w,h*.77,L*.58,'rubber2')
     q.box(s*w*.989,0,-L*.57,1.5,w*.88,L*.6,'leather',.72)
    }
    q.seam([[s*w*.5,h*.82,-L*.13],[s*w*.46,h*.9,-L*.43],[s*w*.5,h*.79,-L*.86]],.52,'rubber2')
    q.finish();p=bone
  }
  return {name,joints,tip:node(p,name+'.pad',-s*r*.62,0,-lens[2]*.77),lengths:lens}
 })
 finish()
 const hand={root:g,digits,side,contact:node(g,'Palm contact',-s*20,0,-65)}
 hand.pose=(p,offsets)=>setFingerPose(hand,p,offsets)
 hand.pose('relax')
 return hand
}
