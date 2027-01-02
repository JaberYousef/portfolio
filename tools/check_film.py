"""Verify all scripted shots without requiring hardware acceleration on CI."""
from verify_redesign import server
from playwright.sync_api import sync_playwright

with server() as base, sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True, args=['--enable-gpu'])
    try:
        for kind,length in [('intro',10),('film',65)]:
            p=browser.new_page()
            errors=[]
            p.on('pageerror',lambda error:errors.append(str(error)))
            p.goto(base.replace('/orbit/','/intro/')+'?live&'+kind)
            p.wait_for_function("typeof Player !== 'undefined' && typeof Short !== 'undefined' && typeof Story !== 'undefined'")
            # Forced live mode pre-renders every shot even on software GPUs.
            # Budget per shot here. The embedded player still has a 28 s handoff test.
            shots=p.evaluate("(full) => (full ? Story : Short).SHOTS.length",kind=="film")
            p.wait_for_function("document.body.classList.contains('ready')",timeout=30000+shots*8000)
            assert p.evaluate("Player.mode")=="live", "WebGL did not initialize"
            count=p.evaluate("""duration=>{
                const cut = duration===10 ? Short : Story;
                if(cut.LENGTH!==duration) throw Error("Incorrect duration");
                for(const [start, span] of cut.SHOTS){
                    for(const fraction of [0,.1,.5,.9,.999]){
                        const [scene]=cut.pair(start+span*fraction);
                        if(!Number.isFinite(scene.t)) throw Error("Missing scene time");
                    }
                }
                return cut.SHOTS.length;
            }""",length)
            assert count>0 and not errors,errors
            print(kind,length,'seconds',count,'shots',flush=True)
            p.close()
    finally:
        browser.close()
