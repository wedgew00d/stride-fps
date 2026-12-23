"""STRIDE v0.7.3 • replay the actual range, at 120 ticks/s. --film also exports video & game audio.
Run python tests/relay-film.py review/relay [--film]. No editing of body coordinates or puzzle states.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import base64,sys,os,subprocess,wave
out=Path(sys.argv[1]);out.mkdir(parents=True,exist_ok=True)
film='--film' in sys.argv
last=1764
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':960,'height':540})
 p.set_default_timeout(160000)
 errors=[]
 p.on('pageerror',lambda err:errors.append(str(err)))
 p.on('request',lambda req:errors.append(req.url) if req.url.startswith('http') else None)
 p.on('console',lambda msg:errors.append(msg.text[:300]) if msg.type=='error' else None)
 p.add_init_script("""window.AudioContext=class extends OfflineAudioContext{
  constructor(){super(2,48000*15,48000);window.recording=this}
  get currentTime(){return (window.strideTest?.state.s.tick||0)/120}
  resume(){return Promise.resolve()}
 }""")
 p.goto(Path('index.html').resolve().as_uri()+'?test&manual')
 p.wait_for_function('!!window.strideTest')
 ev=p.evaluate
 print(b.version,p.title(),flush=True)
 ev("""window.t=strideTest;window.r=t.relay;window.s=t.state.s;
   window.frame=document.createElement('canvas');frame.width=960;frame.height=540;
   window.g=frame.getContext('2d');window.renderFilm=(ticks)=>{
    t.pump(ticks)
    g.drawImage(document.querySelector('#scene'),0,0)
    let time=t.state.s.tick
    let job=time<240?'01   /   CELL':time<393?'02   /   ARM':time<735?'03   /   GATE':time<939?'04   /   CLIMB':r.state.score===3?'LINK   /   COMPLETE':'05   /   TRIM     '+r.state.score+'  ·  3'
    g.fillStyle='#071723e9';g.fillRect(752,16,190,37)
    g.font='bold 18px Barlow'
    g.fillStyle='#fff';g.fillText(job,770,41)
    return frame.toDataURL('image/jpeg',.938).split(',')[1]
   }
   t.play();true""")
 # Use game bindings. Physics can advance several ticks between draws.
 for k in ('1','2','3'):
    p.keyboard.press(k);assert ev("t.state.id==='FLOW'")
 p.keyboard.press('6')
 keys={36:'e',246:'e',396:'e',570:'+d',600:'-d',654:'+w',714:'-w',750:'e',
       864:'+w',894:'-w',942:'e',1056:'+a',1122:'-a+w',1146:'-w',
       1200:'+d',1320:'-d+s',1374:'-s',1428:'+a',1458:'-a+w',1524:'-w',1674:'e'}
 checks={36:'cell',246:'push',396:'lever',750:'climb',942:'pilot'}
 trace=[0,120,318,474,636,780,1050,1176,1404,1596,1764]
 frames=range(0,last+1,6) if film else sorted(set(trace+list(keys)))
 prev=0
 for i,tick in enumerate(frames):
    if film:
       data=ev('n=>window.renderFilm(n)',tick-prev)
       (out/('%04d.jpg'%i)).write_bytes(base64.b64decode(data))
    else:ev('n=>t.pump(n)',tick-prev)
    prev=tick
    if tick in trace or tick in checks:
       info=ev("""[t.state.s.tick,t.focus?.id||(t.state.nearby?'climb':null),r.current?.id,r.state.phase,r.state.score,
       ...[t.state.s.x,t.state.s.y,t.state.s.z,r.state.x,r.state.y,t.weapon.arms.left.state.error,t.weapon.arms.right.state.error].map(x=>+x.toFixed(5))]""")
       print(info,flush=True)
       assert info[0]==tick
       if tick in checks:assert info[1]==checks[tick],info
       if tick in (120,318,474,1050,1176,1404,1596):
          assert info[-1]<1e-5 and info[-2]<1e-5
    # A second W occurs 1.75 s later in the course. In the sparse replay the
    # browser can deliver it inside the real-time double-tap window.
    if tick==864:p.wait_for_timeout(300)
    if tick==942:assert abs(info[7]-9.58917)<1e-4,info
    k=keys.get(tick,'')
    if k=='e':p.keyboard.press('e')
    else:
       for j in range(0,len(k),2):
          (p.keyboard.down if k[j]=='+' else p.keyboard.up)(k[j+1])
 assert ev("r.state.score===3&&r.state.door===1&&!r.current&&t.state.gear.ammo[0]===30&&t.state.id==='FLOW'")
 pcm=ev("""async()=>{let a=await recording.startRendering(),d=new Int16Array(a.length*2)
   for(let c=0;c<2;c++){let p=a.getChannelData(c);for(let i=0;i<a.length;i++)d[2*i+c]=Math.round(32767*Math.max(-1,Math.min(1,p[i])))}
   let u=new Uint8Array(d.buffer),s=''
   for(let i=0;i<u.length;i+=16384)s+=String.fromCharCode(...u.subarray(i,i+16384))
   return btoa(s)}""")
 with wave.open(str(out/'game.wav'),'wb') as w:
    w.setparams((2,2,48000,0,'NONE','not compressed'));w.writeframes(base64.b64decode(pcm))
 assert not errors,errors
 print('RELAY 06 • 3/3, released, no extra shots, no external requests or page errors',flush=True)
 b.close()
if film:
 subprocess.run(['bash','tests/encode-relay.sh',str(out),str(out/'STRIDE-v073-Relay.mp4')],check=True)
