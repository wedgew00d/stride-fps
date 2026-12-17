import * as T from 'three'
import {batch,paint,label,surface,decal,randomSeed} from './art.mjs'

const pi=Math.PI,flat=[-pi/2,0,0],back=[0,pi,0]
const steel=0x435666,coal=0x243541,black=0x11212c,snow=0xe3e8e7,orange=0xff5314,brass=0xffad33,ash=0x96a7ad
export function range(scene,solid){
  const rough=surface(),tile=surface(true)
  const mat=new T.MeshLambertMaterial({map:rough,vertexColors:true})
  const panel=new T.MeshLambertMaterial({map:tile,vertexColors:true})
  const enamel=new T.MeshStandardMaterial({vertexColors:true,metalness:.17,roughness:.38})
  const light=new T.MeshBasicMaterial({vertexColors:true})
  const b=batch(scene),rand=randomSeed(2323)
  function box(x,y,z,w,h,d,c,m=mat,rot=null,r=0,scale=2.4){
    b.box(x,y,z,w,h,d,c,m,rot,r,m===mat||m===panel?scale:0)
  }
  const bar=(x,y,z,w,h,d,c)=>box(x,y,z,w,h,d,c,enamel)
  const line=(x,z,w,d,color,y=.009)=>box(x,y,z,w,.006,d,color,mat)
  const rod=(a,c,r,col,m=enamel,r2=r,n=8)=>b.rod(a,c,r,col,m,r2,n)
  const font=(str,x,y,z,w,h,rot=[0,0,0],fg='#f5f6ed',bg='',lit=true,scale=1.02)=>
    decal(scene,label(str,fg,bg,w/h,scale),x,y,z,w,h,rot,lit)
  const brushes=new Map()
  function stripes(x,y,z,w,h,rot=[0,0,0],col='#fba422'){
    const k=col+Math.round(w/h)
    if(!brushes.has(k))brushes.set(k,paint(Math.min(2048,Math.round(72*w/h)),72,(g,w,h)=>{
      g.fillStyle='#182530';g.fillRect(0,0,w,h)
      g.transform(1,0,-.6,1,0,0);g.fillStyle=col
      for(let i=0;i<w+h;i+=h*1.3)g.fillRect(i,0,h*.65,h)
    }))
    decal(scene,brushes.get(k),x,y,z,w,h,rot)
  }
  const arrow=paint(256,128,(g)=>{
    g.fillStyle='#f5f9ec'
    g.beginPath();g.moveTo(0,86);g.lineTo(128,0);g.lineTo(256,86);g.lineTo(256,128)
    g.lineTo(128,50);g.lineTo(0,128);g.fill()
  })
  // A single multiply-like occlusion mask under the solids, plus seams at the base of the rails.
  const ao=paint(1024,1792,(g,w,h)=>{
    const f=w/36,k=h/64
    for(const a of solid){
      if(a.y-a.h/2>.04||a.id==='deck')continue
      const rad=Math.min(1.85,.54+a.h*.22)
      const x=(a.x+18-a.w/2)*f,y=(a.z+42-a.d/2)*k
      for(let i=1;i<13;i++){
        const d=rad*f*i/12
        g.fillStyle='rgba(5,16,29,'+(.21*(1-i/13)**2)+')'
        g.beginPath();g.roundRect(x-d,y-d,a.w*f+d*2,a.d*k+d*2,d);g.fill()
      }
    }
  })
  decal(scene,ao,0,.024,-10,36,64,flat,false).renderOrder=2
  for(const {id,x,y,z,w,h,d} of solid){
    if(id==='deck'){
      box(x,y,z,w,h,d,0x99a5a9,panel,null,0,3.2)
      continue
    }
    if(id==='fence'){
      const along=w>d,n=along?12:21
      for(let j=0;j<=n;j++){
        const u=j/n-.5
        bar(x+(along?w*u:0),.65,z+(along?0:d*u),.115,1.3,.115,steel)
      }
      for(const [v,c,size] of [[.14,coal,.28],[.67,ash,.05],[1.29,orange,.084]]){
        bar(x,v,z,along?w:size,size,along?size:d,c)
      }
      continue
    }
    if(id==='hangar'){
      box(x,y,z,w,h,d,snow,panel,null,0,2.8)
      box(x,h-.14,z,w+.17,.26,d+.17,steel)
      box(x,h-.58,z,w+.03,.2,d+.03,orange)
      box(x,.55,z,w+.04,1.1,d+.04,steel)
      const front=z+d/2,side=Math.sign(-x),edge=x+side*w/2
      box(x,2.04,front+.05,w*.55,4.08,.1,coal,panel)
      for(let i=0;i<11;i++)bar(x,1.36+i*.217,front+.12,w*.50,.179,.07,steel)
      for(const sign of [-1,1]){
        box(x+sign*w*.32,2.15,front+.095,.29,4.3,.18,ash)
        bar(x+sign*w*.316,1.13,front+.198,.18,2.26,.03,orange)
      }
      box(x,4.08,front+.21,w*.67,.18,.65,coal)
      box(x,3.97,front+.22,w*.51,.038,.22,0xfff9db,light)
      const n=Math.round(d/3.1)
      for(let i=0;i<n;i++){
        const v=z-d/2+(i+.5)*d/n
        box(edge+side*.065,h-.92,v,.15,.21,d/n-.08,coal)
        box(edge+side*.056,h-1.69,v,.118,1.28,d/n-.18,0x183849,enamel)
        for(let j=0;j<3;j++)box(edge+side*.14,h-1.74,v+.8*(j-1),.095,1.39,.05,ash)
        box(edge+side*.065,h-2.45,v,.25,.18,d/n,steel)
        if(i===1||i===n-2){
          box(edge+side*.10,2.26,v,.22,3.4,d/n-.34,steel,panel)
          for(let j=0;j<13;j++)bar(edge+side*.23,1.02+j*.22,v,.14,.058,d/n-.65,coal)
        }
      }
      for(let j=0;j<4;j++){
        const a=x-1.6+j*1.05
        bar(a,h+.68,z,.84,1.36,3,ash)
        for(let i=0;i<9;i++)bar(a,h+.28+i*.094,z+1.515,.68,.042,.057,coal)
      }
      if(h>8){
        box(x-1.3,6.18,front+.053,4.1,3.68,.117,orange)
        font('01',x-1.35,6.22,front+.13,3.45,3.45,[0,0,0],'#fff6e7','',true,1.29)
        font('NORTH  /  RANGE',x+2.03,5.51,front+.054,2.38,.39,[0,0,0],'#203142')
        for(let i=0;i<9;i++)bar(x+1.07+i*.24,5.11,front+.05,.113,.23,.06,orange)
        box(edge+.078,3.28,z,.158,4.1,2.89,orange)
        font('01',edge+.18,3.5,z,2.72,2.93,[0,pi/2,0])
      }
      continue
    }
    if(id==='climb'||id==='high'){
      const tall=id==='high', face=z+d/2, foot=tall?2.05:0
      box(x,y,z,w,h,d,steel,panel,null,.042,1.2)
      const mid=(h+foot)/2
      box(x,mid,face+.011,w-.28,h-foot-.3,.058,0x007987,mat,null,.021)
      for(const k of [-1,1]){
        const sx=x+k*(w*.5-.124)
        box(sx,y,z,.196,h,d+.05,snow,mat,null,.024)
        box(sx,h-.29,z,.212,.21,d+.074,orange)
        box(sx,mid,face+.058,.073,1.02,.036,coal)
        for(let j=0;j<2;j++){
          decal(scene,arrow,x+1.26*k,mid-.1+j*.22,face+.054,.46,.17)
        }
        const edge=x+k*w*.5
        box(edge,y,z,.05,h-.26,d-.33,0x086974,panel)
        if(tall){
          // Side access to the upper deck, with recessed rungs.
          for(const m of [-1,1]){
            box(edge+k*.043,y,z+.52*m,.098,h,.087,orange,enamel,null,.023)
            box(edge+k*.068,y,z+.51*m,.076,h-.24,.035,brass)
          }
          for(let i=0;i<12;i++){
            box(edge+k*.065,.22+i*.331,z,.13,.064,1.06,i%3===0?brass:ash,enamel,null,.019)
            box(edge+k*.067,.237+i*.331,z,.14,.028,.85,steel)
          }
        }else{
          font('02',edge+k*.044,1.04,z,1.7,1.14,[0,k*pi/2,0])
        }
      }
      box(x,h-.07,z,w+.034,.126,d+.062,0x0ab6b2,mat,null,.017)
      box(x,h-.178,face+.05,w-.16,.046,.026,0x87ffec,light)
      for(const k of [-1,1])line(x+k*1.76,z,.095,d-.14,brass,h+.01)
      for(let j=0;j<3;j++)line(x,z+d/2-.28-j*.138,w-.45,.049,ash,h+.009)
      font(tall?'UPPER':'CLIMB',x,mid+.09,face+.054,1.86,.65,[0,0,0],'#f9fff7')
      font(tall?'02   /   4.20 M':'01   /   2.05 M',x,mid-.38,face+.057,1.69,.228,[0,0,0],'#affff5')
      stripes(x,foot+.12,face+.055,w-.45,.115)
      continue
    }
    if(id==='crate'){
      box(x,y,z,w,h,d,steel,panel,null,.06,1.3)
      for(const k of [-1,1]){
        box(x,y+k*(h/2-.104),z,w+.046,.16,d+.046,coal,enamel)
        box(x+.03,.68*h,z+k*(d/2+.021),w*.94,.2,.05,orange)
        for(const a of [-1,1])box(x+a*(w/2-.15),y,z+k*(d/2),.2,h,.16,ash,mat,null,.025)
      }
      font('S   /   17',x,y-.11,z+d/2+.02,.72,.23)
      continue
    }
    if(id==='roof'||id==='stair'){
      box(x,y,z,w,h,d,id==='roof'?steel:ash,panel)
      const s=Math.sign(z+8.5)
      if(id==='stair'){box(x,h-.04,z+s*(d/2+.003),w,.08,.027,coal);line(x,z+s*.2,w,.057,snow,h+.003)}
      for(const k of [-1,1])line(x+k*(w/2-.22),z,.16,d,brass,h+.006)
      continue
    }
    if(id==='divider'){
      box(x,y,z,w,h,d,snow,panel,null,.05)
      box(x,h*.63,z,w+.016,.18,d+.014,orange)
      for(const k of [-1,1]){
        box(x,y,z+k*(d/2-.13),w+.03,h+.015,.18,coal)
        box(x,h+.022,z+k*(d/2-.51),w*.6,.026,.32,orange)
      }
      continue
    }
    if(id==='pedestal'){
      box(x,y,z,.19,h,.19,coal)
      box(x,.125,z,.64,.25,.55,steel,mat,null,.045)
      box(x,.255,z,.59,.035,.51,orange)
      continue
    }
    if(id==='jump'||id==='slide'||id==='beam'){
      box(x,y,z,w,h,d,coal,panel)
      const top=id==='beam',gate=id==='slide'
      for(const side of [-1,1]){
        const a=z+side*(d/2+.018)
        box(x,y+.042,a,w-.08,h*(gate?.75:.73),.044,top?0x057781:orange)
        if(gate||!top)stripes(0,y-h/2+.07,a+side*.025,w-.045,.117,side===1?[0,0,0]:back)
        const msg=gate?'SLIDE':top?'FINISH':'JUMP'
        font(msg,0,y+.06,a+side*.031,2.55,gate?.85:top?.65:.49,side===1?[0,0,0]:back)
        for(const k of [-1,1]){
          for(let i=0;i<2;i++)decal(scene,arrow,k*(w*.34),y+.054+(i-.5)*h*.24,a+side*.032,h*.61,h*.2,[0,side===1?0:pi,gate?pi:0])
        }
      }
      if(gate||top)box(x,y-h/2-.015,z,w*.87,.032,.32,0x91ffff,light)
      continue
    }
    box(x,y,z,w,h,d,coal,panel)
    box(x,h*.575,z,w+.024,h*.77,d+.042,snow,mat,null,.046)
    box(x,h*.63,z,w*.87,h*.63,d+.073,id==='finish'?0x008e98:orange)
    bar(x,h*.26,z,w+.056,.12,d+.1,coal)
    box(x,h+.026,z,w*.85,.052,d*.82,0x9efbff,light)
    if(id==='marker')font('02',x,h-.55,z+d/2+.052,.45,.4)
    else font(id==='finish'?'03':'01',x,h-.62,z+d/2+.052,.62,.54)
  }
  // Running lane + distance scale. The front of the camera is -Z.
  box(0,-.02,-10,5.62,.05,63.87,0x424f59,panel,null,0,2.8)
  for(const s of [-1,1]){
    line(2.69*s,-10,.12,63.9,snow,.014)
    line(2.48*s,-10,.08,63.9,orange,.014)
    line(3.17*s,-10,.66,63.9,0x334354,.007)
    line(3.63*s,-10,.10,63.9,snow,.009)
    line(7.7*s,-10,.12,63.9,0xe1e1d8,.008)
    for(let i=-40;i<=21;i++){
      line(2.18*s,i,i%5===0?.44:.18,.054,snow,.014)
      if(i%5===0)line(7.4*s,i,.43,.10,snow,.01)
    }
    for(let i=-40;i<=21;i+=2)line(3.16*s,i,.12,1.21,brass,.016)
  }
  for(const j of [11,-30]){
    line(0,j,5.55,.14,snow,.016)
    line(0,j-.28,5.55,.22,orange,.016)
  }
  font('START',-.79,.024,11.88,2.51,.91,flat,'#f7f3df','',true,1.25)
  font('01',-5.58,.022,11.3,2.9,3.68,flat,'#f0f0e8','',true,1.23)
  for(const j of [7.9,4.47,-5.22,-10.4,-19.12,-25.42]){
    for(let i=0;i<2;i++)decal(scene,arrow,0,.021,j+i*.69,1.54,.66,flat,true,.88)
  }
  for(const j of [3,-11.7])line(0,j,5.11,.17,orange,.016)
  for(const [z,str] of [[2.1,'SLIDE'],[-12.45,'JUMP']])font(str,0,.024,z,2.4,.9,flat)
  // Roof safety rails
  for(const s of [-1,1]){
    for(let i=0;i<=6;i++)bar(12.7+s*3.39,2.6,.5-i*3,.083,1.04,.092,coal)
    for(const [zc,len] of (s===1?[[-8.5,18]]:[[-1,3],[-11.5,12]])){
      bar(12.7+s*3.39,3.12,zc,.08,.085,len,orange)
      bar(12.7+s*3.39,2.68,zc,.05,.05,len,ash)
    }
  }
  box(9.177,1.81,-4,.057,.53,2.71,0x007882)
  box(9.155,2.053,-4,.051,.058,2.83,0x84ffde,light)
  font('CLIMB',9.14,1.81,-4,2.05,.44,[0,-pi/2,0])
  line(6.75,9.88,3.7,.11,0x02a8a4,.012)
  for(const x of [5.05,8.45])for(let j=0;j<4;j++)line(x,10.37+j*.94,.09,.62,0x007e82,.011)
  for(const j of [11.61,12.14])decal(scene,arrow,6.75,.029,j,1.31,.43,flat)
  // Freestanding weather station and cable supports on the cliff edge.
  for(const [x,z,h,r] of [[-20,1,17,2.64],[-22,-17,10,2.8],[21,-18,9,1.45],[-6,-48,7,2.65],[15,28,9,2.55]]){
    rod([x,-22,z],[x,h,z],r,snow,mat,r*.85,16)
    for(const [f,c,dh] of [[.33,steel,.24],[.71,orange,1.26],[.84,coal,.25],[.98,coal,.44]]){
      rod([x,h*f-dh,z],[x,h*f,z],r*.96,c,enamel,r*.96,16)
    }
    rod([x,h,z],[x,h+3.4,z],.095,steel)
    rod([x,h+3.4,z],[x,h+3.72,z],.11,orange,light)
    for(const s of [-1,1])rod([x+.37*s,h,z],[x+.37*s,h+1.45,z],.068,steel)
  }
  for(const side of [-1,1]){
    for(const z of [17,-11,-38]){
      const x=side*17.82
      bar(x,3.3,z,.21,6.6,.21,coal)
      bar(x-.52*side,6.48,z,1.42,.21,.36,ash)
      box(x-.59*side,6.36,z,.92,.058,.31,0xfff3dc,light)
      bar(x,4.81,z+.76,.05,.05,1.52,coal)
      box(x,3.45,z+.86,.023,2.69,1.29,orange)
      for(const k of [-1,1])font('S / 01',x+k*.023,4.27,z+.87,.98,.36,[0,k*pi/2,0])
      for(let i=0;i<3;i++)bar(x,2.36+i*.175,z+.86,.028,.07,1.3,snow)
    }
    for(let j=0;j<2;j++){
      const point=u=>[side*(18.23+j*.24),7.14-Math.sin(pi*u)*1.48-j*.26,18-u*56]
      for(let i=0;i<36;i++)rod(point(i/36),point((i+1)/36),.018,coal,mat,.018,5)
    }
  }
  // An elevated service gantry. The runway underneath remains clear.
  for(const s of [-1,1]){
    const x=s*8.7
    bar(x,4.03,-8,.62,8.06,.78,steel)
    bar(x,1.02,-8,.76,2.04,.98,snow)
    bar(x,1.74,-8,.8,.48,1.01,orange)
    rod([x,4.6,-8],[x-s*2.4,7.72,-8],.18,coal)
    rod([x,4.6,-8],[x+s*2.4,7.72,-8],.18,coal)
    for(let i=0;i<11;i++)bar(x,2.6+i*.28,-7.56,.4,.04,.09,ash)
  }
  box(0,7.97,-8,38,.54,1.5,steel,panel)
  for(let j=0;j<3;j++)rod([-19,7.49,-8.56+.5*j],[19,7.49,-8.56+.5*j],.175,j===1?orange:ash)
  for(let x=-18;x<=18;x+=2){
    bar(x,8.73,-7.38,.063,1.02,.065,coal)
    bar(x,7.81,-8,.14,.99,1.7,coal)
  }
  for(const h of [8.68,9.22])bar(0,h,-7.37,38,.069,.069,orange)
  box(0,8.28,-7.09,5.7,1.19,.2,snow)
  font('ALPINE   /   07',0,8.29,-6.976,4.97,.86,[0,0,0],'#233743')
  // Small solid bases here share dimensions with the collision data.
  b.finish()
  const motes=new T.BufferGeometry(),dust=[]
  for(let i=0;i<310;i++)dust.push((rand()-.5)*46,rand()*12,rand()*-64+22)
  motes.setAttribute('position',new T.Float32BufferAttribute(dust,3))
  const bits=new T.Points(motes,new T.PointsMaterial({size:.031,color:0xfff0cf,transparent:true,opacity:.7,depthWrite:false}))
  scene.add(bits)
  return elapsed=>{bits.position.x=Math.sin(elapsed*.29)*3;bits.position.y=Math.cos(elapsed*.75)*.35}
}
