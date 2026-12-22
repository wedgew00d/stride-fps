"""STRIDE v0.4.3 • Playwright test for the offline comparison page."""
import os,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME'))
 errors=[]
 for w,h in [(1280,800),(390,844),(844,390)]:
  p=b.new_page(viewport={'width':w,'height':h},has_touch=w<900)
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
  p.goto(Path(sys.argv[1] if len(sys.argv)>1 else 'STRIDE-v043-Compare.html').resolve().as_uri())
  for i in range(4):
   if w<900:p.locator('#modes button').nth(i).tap()
   else:p.locator('#modes button').nth(i).click()
   p.wait_for_function('Array.from(document.images).every(i=>i.complete&&i.naturalWidth>0)')
   assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
   if i==0 and len(sys.argv)>2:p.screenshot(path=sys.argv[2]+str(w)+'.jpg')
   r=p.locator('#panel').bounding_box()
   x,y=r['x'],r['y']+r['height']/2
   if w<900:p.touchscreen.tap(x+.25*r['width'],y)
   else:
    p.mouse.move(x+.5*r['width'],y);p.mouse.down();p.mouse.move(x+.25*r['width'],y,steps=4);p.mouse.up()
   assert abs(int(p.locator('#panel').get_attribute('aria-valuenow'))-25)<2
   p.keyboard.press('End')
   assert p.locator('#status').inner_text()=='100%'
   p.locator('#options button').last.click()
   assert p.locator('#status').inner_text()=='0%'
  print('Chromium',b.version,w,h,'four views, drag or touch, keyboard, no horizontal overflow OK')
  p.close()
 b.close()
 assert not errors,errors
