// STRIDE v0.7.1 • 120 Hz, no renderer. "hidden" leaves both hands below the frame.
// Hands and equipment may exchange owners only at the bottom of the stroke.
export function createStow(initial='armed'){
  let goal,shown,p,rate,held
  function reset(mode=initial){
    goal=mode;shown=mode==='hidden'?'armed':mode
    p=mode==='hidden'?1:0;rate=0;held=null
  }
  reset()
  function request(mode,state){
    if(goal===mode)return
    goal=mode
    if(p===1&&mode!=='hidden')shown=mode
    // Cancel the action for gameplay immediately, but keep the last mechanical pose
    // (partly ejected magazine, bolt, etc.) until it is safe to exchange the visual.
    if(!held&&shown==='armed'&&p<1&&state?.action&&state.action!=='ready')
      held={...state,ammo:[...state.ammo]}
  }
  function step(slot=0){
    const down=goal!==shown||!!held
    if((down&&p===1)||(!down&&p===0))return
    const direction=down?1:-1
    const light=slot===1||shown==='relax'
    const target=direction/(down?(light?32:39):(light?37:45))
    // Preserve position and decelerate over the first few ticks of a reversal.
    rate+=Math.max(-.011,Math.min(.011,target-rate))
    p=Math.min(1,Math.max(0,p+rate))
    if(p===1){
      rate=0;held=null
      if(goal!=='hidden')shown=goal
    }else if(p===0)rate=0
  }
  return {step,request,reset,get target(){return goal},get kind(){return shown},
    get visible(){return p<1},get ready(){return goal==='armed'&&shown==='armed'&&p===0&&!held},
    get pose(){return held},get amount(){return p*p*(3-2*p)}}
}
