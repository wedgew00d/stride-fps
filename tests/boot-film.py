"""STRIDE v0.7.3 • python tests/boot-film.py /path/to/previous-trial.html frames
Compare the same left boot in the original WebGL views. Then run the v0.7.3 course.
Needs the earlier trial for the left channel only. The game itself is standalone.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import base64,sys,os,subprocess
old=Path(sys.argv[1]).resolve()
new=Path('index.html').resolve()
out=Path(sys.argv[2]).resolve()
out.mkdir(parents=True,exist_ok=True)
demo=Path('media/v073/STRIDE-v073-Feet.mp4')
subprocess.run([sys.executable,'-u','tests/feet-film.py',str(out/'range')],check=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 for version,src in [('v0.7.2',old),('v0.7.3',new)]:
    folder=out/version
    folder.mkdir(exist_ok=True)
    p=b.new_page(viewport=dict(width=960,height=540))
    p.set_default_timeout(160000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
    p.goto(src.as_uri()+'?test&manual')
    p.wait_for_function('!!window.strideTest')
    assert version in p.title()
    p.evaluate('strideTest.play();strideTest.pump(4)')
    p.keyboard.press('v')
    p.evaluate("""v=>{
      const t=strideTest,r=t.renderer,draw=r.render.bind(r)
      t.pump(56)
      const f=document.createElement('canvas'),q=f.getContext('2d')
      f.width=480;f.height=540
      r.render=(s,c)=>{
        if(c!==t.camera)return draw(s,c)
        c.setViewOffset(3840,2160,1440,950,960,540)
        try{draw(s,c)}finally{c.clearViewOffset()}
      }
      window.take=i=>{
        t.setAim(.97*Math.sin(2*Math.PI*i/39),-1.51+.028*Math.sin(Math.PI*i/39))
        t.pump(6)
        q.drawImage(r.domElement,66,0,480,540,0,0,480,540)
        q.fillStyle='#081623ed';q.beginPath();q.moveTo(0,19);q.lineTo(332,19);q.lineTo(319,56);q.lineTo(0,56);q.fill()
        const c=v==='v0.7.3'?'#8cf2e5':'#ced9df'
        q.fillStyle='#ff6826';q.fillRect(18,28,5,19)
        q.font='italic 700 22px Barlow';q.fillStyle='white';q.fillText('STRIDE',33,45)
        q.font='700 17px Barlow';q.fillStyle=c;q.fillText(v,105,44)
        q.fillStyle='#fcfdff';q.fillText('AX-04   /   ANKLE   4×',171,44)
        q.fillStyle=v==='v0.7.3'?'#8cf2e5':'#ff6826';q.fillRect(0,536,(i+1)*12,4)
        if(v==='v0.7.3'){q.fillStyle='#f5faff';q.fillRect(0,0,2,540)}
        return f.toDataURL('image/png').split(',')[1]
      }
    }""",version)
    for i in range(40):
        (folder/f'{i:04d}.png').write_bytes(base64.b64decode(p.evaluate('i=>take(i)',i)))
        if i%10==0:print(version,i,flush=True)
    assert not errors,errors
    assert p.evaluate('strideTest.state.s.tick===300')
    p.close()
 b.close()
mix='[0:v][1:v]hstack,setsar=1,format=yuv420p[ab];[ab][2:v]concat=n=2:v=1:a=0[vid]'
cmd=['ffmpeg','-nostdin','-y','-v','error']
for v in ('v0.7.2','v0.7.3','range'):
 cmd+=['-framerate','20','-i',str(out/v/('%04d.jpg' if v=='range' else '%04d.png'))]
cmd+=['-i',str(out/'range/game.wav'),'-filter_complex',mix,'-map','[vid]','-map','3:a','-af','adelay=2000:all=1,volume=16dB','-c:v','libx264','-threads','4','-crf','13','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-metadata','title=STRIDE v0.7.3 | ORBIT boots · v0.7.2 / v0.7.3','-movflags','+faststart',str(demo)]
subprocess.run(cmd,check=True)
subprocess.run(['ffprobe','-v','error','-show_entries','stream=codec_name,width,height,duration,nb_frames',str(demo)],check=True)
subprocess.run(['ffmpeg','-v','error','-xerror','-i',str(demo),'-f','null','-'],check=True)
