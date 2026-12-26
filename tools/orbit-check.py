"""Exercise the exported site with touch, keyboard, reconnect and offline navigation."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

BASE = "http://127.0.0.1:4173/orbit/"
Path("screens").mkdir(exist_ok=True)


def check(engine,width):
    browser = engine.launch()
    context = browser.new_context(viewport={"width":width,"height":900},has_touch=width<600,
                                  is_mobile=width<600,reduced_motion="reduce")
    page = context.new_page()
    errors = []
    external = []
    page.on("request",lambda request: external.append(request.url) if
            "/orbit" in page.url and request.url.startswith("http") and
            not request.url.startswith("http://127.0.0.1:4173/") else None)
    page.on("pageerror",lambda error: errors.append(str(error)))
    # Reproduce the whitespace around a comment injected only by production hosting.
    def insert_comment(route):
        response=route.fetch()
        html=response.text().replace('<meta charSet="utf-8"/>','<meta charSet="utf-8"/>\n<!-- host -->\n',1)
        assert "<!-- host -->" in html
        route.fulfill(response=response,body=html)
    page.route("http://127.0.0.1:4173/",insert_comment)
    page.goto("http://127.0.0.1:4173/")
    page.get_by_role("link",name="Explore ORBIT").click()
    page.wait_for_url(BASE)
    expect(page.locator("h1")).to_contain_text("Can you trust")
    expect(page.locator("footer")).to_contain_text("Offline replay ready",timeout=30000)
    for path in ("","tutorial","mission","fleet","signals","architecture","experiments","engineering"):
        page.goto(BASE+(path+"/" if path else ""))
        expect(page.locator("footer")).to_contain_text("Offline replay ready")
        if path=="tutorial":
            page.get_by_text("Corrupt a packet",exact=False).click()
            expect(page.locator(".ob-kv")).to_contain_text("4.00 V")
            page.get_by_role("button",name="Voltage",exact=True).click()
            expect(page.get_by_text("Investigate the outage",exact=False)).to_be_disabled()
            page.get_by_role("button",name="Packet age",exact=True).click()
            for label in ("Investigate the outage","Restore contact","Check recovery"):
                page.get_by_text(label,exact=False).click()
            expect(page.locator(".ob-line").first).to_contain_text("120 / 120")
        elif path=="mission":
            page.get_by_role("button",name="Outage",exact=True).click()
            expect(page.locator(".ob-kv")).to_contain_text("Worker retries1")
            page.get_by_role("button",name="Recovery",exact=True).click()
            expect(page.locator(".ob-line").first).to_contain_text("120 / 120")
        elif path=="fleet":
            expect(page.get_by_text("10,000 matches")).to_be_visible()
            page.get_by_label("Role",exact=True).select_option("operator")
            page.get_by_label("Search device ID").fill("00001")
            expect(page.get_by_role("checkbox")).to_have_count(1)
            page.get_by_role("checkbox").check()
            page.get_by_role("button",name="Schedule service").click()
            expect(page.locator(".ob-table")).to_contain_text("Scheduled")
            page.get_by_label("Organization").select_option("SOUTH")
            expect(page.locator(".ob-table")).to_contain_text("SOUTH-00001")
            expect(page.locator(".ob-table")).not_to_contain_text("Scheduled")
        elif path=="signals":
            page.get_by_label("Tone",exact=True).fill("90")
            expect(page.locator(".ob-panel")).to_contain_text("38 Hz")
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"),path
        assert page.locator("main h1, main h2").count()>0
        assert page.evaluate("!document.querySelector('input[type=password]')")
        if path=="experiments":
            for name,steps in [("Bit flip",1),("Clock gap",5),("Sensor bias",1),
                               ("Interrupted delivery",1),("Worker crash",1),("Compound outage",2)]:
                page.get_by_role("button",name=name,exact=True).click()
                page.get_by_role("button",name="Inject fault").click()
                for _ in range(steps):
                    page.locator("#faults button.primary").click()
                expect(page.locator("#faults button.primary")).to_have_text("Recovered")
        page.screenshot(path=f"screens/{engine.name}-{width}-{path or 'intro'}.png",full_page=True)
    if engine.name=="chromium":
        context.set_offline(True)
        page.goto(BASE+"mission/")
        expect(page.locator(".ob-kv")).to_contain_text("4.00 V")
    assert not errors,errors
    assert not external,external
    browser.close()


with sync_playwright() as pw:
    check(pw.chromium,1440)
    check(pw.webkit,390)
