"""Render tools/og.html to the 1200x630 social card og.png (headless Chrome, needs websockets).

usage: python og_shot.py <url of tools/og.html> <out.png>    (set CHROME to override the browser path)
"""
import asyncio, base64, json, os, subprocess, time, urllib.request, sys
import websockets
CHROME = os.environ.get("CHROME") or os.path.expanduser("~/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome")
async def main(url, out, port=9336):
    proc = subprocess.Popen([CHROME, "--headless=new", "--no-sandbox", "--disable-gpu", f"--remote-debugging-port={port}",
                             f"--user-data-dir=/tmp/blog_chrome_profile_{port}", "--hide-scrollbars", "about:blank"],
                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        for _ in range(60):
            try:
                tabs = json.loads(urllib.request.urlopen(f"http://127.0.0.1:{port}/json").read()); break
            except Exception: time.sleep(0.25)
        page = [t for t in tabs if t["type"] == "page"][0]
        async with websockets.connect(page["webSocketDebuggerUrl"], max_size=2**27) as ws:
            n = 0
            async def call(m, **p):
                nonlocal n; n += 1; my = n
                await ws.send(json.dumps({"id": my, "method": m, "params": p}))
                while True:
                    r = json.loads(await ws.recv())
                    if r.get("id") == my: return r.get("result", {})
            await call("Emulation.setDeviceMetricsOverride", width=1200, height=630, deviceScaleFactor=1, mobile=False)
            await call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": "light"}])
            await call("Page.navigate", url=url); await asyncio.sleep(2.5)
            shot = await call("Page.captureScreenshot", format="png", clip={"x":0,"y":0,"width":1200,"height":630,"scale":1})
            open(out, "wb").write(base64.b64decode(shot["data"])); print("wrote", out)
    finally:
        proc.terminate()
asyncio.run(main(sys.argv[1], sys.argv[2]))
