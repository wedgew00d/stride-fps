// STRIDE v0.4.3 • pointer lock regression on the start/resume button
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {browserInput} from '../kit/input.mjs'

test('Chromium warp • pre-lock position, zero client coordinates, button edges and real flicks',async t=>{
 const document=new EventTarget(),window=new EventTarget(),canvas=new EventTarget()
 const emit=(el,type,values={})=>el.dispatchEvent(Object.assign(new Event(type),values))
 const old=new Map()
 for(const [k,v] of Object.entries({document,window,matchMedia:()=>({matches:false}),navigator:{maxTouchPoints:0}})){
   old.set(k,Object.getOwnPropertyDescriptor(globalThis,k))
   Object.defineProperty(globalThis,k,{configurable:true,value:v})
 }
 t.after(()=>{for(const [k,v] of old)if(v)Object.defineProperty(globalThis,k,v);else delete globalThis[k]})
 const turn=[],move=(movementX,movementY,clientX=0,clientY=0)=>emit(window,'mousemove',{movementX,movementY,clientX,clientY})
 const check=(i,x,y)=>assert.ok(Math.hypot(turn[i][0]-x*.0017,turn[i][1]+y*.0017)<1e-12)
 let play=false
 const input=browserInput({canvas,settings:{sense:100},active:()=>play,menu:()=>false,
   start(){},pause(){},action(){},turn:(x,y)=>turn.push([x,y])})
 canvas.requestPointerLock=async()=>{
   // Chromium has already warped to 0,0 before the pointerlockchange callback.
   move(-400,-378);document.pointerLockElement=canvas;emit(document,'pointerlockchange')
 }
 document.exitPointerLock=()=>{document.pointerLockElement=null;emit(document,'pointerlockchange')}
 move(400,378,400,378)
 play=true;await input.lock()
 emit(canvas,'mousedown',{button:2})
 move(0,0);move(-400,-378)
 assert.equal(turn.length,0)
 move(-400,-378)
 check(0,-400,-378)
 emit(window,'mouseup',{button:2})
 move(-400,-377)
 check(1,-400,-377)
 emit(canvas,'mousedown',{button:0})
 move(-400,-378,400,378)
 assert.equal(turn.length,2)
 move(1201,-786)
 check(2,1201,-786)
 await input.unlock()
 emit(document,'pointerdown',{pointerType:'mouse',clientX:207,clientY:276})
 await input.lock()
 move(-207,-276)
 assert.equal(turn.length,3)
 input.dispose()
})
