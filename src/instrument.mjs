import {stowTransform,moveAssembly} from '../model/stow.mjs'
import * as T from 'three'
import {batch,decal,label,paint,surface} from './art.mjs'
import {handling} from './handling.mjs'
import {damp,clamp} from '../kit/controller.mjs'

// Optics and hands have their own projection. The hit test always originates at the main camera.
export function instrument(){
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(58,1,.025,3)
  const rig=new T.Group();scene.add(rig)
  const long=new T.Group(),support=new T.Group();rig.add(long,support)
  let b=batch(long)
  const coat=new T.MeshStandardMaterial({vertexColors:true,roughness:.46,metalness:.32,map:surface()})
  const metal=new T.MeshStandardMaterial({vertexColors:true,metalness:.56,roughness:.26})
  const rubber=new T.MeshStandardMaterial({vertexColors:true,roughness:.78,metalness:.09})
  const lit=new T.MeshBasicMaterial({vertexColors:true})
  const carbon=0x17202b,edge=0x435162,iron=0x212b32,deep=0x0b1016,ivory=0xd6d8cf,accent=0xff5814
  const box=(x,y,z,w,h,d,c,m=coat,r=.003,rot=null)=>b.box(x,y,z,w,h,d,c,m,rot,r,m===coat?.095:0)
  const rod=(a,z,r,c,m=metal,r2=r,n=12)=>b.rod(a,z,r,c,m,r2,n)
  function barrel(z,d,r,c,m,n=12,y=.0){rod([0,y,z-d*.5],[0,y,z+d*.5],r,c,m,r,n)}
  function bolt(x,y,z,r=.004){
    const s=Math.sign(x)
    rod([x,y,z],[x+s*.0028,y,z],r,edge,metal,r,8)
    rod([x+s*.0028,y,z],[x+s*.0032,y,z],r*.51,deep,rubber,r*.5,6)
  }
  // Receiver, battery spine and recessed top rail.
  box(0,-.022,-.383,.109,.137,.369,carbon,coat,.015)
  box(0,-.014,-.442,.126,.107,.295,ivory,coat,.014)
  box(0,-.006,-.344,.135,.09,.14,iron,coat,.012)
  box(0,-.012,-.273,.128,.092,.06,accent,coat,.01)
  box(0,.024,-.414,.09,.05,.324,deep,rubber,.008)
  box(0,.047,-.421,.067,.014,.326,edge,metal,.004)
  box(0,-.036,-.197,.11,.12,.136,carbon,rubber,.011)
  box(0,-.005,-.223,.119,.088,.075,edge,metal,.012)
  box(0,.028,-.3,.098,.024,.073,carbon,metal,.005)
  for(let i=0;i<5;i++)box(0,.042,-.3+i*.008,.072,.005,.004,edge,metal,.001)
  for(let i=0;i<9;i++)box(0,.058,-.548-i*.02,.055,.009,.012,carbon,metal,.002)
  for(const s of [-1,1]){
    box(s*.057,-.02,-.469,.018,.019,.136,0x090f12,rubber,.005)
    box(s*.066,-.016,-.47,.002,.006,.10,edge,metal,.001)
    box(s*.061,.015,-.476,.009,.008,.142,accent,coat,.002)
    box(s*.064,-.013,-.364,.012,.05,.063,deep,rubber,.005)
    box(s*.07,-.012,-.365,.008,.039,.051,edge,metal,.003)
    for(let i=0;i<6;i++)box(s*.074,-.012,-.384+i*.008,.003,.03,.003,carbon,rubber,.0008)
    for(const [yy,zz] of [[.013,-.421],[-.043,-.435],[-.041,-.495],[.009,-.327]])bolt(s*.065,yy,zz)
    const sideRot=[0,s*Math.PI/2,0]
    decal(long,label('SR     /     17','#20303d','',5,1),s*.0645,-.042,-.536,.059,.011,sideRot)
  }
  box(0,-.036,-.129,.102,.112,.014,deep,rubber,.009)
  box(0,-.036,-.121,.081,.093,.004,iron,rubber,.004)
  for(let j=0;j<6;j++)box(0,-.071+j*.014,-.117,.062,.006,.006,carbon,metal,.001)
  for(const k of [-1,1])box(k*.046,-.009,-.126,.006,.032,.006,accent,coat,.002)
  // Octagonal handguard, muzzle brake, vents, locator lights.
  barrel(-.74,.37,.039,deep,rubber,12)
  barrel(-.71,.275,.055,edge,metal,8)
  box(0,-.002,-.711,.11,.093,.261,iron,coat,.012)
  box(0,.018,-.702,.098,.056,.243,ivory,coat,.01)
  box(0,.048,-.716,.044,.01,.24,carbon,metal,.003)
  for(let i=0;i<13;i++)box(0,.056,-.582-i*.019,.058,.008,.011,edge,metal,.001)
  for(const s of [-1,1]){
    for(let i=0;i<8;i++){
      box(s*.049,.02,-.617-i*.025,.008,.016,.016,deep,rubber,.002,[.39,0,0])
      box(s*.053,.019,-.617-i*.025,.001,.004,.012,i<3?0x7bffed:0x76848a,i<3?lit:metal,0)
    }
    box(s*.055,-.016,-.707,.009,.011,.216,accent,coat,.002)
    box(s*.054,.032,-.568,.018,.041,.04,carbon,metal,.005)
    bolt(s*.063,.032,-.568,.008)
  }
  for(const [z,r,d,c,m] of [[-.844,.063,.028,accent,coat],[-.879,.049,.039,carbon,metal],[-.912,.031,.051,edge,metal],[-.96,.042,.061,carbon,metal],[-.951,.044,.012,accent,coat],[-.978,.043,.009,edge,metal]])barrel(z,d,r,c,m)
  box(0,.063,-.84,.022,.048,.026,deep,metal)
  box(0,.087,-.84,.011,.004,.013,0x9afffe,lit)
  // Open reflex sight. Clear aperture stays centered exactly at full ADS.
  const sight=-.454
  box(0,.067,sight,.111,.038,.144,carbon,metal,.006)
  box(0,.061,sight+.072,.098,.023,.024,edge,metal,.004)
  box(0,.083,sight,.10,.014,.112,deep,rubber,.004)
  for(const s of [-1,1]){
    box(s*.049,.12,sight,.013,.086,.078,edge,metal,.004)
    box(s*.046,.122,sight+.041,.013,.08,.009,deep,rubber,.002)
    box(s*.049,.146,sight-.01,.016,.031,.05,accent,coat,.003)
    box(s*.04,.165,sight,.014,.032,.079,carbon,metal,.003,[0,0,s*.728])
    box(s*.033,.093,sight+.036,.027,.019,.029,deep,rubber,.003)
    box(s*.033,.093,sight+.052,.014,.003,.002,0x9efff6,lit,.0005)
    rod([s*.05,.1,sight],[s*.065,.1,sight],.018,iron)
    bolt(s*.065,.1,sight,.013)
  }
  box(0,.175,sight,.071,.012,.078,carbon,metal,.003)
  box(0,.176,sight+.039,.057,.006,.004,edge,metal,.001)
  box(0,.177,sight+.04,.021,.002,.003,accent,coat,.0005)
  box(0,.064,-.35,.071,.027,.042,deep,rubber,.005)
  box(0,.068,-.328,.061,.015,.003,carbon,metal,.001)
  const glass=new T.Mesh(new T.PlaneGeometry(.085,.082),new T.MeshBasicMaterial({color:0x25c1df,opacity:.108,transparent:true,depthWrite:false}))
  glass.position.set(0,.13,sight);long.add(glass)
  let lastAmmo=-1
  const leds=paint(256,56,()=>{})
  function digits(n){
    if(n===lastAmmo)return
    lastAmmo=n
    const g=leds.image.getContext('2d'),w=256,h=56
    g.fillStyle='#0a191f';g.fillRect(0,0,w,h)
    g.fillStyle=n<=6?'#ff8b45':'#a9feee';g.font='bold 40px Barlow'
    g.fillText(String(n).padStart(2,'0'),10,43)
    for(let i=0;i<Math.ceil(12*n/30);i++)g.fillRect(69+i*15,14,9,30)
    leds.needsUpdate=true
  }
  digits(30)
  b.finish(false);b=batch(support)
  decal(long,leds,0,.066,-.325,.057,.012,[0,0,0],false)
  // Anatomical support hand with palm, thumb, segmented knuckles, cuff and layered sleeve.
  const fabric=0x344858,palm=0x203140,pad=0x546771
  function capsule(a,z,r,c,r2=r){
    rod(a,z,r,c,rubber,r2,10)
    b.add(new T.SphereGeometry(r2,10,7),...z,c,rubber)
  }
  capsule([-.40,-.356,-.29],[-.176,-.179,-.58],.112,fabric,.073)
  capsule([-.176,-.179,-.58],[-.10,-.11,-.674],.072,palm,.058)
  rod([-.25,-.233,-.49],[-.22,-.209,-.527],.10,accent,coat,.091)
  rod([-.195,-.192,-.55],[-.16,-.157,-.604],.086,deep,rubber,.074)
  rod([-.177,-.174,-.58],[-.165,-.164,-.594],.081,pad,coat,.078)
  box(-.195,-.127,-.591,.086,.032,.063,carbon,metal,.008,[.36,-.46,.29])
  box(-.196,-.11,-.588,.059,.005,.034,0x457884,coat,.002,[.36,-.46,.29])
  capsule([-.101,-.11,-.668],[-.06,-.058,-.711],.054,palm,.047)
  box(-.089,-.06,-.71,.054,.08,.112,palm,rubber,.018,[.1,-.1,.23])
  for(let i=0;i<4;i++){
    const z=-.765+i*.032,x=-.06+i*.002
    capsule([x,-.072,z],[.021,-.068,z],.017,palm,.016)
    capsule([.021,-.068,z],[.053,-.034,z-.009],.015,palm,.014)
    box(-.112+i*.002,-.058,z+.007,.019,.038,.026,pad,rubber,.007,[.1,.25,.26])
  }
  capsule([-.095,-.05,-.648],[-.081,-.004,-.705],.023,palm,.021)
  capsule([-.081,-.004,-.705],[-.059,.019,-.748],.021,pad,.019)
  box(-.091,-.01,-.711,.018,.021,.03,iron,rubber,.005,[.27,-.24,.22])
  // Reinforced back of the glove and a double seam above the wrist.
  for(let j=0;j<3;j++){
    box(-.101,-.05-j*.016,-.657+j*.009,.037,.011,.024,pad,rubber,.004,[.45,-.27,.28])
  }
  rod([-.134,-.129,-.638],[-.12,-.114,-.65],.063,carbon,rubber,.060)
  rod([-.159,-.154,-.608],[-.15,-.145,-.617],.072,accent,coat,.070)
  b.finish(false)
  const pose=handling(scene,rig,{long,support,coat,metal,rubber,lit})
  const key=new T.DirectionalLight(0xffecd8,2.56);key.position.set(2,4,-1)
  const rim=new T.DirectionalLight(0xd4eeff,2.23);rim.position.set(-3,1,-3)
  scene.add(key,rim,new T.HemisphereLight(0xc3dfff,0xa5a0a0,1.56))
  const flash=new T.PointLight(0xff9245,0,.84,1.3);flash.position.set(0,.057,-1.03);rig.add(flash)
  const sprite=new T.Sprite(new T.SpriteMaterial({map:paint(128,128,g=>{
    const radial=g.createRadialGradient(64,64,2,64,64,62)
    for(const [u,c] of [[0,'#ffffff'],[.09,'#fff6c8'],[.25,'#ff9534c9'],[1,'#ff771100']])radial.addColorStop(u,c)
    g.fillStyle=radial;g.fillRect(0,0,128,128)
    g.fillStyle='#fffbd7bf'
    for(let i=0;i<9;i++){
      g.translate(64,64);g.rotate(.71);g.translate(-64,-64)
      g.beginPath();g.moveTo(61,63);g.lineTo(64,8+17*Math.sin(i*24));g.lineTo(67,63);g.fill()
    }
  }),transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  sprite.position.set(0,.02,-1.018);rig.add(sprite)
  let kick=0,glow=0,swayX=0,swayY=0,lastYaw,lastPitch
  const carry=new T.Matrix4()
  function draw(renderer,s,v,eye,dt,aspect,time,amount,state,sample,lower=0){
    if(sample){kick=sample.kick;glow=sample.glow;cam.fov=sample.fov??58;cam.updateProjectionMatrix()}else if(cam.fov!==58){cam.fov=58;cam.updateProjectionMatrix()}
    if(cam.aspect!==aspect){cam.aspect=aspect;cam.updateProjectionMatrix()}
    const ads=v.ads,loose=1-ads,p=eye.phase,m=eye.weight*loose
    const run=v.fast*loose, lean=v.lean*loose
    const narrow=clamp((1.37-aspect)/.82)
    const dx=s.yaw-(lastYaw??s.yaw),dy=s.pitch-(lastPitch??s.pitch)
    lastYaw=s.yaw;lastPitch=s.pitch
    swayX=damp(swayX,0,14,dt)+clamp(dx*.083,-.02,.02)
    swayY=damp(swayY,0,14,dt)+clamp(dy*.068,-.014,.014)
    const pulse=Math.sin(time*1.95)*.0021*amount*loose
    rig.position.set((.198-narrow*.088)*loose+Math.sin(p)*.014*m-(swayX+.011*lean)*loose-.034*run,
      -.227+ads*.097-.055*narrow*loose+Math.sin(2*p-.62)*.011*m+pulse-swayY*loose+eye.drop*.45-.027*run,
      -.023+.044*ads+kick*.049+Math.cos(2*p)*.008*m-.147*narrow*loose)
    rig.rotation.set(.047*loose+kick*(.064-ads*.05)+.018*m*Math.sin(2*p)-.043*run,
      .112*loose+.14*run+lean*.024, -.072*loose+.048*Math.sin(p)*m+.21*run-.141*v.slide*loose-.026*kick)
    digits(state.ammo[0])
    pose(state,ads,narrow,kick)
    sprite.position.set(0,state.slot?.025:.02,state.slot?-.765:-1.018)
    flash.position.z=state.slot?-.77:-1.03
    rig.position.y-=v.climbing*.53
    rig.rotation.x-=v.climbing*.48
    if(lower)moveAssembly(rig,stowTransform(carry,lower,state.slot))
    sprite.material.opacity=glow;sprite.scale.setScalar(.263*glow)
    flash.intensity=glow*.4
    renderer.clearDepth()
    renderer.render(scene,cam)
    glow=Math.max(0,glow-dt*18);kick=damp(kick,0,21,dt)
  }
  return {draw,fire(){kick=1;glow=1;sprite.material.rotation+=1.32},
    reset(){lastYaw=lastPitch=undefined;swayX=swayY=glow=kick=0}}
}
