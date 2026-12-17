"""Optional offline 30 fps showcase. Needs Playwright, Chromium and ffmpeg.
Run from the repository root with CHROME set if needed. No window recording service."""
import base64, json, os, subprocess, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

fps, frames = 30, 330
destination=Path('Stride-v030.mp4').absolute()
with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw:
    root=Path(tmp)
    b=pw.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
    page=b.new_page(viewport={'width':1024,'height':576})
    page.on('pageerror',lambda ex: print('ERROR',ex,flush=True))
    page.on('console',lambda m: print(m.type,m.text[:400],flush=True) if m.type=='error' else None)
    page.add_init_script("""window.stamp=0;
    window.AudioContext=class {
      constructor(){
        const a=window.offline=new OfflineAudioContext(1,48000*12,48000)
        return new Proxy(a,{get(o,k){ if(k==='currentTime') return window.stamp;
          if(k==='state')return 'running';const v=o[k];return typeof v==='function'?v.bind(o):v }})
      }
    }""")
    page.goto(Path('index.html').absolute().as_uri()+'?test&manual')
    page.wait_for_function('!!window.strideTest')
    page.evaluate("""() => {
      document.getElementById('perf').hidden=true
      const kit=window.strideTest, c=document.getElementById('scene')
      const key=(code,on)=>window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code}))
      const button=(n,on)=>c.dispatchEvent(new MouseEvent(on?'mousedown':'mouseup',{button:n,bubbles:true,clientX:512,clientY:288}))
      const smooth=(a,b,f)=>{const t=Math.max(0,Math.min(1,(f-a)/(b-a)));return t*t*(3-2*t)}
      // In-video control captions. No changes to gameplay, hit tests or controller inputs.
      const cap=document.createElement('div')
      cap.style.cssText='position:absolute;left:25px;top:96px;background:#0c2030dd;color:#eff9ff;font:bold 15px Arial,"Noto Sans CJK JP",sans-serif;letter-spacing:.5px;padding:9px 15px;border-left:4px solid #ff6028;z-index:10;border-radius:2px'
      const tag=(k,desc)=>cap.innerHTML='<span style="color:#72ffe3;margin-right:13px">'+k+'</span>'+desc
      document.body.append(cap)
      const tap=code=>{key(code,true);key(code,false)}
      const click=n=>{button(n,true);button(n,false)}
      const yaw=Math.atan2(-4.65,9.4)
      kit.play()
      window.nextFrame=f=>{
        window.stamp=f/30
        if(f===0)tag('SR-17','メイン   /   30 発')
        const right=Math.atan2(4.38,13.88)
        if(f<=12){
          const t=smooth(1,12,f)
          kit.setAim(yaw*t,-.064+.0625*t)
        }
        if(f===10||f===31||f===105||f===126)click(2)
        if([19,23,27,119].includes(f))click(0)
        if(f>=31&&f<=45){const t=smooth(31,45,f);kit.setAim(yaw*(1-t),-.0015-.0625*t)}
        if(f===37){tap('KeyR');tag('R','リロード')}
        if(f===86){tap('KeyQ');tag('Q','サブに切替   /   VX-9')}
        if(f>=97&&f<=110){const t=smooth(97,110,f);kit.setAim(right*t,-.064+.065*t)}
        if(f>=126&&f<=140){const t=smooth(126,140,f);kit.setAim(right*(1-t),.001-.065*t)}
        if(f===140){tap('KeyW');key('KeyW',true);tag('FLOW','空中から地上へ')}
        if(f===158||f===221){tap('Space');tag('Space  →  C','空中スライド')}
        if(f===164||f===227)tap('KeyC')
        if(f===178)tag('着地','速度を保って滑走')
        if(f===239){tap('Space');tag('Space','着地直前の入力で連続ジャンプ')}
        if(f===256)tap('KeyC')
        if(f===282){key('KeyW',false);tap('Digit5');tag('5','近接の練習地点')}
        if(f===297){tap('KeyF');tag('F','近接攻撃')}
        kit.step(1/30)
        const q=kit.state
        return [q.s.z,q.hits,q.run.next,q.s.y,q.s.slide,q.s.airSlide,q.gear.slot,q.gear.ammo,q.gear.action]
      }
    }""")
    for f in range(frames):
        state=page.evaluate('nextFrame('+str(f)+')')
        page.screenshot(path=root/('%04d.jpg'%f),quality=94,type='jpeg')
        if f%30==0: print(f,state,flush=True)
        if f==30: assert state[1]==1 and state[7][0]==27,state
        if f==83: assert state[7][0]==30,state
        if f==125: assert state[1]==2 and state[6]==1 and state[7][1]==11,state
        if f==169: assert state[5],state
        if f==184: assert state[4]>0,state
        if f==245: assert state[3]>.6 and state[2]==3,state
        if f==281: assert state[2]==4,state
    assert state[1]==1,state
    audio=page.evaluate("""async ()=>{
      const b=await offline.startRendering()
      const bytes=new Uint8Array(b.getChannelData(0).buffer)
      let out=''
      for(let j=0;j<bytes.length;j+=16384)out+=String.fromCharCode(...bytes.subarray(j,j+16384))
      return btoa(out)
    }""")
    (root/'audio.f32').write_bytes(base64.b64decode(audio))
    b.close()
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-framerate',str(fps),'-i',str(root/'%04d.jpg'),
        '-f','f32le','-ar','48000','-ac','1','-i',str(root/'audio.f32'),'-af','volume=1.9,afade=t=out:st=10.68:d=0.32',
        '-c:v','libx264','-crf','16','-preset','fast','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k',
        '-movflags','+faststart','-shortest','-y',str(destination)],check=True)
