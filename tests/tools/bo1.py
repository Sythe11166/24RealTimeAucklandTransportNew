"""Bo1 matches on the Valorant card: anything in VLR's live list is Live (its header score is the running score; rounds when known), a result is Final (the map's rounds, or 1-0 when VLR
gives no rounds) and the wide view. Screenshots to $OUT/bo1_*.png; prints what each card says."""
import os,asyncio,json,datetime
HERE=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(HERE,'clip.py')).read().split('async def main')[0])
from playwright.async_api import async_playwright
M={"id":"799375","a":"LOUD","b":"ENVY","sa":"1","sb":"0","ev":"Red Bull Home Ground 2026","ph":"Main Event–Quarterfinals","ts":None,"url":"x","mp":[],"bo":"1","vt":[["x","ENVY","Abyss"],["x","LOUD","Bind"],["d","","Summit"]]}
XR={"id":"799375","a":"LOUD","b":"ENVY","sa":"13","sb":"9","ev":"Red Bull Home Ground 2026","ph":"Main Event–Quarterfinals","ts":1797112800000,"url":"x"}
CASES=[('result_no_detail',XR),('live_header_only',M),('won_rounds',dict(M,mp=[{"n":"Summit","a":13,"b":9,"st":"d"}])),('live',dict(M,sa="0",sb="0",mp=[{"n":"Summit","a":7,"b":5,"st":"l"}],rd=[['a']]*7+[['b']]*5))]
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();errs=[]
    async def h(r):
      u=r.request.url
      if u.startswith('https://ipad.test/'):
        pth=ROOT+FX(u.split('https://ipad.test/')[1].split('?')[0]);return await (r.fulfill(path=pth) if os.path.exists(pth) else r.fulfill(status=404,body=''))
      await r.abort()
    pg=await b.new_page(service_workers='block',viewport={'width':1366,'height':1024},device_scale_factor=1);pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.route('**/*',h);await pg.add_init_script("localStorage.setItem('away','0');localStorage.setItem('dimOn','')");await pg.goto('https://ipad.test/index.html');await pg.wait_for_timeout(3500);await pg.evaluate(SETUP);await pg.wait_for_timeout(500)
    bad=[];WANT={'result_no_detail':(['LIVE','13 9'],['Final','13 9']),'live_header_only':(['LIVE','1 0'],['Final','1 0']),'won_rounds':(['LIVE','13 9','Summit'],['Final','13 9','Summit']),'live':(['ROUND 13','7 5','Summit'],['7 5','Summit'])}
    for n,m in CASES:
      txt=await pg.evaluate("m=>{const box=document.querySelector('#vgb');box.innerHTML=nvLive(m);return box.innerText.replace(/\\s+/g,' ')}",m)
      print(n,'| card:',txt);await pg.locator('#vg').screenshot(path=OUT+f'/bo1_{n}.png')
      r=await pg.evaluate("m=>nvResult(m).replace(/<[^>]+>/g,' ').replace(/\\s+/g,' ')",m);print('   result:',r[:120])
      bad+=[n+' card lacks '+x for x in WANT[n][0] if x not in txt]+[n+' result lacks '+x for x in WANT[n][1] if x not in r]
    print('errors',errs);print('bo1 ok' if not bad and not errs else 'bo1 FAILED '+str(bad))
    await b.close()
asyncio.run(main())
