"""Local onboarding checks for the exported portfolio. No remote services."""
from playwright.sync_api import sync_playwright, expect
from verify_redesign import ROOT, ROUTES, server


def exercise(engine, width, base):
    local = ROOT/".browsers"/"webkit-2336"/"Playwright.exe"
    options = {"executable_path":str(local)} if engine.name=="webkit" and local.exists() else {}
    with engine.launch(headless=True, **options) as browser:
        phone = width < 600
        p = browser.new_page(viewport={"width":width,"height":850}, is_mobile=phone,
                             has_touch=phone, reduced_motion="reduce", service_workers="block")
        errors = []
        p.on("pageerror",lambda e: errors.append(str(e)))
        p.set_default_timeout(5500)
        def press(name):
            target=p.get_by_role("button",name=name,exact=True)
            target.tap() if phone else target.click()
        for route in ROUTES:
            p.goto(base+(route+"/" if route else ""), wait_until="load")
            p.wait_for_function("document.querySelector('.ob-head') && document.readyState==='complete'")
            p.wait_for_timeout(240)
            press("View guide")
            dialog=p.locator(".ob-help")
            expect(dialog).to_be_visible()
            dialog.locator("summary").first.click()
            expect(dialog.locator("details p").first).to_be_visible()
            assert dialog.evaluate("d=>d.scrollWidth<=d.clientWidth+1"),route
            if route=="tutorial":
                press("Close")
            else:
                press("Show me around")
                dock=p.locator(".ob-coach")
                for i in range(4):
                    expect(dock).to_contain_text(f"Step {i+1} of")
                    target=p.locator("main [data-highlight]")
                    expect(target).to_have_count(1)
                    expect(target).to_be_visible()
                    p.wait_for_timeout(120)
                    assert target.evaluate("""el=>{
                      const r=el.getBoundingClientRect();
                      return r.top>=document.querySelector('.ob-head').getBoundingClientRect().bottom-1 &&
                        r.bottom<=document.querySelector('.ob-coach').getBoundingClientRect().top+1;
                    }"""), (route, i, target.bounding_box(), dock.bounding_box())
                    if dock.get_by_text("Done",exact=True).count():
                        press("Done")
                        break
                    dock.get_by_text("Next →",exact=True).click()
                expect(target).to_have_count(0)
            assert p.evaluate("document.documentElement.scrollWidth<=innerWidth+1"),route
        print(engine.name,width,"all nine guides and glossary checks passed")
        if phone:
            press("Menu")
            p.locator('.ob-menu a[href="/orbit/architecture/"]').tap()
        else:
            p.locator('.ob-more summary').click()
            p.locator('.ob-more a[href="/orbit/architecture/"]').click()
        expect(p.locator(".ob-track")).to_be_visible()
        p.locator('.ob-track button').nth(2).click()
        expect(p.locator(".ob-explain")).to_contain_text("4.00 V")
        press("Scale experiment")
        p.locator('.ob-track button').nth(3).click()
        expect(p.locator(".ob-explain")).to_contain_text("PostgreSQL")
        press("View guide")
        press("Technical")
        press("Close")
        p.goto(base+"signals/")
        expect(p.locator(".ob-tip").first).to_be_hidden()
        p.locator('.ob-brief button').last.click()
        expect(p.locator(".ob-peak")).to_contain_text("38 Hz")
        press("View guide")
        press("Guided")
        press("Close")
        expect(p.locator(".ob-tip").first).to_contain_text("128 − 90 = 38")
        p.goto(base+"mission/#air/1/11")
        expect(p.locator(".ob-transport .ob-brief p")).to_be_visible()
        p.locator(".ob-truth summary").click()
        expect(p.locator(".ob-truth")).to_contain_text("3.10 V")
        press("View Air 02")
        expect(p.locator(".ob-truth")).to_have_count(0)
        p.goto(base+"tutorial/")
        expect(p.locator(".ob-guide")).to_be_visible()
        guide=p.locator(".ob-guide")
        next_step=guide.get_by_role("button",name="Next →",exact=True)
        p.clock.install()
        for number, clue in enumerate(["Fresh readings","Compare the two aircraft","Delivery during the outage",
                                      "Clock synchronization","Recovery check"],1):
            p.clock.fast_forward(30000)
            expect(guide).to_have_attribute("data-step",str(number))
            expect(guide.locator(".ob-spotlight")).to_contain_text(clue)
            expect(p.locator(".ob-kv [data-cue=true]").first).to_be_visible()
            if number==2:
                press("Voltage")
                expect(next_step).to_be_disabled()
                press("Packet age")
                expect(next_step).to_be_enabled()
                p.clock.fast_forward(30000)
                expect(guide).to_have_attribute("data-step","2")
            if number<5:
                next_step.click()
        press("Back")
        expect(guide).to_have_attribute("data-step","4")
        next_step.click()
        press("Restart tour")
        expect(guide).to_have_attribute("data-step","1")
        assert not errors,errors
        print(engine.name,width,"navigation, data paths, preferences, signal alias, truth and self-paced highlights passed")


if __name__=="__main__":
    with server() as base, sync_playwright() as pw:
        for engine,width in [(pw.chromium,1440),(pw.webkit,390),(pw.chromium,320)]:
            exercise(engine,width,base)
