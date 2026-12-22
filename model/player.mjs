import {renderVoice,ceiling,HZ,level,playback,keyOf} from './foley.mjs'
export function createPlayer(){
 const memory=new Map(),bank=new Map(),voices=new Set()
 let audio,master,shaper,lastTick=-999,lastTime=0,lastSpeed,started=0,stolen=0,peak=0,worker
 if(typeof __STRIDE_PCM_WORKER__==='string'&&typeof Worker!=='undefined'){
   try{
     const url=URL.createObjectURL(new Blob([__STRIDE_PCM_WORKER__],{type:'text/javascript'}))
     worker=new Worker(url);URL.revokeObjectURL(url)
     worker.onmessage=({data:{key,pcm}})=>{if(!bank.has(key))memory.set(key,pcm)}
     worker.onerror=()=>worker.terminate()
   }catch{}
 }
 function setup(ac){
   audio=ac;bank.clear()
   master=ac.createGain()
   shaper=ac.createWaveShaper()
   shaper.curve=Float32Array.from({length:16385},(_,i)=>ceiling((i-8192)/4096))
   // x/2 before the shaper leaves room for overlaps. Peak is independent of voice count.
   master.gain.value=0;master.connect(shaper).connect(ac.destination)
 }
 function update(vol){
   if(!audio)return
   const now=audio.currentTime
   master.gain.setTargetAtTime(level(vol)*.5,now,.006)
 }
 function buffer(e){
   const k=keyOf(e)
   if(!bank.has(k)){
     const channels=memory.get(k)||renderVoice(e)
     const b=audio.createBuffer(2,channels[0].length,HZ)
     channels.forEach((x,i)=>b.copyToChannel(x,i))
     memory.delete(k);bank.set(k,b)
   }
   return bank.get(k)
 }
 function stop(){
   for(const v of voices)v.stop()
   voices.clear();lastTick=-999
 }
 function cue(e,speed=1){
   if(!audio)return
   const b=buffer(e),source=audio.createBufferSource()
   // Prefer the fixed-step clock during bursts. Reset after pause/seek or input starvation.
   const now=audio.currentTime
   let when=now+.006
   if(Number.isFinite(e.tick)){
     if(e.tick>=lastTick&&e.tick-lastTick<32&&speed===lastSpeed)
       when=Math.max(now,Math.min(now+.024,lastTime+(e.tick-lastTick)/(120*speed)))
     lastTime=when;lastTick=e.tick;lastSpeed=speed
   }
   if(voices.size>=24){const first=voices.values().next().value;first.stop();voices.delete(first);stolen++}
   source.buffer=b
   source.playbackRate.value=playback(e)*speed
   source.onended=()=>{voices.delete(source);source.disconnect()}
   source.connect(master);source.start(when);voices.add(source)
   started++;peak=Math.max(peak,voices.size)
 }
 return {setup,update,cue,stop,get bus(){return master},
  get stats(){return {started,peak,stolen,active:voices.size,cached:memory.size+bank.size,state:audio?.state}}}
}
