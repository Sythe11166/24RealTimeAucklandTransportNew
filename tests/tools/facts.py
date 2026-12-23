"""Is what it says true? (24 Dec 2026, after planting bugs showed most checks only looked at the layout.) Known answers go in through the real
code (weather, buses, share prices, holidays, keys) and the words on the cards are compared with them. Must print `facts ok`."""
import os,sys,asyncio,json,copy
HERE=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(HERE,'clip.py')).read().split('async def main')[0]);sys.path.insert(0,HERE)
import wxmock,datetime as D
from playwright.async_api import async_playwright
NZ=D.timezone(D.timedelta(hours=13))
async def main():
  bad=[];n=0
  def want(name,got,exp):
    nonlocal n;n+=1
    if got!=exp:bad.append(f'{name}: got {got!r}, wanted {exp!r}')
  async with async_playwright() as p:
    b=await p.chromium.launch();S={'wx':wxmock.mock(),'at':200,'fh':200}
    async def h(r):
      u=r.request.url;H={'access-control-allow-origin':'*'}
      if u.startswith('https://ipad.test/'):
        q=ROOT+FX(u.split('https://ipad.test/')[1].split('?')[0] or 'index.html');return await (r.fulfill(path=q) if os.path.exists(q) else r.fulfill(status=404,body=''))
      if 'api.open-meteo.com' in u:return await r.fulfill(json=S['wx'],headers=H)
      if 'finnhub.io' in u:
        up='symbol=VOO' in u;return await r.fulfill(status=S['fh'],json={'c':601.25 if up else 70.5,'d':3.1 if up else -.42,'dp':.52 if up else -.59,'pc':598.15 if up else 70.92,'h':602,'l':597,'o':598},headers=H)
      if 'api.at.govt.nz' in u:return await r.fulfill(status=S['at'],json={'data':[]},headers=H)
      await r.abort()
    pg=await b.new_page(service_workers='block',viewport={'width':1188,'height':863});await pg.clock.install(time=D.datetime(2026,12,11,14,0,tzinfo=NZ));await pg.route('**/*',h)
    await pg.add_init_script("for(const [k,v] of Object.entries({dimOn:'',away:'0',at:'x',fh:'x',stop:'1234',routes:'24R,24B',walk:'4'}))if(localStorage.getItem(k)==null)localStorage.setItem(k,v)")
    await pg.goto('https://ipad.test/index.html');await pg.clock.run_for(6000);js=pg.evaluate
    # weather: today's and tomorrow's highs and lows, the temperature now, tomorrow's rain hour
    want('weather today',await js("()=>[IS.W.t,IS.W.hi,IS.W.lo,IS.W.lab]"),[21,23,15,await js("()=>LAB.part")])
    want('weather tomorrow',await js("()=>[IS.W.tm.hi,IS.W.tm.lo,IS.W.tm.txt]"),[20,14,'Rain from 6am'])
    want('temperature on the card',await js("()=>/\\b21\\b/.test($('wx').innerText.replace(/°/g,' '))"),True)
    for nm,ch,e in [('calm',{},'part'),('drizzle code, nothing falling',{'weather_code':51,'cloud_cover':50,'precipitation':0},'part'),('drizzle falling',{'weather_code':51,'precipitation':.3},'rain'),('real rain',{'weather_code':63},'rain'),('thunder',{'weather_code':95},'storm')]:
      want('sky: '+nm,await js("([c,m])=>kindNow(c,m)",[{**S['wx']['current'],**ch},{'precipitation':[0,0,0,0]}]),e)
    want('drizzle due within the hour',await js("()=>kindNow({weather_code:51,precipitation:0,cloud_cover:50},{precipitation:[0,.1,.2,0]})"),'rain')
    want('windy at 30 or gusts of 50',await js("()=>[[29,49],[30,0],[5,50]].map(x=>windy({wind_speed_10m:x[0],wind_gusts_10m:x[1]}))"),[False,True,True])
    want('drying: wet, humid and still are each worse',await js("()=>{const g={p:5,hu:55,w:18,cc:30},s=o=>washScore({...g,...o});return [s({})>=75,s({p:70})<s({})-40,s({hu:90})<s({})-20,s({w:3})<s({})]}"),[True]*4)
    # share prices: the right way up
    want('share prices',await js("()=>[...document.querySelectorAll('#tsk .sk')].map(e=>[e.dataset.d,e.querySelector('.skp').textContent,e.querySelector('.skc').textContent.replace(/\\s+/g,' ')])"),[['up','$601.25','+$3.10▲ 0.52%'],['dn','$70.50','−$0.42▼ 0.59%']])
    # buses: the one you can still walk to, and how late it is
    want('leave now: the bus you can still catch',await js("()=>{stopPos={id:'H',name:'Test Street',code:'1234'};IS.busAll=[{route:'24R',mins:2,live:1},{route:'24B',mins:11,live:1}];tlLeave();const t=$('tlv').innerText;return [($('tlv').querySelector('.lvb')||{}).textContent,/24B/.test(t),/24R/.test(t)]}"),['7min',True,False])
    want('leave now: go',await js("()=>{IS.busAll=[{route:'24R',mins:4,live:1}];tlLeave();return $('tlv').querySelector('.lvb').textContent}"),'Go')
    want('leave now: too late',await js("()=>{IS.busAll=[{route:'24R',mins:2,live:1}];tlLeave();return $('tlv').innerText.replace(/\\s+/g,' ').toLowerCase()}"),'— too late for 24r in 2 min')
    want('bus delay: at your stop, before it, passed, cancelled',await js("""()=>{const T={trip:'t',seq:10,at:1e9+Date.now()/1000},ts=Date.now()/1000,L=U=>liveFor(T,{t:{ts,U,delay:null}});
      return [L([{seq:10,dep:1,time:T.at+180}]).d,L([{seq:4,delay:120},{seq:7,delay:240}]).d,L([{seq:12,delay:0}]).gone,liveFor(T,{t:{cx:1,U:[]}}).cx,liveFor(T,{t:{ts:ts-1000,U:[{seq:7,delay:60}]}})]}"""),[180,240,1,1,None])
    # days: a holiday is a home day; a weekday isn't
    for t,e in (('2026-12-25',True),('2026-12-24',False),('2027-02-08',True),('2027-02-09',False)):
      await pg.clock.set_fixed_time(D.datetime.fromisoformat(t+'T10:00:00').replace(tzinfo=NZ));want('home day '+t,await js("()=>homeDay()"),e)
    await pg.clock.set_fixed_time(D.datetime(2026,12,11,14,20,tzinfo=NZ))
    # a refused key is noted and forgotten again when it works; a busy server isn't a refused key
    for st,e in ((500,False),(429,False),(401,True),(200,False),(403,True),(200,False)):
      S['at']=S['fh']=st;await js("async()=>{await at('/x?y').catch(()=>{});await stocks(true)}");want(f'keys after {st}',await js("()=>[!!CARE.m.at,!!CARE.m.fh]"),[e,e])
    want('no errors',await js("()=>ERRS.map(e=>e.w+': '+e.m)"),[]);await b.close()
  print('facts ok' if not bad else 'facts FAILED %d of %d\n'%(len(bad),n)+'\n'.join(bad))
asyncio.run(main())
