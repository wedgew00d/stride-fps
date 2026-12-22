"""STRIDE v0.5.1 • Game, not Studio. Single shot -> strafe with R -> seating, both slots."""
from pathlib import Path
import os, sys
from playwright.sync_api import sync_playwright
errors=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':800,'height':450})
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
 p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
 p.set_default_timeout(200000)
 p.goto(Path('index.html').resolve().as_uri()+'?test&manual')
 p.wait_for_function('!!window.strideTest')
 print(b.version,p.title())
 p.evaluate("""()=>{
  const t=window.t=strideTest
  t.play(); t.step(0)
  window.measure=()=>{
   const m=t.weapon,g=m.gun,s=t.state.gear
   function top(group){
    let hi=-Infinity
    group.traverseVisible(o=>{
     if(!o.isMesh)return
     const v=o.position.clone(),a=o.geometry.attributes.position
     for(let i=0;i<a.count;i++)hi=Math.max(hi,v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).project(m.camera).y)
    })
    return hi
   }
   return [s.slot,s.action,s.progress,s.ammo[s.slot],top(g.mag),top(m.arms.left.hand.root),t.state.s.x,g.mag.position.distanceTo(g.well.position)]
  }
 }""")
 def advance(n,dt=.1):
  return p.evaluate('([n,dt])=>{for(let i=0;i<n;i++)t.step(dt);return measure()}',[n,dt])
 for idx,name,n,key,cap in [(0,'SR17',7,'a',30),(1,'VX9',5,'d',12)]:
  if idx:
   p.keyboard.press('q')
   assert advance(5)[0]==1
  p.mouse.click(397,213)
  start=advance(2)
  assert start[3]==cap-1
  p.keyboard.down(key)
  p.keyboard.press('r')
  low=advance(n)
  print(name,'under frame',low)
  assert low[0]==idx and low[1]=='reload' and low[3]==cap-1
  assert max(low[4:6])<-1 and abs(low[6]-start[6])>.4 and low[7]>.2
  if len(sys.argv)>1:p.screenshot(path=Path(sys.argv[1])/('STRIDE-v051-'+name+'-Moving.jpg'),quality=96)
  p.keyboard.up(key)
  end=advance(9 if idx==0 else 7)
  print(name,'ready',end)
  assert end[1]=='ready' and end[3]==cap and end[4]>-1 and end[5]>-1 and end[7]<1e-6
 b.close()
 assert not errors,errors
 print('Moving during both exchanges, visible -> below bottom edge -> visible, ammo OK. No console errors or external requests.')
