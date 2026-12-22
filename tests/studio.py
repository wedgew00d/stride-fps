"""Standalone trial and inspector, import / export, touch controls and minimal Kit. Run from source root."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os,json
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 errors=[]
 def start(name,viewport=(1280,720),touch=False,params='?test&manual'):
  p=b.new_page(viewport=dict(zip(('width','height'),viewport)),has_touch=touch,is_mobile=touch)
  p.set_default_timeout(150000)
  p.on('console',lambda m:errors.append(m.text[:450]) if m.type=='error' else None)
  p.on('pageerror',lambda ex:errors.append(str(ex)))
  p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
  p.goto(Path(name).resolve().as_uri()+params)
  if params:p.wait_for_function('!!window.strideTest')
  return p
 print('Chromium',b.version)
 p=start('index.html')
 ev=p.evaluate
 def draw():ev('st.render()')
 def slide(k,val):
  p.locator('#s-'+k).evaluate("""(e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))}""",val)
 assert ev('strideTest.state.id')=='FLOW'
 p.locator('#modelEntry').click()
 ev('window.st=strideTest.studio')
 assert ev('st.active && !strideTest.state.playing')
 assert p.locator('#s-clip option').count()==21
 p.locator('[data-slot="1"]').click()
 p.select_option('#s-clip','reload')
 p.select_option('#s-rate','.25')
 ev('st.update(.1)')
 assert ev('st.state.tick')==3
 p.click('#s-play')
 p.click('#s-next')
 assert ev('st.state.tick')==5
 p.keyboard.press('Shift+ArrowLeft')
 assert ev('st.state.tick')==4
 slide('seek',93)
 p.click('#s-compare');draw()
 assert ev('st.state.look==="fps"&&st.old')
 p.keyboard.press('n');draw()
 assert ev('!st.old&&st.state.tick===93')
 print('21 clips, slow motion, pause, step / tick, scrub and synchronized legacy mode OK')
 for slot in [1,0]:
  ev('st.selectSlot('+str(slot)+')')
  p.click('#s-gripView');draw()
  assert ev("st.state.look==='left'&&st.state.clip==='idle'")
  p.click('[data-look="drop"]');p.keyboard.press('r');draw()
  assert ev("st.state.clip==='reload'&&st.state.tick===0")
  for button in ['out','low','insert']:
   p.click('#s-'+button);draw()
   assert ev("st.state.clip==='reload'&&strideTest.weapon.gun.mag.position.distanceTo(strideTest.weapon.gun.well.position)>.025")
   if button=='low':assert ev("strideTest.weapon.gun.magSeat.getWorldPosition(strideTest.weapon.gun.mag.position.clone()).project(strideTest.weapon.camera).y<-1")
  p.click('#s-replay');draw()
  assert ev("st.state.tick===0")
 print('C-T • grip close-up, R, extract / belt / insert scrub, both slots OK')
 p.click('[data-layer="gun"]')
 slide('mag',87);slide('slide',92);draw()
 assert ev('st.state.manual&&!strideTest.weapon.arms.root.visible&&strideTest.weapon.gun.action.position.z>.03')
 p.click('[data-layer="arms"]');draw()
 assert ev('strideTest.weapon.arms.root.visible&&!strideTest.weapon.gun.root.visible')
 p.click('[data-layer="full"]')
 p.click('[data-look="left"]')
 p.select_option('#s-side','left');p.select_option('#s-digit','3');p.select_option('#s-grip','fist')
 for k,v in dict(joint0=13,joint1=-5,joint2=15,joint3=7,ik=42,pole=30,twist=10,lens=41,fov=51).items():slide(k,v)
 p.select_option('#s-light','night')
 for k in ['bones','tips','targets','wire']:p.check('#s-'+k)
 p.click('[data-color="#4bd6cb"]');draw()
 assert ev('st.cam.fov===41 && strideTest.weapon.arms.left.hand.digits[3].angles[0]===55+13')
 cam=ev('st.state.cam')
 box=p.locator('#s-stage').bounding_box()
 x=box['x']+box['width']/2;y=box['y']+box['height']/2
 for key in ['left','right']:
  p.mouse.move(x,y);p.mouse.down(button=key);p.mouse.move(x+34,y+26);p.mouse.up(button=key)
 p.mouse.wheel(0,-80)
 p.wait_for_function('st.state.cam.range<.31')
 draw()
 assert ev('st.state.cam.yaw')!=cam['yaw'] and ev('st.state.cam.pan')!=cam['pan']
 print('Mechanical controls, layers, finger offsets, IK, material, light, wire, bones, orbit/pan/zoom OK')
 with p.expect_download() as info:p.click('#s-export')
 raw=info.value.path().read_bytes()
 obj=json.loads(raw)
 assert obj==ev('st.state')
 p.click('#s-reset')
 p.set_input_files('#s-file',{'name':'pose.json','mimeType':'application/json','buffer':raw})
 p.wait_for_function('document.querySelector("#s-msg").textContent.includes("復元")')
 assert obj==ev('st.state')
 p.set_input_files('#s-file',{'name':'bad.json','mimeType':'application/json','buffer':b'{}'})
 p.wait_for_function('document.querySelector("#s-msg").textContent.includes("JSON")')
 assert obj==ev('st.state')
 print('Studio JSON download, full state round trip and invalid input rejection OK')
 p.click('#s-hide')
 assert p.locator('#s-show').is_visible()
 p.click('#s-show');p.click('#s-reset');p.click('#s-leave')
 assert ev('!st.active&&!strideTest.state.playing')
 ev('strideTest.play()')
 p.keyboard.press('b');ev('strideTest.step(.04)')
 assert ev('!strideTest.state.options.weapon && !strideTest.weapon.gun.root.visible && strideTest.weapon.arms.root.visible')
 p.keyboard.press('b');ev('strideTest.step(.04)')
 assert ev('strideTest.state.options.weapon && strideTest.weapon.gun.root.visible')
 p.keyboard.press('m');p.keyboard.press('m')
 assert ev('strideTest.state.playing && !st.active')
 print('Unarmed / re-equip, return when idle and resume from play OK')
 p.close()
 p=start('examples/Stride-v044-Studio.html',(844,390),True,'?test')
 assert p.evaluate('strideTest.studio.active')
 p.tap('#s-play')
 for w,h in [(844,390),(390,844)]:
  p.set_viewport_size({'width':w,'height':h})
  p.tap('[data-look="right"]')
  assert p.evaluate('strideTest.studio.state.look==="right"')
  p.tap('#s-drawer');p.tap('[data-slot="1"]');p.tap('#s-drawer')
  assert p.evaluate('strideTest.studio.state.slot===1')
  for k in ['stage','leave','clip','play']:
   q=p.locator('#s-'+k).bounding_box()
   assert q and q['x']>=-1 and q['x']+q['width']<=w+1 and q['y']+q['height']<=h+1,(k,q)
 p.tap('#s-leave')
 p.wait_for_function('!strideTest.studio.active')
 p.close()
 print('Direct Studio HTML with animation clock and touch emulation at 844×390 / 390×844 OK')
 p=start('examples/Stride-v044-Minimal.html',(640,360),False,'')
 p.wait_for_function('document.querySelector("canvas")?.width===640')
 for key in ['2','3','4','1','q','r','f']:
  p.keyboard.press(key)
  p.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))')
 p.close();b.close()
 assert not errors,errors
 print('Minimal HTML + four modes. No console errors or HTTP(S) requests.')

