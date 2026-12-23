import {PROFILES,clamp} from '../kit/controller.mjs'
import {controls} from '../kit/gestures.mjs'
import {measure} from '../kit/bench.mjs'
const $=id=>document.getElementById(id)
const storeKey='stride.human.v060'
export const names=Object.keys(PROFILES)
const comments=[
  'Emberline の基本値を引き継いだ標準型。地上の応答とジャンプの勢いを両立します。',
  '短く止まり、素早く切り返す地上重視の設定。遮蔽物の横から出入りするときの感触を試せます。',
  'ジャンプ中のしゃがみで前へ加速。着地直前にジャンプを入力すると、速度を保って跳び続けられます。'
]
const motorFields=[
  ['run','疾走速度　m/s',7.5,11,.05],['runAccel','疾走加速　m/s²',24,95,1],
  ['brake','制動　m/s²',30,125,1],['reverse','切り返し　m/s²',36,140,1],
  ['air','空中制御　m/s²',0,30,.1],['slideKick','滑走加速　m/s',0,3,.05],
  ['slideTime','滑走時間　秒',.35,1.2,.01],['jump','跳躍初速　m/s',6.8,8.5,.05],
  ['airKick','空中滑走の加速　m/s',0,4,.05]
]
const screenFields=[
  ['sense','マウス感度　%',10,250,1],['touch','タッチ感度　%',25,210,1],['pad','パッド感度　%',25,210,1],
  ['aimScale','照準時感度　%',20,100,1],['fov','水平画角　16∶9',80,118,1],['fovGain','走行時の拡張　°',0,12,.1],
  ['motion','視点の揺れ　%',0,130,1],['volume','音量　%',0,100,1],['quality','描画解像度　%',50,125,5]
]
const checks=[['body','胴体と脚を表示　Y'],['bodyShadow','プレイヤーの影'],['weapon','両腕と銃を表示　V'],['auto','前進時に自動で走る'],['invert','視点の上下を反転']]
const inputDials=[['tapMs','二度押し間隔　ms',140,400,5]]
const aimDials=[['assistAngle','判定角度　°',.5,15,.1],['assistRange','有効距離　m',5,80,1],['assistStrength','補正の強さ　%',0,100,1]]
const toggles=[['toggleAim','照準をトグルにする'],['toggleLow','しゃがみをトグルにする'],['doubleTap','WASD の二度押しで走る・滑る']]
const aimSwitch=[['assist','照準中のエイムアシスト']]
const defaults={...controls,sense:100,touch:100,pad:100,aimScale:68,fov:103,fovGain:6.4,motion:70,volume:38,quality:100,body:true,bodyShadow:true,weapon:true,auto:false,invert:false}
export function settings(changed){
  let saved={},migrating=false
  try{const latest=localStorage.getItem(storeKey);migrating=!latest;saved=JSON.parse(latest||localStorage.getItem('stride.human.v041')||localStorage.getItem('stride.human.v040')||localStorage.getItem('stride.human.v030')||localStorage.getItem('stride.human.v020')||localStorage.getItem('stride.human.v010'))||{}}catch{}
  // Keep older per-profile dials and records. The first visit to 0.6 always starts on FLOW.
  let id=!migrating&&names.includes(saved.id)?saved.id:'FLOW'
  const profiles={},options={...defaults}
  function bounds(name){
    const p=profiles[name],base=PROFILES[name]
    p.slideCap=Math.max(base.slideCap,p.run+p.slideKick)
    p.airCap=Math.max(base.airCap,p.slideCap,p.run+p.airKick)
  }
  function assign(to,src,fields){
    for(const [key,,lo,hi] of fields)if(Number.isFinite(src?.[key]))to[key]=clamp(src[key],lo,hi)
  }
  for(const name of names){
    profiles[name]={...PROFILES[name]}
    assign(profiles[name],saved.profiles?.[name],motorFields);bounds(name)
  }
  assign(options,saved.options,[...screenFields,...inputDials,...aimDials])
  for(const [key] of [...checks,...toggles,...aimSwitch])if(typeof saved.options?.[key]==='boolean')options[key]=saved.options[key]
  const best=saved.best&&typeof saved.best==='object'?saved.best:{}
  function persist(){
    try{localStorage.setItem(storeKey,JSON.stringify({id,options,profiles,best}))}catch{}
  }
  function stamp(){return '030_'+id+motorFields.map(([k])=>profiles[id][k]).join('_')}
  function record(time){
    const key=stamp()
    if(!best[key]||best[key]>time){
      best[key]=time;persist();return true
    }
    return false
  }
  function bench(){
    $('compare').innerHTML='<table><thead><tr><th>タイプ</th><th>疾走まで</th><th>停止距離</th><th>反転</th><th>飛距離</th></tr></thead><tbody>'+
      names.map(name=>{
        const {start,distance,reverse,carry}=measure(profiles[name])
        return '<tr class="'+(name===id?'selected':'')+'"><td>'+name+'</td><td>'+start+' ms</td><td>'+distance.toFixed(2)+' m</td><td>'+reverse+' ms</td><td>'+carry.toFixed(2)+' m</td></tr>'
      }).join('')+'</tbody></table>'
  }
  function dials(node,fields,obj){
    node.replaceChildren()
    for(const [key,text,min,max,step] of fields){
      const el=document.createElement('label');el.className='dial'
      el.innerHTML='<span>'+text+'</span><input type="range" aria-label="'+text+'" min="'+min+'" max="'+max+'" step="'+step+'"><output></output>'
      el.children[1].id=key==='touch'?'touchSensitivity':key
      const control=el.children[1],display=el.children[2]
      control.value=obj[key]
      const show=()=>display.value=obj[key].toFixed(step<.1?2:step<1?1:0)
      control.oninput=()=>{
        obj[key]=Number(control.value);show()
        if(obj!==options){bounds(id);changed('tune');bench()}
        else changed(key)
        persist()
      }
      show();node.appendChild(el)
    }
  }
  function refresh(){
    document.querySelectorAll('[data-mode]').forEach(el=>{
      el.classList.toggle('active',el.dataset.mode===id)
      el.setAttribute('aria-pressed',String(el.dataset.mode===id))
    })
    $('explain').textContent=comments[names.indexOf(id)]
    dials($('dials'),motorFields,profiles[id]);bench()
  }
  function select(index){
    const name=names[index]
    if(id===name||!name)return
    id=name
    refresh();persist();changed('mode')
  }
  for(const key of ['modes','choice']){
    names.forEach((name,i)=>{
      const b=document.createElement('button')
      b.dataset.mode=name;b.textContent=name
      b.onclick=()=>select(i)
      $(key).append(b)
    })
  }
  function views(){
    dials($('videoDials'),screenFields,options)
    dials($('tapFields'),inputDials,options)
    dials($('aimFields'),aimDials,options)
    for(const [section,group] of [['toggles',checks],['inputToggles',toggles],['aimToggle',aimSwitch]]){
    $(section).replaceChildren()
    for(const [key,text] of group){
      const e=document.createElement('label');e.className='check'
      e.innerHTML='<span>'+text+'</span><input type="checkbox">'
      const control=e.children[1];control.id=key;control.checked=options[key]
      control.onchange=()=>{options[key]=control.checked;persist();changed(key)}
      $(section).append(e)
    }
    }
  }
  document.querySelectorAll('nav button').forEach(btn=>btn.onclick=()=>{
    document.querySelectorAll('nav button').forEach(b=>{
      b.classList.toggle('active',b===btn);$(b.dataset.tab).hidden=b!==btn
    })
    document.querySelector('.scroll').scrollTop=0
  })
  $('factory').onclick=()=>{profiles[id]={...PROFILES[id]};refresh();changed('tune');persist()}
  $('defaultInput').onclick=()=>{Object.assign(options,controls);views();persist();changed('controls')}
  $('clean').onclick=()=>{
    for(const [k] of [...screenFields,...checks])options[k]=defaults[k]
    views();persist();changed('quality')
  }
  $('save').onclick=()=>{
    const content=JSON.stringify({version:'0.7.1',name:id,controller:profiles[id],options,measurements:measure(profiles[id])},null,2)
    const a=document.createElement('a')
    a.download='Stride-'+id+'-v071.json';a.href=URL.createObjectURL(new Blob([content],{type:'application/json'}))
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
  }
  refresh();views()
  return {get id(){return id},get tune(){return profiles[id]},get best(){return best[stamp()]||0},
    record,options,select,setBody(on){options.body=on;$('body').checked=on;persist()},weapon(){options.weapon=!options.weapon;persist();views()}}
}
