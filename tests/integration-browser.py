"""STRIDE v0.8.0 — local file only. Chromium, simulated touch and standard gamepad, keyboard."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
out=Path('media/v080')
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport=dict(width=844,height=390),is_mobile=True,has_touch=True)
 p.set_default_timeout(185000)
 err=[]
 p.on('pageerror',lambda x:err.append(str(x)))
 p.on('request',lambda r:err.append(r.url) if r.url.startswith('http') else None)
 p.on('console',lambda m:err.append(m.text) if m.type=='error' else None)
 p.goto(Path('index.html').resolve().as_uri()+'?test&manual')
 p.wait_for_function('!!window.strideTest')
 ev=p.evaluate
 ev('window.g=strideTest;window.f=g.flight;window.b=f.board;window.sim=n=>g.pump(n);true')
 print(b.version,p.title(),ev('g.state.id'))
 assert ev('g.state.id==="FLOW"')
 c=p.context.new_cdp_session(p)
 def stick(x,y,n):
   def send(k,pts):c.send('Input.dispatchTouchEvent',{'type':k,'touchPoints':pts})
   send('touchStart',[dict(x=109,y=221)])
   send('touchMove',[dict(x=109+x,y=221-y)])
   ev('n=>sim(n)',n)
   send('touchEnd',[])
   ev('sim(18)')
 def shot(name):p.screenshot(path=str(out/('STRIDE-v080-'+name+'.jpg')),quality=94)
 def wrists(label,both=False):
   err=ev('[g.weapon.arms.left.state.error,g.weapon.arms.right.state.error]')
   print('wrist error in metres',label,err if both else err[:1])
   assert max(err if both else err[:1])<1e-6
 def resize(w,h):
   p.set_viewport_size(dict(width=w,height=h))
   ev('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1))))')
   ev('sim(2)')
   assert ev('Math.abs(g.camera.aspect-innerWidth/innerHeight)<.001')
 def check():
   boxes=ev("""Array.from(document.querySelectorAll('#touch [data-act],#reset,#gear')).filter(e=>e.offsetWidth).map(e=>{
    const {left,right,top,bottom}=e.getBoundingClientRect()
    return [left,right,top,bottom,e.id||e.dataset.act]})""")
   for i,(l,r,t,d,k) in enumerate(boxes):
     assert 0<=l<r<=p.viewport_size['width'] and 0<=t<d<=p.viewport_size['height'],(k,l,r,t,d)
     for a,h,c,e,name in boxes[:i]:assert l>=h or r<=a or t>=e or d<=c,(k,name)
 def use(n):
   element=p.locator('[data-act=interact]')
   assert element.is_visible(),ev('[g.state.s.z,f.focus(g.state.s),b.track?.tick]')
   element.tap();ev('n=>sim(n)',n)
 shot('Landscape')
 resize(390,844);shot('Portrait')
 resize(844,390)
 p.locator('#start').tap();ev('sim(2)')
 stick(0,84,209);check();assert ev('f.focus(g.state.s)==="hatch"')
 use(44);use(63)
 assert ev('!b.track&&!b.opened')
 use(62);wrists('pull');shot('Grip');ev('sim(122)')
 stick(0,79,69);use(50)
 wrists('rail');shot('Rail');ev('sim(66)');wrists('sticks',True);shot('Console');ev('sim(69)')
 assert ev('b.driver?.id==="VT-08"')
 stick(0,78,231);check();wrists('forward',True);shot('Lake')
 resize(390,844);check();shot('FlightPortrait')
 use(209);assert ev('!b.track&&f.returning')
 print('Touch start • continuous stick • hatch cancel + release • seat • flight • return • viewport 844x390 / 390x844 OK')
 resize(844,390)
 ev("""window.pad={mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:18},()=>({pressed:false}))};
 Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]})
 window.hit=(i,n)=>{pad.buttons[i].pressed=true;sim(1);pad.buttons[i].pressed=false;sim(n-1)}
 window.move=(x,y,n)=>{pad.axes=[x,-y,0,0];sim(n);pad.axes.fill(0);sim(25)}
 hit(14,3);move(0,1,307);hit(4,180);move(0,1,71);hit(4,179)""")
 assert ev('!!b.driver&&f.f.count===0')
 ev('pad.buttons[7].pressed=true;move(0,1,556);hit(4,178);sim(45)')
 assert ev('!b.driver&&f.returning&&g.state.gear.ammo[0]===30')
 ev('pad.buttons[7].pressed=false;sim(511);move(0,-1,298)')
 assert ev('f.done&&f.f.count===3')
 print('Standard Gamepad API emulation • D-pad left / L1 / axes / held R2 • 3 gates + deck complete, no leaked shot')
 p.keyboard.press('8')
 ev('sim(2)')
 for k in '123':p.keyboard.press(k)
 assert ev('g.state.id==="FLOW"&&!f.done')
 p.keyboard.down('w');ev('sim(285)');p.keyboard.up('w');p.keyboard.press('e');ev('sim(53)')
 ev('g.pause();sim(160)')
 assert ev('b.track.tick===53')
 ev('g.play();sim(115)')
 assert ev('!b.track&&b.opened')
 p.keyboard.press('Backspace');ev('sim(3)')
 assert ev('!b.opened&&g.state.s.z===13.3')
 ev('g.pause()')
 p.locator('[data-tab=help]').tap();p.locator('#help .classicBtn').tap();ev('sim(6)')
 assert not ev("document.body.classList.contains('flight')")
 p.keyboard.press('6');ev('sim(1)');assert ev("g.focus?.id==='cell'")
 p.keyboard.press('7');ev('sim(3)');assert ev("g.state.s.pitch<-1.3")
 p.keyboard.press('v');ev('sim(46)');assert ev('!g.carry.visible')
 print('Keyboard 8, 1-3 reserved, pause/resume at 53, reset, return to range, 6, 7, V OK')
 assert not err,err
 print('No external requests, page errors or WebGL errors')
 b.close()
