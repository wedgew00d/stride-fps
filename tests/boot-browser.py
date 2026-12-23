"""STRIDE v0.8.0 | python tests/boot-browser.py [v0.7.2 or current trial HTML] [--capture-size]
Draw the same in-game view twice per yaw. Reverse triangle submission, never the winding.
Close-up uses a narrower subfrustum AFTER normal rig framing. No material overrides.
"""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os,sys,base64
captured='--capture-size' in sys.argv
src=Path(next((s for s in sys.argv[1:] if s!='--capture-size'),'index.html'))
w,h=(1920,919) if captured else (1280,720)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport=dict(width=w,height=h))
 p.set_default_timeout(180000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
 p.goto(src.resolve().as_uri()+'?test&manual')
 p.wait_for_function('!!window.strideTest')
 ver='v072' if 'v0.7.2' in p.title() else 'v080'
 assert ver=='v072' or 'v0.8.0' in p.title()
 print(b.version,p.title(),flush=True)
 p.evaluate('strideTest.play();strideTest.pump(4)')
 p.keyboard.press('v')
 p.evaluate("""()=>{
  const g=strideTest
  g.pump(56)
  const r=g.renderer,cam=g.camera,draw=r.render.bind(r),gl=r.getContext(),w=innerWidth,h=innerHeight
  if(r.domElement.width!==w||r.domElement.height!==h||g.carry.visible)throw Error('invalid camera or stow')
  let zoom=1
  r.render=(sc,c)=>{
    if(c!==cam||zoom===1)return draw(sc,c)
    c.setViewOffset(w*zoom,h*zoom,w*(zoom*.5-.5),h*(zoom*.565-.5),w,h)
    try{draw(sc,c)}finally{c.clearViewOffset()}
  }
  const parts=g.pilotBody.rig.legs.map(l=>l.shoe.children[0].geometry.index)
  const flip=()=>{for(const attr of parts){
    const a=attr.array
    for(let i=0,j=a.length-3;i<j;i+=3,j-=3)for(let k=0;k<3;k++){
      const n=a[i+k];a[i+k]=a[j+k];a[j+k]=n
    }
    attr.needsUpdate=true
  }}
  const read=()=>{const a=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a);return a}
  window.probe=([yaw,z])=>{
    zoom=z;g.setAim(yaw,-1.51);g.pump(1)
    const a=read(),tick=g.state.s.tick,shot=yaw===0&&z===4?r.domElement.toDataURL('image/jpeg',.975):''
    flip();g.pump(0)
    const b=read()
    flip()
    if(g.state.s.tick!==tick)throw Error('tick advanced')
    // Map both collar regions to x4 capture coordinates, and keep ALL boot
    // pixels separately so single subpixel edge ties are visible in the report.
    let changed=0,max=0,collar=0
    for(let i=0;i<a.length;i+=4){
      const d=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]))
      if(d>3){
        changed++
        const x=640+(i/4%w+.5-w*.5)*4/zoom*720/h
        const y=360+(h-1-Math.floor(i/4/w)+.5-h*(zoom===1?.565:.5))*4/zoom*720/h
        if((x>=345&&x<=465&&y>=403&&y<=478)||(x>=817&&x<=941&&y>=415&&y<=486))collar++
      }
      max=Math.max(max,d)
    }
    return {changed,max,collar,shot}
  }
 }""")
 vals=[]
 print("Viewport",w,h,flush=True)
 for zoom in ((1,) if captured else (4,1)):
    for yaw in (0,.54,-.42,1.27):
        r=p.evaluate('x=>probe(x)',[yaw,zoom])
        if r['shot']:
            Path(f'media/v080/STRIDE-{ver}-Boot.jpg').write_bytes(base64.b64decode(r['shot'].split(',')[1]))
        vals.append(r['collar'])
        print('pitch -1.51, yaw',yaw,'x',zoom,'RGB delta > 3, collar',r['collar'],'full frame',r['changed'],'peak',r['max'],flush=True)
 assert not errors,errors
 b.close()
 if ver=='v080':assert max(vals)==0,vals
 print('Boot order probe complete. No external requests.')

