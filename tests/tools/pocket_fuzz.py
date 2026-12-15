"""Pocket VCT with the same broken valorant.json files as vfuzz.py: no page errors, no undefined/NaN on screen. Must print `pocket fuzz ok`."""
import os,asyncio,json,sys
HERE=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(HERE,'vfuzz.py')).read().split('BAD=')[0])
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();bad=[]
    for name,data,fav in CASES:
      body=data if isinstance(data,str) else json.dumps(data);errs=[]
      def mk(body):
        async def h(r):
          u=r.request.url
          if 'valorant.json' in u:return await r.fulfill(body=body,content_type='application/json')
          if u.startswith('https://ipad.test/'):
            q=u.split('https://ipad.test/')[1].split('?')[0];pth=ROOT+FX(q)
            return await (r.fulfill(path=pth) if os.path.exists(pth) else r.fulfill(status=404,body=''))
          if 'ntfy.sh' in u:return await r.fulfill(status=200,body='',content_type='text/plain')
          return await r.fulfill(status=404,body='')
        return h
      pg=await b.new_page(service_workers='block',viewport={'width':402,'height':874});pg.on('pageerror',lambda e:errs.append(str(e)[:150]))
      if fav:await pg.add_init_script(f"localStorage.setItem('p2:fav',{json.dumps(fav)})")
      await pg.route('**/*',mk(body));await pg.goto('https://ipad.test/remote.html',wait_until='domcontentloaded');await pg.wait_for_timeout(2500)
      try:
        await pg.evaluate("()=>{tab('vct');renderVct()}");await pg.wait_for_timeout(800)
      except Exception as e:errs.append('tab '+str(e)[:80])
      t=await pg.evaluate("()=>document.getElementById('p-vct').innerText")
      if name=='long_names':print('vct page says:',t.replace('\n',' ')[:160])
      for w in ['undefined','NaN','[object']:
        if w in t:bad.append(f'{name}: shows {w}')
      if errs:bad.append(f'{name}: {errs[:2]}')
      await pg.close()
    print('\n'.join(bad) or 'pocket fuzz ok')
asyncio.run(main())
