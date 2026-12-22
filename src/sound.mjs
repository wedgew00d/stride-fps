import {createPlayer} from '../model/player.mjs'
import {types} from '../model/foley.mjs'
// All sound is synthesized on the first input. The simulation itself stays silent.
export function synth(){
  const player=createPlayer(),oneShots=new Set()
  function track(n){
    oneShots.add(n);n.onended=()=>oneShots.delete(n)
  }
  function stop(){
    player.stop()
    for(const n of oneShots)n.stop()
    oneShots.clear()
  }
  let ac,out,data,skid,vol=.4,serial=0
  function start(){
    if(ac){if(ac.state==='suspended')ac.resume().catch(()=>{});return}
    try{
      ac=new (window.AudioContext||window.webkitAudioContext)()
      player.setup(ac);player.update(vol)
      out=ac.createGain();out.gain.value=.60;out.connect(player.bus)
      data=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate)
      const p=data.getChannelData(0)
      for(let i=0;i<p.length;i++)p[i]=Math.random()*2-1
      skid=noise(1500,0,0,0,true)
      noise(340,.032,0,0,true)
    }catch{ac=null}
  }
  function env(node,amp,len,delay=0){
    const g=ac.createGain(),t=ac.currentTime+delay
    g.gain.setValueAtTime(0,t)
    g.gain.linearRampToValueAtTime(amp,t+.004)
    if(len)g.gain.exponentialRampToValueAtTime(.0001,t+len)
    node.connect(g).connect(out)
    return g
  }
  function tone(a,b,amp,len,delay=0,type='sine'){
    if(!ac)return
    const o=ac.createOscillator(),t=ac.currentTime+delay
    o.type=type;o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(b,t+len)
    env(o,amp,len,delay);track(o);o.start(t);o.stop(t+len+.01)
  }
  function noise(freq,amp,len,delay=0,loop=false){
    if(!ac)return
    const n=ac.createBufferSource(),f=ac.createBiquadFilter(),t=ac.currentTime+delay
    f.type='lowpass';f.frequency.value=freq;f.Q.value=.75
    n.buffer=data;n.loop=loop;n.connect(f)
    const g=env(f,amp,len,delay)
    if(!loop)track(n)
    n.start(t,Math.random())
    if(len)n.stop(t+len+.01)
    return g
  }
  function event(type,power=1,mat='stone'){
    if(type==='pistol'||types.includes(type)){
      player.cue({type:type==='pistol'?'shot':type,slot:+(type==='pistol'),variant:++serial});return
    }
    original(type,power,mat)
  }
  function original(type,power=1,mat='stone'){
    if(!ac)return
    if(type==='foot'||type==='land'){
      const land=type==='land',steel=mat==='steel',k=land?Math.min(1.6,power*.18):.35+power*.055
      const r=.91+Math.random()*.17
      tone(126*r,38,k*.38,land?.22:.134)
      noise(steel?3100:1500,k*.38,.095)
      noise(6200,k*.075,land?.24:.15,.026)
      if(steel)tone(565*r,442*r,.07*k,.12,.011)
      if(land)noise(620,.6*k,.35,.016)
    }else if(type==='jump'){noise(1950,.24,.18);tone(102,53,.15,.104)}
    else if(type==='airSlide'){noise(1120,.52,.36);noise(4300,.13,.23,.038);tone(213,77,.16,.19)}
    else if(type==='reload'){noise(1300,.19,.18);tone(250,84,.09,.093)}
    else if(type==='magOut'){noise(5200,.29,.082);tone(790,210,.155,.056,0,'triangle');noise(1600,.176,.18,.048)}
    else if(type==='magIn'){noise(6800,.39,.052);tone(260,103,.32,.094);tone(1100,390,.16,.069,.02,'triangle')}
    else if(type==='rack'){noise(3200,.19,.065);noise(7200,.26,.059,.065);tone(703,233,.112,.06,.06,'triangle')}
    else if(type==='swap'){noise(1020,.21,.20);tone(147,78,.07,.097)}
    else if(type==='equip'){tone(315,122,.16,.108,.058);noise(3680,.179,.08,.065)}
    else if(type==='melee'){noise(1150,.43,.18,.047);tone(178,49,.22,.20,.047)}
    else if(type==='punch'){tone(121,32,.7,.2);noise(1100,.58,.139);noise(7400,.27,.054)}
    else if(type==='pistol'){tone(337,54,.64,.186);noise(7400,.61,.078);noise(1400,.30,.25,.023);tone(950,160,.125,.080,.007,'triangle')}
    else if(type==='slide'){noise(3100,.26,.32);tone(120,44,.3,.22)}
    else if(type==='grab'||type==='grip'){noise(2300,.26,.124);tone(190,80,.18,.123);tone(590,405,.047,.091)}
    else if(type==='pull'){noise(1540,.19,.23);tone(105,60,.13,.14)}
    else if(type==='climbEnd'){noise(1600,.3,.17);tone(106,46,.34,.19)}
    else if(type==='shot'){tone(212,43,.56,.165);noise(4600,.52,.095);noise(985,.31,.32,.027);tone(810,119,.12,.088,.003,'triangle')}
    else if(type==='hit'){tone(1310,930,.22,.13,.024);tone(1920,2100,.11,.22,.055)}
    else if(type==='gate')tone(660,920,.117,.125)
    else if(type==='finish')[440,659,880,1318].forEach((n,i)=>tone(n,n,.155,.36,i*.083))
    else if(type==='mode')tone(570,820,.1,.135)
  }
  function update(volume,slide,active){
    vol=volume
    if(!ac)return
    player.update(active?vol:0)
    skid.gain.setTargetAtTime(slide?.106:0,ac.currentTime,.04)
  }
  return {start,event,update,cue:player.cue,stop,get stats(){return player.stats},original}
}
