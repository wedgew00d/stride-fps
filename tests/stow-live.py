"""STRIDE v0.7.3 • keyboard delivery through the normal page and animation loop."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os,sys
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 errors=[]
 p=b.new_page(viewport=dict(width=804,height=452))
 p.set_default_timeout(120000)
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
 p.goto(Path(sys.argv[1] if len(sys.argv)>1 else 'index.html').resolve().as_uri())
 p.wait_for_selector('#boot',state='hidden')
 assert p.evaluate('!window.strideTest')
 print(b.version,p.title(),'normal boot')
 p.keyboard.press('7')
 p.wait_for_selector('#armament',state='visible')
 p.evaluate("""()=>{const a=document.getElementById('armament')
   window.steps=[]
   new MutationObserver(()=>{const n=Number(a.style.opacity);if(steps.at(-1)!==n)steps.push(n)})
   .observe(a,{attributes:true,attributeFilter:['style']})}""")
 p.keyboard.press('v')
 p.wait_for_function("document.querySelector('#armament').hidden")
 print('7 → V down',p.evaluate('steps.slice()'))
 p.keyboard.press('v')
 p.wait_for_function("""()=>{const a=document.querySelector('#armament');return !a.hidden&&a.style.opacity==='1'}""")
 sequence=p.evaluate('steps.slice()')
 print('V down and up',sequence)
 assert len(sequence)>=3 and any(0<n<1 for n in sequence)
 p.keyboard.press('g')
 p.wait_for_selector('#menu',state='visible')
 print('Pause OK, no debug parameters or external requests')
 assert not errors,errors
 b.close()
