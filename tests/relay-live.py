"""STRIDE 0.7.3. Normal animation frames for the trial and Studio. No debug or fixed clock overrides."""
from pathlib import Path
import os,sys
from playwright.sync_api import sync_playwright

trial,studio=(sys.argv[1:3] or ('index.html','examples/Stride-v073-Studio.html'))
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
    print(browser.version,flush=True)
    for path in (trial,studio):
        page=browser.new_page(viewport={'width':1076,'height':605})
        page.set_default_timeout(150000)
        errors=[]
        page.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('console',lambda m:errors.append(m.text[:180]) if m.type=='error' else None)
        page.on('crash',lambda p:print('Page crashed',flush=True))
        page.goto(Path(path).resolve().as_uri())
        page.locator('#boot').wait_for(state='hidden')
        assert page.evaluate("!window.strideTest")
        print(Path(path).name,'loaded, no test parameters',flush=True)
        if path==trial:
            page.locator('#relayStart').wait_for()
            assert page.evaluate("document.querySelector('#modes .active').textContent.trim()==='FLOW'")
            page.keyboard.press('6')
            page.wait_for_function("!document.querySelector('#mantleHint').hidden && document.querySelector('#rTitle').textContent.includes('セル')")
            print('6 → CELL',flush=True)
            page.keyboard.press('e')
            page.wait_for_function("document.body.classList.contains('linking')")
            print('E → interacting',flush=True)
            page.wait_for_function("!document.querySelector('#mantleHint').hidden && document.querySelector('#rTitle').textContent.includes('ボタン')")
            print('ARM ready',flush=True)
            page.keyboard.press('g')
            page.locator('#menu').wait_for()
            print('Pause OK',flush=True)
            page.locator('[data-tab=help]').click()
            page.locator('#help .pilotBtn').click()
            page.wait_for_function("!document.querySelector('#mantleHint').hidden && document.querySelector('#rTitle').textContent.includes('操縦桿')")
            page.keyboard.press('e')
            page.wait_for_function("document.body.classList.contains('piloting')")
            page.keyboard.down('a')
            page.wait_for_timeout(270)
            page.keyboard.up('a')
            page.keyboard.press('e')
            page.wait_for_function("!document.body.classList.contains('linking') && !document.querySelector('#mantleHint').hidden")
            print('Pilot shortcut / E / drive / E released OK',flush=True)
        else:
            page.locator('#s-next').wait_for()
            page.locator('#s-next').click()
            page.screenshot(type='jpeg',quality=75)
            assert page.locator('#s-frame').text_content().strip()
            print('Studio step OK',page.locator('#s-frame').text_content(),flush=True)
        assert not errors,errors
        page.close()
    browser.close()
