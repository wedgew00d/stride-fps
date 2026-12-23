// STRIDE v0.8.0 • AX-04 ORBIT. Local millimetres, +Y up and -Z forward.
// Variable superellipse sections let the cloth flatten under straps and flare over joints.
import {trousers,cinch,harness,cordura,web,inlay} from './near-suit.mjs'
import * as T from 'three'
import {node,batch,print} from './shapes.mjs'
const {sin,cos,PI,abs,pow}=Math
const iron=[0x607486,.4,.62,0,0,.16],ceramic=[0xd1d5cf,.36,.44,0,0,.21]
const visor=[0x12516a,.134,.81],brass=[0xe88c46,.29,.71],twill=[0x344253,.83,0,0,1]
const curve=(x,n)=>Math.sign(x)*pow(abs(x),n)
function form(b,rings,m,n=.77,fold=0,segments=24,ordered=false){
 const p=[],idx=[],shade=[],uv=[],row=segments+1
 if(!ordered)rings.sort((a,b)=>a[0]-b[0])
 for(const [j,[y,w,d,z=0,ao=1,x=0]] of rings.entries()){
   for(let k=0;k<=segments;k++){
     const a=2*PI*k/segments,u=cos(a),v=sin(a)
     const t=y*.052+sin(3*a+y*.018)*1.16
     const f=fold*(.027*cos(5*a+y*.016)-.069*pow(.5+.5*cos(t*2.1),5)+.017*sin(9*a-.031*y))
     p.push(x+w*curve(u,n)*(1+f),y+fold*3.6*sin(t+a),z+d*curve(v,n)*(1+f))
     shade.push(ao*(1+f*2.75));uv.push(k/segments*11,y/48)
     if(j&&k<segments){
       const i=(j-1)*row+k
       idx.push(i,i+row,i+1,i+1,i+row,i+row+1)
     }
   }
 }
 const end=(rings.length-1)*row
 for(let i=1;i<segments-1;i++)idx.push(0,i,i+1,end,end+i+1,end+i)
 const g=new T.BufferGeometry()
 for(const [name,array,n] of [['position',p,3],['mapping',uv,2],['shade',shade,1]])g.setAttribute(name,new T.Float32BufferAttribute(array,n))
 g.setIndex(idx);g.computeVertexNormals()
 const nn=g.attributes.normal
 for(let i=0;i<rings.length;i++){
   const k=row*i,a=new T.Vector3().fromBufferAttribute(nn,k).add(new T.Vector3().fromBufferAttribute(nn,k+segments)).normalize()
   nn.setXYZ(k,a.x,a.y,a.z);nn.setXYZ(k+segments,a.x,a.y,a.z)
 }
 b.add(g,0,0,0,m,null,1,.7)
 return p
}
function band(b,y,w,d,h,m,z=0){
 form(b,[[y-h/2,w-3,d-3,z,.61],[y-h/2+2,w,d,z],[y+h/2-2,w,d,z],[y+h/2,w-3,d-3,z,.70]],m,.8,0,20)
}
function fastener(b,x,y,z){
 b.rod([x,y,z+1],[x,y,z-4],5.6,'void',5.5,10)
 b.rod([x,y,z-3],[x,y,z-5],3.6,'titan',3.6,6)
 b.rod([x,y,z-5],[x,y,z-5.7],1.75,'void',1.75,6)
}
function label(parent,x,y,z,w,h,text,ink='#d8e0d9'){
 print(parent,[x,y,z],w,h,[0,PI,0],(c,W,H)=>{
   c.fillStyle=ink;c.textAlign='center';c.font='bold '+Math.round(H*.98)+'px Barlow, sans-serif'
   c.fillText(text,W/2,H*.54,W*.98)
 })
}
function thigh(g,s,d){
 const b=batch(g,s,'Vector weave • thigh')
 trousers(b,d)
 const strap=cinch(g,s,d),strip=batch(strap,s,'Woven thigh band')
 band(strip,0,89,99,40,web)
 for(const j of [-1,1]){
   band(strip,j*17,89.7,99.7,4,'seal')
   band(strip,j*14,89.6,99.6,2.7,[0x494039,.86,.04])
 }
 strip.finish()
 // A flared utility pouch on the left and a rigid holster on the right.
 b.side(88*d,[[-71,-102],[48,-117],[63,-160],[50,-289],[32,-325],[-52,-310],[-76,-250]],34,'grip',4)
 b.side(110*d,[[-60,-130],[48,-143],[47,-289],[27,-309],[-42,-298],[-63,-270]],28,d<0?twill:'plate',4)
 b.box(104*d,-191,-61,47,109,19,'rubber',6,[.066,0,0])
 b.box(104*d,-164,-73,34,35,10,iron,4)
 b.box(104*d,-165,-79,21,11,3,'void',1)
 for(const a of [-1,1]){
   b.seam([[d*121,-159,a*39],[d*126,-179,a*41],[d*125,-261,a*36],[d*119,-291,a*31]],2,'seal')
 }
 b.box(127*d,-223,-9,9,109,37,'band',3)
 b.box(134*d,-198,-9,8,32,24,d>0?'accent':'titan',3)
 b.finish()
}
function calf(g,s,d){
 const b=batch(g,s,'Pressure gaiter')
 const rings=[]
 for(let i=0;i<=26;i++){
   const t=i/26,a=sin(t*PI),r=57+17*a-9*t
   rings.push([-t*427,r,r+8,8+16*a,.89-.22*t])
 }
 form(b,rings,twill,.85,.96)
 band(b,-120,74,81,31,'rubber',18)
 band(b,-284,72,76,26,'seal',21)
 band(b,-345,64,64,35,'band',13)
 band(b,-339,65,65,6,'thread',13)
 b.face(-54,[[-49,-98],[48,-98],[54,-151],[34,-309],[0,-337],[-36,-304]],31,'oxide',4)
 b.face(-73,[[-38,-117],[12,-111],[39,-149],[20,-291],[2,-316],[-14,-244]],12,iron,3)
 b.face(-77,[[-34,-150],[-20,-179],[-8,-286],[-27,-269]],7,'paint',2)
 b.seam([[52*d,-129,-42],[48*d,-166,-54],[39*d,-251,-64],[31*d,-302,-56]],3,'wireBlue')
 for(let i=0;i<4;i++)b.box(10,-154-i*11,-82,27,4,3,'coal',1,[0,0,.16])
 b.box(d*63,-296,-9,23,66,45,'leather',4)
 b.box(d*72,-299,-8,12,44,36,'gun',4)
 b.box(d*79,-296,-8,5,15,24,'accent',2)
 b.finish()
}
function joint(g,s,d){
 g.scale.set(.963,.932,.903)
 const b=batch(g,s,'Floating patella • 04')
 b.oval(0,0,0,72,87,79,'knit',null,.69)
 b.oval(0,0,-36,75,89,57,web)
 for(let i=-1;i<=1;i++)b.oval(0,66+i*15,-40,68,17,41,'grip')
 form(b,[[48,72,57,-47,.56],[68,75,57,-44],[85,71,56,-39,.71],[95,66,49,-42],[104,61,44,-42,.55]],web,.69,.12)
 b.box(0,91,-69,94,17,38,web,9,[-.16,0,0])
 for(const j of [-1,1])b.box(0,101,-59+j*12,81,5,3,'seal',1,[-.3,0,0])
 b.box(d*24,102,-73,33,7,11,'accent',1.7,[-.2,0,0])
 for(const a of [-1,1]){
   b.rod([a*62,0,-24],[a*81,0,-24],40,'oxide',34,18)
   b.rod([a*81,0,-24],[a*84,0,-24],21,'titan',20,18)
   b.rod([a*84,0,-24],[a*86,0,-24],15,'void',15,12)
 }
 const shell=[[-69,54],[-41,85],[38,85],[67,51],[71,-17],[48,-79],[31,-92],[-30,-92],[-49,-77],[-70,-21]]
 const resize=(a,b)=>shell.map(([x,y])=>[x*a,y*b])
 b.face(-75,resize(1.04,1.08),39,'grip',5)
 b.face(-92,resize(1,1.02),22,web,4)
 b.face(-106,resize(.98,.96),20,[0x776e60,.56,.39,.42,0,.65],4.8)
 b.face(-114,resize(.90,.88),20,[0xded6c3,.445,.28,.42,0,.72],7.6)
 b.face(-125,resize(.8,.747),8,'seal',3)
 b.face(-129,resize(.782,.733),7,[0x807b72,.365,.7,.42,0,.51],2.8)
 b.face(-133,resize(.672,.671),7,inlay,2.4)
 b.box(0,55,-135,48,8,6,'oxide',1.3)
 b.box(0,56,-138,42,5,3,'accent',1)
 b.box(0,-23,-137,43,9,4,'void',2)
 b.box(0,-23,-139,37,4.4,2,'light',1.3)
 for(const sign of [-1,1]){
   const x=46*sign
   b.rod([x,29,-128],[x,29,-135],7.2,'void',7.1,12)
   b.rod([x,29,-134],[x,29,-136],5.1,'titan',4.8,10)
   b.rod([x,29,-136],[x,29,-137],2.6,'void',2.5,6)
   b.seam([[sign*49,-51,-124.8],[sign*54,-45,-124.8],[sign*59,-27,-124.8]],.88,'gun')
 }
 b.finish()
 label(g,0,10,-137.5,43,29,d<0?'04':'AX','#ede4d6')
}
// -2 denotes the low-sheen boot finish. Keep the gun, glove and suit responses intact.
const nubuck=[0x162133,.76,.012,-2],toeSkin=[0x151d29,.86,0,-2]
const rubberRim=[0x0e1520,.81,0,-2],lining=[0x101725,.87,0,-2,1]
const cord=[0x263445,.78,.012,-2,1],welt=[0x202b3b,.74,.035,-2]
const padded=[0x192332,.83,.01,-2,1]
const guide=[0x334251,.56,.48,0,0,.035],edgeThread=[0x304153,.79,.01,-2,1]
function shoe(g,s,d){
 g.scale.x=1.076
 const b=batch(g,s,'Flight boot • layered welt')
 // Preserve the 96 mm ankle-to-tread distance, outsole plan and leg pivot.
 form(b,[[-85,57,141,-65],[-76,59,142,-65],[-64,60,144,-67],[-53,58,140,-67]],'void',.52)
 form(b,[[-69,58,142,-67,.58],[-65,61,145,-67],[-57,61,145,-67],[-55,58,142,-67,.78]],welt,.51)
 for(let j=0;j<9;j++){
   const width=j===0||j===8?65:98
   b.box(0,-90,60-j*32,width,12,19,rubberRim,2,[0,d*.056,0])
 }
 // The upper ends under the padded rim. The lip rolls back in toward the
 // shin. There is no pair of overlapping flat discs when seen from above.
 form(b,[[-59,58,141,-67,.67],[-42,59,140,-67],[-14,58,129,-60],[0,56,96,-29],[25,58,75,-8],[47,60,68,1,.85],[60,59,64,2,.51],[68,54,60,2,.44]],nubuck,.67)
 form(b,[[50,58,66,1,.53],[54,63,70,1,.81],[58,65,73,1],[74,65,73,1,.89],[80,64,72,1],[85,62,69,1],[88,59,66,1,.92],[88.5,57,64,1,.9],[87,55,62,1,.54],[89,53,60,1,.92],[90,51,58,1,.91],[89,47,54,1,.83],[86,45,51,1,.77],[84,42,48,1,.5],[85,39,45,1,.76],[83,36,42,1,.74],[74,30,34,2,.60]],padded,.78,0,32,true)
 b.box(0,71,-71,86,23,10,welt,4)
 b.box(-d*19,73,-77,17,10,4,'accent',1.4)
 b.box(0,-12,63,73,57,20,'oxide',6)
 // Rounded toe rand with a curved stitched edge and two raised flex ribs.
 form(b,[[-61,59,56,-155,.54],[-42,60,57,-155],[-23,58,55,-154],[-14,55,52,-153],[-10,51,49,-152,.88],[-7,44,40,-150],[-6,34,33,-147,.9]],toeSkin,.61)
 b.box(0,-36,-209,61,16,7,rubberRim,3)
 const seam=[[-54,-28,-169],[-49,-14,-164],[-32,-7,-159],[0,-5,-156],[32,-7,-159],[49,-14,-164],[54,-28,-169]]
 b.seam(seam,2.12,rubberRim);b.seam(seam.map(([x,y,z])=>[x,y+2.18,z-.8]),.88,edgeThread)
 for(let i=0;i<2;i++){
   const z=-169-i*8.7
   b.seam([[-37,-8,z],[-21,-5.5,z+1],[0,-5,z+1.8],[21,-5.5,z+1],[37,-8,z]],1.76,rubberRim)
 }
 // Work in tongue space. Keeping the eyelets and both sides of the laces
 // in this one frame prevents the crossovers from disappearing into the vamp.
 const tilt=.83,c=cos(tilt),t=sin(tilt)
 const at=(x,u,h)=>[x,25+c*u+t*h,-101+t*u-c*h]
 b.box(...at(0,0,0),76,112,26,lining,9,[tilt,0,0])
 for(const a of [-1,1]){
   b.box(...at(a*39,-1,6),17,115,17,nubuck,6,[tilt,0,0])
   b.seam([-52,-29,0,29,51].map(u=>at(a*44,u,14.6)),.93,edgeThread)
   b.side(54*a,[[24,-47],[45,35],[20,61],[-34,54],[-71,12],[-125,-22],[-81,-45]],11,welt,2)
   b.rod([a*50,7,0],[a*64,7,0],21,'oxide',20,16)
   b.rod([a*61,7,0],[a*66,7,0],12,guide,10,14)
 }
 for(let j=0;j<5;j++){
   const u=-45+j*21,w=32+j*.76
   for(const a of [-1,1]){
     b.rod(at(a*w,u,9),at(a*w,u,16),5.6,guide,5,10)
     b.rod(at(a*w,u,14),at(a*w,u,16.8),3.5,'void',3.25,10)
     if(j===4)continue
     const crown=20+2.9*a
     b.seam([at(a*w,u,16),at(a*24,u+3.5,18.5),at(0,u+10.5,crown),
       at(-a*24,u+17.5,18.5),at(-a*(w+.76),u+21,16)],2.48,cord)
   }
 }
 b.box(...at(0,47,14),59,12,5,welt,2,[tilt,0,0])
 b.box(...at(-d*14,47,17),17,5,2,'accent',.9,[tilt,0,0])
 b.finish()
}
export function flightLeg(root,s,d){
 const carrier=node(root,d<0?'Left leg':'Right leg'),p={}
 for(const [key,fn] of Object.entries({thigh,calf,joint,shoe})){
   const part=p[key]=node(carrier,key)
   fn(part,s,d)
 }
 return p
}
function belt(g,s){
 const b=batch(g,s,'Belt • harness')
 form(b,[[-82,132,82,5,.68],[-39,174,123,9],[40,176,123,6],[126,144,101],[187,119,83,17,.68]],'knit',.76,.48)
 for(let j=0;j<3;j++)band(b,133+j*17,145-j*4,106-j*2,12,j?'seal':'gun',6)
 band(b,66,180,131,67,'grip',6)
 for(const d of [-1,1]){
   b.box(d*90,66,-119,93,43,22,'band',4,[0,-d*.26,0])
   b.box(d*80,66,-129,26,70,14,'gun',4,[0,-d*.22,0])
   for(let j=0;j<3;j++)b.box(d*159,65,71-j*72,52,80,64,'leather',6)
   b.box(d*161,80,-85,43,63,26,'coal',4)
   b.box(d*161,90,-101,26,9,9,d>0?'accent':'light',1)
 }
 b.box(0,66,-133,104,64,26,'oxide',7)
 b.box(0,66,-147,75,43,12,'titan',4)
 b.box(0,66,-154,44,29,8,'void',2)
 for(let j=-1;j<=1;j++)b.box(j*9,66,-160,4,18,2,'accent',1,[0,0,.23])
 b.finish()
}
function cuirass(g,s){
 let b=batch(g,s,'Pressure shell • harness')
 form(b,[[68,138,94],[133,150,107],[205,146,98],[296,157,114],[386,187,131],[449,215,123],[502,202,108],[537,163,91],[555,82,68]],'fabric',.79,.54,32)
 form(b,[[199,148,101],[274,164,125],[417,199,138],[504,158,110],[543,99,93]],'coal',.65)
 for(let i=0;i<3;i++){
   const y=i*35+161
   b.face(-107-i*9,[[-120,y],[-92,y-16],[92,y-16],[120,y],[102,y+22],[-102,y+22]],18,i===2?'gun':'rubber2',3)
 }
 b.face(-130,[[-154,429],[-92,489],[96,489],[153,426],[125,291],[74,264],[-66,264],[-121,295]],32,'oxide',5)
 b.face(-148,[[-143,424],[-83,478],[83,478],[143,424],[83,327],[21,300],[-29,300],[-88,332]],20,ceramic,4)
 b.face(-159,[[-112,417],[-74,456],[76,456],[113,421],[52,356],[-45,356]],7,iron,3)
 b.face(-165,[[-70,410],[-42,438],[46,438],[70,410],[37,372],[-35,372]],7,'oxide',3)
 for(let i=-1;i<2;i++)b.box(i*16,404,-172,8,29,6,'light',1,[0,0,.29])
 for(const d of [-1,1]){
   b.seam([[d*118,185,-78],[d*146,294,-94],[d*155,454,-84],[d*128,534,-44],[d*127,514,77],[d*135,301,101]],27,'grip')
   b.seam([[d*110,189,-101],[d*139,301,-117],[d*149,457,-110],[d*117,551,-66],[d*120,550,60],[d*127,360,123]],6,'wireBlue')
   b.box(d*135,354,-125,58,107,30,'gun',6,[0,-d*.4,-d*.13])
   b.box(d*135,365,-142,36,42,12,'titan',3,[0,-d*.4,0])
   b.box(d*120,322,-143,31,13,9,'accent',2)
   b.oval(d*184,476,0,91,82,106,'knit')
   b.oval(d*192,493,6,88,63,108,'gun')
   b.oval(d*196,509,7,84,49,109,ceramic)
   b.box(d*267,500,-5,18,38,98,'plate',6)
   b.box(d*277,503,-14,5,22,63,d<0?'accent':'rubber',2)
   b.box(d*63,271,-135,86,63,37,'band',5)
   b.box(d*60,283,-158,83,36,15,'knit',4)
   b.box(d*60,262,-164,12,34,7,'seal',1)
   fastener(b,d*80,431,-164)
 }
 b.finish()
 const pack=node(g,'Personal life support')
 b=batch(pack,s,'Backpack')
 b.box(0,363,146,271,271,92,'grip',12)
 b.box(0,376,197,220,214,32,iron,9)
 b.box(0,411,219,204,90,18,'oxide',6)
 for(const d of [-1,1]){
   b.box(112*d,390,186,33,232,54,'paint',5)
   b.box(112*d,420,216,26,53,8,'accent',2)
   b.rod([d*144,289,154],[d*144,447,154],26,'gun',26,12)
   b.seam([[d*143,438,152],[d*137,504,146],[d*95,546,102],[d*70,586,80]],14,'seal')
 }
 for(let i=0;i<6;i++)b.box(0,295+i*13,219,152,6,12,'void',2)
 for(let i=0;i<4;i++)band(b,545+i*16,98-i*4,99-i*4,15,i?'seal':'titan')
 b.finish()
 print(pack,[0,413,229],158,51,[0,0,0],(c,w,h)=>{
   c.fillStyle='#deded6';c.font='bold 118px Barlow, sans-serif';c.textAlign='center';c.fillText('ORBIT   04',w/2,h/2,w)
 })
 return pack
}
function casque(g,s){
 const b=batch(g,s,'Helmet • sealed visor')
 form(b,[[-133,75,84,-16],[-93,103,118,-13],[-14,118,126,2],[65,107,118,14],[109,72,85,14],[125,28,32,9]],'grip',.83)
 form(b,[[-49,118,108,20],[29,126,132,12],[78,111,122,13],[109,86,90,12],[126,62,64,12],[132,33,28,12]],ceramic,.78,0,32)
 // Smoked wraparound glass with an inset reflective rim.
 for(const [z,m,k] of [[-47,'oxide',1.08],[-56,'titan',1.022],[-62,visor,1]]){
   form(b,[[-69,75*k,63*k,z-10],[-48,103*k,81*k,z-5],[12,114*k,90*k,z],[46,110*k,84*k,z+2],[55,98*k,68*k,z]],m,.69,0,40)
 }
 b.face(-137,[[-83,48],[-58,68],[-23,66],[-11,74],[37,74],[83,52],[42,45],[-9,42]],13,'oxide',2)
 b.box(0,83,-114,68,24,44,'coal',4)
 b.box(0,84,-137,54,11,7,'void',2)
 b.box(0,84,-141,34,4,3,'light',1)
 b.face(-128,[[-78,-67],[-39,-54],[-16,-42],[14,-42],[39,-54],[78,-67],[57,-111],[0,-134],[-56,-111]],32,'gun',3)
 b.face(-148,[[-47,-69],[-18,-51],[17,-51],[47,-69],[24,-114],[-23,-114]],13,'oxide',3)
 for(let j=0;j<4;j++)b.box(0,-72-j*10,-157,58-5*j,4,4,'void',1)
 for(const d of [-1,1]){
   const axis=(a,t,m,r,r2=r)=>b.rod([a*d,-11,6],[t*d,-11,6],r,m,r2,24)
   axis(91,126,'coal',71,63);axis(126,134,'titan',52,49);axis(134,139,'oxide',44);axis(139,141,'plate',32)
   for(let i=-1;i<=1;i++)b.box(142*d,-10,6+i*11,2,28,5,i?'rubber':'accent',1,[.3,0,0])
   b.side(106*d,[[-100,21],[-56,40],[-46,-16],[-57,-63],[-107,-107],[-131,-80],[-76,-53]],19,'paint',3)
   b.seam([[d*109,25,-75],[d*99,50,-95],[d*76,57,-124]],6,'accent')
   b.seam([[d*93,-75,-67],[d*72,-90,-111],[d*49,-98,-129]],11,'seal')
   fastener(b,d*66,-80,-144)
 }
 b.box(-109,37,48,22,99,41,'oxide',5)
 b.box(-109,74,71,14,16,8,'accent',2)
 b.finish()
}
export function flightCore(parent,s){
 const waist=node(parent,'Pelvic harness'),torso=node(parent,'Chest'),head=node(parent,'Flight helmet')
 belt(waist,s);const pack=cuirass(torso,s);casque(head,s)
 return {waist,torso,head,pack}
}
export function seatHardware(g,s){
 const b=batch(g,s,'Seat • restraint and pedals')
 b.box(0,676,98,471,78,396,'gun',12)
 b.box(0,722,87,414,72,368,'leather',15)
 b.box(0,1050,282,403,686,100,'oxide',14,[-.108,0,0])
 b.box(0,1070,241,368,580,84,'grip',20,[-.108,0,0])
 b.box(0,1493,321,291,226,104,'coal',14,[-.108,0,0])
 b.box(0,1486,257,258,186,82,'leather',18,[-.108,0,0])
 for(const d of [-1,1]){
   b.rod([160*d,35,128],[160*d,646,102],42,'gun',42)
   b.box(d*204,1040,236,59,635,142,'plate',12,[-.12,0,0])
   b.box(d*212,1254,233,53,199,145,'paint',7,[-.12,0,0])
   b.box(d*229,1069,226,34,43,164,'accent',6)
   b.box(d*155,317,-489+d*34,169,32,356,'gun',8,[.285,0,0])
   for(let j=0;j<6;j++)b.box(d*155,305+j*13,-373-j*45+d*34,142,7,16,'rubber',1,[.285,0,0])
   b.rod([d*155,44,-244],[d*155,282,-481],24,'titan',22)
   b.rod([d*155,67,-245],[d*155,197,-378],37,'gun',30)
   b.box(d*157,53,-271,100,72,167,'plate',5)
   b.rod([d*227,680,182],[d*325,868,-110],22,'titan')
   b.box(d*325,887,-164,155,80,357,'oxide',10)
   b.box(d*325,935,-164,150,39,344,'rubber',9)
 }
 b.box(0,35,-72,498,68,633,'oxide',12)
 b.finish()
}

// The near field terminates behind the bottom plane of the lens. The waist is continuous
// with the third-person belt. No helmet interior is submitted to the first-person pass.
export function chestInsert(parent,s){
 const g=node(parent,'AX-04 • chest facing'),b=batch(g,s)
 const facing=form(b,[[-64,132,98,-15,.55],[-22,170,132,-15,.65],[24,180,142,-14,.78],[63,181,146,-15,.92],[92,177,143,-12,.66],[117,171,128,-15],[138,169,120,-15],[149,164,118,-16,.54],[174,161,108,-12],[192,159,92,-18],[214,156,81,-15,.47]],cordura,.7,1)
 // Keep the join flush on the curved fly. A straight zipper hovered at the
 // waist when the camera looked almost vertically down in a crouch.
 for(const d of [-1,1]){
   const line=(x,z)=>Array.from({length:8},(_,j)=>{
     const k=3*(25*(j+1)+18),l=k+3*d
     const blend=x/Math.abs(facing[l])
     return [d*x,facing[k+1]+blend*(facing[l+1]-facing[k+1]),facing[k+2]+blend*(facing[l+2]-facing[k+2])-z]
   })
   b.seam(line(41,0),1.2,'seal')
   b.seam(line(43,.7),.52,'thread')
   b.seam(line(5,.2),1.6,'seal')
 }
 for(const d of [-1,1]){
   b.seam([[d*110,24,-58],[d*132,116,-73],[d*120,178,-57],[d*124,204,-32]],12,web)
 }
 b.finish()
 harness(g,s)
 return g
}
