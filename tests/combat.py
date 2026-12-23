"""STRIDE v0.6.1. Browser tests for FLOW and primary/secondary on each input path."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os, math
errors=[]
url=Path('index.html').absolute().as_uri()+'?test&manual'
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
    def page(touch=False):
        p=b.new_page(viewport={'width':852,'height':393} if touch else {'width':784,'height':441},is_mobile=touch,has_touch=touch)
        p.on('pageerror',lambda x: errors.append(str(x)))
        p.on('console',lambda m:errors.append(m.text[:150]) if m.type=='error' else None)
        p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
        p.set_default_timeout(180000)
        p.goto(url)
        p.wait_for_function('!!window.strideTest',timeout=180000)
        return p
    def step(n=1,t=.1):
        return p.evaluate('([n,t])=>{for(let i=0;i<n;i++) strideTest.step(t);return strideTest.state}',[n,t])
    def key(k):p.keyboard.press(k)
    p=page()
    print('Chromium',b.version)
    assert step()['id']=='FLOW'
    p.evaluate('strideTest.play()')
    p.keyboard.down('w');p.keyboard.down('ShiftLeft');step(3)
    key('Space');step(2);key('c')
    q=step()
    assert q['s']['airSlide'] and abs(q['s']['speed']-11.75)<.001
    assert p.locator('#state').inner_text()=='AIR SLIDE'
    assert step(4)['s']['slide']>.7
    p.keyboard.up('ShiftLeft');p.keyboard.up('w')
    key('Backspace');step()
    p.mouse.click(390,216)
    assert step()['gear']['ammo']==[29,12]
    p.keyboard.down('w');key('r')
    q=step(3)
    assert q['gear']['action']=='reload' and q['s']['z']<15
    p.keyboard.up('w')
    assert step(11,.12)['gear']['ammo'][0]==30
    key('q')
    assert step(5)['gear']['slot']==1
    assert p.locator('#weaponId').inner_text()=='VX-9'
    p.mouse.click(390,216)
    assert step(3)['gear']['ammo']==[30,11]
    p.mouse.wheel(0,100)
    p.wait_for_timeout(100)
    assert step(5)['gear']['slot']==0
    key('5');key('f');assert step(2)['hits']==1
    key('5');p.mouse.click(393,215,button='middle')
    assert step(2)['hits']==1
    key('Backspace');q=step()
    assert q['s']['z']==16 and q['hits']==0
    print('FLOW / air slide / touchdown / reload while moving / Q and wheel / F and middle mouse / Backspace OK')
    p.evaluate("""()=>{
      window.pad={mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:18},()=>({pressed:false}))}
      Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]})
    }""")
    def pad(i):
        p.evaluate('i=>pad.buttons[i].pressed=true',i);step(1,.025)
        p.evaluate('i=>pad.buttons[i].pressed=false',i);return step(1,.025)
    assert pad(7)['gear']['ammo'][0]==29
    assert pad(2)['gear']['action']=='reload'
    pad(3);assert step(4)['gear']['slot']==1
    assert pad(13)['gear']['slot']==0
    key('5');pad(11)
    assert step(2)['hits']==1
    pad(13);pad(0);assert pad(1)['s']['airSlide']
    assert pad(15)['id']=='CORE'
    print('Simulated standard pad square / triangle / R3 / down / right / airborne circle OK')
    p.close()
    p=page(True)
    p.locator('#start').tap()
    def tap(k):p.locator('[data-act='+k+']').tap()
    tap('jump');step()
    tap('low');assert step()['s']['airSlide']
    step(6)
    tap('fire');assert step()['gear']['ammo'][0]==29
    tap('reload');assert step()['gear']['action']=='reload'
    tap('swap');assert step(5)['gear']['slot']==1
    p.locator('#gear').tap();p.locator('[data-tab=help]').tap()
    p.locator('.closeBtn').tap();step()
    tap('melee');assert step(2)['hits']==1
    for width,height in [(852,393),(393,852),(667,320)]:
        p.set_viewport_size(dict(width=width,height=height));step()
        rects=p.evaluate("""()=>[...document.querySelectorAll('button[data-act]')].filter(n=>!n.hidden).map(n=>{
          const {left,right,top,bottom}=n.getBoundingClientRect();return [left,right,top,bottom,n.dataset.act]
        })""")
        for i,(l,r,t,d,keyname) in enumerate(rects):
            assert 0<=l<r<=width and 0<=t<d<=height,keyname
            for a,h,c,e,name in rects[:i]:
                assert l>=h or r<=a or t>=e or d<=c,(keyname,name)
    p.close();b.close()
    print('Touch air slide / shot / reload / switch / melee / three layout sizes OK')
assert not errors,errors
print('No console errors or external requests.')
