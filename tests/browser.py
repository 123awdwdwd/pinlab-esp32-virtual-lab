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
    assert not errors, errors
    browser.close()
    print('PASS rules, readings, isolation, faults, scoring, exports, persistence, languages and layout')
