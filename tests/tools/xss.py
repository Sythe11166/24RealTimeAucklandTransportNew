"""Security check: every outside text (news feeds, Valorant data, videos, bus and weather replies) is poisoned with HTML/script payloads.
Passes when no payload runs and no injected element appears. Prints the number of hits (must be 0) and where they were found."""
import os as _os
ROOT=_os.path.abspath(_os.path.join(_os.path.dirname(__file__),'..','..'))+'/'
FX=lambda p:('tests/fixtures/'+p) if p.startswith('data/') and _os.path.exists(ROOT+'tests/fixtures/'+p) else p   # the data loop's files: test copies
OUT=_os.environ.get('OUT','/tmp/glance-shots');_os.makedirs(OUT,exist_ok=True)
import asyncio,os,json,re,types
from playwright.async_api import async_playwright
_HERE=os.path.dirname(os.path.abspath(__file__))
src=open(os.path.join(_HERE,'atmock.py')).read().split('async def main')[0]
AT=types.ModuleType('atm');AT.__dict__['__file__']=os.path.join(_HERE,'atmock.py');exec(src,AT.__dict__)

P='" data-xss="1" y="'+"' data-xss='1"+'<img src=x data-xss=1 onerror="window.__xss=(window.__xss||0)+1">'
def poison(o,k=''):
  if isinstance(o,dict): return {kk:poison(v,kk) for kk,v in o.items()}
  if isinstance(o,list): return [poison(v,k) for v in o]
  if isinstance(o,str) and not re.match(r'^(https?:|data:|/|\d|#)',o) and k not in ('id','i','u','img','logo','l','url','src','ts','d','dk'):
    return o+P
  return o

async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();hits={}
    for lab,w,h,ls in [('day',1366,1024,{}),('am',1366,1024,{'cmOn':'00:00','cmOff':'23:59'})]:
      pg=await b.new_page(service_workers='block',viewport={'width':w,'height':h})
      async def route(r):
        u=r.request.url
        if u.startswith('https://ipad.test/data/') and u.split('?')[0].endswith('.json'):
          pth=ROOT+FX(u.split('https://ipad.test/')[1].split('?')[0])
          if os.path.exists(pth): return await r.fulfill(body=json.dumps(poison(json.load(open(pth)))),content_type='application/json')
        if 'rss2json' in u:
          return await r.fulfill(body=json.dumps({'status':'ok','items':[{'title':'Headline '+P,'description':'<p>Body '+P+'</p><script>window.__xss=99</script>','link':'javascript:window.__xss=7','pubDate':'2026-12-12 01:00:00'}]*4}),content_type='application/json',headers={'access-control-allow-origin':'*'})
        if 'api.at.govt.nz' in u:
          j=AT.at_resp(u.split('api.at.govt.nz')[1]);return await r.fulfill(body=json.dumps(poison(j)),content_type='application/json',headers={'access-control-allow-origin':'*'})
        return await AT.route(r)
      await pg.route('**/*',route);await pg.goto('https://ipad.test/index.html')
      await pg.evaluate("o=>{localStorage.setItem('at','x');localStorage.setItem('stop','1234');localStorage.setItem('dimOn','');for(const k in o)localStorage.setItem(k,o[k])}",ls);await pg.reload();await pg.wait_for_timeout(12000)
      # walk through the cards' pages and the Valorant menu so more text renders
      await pg.evaluate("()=>{try{document.querySelectorAll('.dots i,.dots button').forEach(d=>d.click())}catch(e){}}");await pg.wait_for_timeout(1500)
      r=await pg.evaluate("()=>({shown:(document.body.innerText.match(/data-xss=1/g)||[]).length,run:window.__xss||0,els:[...document.querySelectorAll('[data-xss],script:not([src])')].map(e=>(e.closest('section,.tl,div[id]')||{}).id||e.tagName).slice(0,10),js:[...document.querySelectorAll('a[href^=\"javascript\"]')].length})")
      hits[lab]=r;await pg.screenshot(path=OUT+'/xss_'+lab+'.png');await pg.close()
    await b.close()
    n=sum(v['run']+len(v['els'])+v['js'] for v in hits.values());print('xss hits',n,hits)
asyncio.run(main())
