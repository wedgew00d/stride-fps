"""STRIDE v0.4.4 • WebGL capture. From package root, set CHROME to the Chromium binary.
Run python tests/old-stills.py [new-output-dir]. Chromium / Playwright & ffmpeg.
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
 p.goto(Path('tests/fixtures/Stride-v043.html').resolve().as_uri()+'?test&manual')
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
  save(out/('STRIDE-v043-'+name+'.jpg'),p.evaluate('frame',kw))
  log(name,errors[:1])
 p.evaluate('t.step(0)')
 p.evaluate('begin()')
 p.evaluate('frame({})')
 p.evaluate("document.querySelector('#s-hide').click()")
 still('VX9',slot=1)
 still('SR17-Exchange',mode='drop',slot=0,clip='reload',tick=98)
 still('VX9-Exchange',mode='drop',slot=1,clip='reload',tick=77)
 still('VX9-Hands',mode='left',slot=1,cam=dict(yaw=-.68,elev=.63,range=.35,pan=[0,0,0]))
 assert not errors,errors
 log('No errors or external requests.')
 b.close()
