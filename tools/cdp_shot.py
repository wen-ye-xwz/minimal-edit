"""Headless-Chrome QA for the project page: console errors + per-element screenshots.

usage: python cdp_shot.py <url> <outdir> [--dark] [--mobile] [--ids id1,id2,...] [--full]
       [--click id:index ...] [--eval js]

Needs websockets; set CHROME to override the browser path.
"""
import asyncio, base64, json, os, subprocess, sys, time, argparse, urllib.request

import websockets

CHROME = os.environ.get("CHROME") or os.path.expanduser("~/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome")


async def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("url"); ap.add_argument("out")
    ap.add_argument("--dark", action="store_true"); ap.add_argument("--mobile", action="store_true")
    ap.add_argument("--ids", default=""); ap.add_argument("--full", action="store_true")
    ap.add_argument("--port", type=int, default=9333)
    ap.add_argument("--eval", action="append", default=[])
    ap.add_argument("--wait", type=float, default=2.5)
    ap.add_argument("--step", action="append", default=[], help="js|||element_id|||name")
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    prof = f"/tmp/blog_chrome_profile_{a.port}"
    proc = subprocess.Popen([CHROME, "--headless=new", "--no-sandbox", "--disable-gpu",
                             f"--remote-debugging-port={a.port}", f"--user-data-dir={prof}",
                             "--window-size=1280,900", "--hide-scrollbars", "about:blank"],
                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        for _ in range(60):
            try:
                tabs = json.loads(urllib.request.urlopen(f"http://127.0.0.1:{a.port}/json").read())
                page = [t for t in tabs if t["type"] == "page"][0]
                break
            except Exception:
                time.sleep(0.25)
        async with websockets.connect(page["webSocketDebuggerUrl"], max_size=2**28) as ws:
            mid = 0
            logs = []

            async def call(method, **params):
                nonlocal mid
                mid += 1
                my = mid
                await ws.send(json.dumps({"id": my, "method": method, "params": params}))
                while True:
                    msg = json.loads(await ws.recv())
                    if msg.get("id") == my:
                        if "error" in msg:
                            raise RuntimeError(f"{method}: {msg['error']}")
                        return msg.get("result", {})
                    m = msg.get("method")
                    if m == "Runtime.consoleAPICalled":
                        p = msg["params"]
                        logs.append(f"console.{p['type']}: " + " ".join(
                            str(x.get("value", x.get("description", ""))) for x in p["args"]))
                    elif m == "Runtime.exceptionThrown":
                        d = msg["params"]["exceptionDetails"]
                        logs.append("EXCEPTION: " + json.dumps(d.get("exception", {}).get("description", d.get("text")))
                                    + f" @ {d.get('url','')}:{d.get('lineNumber')}:{d.get('columnNumber')}")
                    elif m == "Log.entryAdded":
                        e = msg["params"]["entry"]
                        logs.append(f"log.{e['level']}: {e['text']} {e.get('url','')}")

            await call("Runtime.enable"); await call("Log.enable"); await call("Page.enable")
            if a.dark:
                await call("Emulation.setEmulatedMedia",
                           features=[{"name": "prefers-color-scheme", "value": "dark"}])
            if a.mobile:
                await call("Emulation.setDeviceMetricsOverride", width=390, height=844,
                           deviceScaleFactor=2, mobile=True)
            else:
                await call("Emulation.setDeviceMetricsOverride", width=1280, height=900,
                           deviceScaleFactor=1, mobile=False)
            await call("Page.navigate", url=a.url)
            await asyncio.sleep(2.0)
            # scroll through to trigger reveals and first-view animations
            h = (await call("Runtime.evaluate", expression="document.documentElement.scrollHeight",
                            returnByValue=True))["result"]["value"]
            y = 0
            while y < h:
                await call("Runtime.evaluate", expression=f"window.scrollTo(0,{y})")
                await asyncio.sleep(0.12)
                y += 500
            await asyncio.sleep(a.wait)
            for js in a.eval:
                r = await call("Runtime.evaluate", expression=js, returnByValue=True, awaitPromise=True)
                print("EVAL:", json.dumps(r.get("result", {}).get("value"))[:2000])
                await asyncio.sleep(0.8)
            info = (await call("Runtime.evaluate", expression="""(function(){
              var mj = window.MathJax && window.MathJax.startup ? 'mathjax-loaded' : 'mathjax-missing';
              var n = document.querySelectorAll('mjx-container').length;
              var err = document.querySelectorAll('mjx-merror').length;
              var unrev = [].slice.call(document.querySelectorAll('.rv')).filter(function(e){return !e.classList.contains('in');}).length;
              var tex = [].slice.call(document.querySelectorAll('p,figcaption,div.ans')).filter(function(e){return /\\\\\\(|\\\\\\[/.test(e.textContent) && !e.closest('.tex2jax_ignore');}).length;
              return {mj:mj, mjx:n, merror:err, unrevealed:unrev, rawTexBlocks:tex, height:document.documentElement.scrollHeight};
            })()""", returnByValue=True))["result"]["value"]
            print("INFO:", json.dumps(info))
            ids = [i for i in a.ids.split(",") if i]
            for i in ids:
                rect = (await call("Runtime.evaluate", expression=f"""(function(){{
                  var e=document.getElementById('{i}'); if(!e) return null;
                  e.scrollIntoView({{block:'start'}}); window.scrollBy(0,-20);
                  var r=e.getBoundingClientRect(); return {{x:r.left+scrollX,y:r.top+scrollY,w:r.width,h:r.height}};
                }})()""", returnByValue=True))["result"].get("value")
                if not rect:
                    print("missing id", i); continue
                await asyncio.sleep(0.9)
                pad = 10
                shot = await call("Page.captureScreenshot", format="png", captureBeyondViewport=True,
                                  clip={"x": max(0, rect["x"]-pad), "y": max(0, rect["y"]-pad),
                                        "width": rect["w"]+2*pad, "height": min(rect["h"]+2*pad, 4000), "scale": 1})
                fn = os.path.join(a.out, f"{i}.png")
                open(fn, "wb").write(base64.b64decode(shot["data"]))
                print("shot", fn, int(rect["w"]), int(rect["h"]))
            for st in a.step:
                js, eid, name = st.split("|||")
                if js.strip():
                    await call("Runtime.evaluate", expression=js, awaitPromise=True)
                await asyncio.sleep(1.3)
                rect = (await call("Runtime.evaluate", expression=f"""(function(){{
                  var e=document.getElementById('{eid}'); if(!e) return null;
                  e.scrollIntoView({{block:'start'}}); window.scrollBy(0,-20);
                  var r=e.getBoundingClientRect(); return {{x:r.left+scrollX,y:r.top+scrollY,w:r.width,h:r.height}};
                }})()""", returnByValue=True))["result"].get("value")
                await asyncio.sleep(0.8)
                shot = await call("Page.captureScreenshot", format="png", captureBeyondViewport=True,
                                  clip={"x": max(0, rect["x"]-10), "y": max(0, rect["y"]-10),
                                        "width": rect["w"]+20, "height": min(rect["h"]+20, 4000), "scale": 1})
                fn = os.path.join(a.out, f"{name}.png")
                open(fn, "wb").write(base64.b64decode(shot["data"]))
                print("step shot", fn, int(rect["w"]), int(rect["h"]))
            if a.full:
                shot = await call("Page.captureScreenshot", format="png", captureBeyondViewport=True)
                open(os.path.join(a.out, "full.png"), "wb").write(base64.b64decode(shot["data"]))
            await asyncio.sleep(0.3)
            # drain remaining events
            try:
                while True:
                    msg = json.loads(await asyncio.wait_for(ws.recv(), 0.3))
                    m = msg.get("method")
                    if m == "Runtime.exceptionThrown":
                        d = msg["params"]["exceptionDetails"]
                        logs.append("EXCEPTION: " + json.dumps(d.get("exception", {}).get("description", d.get("text"))))
                    elif m == "Runtime.consoleAPICalled":
                        p = msg["params"]
                        logs.append(f"console.{p['type']}: " + " ".join(str(x.get("value", "")) for x in p["args"]))
                    elif m == "Log.entryAdded":
                        e = msg["params"]["entry"]; logs.append(f"log.{e['level']}: {e['text']} {e.get('url','')}")
            except asyncio.TimeoutError:
                pass
            print("LOGS:", len(logs))
            for l in logs:
                print("  ", l[:600])
    finally:
        proc.terminate()
        try:
            proc.wait(5)
        except Exception:
            proc.kill()


asyncio.run(main())
