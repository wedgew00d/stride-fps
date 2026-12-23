"""Verify local review file with a mouse and touch, STRIDE v0.7.1."""
from playwright.sync_api import sync_playwright
import os,sys
from pathlib import Path
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--disable-dev-shm-usage'])
 for w,h in [(1120,740),(390,844),(844,390)]:
  p=b.new_page(viewport=dict(width=w,height=h),has_touch=True)
  e=[]
  p.on('pageerror',lambda x:e.append(x))
  p.on('request',lambda r:e.append(r.url) if r.url.startswith('http') else None)
  p.goto(Path('media/v071/STRIDE-v071-Compare.html').resolve().as_uri())
  p.wait_for_function("document.querySelector('#old').naturalWidth===1280")
  if len(sys.argv)>1:p.screenshot(path=sys.argv[1]+str(w)+'.jpg')
  box=p.locator('#view').bounding_box()
  p.mouse.move(box['x']+box['width']*.38,box['y']+box['height']/2)
  p.mouse.down();p.mouse.move(box['x']+box['width']*.66,box['y']+box['height']/2,steps=3);p.mouse.up()
  assert 64<=int(p.locator('#track').input_value())<=69
  for k in ('Feet','Low','Slide'):
   p.locator('[data-frame='+k+']').tap()
   p.wait_for_function("document.querySelector('#next').naturalWidth===1280")
  p.locator('[data-p="0"]').tap()
  assert p.locator('#track').input_value()=='0'
  p.locator('#art').tap()
  assert p.locator('#sheet').is_visible() and p.evaluate("document.querySelector('#sheet img').naturalHeight===1402")
  p.locator('#close').tap()
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
  assert not e,e
  print(w,h,'OK A/B, frames, full screen comparison, concept, no external requests')
  p.close()
 b.close()
