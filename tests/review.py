"""Capture actual WebGL 2 frames from v0.4.1. Pass output directory as the first argument.
The new/old pairs use the same motion tick, viewport, background and vertical projection in Studio."""
from pathlib import Path
import os,sys,base64,time
from playwright.sync_api import sync_playwright
dest=Path(sys.argv[1] if len(sys.argv)>1 else 'review/v041')
dest.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':1600,'height':900})
 errors=[]
 p.on('pageerror',lambda ex:errors.append(str(ex)))
 p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
 p.on('console',lambda m:errors.append(m.text[:500]) if m.type=='error' else None)
 p.set_default_timeout(180000)
 p.goto(Path('index.html').resolve().as_uri()+'?test&manual')
 p.wait_for_function('!!window.strideTest')
 def shot(n):
  print('Capture',n,flush=True)
  p.screenshot(path=dest/('Stride-v041-'+n+'.jpg'),quality=96)
 p.evaluate('window.z=strideTest;window.go=(t=0)=>z.step(t); z.play();go()')
 shot('01-Range')
 p.keyboard.press('n');p.evaluate('go()');shot('02-Range-v030')
 p.keyboard.press('n')
 p.evaluate("""()=>{document.getElementById('scene').dispatchEvent(new MouseEvent('mousedown',{button:2,bubbles:true}))
   for(let i=0;i<3;i++)go(.125)}""")
 shot('03-ADS')
 p.evaluate('z.openStudio();window.st=z.studio; st.scrub(16); st.render()')
 shot('04-Studio')
 p.evaluate("""()=>{
  document.getElementById('s-hide').click()
  const shot=document.createElement('canvas')
  shot.width=1600;shot.height=900
  window.frame=(spec)=>{
    const [slot,look,clip,tick,layer,yaw,elev,range,flags,version,caption]=spec
    st.selectSlot(slot);st.state.layer='full';st.selectClip(clip);st.look(look)
    const a=st.state
    a.bones=a.tips=a.targets=flags==='bones'
    a.wire=flags==='wire'
    a.light=flags==='night'?'night':'studio'
    if(yaw!=null)Object.assign(a.cam,{yaw,elev,range})
    if(layer)a.layer=layer
    if(version==='0.3.0')st.compare()
    st.scrub(tick);st.render()
    const g=shot.getContext('2d')
    g.drawImage(z.renderer.domElement,0,0,1600,900)
    // Identification within the frame. These are still frames, with no pose or pixel retouching.
    g.fillStyle='#09161dcf';g.fillRect(40,38,240,55)
    g.fillStyle='#ff6b31';g.fillRect(40,38,5,55)
    g.font='italic bold 34px Barlow';g.fillStyle='white';g.fillText('STRIDE',62,78)
    g.font='bold 23px Barlow';g.fillStyle='#88ead9';g.fillText('/    v'+version,173,74)
    g.font='bold 20px Barlow';g.fillStyle='#bfced5';g.fillText('MODEL  &  MOTION  STUDIO      /      '+String(tick).padStart(3,'0')+' T',45,809)
    g.font='italic bold 43px Barlow';g.fillStyle='white';g.fillText(caption,43,856)
    if(look==='fps'){
     g.fillStyle='#ff5625';g.beginPath();g.arc(800,450,3.8,0,Math.PI*2);g.fill()
    }
    return shot.toDataURL('image/jpeg',.96).split(',')[1]
  }
 }""")
 def model(name,title,view='orbit',clip='idle',tick=16,slot=0,layer='full',cam=(None,None,None),flags='',ver='0.4.1'):
  start=time.time()
  s=p.evaluate('frame',[slot,view,clip,tick,layer,*cam,flags,ver,title])
  (dest/('Stride-v041-'+name+'.jpg')).write_bytes(base64.b64decode(s))
  print(name,round(time.time()-start,2),flush=True)
 model('05-Arms-Front','AX-04     /     FRONT','front',cam=(3.14159,0,1.17))
 model('06-Arms-Side','AX-04     /     PROFILE','side',cam=(-1.570796,0,1.185))
 model('07-Arms-Rear','AX-04     /     REAR','rear',cam=(0,.045,1.19))
 model('08-Arms','AX-04     /     FLIGHT SUIT',cam=(-1.28,.42,1.194))
 model('09-Gloves','AX-04     /     PALM & THUMB','left','open',layer='arms',cam=(1.59,.46,.452))
 model('10-Support','SR-17     /     SUPPORT HAND','left',cam=(-1.36,.24,.348))
 model('11-Trigger','VX-9     /     TRIGGER HAND','right',slot=1,cam=(1.277,.255,.354))
 model('12-Rifle','SR-17     /     FIELD RIFLE','detail',layer='gun',cam=(-1.36,.33,.905))
 model('13-Sight','SR-17     /     REFLEX OPTIC','detail',layer='gun',cam=(-.508,.49,.524))
 model('14-Sidearm','VX-9     /     SIDEARM','detail',slot=1,layer='gun',cam=(1.78,.39,.503))
 model('15-Slide','VX-9     /     RECOIL','detail','shoot',48,1,'gun',(-1.2,.33,.536))
 model('16-Reload','SR-17     /     RELOAD','orbit','reload',95,cam=(-1.8,.018,1.28))
 model('17-Rig','AX-04     /     WRIST & CONTACTS','orbit','idle',12,cam=(-1.592,.43,1.17),flags='bones')
 model('18-Cabin','AX-04     /     FLIGHT CONTROLS','orbit','sticks',147,cam=(-2.64,.50,.94),flags='night')
 model('19-Rungs','AX-04     /     TRAVERSAL','orbit','ladder',88,cam=(-2.03,.11,1.59))
 model('20-Old','SR-17     /     ORIGINAL','fps',tick=0,ver='0.3.0')
 model('21-New','SR-17     /     FIRST-PERSON ARMS','fps',tick=0)
 model('22-Reload-Old','SR-17     /     RELOAD','fps','reload',86,ver='0.3.0')
 model('23-Reload-New','SR-17     /     RELOAD','fps','reload',86)
 model('24-VX9','VX-9     /     TWO-HANDED GRIP','fps',slot=1)
 model('25-Open-Front','AX-04     /     OPEN    •    FRONT','front','open',layer='arms',cam=(3.14159,-.03,1.12))
 model('26-Open-Side','AX-04     /     OPEN    •    PROFILE','side','open',layer='arms',cam=(-1.570796,.18,1.12))
 model('27-Open-Rear','AX-04     /     OPEN    •    REAR','rear','open',layer='arms',cam=(0,.45,1.18))
 model('28-Hands','AX-04     /     FLEXION','right','grab',72,layer='arms',cam=(1.56,.19,.443))
 model('29-Pistol-Grip','VX-9     /     BRACE','orbit','idle',15,1,cam=(-1.19,.31,.998))
 model('30-Bolt','SR-17     /     RECEIVER','detail','reload',166,0,'gun',(-.26,.78,.589))
 assert not errors,errors
 print('OK',b.version)
 b.close()
