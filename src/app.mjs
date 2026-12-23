import {trainer,BOARD} from './trainer.mjs'
import {flightArt} from './flight-art.mjs'
import {flightHud} from './flight-hud.mjs'
import * as T from 'three'
import {advance,clamp,locomotion,spawn,turn,STEP,step} from '../kit/controller.mjs'
import {newView,viewStep,sampleView} from '../kit/view.mjs'
import {browserInput} from '../kit/input.mjs'
import {alpine} from './alpine.mjs'
import {createBodyDisplay} from './body-display.mjs'
import {range} from './range.mjs'
import {instrument} from './instrument.mjs'
import {targets} from './targets.mjs'
import {synth} from './sound.mjs'
import {settings,names} from './settings.mjs'
import {findClimb} from '../kit/traversal.mjs'
import {assistTarget,aimCorrection,visibleThroughBoxes} from '../kit/assist.mjs'
import {climbingHands} from './hands.mjs'
import {createViewmodel} from '../model/viewmodel.mjs'
import {createStudio} from '../studio/index.mjs'
import {smooth} from '../kit/contact.mjs'
import {pilotView} from '../model/pilot.mjs'
import {RELAY,PILOT,DECK,createRelay} from './relay.mjs'
import {relayArt} from './relay-art.mjs'
import {relayHud} from './relay-hud.mjs'
import {course,race,checkpoints,freshRun,START,WALL,CLOSE} from './course.mjs'
import {createStow} from '../kit/stow.mjs'
import {createArsenal} from '../kit/arsenal.mjs'
import {autopilot} from './demo.mjs'
const $=id=>document.getElementById(id),body=document.body
const canvas=$('scene')
function failed(message){
  $('boot').hidden=false
  $('boot').querySelector('p').textContent=message
}
async function app(){
  await document.fonts.load('bold 40px Barlow')
  const config=settings(onSetting),opts=config.options
  const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0&&innerWidth<1120
  body.classList.toggle('mobile',touch)
  const renderer=new T.WebGLRenderer({canvas,antialias:!touch,alpha:false,powerPreference:'high-performance'})
  renderer.autoClear=false
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(70,1,.046,459)
  const {solid,world}=course()
  const wind=alpine(scene,renderer,touch),ambient=range(scene,solid)
  const weapon=createViewmodel(),audio=synth()
  let focus=null,relayRun=false,blockTrigger=false
  const relay=createRelay(world,type=>{
    if(type==='undock'){input.clear();gear.clearInput();blockTrigger=true}
    audio.event(type)
  })
  const rangeBody=createBodyDisplay({scene,world,renderer,weapon,small:touch})
  const equipment=relayArt(scene,weapon,relay)
  const station=relayHud(relay,touch)
  const plates=targets(scene,world,type=>audio.cue({type,slot:0,variant:s.tick}))
  const gear=createArsenal(),impacts=[],carry=createStow(opts.weapon?'armed':'hidden')
  const debug=new URLSearchParams(location.search).has('test')
  let studio,legacy,hands,compare=false,free=false,resumeAfterStudio=false
  let playing=false,showing=false,hidden=false,previousZ=16,lastTime=0,elapsed=0,hold=0
  let s,v,run,hits,hitTime,toastTime=0,finished=0
  let assist=null,manual=0,nearby=null,practice=false
  const visible=(eye,q)=>visibleThroughBoxes(world.boxes,eye,q)
  const interactBtn=document.querySelector('[data-act=interact]')
  const lowBtn=document.querySelector('[data-act=low]')
  const aimBtn=document.querySelector('[data-act=aim]')
  let frameCount=0,frameSum=0,resizeNeeded=true,invalidated=true,suspended=false
  const active=()=>playing&&!showing&&!studio?.active
  const menu=()=>!$('menu').hidden||!!studio?.active
  const input=browserInput({canvas,touchPanel:$('touch'),stick:$('stick'),active,menu,start:lock=>!menu()&&!s.tick&&input.device==='pad'?action('flight'):play(lock),pause,action,settings:opts,getBody:()=>s,
    turn(dx,dy){
      if(relay.current||flight.board.track)return
      manual+=Math.hypot(dx,dy)
      const k=1-v.ads*(1-opts.aimScale*.01)
      turn(s,dx*k,dy*k)
    }})
  const flight=trainer({emit:t=>audio.event(t),flush(){input.clear();gear.clearInput();blockTrigger=true}})
  const vt=flightArt(renderer,touch,flight,weapon.scene.environment)
  const mission=flightHud(flight,touch)
  let pilotBody=rangeBody,cabinBody,flying=false
  const bars=[]
  for(let i=0;i<26;i++){
    const e=document.createElement('i')
    if(i>=19)e.className='hot'
    bars.push(e);$('gauge').append(e)
  }
  function resize(){
    const w=innerWidth,h=innerHeight
    const factor=Math.min(devicePixelRatio,Math.sqrt((touch?980000:2350000)/(w*h)))*opts.quality*.01
    renderer.setSize(Math.round(w*factor),Math.round(h*factor),false)
    camera.aspect=w/h
    $('res').textContent=canvas.width+' × '+canvas.height
    resizeNeeded=false
    invalidated=true
  }
  addEventListener('resize',()=>{resizeNeeded=true})
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault();pause();suspended=true;failed('描画を復旧しています。復帰しない場合はページを再読み込みしてください。')
  })
  canvas.addEventListener('webglcontextrestored',()=>location.reload())
  function toast(text,time=1.55){
    toastTime=time
    $('toast').textContent=text
    $('toast').classList.toggle('show',time>0)
  }
  function toggleCarry(){
    const next=opts.weapon?'armed':free?'relax':'hidden'
    if(next===carry.target)return
    if(playing||menu())carry.request(next,gear.state)
    else carry.reset(next)
    if(!opts.weapon)gear.update(0,false)
    gear.clearInput()
    blockTrigger=true
    if(playing&&!relay.current&&!s.climb)audio.cue({type:opts.weapon?'raise':'lower',slot:gear.state.slot,variant:s.tick})
    invalidated=true
  }
  function onSetting(key){
    if(key==='weapon'||key==='quality'&&opts.weapon!== (carry.target==='armed')){
      free=false;toggleCarry()
    }
    if(key==='mode'||key==='tune'){
      if(run.next&&!run.finish)run.invalid=true
      s.slide=Math.min(s.slide,config.tune.slideTime)
      if(key==='mode'){
        audio.event('mode')
        if(showing)reset()
        if(!menu()&&playing)toast(config.id+'　'+['標準','地上の切り返し','空中の慣性'][names.indexOf(config.id)],1)
      }
    }
    if(key==='toggleLow'||key==='controls'){
      s.duckToggle=false
      s.pendingSlide=null
      s.prevLow=false
    }
    if(key==='quality')resizeNeeded=true
    invalidated=true
    audio.update(opts.volume*.01,s.slide,playing||menu())
  }
  function reset(at=START){
    input.clear()
    flying=at===BOARD
    flight.reset();mission.clear()
    pilotBody=flying?(cabinBody??=createBodyDisplay({scene:vt.scene,world:flight.world,renderer,weapon,small:touch})):rangeBody
    body.classList.toggle('flight',flying)
    renderer.shadowMap.needsUpdate=true
    assist=nearby=null;manual=0
    practice=at===CLOSE
    relayRun=at===RELAY||at===PILOT;focus=null;relay.reset(at===PILOT);blockTrigger=false
    s=spawn(at,config.tune)
    v=newView(s,config.tune);run=freshRun()
    pilotBody.reset(s,v)
    carry.reset(opts.weapon?'armed':free?'relax':'hidden')
    previousZ=s.z;hits=hitTime=finished=0;gear.reset();impacts.length=0
    plates.reset();audio.stop();weapon.reset();toast('',0);hold=0
    invalidated=true
  }
  function ui(){
    body.classList.toggle('play',playing)
    body.classList.toggle('briefing',!playing&&!menu()&&!s.tick)
    body.classList.toggle('clean',playing&&hidden)
    $('prompt').hidden=playing||menu()
    $('touch').hidden=!playing||!touch||showing
    $('gear').hidden=menu()
    $('startText').textContent=s.tick?'プレイに戻る':'搭乗訓練を開始'
    if(touch){
      $('tips').textContent='左で移動　右で視点　深く倒して疾走'
    }
    audio.update(opts.volume*.01,s.slide,playing)
    invalidated=true
  }
  function play(lock=true){
    if(showing){reset();showing=false}
    $('menu').hidden=true;playing=true
    canvas.focus({preventScroll:true})
    if(lock&&!touch)input.lock()
    audio.start();ui();lastTime=0
  }
  function pause(){
    if(showing)reset()
    playing=showing=false;hidden=false;audio.stop()
    input.clear();input.unlock();gear.clearInput()
    $('menu').hidden=false
    $('resume').textContent=s.tick?'プレイに戻る':'プレイ開始'
    $('startText').textContent='クリックして再開'
    toast('',0);ui()
  }
  function demo(){
    if(showing){reset();showing=false;playing=false;ui();return}
    reset();input.clear();playing=showing=true
    input.unlock();$('menu').hidden=true
    audio.start();ui();lastTime=0
    toast('お手本　　T で終了',1.15)
  }
  function action(key){
    if(key==='flight'||key==='classic'){
      showing=compare=false;reset(key==='flight'?BOARD:START)
      if(!playing||menu())play(input.device==='mouse')
      ui();return
    }
    if(key==='body'){
      showing=false;compare=false;reset({x:8.6,z:17.35,yaw:-1.65,pitch:-1.39})
      config.setBody(true)
      if(!playing)play(input.device==='mouse')
      ui();return
    }
    if(key==='relay'||key==='pilot'){
      showing=false;compare=false;reset(key==='pilot'?PILOT:RELAY)
      if(!playing)play(input.device==='mouse')
      ui();return
    }
    if(key==='weapon'&&(relay.current||flight.board.track))return
    if(key==='cycle'){config.select((names.indexOf(config.id)+1)%names.length);return}
    if(key==='closeRange'){
      reset(CLOSE);showing=false
      if(!opts.weapon){config.weapon();free=false;carry.reset('armed')}
      if(!playing)play(input.device==='mouse')
      ui()
    }
    if(key==='wall'){
      reset(WALL);showing=false
      if(!playing)play(input.device==='mouse')
      ui();toast('正面の壁に近づいて '+(input.device==='touch'?'「登る」':input.device==='pad'?'L1':'E'),1.25)
    }
    if(key==='reset'){if(showing){showing=false;playing=false;ui()}reset(flying?BOARD:START)}
    if(key==='weapon'){free=false;config.weapon();toggleCarry()}
    if(key==='hud'&&playing){hidden=!hidden;ui()}
    if(key==='demo')demo()
    if(key==='locked'&&$('toast').textContent.includes('ドラッグ'))toast('',0)
    if(key==='fallback'&&!input.locked()&&!menu())toast('左ドラッグで視点操作　短くクリックで射撃',2.9)
  }
  document.querySelectorAll('.bodyBtn').forEach(b=>b.onclick=()=>action('body'))
  document.querySelectorAll('.relayBtn').forEach(b=>b.onclick=()=>action('relay'))
  document.querySelectorAll('.pilotBtn').forEach(b=>b.onclick=()=>action('pilot'))
  $('start').onclick=()=>s.tick?play():action('flight')
  document.querySelectorAll('.flightBtn').forEach(b=>b.onclick=()=>action('flight'))
  document.querySelectorAll('.classicBtn').forEach(b=>b.onclick=()=>action('classic'))
  $('resume').onclick=()=>play()
  $('close').onclick=()=>{if(s.tick)play();else{$('menu').hidden=true;ui();canvas.focus()}}
  $('gear').onclick=pause
  $('reset').onclick=()=>action('reset')
  $('demo').onclick=demo
  document.querySelectorAll('.wallBtn').forEach(b=>b.onclick=()=>action('wall'))
  document.querySelectorAll('.closeBtn').forEach(b=>b.onclick=()=>action('closeRange'))
  function tick(player,from){
    const using=!!relay.current||!!flight.board.track
    carry.step(gear.state.slot)
    if(flying)flight.step(player)
    else if(!showing)relay.step(player)
    let gearEvents
    if(!showing){
      gearEvents=gear.update(STEP,carry.ready&&!player.climb&&!using)
      if(gear.state.action!=='ready'&&opts.weapon)player.aiming=false
      for(const e of gearEvents){
        if(e.type==='shot'||e.type==='strike')impacts.push(e)
        else if(e.type==='melee')audio.event(e.type)
      }
    }
    viewStep(v,player,config.tune,from)
    pilotBody.tick(player,v,flying?flight.board.track:relay.current)
    if(!showing){
      const cues=weapon.drive(gear.state,gearEvents,player.aiming,carry.ready&&!player.climb&&!using,v,
        gearEvents.some(e=>e.type==='shot')?sampleView(v,player,{motion:opts.motion*.01}):null)
      for(const cue of cues)audio.cue(cue)
    }
    for(let i=from;i<player.events.length;i++){
      const e=player.events[i];audio.event(e.type,e.intensity,e.material)
    }
    if(flying)return
    const gate=race(run,player,previousZ)
    previousZ=player.z
    if(gate){
      audio.event(gate==='FINISH'?'finish':'gate')
      if(gate==='FINISH'){
        const best=!showing&&!run.invalid&&config.record(run.time)
        const desc=showing?'お手本':run.invalid?'特性変更あり':best?'自己ベスト':'FINISH'
        toast(desc+'　'+run.time.toFixed(3)+' 秒'+(showing?'':'　 /　リスタートで再走'),showing?1.6:3.55)
      }
    }
    if(player.y< -20)hold=1
  }
  function progress(dt){
    if(!playing)return
    const t=config.tune
    if(showing){
      s.clock+=dt
      while(s.clock+1e-10>=STEP){
        s.events.length=0;step(s,autopilot(s,t),world,t);tick(s,0);s.clock-=STEP
      }
      if(run.finish)finished+=dt
      if(finished>1.8||s.tick>1370){showing=playing=false;reset();ui()}
    }else{
      let cmd=input.read(dt)
      if(flying){
        if(cmd.interact&&gear.state.action==='ready')flight.use(s)
        cmd.interact=false
        cmd=flight.board.route(cmd)
      }else if(relay.current){
        if(cmd.interact)relay.release()
      }else if(cmd.interact&&focus){
        // Resolve only the shown ID. Never allow a failed use to become a climb.
        if(gear.state.action==='ready'&&relay.begin(focus,s,t)){
          input.clear();gear.clearInput();blockTrigger=true
        }
        cmd.interact=false
      }else if(cmd.interact&&relay.focus(s,t))cmd.interact=false
      if(relay.current){
        relay.drive(cmd)
        advance(s,{},dt,world,t,tick)
      }else{
        if(blockTrigger){
          if(!cmd.fire)blockTrigger=false
          else cmd.fire=cmd.shot=false
        }
        if(carry.ready&&!flight.board.track)gear.queue(cmd)
        else if(cmd.fire)blockTrigger=true
        // Preserve the unarmed focus toggle and the same zoom while lowering from ADS.
        if(gear.state.action!=='ready')cmd.aim=false
        advance(s,cmd,dt,flying?flight.world:world,t,tick)
      }
    }
    if(hold)reset()
    elapsed+=dt
    if(flying)audio.thrust(flight.f.power)
    else{wind(dt);ambient(elapsed);plates.anim(dt)}
    if(hitTime>0)hitTime=Math.max(0,hitTime-dt)
    if(toastTime>0&&((toastTime-=dt)<=0))$('toast').classList.remove('show')
    audio.update(opts.volume*.01,s.slide,playing)
  }
  const mag=$('magBar'),magFill=mag.firstElementChild
  const combatButtons=Array.from(document.querySelectorAll('#touch button')).filter(b=>['aim','fire','swap','reload','melee'].includes(b.dataset.act))
  function combatHud(){
    const a=gear.state,w=gear.current
    const n=a.ammo[a.slot],low=n<=Math.ceil(w.capacity*.2)
    $('armament').hidden=carry.kind!=='armed'||!carry.visible||!!relay.current||!!flight.board.track
    $('armament').style.opacity=1-T.MathUtils.smoothstep(carry.amount,.035,.61)
    $('armament').classList.toggle('warn',low)
    $('weaponId').textContent=w.id
    $('gunName').classList.toggle('side',!!a.slot)
    $('longGun').style.display=a.slot?'none':''
    $('shortGun').style.display=a.slot?'':'none'
    $('triggerMode').textContent=w.automatic?'AUTO':'SEMI'
    $('ammo').textContent=String(n).padStart(2,'0')
    $('capacity').textContent='/ '+w.capacity
    mag.style.setProperty('--cell',100/w.capacity+'%')
    magFill.style.transform='scaleX('+n/w.capacity+')'
    const pad=input.device==='pad'
    $('kReload').textContent=pad?'□':'R'
    $('kSwap').textContent=pad?'△':'Q'
    $('kMelee').textContent=pad?'R3':'F'
    $('reset').querySelector('kbd').textContent=pad?'↓':'Backspace'
    if(touch)for(const b of combatButtons)b.hidden=!opts.weapon
    const hint=$('workHint')
    const showAction=a.action==='reload'||a.action==='swap'
    hint.hidden=!(opts.weapon&&!focus&&!nearby&&!s.climb&&(showAction||a.action==='ready'&&low))
    hint.firstElementChild.textContent=showAction?(a.action==='reload'?'リロード中':'武器切替'):(touch?'装填':pad?'□  リロード':'R  リロード')
    hint.lastElementChild.style.transform='scaleX('+(showAction?a.progress:1)+')'
    hint.lastElementChild.style.background=showAction?'var(--ice)':'var(--hot)'
    $('aim').hidden=!!relay.current||!!s.climb||a.action==='melee'
  }
  function updateHud(){
    $('speed').textContent=(Math.round(s.speed*10)/10).toFixed(1)
    $('state').textContent=locomotion(s)
    const n=Math.round(26*clamp(s.speed/12))
    bars.forEach((b,i)=>b.classList.toggle('on',i<n))
    $('hits').textContent=String(hits).padStart(2,'0')
    $('targetLabel').textContent=hits===6?'ALL CLEAR':'TARGETS'
    $('counter').querySelector('div').hidden=!opts.weapon
    $('targetLabel').hidden=!opts.weapon
    const climbingZone=playing&&!run.next&&s.x>3.6&&s.x<10.5&&s.z>3.2&&s.z<15
    const closeDrill=playing&&practice&&Math.hypot(s.x-CLOSE.x,s.z-CLOSE.z)<3.5
    $('race').classList.toggle('practice',closeDrill)
    $('race').classList.toggle('elevation',climbingZone||closeDrill)
    $('timer').textContent=climbingZone?s.y.toFixed(2)+' M':run.time.toFixed(3).padStart(6,'0')
    const goal=checkpoints[run.next]
    let label='ALPINE RANGE'
    if(playing&&goal){
      const behind=s.z-goal.z<-.12
      if(behind)label=goal.name+'　/　↶  戻る'
      else if(run.next===0)label=config.best?'BEST   '+config.best.toFixed(3)+' s':'START  /  '+Math.ceil(Math.max(0,s.z-goal.z))+' M'
      else label=(showing?'DEMO   /   ':'')+goal.name+'    '+Math.ceil(Math.max(0,s.z-goal.z))+' M'
    }else if(!goal)label=run.invalid?'MIXED':'FINISH'
    else if(config.best)label='BEST   '+config.best.toFixed(3)+' s'
    if(showing&&!run.finish)label=s.slide?'SHIFT + W + C':!s.grounded?'SHIFT + W + SPACE':'SHIFT + W'
    if(climbingZone)label=s.y>=4.19&&s.grounded?'UPPER  /  CLEAR':'CLIMB  /  4.20 M'
    if(closeDrill){
      $('timer').textContent='MELEE'
      label=plates.list[0].hit?'HIT   /   '+(input.device==='mouse'?'5 で再挑戦':'CLEAR'):
        (input.device==='touch'?'「近接」':input.device==='pad'?'R3':'F')+'   /   近接攻撃'
    }
    $('next').textContent=label
    Array.from($('splits').children).forEach((el,i)=>el.classList.toggle('pass',i<run.next-1))
    combatHud()
    $('aim').classList.toggle('assisted',!!assist)
    $('assistMark').hidden=!assist
    const hint=$('mantleHint')
    hint.hidden=!nearby
    if(nearby){
      hint.firstElementChild.textContent=input.device==='pad'?'L1':input.device==='touch'?'登る':'E'
      hint.children[1].textContent=nearby.ladder?'壁を登る':'よじ登る'
      hint.lastElementChild.textContent=nearby.rise.toFixed(2)+' m'
    }
    if(touch){
      interactBtn.hidden=!nearby
      lowBtn.classList.toggle('held',s.low)
      aimBtn.classList.toggle('held',s.aiming)
      lowBtn.textContent=s.slide?'止':s.airSlide?'滑':!s.grounded?'滑':s.low?'立':s.running?'滑':'屈'
    }
    if(flying)mission.update(s,camera,input.device,playing,gear.state.action==='ready')
    else station.update(s,input.device,focus,nearby,relayRun&&playing&&!showing,camera)
    $('aim').classList.toggle('ads',v.ads>.54||!opts.weapon)
    $('aim').style.setProperty('--gap',(6+Math.min(6,s.speed*.47))+'px')
    $('hitmark').style.opacity=clamp(hitTime*14)
  }
  function draw(dt){
    const eye=sampleView(v,s,{motion:opts.motion*.01,fov:opts.fov,fovGain:opts.fovGain,aspect:camera.aspect})
    focus=!flying&&active()&&!relay.current&&gear.state.action==='ready'?relay.focus(s,config.tune):null
    nearby=!flying&&active()&&!relay.current&&!focus?findClimb(s,world,config.tune):null
    if((nearby||s.climb)&&toastTime&&$('toast').textContent.startsWith('正面の壁'))toast('',0)
    const previous=assist?.target
    assist=null
    if(!flying&&active()&&carry.ready&&s.aiming&&v.ads>.2&&!s.climb){
      assist=assistTarget(eye,plates.list,opts,visible,previous)
      const correction=aimCorrection(assist,dt,v.ads,manual)
      const pitch=s.pitch
      turn(s,correction.yaw,correction.pitch)
      eye.yaw=s.yaw;eye.pitch+=s.pitch-pitch
    }
    manual=0
    // Only the pilot looks forward during a hold. The other contacts keep their work framing.
    if(flying)flight.board.view(eye,camera.aspect)
    else if(relay.current?.id==='pilot')pilotView(eye,relay.current,DECK)
    else if(relay.current){
      const {tick,clip}=relay.current
      const blend=smooth(2,39,tick)*(1-smooth(clip.end-32,clip.end,tick))
      const halfWidth=.62
      const minV=Math.max(69,Math.min(125,360/Math.PI*Math.atan(halfWidth/camera.aspect)))
      eye.fov+=Math.max(0,minV-eye.fov)*blend
    }
    camera.fov=eye.fov;camera.updateProjectionMatrix()
    camera.position.set(eye.x,eye.y,eye.z)
    camera.rotation.set(eye.pitch,-eye.yaw,eye.roll,'YXZ')
    camera.updateMatrixWorld()
    for(const e of impacts){
      const melee=e.type==='strike'
      if(!melee&&compare)legacy?.fire()
      if(flying)continue
      if(melee?plates.melee(eye):plates.fire(camera)){
        hitTime=.17;hits++;audio.event('hit')
        if(melee)audio.event('punch')
        if(hits===6){audio.event('finish');toast('6 / 6　全ターゲット命中')}
      }
    }
    impacts.length=0
    const contact=flying?vt.sync(camera):equipment.sync(camera)
    const fresh=!playing&&!s.tick
    body.classList.toggle('briefing',fresh&&!menu())
    // In the forward pilot pose the sticks and knees are completely below this frustum.
    // Keep stepping motion, hands and controls. Omit only their off-camera render passes.
    const forwardOnly=flying&&!!flight.board.driver&&camera.aspect>=1.25&&camera.fov<=61.01
    if(forwardOnly)contact.outOfFrame=true
    const showHands=carry.visible||s.climb||contact
    const drawn=carry.pose||gear.state
    let lower=carry.amount
    if(contact)lower*=1-T.MathUtils.smoothstep(contact.stash,.03,.88)
    if(s.climb){
      const {fraction:f,duration:d}=s.climb
      lower*=1-T.MathUtils.smoothstep(Math.min(f,1-f)*d,0,.082)
    }
    function terrain(){
      if(forwardOnly)pilotBody.hide()
      else pilotBody.draw(camera,flying?flight.board.track:relay.current,opts,!!showHands&&(!compare||!!contact),carry.visible&&carry.kind==='armed',lower)
      renderer.clear();renderer.render(flying?vt.scene:scene,camera)
    }
    if(fresh&&!menu()){
      cabinBody?.hide();vt.sync(camera);vt.renderCover(camera.aspect)
    }else if(compare&&!contact){
      terrain()
      if(s.climb)(hands??=climbingHands())(renderer,camera,s,config.tune)
      if(carry.visible)(legacy??=instrument()).draw(renderer,s,v,eye,dt,camera.aspect,elapsed,opts.motion*.01,drawn,null,lower)
    }else if(showHands)weapon.draw(renderer,s,v,eye,dt,camera.aspect,elapsed,opts.motion*.01,drawn,camera,flying?flight.world:world,config.tune.radius,carry.visible?carry.kind:'relax',contact,terrain,lower)
    else terrain()
    $('revision').hidden=!compare||!!relay.current
    updateHud()
    invalidated=false
  }
  function openStudio(){
    if(studio?.active)return
    if(showing){reset();showing=false}
    resumeAfterStudio=playing
    playing=false;input.clear();input.unlock();gear.clearInput();audio.stop();audio.update(0,0,false)
    $('menu').hidden=true
    studio??=createStudio({renderer,weapon,audio,pilotPreview:equipment.preview,volume:()=>opts.volume*.01,legacyHands:climbingHands,legacy:()=>legacy??=instrument(),onExit(){
      resizeNeeded=true;invalidated=true;lastTime=0
      if(resumeAfterStudio)play();else{playing=false;ui()}
    }})
    studio.open(gear.state.slot)
  }
  function handsMode(){
    if(opts.weapon){config.weapon();free=true;compare=false;toast('非武装　/　B で装備')}
    else{free=false;config.weapon();toast('武器を装備')}
    toggleCarry()
  }
  document.querySelectorAll('[data-studio]').forEach(b=>b.onclick=openStudio)
  $('freeHands').onclick=()=>{handsMode();play()}
  window.addEventListener('keydown',e=>{
    if(studio?.active){
      if(!['Tab','ShiftLeft','ShiftRight'].includes(e.code))e.stopImmediatePropagation()
      studio.key(e)
      return
    }
    if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return
    if(e.code==='KeyM'){e.preventDefault();openStudio()}
    if(relay.current||flight.board.track)return
    if(!menu()&&!showing&&e.code==='Digit7'){action('body');return}
    if(!menu()&&playing&&!showing&&e.code==='KeyY'){
      config.setBody(!opts.body);invalidated=true;toast(opts.body?'BODY  /  ON':'BODY  /  OFF',.7)
    }
    if(!menu()&&!showing&&e.code==='KeyB')handsMode()
    if(!menu()&&!showing&&e.code==='KeyN'&&opts.weapon){
      compare=!compare;legacy?.reset();weapon.reset()
      $('revision').hidden=!compare||!!relay.current;invalidated=true
    }
  },true)
  // Throttle work submitted to slow WebGL drivers. A zero-time poll never stalls
  // the main thread. Input events stay queued and the next delta includes the wait.
  const gl=renderer.getContext(),submitted=[]
  function queueFull(){
    if(submitted.length<2)return false
    const first=submitted[0]
    if(gl.clientWaitSync(first,0,0)===gl.TIMEOUT_EXPIRED)return true
    gl.deleteSync(submitted.shift())
    return false
  }
  function markSubmitted(){
    const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
    if(fence)submitted.push(fence)
  }
  function frame(now){
    if(suspended)return
    if(queueFull()){
      if(!studio?.active)input.poll()
      requestAnimationFrame(frame)
      return
    }
    const delta=lastTime?(now-lastTime)/1000:0
    lastTime=now
    if(resizeNeeded)resize()
    if(studio?.active){if(studio.update(Math.min(delta,.12)))markSubmitted();requestAnimationFrame(frame);return}
    input.poll()
    if(playing||invalidated){
      const dt=clamp(delta,0,.125)
      progress(dt);draw(dt);markSubmitted()
    }
    if(playing&&delta>0){
      frameCount++;frameSum+=delta
      if(frameSum>.45){$('fps').textContent=Math.round(frameCount/frameSum)+' FPS';frameSum=frameCount=0}
    }else if(!playing){$('fps').textContent='— FPS';frameSum=frameCount=0}
    requestAnimationFrame(frame)
  }
  reset();resize();ui();draw(0)
  $('boot').hidden=true
  if(body.hasAttribute('data-direct')||location.hash==='#studio'||new URLSearchParams(location.search).has('studio'))openStudio()
  if(debug){
    // Link-only QA harness, used by the included regression test. No network or input capture.
    window.strideTest={
      get state(){return {gear:gear.state,nearby,assist:assist?assist.angle:null,s:{...s},view:{...v},run:{...run},hits,playing,showing,locked:input.locked(),id:config.id,options:{...opts}}},
      get studio(){return studio},flight,vt,carry,relay,equipment,get pilotBody(){return pilotBody},get focus(){return focus},audio,weapon,plates,openStudio,camera,renderer,world,pause,reset,play:()=>play(false),demo,action,
      pump(n){if(resizeNeeded)resize();while(n>0){input.poll();progress(Math.min(n,15)*STEP);n-=15}draw(0)},
      step(dt){if(resizeNeeded)resize();input.poll();progress(dt);draw(dt)},
      setAim(yaw,pitch){s.yaw=yaw;s.pitch=pitch},
      select(i){config.select(i)}
    }
    if(new URLSearchParams(location.search).has('manual'))return
  }
  requestAnimationFrame(frame)
}
app().catch(error=>{
  console.error(error)
  failed('WebGL 2 の初期化に失敗しました。ブラウザのハードウェア アクセラレーションを確認してください。')
})
