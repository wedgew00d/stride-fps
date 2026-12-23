"""STRIDE v0.7.0 • whole-body contact at the 2 worst samples from the first trial."""
from pathlib import Path
import os,sys
from playwright.sync_api import sync_playwright
out=Path(sys.argv[1] if len(sys.argv)>1 else 'media/v070')
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 page=browser.new_page(viewport=dict(width=1120,height=630))
 page.set_default_timeout(240000)
 err=[]
 page.on('pageerror',lambda e:err.append(str(e)))
 page.on('request',lambda r:err.append(r.url) if r.url.startswith('http') else None)
 page.goto(Path('examples/Stride-v070-Studio.html').resolve().as_uri()+'?test&manual')
 page.wait_for_function('!!window.strideTest?.studio?.active')
 print(browser.version,page.title(),flush=True)
 for clip,tick in [('mantle',52),('ladder',148)]:
    result=page.evaluate("""([c,f])=>{
     const t=strideTest,k=t.studio
     k.selectClip(c);k.look("body");k.scrub(f);k.state.cam.yaw=1.56;k.state.cam.elev=.06;k.render()
     return [t.weapon.arms.left.state.error,t.weapon.arms.right.state.error]
    }""",[clip,tick])
    print(clip,tick,result,flush=True)
    assert max(result)<1e-5
    page.screenshot(type='jpeg',path=str(out/('STRIDE-v070-'+clip.title()+'.jpg')),quality=94)
 assert not err,err
 browser.close()
