import * as T from 'three'
import {batch,node,print,V,D} from './shapes.mjs'
function screw(b,s,x,y,z,r=3.4){
 const X=(v)=>[s*(x+v),y,z]
 b.rod(X(-2),X(.4),r*1.3,'void',r*1.28,16)
 b.rod(X(.31),X(1.18),r,'titan',r*.89,12)
 b.rod(X(1.19),X(1.28),r*.54,'void',r*.54,6)
}
function stamp(g,at,w,h,s,txt,sub,ink='#1b252d'){
 print(g,at,w,h,[0,s*Math.PI/2,0],(ctx,width,height)=>{
   ctx.fillStyle=ink;ctx.font='bold '+height*.81+'px Barlow, Impact, sans-serif'
   ctx.fillText(txt,1,height*.42,499)
   if(sub){
    ctx.font='bold '+height*.21+'px monospace'
    ctx.fillText(sub,4,height*.91,500)
   }
 })
}
function mark(g,xyz,s){
 print(g,xyz,15,12,[0,s*Math.PI/2,0],(ctx)=>{
  ctx.scale(10,10);ctx.fillStyle='#222c32'
  ctx.fill(new Path2D('M14 2H51L45 11H20L17 16H42L28 40H0L5 31H22L25 26H0L14 10ZM32 40L46 19H52L38 40Z'))
 })
}
function rearBolt(b,x,y,z,r){
 b.rod([x,y,z-2],[x,y,z+.7],r*1.32,'seal',r*1.25,12)
 b.rod([x,y,z+.6],[x,y,z+1.3],r,'titan',r*.81,12)
 b.rod([x,y,z+1.31],[x,y,z+1.36],r*.56,'void',r*.56,6)
}
// All sockets are children of one weapon, including off-hand and animated magazine grips.
function common(parent,surface,pistol){
 const root=node(parent,pistol?'VX-9':'SR-17')
 const mag=node(root,'Magazine'),action=node(root,pistol?'Slide':'Charging handle')
 const main=node(root,'Primary seat',0,pistol?-69:-87,0)
 main.rotation.x=pistol?-.21:-.16
 const front=node(root,'Support seat',0,pistol?-69:-81,pistol?0:-246)
 front.rotation.x=pistol?-.21:-.105
 const well=node(root,'Magazine well',0,pistol?-68:-71,pistol?0:-101)
 well.rotation.x=pistol?-.21:.093
 const magSeat=node(mag,'Load socket',0,pistol?-91:-32,0)
 const sight=node(root,'Sight line',0,pistol?26:76,pistol?-5:-45)
 const muzzle=node(root,'Muzzle',0,0,pistol?-183:-508)
 const trigger=node(root,'Trigger',0,pistol?-21:-38,-32)
 const grip=(socket,long)=>{
   const b=batch(socket,surface,'Overmould')
   b.side(0,[[21,56],[-20,55],[-22,36],[-19,16],[-20,-33],[-23,-47],[-18,-54],[21,-54],[23,-45],[20,-9],[18,27]],30,'coal',1.9)
   b.side(0,[[18,38],[22,21],[24,-36],[22,-50],[-17,-50],[-21,-37],[-18,-25],[-19,20],[-16,34]],32,'rubber',1.3)
   for(const s of [-1,1]){
     b.side(s*16,[[14,30],[17,-35],[11,-43],[-14,-40],[-14,19],[-7,30]],2,'grip',.65)
     for(let i=0;i<11;i++)b.box(s*17.2,19-i*5,0,1.4,1.35,24,'rubber',.34,[.22,0,0])
     screw(b,s,17,-38,4,2.3)
   }
   b.box(0,-50,0,38,8,51,'oxide',2)
   if(long)b.box(0,-56,0,37,4,48,'seal',1.5)
   b.finish()
 }
 grip(main,!pistol);if(!pistol)grip(front,true)
 const b=batch(trigger,surface)
 b.side(0,[[-6,2],[3,2],[0,-7],[-1,-14],[-7,-22],[-9,-20],[-5,-12]],6,'titan',.7)
 b.rod([0,-5,-5],[0,-16,-7],1.5,'accent');b.finish()
 const mb=batch(mag,surface,'Detachable box')
 if(!pistol){
   mb.side(0,[[-27,41],[27,41],[28,-30],[20,-84],[14,-101],[-49,-94],[-35,-32]],34,'oxide',2)
   for(let s of [-1,1]){
     mb.side(s*17,[[-22,28],[22,28],[22,-28],[11,-81],[-39,-76],[-29,-24]],2,'rubber',1)
     for(let j=0;j<4;j++){
       const x=17-j*12
       mb.side(s*18.4,[[x,16],[x-3,16],[x-6,-24],[x-16,-72],[x-11,-72],[x-2,-26]],2,'plate',.4)
     }
     for(let j=0;j<4;j++)mb.rod([s*18,3-j*15,4-j*2],[s*20,3-j*15,4-j*2],2.8,'void',2.8,10)
   }
   mb.box(0,-90,-16,38,9,65,'accent',2,[.119,0,0])
   mb.box(0,-99,-17,43,13,72,'coal',3,[.119,0,0])
   mb.box(0,-105,-17,45,5,74,'grip',1,[.119,0,0])
   for(let j=0;j<6;j++)mb.box(0,-108,-42+j*10,30,4,3,'rubber2',.8,[.119,0,0])
 }else{
   mb.box(0,-10,0,25,102,34,'titan',3)
   for(let j=0;j<6;j++)mb.rod([-13,18-j*12,0],[13,18-j*12,0],2.8,'seal',2.8,12)
   mb.box(0,-57,0,34,7,45,'accent',2)
   mb.box(0,-64,0,39,10,53,'grip',2)
   mb.box(0,-69,0,36,3,51,'rubber2',1)
 }
 mb.box(0,38,0,27,8,32,'void',1)
 mb.rod([0,41,13],[0,41,-11],4.8,'bronze',4.8,12)
 mb.rod([0,41,-11],[0,41,-19],4.8,'titan',1.1,12)
 mb.finish()
 return {root,mag,well,magSeat,action,main,front,trigger,muzzle,sight,pistol}
}
function sightHood(root,b){
 // Chamfered, through-cut aperture with an independent rear gasket.
 const oct=(w,h,c)=>[[-w,76-h+c],[-w+c,76-h],[w-c,76-h],[w,76-h+c],[w,76+h-c],[w-c,76+h],[-w+c,76+h],[-w,76+h-c]]
 function frame(z,w,h,c,inside,d,m){
   const path=v=>v.map(pt=>new T.Vector2(...pt))
   const shape=new T.Shape(path(oct(w,h,c)))
   shape.holes.push(new T.Path(path(oct(w-inside,h-inside,c*.74)).reverse()))
   const g=new T.ExtrudeGeometry(shape,{depth:d,bevelSize:.44,bevelThickness:.54,bevelSegments:1})
   b.add(g,0,0,z,m,null,1,1)
 }
 b.box(0,48,-43,64,15,88,'oxide',3)
 b.box(0,53,-44,59,8,86,'seal',2)
 b.box(0,40,-43,61,5,91,'titan',1)
 frame(-76,31,25,10,6,51,'coal')
 // The front gasket stands proud of the inner wall; the rear lip wraps the outside.
 frame(-75,29,23,9,4.52,6,'gun')
 frame(-69,31.4,25.3,10,4,4,'accent')
 frame(-26,31.45,25.45,10,5.75,4,'shell')
 frame(-22,28,23,9,3.8,2,'seal')
 frame(-20,26,21,8,1.3,1,'titan')
 b.box(0,102,-52,40,3,42,'rubber',1)
 for(let i=0;i<6;i++)b.box(0,104,-63+i*6,32,2,2,'plate',.48)
 for(const s of [-1,1]){
   b.box(31*s,65,-50,5,23,42,'oxide',2.4)
   b.box(29*s,83,-52,6,8,32,'shell',2)
   b.box(32.2*s,83,-52,1,2.7,22,'accent',.42)
   b.rod([30*s,66,-49],[38*s,66,-49],12,'gun',11,20)
   b.rod([38*s,66,-49],[40*s,66,-49],10,'seal',10,20)
   for(let j=0;j<16;j++){
    const a=j*Math.PI/8
    b.box(36*s,66+11*Math.cos(a),-49+11*Math.sin(a),6,2.2,2,'titan',.45,[a,0,0])
   }
   screw(b,s,41,66,-49,6)
   rearBolt(b,24*s,57,-20,2.5)
   b.box(18*s,55,-19,6,2,2,'light',.68)
 }
 b.box(0,49,-12,52,14,25,'coal',2)
 b.box(0,49,1,46,12,2,'seal',.7)
 const glass=new T.Mesh(new T.PlaneGeometry(.049,.041),new T.MeshBasicMaterial({color:0x27bedf,opacity:.092,transparent:true,depthWrite:false,side:T.DoubleSide}))
 glass.position.set(0,.076,-.051);root.add(glass)
 const led=print(root,[0,49,2.1],44,10,[0,0,0],()=>{})
 let last
 return n=>{
   if(!led||last===n)return
   const g=led.ctx;last=n;g.fillStyle='#081317';g.fillRect(0,0,512,120)
   g.fillStyle=n<7?'#ff6930':'#91ffeb';g.font='bold 110px Barlow, sans-serif'
   g.fillText(('0'+n).slice(-2),12,56,115)
   for(let i=0;i<15;i++){
     g.fillStyle=i<n/2?(n<7?'#ff6c2c':'#88edde'):'#20343b'
     g.fillRect(145+i*23,20,17,76)
   }
   led.tex.needsUpdate=true
 }
}
export function classicRifle(parent,surface){
 const w=common(parent,surface,false),{root,action}=w,b=batch(root,surface,'SR-17 / receiver')
 // Load-bearing lower, magwell, skeletal guard.
 b.side(0,[[51,2],[54,-20],[34,-38],[12,-50],[-21,-46],[-27,-35],[-57,-35],[-72,-54],[-139,-54],[-150,-9],[-145,6]],47,'oxide',2)
 b.side(0,[[-14,-60],[-54,-60],[-64,-32],[-58,-31],[-49,-54],[-20,-54]],14,'gun',1.1)
 b.box(0,-53,-99,52,10,83,'coal',2.5,[.085,0,0])
 b.box(0,-58,-99,50,3,81,'rubber',.8,[.085,0,0])
 // Cream ceramic jacket interrupted by a dark breach and a split rear trunnion.
 b.side(0,[[52,20],[30,32],[-182,32],[-207,19],[-208,-17],[-147,-26],[48,-23],[57,-12]],53,'gun',2)
 b.side(0,[[18,29],[-183,29],[-201,15],[-188,-18],[-146,-21],[-112,-12],[-38,-12],[-13,-20],[23,-20]],57,'paint',1.5)
 b.side(0,[[50,23],[27,29],[10,28],[2,-22],[50,-22],[60,-13],[60,11]],59,'oxide',2)
 b.side(0,[[24,27],[14,27],[7,-20],[16,-20]],61,'accent',.68)
 b.box(0,30,-140,37,7,363,'seal',2)
 for(let i=0;i<33;i++)b.box(0,35,34-i*11,34,5,7,'gun',1.3)
 b.box(0,34,-148,13,4,376,'oxide',1)
 for(const s of [-1,1]){
   b.side(s*29,[[-184,-11],[-153,-14],[-117,-4],[-52,-4],[-45,4],[-51,11],[-169,11]],3,'oxide',.8)
   b.side(s*31,[[-163,-5],[-129,-1],[-120,6],[-162,6]],1,'void',.45)
   for(let i=0;i<7;i++)b.box(s*32,3,-155+i*4,2,8,1.5,'gun',.55,[.31,0,0])
   b.box(31*s,3,-88,3,9,59,'void',1.4)
   b.box(32.6*s,3,-90,1.6,3,52,'titan',.55)
   b.box(29.6*s,18,-118,2,3,133,'fog',.55)
   b.box(30.8*s,18,-140,1,3,21,'accent',.36)
   b.box(s*31,-28,-90,6,10,19,'gun',2)
   for(let j=0;j<3;j++)b.box(34*s,-28,-96+j*5,2,7,2,'titan',.5)
   for(const [y,z] of [[22,-188],[-10,-174],[20,-44],[-11,-33],[19,34],[-10,43],[-32,-123],[-27,-13]])screw(b,s,z>0?31:y<-22?24:29,y,z)
   b.rod([s*23,-27,9],[s*30,-27,9],7,'seal',7,16)
   b.box(s*32,-29,3,5,7,23,'titan',1.7,[-.28,0,0])
   b.box(s*35,-31,-4,1.6,4,5,'accent',.6)
   mark(root,[s*29.2,14,-15],s)
   stamp(root,[s*24.8,-39,-105],49,13,s,'SR-17','A17    0418  /  FIELD','#c6cabc')
   stamp(root,[s*29.3,24,-87],48,7,s,'STRIDE    /    WORKS','')
   b.box(32*s,1,36,5,28,17,'coal',2)
   for(let j=0;j<5;j++)b.box(s*35,-8+5*j,36,2,2.1,14,'gun',.56)
 }
 const a=batch(action,surface,'Action')
 for(let s of [-1,1]){
  a.box(35*s,4,-57,12,11,12,'oxide',2)
  a.box(43*s,5,-57,7,18,25,'gun',2)
  for(let j=0;j<4;j++)a.box(47*s,5,-64+j*5,1.8,15,2,'seal',.6,[.15,0,0])
  a.box(43*s,14,-57,4,1,18,'accent',.45)
 }
 a.finish()
 // Adjustable stock, cheekpiece, see-through lower spar and heel.
 b.rod([0,0,39],[0,0,203],17,'oxide',16,20)
 b.rod([0,0,67],[0,0,153],13.8,'titan',14,20)
 b.box(0,-13,121,19,11,123,'gun',2)
 for(let i=0;i<5;i++)b.rod([-10,-14,76+i*9],[10,-14,76+i*9],2.4,'void')
 for(let [z,m] of [[59,'seal'],[65,'titan'],[70,'gun'],[111,'accent'],[118,'seal']])b.rod([0,0,z],[0,0,z+5],21,m,21,16)
 b.side(0,[[96,11],[109,20],[198,20],[212,6],[211,-71],[192,-69],[174,-24],[122,-18],[100,-10]],40,'coal',2)
 b.side(0,[[111,23],[196,23],[208,13],[207,-1],[118,6],[105,11]],48,'rubber2',2)
 b.side(0,[[112,-15],[180,-63],[201,-65],[202,-74],[176,-73],[99,-20]],16,'oxide',1.5)
 b.side(0,[[199,11],[218,11],[228,-75],[200,-74],[186,-16]],46,'gun',1.5)
 b.side(0,[[211,18],[224,18],[236,-77],[218,-80]],50,'seal',2)
 for(let i=0;i<10;i++)b.box(0,11-i*9.3,224+i*1.2,47,5,6,'rubber2',1.8,[-.1,0,0])
 for(let s of [-1,1]){
   b.side(21*s,[[124,1],[177,-3],[191,-25],[163,-16],[137,-12]],4,'seal',.6)
   b.side(24*s,[[139,-3],[173,-6],[179,-12],[145,-9]],1.2,'shell',.38)
   b.box(25*s,-27,206,3,65,5,'accent',.8,[-.1,0,0])
   // Cheek pad is 23 mm plus its 2 mm bevel. Keep the tread above that plane.
   b.box(13*s,24.72,159,4,2,78,'seal',.77)
   screw(b,s,25,-10,202,4)
 }
 b.box(0,24,94,12,3,24,'accent',.7)
 // Free-floating barrel and slotted fore-end.
 const tube=(z,d,r,m,n=18,y=0,r2=r)=>b.rod([0,y,z],[0,y,z-d],r,m,r2,n)
 tube(-165,335,12,'oxide',24)
 tube(-179,210,18,'seal',12)
 b.box(0,18,-289,45,19,215,'gun',3)
 b.box(0,-17,-286,45,17,218,'coal',3)
 b.box(0,-27,-288,32,7,210,'oxide',2)
 b.box(0,28,-304,32,5,187,'gun',1)
 for(let i=0;i<6;i++)b.box(0,34,-330-i*11,33,6,7,'gun',1.4)
 for(let s of [-1,1]){
   b.side(s*23,[[-187,21],[-201,27],[-382,27],[-391,18],[-385,8],[-197,8]],6,'paint',1)
   b.side(s*23,[[-194,-9],[-381,-9],[-392,-16],[-378,-26],[-195,-23]],6,'gun',1)
   for(let j=0;j<=8;j++){
     let z=-196-j*23
     b.side(s*23,[[z+3,14],[z-6,14],[z-15,-13],[z-5,-13]],6.9,'oxide',.75)
     if(j<8)b.box(s*26.4,19,z-12,1.7,6,14,'seal',.8,[.09,0,0])
   }
   b.box(s*27,-15,-289,2,3,176,'accent',.54)
   for(let i=0;i<6;i++)b.box(s*27,-20,-311-i*12,2,4,7,'void',.6)
   for(let i of [-205,-268,-371])screw(b,s,27,-16,i,2.65)
 }
 for(let [z,d,r,m,n] of [[-381,13,31,'oxide',8],[-394,6,30,'accent',8],[-400,8,29,'gun',8],[-408,16,18,'oxide'],[-424,16,14,'titan'],[-440,8,18,'seal'],[-448,5,19,'bronze'],[-453,46,21,'gun',12],[-499,8,22,'oxide',12],[-507,1,15,'titan',24],[-508,1,11,'void',24]])tube(z,d,r,m,n)
 for(let i=0;i<6;i++){
  let a=i*Math.PI/3
  for(let j=0;j<3;j++)b.box(Math.sin(a)*20,Math.cos(a)*20,-462-j*14,13,2,8,'void',.8,[0,0,-a])
 }
 b.box(0,36,-381,15,32,15,'oxide',3)
 b.box(0,51,-372,5,4,2,'light',.6)
 w.readout=sightHood(root,b);w.readout(30);b.finish()
 return w
}
export function classicPistol(parent,surface){
 const w=common(parent,surface,true),{root,action}=w,b=batch(root,surface,'VX-9 / frame')
 b.side(0,[[27,-5],[-172,-5],[-166,-19],[-65,-19],[-56,-23],[-22,-19],[-9,-30],[19,-27],[36,-21]],33,'coal',1.7)
 b.side(0,[[-70,-16],[-61,-43],[-19,-44],[-18,-38],[-56,-37],[-60,-17]],13,'oxide',1.25)
 b.box(0,-19,-121,27,6,88,'gun',2)
 for(let i=0;i<8;i++)b.box(0,-23,-91-i*10,29,4,6,'oxide',1)
 for(let s of [-1,1]){
  b.box(18*s,-13,-125,3,5,76,'seal',1)
  b.box(20*s,-13,-131,1,2,55,'accent',.4)
  b.box(s*19,-15,-30,5,10,33,'gun',1)
  for(let j=0;j<6;j++)b.box(22*s,-15,-40+j*4,1.6,6,2,'titan',.45,[.31,0,0])
  screw(b,s,19,-17,9,3.5);screw(b,s,18,-13,-59,3)
 }
 b.rod([0,1,-88],[0,1,-184],10.4,'gun',10.4,24)
 b.rod([0,1,-176],[0,1,-182],12.6,'titan',12,24)
 b.rod([0,1,-184],[0,1,-184.6],7.5,'void',7.5,24)
 b.rod([0,-14,-169],[0,-14,-174],5,'titan',5,18)
 b.finish()
 const a=batch(action,surface,'VX-9 / slide')
 a.side(0,[[28,8],[20,17],[-167,17],[-176,10],[-176,-6],[26,-6]],36,'oxide',1.65)
 a.side(0,[[11,10],[3,14],[-166,14],[-173,7],[-170,-3],[8,-3]],39,'paint',1)
 a.box(0,15,-77,29,6,186,'gun',2)
 a.box(0,18,-122,8,2,79,'seal',.6)
 a.box(0,18,-57,22,2,46,'void',.7)
 a.box(1,18.5,-57,18,2.5,38,'titan',.7)
 a.box(0,19,3,37,4,26,'seal',1)
 a.box(0,7,26,35,19,9,'gun',2)
 a.box(0,7,31,26,17,3,'seal',.86)
 a.box(0,6,33,18,11,1.6,'plate',.66)
 for(let j=0;j<3;j++)a.box(0,3+j*3,34,14,1.5,1,'rubber',.3)
 a.box(0,14,33,10,2,1.3,'accent',.55)
 for(let s of [-1,1]){
  a.side(s*20,[[20,12],[-23,12],[-30,-5],[20,-5]],2,'oxide',.45)
  for(let j=0;j<7;j++)a.box(s*22,4,14-j*5.7,2,16,3,'shell',.65,[.34,0,0])
  for(let j=0;j<5;j++){
   a.box(s*20,5,-137-j*7,1.3,13,4,'gun',.6,[.35,0,0])
   a.box(s*13,18,-137-j*7,5,1,4,'seal',.24)
  }
  a.box(s*12,24,3,12,12,16,'oxide',1.4)
  a.box(s*12,25,11,6,3,1.5,'light',.6)
  rearBolt(a,s*13,5,31,2.7)
  a.box(s*20,4,-29,1.6,16,3,'accent',.44,[.34,0,0])
  stamp(action,[s*20.2,5,-85],53,14,s,'VX-9','09 • 2411    /    STRIDE')
  mark(action,[s*20.2,6,-46],s)
 }
 a.box(0,22,-160,7,13,12,'oxide',1)
 a.box(0,24,-153,4,5,2,'light',.5)
 a.finish();return w
}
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
