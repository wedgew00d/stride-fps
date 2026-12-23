"""Smoke tests for the bundled file. Run python tests/browser.py from the project root.
Install Python Playwright; use CHROME to point it at a local Chromium if needed."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import math, os, json

url = Path('index.html').absolute().as_uri() + '?test'
errors = []
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
    def launch(size, touch=False, manual=True):
        p=b.new_page(viewport=dict(width=size[0],height=size[1]),has_touch=touch,is_mobile=touch)
        p.on('pageerror', lambda e: errors.append(str(e)))
        p.on('console', lambda m: errors.append(m.text[:240]) if m.type=='error' else None)
        p.on('request',lambda req: errors.append('Network dependency: '+req.url) if req.url.startswith('http') else None)
        p.set_default_timeout(180000)
        p.goto(url+('&manual' if manual else ''))
        p.wait_for_function('!!window.strideTest',timeout=180000)
        return p
    def state(): return p.evaluate('strideTest.state')
    def advance(n=1,dt=.1):
        p.evaluate('([n,t])=>{for(let i=0;i<n;i++)strideTest.step(t)}',[n,dt])
        return state()
    print('Chromium',b.version,flush=True)
    p=launch((800,450),manual=False)
    assert p.locator('#start').is_visible()
    p.locator('#start').click()
    p.wait_for_function('strideTest.state.locked && strideTest.state.s.tick>0')
    assert state()['s']['yaw']==0
    p.mouse.down(button='right')
    p.wait_for_function('strideTest.state.view.ads>.87')
    assert state()['s']['yaw']==0
    p.mouse.up(button='right')
    p.evaluate("""()=>window.dispatchEvent(new MouseEvent('mousemove',{movementX:70,movementY:-22}))""")
    assert state()['s']['yaw']>0
    p.keyboard.press('g')
    p.wait_for_function('!strideTest.state.playing&&!strideTest.state.locked')
    assert p.locator('#menu').is_visible()
    p.locator('#resume').click()
    p.wait_for_function('strideTest.state.playing')
    p.keyboard.press('Escape')
    p.wait_for_function('!strideTest.state.playing')
    p.close()
    print('Lock / no warp / aim / unlock / settings OK',flush=True)

    p=launch((676,380))
    p.evaluate('strideTest.play()')
    assert state()['id']=='FLOW'
    for k in '123':
        p.keyboard.press(k);assert state()['id']=='FLOW'
    p.locator('#modes [data-mode=CORE]').click()
    for shift in ['ShiftLeft','ShiftRight']:
        p.keyboard.press('Backspace')
        p.keyboard.down('w');p.keyboard.down(shift)
        result=advance(2)
        assert abs(result['s']['speed']-8.95)<1e-5
        p.keyboard.down('c');s=advance()['s']
        assert s['slide']>0
        p.keyboard.press('Space')
        s=advance()['s'];assert s['vy']>0 and not s['grounded']
        p.keyboard.up('w');p.keyboard.up(shift);p.keyboard.up('c')
    p.keyboard.press('Backspace')
    for i,name in enumerate(['SNAP','FLOW','CORE']):
        p.locator('#modes [data-mode='+name+']').click();assert state()['id']==name
    p.mouse.move(314,186);p.mouse.down();p.mouse.move(351,194);p.mouse.up()
    assert state()['s']['yaw']>.10 and state()['hits']==0
    p.evaluate('strideTest.setAim(Math.atan2(-4.65,9.4),-.0015)')
    p.mouse.click(322,193)
    assert advance()['hits']==1
    p.mouse.click(322,193)
    assert advance(2)['hits']==1
    p.keyboard.press('v');assert not state()['options']['weapon']
    p.keyboard.press('v')
    p.keyboard.press('h');assert not p.locator('#hud').is_visible()
    p.keyboard.press('h')
    p.keyboard.press('g')
    p.locator('#choice button').nth(2).click()
    slider=p.locator('#dials input').nth(2)
    slider.evaluate("el=>{el.value=88;el.dispatchEvent(new Event('input'))}")
    with p.expect_download(timeout=15000) as info:
        p.locator('#save').click()
    data=json.loads(info.value.path().read_text())
    assert data['name']=='FLOW' and data['controller']['brake']==88
    p.reload()
    p.wait_for_function('!!window.strideTest')
    assert state()['id']=='FLOW' and slider.input_value()=='88'
    p.keyboard.press('g');p.locator('#factory').click()
    assert slider.input_value()=='52'
    p.locator('#demo').click()
    s=advance(42,.125)
    assert s['run']['finish'] and s['hits']==0
    p.keyboard.press('t')
    p.evaluate("""()=>{
      window.testPad={mapping:'standard',axes:[0,-1,0,0],buttons:Array.from({length:18},()=>({pressed:false}))}
      Object.defineProperty(navigator,'getGamepads',{value:()=>[window.testPad]})
      strideTest.play()
      testPad.buttons[10].pressed=true
    }""")
    assert advance(2)['s']['speed']>9
    p.evaluate('testPad.buttons[0].pressed=true')
    assert advance()['s']['vy']>0
    p.evaluate('window.dispatchEvent(new Event("blur"))')
    assert not state()['playing']
    p.close()
    print('Both Shift keys, slide jump, drag, targets, HUD, profiles, save, demo and simulated gamepad OK',flush=True)

    p=launch((852,393),True)
    p.locator('#start').tap()
    assert state()['playing'] and p.locator('#touch').is_visible()
    cdp=p.context.new_cdp_session(p)
    def send(kind,points):
        cdp.send('Input.dispatchTouchEvent',dict(type=kind,touchPoints=[dict(id=i,x=x,y=y) for i,x,y in points]))
    send('touchStart',[(1,142,225)])
    send('touchMove',[(1,142,157)])
    send('touchStart',[(1,142,157),(2,505,210)])
    send('touchMove',[(1,142,157),(2,541,198)])
    s=advance(3)['s']
    assert s['speed']>8.9 and s['yaw']>.15,s
    send('touchStart',[(1,142,157),(2,541,198),(3,712,342)])
    assert advance()['s']['slide']>0
    send('touchEnd',[])
    p.locator('[data-act=jump]').tap()
    assert advance()['s']['vy']>0
    p.locator('[data-act=aim]').tap()
    assert advance()['view']['ads']>.7
    p.set_viewport_size({'width':393,'height':852});advance()
    for action in ['fire','jump','aim','low']:
        box=p.locator('[data-act='+action+']').bounding_box()
        assert box and box['x']+box['width']<=393 and box['y']+box['height']<=852
    p.locator('#gear').tap();assert not state()['playing']
    p.close();b.close()
    print('Touch: move + look + slide, jump, ADS, portrait, pause OK',flush=True)
assert not errors,errors
print('No console errors or external requests.')
