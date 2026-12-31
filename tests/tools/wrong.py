"""The "Something's wrong" report: taken when Settings opens, says what was showing and why, and never holds a key, a stop, an email or an event. Must print `wrong ok`"""
import os,asyncio,sys,datetime,json
HERE=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(HERE,'clip.py')).read().split('async def main')[0])
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();pg=await b.new_page(service_workers='block',viewport={'width':1188,'height':863});bad=[]
    async def h(r):
      u=r.request.url;q=ROOT+FX(u.split('https://ipad.test/')[1].split('?')[0] or 'index.html') if u.startswith('https://ipad.test/') else ''
      await (r.fulfill(path=q) if q and os.path.exists(q) else r.abort())
    S={'at':'ATKEY-secret1','fh':'finnhubsecret2','gbk':'bridgesecret3bridge','gbu':'https://script.google.com/macros/s/AKfycbTESTtestTESTtestTESTtest1234/exec','spRt':'spotifysecret4','stop':'7431','off':'8852','routes':'24B','away':'0','dimOn':''}
    await pg.add_init_script("for(const [k,v] of Object.entries(%s))localStorage.setItem(k,v)"%json.dumps(S))
    await pg.clock.install(time=datetime.datetime(2027,1,9,14,0,tzinfo=datetime.timezone(datetime.timedelta(hours=13))));await pg.route('**/*',h);await pg.goto('https://ipad.test/index.html')
    while not await pg.evaluate('!!(window.wrSnap&&window.openSet)'):await pg.wait_for_timeout(50)
    for _ in range(12):await pg.clock.run_for(1000);await pg.wait_for_timeout(5)
    await pg.evaluate("""()=>{window.C='';navigator.clipboard.writeText=async t=>{C=t};stopPos={id:'x',name:'Secret Street'};GB.at=Date.now();GB.cal=gbCal({ev:[{id:'e',t:'Private dentist',loc:'Hidden Road',s:Date.now()+6e5,e:Date.now()+9e5}]});GB.mail=gbMail({n:1,m:[{id:'m',f:'Mum Private',s:'Secret dinner',p:'peekaboo',t:Date.now()}]});D.x='stop 7431 Secret Street '+LS.g('at');tmRender()}""")
    await pg.clock.run_for(2000);was=await pg.evaluate("()=>RT.tmo.items[RT.tmo.i].t");await pg.evaluate("()=>openSet()");await pg.clock.run_for(30000);await pg.click('#wrgo');await pg.wait_for_timeout(50);t=await pg.evaluate('()=>C')
    if not all(x in t for x in ('On screen','Why','Last page changes','['+was+']','wx:','GlanceOS report')):bad.append('something missing')
    for x in ('secret','Secret','7431','8852','script.google','dentist','Hidden Road','Mum Private','peekaboo'):
      if x in t:bad.append('leaked '+x)
    if 'Copied' not in await pg.inner_text('#wrgo'):bad.append('no answer on the button')
    os.makedirs(os.environ.get('OUT','/tmp'),exist_ok=True);await pg.screenshot(path=os.environ.get('OUT','/tmp')+'/wrong.png')
    if os.environ.get('SHOW'):print(t[:1800])
    print('wrong ok' if not bad else 'wrong FAILED '+'; '.join(bad));await b.close();sys.exit(bool(bad))
asyncio.run(main())
