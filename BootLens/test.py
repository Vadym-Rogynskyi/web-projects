from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as pw:
    b=pw.chromium.launch()
    p=b.new_page(viewport=dict(width=1440,height=900))
    p.goto(Path('index.html').resolve().as_uri())
    assert p.locator('#list button').count()==3
    p.screenshot(path='../1.png')
    p.locator('#list button').first.click()
    assert p.evaluate("src.value.substring(src.selectionStart,src.selectionEnd)").strip()=='/bin/collector &'
    p.screenshot(path='../2.png')
    p.click('#fix')
    assert p.locator('#list p').count()==3
    p.screenshot(path='../3.png')
    with p.expect_download() as d: p.click('#report')
    import json
    assert json.loads(d.value.path().read_text())['issues']==[]
    p.evaluate("load(corrected.replace('dashboard &','logger &'))")
    assert p.locator('#list button').count()==1
    p.screenshot(path='../4.png')
    p.evaluate("load(corrected.replace('}', ''))")
    assert 'Unclosed' in p.inner_text('#list')
    b.close()
