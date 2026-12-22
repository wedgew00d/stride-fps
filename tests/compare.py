"""Render a side-by-side comparison sheet from the captured, unaltered in-engine views."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys,base64
root=Path(sys.argv[1] if len(sys.argv)>1 else 'review/v041')
output=Path(sys.argv[2] if len(sys.argv)>2 else 'Stride-v041-Compare.jpg')
font=base64.b64encode(Path('fonts/BarlowCondensed_700Bold.ttf').read_bytes()).decode()
page="""<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:b;src:url(data:font/ttf;base64,%s)}
*{box-sizing:border-box;margin:0}
body{background:#10171c;color:#eaf0f4;padding:0 32px;font-family:b}
header,footer,figcaption{display:flex;align-items:center}
header{height:104px;gap:28px}
h1{font-size:61px;letter-spacing:1px;transform:skewX(-9deg)}
h2{font-size:33px;letter-spacing:2.5px;color:#c3d4dd}
i{background:#ff6426;color:#111920;font-size:28px;padding:4px 14px;letter-spacing:1px}
em{width:13px;background:#ff6526;height:42px;transform:skewX(-9deg);margin-right:-10px}
strong{color:#a6e8da}
aside{margin-left:auto;color:#91a7b5;letter-spacing:2.6px;font:700 17px monospace}
main{display:grid;grid-template-columns:912px 912px;gap:20px 16px}
img{display:block;width:912px;height:513px}
figcaption{height:49px;background:#1c2831;border-top:3px solid #6b7a85;color:#e6eff3;letter-spacing:1.4px;font-size:24px;padding:0 17px}
figcaption span{margin-left:auto;color:#92aab4;font-size:18px;letter-spacing:1.8px}
figure:nth-child(2) figcaption{border-color:#fe6429}
figure:nth-child(n+3) figcaption{border-color:#76dccb}
footer{height:58px;letter-spacing:2.1px;font-size:18px;color:#94abb6;gap:34px}
footer strong{margin-left:auto}
</style><header><em></em><h1>STRIDE</h1><i>v0.4.1</i><h2>FIRST-PERSON ARMS &amp; WEAPONS</h2><aside>MODEL &amp; MOTION STUDIO &nbsp; / &nbsp; 04</aside></header><main>"""%font
for num,title,description in [('02','v0.3.0　 /　 BASELINE','SR-17　 •　 FLOW　 /　 HIP'),('01','v0.4.1　 /　 FIRST-PERSON','SR-17　 •　 FLOW　 /　 HIP'),('08','AX-04　 /　 ARM RIG','SR-17　 •　 EXTERNAL'),('10','AX-04　 /　 GLOVE','SR-17　 •　 SUPPORT')]:
 img=base64.b64encode(next(root.glob('Stride-v041-'+num+'-*.jpg')).read_bytes()).decode()
 page+='<figure><figcaption>'+title+'<span>'+description+'</span></figcaption><img src="data:image/jpeg;base64,'+img+'"></figure>'
page+='</main><footer>ALPINE RANGE　 /　 MATCHED START POSITION　 /　 NATIVE VIEWMODEL FOV<strong>WEBGL 2　 •　 120 HZ SIMULATION</strong></footer>'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME'))
 p=b.new_page(viewport={'width':1904,'height':1306})
 p.set_content(page.replace('　','&nbsp;').replace('•','·'))
 p.evaluate('document.fonts.ready')
 p.screenshot(path=output,quality=95)
 b.close()
