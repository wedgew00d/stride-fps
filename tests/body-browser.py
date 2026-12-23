"""STRIDE v0.7.0 · deterministic input, fixed-step camera comparison and Studio. python tests/body-browser.py [out]"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys
out=Path(sys.argv[1] if len(sys.argv)>1 else 'media/v070')
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport=dict(width=1280,height=720))
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
 p.on('console',lambda m:errors.append(m.text[:240]) if m.type=='error' else None)
 p.set_default_timeout(180000)
 p.goto(Path('index.html').resolve().as_uri()+'?test&manual')
 p.wait_for_function("!!window.strideTest")
 print(b.version,p.title(),flush=True)
 def ev(expr):
    return p.evaluate('()=>{const t=strideTest,K=t.studio,P=t.pilotBody;'+expr+'}')
 def snap(name):
    p.screenshot(path=str(out/('STRIDE-v070-'+name+'.jpg')),type='jpeg',quality=94)
    print(name,flush=True)
 def key(key,ticks=0):
    p.keyboard.press(key)
    ev(f't.pump({ticks})')
 def shot():
    return ev('return [t.camera.matrixWorld.toArray(),t.camera.projectionMatrix.toArray(),t.state.gear.ammo,t.state.s.tick]')
 snap('Title')
 ev('t.play()')
 key('7',4)
 assert ev('return t.state.id==="FLOW"&&P.rig.root.visible&&P.shadow.root.visible&&P.rig.bib.visible&&!P.rig.core.head.visible')
 snap('Look')
 key('v',4)
 assert ev('return !t.state.options.weapon')
 before=shot()
 key('y')
 assert ev('return !t.state.options.body&&!P.rig.root.visible&&!P.shadow.root.visible')
 assert shot()==before
 snap('Off')
 key('y')
 assert shot()==before
 snap('Feet')
 key('c',40)
 assert ev('return P.frame.low>.7')
 snap('Low')
 key('7',2)
 ev('t.setAim(-1.65,-.95)')
 p.keyboard.down('Shift');p.keyboard.down('w')
 ev('t.pump(42)')
 key('c',26)
 assert ev('return P.frame.glide>.55')
 snap('Slide')
 p.keyboard.up('Shift');p.keyboard.up('w')
 ev('t.action("pilot");t.pump(4)')
 key('e',83)
 print('Seat',ev('return [P.frame.seat,t.relay.current?.tick,P.shadow.root.visible]'),flush=True)
 assert ev('return P.frame.seat===1&&t.relay.current.tick===78&&!P.shadow.root.visible')
 snap('Pilot')
 key('e',82)
 assert ev('return !t.relay.current&&P.frame.seat===0&&P.shadow.root.visible')
 ev('t.openStudio()')
 for clip,tick,yaw,pic in [('idle',23,2.34,'Studio'),('sprint',52,1.84,'Sprint'),('slide',45,2,'LowSide'),('sticks',132,1.84,'Seat')]:
    ev(f'K.selectClip("{clip}");K.look("body");K.scrub({tick});K.state.cam.yaw={yaw};K.render()')
    assert ev('return K.state.look==="body"&&t.weapon.arms.left.state.error<.00001&&t.weapon.arms.right.state.error<.00001')
    snap(pic)
 ev('K.state.bones=true;K.state.targets=true;K.render()')
 snap('Joints')
 p.set_viewport_size(dict(width=390,height=844));ev('K.render()')
 snap('Vertical')
 ev('K.close();t.action("body");t.pump(4)')
 assert ev('return P.frame.low<.01&&P.rig.root.visible')
 assert not errors,errors
 print('Fixed-tick body toggle, pilot release, both grips, Studio and resize OK. No external requests.')
 b.close()
