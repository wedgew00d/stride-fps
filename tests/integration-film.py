"""STRIDE v0.8.0   Run python tests/integration-film.py frames. Live models, recorded range mix."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import base64,sys,os,subprocess,wave
out=Path(sys.argv[1]);out.mkdir(parents=True,exist_ok=True)
target=Path('media/v080/STRIDE-v080-Pilot.mp4')
frames=275
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport=dict(width=768,height=432),has_touch=True)
 p.set_default_timeout(240000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
 p.add_init_script("""window.AudioContext=class extends OfflineAudioContext{
  constructor(){super(2,48000*19,48000);window.recording=this}
  get currentTime(){return (window.strideTest?.state.s.tick||0)/120}
  resume(){return Promise.resolve()}
 }""")
 p.goto(Path('index.html').resolve().as_uri()+'?test&manual')
 p.wait_for_function('!!window.strideTest')
 print(b.version,p.title(),flush=True)
 ev=p.evaluate
 ev("""window.t=strideTest;t.play();t.action('flight')
 const f=document.createElement('canvas'),q=f.getContext('2d')
 f.width=768;f.height=432
 window.capture=(i)=>{
   const ramp=(a,b)=>{const v=Math.max(0,Math.min(1,(i-a)/(b-a)));return v*v*(3-2*v)}
   if(i<31)t.setAim(0,.038-.226*ramp(19,30))
   if(i>50&&i<63)t.setAim(0,-.188-.07*ramp(51,60))
   if(i>=181)t.setAim(Math.PI*ramp(185,216),-.09-.135*ramp(203,230)-.282*ramp(238,257)+.36*ramp(261,274))
   t.pump(8)
   q.drawImage(document.getElementById('scene'),0,0,f.width,f.height)
   const name=i<31?'APPROACH':i<51?'HATCH':i<63?'BOARD':i<83?'HANDOVER':i<157?'FLIGHT':i<181?'RELEASE':i<241?'AUTO RETURN':'DISEMBARK'
   q.fillStyle='#071b2ee6';q.beginPath();q.moveTo(0,14);q.lineTo(274,14);q.lineTo(264,46);q.lineTo(0,46);q.fill()
   q.fillStyle='#ff6826';q.fillRect(14,22,5,16)
   q.font='italic 700 19px Barlow';q.fillStyle='white';q.fillText('STRIDE',26,37)
   q.font='700 16px Barlow';q.fillStyle='#8cf2e5';q.fillText('v0.8.0',89,36)
   q.fillStyle='#fcfdff';q.fillText(name,142,36)
   q.fillStyle='#071b2ec9';q.fillRect(597,14,152,32)
   q.fillStyle='#bdfff3';q.fillText(t.flight.done?'DECK   /   COMPLETE':('VT–08      GATE   0'+t.flight.f.count+'   /   03'),609,36)
   return f.toDataURL('image/jpeg',.955).split(',')[1]
 };true""")
 for i in range(frames):
    if i in (3,53,85,242):p.keyboard.down('w')
    if i in (29,61,155,270):p.keyboard.up('w')
    if i in (31,63,157):p.keyboard.press('e')
    if i==108:p.keyboard.down('a')
    if i==113:p.keyboard.up('a')
    if i==123:p.keyboard.down('d')
    if i==133:p.keyboard.up('d')
    if i==183:p.keyboard.press('v')
    data=ev('i=>capture(i)',i)
    (out/f'{i:04d}.jpg').write_bytes(base64.b64decode(data))
    if i%10==0 or i==274:print(i,ev('[t.state.s.tick,t.state.s.z,t.flight.board.track?.tick,t.flight.f.z,t.flight.f.count,t.flight.done]'),flush=True)
    if i==40:assert ev('t.flight.board.track.id==="hatch"')
    if i==84:assert ev('!!t.flight.board.driver')
    if i==156:assert ev('t.flight.f.count===3')
 assert ev('t.flight.done&&t.state.s.tick===2200')
 pcm=ev("""async()=>{let a=await recording.startRendering(),d=new Int16Array(a.length*2)
   for(let c=0;c<2;c++){let p=a.getChannelData(c);for(let i=0;i<a.length;i++)d[2*i+c]=Math.round(32767*Math.max(-1,Math.min(1,p[i])))}
   let u=new Uint8Array(d.buffer),s=''
   for(let i=0;i<u.length;i+=16384)s+=String.fromCharCode(...u.subarray(i,i+16384))
   return btoa(s)}""")
 with wave.open(str(out/'game.wav'),'wb') as w:
    w.setparams((2,2,48000,0,'NONE','not compressed'));w.writeframes(base64.b64decode(pcm))
 assert not errors,errors
 print('Full sortie · 2200 ticks at 120 Hz · touch render profile + keyboard / scripted aim · no page errors or external requests')
 b.close()
subprocess.run(['ffmpeg','-nostdin','-y','-v','error','-framerate','15','-i',str(out/'%04d.jpg'),'-i',str(out/'game.wav'),'-c:v','libx264','-threads','4','-crf','14','-pix_fmt','yuv420p','-af','atrim=duration=18.333333,volume=10dB,alimiter=limit=.93:latency=1','-c:a','aac','-b:a','192k','-metadata','title=STRIDE v0.8.0 | Pilot Integration / VT-08 Kestrel','-movflags','+faststart',str(target)],check=True)
subprocess.run(['ffprobe','-v','error','-show_entries','stream=codec_name,width,height,duration,nb_frames',str(target)],check=True)
subprocess.run(['ffmpeg','-v','error','-xerror','-i',str(target),'-f','null','-'],check=True)
