import { movementKeys, buttonState } from './gestures.mjs'
// Browser input adapter. No renderer or physics imports. Look deltas are applied on input.
// start, pause, action and turn are supplied by the host, which owns the session lifecycle.
export function browserInput({canvas,touchPanel,stick,active,menu,start,pause,turn,action,settings,getBody=()=>null}){
  const bind=new AbortController()
  const on=(el,event,fn)=>el.addEventListener(event,fn,{signal:bind.signal})
  const keys=new Set(),contacts=new Map(),held=new Set()
  const isTouch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0&&innerWidth<1120
  const locked=()=>document.pointerLockElement===canvas
  // Capture the last absolute position before Chromium can recenter the cursor.
  let cursorX=0,cursorY=0,lockX=0,lockY=0,checkOrigin=false
  on(document,'pointerdown',e=>{
    if(!locked()&&e.pointerType==='mouse'){cursorX=e.clientX;cursorY=e.clientY}
  })
  let prevLock=false,drag=null,left=null,right=null,stickX=0,stickY=0
  const buttons=buttonState(settings),movement=movementKeys(settings)
  let shot=false,fire=false,interact=false,jump=false,padRun=false,prevPad=[],pad=null
  let reload=false,swap=false,melee=false,wheelAt=-Infinity
  let device=isTouch?'touch':'mouse'
  const down=key=>+keys.has(key)
  const sign=()=>settings.invert?-1:1
  function clear(){
    keys.clear();contacts.clear();held.clear();buttons.clear();movement.clear()
    drag=left=right=null
    shot=fire=interact=jump=padRun=reload=swap=melee=false;stickX=stickY=0;wheelAt=-Infinity
    if(stick){
      stick.removeAttribute('style');stick.firstElementChild.removeAttribute('style')
      for(const b of touchPanel.querySelectorAll('button'))b.classList.remove('held')
    }
  }
  async function lock(){
    if(isTouch||locked())return
    lockX=cursorX;lockY=cursorY;checkOrigin=true
    if(canvas.requestPointerLock){
      try{await canvas.requestPointerLock({unadjustedMovement:true});return}
      catch{
        if(active())try{await canvas.requestPointerLock();return}catch{}
      }
    }
    if(active())action('fallback')
  }
  function unlock(){if(locked())document.exitPointerLock()}
  on(document,'pointerlockchange',()=>{
    if(locked()&&!active()){unlock();return}
    if(locked()){drag=null;action('locked')}
    else if(prevLock&&active())pause()
    prevLock=locked()
  })
  on(document,'pointerlockerror',()=>{setTimeout(()=>{if(active()&&!locked())action('fallback')},300)})
  on(window,'blur',()=>{clear();if(active())pause()})
  on(document,'visibilitychange',()=>{if(document.hidden){clear();if(active())pause()}})
  on(window,'contextmenu',e=>{if(!menu())e.preventDefault()})
  const motion=['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight','Space','KeyC','KeyE','KeyR','KeyQ','KeyF','ArrowUp','ArrowDown','ArrowLeft','ArrowRight']
  const hot={Backspace:'reset',Digit8:'flight',Digit5:'closeRange',KeyH:'hud',KeyV:'weapon',KeyT:'demo',Digit4:'wall',Digit6:'relay'}
  on(window,'keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey)return
    const key=e.code
    if(key==='KeyG'||key==='Escape'){
      e.preventDefault()
      if(!e.repeat){if(menu())start(true);else pause()}
      return
    }
    if(menu()||e.target.tagName==='BUTTON'&&['Space','Enter'].includes(key)&&!active())return
    if(!(key in hot)&&!motion.includes(key)&&key!=='Enter')return
    device='mouse'
    if(key in hot){
      e.preventDefault();if(!e.repeat)action(hot[key])
    }else if(motion.includes(key)||key==='Enter'){
      e.preventDefault()
      if(e.repeat)return
      if(!active())start(true)
      if(key==='Space')jump=true
      if(key==='KeyE')interact=true
      if(key==='KeyQ')swap=true
      if(key==='KeyR')reload=true
      if(key==='KeyF')melee=true
      if(key==='KeyC')buttons.press('low','key')
      movement.press(key,e.timeStamp,!!getBody()?.running)
      keys.add(key)
    }
  })
  on(window,'keyup',e=>{
    keys.delete(e.code)
    movement.release(e.code,e.timeStamp)
    if(e.code==='KeyC')buttons.release('low','key')
  })
  on(canvas,'mousedown',e=>{
    if(e.sourceCapabilities?.firesTouchEvents||menu())return
    if(locked())checkOrigin=true
    if(!active()){start(true);return}
    device='mouse'
    if(e.button===1){e.preventDefault();melee=true}
    if(e.button===2)buttons.press('aim','mouse')
    if(e.button===0){
      if(locked())shot=fire=true
      else drag={x:e.clientX,y:e.clientY,d:0}
    }
  })
  on(canvas,'auxclick',e=>{if(e.button===1)e.preventDefault()})
  on(canvas,'wheel',e=>{
    if(!active()||e.ctrlKey||!e.deltaY)return
    e.preventDefault();device='mouse'
    if(e.timeStamp-wheelAt>220)swap=true
    wheelAt=e.timeStamp
  })
  on(window,'mouseup',e=>{
    if(locked())checkOrigin=true
    if(e.button===2)buttons.release('aim','mouse')
    if(e.button===0){
      if(active()&&drag&&drag.d<4)shot=true
      drag=null;fire=false
    }
  })
  on(window,'mousemove',e=>{
    if(!locked()){cursorX=e.clientX;cursorY=e.clientY}
    if(!active())return
    if(locked()){
      // Chromium sometimes reports a warp to (0,0) on lock or button press.
      // Some builds already zero clientX/Y. Use the pre-lock pair only on the
      // first nonzero event after lock or a button edge. Never clamp fast turns.
      const dx=e.movementX,dy=e.movementY
      if(!dx&&!dy)return
      const reset=checkOrigin&&e.clientX===0&&e.clientY===0&&dx===-lockX&&dy===-lockY
      checkOrigin=false
      if((reset||(dx===-e.clientX&&dy===-e.clientY))&&Math.abs(dx)+Math.abs(dy)>100)return
      turn(e.movementX*.0017*settings.sense/100,-e.movementY*.0017*settings.sense/100*sign())
    }
    else if(drag){
      const x=e.clientX-drag.x,y=e.clientY-drag.y
      drag.d+=Math.hypot(x,y);drag.x=e.clientX;drag.y=e.clientY
      turn(x*.003*settings.sense/100,-y*.003*settings.sense/100*sign())
    }
  })
  function touchStick(e){
    const r=Math.min(48,innerWidth*.102)
    const x=(e.clientX-left.x)/r,y=(e.clientY-left.y)/r,k=Math.max(1,Math.hypot(x,y))
    stickX=x/k;stickY=-y/k
    stick.firstElementChild.style.transform='translate('+stickX*r+'px,'+(-stickY*r)+'px)'
  }
  on(canvas,'pointerdown',e=>{
    if(e.pointerType==='mouse'||!isTouch)return
    e.preventDefault()
    if(!active()){start(false);return}
    device='touch'
    canvas.setPointerCapture(e.pointerId)
    const p={x:e.clientX,y:e.clientY,id:e.pointerId}
    if(e.clientX<innerWidth*.455&&!left){
      left=p;stick.style.left=p.x+'px';stick.style.top=p.y+'px';touchStick(e)
    }else if(!right)right=p
  })
  on(canvas,'pointermove',e=>{
    if(!active())return
    if(left&&e.pointerId===left.id)touchStick(e)
    else if(right&&e.pointerId===right.id){
      const k=2.34/Math.max(320,Math.min(innerWidth,innerHeight))*settings.touch/100
      turn((e.clientX-right.x)*k,-(e.clientY-right.y)*k*sign());right.x=e.clientX;right.y=e.clientY
    }
  })
  if(touchPanel)for(const el of touchPanel.querySelectorAll('[data-act]')){
    on(el,'pointerdown',e=>{
      e.preventDefault()
      if(!active())return
      el.setPointerCapture(e.pointerId)
      const a=el.dataset.act
      device='touch'
      if(a==='aim'||a==='low')buttons.press(a,'touch'+e.pointerId)
      contacts.set(e.pointerId,el);held.add(a);el.classList.add('held')
      if(a==='jump')jump=true
      if(a==='interact')interact=true
      if(a==='fire')shot=true
      if(a==='reload')reload=true
      if(a==='swap')swap=true
      if(a==='melee')melee=true
    })
  }
  function release(e){
    const el=contacts.get(e.pointerId)
    if(el){
      const a=el.dataset.act
      if(a==='aim'||a==='low')buttons.release(a,'touch'+e.pointerId)
      held.delete(a);contacts.delete(e.pointerId);el.classList.remove('held')
    }
    if(left?.id===e.pointerId){left=null;stickX=stickY=0;stick.removeAttribute('style');stick.firstElementChild.removeAttribute('style')}
    if(right?.id===e.pointerId)right=null
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])on(window,event,release)
  const axis=(x,y,d=.155)=>{
    const len=Math.hypot(x,y)
    if(len<=d)return [0,0]
    const f=Math.min(1,(len-d)/(1-d))/len
    return [x*f,y*f]
  }
  function poll(){
    try{pad=Array.from(navigator.getGamepads?.()||[]).find(g=>g&&g.mapping==='standard')}catch{pad=null}
    if(!pad){
      if(prevPad.length){buttons.release('aim','pad');buttons.release('low','pad');device=isTouch?'touch':'mouse'}
      prevPad=[];padRun=false;return
    }
    const p=pad.buttons.map(b=>b.pressed),edge=i=>p[i]&&!prevPad[i]
    if(p.some((on,i)=>on&&!prevPad[i])||pad.axes.some(x=>Math.abs(x)>.21))device='pad'
    if(edge(9)){if(menu())start(false);else pause()}
    else if(!menu()&&edge(14))action('flight')
    else if(!active()&&!menu()&&edge(12))action('relay')
    else if(!active()&&edge(0))start(false)
    else if(active()){
      if(edge(0))jump=true
      for(const [num,type] of [[1,'low'],[6,'aim']]){
        if(edge(num))buttons.press(type,'pad')
        if(!p[num]&&prevPad[num])buttons.release(type,'pad')
      }
      if(edge(4))interact=true
      if(edge(10))padRun=!padRun
      if(edge(2))reload=true
      if(edge(3))swap=true
      if(edge(11))melee=true
      if(edge(12))action('relay')
      else if(edge(13))action('reset')
      if(edge(15))action('cycle')
      if(edge(7))shot=true
    }
    prevPad=p
  }
  function read(dt){
    const [px,py]=pad?axis(pad.axes[0],pad.axes[1]):[0,0]
    const [lx,ly]=pad?axis(pad.axes[2],pad.axes[3],.13):[0,0]
    const shape=x=>x*(.24+.76*Math.abs(x))
    const yaw=(down('ArrowRight')-down('ArrowLeft'))*2.25+shape(lx)*4*settings.pad/100
    const pitch=(down('ArrowUp')-down('ArrowDown'))*1.8-shape(ly)*2.95*settings.pad/100
    if(yaw||pitch)turn(yaw*dt,pitch*dt*sign())
    const kb=movement.read(performance.now())
    const out={...buttons.read(),...kb,forward:kb.forward+stickY-py,right:kb.right+stickX+px,
      run:!!(down('ShiftLeft')||down('ShiftRight')||stickY>.77||settings.auto||padRun||kb.omni),
      interact,jump,reload,swap,melee,fire:fire||held.has('fire')||!!prevPad[7],shot}
    jump=shot=interact=reload=swap=melee=false
    return out
  }
  return {read,clear,poll,get device(){return device},isTouch,lock,unlock,locked,dispose(){clear();unlock();bind.abort()}}
}
