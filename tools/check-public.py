"""Anonymous read-only production check. No shared browser or operator state."""
import os
import difflib
import re
import time
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    context = browser.new_context(viewport={"width":390,"height":844},is_mobile=True,has_touch=True)
    page = context.new_page()
    errors=[]
    page.on("pageerror",lambda exc: (errors.append(str(exc)[:160]),print("Page error",str(exc)[:160])))
    page.on("response",lambda r: print("HTTP",r.status,urlsplit(r.url).path) if r.status>=400 else None)
    preview=os.environ.get("PREVIEW","")
    prefix="deploy-preview-"+str(int(preview))+"--" if preview else ""
    base="https://"+prefix+"yousefjaber.netlify.app/"
    # The host builds independently. Wait for directory URLs on the new deploy.
    for _ in range(24):
        probe=context.request.get(base+"orbit/",fail_on_status_code=False)
        if probe.ok and probe.url.endswith("/orbit/") and "Can you trust" in probe.text():
            break
        time.sleep(5)
    if preview:
        # Compare DOM structure only. Never log script values or credentials.
        def structure(url):
            body=context.request.get(url).text()
            tags=re.findall(r'<(?:!--[^>]*--|/?[a-zA-Z][^>]*)>',body)
            return [("comment" if tag.startswith("<!--") else tag.split(" ")[0].rstrip(">")) for tag in tags]
        public=structure("https://yousefjaber.netlify.app/orbit/")
        candidate=structure(base+"orbit/")
        print("DOM diff",list(difflib.unified_diff(candidate,public,n=5))[:90])
        url="https://yousefjaber.netlify.app/orbit/"
        raw=context.request.get(url).text()
        print("head structure",repr(raw[:245]))
        print("body structure",repr(raw[raw.index("<body"):raw.index("<body")+260]))
        for mode in ("original","head","body","spacing"):
            probe_ctx=browser.new_context(service_workers="block")
            tab=probe_ctx.new_page()
            issues=[]
            tab.on("pageerror",lambda e: issues.append(str(e)[:38]))
            def intercept(route):
                response=route.fetch()
                body=response.text()
                if mode=="head":
                    body=re.sub(r'(<head>.*?<meta[^>]*>)\s*<!--.*?-->\s*',r'\1',body,count=1,flags=re.S)
                if mode=="body":
                    body=re.sub(r'(<body[^>]*>)\s+',r'\1',body)
                if mode=="spacing":
                    body=re.sub(r'>\s+<','><',body)
                route.fulfill(response=response,body=body)
            tab.route(url,intercept)
            tab.goto(url)
            tab.wait_for_timeout(1800)
            print("Experiment",mode,issues)
            probe_ctx.close()
    home = page.goto(base)
    print("Home",home.status,page.url,page.title())
    assert home.ok and page.url.startswith("https://")
    origin = urlsplit(page.url).netloc
    page.get_by_role("link",name="Explore ORBIT").tap(timeout=15000)
    expect(page.locator("h1")).to_contain_text("Can you trust",timeout=15000)
    print("Overview",page.url)
    expect(page.locator("footer")).to_contain_text("Offline replay ready",timeout=20000)
    page.get_by_text("Take the guided tour",exact=False).tap()
    page.get_by_text("Corrupt a packet",exact=False).tap(timeout=15000)
    expect(page.locator(".ob-kv")).to_contain_text("4.00 V")
    print("Tutorial",page.url)
    page.get_by_role("button",name="Packet age",exact=True).tap()
    page.get_by_text("Investigate the outage",exact=False).tap()
    page.get_by_text("Restore contact",exact=False).tap()
    page.get_by_text("Check recovery",exact=False).tap()
    expect(page.locator(".ob-line").first).to_contain_text("120 / 120")
    page.get_by_role("link",name="Fleet",exact=True).tap()
    expect(page.get_by_text("10,000 matches")).to_be_visible()
    print("Inventory",page.url)
    context.set_offline(True)
    page.goto("https://"+origin+"/orbit/mission/")
    expect(page.locator(".ob-kv")).to_contain_text("4.00 V")
    print("Offline replay",page.url)
    assert not errors,errors
    browser.close()
