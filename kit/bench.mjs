import {spawn,step,STEP} from './controller.mjs'
import {flatWorld} from './world.mjs'
// Each profile sees the exact same sequence of 120 Hz ticks, with a fresh flat floor.
export function measure(t){
  const w=flatWorld(),go={forward:1,run:true}
  const init=()=>spawn({},t)
  const tick=(s,input)=>{s.events.length=0;step(s,input,w,t)}
  const sprint=()=>{
    const s=init()
    for(let i=0;i<60;i++)tick(s,go)
    return s
  }
  const until=(s,input,ok)=>{
    for(let i=1;i<=360;i++){tick(s,input);if(ok(s))return i}
    return NaN
  }
  const ms=n=>Math.round(n*STEP*1000)
  const start=ms(until(init(),go,s=>s.speed>=t.run-1e-6))
  const brake=sprint(),z=brake.z
  const stop=ms(until(brake,{},s=>s.speed<.001))
  const distance=+(z-brake.z).toFixed(2)
  const flip=sprint()
  const reverse=ms(until(flip,{forward:-1},s=>s.vz>0))
  const slide=sprint()
  for(let i=0;i<20;i++)tick(slide,{...go,low:true})
  const from=slide.z
  tick(slide,{...go,jump:true})
  let height=slide.y
  const flight=ms(1+until(slide,go,s=>{height=Math.max(height,s.y);return s.grounded}))
  const carry=+(from-slide.z).toFixed(2)
  const turn=sprint()
  tick(turn,{jump:true,right:1})
  for(let i=1;i<36;i++)tick(turn,{right:1})
  return {start,stop,distance,reverse,carry,height:+height.toFixed(2),flight,lateral:+turn.x.toFixed(2)}
}
