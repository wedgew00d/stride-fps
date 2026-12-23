"""STRIDE v0.7.2 review • python tests/previous.py /path/to/STRIDE-v071-Body-Awareness.html"""
from pathlib import Path
import os,sys
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport=dict(width=1280,height=720))
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
 p.set_default_timeout(180000)
 p.goto(Path(sys.argv[1]).resolve().as_uri()+'?test&manual')
 p.wait_for_function('!!window.strideTest')
 assert 'v0.7.1' in p.title()
 def key(k,n):
    p.keyboard.press(k)
    p.evaluate('n=>strideTest.pump(n)',n)
 def snap(name):
    p.screenshot(path='media/v072/STRIDE-v071-'+name+'.jpg',type='jpeg',quality=94)
    print(name)
 p.evaluate('strideTest.play()')
 key('7',4);snap('Look');key('v',56);snap('Feet')
 key('7',4);key('c',40);snap('Low')
 key('7',2);p.evaluate('strideTest.setAim(-1.65,-.95)')
 p.keyboard.down('Shift');p.keyboard.down('w')
 p.evaluate('strideTest.pump(42)')
 key('c',26);snap('Slide')
 assert not errors,errors
 b.close()
