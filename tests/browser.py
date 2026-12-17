"""Run from the project root with Python and Playwright Chromium."""
import os
import csv
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    page = browser.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_default_timeout(4000)
    page.clock.install(time='2026-01-01T00:00:00Z')
    page.clock.pause_at('2026-01-01T00:00:02Z')
    page.goto(Path('index.html').resolve().as_uri())
    click, js, val = page.click, page.evaluate, page.input_value

    def sensor(name):
        click(f'[data-id="{name}"]')

    def slider(name, value):
        page.locator('#'+name).evaluate(
            "(el,v)=>{el.value=v;el.dispatchEvent(new Event('input'))}", value)

    def alarm():
        return page.locator('#alarmBox.on').count() == 1

    page.fill('#alarmThreshold', '37')
    page.select_option('#alarmMetric', 'hum')
    assert val('#alarmThreshold') == '70'
    page.select_option('#alarmMetric', 'temp')
    assert val('#alarmThreshold') == '37'
    page.select_option('#pin', '26')
    assert 'reserved' in page.inner_text('#diagnosis')
    page.select_option('#pin', '4')
    sensor('ldr')
    page.fill('#alarmThreshold', '2001')
    assert page.is_disabled('#download') and not alarm()
    page.fill('#alarmThreshold', '700')
    sensor('dht22')
    assert val('#alarmThreshold') == '37'
    slider('envTemp', 44)
    assert alarm()
    sensor('hcsr04')
    click('#wireDirect')
    assert page.is_disabled('#copy') and not alarm()
    sensor('ldr')
    js('sample()')
    assert js('history.dist.at(-1)===null')
    before = js('[t, history, rows, snapshot()]')
    click('#tourStart')
    click('#tourNext')
    assert page.is_disabled('#download')
    click('#tourNext')
    assert alarm()
    click('#tourNext')
    assert 'timeout' in page.inner_text('#alarmBox')
    js('sample()')
    click('#tourExit')
    assert before == js('[t, history, rows, snapshot()]')
    sensor('hcsr04')
    click('#wireShift')
    slider('envDist', 25)
    assert alarm()
    click('#echoToggle')
    assert not alarm()
    sensor('pir')
    click('#motion')
    assert alarm() and 'digitalRead' in page.inner_text('#code')
    sensor('combo')
    slider('envLight', 900)
    assert not alarm()
    slider('envLight', 200)
    assert alarm() and 'temp > 30 && lux < 500' in page.inner_text('#code')
    assert page.inner_text('#score') == '100/100'
    page.fill('#bright', '-1')
    assert page.is_disabled('#download')
    page.fill('#bright', '450')
    click('#pause')
    previous = page.inner_text('#serial')
    js('sample()')
    assert previous == page.inner_text('#serial')
    with page.expect_download() as dl:
        click('#csv')
    with open(dl.value.path()) as file:
        row = list(csv.DictReader(file))[-1]
        assert row['distance_cm'] == '' and row['echo'] == 'timeout' and row['alarm'] == '1'
    with page.expect_download() as dl:
        click('#download')
    assert 'lux < 450' in dl.value.path().read_text()
    page.reload()
    assert val('#bright') == '450' and page.inner_text('#score') == '100/100'
    for lang in ['en','zh-CN']:
        assert js('document.documentElement.lang') == lang
        for width in [320,390,768,1120,1440]:
            page.set_viewport_size({'width':width,'height':850})
            for name in ['hcsr04','combo','dht22']:
                sensor(name)
                assert js('document.documentElement.scrollWidth<=innerWidth'), (lang,width,name)
        if lang == 'en':
            with page.expect_navigation():
                click('#language')
    assert '温度' in page.inner_text('#readings')
    page.set_default_timeout(8000)
    click('#clear')
    assert page.is_disabled('#download')
    js('sample()')
    assert js("history.temp.at(-1)===null && rows.at(-1)[8]==='NA'")
    page.locator('#wiring [data-from="0"]').drag_to(page.locator('#wiring [data-to="0"]'))
    assert js('links(active)[0]===0')
    for src,dest in [(1,3),(2,7)]:
        click(f'#wiring [data-from="{src}"]')
        click(f'#wiring [data-to="{dest}"]')
    assert page.is_disabled('#download')
    page.reload()
    assert js('links(active)') == [0,3,7]
    click('#wiring [data-from="1"]')
    click('#wiring [data-to="2"]')
    assert page.is_enabled('#download')
    for case in range(4):
        js(f'() => {{const old=Math.random;Math.random=()=>{case/4};document.querySelector("#newCase").click();Math.random=old}}')
        slider('testTemp', 32)
        page.select_option('#cause',str(case))
        page.select_option('#fix',str((case+1)%4))
        click('#verify')
        page.select_option('#fix',str(case))
        click('#verify')
        assert '90/100' in page.inner_text('#result')
        assert page.inner_text('#trace').count('32 °C')==5
    js('buildReport()')
    assert js("document.querySelectorAll('#report svg,#report img,#report table').length===3")
    assert page.pdf(prefer_css_page_size=True).startswith(b'%PDF')
    page.fill('#alarmThreshold','30')
    page.fill('#band','3')
    assert js('[31,29,27,29].map(temp=>alarmState({temp}))') == [True,True,False,False]
    assert 'alarmOn ? 27 : 30' in page.inner_text('#code')
    page.fill('#band','99')
    assert page.is_disabled('#download')
    page.fill('#band','3')
    page.select_option('#speed','4')
    page.clock.run_for(1000)
    click('#run')
    start = js('t')
    assert start >= 4
    page.clock.run_for(1000)
    assert js('t') == start
    click('#step')
    assert js('t') == start+0.5
    page.select_option('#span','10')
    page.locator('#chart').click(position={'x':page.locator('#chart').bounding_box()['width']-18,'y':70})
    assert '°C' in page.inner_text('#probe')
    click('#projects summary')
    page.fill('#projectName','Test project')
    click('#saveProject')
    assert js('library.length') == 1
    with page.expect_download() as dl:
        click('#exportProject')
    raw = dl.value.path().read_bytes()
    assert b'completed' not in raw
    page.on('dialog',lambda dialog:dialog.accept())
    page.fill('#alarmThreshold','35')
    click('#openProject')
    assert val('#alarmThreshold')=='30' and js('rows.length')==0
    page.fill('#band','1')
    page.set_input_files('#upload',{'name':'lab.json','mimeType':'application/json','buffer':raw})
    page.wait_for_function("document.getElementById('band').value==='3'",polling=100)
    page.set_input_files('#upload',{'name':'invalid.json','mimeType':'application/json','buffer':b'{}'})
    page.wait_for_function("document.getElementById('projectStatus').textContent.includes('格式')",polling=100)
    assert val('#band')=='3'
    phone = browser.new_page(viewport={"width":390,"height":844}, is_mobile=True, has_touch=True)
    phone.on("pageerror",lambda error:errors.append(str(error)))
    phone.set_default_timeout(6000)
    phone.goto(Path("index.html").resolve().as_uri()+"#zh")
    assert phone.locator("#guide").evaluate("el=>el.open")
    phone.tap("#theme")
    phone.tap("[data-jump=signalPanel]")
    assert phone.locator("#signalPanel").bounding_box()["y"] >= 46
    phone.tap("#quick button:nth-child(3)")
    phone.tap("#clear")
    assert phone.is_disabled("#download")
    for i,j in enumerate([0,2,7]):
        phone.tap(f'[data-from="{i}"] circle')
        phone.tap(f'[data-to="{j}"] circle')
    assert phone.is_enabled("#download")
    phone.tap("#finishGuide")
    phone.reload()
    assert phone.evaluate("document.documentElement.dataset.theme==='light' && !document.getElementById('guide').open")
    for width in [320,390,768,1024]:
        phone.set_viewport_size({"width":width,"height":820})
        assert phone.evaluate("document.documentElement.scrollWidth<=innerWidth")
    phone.tap("#theme")
    assert phone.evaluate("document.documentElement.dataset.theme==='dark'")
    def pro_regression(page):
        import re
        from playwright.sync_api import expect
    
        buzzer = page.locator('[data-id="buzzer"]')
        page.click('#preset-4')
        expect(buzzer).to_have_class(re.compile(r'\bon\b'), timeout=900)
        page.locator('#env-soil').fill('85')
        expect(buzzer).not_to_have_class(re.compile(r'\bon\b'), timeout=900)
    
        page.click('#preset-1')
        expect(buzzer).not_to_have_class(re.compile(r'\bon\b'), timeout=900)
        page.locator('#env-dist').fill('10')
        expect(buzzer).to_have_class(re.compile(r'\bon\b'), timeout=900)
        page.click('#fault-swapped')
        expect(buzzer).not_to_have_class(re.compile(r'\bon\b'), timeout=900)
        expect(page.locator('[data-id="hcsr04"] .reading')).to_have_text('echo timeout')
    
        page.click('#preset-0')
        page.get_by_role('button', name='DHT22 pin DATA', exact=True).dispatch_event('click')
        # GPIO34 is used by the default LDR: use a free, input-only pin.
        page.get_by_role('button', name='ESP32 pin GPIO35 · ADC · input-only', exact=True).dispatch_event('click')
        expect(page.locator('[data-id="dht22"] .status')).to_have_text('WIRE ERROR', timeout=900)
        expect(page.locator('#diagnosis')).to_contain_text('GPIO35 is input-only')
        page.get_by_role('button', name='DHT22 pin DATA', exact=True).dispatch_event('click')
        page.get_by_role('button', name='ESP32 pin GPIO16', exact=True).dispatch_event('click')
        expect(page.locator('[data-id="dht22"] .status')).to_have_text('LIVE', timeout=900)

    pro = browser.new_page(viewport={'width': 1400, 'height': 950})
    pro.on('pageerror', lambda error: errors.append(str(error)))
    pro.set_default_timeout(4000)
    pro.goto(Path('pro.html').resolve().as_uri())
    pro_regression(pro)
    assert not errors, errors
    browser.close()
    print('PASS rules, readings, isolation, faults, scoring, exports, persistence, languages and layout')
