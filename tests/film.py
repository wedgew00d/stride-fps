"""STRIDE v0.5.1 | Actual Studio WebGL frames. 120 Hz tape.
Run python tests/film.py DIR SEGMENT (0..3) separately on memory-limited devices."""
import json,os,sys,time,base64
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(sys.argv[1]).resolve()
root.mkdir(parents=True,exist_ok=True)
start=time.time()
errors=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage','--ignore-gpu-blocklist'])
 p=b.new_page(viewport=dict(width=1280,height=720))
 p.set_default_timeout(180000)
 p.on('pageerror',lambda ex:errors.append(str(ex)))
 p.on('console',lambda m:errors.append(m.text[:600]) if m.type=='error' else None)
 p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
 p.goto(Path('index.html').resolve().as_uri()+'?test&manual')
 p.wait_for_function('!!window.strideTest')
 p.evaluate("""()=>{
   const t=strideTest,source=t.renderer.domElement;t.openStudio()
   const u=t.studio,s=u.state,c=document.createElement('canvas'),g=c.getContext('2d')
   c.width=1280;c.height=720
   document.querySelector('#s-hide').click()
   window.take=a=>{
     if(s.slot!==a.slot)u.selectSlot(a.slot)
     if(s.clip!==a.clip)u.selectClip(a.clip)
     if(s.look!==a.mode)u.look(a.mode)
     Object.assign(s.cam,a.cam);s.light=a.light
     u.scrub(a.tick);u.render()
     g.drawImage(source,0,0)
     g.save()
     const slot=u.frame.state.slot
     const text=a.title||((slot?'VX-9':'SR-17')+'    /    '+
       (a.tick<119?'BURST':a.tick<230?'ADS':a.tick<416?'TACTICAL RELOAD':a.tick<480?'QUICK DRAW':a.tick<582?'LAST ROUND':a.tick<731?'EMPTY RELOAD':'SIGHT RETURN'))
     g.transform(1,0,-.31,1,0,0)
     g.font='italic bold 22px Barlow'
     const w=181+g.measureText(text).width
     g.fillStyle='#08161ce0';g.fillRect(0,21,w,41)
     g.fillStyle='#ff773a';g.fillRect(38,28,6,27)
     g.restore();g.font='italic bold 22px Barlow'
     g.fillStyle='#faf9ed';g.fillText('STRIDE',48,49)
     g.fillStyle='#b9cdd0';g.fillText('v0.5.1',110,49)
     g.fillStyle='#ffffff';g.fillText(text,176,49)
     if(a.stride===1){
       g.fillStyle='#0d1b22da';g.fillRect(23,648,212,42)
       g.font='bold 21px Barlow';g.fillStyle='#85f0df';g.fillText('0.25 ×',38,676)
       g.fillStyle='white';g.fillText('120 Hz    /    T '+String(a.tick).padStart(3,'0'),110,676)
     }
     if(a.mode==='fps'){g.fillStyle='#fc6222';g.beginPath();g.arc(640,360,2.5,0,Math.PI*2);g.fill()}
     return c.toDataURL('image/jpeg',.98).split(',')[1]
   }
 }""")
 print('Chromium',b.version,flush=True)
 index=0
 for segment,a in enumerate(json.loads(Path('tests/takes.json').read_text())):
  for k in range(a['count']):
   frame=root/('%04d.jpg'%index)
   if not frame.exists() and (len(sys.argv)==2 or segment in map(int,sys.argv[2:])):
    frame.write_bytes(base64.b64decode(p.evaluate('take',dict(a,tick=a['start']+a['stride']*k))))
    if k%20==0: print(segment,k,index,round(time.time()-start,1),flush=True)
    assert not errors,errors
   index+=1
 print('OK',index,'frames / elapsed',time.time()-start)
 b.close()
