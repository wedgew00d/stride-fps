import * as T from 'three'
import {batch,decal,label} from './art.mjs'
import {clamp} from '../kit/controller.mjs'
const smooth=(a,b,t)=>{const x=clamp((t-a)/(b-a));return x*x*(3-2*x)}
const band=(a,b,c,d,t)=>smooth(a,b,t)*(1-smooth(c,d,t))
const mix=(a,b,u)=>a+(b-a)*u

// All parts share the same view space. Only the moving parts are independent draw groups.
export function handling(scene,rig,parts){
  const {coat,metal,rubber,lit,long,support}=parts
  const ink=0x111d29,coal=0x0d141e,rim=0x455c6c,white=0xe3e6da,turq=0x00a9a9,led=0x84fff2
  const glove=0x203140,cloth=0x354b60,guard=0x566d7d,orange=0xff571a
  function group(parent){
    const obj=new T.Group()
    parent.add(obj)
    return obj
  }
  const short=group(rig),slide=group(short),clip=group(rig),rail=group(long)
  const hand=group(scene),arm=group(scene)
  let b=batch(short)
  function box(x,y,z,w,h,d,c,m=coat,r=.004,rot=null){b.box(x,y,z,w,h,d,c,m,rot,r,m===coat?.10:0)}
  function rod(a,z,r,c,m=rubber,r2=r,n=12){b.rod(a,z,r,c,m,r2,n)}
  function cap(a,z,r,c,r2=r){
    rod(a,z,r,c,rubber,r2)
    b.add(new T.SphereGeometry(r2,12,8),...z,c,rubber)
  }
  // VX-9. Short frame, cyan lower, split rear sight and independent recoiling upper.
  box(0,-.028,-.506,.087,.068,.298,ink,coat,.012)
  box(0,-.019,-.564,.095,.021,.218,turq,coat,.006)
  box(0,-.041,-.611,.079,.034,.108,coal,metal)
  for(let i=0;i<5;i++)box(0,-.061,-.654+i*.022,.084,.009,.012,rim,metal,.0015)
  box(0,-.131,-.388,.086,.208,.107,ink,rubber,.016,[-.17,0,0])
  box(0,-.212,-.372,.094,.036,.121,turq,coat,.008,[-.17,0,0])
  box(0,-.065,-.529,.043,.078,.018,ink,metal,.006,[-.24,0,0])
  box(0,-.104,-.475,.047,.014,.107,ink,metal,.005)
  box(0,-.072,-.477,.019,.055,.013,orange,coat,.003,[.28,0,0])
  rod([0,.026,-.742],[0,.026,-.35],.028,coal,metal,.028,16)
  rod([0,.026,-.73],[0,.026,-.712],.033,turq,metal,.033,16)
  for(const k of [-1,1]){
    box(k*.047,-.034,-.43,.014,.025,.083,rim,metal,.003)
    for(let j=0;j<5;j++)box(k*.054,-.034,-.46+j*.012,.004,.017,.004,coal,metal,.001)
    rod([k*.044,-.042,-.529],[k*.049,-.042,-.529],.008,rim,metal)
    box(k*.043,-.134,-.391,.008,.134,.077,rim,rubber,.003,[-.17,0,0])
  }
  // The right hand stays on the grip during the exchange.
  cap([.295,-.426,-.063],[.113,-.206,-.257],.101,cloth,.07)
  rod([.174,-.282,-.187],[.163,-.266,-.202],.086,orange,coat,.083)
  rod([.143,-.247,-.218],[.116,-.214,-.254],.081,coal,rubber,.079)
  cap([.117,-.211,-.258],[.035,-.129,-.344],.073,glove,.066)
  box(.034,-.125,-.345,.119,.135,.126,glove,rubber,.029,[-.1,.1,.18])
  for(let j=0;j<3;j++){
    const y=-.113-.033*j,z=-.427+.005*j
    cap([.067,y+.009,z+.067],[.048,y,z],.021,glove,.018)
    cap([.048,y,z],[-.035,y,z-.013],.018,ink,.018)
    box(.072,y+.012,z+.04,.025,.028,.04,guard,rubber,.007,[.1,-.14,.2])
  }
  cap([.067,-.085,-.384],[.043,-.077,-.465],.021,glove,.017)
  cap([.043,-.077,-.465],[.007,-.079,-.474],.017,ink,.016)
  cap([-.018,-.137,-.313],[-.067,-.094,-.351],.028,glove,.027)
  cap([-.067,-.094,-.351],[-.065,-.063,-.431],.026,glove,.022)
  box(-.081,-.062,-.408,.016,.025,.045,guard,rubber,.007,[.2,.13,.1])
  box(.101,-.168,-.272,.059,.015,.08,guard,rubber,.006,[-.8,.1,.28])
  b.finish(false)
  b=batch(slide)
  box(0,.028,-.513,.098,.082,.377,white,coat,.014)
  box(0,.056,-.501,.077,.031,.355,rim,metal,.009)
  box(0,.069,-.482,.048,.014,.272,ink,metal,.004)
  box(0,.034,-.351,.101,.078,.069,ink,metal,.011)
  box(0,.033,-.315,.079,.062,.018,rim,coat,.007)
  box(0,.033,-.303,.055,.042,.012,coal,rubber,.004)
  box(0,.039,-.296,.033,.006,.003,led,lit,.001)
  box(0,.023,-.297,.013,.004,.004,turq,metal,.001)
  box(0,.074,-.519,.052,.008,.102,coal,metal,.003)
  box(0,.077,-.515,.044,.005,.066,rim,metal,.002)
  for(const k of [-1,1]){
    box(k*.049,.007,-.55,.006,.014,.276,ink,coat,.002)
    box(k*.053,.009,-.581,.003,.005,.161,turq,coat,.001)
    for(let i=0;i<7;i++)box(k*.049,.041,-.382-i*.011,.006,.043,.006,ink,metal,.001,[.28,0,0])
    for(let i=0;i<3;i++)box(k*.026,.068,-.612-i*.02,.017,.009,.012,coal,metal,.001,[0,0,-k*.33])
    box(k*.032,.086,-.36,.021,.035,.047,ink,metal,.003)
    box(k*.028,.095,-.335,.011,.006,.003,led,lit,.001)
    decal(slide,label('VX   /   09','#172d3a','',5,1),k*.0498,.038,-.548,.090,.017,[0,k*Math.PI/2,0])
  }
  box(0,.084,-.673,.017,.046,.023,coal,metal,.003)
  box(0,.097,-.661,.007,.014,.004,led,lit,.001)
  b.finish(false)
  b=batch(rail)
  box(-.082,-.009,-.458,.028,.024,.042,ink,metal)
  box(-.097,-.008,-.459,.012,.025,.034,rim,metal)
  b.finish(false)

  // Ribbed detachable magazine with a contrast base, used at two different sizes.
  b=batch(clip)
  box(0,-.059,0,.076,.268,.119,ink,metal,.009)
  box(0,.046,0,.081,.037,.123,rim,metal,.004)
  box(0,-.187,0,.091,.029,.133,coal,rubber,.005)
  box(0,-.166,0,.084,.015,.129,orange,coat,.003)
  for(const k of [-1,1]){
    for(let i=0;i<4;i++)box(k*.039,-.082,-.041+.027*i,.006,.141,.012,rim,rubber,.002)
    box(k*.042,.015,.004,.008,.026,.07,guard,coat,.003)
    box(k*.047,.015,.004,.003,.007,.044,led,lit,.001)
  }
  for(let i=0;i<7;i++)box(0,-.02-i*.021,.061,.057,.009,.006,rim,coat,.002)
  b.finish(false)
  // Left forearm is anchored at the elbow. The fist follows the magazine or a punch arc.
  b=batch(arm)
  rod([0,0,0],[0,.8,0],.095,cloth,rubber,.068,14)
  rod([0,.45,0],[0,.50,0],.087,ink,rubber,.084)
  rod([0,.58,0],[0,.66,0],.083,orange,coat,.079)
  rod([0,.76,0],[0,1.04,0],.072,glove,rubber,.055)
  rod([0,.79,0],[0,.88,0],.079,coal,rubber,.077)
  rod([0,.855,0],[0,.87,0],.079,guard,rubber,.078)
  box(0,.69,.066,.095,.104,.028,ink,metal,.007)
  box(0,.692,.083,.07,.047,.013,rim,coat,.004)
  box(0,.695,.091,.045,.009,.004,led,lit,.001)
  b.finish(false)
  b=batch(hand)
  box(0,0,0,.147,.11,.147,glove,rubber,.03,[.07,0,0])
  box(0,.05,.004,.12,.026,.089,ink,rubber,.009,[.14,0,0])
  box(0,.061,.008,.081,.011,.051,guard,rubber,.008,[.14,0,0])
  box(0,.066,.009,.04,.007,.007,turq,coat,.001)
  for(let j=0;j<4;j++){
    const x=(1.5-j)*.035,z=-.062+[.006,0,.005,.015][j]
    cap([x,.031,z],[x,-.017,z-.025],.024,glove,.022)
    cap([x,-.017,z-.025],[x,-.052,z+.004],.022,ink,.019)
    box(x,.052,z+.004,.031,.027,.042,guard,rubber,.009,[.27,0,0])
    box(x,.064,z+.003,.024,.007,.018,rim,rubber,.002,[.27,0,0])
    box(x,.044,z+.037,.027,.018,.025,coal,rubber,.004)
  }
  cap([.055,-.032,.01],[.084,-.042,-.045],.027,glove,.024)
  cap([.084,-.042,-.045],[.048,-.061,-.067],.024,ink,.021)
  box(.079,-.034,-.043,.028,.036,.036,guard,rubber,.008)
  b.finish(false)
  const wrist=new T.Vector3(),axis=new T.Vector3(0,1,0),link=new T.Vector3()
  function followArm(x,y,z){
    arm.position.set(x,y,z)
    wrist.set(0,-.006,.044).applyQuaternion(hand.quaternion).add(hand.position)
    link.subVectors(wrist,arm.position)
    arm.scale.y=link.length()
    arm.quaternion.setFromUnitVectors(axis,link.normalize())
  }
  return (state,ads,narrow,kick)=>{
    const pistol=!!state.slot,mode=state.action,u=state.progress
    const load=mode==='reload',jab=mode==='melee'
    const swap=mode==='swap'?Math.sin(u*Math.PI)**1.6:0
    const t=load?band(0,.22,.755,1,u):0
    const insert=pistol?.65:.69
    const drop=load?band(.235,.407,.46,insert,u):0
    const catchMag=load?band(.09,.205,insert+.005,.85,u):0
    const rack=load?band(.77,.84,.84,.91,u):0
    const seat=load?band(insert-.04,insert,insert,insert+.09,u):0
    short.visible=pistol;long.visible=!pistol
    slide.position.z=(state.ammo[1]===0?.048:.054*kick)+.05*rack
    rail.position.z=.08*rack
    if(pistol){
      rig.position.x-=.046*(1-ads)
      rig.position.y+=.028+ads*.003
      rig.rotation.x+=kick*(.063-.022*ads)
      rig.rotation.y+=.048*(1-ads)
      rig.position.z-=.033
    }
    rig.position.y-=swap*.60
    rig.rotation.x-=swap*.69
    rig.rotation.z-=swap*.36
    if(load){
      rig.position.lerp({x:(pistol?.318:.334)-narrow*.163,y:pistol?-.013:-.084,z:pistol?-.265:-.327},t)
      rig.rotation.set(mix(rig.rotation.x,pistol?.026:-.028,t),mix(rig.rotation.y,pistol?.87:.775,t),mix(rig.rotation.z,pistol?-.90:-.82,t))
      rig.position.y+=seat*.027-.024*drop
      rig.rotation.x+=.057*seat-.07*rack
      rig.rotation.z+=.061*drop
    }
    clip.scale.setScalar(pistol?.66:1)
    clip.position.set(0,pistol?-.111:-.076,pistol?-.394:-.478)
    clip.rotation.set(pistol?-.17:.03,0,0)
    clip.position.y-=drop*.46
    clip.position.x-=drop*.09
    clip.position.z+=drop*.057
    clip.rotation.z-=drop*.31
    const power=jab?band(.01,.31,.355,.90,u):0
    const clear=jab?band(0,.18,.64,1,u):0
    rig.position.x+=.18*clear
    rig.position.y-=.19*clear
    rig.rotation.x-=.34*clear
    rig.rotation.z+=.54*clear
    const detach=Math.max(clear,load?band(0,.14,.81,1,u):0)
    support.visible=!pistol&&detach<.998
    support.position.set(-.12*detach,-.4*detach,.078*detach)
    hand.visible=arm.visible=jab||catchMag>.015
    if(jab){
      const cross=Math.sin(u*Math.PI*2)
      hand.position.set(-.307+.287*power-.021*cross,-.359+.332*power+.016*cross,-.269-.46*power)
      hand.rotation.set(.21-.55*power,.16-.35*power,-.5+.35*power)
      followArm(-.35+power*.131,-.446+.12*power,-.115)
    }else if(hand.visible){
      clip.updateWorldMatrix(true,false)
      hand.position.set(pistol?-.115:-.083,pistol?-.176:-.111,.027).applyMatrix4(clip.matrixWorld)
      hand.position.x-=(1-catchMag)*.23
      hand.position.y-=(1-catchMag)*.42
      hand.rotation.set(-.23,-.6,.47+.15*drop)
      followArm(-.48+narrow*.11,-.56,-.11)
    }
  }
}
