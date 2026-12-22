"""STRIDE 0.4.1. Capture the bundled renderer, 5 physics ticks per film frame.
Playwright + headless Chromium + ffmpeg. HTML and offline audio have no network dependencies.
Use CHROME=/path/to/chromium python tests/capture.py [work-directory]."""
import base64,os,sys,time,subprocess,tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
tmp=tempfile.TemporaryDirectory()
root=Path(sys.argv[1] if len(sys.argv)>1 else tmp.name).absolute()
root.mkdir(exist_ok=True,parents=True)
fps=24
# First five seconds are input in the range. The studio section samples the independent tapes.
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
    page=browser.new_page(viewport={'width':960,'height':540})
    page.on('pageerror',lambda ex:print('ERROR',ex,flush=True))
    page.on('console',lambda m:print('ERROR',m.text[:800],flush=True) if m.type=='error' else None)
    page.add_init_script("""window.stamp=0;
    window.AudioContext=class {
      constructor(){
        const a=window.offline=new OfflineAudioContext(1,48000*15,48000)
        return new Proxy(a,{get(o,k){ if(k==='currentTime') return window.stamp;
          if(k==='state')return 'running';const v=o[k];return typeof v==='function'?v.bind(o):v }})
      }
    }""")
    page.goto(Path('index.html').absolute().as_uri()+'?test&manual',timeout=180000)
    page.wait_for_function('!!window.strideTest',timeout=180000)
    page.evaluate("""()=>{
     const t=strideTest,c=t.renderer.domElement
     const film=document.createElement('canvas');film.width=960;film.height=540;const ctx=film.getContext('2d')
     const key=(code,on)=>window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code}))
     const tap=k=>{key(k,true);key(k,false)}
     const mouse=(n,on)=>c.dispatchEvent(new MouseEvent(on?'mousedown':'mouseup',{button:n,bubbles:true,clientX:480,clientY:270}))
     const click=n=>{mouse(n,true);mouse(n,false)}
     const smooth=(a,b,v)=>{let p=Math.min(1,Math.max(0,(v-a)/(b-a)));return p*p*(3-2*p)}
     let st
     t.play()
     window.drawFrame=f=>{
      window.stamp=f/24
      let title='SR-17    /    ADS',note='ALPINE RANGE',game=f<120
      if(game){
       const focus=smooth(3,15,f)*(1-smooth(28,40,f))
       t.setAim(Math.atan2(-4.65,9.4)*focus,-.064+.0622*focus)
       if(f===9||f===29)click(2)
       if([18,22,26,92,100].includes(f))click(0)
       if(f===32)tap('KeyR')
       if(f===73)tap('KeyQ')
       if(f===103)tap('KeyF')
       if(f>=32)title='SR-17    /    RELOAD'
       if(f>=73)title='VX-9    /    SIDEARM'
       if(f>=103)title='MELEE    /    STRIKE'
       t.step(1/24)
      }else{
       if(f===120){t.openStudio();st=t.studio;document.getElementById('s-hide').click()}
       note='MODEL & MOTION STUDIO'
       const start=(id,slot,view,clip)=>{
        if(id!==f)return
        st.state.layer='full';st.selectSlot(slot);st.selectClip(clip);st.look(view)
       }
       if(f<166){
        title='SR-17    /    FIELD RIFLE'
        start(120,0,'detail','idle')
        st.state.cam.yaw=-1.96+(f-120)*.023;st.state.cam.elev=.24+.16*Math.sin((f-120)*.062)
        st.scrub(0)
       }else if(f<204){
        title='AX-04    /    SUPPORT HAND'
        start(166,0,'left','idle')
        st.state.cam.yaw=-1.91+(f-166)*.029;st.state.cam.range=.38-.07*smooth(166,203,f)
        st.scrub(20)
       }else if(f<250){
        title='SR-17    /    MAGAZINE'
        start(204,0,'orbit','reload')
        st.state.cam.yaw=-1.56-(f-204)*.009;st.state.cam.elev=-.12
        st.state.cam.range=1.10;st.scrub((f-204)*4.6)
       }else if(f<288){
        title='VX-9    /    SLIDE'
        start(250,1,'detail','shoot')
        st.state.cam.yaw=-1.80+(f-250)*.028;st.state.cam.range=.415
        st.scrub(18+(f-250)*3)
       }else{
        title='AX-04    /    FLIGHT CONTROLS'
        start(288,0,'orbit','sticks')
        st.state.cam.yaw=-2.54-(f-288)*.022;st.state.cam.elev=.43;st.state.cam.range=.90
        st.scrub((f-288)*5)
       }
       st.render()
      }
      ctx.drawImage(c,0,0,960,540)
      const g=ctx.createLinearGradient(0,459,0,540);g.addColorStop(0,'#08121a00');g.addColorStop(1,'#08121ad9')
      ctx.fillStyle=g;ctx.fillRect(0,459,960,81)
      ctx.fillStyle='#0b171de6';ctx.fillRect(22,20,166,36)
      ctx.fillStyle='#ff672a';ctx.fillRect(22,20,4,36)
      ctx.fillStyle='white';ctx.font='italic 700 23px Barlow';ctx.fillText('STRIDE',39,46)
      ctx.fillStyle='#b3d9dc';ctx.font='700 16px Barlow';ctx.fillText(' /    v0.4.1',114,44)
      ctx.fillStyle='#abf5e8';ctx.font='700 14px Barlow';ctx.fillText(note,27,484)
      ctx.fillStyle='#ffffff';ctx.font='700 26px Barlow';ctx.fillText(title,26,515)
      if(game){
       const q=t.state.gear
       ctx.fillText(('0'+q.ammo[q.slot]).slice(-2)+'   /   '+(q.slot?12:30),840,510)
       ctx.beginPath();ctx.arc(480,270,2.6,0,Math.PI*2);ctx.fillStyle='#ff6328';ctx.fill()
      }
      ctx.fillStyle='#ff6328';ctx.fillRect(0,537,(f+1)*960/346,3)
      return [film.toDataURL('image/jpeg',.951).split(',')[1],t.state.gear.ammo,t.state.hits]
     }
    }""")
    start=time.time()
    for f in range(346):
        frame,ammo,hits=page.evaluate('drawFrame('+str(f)+')')
        (root/('%04d.jpg'%f)).write_bytes(base64.b64decode(frame))
        if f%12==0:print(f,ammo,hits,round(time.time()-start,1),flush=True)
        if f==30:assert hits and ammo[0]==27
        if f==70:assert ammo[0]==30
        if f==105:assert ammo[1]==10
    pcm=page.evaluate("""async ()=>{
      const b=await offline.startRendering(),a=new Uint8Array(b.getChannelData(0).buffer)
      let out=''
      for(let i=0;i<a.length;i+=16384)out+=String.fromCharCode(...a.subarray(i,i+16384))
      return btoa(out)
    }""")
    (root/'capture.f32').write_bytes(base64.b64decode(pcm))
    browser.close()
subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-framerate',str(fps),'-i',str(root/'%04d.jpg'),
        '-f','f32le','-ar','48000','-ac','1','-i',str(root/'capture.f32'),'-af','volume=1.75,afade=t=out:st=4.85:d=0.23',
        '-c:v','libx264','-crf','16','-preset','fast','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k',
        '-movflags','+faststart','-shortest','-y','Stride-v041.mp4'],check=True)
