"""Run with a Vite server active. Python Playwright and Chromium required."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROME"), args=["--enable-unsafe-swiftshader","--no-sandbox"])
    page = browser.new_page(viewport={"width":1280,"height":720},reduced_motion="reduce")
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("response",lambda r:errors.append(r.url) if r.status>=400 else None)
    page.goto(os.getenv("URL","http://localhost:5173"))
    page.wait_for_function("window.__d?.ready()",timeout=180000)
    page.evaluate("__d.pause()")
    keys=page.evaluate("__d.models()")
    assert sorted(keys)==["about","contact","expert","home","offer"]
    first = page.evaluate("__d.patrol()")
    page.evaluate("__d.adv(2,40,false)")
    second = page.evaluate("__d.patrol()")
    assert len(first) == len(second) == 2
    for before, after in zip(first, second):
        assert before[2] >= 4 and before[1] != after[1]
    ride = page.evaluate("__d.route('home','expert')")
    assert ride["v"] == "rover"
    assert ride['pts'][-1][0] > 190
    for start in keys:
        for end in keys:
            if start==end:continue
            for dest in (start,end):
                state=page.evaluate("""k=>{
                    if(__d.state().at!==k){
                        document.querySelector('#nav [data-k='+k+']').click()
                        __d.adv(40,200,false)
                    }
                    return __d.state()
                }""",dest)
                assert state["at"]==dest and not state["trip"],state
            print(start,end,"ok")
    assert not errors,errors
    browser.close()
