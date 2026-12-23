"""STRIDE v0.7.1 · 120 Hz range and Studio. 20 fps, no audio. python tests/body-film.py frames"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import base64,os,sys
out=Path(sys.argv[1]);out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport=dict(width=960,height=540))
 p.set_default_timeout(150000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
 p.goto(Path('index.html').resolve().as_uri()+'?test&manual')
 p.wait_for_function('!!window.strideTest')
 print(b.version,p.title(),flush=True)
 ev=p.evaluate
 ev("""window.t=strideTest;t.play();t.action("body");t.pump(2);
 const f=document.createElement('canvas'),q=f.getContext('2d')
 f.width=960;f.height=540;window.capture=([clip,i,j,count,tag,dir,arc,el,zoom,total])=>{
   const k=t.studio,d=j/(count-1),u=d*d*(3-2*d)
   if(clip==='range'){
     if(j<21)t.setAim(-1.65,-1.39-.072*Math.sin(Math.PI*j/20))
     if(j>=21)t.setAim(-1.65,-1.39+.44*Math.min(1,(j-21)/26))
     t.pump(6)
   }else{
     if(!j){k.selectClip(clip);k.look('body')}
     k.scrub(i)
     Object.assign(k.state.cam,{yaw:dir+arc*u,elev:el+.054*Math.sin(Math.PI*d),range:zoom})
     k.render()
   }
   q.drawImage(document.getElementById('scene'),0,0,960,540)
   q.fillStyle='#091522dc';q.beginPath();q.moveTo(0,19);q.lineTo(322,19);q.lineTo(311,55);q.lineTo(0,55);q.fill()
   q.fillStyle='#ff6826';q.fillRect(18,27,5,19)
   q.font='italic 700 22px Barlow';q.fillStyle='white';q.fillText('STRIDE',33,44)
   q.font='700 17px Barlow';q.fillStyle='#8cf2e5';q.fillText('v0.7.1',105,43)
   q.fillStyle='#fcfdff';q.fillText('BODY  AWARENESS',173,43)
   q.fillStyle='#091522dc';q.fillRect(20,478,220,39)
   q.fillStyle='#ff7533';q.font='italic 700 22px Barlow';q.fillText(tag.slice(0,2),31,505)
   q.fillStyle='white';q.font='700 19px Barlow';q.fillText(tag.slice(3),66,504)
   q.fillStyle='#47e5d6';q.fillRect(20,516,220*d,2)
   return f.toDataURL('image/jpeg',.96).split(',')[1]
 };true""")
 n=0
 for clip,count,tag,dir,arc,el,zoom in [
     ('range',68,'01 FIRST PERSON',0,0,0,0),
     ('idle',32,'02 AX-04   /   ORBIT',2.91,-1.30,.065,3.66),
     ('sprint',30,'03 SPRINT',1.61,-.84,.065,3.8),
     ('slide',27,'04 GROUND SLIDE',1.56,1.13,.18,3.8),
     ('air',30,'05 AIR SLIDE',-2.28,.85,.12,3.8),
     ('sticks',49,'06 PILOT SEAT',1.49,.96,.125,4.12)]:
    if clip=='slide' and '--extended' not in sys.argv:break
    if clip=='idle':
       p.keyboard.up('Shift');p.keyboard.up('w')
       ev('t.openStudio();document.getElementById("s-hide").click();true')
    for j in range(count):
       if clip=='range':
          if j==10:p.keyboard.press('v')
          if j==16:p.keyboard.down('w')
          if j==28:p.keyboard.down('Shift')
          if j==38:p.keyboard.press('Space')
          if j==42:p.keyboard.press('c')
       data=ev('a=>capture(a)',[clip,j*6,j,count,tag,dir,arc,el,zoom,n])
       (out/f'{n:04d}.jpg').write_bytes(base64.b64decode(data))
       if j%10==0:print(n,clip,ev('[t.state.s.y,t.state.s.slide,t.state.s.x,t.state.s.z]' if clip=='range' else 't.studio.state.tick'),flush=True)
       n+=1
 assert not errors,errors
 print(n,'frames. No external loads / page errors')
 b.close()
