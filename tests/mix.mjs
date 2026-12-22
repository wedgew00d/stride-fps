// Render the game PCM bank from fixed-tick event sheets. 48 kHz, 2 channels.
import {renderVoice,keyOf,ceiling,HZ,level,playback} from '../model/foley.mjs'
import {tape} from '../studio/clips.mjs'
import {createArsenal,STEP} from '../kit/index.mjs'
import {createHandling} from '../kit/handling.mjs'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const out=process.argv[2]||'verification/audio'
mkdirSync(out,{recursive:true})
const bank=new Map(),n=HZ/120
function render(name,events,end,vol,fade=.015){
 const channels=[new Float64Array(end*n),new Float64Array(end*n)]
 const voices=new Uint8Array(end*n)
 let peak=0,active=0,pcmPeak=0,density=0
 for(const e of events){
   const key=keyOf(e)
   if(!bank.has(key))bank.set(key,renderVoice(e))
   const x=bank.get(key),at=e.tick*n,speed=playback(e)*(e.speed||1)
   for(let i=0;i*speed<x[0].length-1&&at+i<channels[0].length;i++){
      const a=i*speed,j=Math.floor(a)
      const sample=at+i
      active=Math.max(active,++voices[sample])
      for(const [k,c] of channels.entries())c[sample]+=x[k][j]+(a-j)*(x[k][j+1]-x[k][j])
   }
 }
 const total=channels[0].length
 const data=Buffer.alloc(total*8)
 for(const [k,channel] of channels.entries())for(let i=0;i<total;i++){
    const v=channel[i]*level(vol)
    peak=Math.max(peak,Math.abs(v));if(Math.abs(v)>.458)density++
    const a=ceiling(v)*Math.min(1,(total-i)/(HZ*fade))
    pcmPeak=Math.max(pcmPeak,Math.abs(a));data.writeFloatLE(a,(i*2+k)*4)
 }
 assert.ok(pcmPeak<.93&&active<24)
 console.log({name,duration:total/HZ,cues:events.length,active,peak,pcmPeak,kneePercent:density*50/total})
 writeFileSync(out+'/'+name+'.f32',data)
 writeFileSync(out+'/'+name+'.json',JSON.stringify(events.map(e=>({...e,sample:e.tick*n})),null,2))
}
const flow=createArsenal(),h=createHandling(),check=[]
for(let i=0;i<425;i++){
 flow.queue({fire:i<310})
 const events=flow.update(STEP)
 const {cues}=h.advance(flow.state,events)
 check.push(...cues.map(e=>({...e,tick:i})))
}
assert.deepEqual(check.map(e=>[e.type,e.tick]),Array.from({length:21},(_,i)=>['shot',i*15]))
render('sr-21',check,425,.38)
render('sr-21-max',check,425,1)
const dense=check.flatMap(e=>[e,{...e,type:'plate'}])
render('plate-21',dense,425,1)
const list=JSON.parse(readFileSync('tests/takes.json','utf8'))
let offset=0,cues=[]
for(const [i,a] of list.entries()){
 const frames=tape(a.clip,a.slot)
 const scale=4/a.stride
 const events=frames.flatMap((f,j)=>j<a.start||j>=a.start+a.stride*a.count?[]:f.handling.cues.map(e=>({...e,speed:1/scale,tick:(j-a.start)*scale})))
 if(!i){
   // Let the real-time sound design breathe after the last action.
   render('drill',events,954,.55,.15)
   console.log('Real time:',events.map(e=>e.type+'@'+e.tick).join(' '))
 }
 cues.push(...events.map(e=>({...e,tick:offset+e.tick})))
 offset+=4*a.count
}
render('film',cues,offset,.59,.18)
