"""STRIDE v0.7.3 • pilot shortcut, seated view, break-off and re-entry. Optional JPEG captures."""
from pathlib import Path
import os,sys
from playwright.sync_api import sync_playwright
out=Path(sys.argv[1]) if len(sys.argv)>1 else None
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport=dict(width=1152,height=648))
 p.set_default_timeout(175000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('request',lambda req:errors.append(req.url) if req.url.startswith('http') else None)
 p.on('console',lambda msg:errors.append(msg.text[:210]) if msg.type=='error' else None)
 p.goto(Path('index.html').resolve().as_uri()+'?test&manual')
 p.wait_for_function('!!window.strideTest')
 ev=p.evaluate
 print(b.version,p.title())
 ev('window.t=strideTest;window.r=t.relay;true')
 def snap(name,n=0):
    ev('n=>t.pump(n)',n)
    if out:p.screenshot(path=out/('STRIDE-v073-'+name+'.jpg'),quality=95)
    print(name,ev('[r.current?.tick,r.current?.holding,t.focus?.id,t.camera.fov,t.camera.rotation.x,...Object.values({l:t.weapon.arms.left,r:t.weapon.arms.right}).map(a=>a.state.error)].map(v=>typeof v==="number"?+v.toFixed(5):v)'))
 snap('Title')
 p.locator('#pilotStart').click()
 snap('Station',5)
 assert ev("t.focus?.id==='pilot'&&t.state.id==='FLOW'&&r.state.phase===3&&r.state.door===1")
 p.keyboard.press('e')
 snap('Reach',46)
 snap('Grip',10)
 snap('Pilot',24)
 assert ev("r.current.holding&&t.camera.rotation.x===0")
 p.keyboard.down('d')
 snap('Turn',56)
 p.keyboard.up('d')
 p.keyboard.press('e')
 snap('Release',23)
 snap('Exit',53)
 assert ev("!r.current&&t.focus?.id==='pilot'&&t.state.gear.ammo[0]===30")
 p.keyboard.press('e')
 ev("t.pump(74)")
 p.keyboard.press('e')
 ev("t.pump(78)")
 assert ev('!r.current&&r.state.phase===3&&r.state.score===0')
 p.keyboard.press('e')
 ev('t.pump(85)')
 for w,h in [(3440,1440),(390,844),(844,390)]:
    p.set_viewport_size(dict(width=w,height=h))
    ev('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))')
    snap('Pilot-'+str(w),3)
    assert ev("""[[-1.035,.39],[1.035,-.39],[-1.035,-.39],[1.035,.39]].every(([x,y])=>{
       const pt=t.equipment.instruments.localToWorld(t.camera.position.clone().set(x,y,.035)).project(t.camera)
       return Math.abs(pt.x)<.97&&Math.abs(pt.y)<.97
    })""")
 p.keyboard.press('6')
 ev('t.pump(5)')
 assert ev("!r.current&&r.state.phase===0&&t.focus?.id==='cell'")
 # Use the same grip transforms in Studio, with the rig visible in external views.
 p.set_viewport_size(dict(width=1280,height=720))
 p.keyboard.press('m')
 ev("window.u=t.studio;u.selectClip('sticks');true")
 def studio(look,tick,name):
    res=ev("""([look,tick])=>{u.look(look);u.scrub(tick);u.render()
      return {fov:t.weapon.camera.fov,err:[t.weapon.arms.left.state.error,t.weapon.arms.right.state.error],
        L:t.weapon.arms.left.hand.root.matrixWorld.toArray(), R:t.weapon.arms.right.hand.root.matrixWorld.toArray()}}""",[look,tick])
    assert max(res['err'])<1e-6,res
    if out and name:p.screenshot(path=out/('STRIDE-v073-Studio-'+name+'.jpg'),quality=93)
    return res
 a=studio('fps',132,'Pilot')
 assert a['fov']==61
 assert studio('side',132,'Side')==a
 studio('fps',54,'Grip')
 assert studio('orbit',132,'Orbit')==a
 assert studio('fps',132,None)==a
 print('Studio • pilot at t132 / side / t54 approach / orbit / return to t132, identical matrices')
 p.keyboard.press('m')
 ev('t.pump(5)')
 assert ev("!u.active&&r.state.phase===0&&t.focus?.id==='cell'")
 assert not errors,errors
 print('Direct start > grip > drive > exit > late cancel > repeat > resize > reset OK')
 b.close()
