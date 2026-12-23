import {Vector3} from 'three'
import {checkpoints} from './trainer.mjs'
const $=id=>document.getElementById(id)
const put=(el,value)=>{if(el.textContent!==value)el.textContent=value}
const word={exit:'離す',hatch:'開く',pilot:'着座',cancel:'取消'}
const help={hatch:'ハッチを開ける',pilot:'手すりを握って着座',cancel:'取り消す'}
export function flightHud(game,touch){
 const use=document.querySelector('[data-act=interact]'),mark=$('rMark'),hint=$('mantleHint'),note=$('rNote')
 const vec=new Vector3(),label=document.querySelector('.rLabel b')
 function update(s,camera,device,active,ready){
   const {board,f,returning,done}=game,{driver,track,opened,aboard}=board
   const request=ready?game.focus(s):null
   const tap=device==='touch',pad=device==='pad',key=pad?'L1':tap?word[request]:'E'
   const forward=tap||pad?'左スティック':'W',back=tap||pad?'後ろに移動':'S で後退'
   document.body.classList.toggle('piloting',!!driver)
   document.body.classList.toggle('linking',!!track)
   document.body.classList.toggle('relay',active)
   $('relayHud').hidden=!active
   $('race').hidden=true
   if(!active)return
   $('aim').hidden=!!track
   if(touch){
     use.hidden=!request;put(use,word[request]||'操作')
   }
   const goal=checkpoints[f.count],win=!goal
   const stage=done?5:returning||win&&!driver?4:driver?3:opened?2:s.z<5?1:0
   put(label,driver?'FLIGHT   /   08':'KESTREL    08')
   put($('rStep'),done?'COMPLETE':driver?'GATE   '+f.count+' / 3':returning?'AUTO':'0'+(1+stage)+'   /   05')
   const title=done?'搭乗訓練完了':driver?win?'全ゲート通過':f.miss?(f.x>goal.x?'左':'右')+'へ移動':Math.ceil(goal.d+f.z)+' m　ゲート 0'+(1+f.count):
     returning?'自動帰還中':track?.reverse?'操作を戻す':track?.id==='pilot'?'操縦系に接続中':track?'ハッチ開放中':win?'甲板に降りる':
     !opened?stage===0?'訓練機に近づく':'後部ハッチを開ける':aboard?'操縦席に戻る':'機内の操縦席へ'
   put($('rTitle'),title)
   for(const [i,el] of Array.from($('rLine').children).entries())el.className=i<stage?'done':i===stage?'next':''
   hint.hidden=!request||!!driver
   if(!hint.hidden){
     put(hint.firstElementChild,key);put(hint.children[1],help[request])
     put(hint.lastElementChild,'')
   }
   note.hidden=!hint.hidden||!!track&&!driver
   const exit=tap?'「離す」で帰還':key+'  離席・帰還'
   const text=done?(tap?'設定から再挑戦':(pad?'←':'8')+'  もう一度'):
     driver?(win?exit:(tap||pad?forward+'  操縦':'W S  前後　A D  左右')+'　/　'+exit):
     returning?'着艦後にハッチ開放':win?(Math.cos(s.yaw)>0?back:'前進')+'してスロープを下りる':
     !opened&&stage===0?forward+'  でスロープを上る':!opened?'ハッチの中央へ':forward+'  で座席に近づく'
   if(!note.hidden)put(note,text)
   mark.hidden=!!track||returning||done
   if(!mark.hidden){
     vec.set(0,opened?win?.32:2.48:2.57,opened?win?10.44:1.06:2.93)
     const x=vec.x-s.x,z=vec.z-s.z
     vec.project(camera)
     const right=Math.cos(s.yaw)*x+Math.sin(s.yaw)*z>0,behind=vec.z>1
     const edge=behind||Math.abs(vec.x)>.89,px=edge?(right?.86:-.86):vec.x
     mark.style.left=(50+px*50)+'%';mark.style.top=(50-(edge?0:Math.max(-.52,Math.min(.51,vec.y)))*50)+'%'
     mark.className=edge?(right?'right':'left'):request?'ready':''
   }
 }
 return {update,clear(){put(label,'RELAY　06')}}
}
