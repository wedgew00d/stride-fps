"""STRIDE v0.7.3   Run python tests/stow-film.py frames. Live models, recorded range mix."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import base64,sys,os,subprocess,wave
out=Path(sys.argv[1]);out.mkdir(parents=True,exist_ok=True)
target=Path('media/v073/STRIDE-v073-Stow.mp4')
frames=168
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport=dict(width=960,height=540))
 p.set_default_timeout(150000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
 p.add_init_script("""window.AudioContext=class extends OfflineAudioContext{
  constructor(){super(2,48000*7,48000);window.recording=this}
  get currentTime(){return (window.strideTest?.state.s.tick||0)/120}
  resume(){return Promise.resolve()}
 }""")
 p.goto(Path('index.html').resolve().as_uri()+'?test&manual')
 p.wait_for_function('!!window.strideTest')
 print(b.version,p.title(),flush=True)
 ev=p.evaluate
 ev("""window.t=strideTest;t.play();t.action('body');t.setAim(-1.65,-.11)
 const f=document.createElement('canvas'),q=f.getContext('2d')
 f.width=960;f.height=540
 window.capture=(i)=>{
   const ramp=(a,b)=>{const v=Math.max(0,Math.min(1,(i-a)/(b-a)));return v*v*(3-2*v)}
   t.setAim(-1.65,-.11-1.305*ramp(18,32)+.46*ramp(48,62)+.87*ramp(77,94))
   t.pump(5)
   q.drawImage(document.getElementById('scene'),0,0,960,540)
   const name=i<22?'SR-17    /    LOWER':i<58?'AX-04    /    DETAIL':i<82?'AX-04    /    SLIDE':i<104?'SR-17    /    RAISE':i<122?'VX-9    /    DRAW':i<144?'VX-9    /    REVERSE':'VX-9    /    STOW'
   q.fillStyle='#081623e6';q.beginPath();q.moveTo(0,19);q.lineTo(324,19);q.lineTo(313,56);q.lineTo(0,56);q.fill()
   q.fillStyle='#ff6826';q.fillRect(18,28,5,19)
   q.font='italic 700 22px Barlow';q.fillStyle='white';q.fillText('STRIDE',33,45)
   q.font='700 17px Barlow';q.fillStyle='#8cf2e5';q.fillText('v0.7.3',105,44)
   q.fillStyle='#fcfdff';q.fillText(name,171,44)
   let a=t.carry.amount
   if(i<25||i>=82){
     q.fillStyle='#081623db';q.fillRect(779,19,162,37)
     q.font='700 18px Barlow';q.fillStyle='#f5faff';q.fillText(i>=104&&i<122?'Q':'V',792,44)
     q.fillStyle='#6a849c';q.fillRect(819,36,103,4);q.fillStyle='#ff7936';q.fillRect(819,36,103*(1-a),4)
   }
   return f.toDataURL('image/jpeg',.955).split(',')[1]
 };true""")
 for i in range(frames):
    if i in (10,86,127,130,144,156):p.keyboard.press('v')
    if i==104:p.keyboard.press('q')
    if i==49:p.keyboard.down('w');p.keyboard.down('Shift')
    if i==58:p.keyboard.press('c')
    if i==75:p.keyboard.up('Shift');p.keyboard.up('w')
    if i==81 and ev("t.state.s.crouching"):p.keyboard.press('c')
    data=ev('i=>capture(i)',i)
    (out/f'{i:04d}.jpg').write_bytes(base64.b64decode(data))
    if i%8==0 or i in (128,129,130,131,132,167):print(i,ev('[t.state.s.tick,t.state.s.slide,t.state.gear.slot,t.carry.amount]'),flush=True)
    if i==65:assert ev('t.pilotBody.frame.glide>.55')
    if i==125:assert ev('t.state.gear.slot===1&&t.carry.ready')
    if i==153:assert ev('!t.carry.visible')
 assert ev('t.carry.ready&&t.state.s.tick===840')
 pcm=ev("""async()=>{let a=await recording.startRendering(),d=new Int16Array(a.length*2)
   for(let c=0;c<2;c++){let p=a.getChannelData(c);for(let i=0;i<a.length;i++)d[2*i+c]=Math.round(32767*Math.max(-1,Math.min(1,p[i])))}
   let u=new Uint8Array(d.buffer),s=''
   for(let i=0;i<u.length;i+=16384)s+=String.fromCharCode(...u.subarray(i,i+16384))
   return btoa(s)}""")
 with wave.open(str(out/'game.wav'),'wb') as w:
    w.setparams((2,2,48000,0,'NONE','not compressed'));w.writeframes(base64.b64decode(pcm))
 assert not errors,errors
 print('Captured 840 ticks in 168 frames including V reversal, no page errors or network requests')
 b.close()
subprocess.run(['ffmpeg','-nostdin','-y','-v','error','-framerate','24','-i',str(out/'%04d.jpg'),'-i',str(out/'game.wav'),'-c:v','libx264','-threads','4','-crf','14','-pix_fmt','yuv420p','-af','volume=16dB','-c:a','aac','-b:a','192k','-metadata','title=STRIDE v0.7.3 | Body Awareness / Stow','-movflags','+faststart',str(target)],check=True)
subprocess.run(['ffprobe','-v','error','-show_entries','stream=codec_name,width,height,duration,nb_frames',str(target)],check=True)
subprocess.run(['ffmpeg','-v','error','-xerror','-i',str(target),'-f','null','-'],check=True)
