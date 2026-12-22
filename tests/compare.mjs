// STRIDE v0.4.3 · build the self-contained design review from the actual stills
import {readFileSync as read,writeFileSync as write} from 'node:fs'
const image=f=>'data:image/'+(f.endsWith('.png')?'png':'jpeg')+';base64,'+read('media/'+f).toString('base64')
const assets=['refs/STRIDE-v042-CT-Target.png','refs/Stride-v041-01-Range.jpg',...['SR17','Range','VX9','Rifle','Sidearm'].map(n=>'v043/STRIDE-v043-'+n+'.jpg')].map(image)
const font=read('fonts/BarlowCondensed_700Bold.ttf').toString('base64')
const html=`<!doctype html><html lang="ja"><meta charset=utf-8>
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>STRIDE v0.4.3　ORBIT &amp; AURORA　/　比較</title>
<style>
@font-face{font-family:B;src:url(data:font/ttf;base64,${font})}
*{box-sizing:border-box}body{background:#0c141c;color:#edf7f7;margin:0;font:14px system-ui,sans-serif;display:grid;min-height:100svh;place-items:center}
main{width:min(97vw,1610px,calc((100svh - 145px)*1.77778));min-width:min(97vw,600px);margin:14px auto}
header,footer,nav,.title{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
header,footer{justify-content:space-between;padding:9px 0 11px}header{gap:13px}
.title{font:italic 25px B, sans-serif;gap:10px;white-space:nowrap}strong{font:italic 22px B;color:white}
.title:before{content:"";background:#ff7730;width:8px;height:19px;transform:skew(-18deg);margin:0 3px 0 4px}
small{font:15px B;color:#96b6c4;letter-spacing:1px}.title small{margin-top:5px}
button{font:600 13px system-ui;color:#d3e7ec;background:#192935;border:1px solid #425562;border-radius:3px;min-height:35px;padding:0 13px;cursor:pointer}
button:hover,button:focus-visible{border-color:#9bf2e3;color:white}button[aria-pressed="true"]{background:#ff7531;color:#101c27;border-color:transparent}
figure{--p:50%;margin:0;position:relative;isolation:isolate;overflow:hidden;aspect-ratio:16/9;background:#18252b;touch-action:pan-y;cursor:ew-resize;user-select:none}
figure:focus-visible{outline:2px solid #79ddd6}img{width:100%;height:100%;display:block;position:absolute;inset:0;pointer-events:none}
#left{clip-path:inset(0 calc(100% - var(--p)) 0 0)}#line{height:100%;width:2px;position:absolute;top:0;left:var(--p);background:white;box-shadow:0 0 7px #0009;transform:translateX(-1px)}
#line:after{content:"‹ ›";line-height:28px;display:block;position:absolute;text-align:center;top:50%;left:50%;transform:translate(-50%,-50%);white-space:nowrap;font:22px/32px B;color:#142432;background:#f8fdff;width:32px;height:32px;border-radius:50%;box-shadow:0 2px 8px #0006}
.edge #line{display:none}footer{color:#a5c1c9;font-size:12px}footer button{height:34px;font-size:12px}footer button[aria-pressed="true"]{background:#97ede2}
#note{flex:1;min-width:215px;margin:0;line-height:1.65}#status{font:16px B;letter-spacing:1.5px;color:#9ce2dc;min-width:42px;text-align:right}
@media(max-width:840px){main{width:96vw}header{gap:9px}button,footer button{padding:0 7px;font-size:11px;min-height:33px}.title{font-size:20px}.title small{font-size:13px}#note{order:3;flex-basis:100%}nav{gap:4px}}
@media(max-height:520px) and (orientation:landscape){main{min-width:0;margin:0;width:min(98vw,calc((100svh - 90px)*1.77778))}header,footer{padding:4px 0}.title,#note{display:none}nav{margin:auto}}
</style>
<main><header><div class="title">STRIDE <small>v0.4.3　 /　 ORBIT &amp; AURORA</small></div>
<nav id="modes" aria-label="比較する構図"><button>採用画 × 実装</button><button>試験場 新旧</button><button>SR-17 × VX-9</button><button>側面</button></nav></header>
<figure id="panel" tabindex="0" role="slider" aria-label="左の画像を見せる割合" aria-valuemin="0" aria-valuemax="100">
<img alt="" id="right"><img alt="" id="left"><div id="line"></div></figure>
<footer><nav id="options"><button></button><button>左右比較</button><button></button></nav><div id="status"></div><p id="note"></p></footer>
</main>
<script>
const assets=${JSON.stringify(assets)}, pairs=[
[0,2,'C-T 採用画','v0.4.3 実装','境界をドラッグして比較。左は v0.4.2 のコンセプト画、右は Studio の3D表示。甲板は固定背景です。'],
[1,3,'v0.4.1','v0.4.3','試験場のスタート地点。どちらも FLOW、SR-17 の腰構え。照準の下に残る視界と前腕の形に注目。'],
[2,4,'SR-17','VX-9','Studio の C-T 視点。武器に合わせた両手の位置と残弾表示を比べられます。'],
[5,6,'SR-17','VX-9','Studio の銃単体表示。各モデルが見やすい個別の倍率で撮影しています。']]
const el=id=>document.getElementById(id),panel=el('panel'),tabs=[...el('modes').children],opts=[...el('options').children]
let pos=50,mode=0,pid=null
function split(p){
 pos=Math.max(0,Math.min(100,Math.round(p)))
 panel.style.setProperty('--p',pos+'%')
 panel.classList.toggle('edge',pos===0||pos===100)
 panel.setAttribute('aria-valuenow',pos)
 opts.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===(pos===100?0:pos===0?2:1))))
 el('status').textContent=pos+'%'
}
function select(i){
 mode=i;const [a,b,l,r,n]=pairs[i]
 tabs.forEach((t,k)=>t.setAttribute('aria-pressed',String(i===k)))
 el('left').src=assets[a];el('right').src=assets[b]
 opts[0].textContent=l;opts[2].textContent=r;el('note').textContent=n
 panel.setAttribute('aria-label',l+' を表示する割合、右側は '+r)
 split(50)
}
function drag(e){const r=panel.getBoundingClientRect();split((e.clientX-r.left)*100/r.width)}
panel.onpointerdown=e=>{pid=e.pointerId;panel.setPointerCapture(pid);drag(e)}
panel.onpointermove=e=>{if(pid===e.pointerId)drag(e)}
panel.onpointercancel=panel.onpointerup=()=>{pid=null}
tabs.forEach((b,i)=>b.onclick=()=>select(i));opts.forEach((b,i)=>b.onclick=()=>split([100,50,0][i]))
document.onkeydown=e=>{
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){split(pos+(e.key==='ArrowRight'?1:-1)*(e.shiftKey?1:5));e.preventDefault()}
 else if(e.key==='Home'||e.key==='End'){split(e.key==='Home'?0:100);e.preventDefault()}
 else if('1234'.includes(e.key)&&e.key.length===1)select(+e.key-1)
}
select(0)
</script></html>`
write(process.argv[2]||'STRIDE-v043-Compare.html',html+'\n<!--'+read('fonts/OFL.txt','utf8').replaceAll('--','—')+'-->\n')
