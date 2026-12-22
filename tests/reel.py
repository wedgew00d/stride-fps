"""STRIDE v0.4.4 • WebGL capture. From package root, set CHROME to the Chromium binary.
Run python tests/reel.py [new-output-dir]. Chromium / Playwright & ffmpeg.
See double.py for side-by-side WebGL playback capture."""
from pathlib import Path
import sys,os,base64,time
from playwright.sync_api import sync_playwright
out=Path(sys.argv[1] if len(sys.argv)>1 else 'takes').resolve()
out.mkdir(parents=True,exist_ok=True)
start=time.time()
errors=[]
def log(*a): print(round(time.time()-start,1),*a,flush=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage','--ignore-gpu-blocklist'])
 p=b.new_page(viewport={'width':1600,'height':900})
 p.set_default_timeout(240000)
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda m:errors.append(m.text[:350]) if m.type=='error' else None)
 p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
 p.goto(Path('index.html').resolve().as_uri()+'?test&manual')
 p.wait_for_function('!!window.strideTest')
 log('Chromium',b.version,p.title())
 p.evaluate("""()=>{
  const t=window.t=strideTest, c=t.renderer.domElement
  window.read=()=>c.toDataURL('image/jpeg',.973).split(',')[1]
  t.play(); t.step(0)
  window.begin=()=>{
   t.openStudio()
   const u=t.studio,s=u.state
   u.scrub(0)
   window.frame=({mode='drop',slot=0,clip='idle',tick=0,cam={},state={},title=''})=>{
    if(s.slot!==slot)u.selectSlot(slot)
    if(s.clip!==clip)u.selectClip(clip)
    if(s.look!==mode)u.look(mode)
    Object.assign(s.cam,cam); Object.assign(s,state)
    u.scrub(tick);u.render()
    return read()
   }
  }
 }""")
 def save(path,data):path.write_bytes(base64.b64decode(data))
 def still(name,**kw):
  save(out/('STRIDE-v044-'+name+'.jpg'),p.evaluate('frame',kw))
  log(name,errors[:1])
 p.evaluate('t.step(0)')
 p.screenshot(path=out/'STRIDE-v044-Range.jpg',quality=95)
 p.evaluate('begin()');p.wait_for_timeout(400)
 p.evaluate('frame({})')
 p.screenshot(path=out/'STRIDE-v044-Studio.jpg',quality=95)
 p.evaluate("document.querySelector('#s-hide').click()")
 still('SR17')
 still('VX9',slot=1)
 still('ADS',mode='fps',clip='aim',tick=100)
 still('Support',mode='left',cam=dict(yaw=-.95,elev=.22,range=.37,pan=[-.012,0,.025]))
 still('Rifle',mode='detail',cam=dict(yaw=-1.40,elev=.235,range=.89))
 still('Sidearm',slot=1,mode='detail',cam=dict(yaw=-1.49,elev=.235,range=.4))
 still('Rig',mode='orbit',state=dict(layer='full'),cam=dict(yaw=-.94,elev=.44,range=1.37))
 still('Grip',slot=1,mode='left',cam=dict(yaw=-1.36,elev=.27,range=.48))
 still('Flight',mode='orbit',clip='sticks',tick=151,cam=dict(yaw=-2.74,elev=.4,range=1.02))
 still('Palm',mode='left',clip='open',cam=dict(yaw=1.96,elev=.14,range=.36))
 assert not errors, errors
 for slot,name,ticks in [(0,'SR17',[73,98,126]),(1,'VX9',[58,77,93])]:
  for shot,tick in zip(['Out','Exchange','In'],ticks):
   still(name+'-'+shot,mode='drop',slot=slot,clip='reload',tick=tick)
 still('VX9-Hands',mode='left',slot=1,cam=dict(yaw=-.68,elev=.63,range=.35,pan=[0,0,0]))
 still('VX9-Wrap',mode='left',slot=1,cam=dict(yaw=2.63,elev=.1,range=.36,pan=[0,0,0]))
 still('SR17-Carry',mode='orbit',clip='reload',tick=98,cam=dict(yaw=-1.23,elev=.13,range=1.44,pan=[0,0,0]))
 assert not errors,errors
 log('No errors or external requests.')
 b.close()
