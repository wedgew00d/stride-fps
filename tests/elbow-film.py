"""STRIDE v0.5.1 | Studio A/B. Render paired WebGL frames at 120 Hz and save as 30 fps slow motion.
Run python tests/elbow-film.py review/elbow media/v051 from the project root. Requires Playwright, Chromium and FFmpeg.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import base64,os,subprocess,sys,time
root=Path(sys.argv[1]);out=Path(sys.argv[2])
for d in (root,out):d.mkdir(exist_ok=True,parents=True)
start=time.monotonic()
errors=[]
timeline=[]
for clip,mode,at,hold in [('shoot','fps',81,26),('burst','fps',89,26),('shoot','drop',80,45),('shoot','side',80,45)]:
 for tick in (range(68,103) if mode=='fps' else [at]):
  timeline.append((clip,mode,tick,hold if tick==at else 12 if tick in (68,102) else 1))
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--disable-gpu-shader-disk-cache','--renderer-process-limit=1'])
 p=b.new_page(viewport=dict(width=768,height=432))
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda m:errors.append(m.text[:256]) if m.type=='error' else None)
 p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
 p.set_default_timeout(120000)
 p.goto(Path('index.html').resolve().as_uri()+'?test&manual')
 p.wait_for_function('!!window.strideTest')
 p.evaluate("""()=>{
 const t=strideTest,source=t.renderer.domElement
 t.openStudio();document.querySelector('#s-hide').click()
 const u=t.studio,s=u.state,m=t.weapon,c=document.createElement('canvas'),g=c.getContext('2d')
 c.width=1536;c.height=864
 const text=(str,x,y,size,color='#fbfaf3')=>{g.fillStyle=color;g.font='italic bold '+size+'px Barlow';g.fillText(str,x,y)}
 window.pair=([clip,mode,tick,hold])=>{
   if(s.clip!==clip)u.selectClip(clip)
   if(s.look!==mode)u.look(mode)
   const title=mode==='side'?'OUTBOARD   /   ELBOW CUP':mode==='drop'?'C–T   /   DROP':clip==='burst'?'FPS   /   ADS':'FPS   /   HIP FIRE'
   const f=hold>1?'HOLD':'0.25 ×'
   g.fillStyle='#101d25';g.fillRect(0,0,c.width,c.height)
   let ref
   for(const i of [0,1]){
     s.legacyElbow=!i;u.scrub(tick);u.render()
     const signature=[...m.gun.root.matrixWorld.elements,...m.camera.projectionMatrix.elements]
     if(i&&signature.some((v,j)=>Math.abs(v-ref[j])>1e-8))throw Error('Pose drift')
     ref=signature
     if(source.width!==768||source.height!==432)throw Error('Framing')
     const x=i*768,accent=i?'#ff8044':'#95b1ba'
     g.drawImage(source,x,64)
     g.fillStyle=accent;g.fillRect(x+22,17,5,29)
     text('STRIDE',x+38,43,31)
     text(i?'v0.5.1':'v0.5.0',x+131,43,28,accent)
     text('SR-17    /    '+title,x+246,42,24)
     text('T '+String(tick).padStart(3,'0'),x+678,42,23,'#bad1d7')
     text('SUPPORT ARM    /    2×',x+22,528,21,accent)
     text('120 Hz      '+f,x+602,528,21,'#bad1d7')
     const [sx,sy]=mode==='side'?[172,137]:[0,278]
     g.drawImage(source,sx,sy,384,154,x,540,768,308)
     g.fillStyle=accent;g.fillRect(x+1,859,Math.round(766*(mode==='fps'?(tick-67)/35:1)),5)
   }
   g.fillStyle='#101d25';g.fillRect(767,0,2,c.height)
   return c.toDataURL('image/jpeg',.981).split(',')[1]
 }
 }""")
 for k,q in enumerate(timeline):
  dst=root/('%03d.jpg'%k)
  if not dst.exists():dst.write_bytes(base64.b64decode(p.evaluate('pair',q)))
  assert not errors,errors
  if k%8==0:print(k,q,round(time.monotonic()-start,1),flush=True)
 print('Chromium',b.version,'OK',len(timeline),'pairs')
 b.close()
path=out/'STRIDE-v051-Elbow.mp4'
cmd=['ffmpeg','-y','-v','error','-f','image2pipe','-vcodec','mjpeg','-r','30','-i','pipe:0',
  '-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p',
  '-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709',
  '-filter_threads','2','-threads','3','-c:v','libx264','-preset','fast','-crf','16',
  '-metadata','title=STRIDE v0.5.1  /  SR-17   •   v0.5.0 vs v0.5.1','-movflags','+faststart',str(path)]
with subprocess.Popen(cmd,stdin=subprocess.PIPE) as enc:
 for k,q in enumerate(timeline):
  frame=(root/('%03d.jpg'%k)).read_bytes()
  for _ in range(q[-1]):enc.stdin.write(frame)
 enc.stdin.close()
 assert not enc.wait()
subprocess.run(['ffmpeg','-v','error','-xerror','-i',str(path),'-f','null','-'],check=True)
print(path,'OK',sum(q[-1] for q in timeline),'frames')
