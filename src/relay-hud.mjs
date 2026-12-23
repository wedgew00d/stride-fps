import {Vector3} from 'three'
import {B,DECK,LIP,PANEL,jobs,marks} from './relay.mjs'
const $=id=>document.getElementById(id)
export function relayHud(relay,touch){
 const hint=$('mantleHint'),ui=$('relayHud'),mark=$('rMark'),v=new Vector3()
 const use=document.querySelector('[data-act=interact]')
 const steps=Array.from($('rLine').children)
 const put=(el,text)=>{if(el.textContent!==text)el.textContent=text}
 function update(s,device,focus,nearby,run,camera){
   const a=relay.state,c=relay.current,pad=device==='pad',tap=device==='touch',key=pad?'L1':tap?'操作':'E'
   const onDeck=s.y>DECK-.09&&s.z<LIP+.3
   const inside=document.body.classList.contains('play')&&(run||!!focus||!!c||s.x<-5.83&&s.x>-9.78&&s.z>7.44&&s.z<17)
   const win=a.score===marks.length
   const stage=a.phase<3?a.phase:onDeck?4:3,job=jobs[a.phase]
   const held=c?.holding
   document.body.classList.toggle('piloting',!!held)
   document.body.classList.toggle('linking',!!c)
   document.body.classList.toggle('relay',inside)
   $('race').hidden=inside
   if(touch){
     use.hidden=!(nearby||focus||held||c&&!c.latched&&!c.back)
     put(use,held?'離す':c?'取消':focus?'操作':'登る')
   }
   ui.hidden=!inside
   if(!inside)return
   const current=c?jobs.findIndex(j=>j.id===c.id):a.phase
   put($('rStep'),win?'COMPLETE':held?'TRIM    '+a.score+' / 3':'0'+((c&&current<3?current:stage)+1)+'   /   05')
   put($('rTitle'),win?'接続完了':held?'十字をリングに合わせる':c?jobs[current].title:stage===3?'ゲートの奥の台に登る':job.title)
   for(let i=0;i<steps.length;i++)steps[i].className=win||i<stage?'done':i===stage?'next':''
   const note=$('rNote')
   note.hidden=!!(focus||nearby||s.climb)
   const gamepad=tap||pad
   const gate=s.z>PANEL-.22&&Math.abs(s.x-B)>.81
   const confirm={cell:'セル装着',push:'通電',lever:'ゲート開放',pilot:'操縦桿を離す'}
   const msg=held?(win?(tap?'「離す」で操作を戻す':key+'   離す    /    '+(pad?'↑':'6')+'   もう一度'):
     (gamepad?'左スティック':'WASD')+'   移動して静止   /   '+(tap?'「離す」':key+'  離す')):
     c?(c.back?'中断':c.latched?confirm[c.id]:(tap?'「取消」':key+'  取り消す')):
     s.low?'立ち上がる':win?(tap?'「設定」から再挑戦':(pad?'↑':'6')+'   もう一度'):
     stage===3?(gate?(s.x<B?'右のゲートを通る':'左のゲートを通る'):'台の正面に近づく'):stage===4?'操縦桿に近づく':'端末に近づいて正面を向く'
   put(note,msg)
   if(focus){
      hint.hidden=false;put(hint.firstElementChild,key)
      put(hint.children[1],win?'もう一度調整する':focus.title);put(hint.lastElementChild,focus.dist.toFixed(2)+' m')
   }
   mark.hidden=!!(c||nearby||s.climb||win)
   if(!mark.hidden){
     if(stage===3)v.set(B,gate?1.51:1.22,gate?PANEL-.43:LIP+.03)
     else v.set(job.x,job.y,job.z)
     const x=v.x-s.x,z=v.z-s.z
     v.project(camera)
     const behind=v.z>1,dir=Math.cos(s.yaw)*x+Math.sin(s.yaw)*z
     const px=behind?(dir>0?.88:-.88):Math.max(-.88,Math.min(.88,v.x))
     mark.style.left=(50+px*50)+'%'
     mark.style.top=(50-(behind?0:Math.max(-.55,Math.min(.55,v.y)))*50)+'%'
     mark.className=behind||Math.abs(v.x)>.89?(px>0?'right':'left'):focus?'ready':''
   }
 }
 return {update}
}
