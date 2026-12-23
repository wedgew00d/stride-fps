"""STRIDE v0.7.2 | WebGL2 touch viewport checks in Chromium."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os
out=Path('media/v072')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport=dict(width=844,height=390),is_mobile=True,has_touch=True)
 p.set_default_timeout(130000)
 errors=[]
 p.on('pageerror',lambda x:errors.append(str(x)))
 p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
 p.goto(Path('index.html').resolve().as_uri()+'?test&manual')
 p.wait_for_function('!!window.strideTest')
 print(b.version,p.title(),'touch viewport emulation')
 ev=p.evaluate
 ev('window.t=strideTest;window.r=t.pilotBody.rig;true')
 p.locator('#bodyStart').tap()
 ev('t.pump(4)')
 assert ev('t.state.playing&&t.state.options.body&&t.state.s.pitch< -1.3')
 p.keyboard.press('v')
 ev('t.pump(49)')
 def capture(name):
    assert ev('r.root.visible&&!r.core.waist.visible&&!r.core.torso.visible&&!r.bib.visible&&r.legs.every(l=>l.thigh.visible&&l.shoe.visible)')
    assert ev('Math.abs(t.camera.aspect-innerWidth/innerHeight)<1e-4')
    p.screenshot(path=str(out/('STRIDE-v072-'+name+'.jpg')),type='jpeg',quality=94)
    print(name,ev('[t.camera.aspect, t.camera.fov,t.state.s.pitch,t.pilotBody.frame.low]'))
 capture('Touch')
 p.locator('[data-act=low]').tap()
 ev('t.pump(42)')
 assert ev('t.pilotBody.frame.low>.9')
 capture('TouchLow')
 p.set_viewport_size(dict(width=390,height=844))
 ev("new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))")
 ev('t.setAim(-1.65,-1.51);t.pump(4)')
 capture('PortraitLow')
 p.locator('[data-act=low]').tap()
 ev('t.pump(48)')
 capture('Portrait')
 assert ev('t.pilotBody.frame.low<.1&&!t.carry.visible')
 assert not errors,errors
 print('Touch start and crouch, V by keyboard, portrait release, no external requests')
 b.close()
