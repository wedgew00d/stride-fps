// RELAY 06 / insulated field controls, overhead sectional gate and calibration bench.
// Geometry positions are in metres. The same transforms drive both the meshes and the hands.
import * as T from 'three'
import {batch,paint,label,surface,decal} from './art.mjs'
import {pilotSeat,pilotControls,pilotView} from '../model/pilot.mjs'
import {rot,ease} from '../model/interaction.mjs'
import {fingerTip,contactPose} from '../model/contact.mjs'
import {A,B,PANEL as Z,CONSOLE as C,DECK as D,LIP,marks,sampleRelay,jobs} from './relay.mjs'
const black=0x101a22,voids=0x08111c,blue=0x263a4c,teal=0x137a82,steel=0x5e7580,chrome=0x9daeb4,ceramic=0xd3d9d7
const hot=0xff6017,amber=0xffab26,ice=0x6cfff1,pi=Math.PI
function group(parent,x=0,y=0,z=0){
 const g=new T.Group()
 parent.add(g);g.position.set(x,y,z)
 return g
}
export function relayArt(scene,model,relay){
 const root=group(scene),panel=group(root,A,0,Z),gate=group(root,B,0,Z),bay=group(root,B,D,C)
 const powder=new T.MeshStandardMaterial({vertexColors:true,roughness:.54,metalness:.18,map:surface()})
 const metal=new T.MeshStandardMaterial({vertexColors:true,roughness:.33,metalness:.34})
 const flat=new T.MeshBasicMaterial({vertexColors:true})
 const lit=c=>new T.MeshBasicMaterial({color:c})
 
 function lamp(p,x,y,z,w,h,c=ice){
   const m=lit(c),o=new T.Mesh(new T.BoxGeometry(w,h,.004),m)
   o.position.set(x,y,z);p.add(o)
   return o
 }
 function paintOn(p,fn,dynamic=false){
   const b=batch(p)
   const box=(x,y,z,w,h,d,c,r=0,mat=powder,ang=null)=>b.box(x,y,z,w,h,d,c,mat,ang,r,mat===powder?.395:0)
   const rod=(a,e,r,c,r2=r,m=metal,n=20)=>b.rod(a,e,r,c,m,r2,n)
   const disk=(x,y,z,r,d,c,m=metal,n=24)=>rod([x,y,z-d/2],[x,y,z+d/2],r,c,r,m,n)
   const bolt=(x,y,z,r=.008)=>{
     disk(x,y,z,r*1.35,.003,black,powder,12);disk(x,y,z+.002,r,.004,chrome,metal,6)
     box(x,y,z+.0043,r*.95,.0018,.0009,black,0,metal,[0,0,.64])
   }
   const text=(s,x,y,z,w,h,fg='#ecf6f3',bg='',k=.76)=>decal(p,label(s,fg,bg,w/h,k),x,y,z,w,h,[0,0,0],false)
   fn({box,rod,disk,bolt,text})
   b.finish(!dynamic)
 }
 const hazard=paint(512,64,(g,w,h)=>{
   g.fillStyle='#19242d';g.fillRect(0,0,w,h)
   g.fillStyle='#ff9b22';g.transform(1,0,-.66,1,0,0)
   for(let n=-1;n<=8;n++)g.fillRect(64*n,0,32,64)
 })
 function stripe(p,x,y,z,w,h){
   return decal(p,hazard,x,y,z,w,h,[0,0,0],false)
 }
 // Fused bus. The cartridge moves on a shallow dogleg between two keyed wells.
 const cell=group(root),key=group(root,A+.104,1.505,Z+.081)
 const arm=group(root,A+.374,1.415,Z+.034),handle=group(root)
 paintOn(panel,({box,rod,disk,bolt,text})=>{
   box(0,1.46,-.34,1.1,2.92,.47,blue,.048)
   box(0,.52,-.022,1.088,1.04,.242,steel,.034)
   box(0,.61,.088,.94,.66,.18,blue,.024)
   for(let i=0;i<7;i++)box(0,.394+i*.061,.18,.724,.03,.027,black,.006)
   box(0,1.01,.041,1.075,.098,.29,black,.018)
   box(0,1.048,.097,1.056,.014,.169,chrome,.005,metal)
   stripe(panel,0,1.006,.187,.85,.037)
   box(0,1.453,-.083,1.064,.79,.163,black,.021)
   box(0,1.463,-.012,1.018,.697,.024,steel,.011,metal)
   box(0,1.447,.002,.978,.632,.016,blue,.007)
   for(const x of [-.302,-.10]){
     box(x,1.396,.014,.18,.345,.035,voids,.013)
     box(x,1.396,.033,.152,.303,.012,steel,.005,metal)
     box(x,1.396,.04,.135,.285,.011,black,.005)
     for(let j=-1;j<=1;j++){
       box(x+j*.034,1.379,.048,.013,.182,.008,0xad7835,.003,metal)
       box(x+j*.034,1.431,.052,.008,.041,.003,amber,0,metal)
     }
     for(const y of [1.231,1.561])box(x,y,.042,.138,.023,.03,chrome,.004,metal)
     text(x<-.2?'01    /    CELL':'BUS    +',x,1.606,.011,.158,.039)
   }
   // Recessed bays, printed legends and fastener caps.
   for(const x of [-.455,.455])for(const y of [1.159,1.731])bolt(x,y,.013,.009)
   text('AUX POWER    /    AX-04',-.203,1.174,.011,.312,.029,'#9bb7bc')
   box(.015,1.443,.018,.013,.465,.025,steel,.004)
   disk(.104,1.505,.025,.074,.032,black)
   disk(.104,1.505,.044,.062,.012,chrome)
   disk(.104,1.505,.052,.055,.011,voids)
   text('02   /   ARM',.104,1.606,.011,.142,.035)
   box(.104,1.302,.021,.141,.141,.032,black,.011)
   text('DC   /   24V',.104,1.186,.011,.113,.029,'#acbec5')
   for(let j=0;j<12;j++){
     const a=pi*j/6
     box(.104+.064*Math.sin(a),1.505+.064*Math.cos(a),.05,.003,.009,.003,j%3?steel:ceramic,0,flat,[0,0,-a])
   }
   for(let i=-1;i<2;i++)box(.104,1.30+i*.026,.039,.090,.016,.011,blue,.003)
   box(.308,1.398,.017,.161,.366,.017,black,.008)
   box(.308,1.398,.027,.121,.32,.016,voids,.007)
   for(const x of [.251,.365])for(let j=0;j<9;j++)box(x,1.277+j*.03,.038,j%4===0?.023:.011,.003,.003,chrome)
   text('03   /   GATE',.309,1.635,.011,.163,.037)
   text('OPEN',.309,1.185,.011,.123,.031,'#ff9138')
   for(const x of [-.513,.513]){
     box(x,1.46,.001,.035,.81,.166,ceramic,.013)
     box(x,1.454,.086,.02,.216,.009,hot,.002)
   }
   box(0,1.879,-.031,1.10,.117,.312,blue,.024)
   box(0,1.824,.057,.918,.015,.102,ice,.004,flat)
   box(0,2.209,-.077,1.074,.48,.12,ceramic,.022)
   text('RELAY',-.097,2.212,-.015,.638,.248,'#172e3b')
   text('06',.347,2.212,-.015,.24,.24,'#ff6115','#142430',.71)
   for(let i=0;i<3;i++)box(0,2.52+.089*i,-.072,.949,.063,.071,steel,.008)
   for(const x of [-.409,.414])rod([x,1.918,-.01],[x,1.982,-.01],.031,black)
 })
 // Illuminated phase indicators have both position and colour cues.
 const bus=[0,1,2].map(i=>lamp(panel,.104,1.274+i*.026,.045,.073,.009))
 const lights=[-.302,.104,.309].map(x=>lamp(panel,x,1.7,.013,.147,.013))
 const socketLight=lamp(panel,-.1,1.7,.013,.16,.013)
 const keyLight=lamp(key,0,.001,-.0018,.036,.006)
 paintOn(key,({disk})=>{
   disk(0,0,-.014,.046,.024,hot,powder,36)
   disk(0,0,-.001,.034,.002,0xec4314,powder,36)
 },true)
 paintOn(cell,({box,rod,bolt,text})=>{
   box(0,0,-.078,.123,.268,.059,black,.011)
   box(0,0,-.045,.13,.258,.033,hot,.008)
   for(const sy of [-1,1]){
     box(0,.106*sy,-.028,.132,.049,.047,ceramic,.008)
     box(0,.084*sy,-.004,.059,.023,.042,steel,.006,metal)
     for(const sx of [-1,1])bolt(sx*.049,.108*sy,-.003,.006)
   }
   rod([0,-.087,0],[0,.087,0],.016,black)
   for(let i=-3;i<=3;i++)rod([0,i*.017-.003,0],[0,i*.017+.002,0],.0175,blue)
   text('C  17',0,-.109,-.002,.060,.023,'#22323d')
   box(.05,0,-.025,.009,.145,.009,amber,.003,flat)
 },true)
 paintOn(arm,({box,rod})=>{
   rod([-.018,0,0],[.04,0,0],.028,chrome)
   box(0,.09,0,.027,.191,.026,steel,.007,metal)
   box(.013,.099,0,.007,.092,.012,black)
   rod([-.066,.176,0],[.014,.176,0],.012,blue)
 },true)
 paintOn(handle,({rod,box})=>{
   rod([0,-.077,0],[0,.077,0],.0176,hot,.0185,powder)
   for(let i=-4;i<=4;i++)rod([0,.012*i,0],[0,.012*i+.002,0],.0187,0xbb390b)
   for(const s of [-1,1])rod([0,.07*s,0],[0,.084*s,0],.023,black)
   box(0,.073,.021,.017,.007,.004,amber,0,flat)
 },true)

 const sections=[]
 const gateLights=[]
 paintOn(gate,({box,rod,text,bolt})=>{
    box(1.20,1.48,-.29,.40,2.96,.58,steel,.035)
    box(1.20,1.36,.014,.332,2.65,.09,blue,.033)
    for(const x of [-1,1]){
      box(x*1.007,1.26,-.22,.096,2.52,.32,black,.013)
      box(x*1.014,1.26,-.054,.052,2.52,.035,chrome,.007,metal)
      for(let j=0;j<8;j++)bolt(x, .136+.295*j,-.036,.012)
      box(x*1.083,1.34,.02,.031,2.03,.014,hot,.004)
      gateLights.push(lamp(gate,x*1.10,2.313,.09,.036,.311))
    }
    box(0,2.818,-.30,2.045,.682,.654,black,.019)
    box(-.35,3.071,-.285,3.56,.398,.782,ceramic,.041)
    box(-.35,2.898,.094,3.538,.061,.045,hot,.01)
    box(.293,2.7,.012,2.218,.289,.158,blue,.024)
    text('06   /   FLIGHT  CONTROL',.162,2.693,.093,1.794,.22)
    box(0,2.51,-.054,1.87,.024,.084,ice,0,flat)
    for(let j=0;j<3;j++)box(1.211,1.622-.153*j,.067,.169,.059,.028,hot,.008,powder,[0,0,-.56])
    for(const sign of [-1,1]){
      const x=1.292*sign
      box(x,.077,-1.92,.1,.154,2.81,steel,.017)
      box(x,.158,-1.92,.062,.016,2.81,hot)
      // Rails are part of the waist-high deck, not invisible barriers in the approach.
      for(let j=0;j<3;j++){
         const z=-3.73-1.59*j
         rod([x,D,z],[x,D+.94,z],.037,steel)
         box(x,D+.066,z,.13,.132,.128,black,.009)
      }
      for(const h of [.56,.915])rod([x,D+h,-3.728],[x,D+h,-6.91],.03,h>.7?hot:steel)
      box(x,.646,-5.30,.19,1.28,3.84,blue,.019)
    }
    box(0,D/2,LIP-Z-1.92,2.78,D,3.84,teal,.029)
    box(0,D-.042,LIP-Z,2.74,.084,.048,ceramic,.013)
    box(0,.56,LIP-Z,2.39,.87,.032,blue,.019)
    text('04   /   CLIMB',0,.548,LIP-Z+.018,1.18,.249)
    for(const x of [-.938,.938])for(const s of [-1,1])
      box(x+s*.073,.574,LIP-Z+.022,.2,.05,.012,hot,0,flat,[0,0,-s*.558])
    for(let j=0;j<4;j++)box(0,.009,-.63-.78*j,1.37,.012,.064,0xfda022)
    for(const s of [-1,1])for(let j=0;j<2;j++)
      box(.216*s,.019,.105-.66*j,.535,.012,.085,ceramic,0,powder,[0,-s*.53,0])
    box(-1.53,.018,.93,.972,.006,.052,hot)
    box(-.733,.018,.93,.64,.006,.052,hot)
 })
 for(let j=0;j<8;j++){
    const o=group(gate);sections.push(o)
    paintOn(o,({box,bolt,text})=>{
       box(0,0,0,1.956,.305,.12,blue,.014)
       box(0,0,.054,1.84,.267,.025,j===0||j===7?steel:0x506372,.01)
       for(const s of [-1,1])bolt(s*.879,0,.069,.014)
       if(j===0||j===7)stripe(o,0,0,.068,1.53,.083)
       if(j===4)text('ACCESS   /   06',0,0,.069,1.1,.251,'#f4f4ef')
       if(j===3)box(0,.031,.067,.388,.036,.021,black,.008)
    },true)
 }
 const seal=lamp(sections[3],0,.031,.078,.36,.013)
 const station=makeStation(bay),{controls,instruments}=station
 const pad=fingerTip(model.arms.right.hand)
 const hands={
   cell:{left:{socket:cell,twist:rot(-.05,-.105,.053),open:120}},
   push:{right:{socket:key,tip:pad,twist:rot(-.28,.28,1.04),open:88,clear:111}},
   lever:{right:{socket:handle,twist:rot(-.075,.045,-.06),open:104}},
   pilot:controls.hands
 }
 function sync(camera){
   const s=relay.state,c=relay.current,p=sampleRelay(s,c)
   cell.position.set(...p.cell);cell.rotation.z=.094*p.lift;cell.rotation.y=-.15*p.lift
   key.position.z=Z+.081-p.depth*.017
   handle.position.set(...p.lever);arm.rotation.x=p.angle
   for(const [i,l] of lights.entries())l.material.color.setHex(s.phase>i?ice:s.phase===i?amber:steel)
   for(let i=0;i<3;i++)bus[i].material.color.setHex(s.phase>=2||s.phase===1&&i===0?ice:steel)
   socketLight.material.color.setHex(s.phase?ice:hot)
   keyLight.material.color.setHex(s.phase>1?ice:0xffe6aa)
   for(const l of [...gateLights,seal])l.material.color.setHex(s.phase>=3?ice:hot)
   for(let i=0;i<sections.length;i++){
     const o=sections[i],h=(i+.5)*.31+relay.door.lo,turn=Math.min(pi/2,Math.max(0,h-2.47)/.30)
     o.position.set(0,Math.min(2.47,h)+Math.sin(turn)*.30,-.24-.30*(1-Math.cos(turn))-Math.max(0,h-2.47-.30*pi/2))
     o.rotation.x=-turn
   }
   station.update(s,camera)
   return c?contactPose(camera,c,hands[c.id]):null
 }
 // The inspector gets independent transforms. Seeking cannot touch the live station.
 let inspection
 function preview(camera,tick,last,showCabin){
   if(!inspection){
     const mount=new T.Group()
     inspection={mount,...makeStation(mount)}
   }
   const {mount,controls,update}=inspection
   const {clip,stand}=jobs[3],release=last-clip.end+clip.latch
   const t=Math.min(tick,clip.latch)+Math.max(0,tick-release)
   const progress=ease(clip.latch,release,tick)
   const signal=Math.sin(2*pi*progress),deflection=Math.sin(pi*progress)
   const state={phase:3,u:-.92*signal,v:.7*deflection,x:-.53*deflection,y:.18*deflection,score:0}
   const track={clip,tick:t}
   const eye=pilotView({pitch:stand.pitch,y:1.666,roll:0,fov:70.53},track)
   camera.position.set(0,eye.y,pilotSeat.setback)
   camera.rotation.set(eye.pitch,0,0,'YXZ')
   camera.fov=eye.fov;camera.updateProjectionMatrix();camera.updateMatrixWorld()
   mount.matrixAutoUpdate=false;mount.matrix.identity();mount.updateMatrixWorld(true)
   update(state,camera)
   const contact=contactPose(camera,track,controls.hands)
   contact.stash=contact.projection=1
   // Keep just the joysticks when orbiting, so the instrument panel cannot hide the palms.
   for(const part of mount.children)part.visible=showCabin||controls.sticks.some(k=>part===k.pivot)
   mount.matrix.copy(camera.matrixWorldInverse);mount.updateMatrixWorld(true)
   return {mount,contact}
 }
 return {root,sync,hands,instruments,controls,preview}
 function makeStation(bay){
   // Two armrest pods leave a recess in front of the seat. The camera looks up at handover.
   const controls=pilotControls(bay)
   for(const {side:s,socket} of controls.sticks){
     paintOn(socket,({box,rod,disk,bolt})=>{
       rod([0,-.152,0],[0,.042,0],.017,black)
       for(let j=-3;j<4;j++)rod([0,j*.015,0],[0,j*.015+.003,0],.0176,blue)
       rod([0,-.092,0],[0,-.063,0],.024,steel,.018)
       box(0,.063,0,.062,.047,.064,blue,.01)
       box(0,.082,0,.053,.016,.061,chrome,.006,metal)
       disk(-s*.012,.069,.031,.009,.006,hot)
       box(s*.013,.069,.033,.013,.006,.004,ice,.001,flat)
       bolt(s*.019,.051,.033,.004)
     },true)
   }
   const instruments=group(bay,0,pilotSeat.eye,-1.08)
   paintOn(bay,({box,rod,text,bolt,disk})=>{
     // Dash, centre well and the two padded side supports.
     box(0,.421,-.115,1.17,.842,.388,blue,.041)
     box(0,.475,.074,1.026,.573,.063,black,.032)
     text('05   /   LINK',0,.622,.109,.481,.113)
     for(let i=0;i<5;i++)box(0,.34+i*.038,.108,.42,.018,.026,steel,.007)
     box(0,.862,-.138,1.44,.106,.476,ceramic,.025)
     box(0,.882,.077,1.38,.041,.072,blue,.012)
     box(0,.896,-.6,1.73,.14,.58,black,.028)
     box(0,.94,-.691,1.62,.12,.346,blue,.016)
     box(0,.971,-.512,.98,.07,.084,black,.013)
     for(let i=-12;i<=12;i++)box(i*.036,.973,-.469,.019,i%4?.006:.018,.003,i?ice:hot,0,flat)
     for(const s of [-1,1]){
       const x=s*pilotSeat.side,z=pilotSeat.depth,h=pilotSeat.height
       box(x,.928,-.004,.216,.088,.44,blue,.023)
       box(x,.969,-.004,.199,.04,.425,black,.015)
       box(s*.384,.936,.206,.166,.102,.238,steel,.026)
       box(s*.384,.998,.248,.149,.059,.175,black,.026)
       for(let j=0;j<4;j++)box(s*.386,1.027,.224+j*.028,.112,.004,.006,blue,.001)
       for(let i=0;i<5;i++)rod([x,h-.03+i*.014,z],[x,h-.016+i*.014,z],.085-.012*i,i===0?chrome:black,.073-.012*i)
       box(x,.989,-.106,.151,.024,.135,steel,.008)
       for(let i=-1;i<=1;i++)box(x+s*i*.044,1.01,-.106,.034,.03,.097,i===1?hot:blue,.005)
       box(s*.59,.93,-.055,.188,.069,.242,blue,.016)
       for(let j=0;j<4;j++){
         box(s*.591,.972,-.145+j*.054,.147,.026,.038,black,.007)
         box(s*.607,.986,-.145+j*.054,.095,.005,.014,j===1?amber:steel,.002,flat)
       }
       // Canopy spars, rubber seals and exposed rails.
       box(1.119*s,1.316,-1.17,.116,2.632,.266,blue,.02)
       box(1.061*s,1.594,-1.086,.067,1.5,.083,black,.014)
       box(1.098*s,1.594,-1.013,.045,1.426,.045,chrome,.007,metal)
       box(s*.982,1.61,-.892,.104,1.55,.155,black,.018,powder,[0,0,-s*.142])
       box(s*.992,1.61,-.805,.052,1.525,.033,steel,.009,metal,[0,0,-s*.142])
       rod([s*.813,.946,-.74],[s*1.015,2.268,-.74],.018,voids)
       for(const k of [-1,1]){
         box(s*(.984+k*.074),1.61+k*.505,-.787,.131,.093,.053,blue,.008,powder,[0,0,-s*.142])
         bolt(s*(.984+k*.074),1.61+k*.505,-.756,.015)
         box(s*(.934+k*.074),1.61+k*.505,-.754,.011,.071,.005,hot,.002)
       }
       // Pilot-side cheek panels keep the bright range targets out of the margins.
       box(s*1.118,1.58,-.753,.333,1.58,.14,blue,.027,powder,[0,-s*.87,0])
       box(s*1.099,1.58,-.688,.248,1.517,.084,black,.019,powder,[0,-s*.87,0])
       for(let j=-1;j<=1;j++){
         const y=1.57+.46*j
         box(s*1.099,y,-.641,.208,.415,.045,blue,.016,metal,[0,-s*.87,0])
         box(s*1.073,y,-.629,.171,.337,.031,black,.008,powder,[0,-s*.87,0])
         for(let k=-2;k<3;k++)box(s*1.058,y+.05*k,-.614,.109,.02,.013,j===1&&k===1?hot:steel,.003,metal,[0,-s*.87,0])
       }
       // Shock struts taper toward the upper rail.
       rod([s*.65,.934,-.448],[s*.95,1.361,-.859],.046,steel)
       rod([s*.65,.934,-.448],[s*.792,1.136,-.643],.066,black)
       rod([s*.822,2.261,-1],[s*1.089,2.058,-.977],.054,blue)
       box(s*.781,1.004,-.668,.258,.207,.163,blue,.026,powder,[0,-s*.44,0])
       disk(s*.776,1.037,-.545,.035,.027,black)
       disk(s*.776,1.037,-.526,.022,.014,hot)
     }
     box(0,.439,-1.165,2.32,.903,.243,blue,.013)
     box(0,.919,-1.101,2.26,.128,.211,black,.023)
     box(0,2.45,-1.176,2.336,.346,.246,blue,.026)
     box(0,2.288,-1.042,2.26,.14,.166,black,.013)
     box(0,2.311,-.916,1.966,.124,.168,blue,.029)
     box(0,2.245,-.951,1.83,.021,.071,steel,.006)
     text('ORBIT     /     FLIGHT   CALIBRATION',0,2.532,-1.049,1.42,.1)
     for(const s of [-1,1]){
       box(.679*s,2.303,-.827,.444,.098,.034,black,.012)
       for(let j=0;j<9;j++)box(s*(.51+.041*j),2.301,-.808,.024,.048,.004,j===4?teal:steel,0,flat)
       bolt(.94*s,2.303,-.824,.017)
     }
   })
   // A smoked windscreen keeps the surrounding range visible. Only the projected
   // symbology scales with aspect. Nothing moves the frame, the grips or the glass.
   const glassMap=paint(1024,640,(g,w,h)=>{
     const tint=g.createLinearGradient(0,0,0,h)
     tint.addColorStop(0,'rgba(4,18,31,.85)')
     tint.addColorStop(.42,'rgba(4,24,38,.57)')
     tint.addColorStop(.7,'rgba(6,29,38,.65)')
     tint.addColorStop(1,'rgba(3,17,26,.94)')
     g.fillStyle=tint;g.fillRect(0,0,w,h)
     g.lineWidth=1;g.strokeStyle='rgba(118,220,220,.14)'
     for(let j=0;j<=32;j++){
       g.beginPath();g.moveTo(32*j,0);g.lineTo(32*j,h);g.stroke()
       g.beginPath();g.moveTo(0,32*j);g.lineTo(w,32*j);g.stroke()
     }
   })
   const glass=decal(bay,glassMap,0,pilotSeat.eye,-1.12,2.22,1.378,[0,0,0],false)
   glass.material.side=T.DoubleSide;glass.renderOrder=-3
   const display=paint(1280,736,(g,w,h)=>{
     g.translate(w/2,h/2)
     // Flight marks are open at the centre and legible against a changing background.
     g.shadowColor='#00141b';g.shadowBlur=5
     for(const s of [-1,1]){
       g.scale(s,1);g.fillStyle='#b6e9df'
       for(let k=-4;k<=4;k++){
         const major=k%2===0,span=major?55:31
         g.fillRect(464-span,77*k-1,span,2)
         if(major)g.fillRect(462,77*k-4,2,9)
       }
       g.fillRect(625,-198,2,396)
       for(let k=-8;k<=8;k++)g.fillRect(626-(k%2?7:14),24*k-1,k%2?7:14,2)
       for(let k=1;k<=10;k++)g.fillRect(32*k,-281,2,k%5?7:15)
       g.fillRect(88,0,103,2);g.fillRect(88,0,2,8)
       g.scale(s,1)
     }
     g.shadowBlur=0
     g.fillStyle='#0a202c';g.fillRect(-580,-351,298,52);g.fillRect(366,-351,216,52)
     g.fillStyle='#77ffed';g.fillRect(-580,-351,6,52)
     g.font='bold 30px Barlow';g.fillText('AX   06     /     TRIM',-554,-314)
     g.font='bold 24px Barlow';g.fillStyle='#cff8ee'
     g.shadowColor='#00141b';g.shadowBlur=4
     g.fillText('ROLL',-466,337);g.fillText('PITCH',427,337)
   })
   decal(instruments,display,0,0,.01,2.112,1.214,[0,0,0],false)
   const dots=marks.map((_,i)=>lamp(instruments,.677+i*.111,.527,.018,.089,.025))
   function ring(r,w,color,z){
     const o=new T.Mesh(new T.RingGeometry(r-w,r,64),lit(color))
     o.position.z=z;instruments.add(o);return o
   }
   const outline=ring(.122,.024,voids,.032),goal=ring(.116,.013,amber,.034),pulse=ring(.124,.008,ice,.025)
   const cursor=group(instruments,0,0,.035)
   paintOn(cursor,({box})=>{
     for(const a of [-1,1]){
        box(.079*a,0,-.007,.086,.023,.003,voids,0,flat)
        box(0,.049*a,-.007,.022,.064,.003,voids,0,flat)
        box(.079*a,0,0,.072,.011,.007,ice,0,flat)
        box(0,.049*a,0,.008,.054,.006,ice,0,flat)
     }
     box(0,0,-.007,.034,.034,.003,voids,0,flat)
     box(0,0,0,.021,.021,.004,0xf6ffff,0,flat)
   },true)
   const clear=decal(instruments,label('LINK   ESTABLISHED','#78ffe0','#153a42',6.6,.78),0,0,.036,1.28,.194,[0,0,0],false)
   // Follow the live input after the hands pass below the sill.
   const roll=lamp(bay,-.674,2.301,-.803,.026,.054)
   const pitch=lamp(bay,.674,2.301,-.803,.026,.054)
   function update(s,camera){
     controls.drive(s.u,s.v)
     roll.position.x=-.674+.164*s.u;pitch.position.x=.674+.164*s.v
     instruments.scale.setScalar(Math.min(1,camera.aspect/1.36))
     const mark=marks[s.score],done=!mark
     for(let i=0;i<dots.length;i++)dots[i].material.color.setHex(i<s.score?ice:i===s.score?amber:steel)
     outline.visible=goal.visible=cursor.visible=!!mark&&s.phase===3
     goal.material.color.setHex(s.dwell?ice:amber)
     if(mark){outline.position.set(...mark,.032);goal.position.set(...mark,.034)}
     cursor.position.set(s.x,s.y,.035)
     clear.visible=done
     pulse.visible=s.pulse>0&&s.score>0
     if(pulse.visible){pulse.position.set(...marks[s.score-1],.025);pulse.scale.setScalar(1+1.08*(1-s.pulse/.36))}
   }
   return {controls,instruments,update}
 }
}
