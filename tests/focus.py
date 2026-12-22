"""STRIDE v0.4.3 • render-only regression. Run from the project root.
python tests/focus.py [output_dir] [--baseline path/to/v040.html]
Save original WebGL frames only when an output directory is supplied.
Python dependencies: playwright, pillow, numpy. Set CHROME to use a local browser."""
import argparse, base64, io, json, os
from pathlib import Path
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

args=argparse.ArgumentParser()
args.add_argument('out',nargs='?',type=Path)
args.add_argument('--baseline',type=Path)
args.add_argument('--cases',default=['ads','climb','ladder','recoil'],nargs='+')
a=args.parse_args()
file=a.baseline or Path('index.html')
if a.out:a.out.mkdir(exist_ok=True,parents=True)
errors=[]
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
    p=b.new_page(viewport={'width':960,'height':540})
    p.set_default_timeout(180000)
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda m:errors.append(m.text[:500]) if m.type=='error' else None)
    p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
    p.goto(file.resolve().as_uri()+'?test&manual')
    p.wait_for_function('!!window.strideTest')
    print('Chromium',b.version,p.title(),'960x540')
    p.evaluate("""()=>{
      const t=window.t=strideTest,c=t.renderer.domElement,m=t.weapon
      window.press=(key,on)=>window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code:key}))
      window.tap=k=>{press(k,true);press(k,false)}
      window.click=n=>{for(const type of ['mousedown','mouseup'])c.dispatchEvent(new MouseEvent(type,{button:n,bubbles:true,clientX:480,clientY:270}))}
      t.play()
      window.snap=dt=>{
        t.step(dt)
        let {s,gear,view:v}=t.state
        let point=obj=>{let pt=obj.position.clone();obj.getWorldPosition(pt);return pt.project(m.camera).toArray().slice(0,2)}
        let hand=arm=>arm.hand.digits.map(f=>point(f.tip)[1])
        return {tick:s.tick,ads:v.ads,slot:gear.slot,ammo:gear.ammo,climb:s.climb?.fraction,y:s.y,gun:m.gun?.root.visible,fov:m.camera.fov,
           sight:point(m.gun.sight),tips:[...hand(m.arms.left),...hand(m.arms.right)],img:c.toDataURL('image/png').split(',')[1]}
      }
    }""")
    def frame(label,dt):
        r=p.evaluate('snap',dt)
        data=base64.b64decode(r.pop('img'))
        if a.out:
            (a.out/(label+'.png')).write_bytes(data)
            (a.out/(label+'.json')).write_text(json.dumps(r))
        return r,data
    if 'ads' in a.cases:
        for slot in range(2):
            if slot:p.evaluate("tap('KeyQ');for(let i=0;i<5;i++)t.step(.1)")
            p.evaluate('click(2);t.step(.12)')
            prev=None;counts=[]
            for i in range(32):
                r,raw=frame('r%d_%02d'%(slot,i),1/60)
                assert r['slot']==slot
                if r['ads']>.9999:
                    if not a.baseline:assert max(map(abs,r['sight']))<1e-8
                    pixels=np.array(Image.open(io.BytesIO(raw)),dtype=np.int16)
                    # Opaque surfaces only. Exclude the moving scenery, lens aperture and HUD.
                    region=pixels[453:540,403:554,:3] if not slot else pixels[288:342,459:501,:3]
                    if prev is not None:counts.append(int(np.count_nonzero(np.abs(region-prev).max(axis=2)>10)))
                    prev=region
            print('ADS slot',slot,'settled pairs',len(counts),'changed pixels at threshold 10/255',counts)
            assert len(counts)>=12
            if not a.baseline:assert max(counts)==0
            p.evaluate('click(2);for(let i=0;i<4;i++)t.step(.12)')
    for case in ['climb','ladder']:
        if case not in a.cases:continue
        ladder=case=='ladder'
        if ladder:
            p.evaluate("t.reset({x:9.42,z:5.6,yaw:-Math.PI/2,pitch:.006});t.step(0)")
        else:
            p.evaluate("t.reset();tap('Digit4');press('KeyW',true);for(let i=0;i<7&&!t.state.nearby;i++)t.step(.12);press('KeyW',false)")
        p.evaluate("tap('KeyE');t.step(1/60)")
        assert p.evaluate('t.state.s.climb.ladder')==ladder
        late=[];reaching=[]
        for i in range(60 if ladder else 30):
            r,_=frame(('l' if ladder else 'c')+'%02d'%i,1/30)
            u=r['climb']
            if u is not None:
                assert not r['gun']
                if u>=(.76 if ladder else .65):late.append(max(r['tips']))
                if .15<u<.42:reaching.append(max(r['tips']))
        assert r['y']==(4.2 if ladder else 2.05) and r['gun'] and max(reaching)>-.5
        print(case,'late samples with tips above lower edge',sum(y>=-1 for y in late),'/',len(late),'end height',r['y'])
        if not a.baseline:assert max(late)<-1
    if 'recoil' in a.cases:
        p.evaluate('t.reset()')
        for slot in range(2):
            if slot:p.evaluate("tap('KeyQ');for(let i=0;i<5;i++)t.step(.12)")
            p.evaluate("if(!t.state.s.aiming)click(2);for(let i=0;i<5;i++)t.step(.12);click(0)")
            for i in range(4):
                r,_=frame('kick%d_%d'%(slot,i),1/60)
                assert r['slot']==slot and r['ammo'][slot]==(11 if slot else 29)
                assert r['ads']>.9999 and max(map(abs,r['sight']))<1e-5
            print('ADS + recoil',slot,'ammo',r['ammo'][slot],'center OK')
    b.close()
    assert not errors,errors
    print('No console errors or HTTP requests.')
