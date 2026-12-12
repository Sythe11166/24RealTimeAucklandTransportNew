"""Security check: the page runs under its Content-Security-Policy with no violations (mocked AT, weather, news, Settings, phone remote QR, night and away screens)."""
import os,asyncio,json,types
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.abspath(__file__))
src=open(os.path.join(H,'atmock.py')).read().split('async def main')[0];AT=types.ModuleType('atm');AT.__dict__['__file__']=os.path.join(H,'atmock.py');exec(src,AT.__dict__)
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();V=[]
    for page in ['index.html','remote.html#t=tdbtest&k=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA']:
      pg=await b.new_page(service_workers='block',viewport={'width':1366,'height':1024})
      await pg.add_init_script("document.addEventListener('securitypolicyviolation',e=>{(window.__csp=window.__csp||[]).push(e.violatedDirective+' '+e.blockedURI)})")
      async def route(r):
        u=r.request.url
        if 'rss2json' in u: return await r.fulfill(body=json.dumps({'status':'ok','items':[]}),content_type='application/json',headers={'access-control-allow-origin':'*'})
        if 'open-meteo' in u: return await r.fulfill(body=open(os.path.join(H,'wx.json')).read() if os.path.exists(os.path.join(H,'wx.json')) else '{}',content_type='application/json',headers={'access-control-allow-origin':'*'})
        if 'ntfy.sh' in u: return await r.fulfill(body='',status=200,headers={'access-control-allow-origin':'*'})
        return await AT.route(r)
      await pg.route('**/*',route);await pg.goto('https://ipad.test/'+page)
      if page=='index.html':
        await pg.evaluate("()=>{localStorage.setItem('at','x');localStorage.setItem('stop','1234');localStorage.setItem('dimOn','')}");await pg.reload();await pg.wait_for_timeout(8000)
        await pg.evaluate("()=>{try{openSet('remote')}catch(e){try{openSet()}catch(e){}}try{rmLink();rmQR()}catch(e){}}");await pg.wait_for_timeout(2500)
        await pg.evaluate("()=>{try{closeSet()}catch(e){};setDim(true)}");await pg.wait_for_timeout(1500)
        await pg.evaluate("()=>{setDim(false);$('nite').classList.add('away');setDim(true)}");await pg.wait_for_timeout(1500)
        q=await pg.evaluate("()=>!!window.QRCode")
        print('QR library loaded',q)
      else: await pg.wait_for_timeout(3000)
      v=await pg.evaluate("()=>window.__csp||[]");V+=[page.split('#')[0]+': '+x for x in v];await pg.close()
    await b.close();print('csp violations',len(V),V[:10])
asyncio.run(main())
