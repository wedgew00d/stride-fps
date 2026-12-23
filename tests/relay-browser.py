"""STRIDE v0.7.0. Chromium touch emulation, simulated standard pad, keyboard arbitration."""
from pathlib import Path
import os,sys
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport=dict(width=844,height=390),is_mobile=True,has_touch=True)
 p.set_default_timeout(160000)
 errors=[]
 p.on('pageerror',lambda err:errors.append(str(err)))
 p.on('request',lambda req:errors.append(req.url) if req.url.startswith('http') else None)
 p.on('console',lambda msg:errors.append(msg.text[:210]) if msg.type=='error' else None)
 p.add_init_script("""localStorage.setItem("stride.human.v041",JSON.stringify({id:"CORE",options:{sense:133}}))""")
 p.goto(Path('index.html').resolve().as_uri()+'?test&manual')
 p.wait_for_function('!!window.strideTest')
 ev=p.evaluate
 print(b.version,p.title())
 ev("""window.t=strideTest;window.r=t.relay;window.pump=n=>t.pump(n);
   window.skipped=[];window.addEventListener('keydown',e=>{if(/^Digit[123]$/.test(e.code))skipped.push([e.code,e.defaultPrevented])})
   true""")
 def advance(n):
    ev("n=>pump(n)",n)
 def photo(name):
    if len(sys.argv)>1:p.screenshot(path=Path(sys.argv[1])/('STRIDE-v070-Touch-'+name+'.jpg'),quality=93)
 def checkButtons():
    rects=ev("""()=>Array.from(document.querySelectorAll('#touch [data-act],#reset,#gear')).filter(e=>e.offsetWidth).map(e=>{
      const {left,right,top,bottom}=e.getBoundingClientRect()
      return [left,right,top,bottom,e.id||e.dataset.act]})""")
    for i,(l,r,t,d,key) in enumerate(rects):
        assert 0<=l<r<=p.viewport_size['width'] and 0<=t<d<=p.viewport_size['height'],(key,l,r,t,d)
        for a,h,c,e,name in rects[:i]:
            assert l>=h or r<=a or t>=e or d<=c,(key,name)
 assert ev("t.state.id==='FLOW' && t.state.options.sense===133")
 assert p.locator('[data-mode] b').count()==0
 for mode in ['SNAP','CORE','FLOW']:
    p.locator('#modes [data-mode='+mode+']').tap()
    for key in '123':p.keyboard.press(key)
    assert ev('t.state.id')==mode
 assert ev("skipped.length===9&&skipped.every(a=>!a[1])")
 assert ev("JSON.parse(localStorage.getItem('stride.human.v060')).id==='FLOW'")
 print('1 / 2 / 3 unbound for every profile, first-run FLOW and preserved sensitivity OK')
 p.locator('#relayStart').tap()
 advance(3)
 assert ev("t.focus?.id==='cell'")
 tap=p.locator('[data-act=interact]')
 def resize(w,h):
    p.set_viewport_size(dict(width=w,height=h))
    ev("new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))")
    advance(1)
    assert ev("Math.abs(t.camera.aspect - innerWidth/innerHeight) < 0.00001 && Math.abs(t.renderer.domElement.width/t.renderer.domElement.height - innerWidth/innerHeight) < 0.01")
 for w,h in [(844,390),(390,844),(667,320)]:
    resize(w,h)
    checkButtons()
    if w==390:photo('Portrait')
 resize(844,390)
 tap.tap();advance(84)
 assert ev("r.current?.id==='cell' &&!r.current.latched")
 photo('Cell')
 resize(390,844);photo('Cell-Vertical')
 resize(844,390)
 tap.tap();advance(100)
 assert ev("!r.current&&r.state.phase===0&&t.focus?.id==='cell'")
 tap.tap();advance(170)
 assert ev("t.focus?.id==='push'")
 tap.tap();advance(70);photo('Button')
 assert ev("r.state.phase===2")
 p.locator('#gear').tap()
 p.locator('[data-tab=help]').tap()
 p.locator('#help .relayBtn').tap();advance(1)
 assert ev("!r.current&&r.state.phase===0&&t.focus?.id==='cell'")
 print('Touch activation / cancel / reseat / press / reset from Help, three viewport sizes and projection aspect OK')
 ev("""window.pad={mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:18},()=>({pressed:false}))};
 Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]})
 window.press=(i,n)=>{pad.buttons[i].pressed=true;pump(1);pad.buttons[i].pressed=false;pump(n-1)}
 window.move=(x,y,n)=>{pad.axes=[x,-y,0,0];pump(n);pad.axes.fill(0);pump(26)}
 press(15,3)""")
 assert ev("t.state.id==='CORE'")
 ev("press(15,3);press(15,3);press(12,3)")
 assert ev("t.state.id==='FLOW'&&t.focus?.id==='cell'")
 ev("pad.buttons[4].pressed=true;pump(203)")
 assert ev("t.focus?.id==='push'&&!r.current")
 ev("pad.buttons[4].pressed=false;pump(1);press(4,135);press(4,213)")
 assert ev("r.state.phase===3")
 ev("move(1,0,30);move(0,1,60)")
 assert ev("t.state.nearby?.rise===1.28")
 ev("press(4,111);move(0,1,30)")
 assert ev("t.focus?.id==='pilot'")
 ev("press(4,89);pad.buttons[7].pressed=true;move(-1,0,66);move(0,1,24)")
 assert ev("r.current.holding&&r.state.score===1")
 photo('Pilot')
 resize(390,844)
 assert ev('[[-1.035,.39],[1.035,-.39],[-1.035,-.39],[1.035,.39]].every(([x,y])=>{\n    const pt=t.equipment.instruments.localToWorld(t.camera.position.clone().set(x,y,.035)).project(t.camera)\n    return Math.abs(pt.x)<1 && Math.abs(pt.y)<1\n })')
 photo('Pilot-Vertical')
 print('Pilot instrument horizontal and vertical limits within portrait frame OK')
 resize(844,390)
 ev("press(4,87);pump(18)")
 assert ev("!r.current&&t.state.gear.ammo[0]===30")
 ev("pad.buttons[7].pressed=false; pump(2);press(7,6)")
 assert ev("t.state.gear.ammo[0]===29")
 ev("press(13,8)")
 assert ev("r.state.phase===0&&t.state.s.z===16")
 print('Emulated pad D-pad right / up / L1 hold, climb, twin-stick grip, calibration, R2 re-arm, reset OK')
 # Enter the actual station from Help on a touch display. No synthetic stick state.
 p.locator('#gear').tap()
 p.locator('[data-tab=help]').tap()
 p.locator('#help .pilotBtn').tap();advance(3)
 assert ev("t.focus?.id==='pilot'&&r.state.phase===3")
 tap.tap();advance(80)
 assert ev("r.current.holding")
 contact=p.context.new_cdp_session(p)
 def drag(kind,points):
    contact.send('Input.dispatchTouchEvent',dict(type=kind,touchPoints=[dict(id=1,x=x,y=y) for x,y in points]))
 drag('touchStart',[(175,228)]);drag('touchMove',[(111,228)])
 advance(66);drag('touchEnd',[]);advance(14)
 assert ev('r.state.x<-.46&&r.state.score===0')
 resize(390,844);checkButtons();photo('Stick')
 tap.tap();advance(73)
 assert ev("!r.current&&t.focus?.id==='pilot'")
 print('Touch shortcut / hold / real pointer drag / portrait release OK')
 assert not errors,errors
 b.close()
