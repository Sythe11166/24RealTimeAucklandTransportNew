# Offline layer check: serves the repo on localhost, lets sw.js install, then reloads with the network off.
# Passes when the page still loads from the stored copy with no page errors. Run: python3 offline.py
import asyncio,os,subprocess,sys,time,json
from playwright.async_api import async_playwright
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..'));PORT=int(sys.argv[1]) if len(sys.argv)>1 else 8765
async def main():
  srv=subprocess.Popen([sys.executable,'-m','http.server',str(PORT),'--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
  try:
    async with async_playwright() as p:
      b=await p.chromium.launch();ctx=await b.new_context(viewport={'width':1112,'height':834});errs=[]
      pg=await ctx.new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
      await ctx.route(lambda u:not u.startswith(f'http://localhost:{PORT}'),lambda r:r.abort())
      await pg.goto(f'http://localhost:{PORT}/index.html');await pg.evaluate("()=>localStorage.setItem('at','x');localStorage.setItem('stop','1234')")
      await pg.reload();await pg.wait_for_timeout(9000)
      ctl=await pg.evaluate("()=>navigator.serviceWorker.ready.then(()=>!!navigator.serviceWorker.controller||'ready')")
      await pg.reload();await pg.wait_for_timeout(4000)   # controlled load: fills the cache
      ctl2=await pg.evaluate("()=>!!navigator.serviceWorker.controller")
      keys=await pg.evaluate("()=>caches.open('glanceos-v1').then(c=>c.keys()).then(k=>k.map(r=>new URL(r.url).pathname))")
      await ctx.set_offline(True);await pg.reload();await pg.wait_for_timeout(7000)
      st=await pg.evaluate("()=>({title:document.title,clock:!!document.getElementById('tm'),font:getComputedStyle(document.body).fontFamily.slice(0,7),css:getComputedStyle(document.documentElement).getPropertyValue('--sky-900').trim()})")
      await pg.evaluate("()=>openSet('diag')");await pg.wait_for_timeout(600)
      sysTxt=await pg.evaluate("()=>document.getElementById('stdg').innerText.split(/system/i)[1]?.split('\\n').slice(0,8).join(' | ')")
      print(json.dumps({'sw':ctl,'controlled':ctl2,'cached':sorted(keys),'offline':st,'system':sysTxt,'errors':errs},indent=1))
      await b.close()
  finally:srv.terminate()
asyncio.run(main())
