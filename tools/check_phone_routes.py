"""Exercise one-time pairing and every clean route on fresh mobile contexts."""
import sys,threading
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
from verify_redesign import ROUTES, ROOT
sys.path.insert(0,str(ROOT))
from phone_preview import make_server

def run(engine):
    with make_server("127.0.0.1",4193) as server:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        base="http://"+server.authority
        local=ROOT/'.browsers/webkit-2336/Playwright.exe'
        b=engine.launch(headless=True,**({'executable_path':str(local)} if engine.name=='webkit' and local.exists() else {}))
        try:
            p=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,reduced_motion='reduce',service_workers='block')
            errors=[]
            p.on('pageerror',lambda e:errors.append(str(e)))
            assert p.goto(base+server.invite).ok
            expect(p.locator('#orbit + #draftanime a')).to_have_attribute('href','https://www.draftanime.com/')
            expect(p.get_by_text("Most recent project",exact=True)).to_be_visible()
            for route in ROUTES:
                url=base+'/orbit/'+(route+'/' if route else '')
                assert p.goto(url).ok,route
                expect(p.locator('main').first).to_be_visible()
                if not route:
                    expect(p.locator('.ob-chapter button').first).to_be_enabled()
                    p.locator('.ob-menu-open').tap()
                    expect(p.get_by_role('dialog',name="Menu")).to_be_visible()
                    p.keyboard.press('Escape')
                elif route in ('tutorial','mission'):
                    expect(p.locator('.ob-kv').first).to_be_attached()
                elif route=='experiments':
                    expect(p.locator('#evidence a').first).to_be_attached()
                elif route=='fleet':
                    p.get_by_label('Search device ID').fill('00001')
                    expect(p.get_by_role('checkbox')).to_have_count(1)
                p.evaluate('document.fonts.ready')
                assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),route
            assert not errors,errors
            print(engine.name,len(ROUTES),'routes passed without service worker',flush=True)
        finally:
            b.close()
            server.shutdown()

if __name__=='__main__':
    with sync_playwright() as pw:
        for engine in (pw.chromium,pw.webkit):
            run(engine)
