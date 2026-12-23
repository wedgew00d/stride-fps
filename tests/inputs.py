"""v0.2 input and traversal integration. Run next to tests/browser.py."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import math, os

errors = []
url=Path('index.html').absolute().as_uri()+'?test&manual'
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
    def new(touch=False):
        p=b.new_page(viewport={'width':852,'height':393} if touch else {'width':816,'height':528},has_touch=touch,is_mobile=touch)
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('console',lambda m:errors.append(m.text[:240]) if m.type=='error' else None)
        p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
        p.set_default_timeout(180000)
        p.goto(url)
        p.wait_for_function('!!window.strideTest',timeout=180000)
        assert p.evaluate("()=>{const ids=Array.from(document.querySelectorAll('[id]'),e=>e.id);return new Set(ids).size===ids.length}")
        return p
    def step(n=1,dt=.1):
        return p.evaluate('([n,t])=>{for(let i=0;i<n;i++)strideTest.step(t);return strideTest.state}',[n,dt])
    def cmd(key):
        p.keyboard.press(key)
    def toggle():
        p.mouse.click(390,254,button='right')
    p=new()
    p.locator("#modes [data-mode=CORE]").click()
    print('Chromium',b.version)
    p.evaluate('strideTest.play()')
    cmd('c');assert step(2)['s']['low']
    cmd('c');assert not step()['s']['low']
    toggle();assert step(2)['view']['ads']>.97
    toggle();assert step(2)['view']['ads']<.04
    # Key repeat and frame-boundary timing are tested separately in actions.test.mjs.
    p.evaluate("""()=>{
        window.key=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code}))
        window.pair=code=>{key(code,true);key(code,false);key(code,true)}
        pair('KeyW')
    }""")
    assert step(3)['s']['running']
    p.evaluate("pair('KeyD')")
    s=step(2)['s']
    assert s['slide']>0 and s['vx']>6 and abs(s['vz'])<.01,s
    cmd('Backspace');p.keyboard.down('ShiftRight');p.keyboard.down('w')
    step(1,10/120);cmd('c');assert step(2)['s']['slide']>0
    p.keyboard.up('w');p.keyboard.up('ShiftRight')
    print('Toggle ADS + crouch, W,W then D,D, short C during acceleration OK')
    cmd('Backspace')
    aim=math.atan2(-4.65,9.4)
    def off_target():
        p.evaluate('yaw=>strideTest.setAim(yaw,-.0015)',aim+math.radians(3.7))
    off_target()
    hip=step(2)
    assert hip['assist']==None and abs(hip['s']['yaw']-aim)>.06
    toggle()
    focus=step(5)
    assert focus['assist']!=None and abs(focus['s']['yaw']-aim)<.01,focus
    p.mouse.click(409,264)
    assert step()['hits']==1
    assert step()['assist']==None
    cmd('g');p.locator('[data-tab=input]').click()
    for name,val in [('tapMs',325),('assistAngle',1),('assistRange',27),('assistStrength',73)]:
        p.locator('#'+name).evaluate("(e,v)=>{e.value=v;e.dispatchEvent(new Event('input'))}",val)
    for name in ['toggleLow','toggleAim','doubleTap']:
        p.locator('#'+name).uncheck()
    p.reload()
    p.wait_for_function('!!window.strideTest')
    p.evaluate('strideTest.play()')
    opts=step()['options']
    assert [opts[k] for k in ('tapMs','assistAngle','assistRange','assistStrength')]==[325,1,27,73]
    assert not any(opts[k] for k in ['toggleLow','toggleAim','doubleTap'])
    off_target()
    p.mouse.down(button='right')
    narrow=step(3)
    assert narrow['s']['aiming'] and narrow['assist']==None and abs(narrow['s']['yaw']-aim)>.06
    p.mouse.up(button='right');assert not step()['s']['aiming']
    p.keyboard.down('c');assert step()['s']['low']
    p.keyboard.up('c');assert not step()['s']['low']
    cmd('g');p.locator('[data-tab=input]').click();p.locator('#defaultInput').click()
    p.evaluate('strideTest.play()')
    assert step()['options']['assistAngle']==5
    print('Visible-target assist and hit, hip fire, narrower cutoff, hold mode, reload and restore OK')
    cmd('4');p.keyboard.down('w')
    q=step(6,.11);assert q['nearby'] and not q['nearby']['ladder']
    assert p.locator('#mantleHint kbd').inner_text()=='E'
    p.keyboard.up('w');cmd('e')
    assert step()['s']['climb']
    assert not p.locator('#mantleHint').is_visible()
    assert step(7)['s']['y']==2.05
    p.keyboard.down('w');assert step(3)['nearby']
    p.keyboard.up('w');cmd('e')
    top=step(8)
    assert top['s']['y']==4.2 and top['s']['grounded'] and 'CLEAR' in p.locator('#next').inner_text()
    print('Keyboard 4 and E twice, prompts and 4.2 m top OK')
    cmd('Backspace')
    p.evaluate("""()=>{
      window.gamepad={mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:18},()=>({pressed:false}))}
      Object.defineProperty(navigator,'getGamepads',{value:()=>[gamepad]})
    }""")
    def pad_tap(i):
        p.evaluate('i=>gamepad.buttons[i].pressed=true',i);step(1,.03)
        p.evaluate('i=>gamepad.buttons[i].pressed=false',i);return step(1,.04)['s']
    for i,flag in [(6,'aiming'),(1,'low')]:
        assert pad_tap(i)[flag] and not pad_tap(i)[flag]
    cmd('4')
    p.evaluate('gamepad.axes[1]=-1')
    assert step(6,.11)['nearby']
    assert p.locator('#mantleHint kbd').inner_text()=='L1'
    p.evaluate('gamepad.axes[1]=0')
    assert pad_tap(4)['climb']
    assert step(8)['s']['y']==2.05
    print('Simulated pad L2 / circle toggles and L1 climb OK')
    p.close()
    p=new(True)
    p.locator("#modes [data-mode=CORE]").click()
    p.locator('#start').tap()
    for key,flag in [('aim','aiming'),('low','low')]:
        el=p.locator('[data-act='+key+']')
        el.tap();assert step(2)['s'][flag]
        el.tap();assert not step()['s'][flag]
    p.locator('#gear').tap()
    p.locator('[data-tab=input]').tap()
    p.locator('#input .wallBtn').tap()
    cdp=p.context.new_cdp_session(p)
    def touch(kind,points):
        cdp.send('Input.dispatchTouchEvent',dict(type=kind,touchPoints=[dict(id=1,x=x,y=y) for x,y in points]))
    touch('touchStart',[(142,225)]);touch('touchMove',[(142,157)])
    assert step(4,.1125)['nearby']
    touch('touchEnd',[])
    wall=p.locator('[data-act=interact]')
    assert wall.is_visible()
    wall.tap()
    assert step()['s']['climb']
    assert not wall.is_visible()
    assert step(8)['s']['y']==2.05
    p.close();b.close()
    print('Touch toggle, practice route, contextual climb and release OK')
assert not errors,errors
print('No console errors or external requests.')

