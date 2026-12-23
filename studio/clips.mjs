import {createBodyMotion} from '../kit/body.mjs'
import {createHandling} from '../kit/handling.mjs'
import {createStow,PROFILES,spawn,step,STEP,newView,viewStep,sampleView,createArsenal,boxWorld,findClimb,WEAPONS} from '../kit/index.mjs'
import {ease} from '../model/interaction.mjs'
export const clips={
 drill:['連続デモ',888],empty:['撃ち切り装填',288],idle:['待機',300],walk:['歩行',240],sprint:['疾走',180],jump:['ジャンプ',144],air:['空中スライド',180],slide:['地上スライド',160],land:['着地',112],crouch:['しゃがみ',180],
 aim:['ADS',175],shoot:['腰撃ち',144],burst:['照準射撃',158],reload:['リロード',222],swap:['持ち替え',111],melee:['近接攻撃',101],
 mantle:['よじ登り',127],ladder:['はしご',254],stow:['収納',180],open:['非武装 / 開く',180],fist:['握る',180],grab:['掴む・離す',180],sticks:['操縦桿',288]
}
export const bare=['open','fist','grab','sticks','stow']
export const frames=(name,slot)=>name==='reload'?Math.ceil(WEAPONS[slot].reload*120)+47:clips[name][1]
// Build a fixed-step tape from exactly the same movement, view and weapon updates as the range.
export function tape(name,slot=0){
 const carry=name==='stow'?createStow():null
 const gait=createBodyMotion(),data=[],world=boxWorld(),gear=createArsenal(),driver=createHandling()
 const t=PROFILES.FLOW,n=frames(name,slot),c=name==='mantle'||name==='ladder'
 world.add(0,-.5,-10,100,1,100)
 if(c){
   const h=name==='ladder'?4.2:2.05
   const wall=world.add(0,h/2,-1.55,3.2,h,2)
   wall.climbable=h>3?'ladder':true
 }
 const s=spawn({},t),v=newView(s,t)
 gear.state.slot=slot
 if(name==='reload')gear.state.ammo[slot]=slot?4:13
 if(name==='empty')gear.state.ammo[slot]=2
 if(name==='drill')gear.state.ammo[1-slot]=3
 const run=['jump','land','sprint','slide','air'].includes(name)
 let since=100
 for(let i=-45;i<=n;i++){
   let cmd={forward:run||name==='walk'?1:0,run,interact:c&&i===12,
     aim:(name==='aim'||name==='burst')&&i>=16&&i<n-38,jump:(name==='land'?i===-30:['air','jump'].includes(name)&&i===16),
     lowTap:name==='air'&&i===40||name==='slide'&&i===12||name==='crouch'&&(i===26||i===134)}
   const drill=name==='drill'
   if(drill)cmd.aim=i>=119&&i<210||i>=743&&i<837
   s.events.length=0;step(s,cmd,world,t)
   const firing=name==='shoot'||name==='burst'
   gear.queue(drill?{shot:[36,66,96,158,184,490,526,562,789].includes(i),
     fire:!slot&&(i>=36&&i<99||i>=158&&i<191),
     reload:i===233,swap:i===424}:name==='empty'?{shot:i===19||i===51}:{shot:firing&&[47,78,108].includes(i),fire:firing&&!slot&&i>=47&&i<100,reload:name==='reload'&&i===19,swap:name==='swap'&&i===25,melee:name==='melee'&&i===21})
   const events=gear.update(STEP,!s.climb)
   if(gear.state.action!=='ready')s.aiming=false
   viewStep(v,s,t)
   const origin=events.some(e=>e.type==='shot')?{v:{...v},eye:sampleView(v,s)}:null
   const handling=driver.advance(gear.state,events,s.aiming,!s.climb,origin)
   since=events.some(e=>e.type==='shot')?0:since+STEP
   const latch=78,end=139,tick=Math.min(i,latch)+Math.max(0,i-(n-end+latch))
   const body=gait.step(s,v,name==='sticks'?{id:'pilot',tick,clip:{latch,end}}:null)
   if(name==='sticks')body.z=.48
   if(i<0)continue
   const state={...gear.state,ammo:[...gear.state.ammo]}
   const eye=sampleView(v,s),plan=s.climb?{...s.climb}:null
   const phase=i/n
   const rig={...v}
   let kind=bare.includes(name)?name:'armed'
   if(name==='stow'){
     if(i===18)carry.request('hidden')
     if(i===113)carry.request('armed')
     carry.step(slot)
     const f=ease(.1,.39,phase)*(1-ease(.63,.91,phase))
     kind=f>.97?'stow':'armed';rig.climbing=f
   }
   data.push({stow:carry?.amount,body,handling,time:i*STEP,phase,kind,isTraverse:c,state,v:rig,eye,plan,kick:Math.exp(-21*since),glow:Math.max(0,1-18*since),motion:.7,
    events:events.map(e=>e.type),s:{yaw:s.yaw,pitch:s.pitch,climb:plan,y:s.y}})
 }
 return data
}
