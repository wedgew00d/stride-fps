"""STRIDE v0.4.3 • WebGL capture. From package root, set CHROME to the Chromium binary.
Run python tests/reel.py [new-output-dir] [--stills-only]. Chromium / Playwright & ffmpeg.
Film samples the in-game Studio timeline by tick, without motion interpolation or sound."""
from pathlib import Path
import sys,os,base64,subprocess,time
from playwright.sync_api import sync_playwright
out=Path(sys.argv[1] if len(sys.argv)>1 else 'takes').resolve()
out.mkdir(parents=True,exist_ok=True)
tmp=out/'frames'
tmp.mkdir(exist_ok=True)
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
   const stamp=document.createElement('canvas'),ctx=stamp.getContext('2d')
   window.frame=({mode='drop',slot=0,clip='idle',tick=0,cam={},state={},title=''})=>{
    if(s.slot!==slot)u.selectSlot(slot)
    if(s.clip!==clip)u.selectClip(clip)
    if(s.look!==mode)u.look(mode)
    Object.assign(s.cam,cam); Object.assign(s,state)
    u.scrub(tick);u.render()
    if(!title)return read()
    stamp.width=c.width;stamp.height=c.height
    ctx.drawImage(c,0,0)
    const k=c.width/960
    ctx.scale(k,k)
    ctx.beginPath();ctx.moveTo(0,19);ctx.lineTo(358,19);ctx.lineTo(343,51);ctx.lineTo(0,51);ctx.fillStyle='rgba(9,16,25,.83)';ctx.fill()
    ctx.setTransform(k,0,-k*.23,k,0,0)
    ctx.fillStyle='#ff7536';ctx.fillRect(30,26,6,18)
    ctx.font='bold 20px Barlow';ctx.fillStyle='#fff';ctx.fillText('STRIDE',45,42)
    ctx.font='bold 16px Barlow';ctx.fillStyle='#acf2eb';ctx.fillText('v0.4.3',112,41)
    ctx.fillStyle='#fff';ctx.fillText('/     '+title,173,41,164)
    return stamp.toDataURL('image/jpeg',.95).split(',')[1]
   }
  }
 }""")
 def save(path,data):path.write_bytes(base64.b64decode(data))
 def still(name,**kw):
  save(out/('STRIDE-v043-'+name+'.jpg'),p.evaluate('frame',kw))
  log(name,errors[:1])
 p.evaluate('t.step(0)')
 p.screenshot(path=out/'STRIDE-v043-Range.jpg',quality=95)
 p.evaluate('begin()');p.wait_for_timeout(400)
 p.evaluate('frame({})')
 p.screenshot(path=out/'STRIDE-v043-Studio.jpg',quality=95)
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
 if '--stills-only' not in sys.argv:
  p.set_viewport_size({'width':896,'height':504})
  # 15 fps at 8 ticks/frame. Slow motion for the VX-9, 5 ticks/frame.
  take=[]
  for i in range(23):take.append(dict(clip='burst',tick=max(0,i*8-10),title='SR-17    /    OPTIC'))
  for i in range(28):take.append(dict(clip='reload',tick=i*8,title='ORBIT    /    RELOAD'))
  for i in range(24):take.append(dict(slot=1,clip='shoot',tick=i*5+5,title='VX-9    /    SLIDE'))
  for i in range(23):take.append(dict(slot=1,mode='detail',cam=dict(yaw=-1.95+.045*i,elev=.27,range=.41),clip='shoot',tick=20+i*4,title='VX-9    /    AURORA'))
  for i in range(24):take.append(dict(slot=0,mode='left',state=dict(layer='full'),cam=dict(yaw=-1.53+.065*i,elev=.36,range=.46,pan=[-.045,-.016,.079]),title='AX-04    /    ORBIT'))
  for i in range(23):take.append(dict(slot=0,mode='drop',clip='swap',tick=min(110,i*6),title='C-T    /    SWITCH'))
  for i,opt in enumerate(take):
   f=tmp/('%04d.jpg'%i)
   if not f.exists():save(f,p.evaluate('frame',opt))
   if i%10==0:log(i,'/',len(take),errors[:1])
  assert not errors, errors
  subprocess.run(['ffmpeg','-loglevel','error','-y','-framerate','15','-i',str(tmp/'%04d.jpg'),'-pix_fmt','yuv420p','-c:v','libx264','-crf','16','-movflags','+faststart','-metadata','title=STRIDE v0.4.3 • ORBIT & AURORA',str(out/'STRIDE-v043-Motion.mp4')],check=True)
 log('No errors or external requests.')
 b.close()
