// Device-independent press recognition. Timestamps are monotonic milliseconds.
// Only real releases can separate a pair. No key repeats, overlapping triples or mixed-key pairs.
const axes = {KeyW:[0,1],KeyA:[-1,0],KeyS:[0,-1],KeyD:[1,0]}
export const controls = Object.freeze({
  toggleAim:true, toggleLow:true, doubleTap:true, tapMs:245,
  assist:true, assistAngle:5, assistStrength:42, assistRange:45
})
export function movementKeys(options = {}) {
  const held = new Set(), last = new Map()
  let latched=false, until=-Infinity, pulse=null, slide=null,stand=false
  const windowMs=()=>options.tapMs??controls.tapMs
  function clear(){
    held.clear();last.clear()
    latched=stand=false;until=-Infinity;pulse=slide=null
  }
  function press(code,now,sprinting=false){
    if(!axes[code]||held.has(code))return
    if(!held.size&&now>until)latched=false
    held.add(code)
    if(options.doubleTap===false)return
    const prev=last.get(code)
    last.clear()
    if(prev===undefined||now-prev>windowMs()||now<prev){
      last.set(code,now)
      return
    }
    const [right,forward]=axes[code]
    if(latched||sprinting)slide={right,forward}
    else stand=true
    latched=true
    // Keep an actual tap visible even if down and up both occurred between render frames.
    pulse={right,forward,until:now+145}
  }
  function release(code,now){
    if(!held.delete(code))return
    if(!held.size&&latched)until=now+windowMs()
  }
  function read(now){
    if(!held.size&&now>until)latched=false
    if(pulse&&now>pulse.until)pulse=null
    let right=+held.has('KeyD')-held.has('KeyA')
    let forward=+held.has('KeyW')-held.has('KeyS')
    if(!held.size&&pulse){right=pulse.right;forward=pulse.forward}
    const out={right,forward,omni:latched&&!!(right||forward),slideDir:slide,stand}
    slide=null;stand=false
    return out
  }
  return {press,release,read,clear}
}

// Toggle once on an edge, hold until all devices release in hold mode.
export function buttonState(options = {}){
  const aimers=new Set(),crouchers=new Set()
  let aimed=false,lowTap=false,lowPress=false
  function press(type,source){
    const set=type==='aim'?aimers:crouchers
    if(set.has(source))return
    set.add(source)
    if(type==='aim'){
      if(options.toggleAim!==false)aimed=!aimed
    }else if(options.toggleLow!==false)lowTap=!lowTap
    else lowPress=true
  }
  function release(type,source){
    ;(type==='aim'?aimers:crouchers).delete(source)
  }
  function read(){
    const aim=options.toggleAim===false?aimers.size>0:aimed
    const out={aim,low:options.toggleLow===false&&crouchers.size>0,lowTap,lowPress}
    lowTap=lowPress=false
    return out
  }
  function clear(){aimers.clear();crouchers.clear();aimed=lowTap=lowPress=false}
  return {press,release,read,clear}
}
