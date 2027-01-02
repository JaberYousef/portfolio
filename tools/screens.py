from verify_redesign import server
from playwright.sync_api import sync_playwright
from pathlib import Path
with server() as base,sync_playwright() as pw:
 b=pw.chromium.launch(headless=True)
 for w,h in [(390,844),(1440,900)]:
  p=b.new_page(viewport=dict(width=w,height=h),reduced_motion="reduce")
  p.goto(base+"autonomy/")
  p.wait_for_function("!!navigator.serviceWorker.controller")
  p.evaluate("document.fonts.ready")
  Path("screens").mkdir(exist_ok=True)
  p.screenshot(path=f"screens/flight-{w}.png",full_page=True)
  p.close()
 b.close()
