"""STRIDE v0.4.4. Render both takes at the same ticks and assemble a stacked comparison.
python tests/double.py old ../v043/index.html takes
python tests/double.py new index.html takes
python tests/double.py join . takes
"""
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,os,subprocess,time,base64
which,file,where=sys.argv[1:]
out=Path(where).resolve();out.mkdir(parents=True,exist_ok=True)
dest=out/which;dest.mkdir(exist_ok=True)
takes=[]
for j in range(27):
 takes.append(dict(slot=1,clip='idle',tick=j*4,mode='left',cam=dict(yaw=-.40-j*.061,elev=.52-j*.012,range=.40),title='VX-9    /    GRIP'))
for i,n in [(1,171),(0,216)]:
 for j in range(0,n,3):takes.append(dict(slot=i,mode='drop',clip='reload',tick=j,title=('VX-9' if i else 'SR-17')+'    /    RELOAD'))
if which=='join':
 for d in ['old','new']:assert len(list((out/d).glob('*.jpg')))==len(takes)
 # A/B grip and reloads at 3 ticks per sample (half speed at 20 fps).
 cmds=['ffmpeg','-v','error','-y']
 for d in ['old','new']:cmds.extend(['-framerate','20','-i',str(out/d/'%04d.jpg')])
 subprocess.run(cmds+['-filter_complex','[0:v][1:v]vstack=inputs=2,format=yuv420p','-c:v','libx264','-crf','16','-movflags','+faststart','-metadata','title=STRIDE • v0.4.3 / v0.4.4 — Grip & Reload',str(out/'STRIDE-v044-Comparison.mp4')],check=True)
 sys.exit()
version='0.4.3' if which=='old' else '0.4.4'
errors=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':832,'height':468})
 p.set_default_timeout(200000)
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
 p.on('console',lambda m:errors.append(m.text[:400]) if m.type=='error' else None)
 p.goto(Path(file).resolve().as_uri()+'?test&manual')
 p.wait_for_function('!!window.strideTest')
 assert version in p.title()
 print(b.version,p.title(),len(takes),flush=True)
 p.evaluate("""version=>{
  const t=strideTest;t.openStudio();document.querySelector('#s-hide').click()
  const c=t.renderer.domElement,u=t.studio,s=u.state,stamp=document.createElement('canvas'),ctx=stamp.getContext('2d')
  window.frame=({slot,tick,clip,mode,cam,title})=>{
   if(s.slot!==slot)u.selectSlot(slot)
   if(s.clip!==clip)u.selectClip(clip)
   if(s.look!==mode)u.look(mode)
   if(cam)Object.assign(s.cam,cam)
   u.scrub(tick);u.render()
   stamp.width=c.width;stamp.height=c.height
   ctx.drawImage(c,0,0)
   const color=version==='0.4.3'?'#ff904e':'#79eede'
   ctx.fillStyle='#101d29eb';ctx.beginPath();ctx.moveTo(0,14);ctx.lineTo(273,14);ctx.lineTo(258,44);ctx.lineTo(0,44);ctx.fill()
   ctx.setTransform(1,0,-.21,1,0,0);ctx.fillStyle=color;ctx.fillRect(25,20,5,17)
   ctx.font='bold 19px Barlow';ctx.fillText('v'+version,39,36)
   ctx.fillStyle='#fff';ctx.fillText('STRIDE   /   '+title,96,36,158)
   ctx.setTransform(1,0,0,1,0,0)
   ctx.fillStyle='#081722be';ctx.fillRect(0,c.height-4,c.width,4)
   ctx.fillStyle=color;ctx.fillRect(0,c.height-4,c.width*tick/(clip==='idle'?104:slot?168:213),4)
   return stamp.toDataURL('image/jpeg',.954).split(',')[1]
  }
 }""",version)
 for i,opt in enumerate(takes):
  path=dest/('%04d.jpg'%i)
  if not path.exists():path.write_bytes(base64.b64decode(p.evaluate("frame",opt)))
  if i%20==0:print(time.strftime('%H:%M:%S'),i,errors[:1],flush=True)
 assert not errors,errors
 b.close()
 print('Capture completed without external requests or errors.',flush=True)
