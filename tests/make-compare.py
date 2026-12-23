"""Build STRIDE v0.7.1 A/B review offline. The assets are original captures and a separate concept sheet."""
from pathlib import Path
import json,base64
d=Path('media/v071')
def inline(p,t):
 return 'data:'+t+';base64,'+base64.b64encode(p.read_bytes()).decode()
files={n:[inline(d/f'STRIDE-{v}-{n}.jpg','image/jpeg') for v in ['v070','v071']] for n in ['Feet','Low','Slide']}
html="""<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>STRIDE v0.7.1　／　ORBIT　近景比較</title>
<style>
@font-face{font-family:Display;src:url('FONT_URI')}*{box-sizing:border-box}
:root{color-scheme:dark;--orange:#ff763b;--ink:#0d1921;--muted:#9faebd;--ice:#87e5df}
body{margin:0;background:#0b141d;color:#eef4fa;display:grid;place-items:center;min-height:100dvh;font:14px system-ui,"Yu Gothic",sans-serif}
main{width:min(1300px,96vw,calc((100dvh - 147px)*1.77778));min-width:min(96vw,650px);margin:10px auto;outline:1px solid #35434f;background:#15232f;border-radius:5px;overflow:hidden}
header,footer,nav,.brand,.modes{display:flex;align-items:center;gap:6px}
header,footer{justify-content:space-between;flex-wrap:wrap;padding:12px 16px;gap:10px}
.brand{gap:11px}
strong{font:italic 31px Display;letter-spacing:.6px;display:flex;align-items:center;gap:13px}
strong:before{content:'';display:block;background:var(--orange);height:23px;width:8px;transform:skew(-21deg);margin-left:5px}
small{font:17px Display;color:var(--ice)}
.brand span{color:#c7d7e5;border-left:1px solid #4e6175;padding-left:12px;font:17px Display;letter-spacing:1.4px}
button{font:600 13px system-ui,sans-serif;background:transparent;cursor:pointer;color:inherit;border:1px solid #415360;border-radius:3px;padding:0 14px;height:36px}
button:hover{border-color:#fff}button[aria-pressed=true]{color:var(--ink);background:var(--orange);border-color:var(--orange)}
#art{color:var(--ice)}#art[aria-pressed=true]{background:var(--ice);border-color:var(--ice);color:#12222a}
#view{--x:38%;position:relative;aspect-ratio:16/9;isolation:isolate;overflow:hidden;background:#07131b}
#view img{display:block;width:100%;height:100%;position:absolute;object-fit:contain;user-select:none;pointer-events:none}
#old{clip-path:inset(0 calc(100% - var(--x)) 0 0)}
#track{position:absolute;inset:0;margin:0;width:100%;height:100%;cursor:ew-resize;opacity:0;touch-action:none}
#divider{position:absolute;left:var(--x);height:100%;width:2px;background:#f5fbff;box-shadow:0 0 4px #001a;pointer-events:none;transform:translateX(-1px)}
#divider b{position:absolute;top:50%;transform:translate(-48%,-50%);background:#112331ee;border:1.5px solid white;border-radius:50%;width:38px;height:38px;display:grid;place-items:center;line-height:1;color:white;font-size:17px;font-weight:400}
#track:focus-visible~#divider b{background:var(--orange);color:#0b1722}
footer{font-size:12px;color:var(--muted)}.modes button{height:30px;font:16px Display;padding:0 14px;color:#e2eff5}
.modes button[aria-pressed=true]{background:#253d4a;border-color:#7ecfcd;color:var(--ice)}
#label{color:#fff;font:16px Display;letter-spacing:1px;margin-right:10px}
dialog{width:min(100vw,940px);background:#111c26;border:1px solid #405361;padding:0;color:white;border-radius:4px}
dialog::backdrop{background:#02060ad9}dialog img{display:block;max-width:100%;max-height:78dvh;margin:auto}dialog header{position:sticky;top:0;background:#172632}dialog span{font:18px Display;letter-spacing:1px}
#view.edge #divider{display:none}
@media(max-width:860px){header,footer{padding:9px 10px}button{height:32px;padding:0 10px;font-size:12px}.brand span{font-size:14px}strong{font-size:24px}footer{font-size:11px}#label{display:none}#divider b{width:28px;height:28px;font-size:14px}}
</style>
<main><header><div class="brand"><strong>STRIDE</strong><small>v0.7.1</small><span>AX-04　/　ORBIT</span></div>
<nav aria-label="姿勢"><button data-frame="Feet">立ち</button><button data-frame="Low">しゃがみ</button><button data-frame="Slide">滑走</button><button id="art">参考画</button></nav></header>
<section id="view"><img id="next" alt="v0.7.1 のゲーム画面"><img id="old" alt="v0.7.0 のゲーム画面"><input type="range" aria-label="左側に表示する v0.7.0 の幅" min="0" max="100" value="38" id="track"><div id="divider"><b>‹　›</b></div></section>
<footer><div class="modes"><button data-p="100">v0.7.0</button><button data-p="50">A　/　B</button><button data-p="0">v0.7.1</button></div>
<div><span id="label">SLIDE　 /　 10.5 M/S</span> 左が旧版、右が新版。境界をドラッグして比較</div></footer></main>
<dialog id="sheet"><header><span>ORBIT　 /　 v0.7.1　 DESIGN STUDY</span><button id="close">閉じる</button></header><img src="CONCEPT_URI" alt="見下ろしと滑走のための生成参考画。ゲーム画面とは異なります。"></dialog>
<script>
const frames=DATA_URI,$=id=>document.getElementById(id),track=$('track')
function split(n){
 track.value=n
 $('view').style.setProperty('--x',n+'%')
 $('view').classList.toggle('edge',n==0||n==100)
 for(const b of document.querySelectorAll('[data-p]'))b.setAttribute('aria-pressed',b.dataset.p===(n==0?'0':n==100?'100':'50'))
}
function frame(k){
 $('old').src=frames[k][0];$('next').src=frames[k][1]
 $('label').textContent={Feet:'STANDING',Low:'CROUCH',Slide:'SLIDE　 /　 10.5 M/S'}[k]
 for(const b of document.querySelectorAll('[data-frame]'))b.setAttribute('aria-pressed',b.dataset.frame===k)
}
for(const b of document.querySelectorAll('[data-frame]'))b.onclick=()=>frame(b.dataset.frame)
for(const b of document.querySelectorAll('[data-p]'))b.onclick=()=>split(b.dataset.p)
track.oninput=()=>split(track.value)
$('art').onclick=()=>$('sheet').showModal()
$('close').onclick=()=>$('sheet').close()
$('sheet').onclick=e=>{if(e.target===$('sheet'))$('sheet').close()}
frame('Slide');split(38)
</script></html>"""
html=html.replace('FONT_URI',inline(Path('fonts/BarlowCondensed_700Bold.ttf'),'font/ttf')).replace('CONCEPT_URI',inline(d/'STRIDE-v071-Concept.png','image/png')).replace('DATA_URI',json.dumps(files))
html=html.replace('</html>','<!--'+Path('fonts/OFL.txt').read_text().replace('--','—')+'--></html>')
(d/'STRIDE-v071-Compare.html').write_text(html)
