"""Nothing outlives its facts (31 Dec 2026, looking for the cause of the stuck music card elsewhere): a live match when the data stopped, a
disruption when AT stopped answering, the old stop's buses arriving after the stop was changed, the night screen's day after midnight, and a
US market that is shut. Must print `truth ok`"""
import os,asyncio,sys,datetime,json
HERE=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(HERE,'clip.py')).read().split('async def main')[0])
from playwright.async_api import async_playwright
NZ=datetime.timezone(datetime.timedelta(hours=13));bad=[]
def want(n,g,ok):
  print(('ok   ' if ok else 'BAD  ')+n,g,flush=True)
  if not ok:bad.append(n)
AT=r"""()=>{window.SLOW=0;window.DEAD=0;window.at=async u=>{const s=/stoptrips/.test(u)?SLOW:0;if(s)await new Promise(r=>setTimeout(r,s));
  if(/servicealerts/.test(u)){if(DEAD)throw new Error('AT returned 500');return{response:{entity:[{alert:{header_text:{translation:[{text:'Detour: Route 24B - Homestead Road closed'}]},active_period:[],informed_entity:[{route_id:'24B-202'}]}}]}}}
  if(/realtime/.test(u))return{response:{entity:[]}};let m=/stop_code\]=(\d+)/.exec(u);if(m)return{data:[{id:m[1]+'-1',attributes:{stop_id:m[1]+'-1',stop_name:'Stop '+m[1],stop_lat:-36.8,stop_lon:174.7}}]};
  m=/stops\/(\d+)-1\/stoptrips\?filter\[date\]=([\d-]+)&filter\[start_hour\]=(\d+)&filter\[hour_range\]=(\d+)/.exec(u);if(!m)return{data:[]};const D=[],h=+m[3],hr=+m[4],home=m[1]==='1234';
  for(let t=300;t<=1430;t+=home?10:14)if(t>=h*60&&t<(h+hr)*60)D.push({attributes:{trip_id:m[1]+'x'+t,trip_headsign:home?'Home bus':'Other bus',stop_sequence:3,route_id:'24B-202',departure_time:String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')+':00',service_date:m[2]}});return{data:D}}}"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    async def page(*t,at=False,ls={}):
      pg=await b.new_page(service_workers='block',viewport={'width':1188,'height':863})
      async def h(r):
        u=r.request.url
        if u.startswith('https://ipad.test/'):
          q=ROOT+FX(u.split('https://ipad.test/')[1].split('?')[0] or 'index.html');return await (r.fulfill(path=q) if os.path.exists(q) and 'valorant.json' not in u else r.fulfill(status=404,body=''))
        await r.abort()
      L={'dimOn':'','away':'0','netDay':'2099-01-01',**({'at':'x','stop':'1234','routes':'24B','netV':'2'} if at else {}),**ls}
      await pg.add_init_script("if(!localStorage.getItem('seed')){localStorage.setItem('seed','1');for(const [k,v] of Object.entries(%s))localStorage.setItem(k,v)}"%json.dumps(L))
      await pg.clock.install(time=datetime.datetime(*t,tzinfo=NZ));await pg.route('**/*',h);await pg.goto('https://ipad.test/index.html');await pg.wait_for_timeout(300)
      if at:await pg.evaluate(AT)
      async def go(s,step=1000):
        for _ in range(int(s*1000/step)):await pg.clock.run_for(step);await pg.wait_for_timeout(2)
      return pg,pg.evaluate,go
    # 1. a live match, then no more data
    pg,js,go=await page(2027,1,6,14,0);await go(5)
    await js("()=>{VAL.err='';VAL.upd=Date.now();VAL.liveAll=[{id:'9',a:'Sentinels',b:'G2',sa:'1',sb:'0',ev:'VCT',bo:3,ts:Date.now()-36e5,mp:[]}];valFilter();valRender()}");await go(3)
    want('live while the data is fresh',await js("()=>[VAL.liveAll.length,VAL.live.length]"),await js("()=>VAL.live.length")==1)
    await go(3*3600,60000);want('three hours without data: no longer live',await js("()=>[VAL.liveAll.length,VAL.live.length,RT.vg.items.map(x=>x.t).join()]"),await js("()=>VAL.liveAll.length+VAL.live.length")==0);await pg.close()
    # 2. a detour, then AT stops answering about alerts
    pg,js,go=await page(2027,1,6,14,0,at=True);await js("()=>{stopPos=null;buses()}");await go(20);n=await js("()=>(IS.alAll||[]).length");want('the detour is known',n,n==1)
    await js("()=>{DEAD=1}");await go(1200,20000);want('20 minutes of silence: still shown',await js("()=>netItems().length"),await js("()=>netItems().length")==1)
    await go(5400,20000);want('an hour and a half: not claimed any more',await js("()=>[netItems().length,(IS.alAll||[]).length]"),await js("()=>netItems().length")==0);await pg.close()
    # 3. the stop is changed while AT is still answering for the old one
    pg,js,go=await page(2027,1,6,14,0,at=True);await js("()=>{stopPos=null;buses()}");await go(20)
    await js("()=>{ST.rows=null;SLOW=4000;buses()}");await go(1);await js("()=>{loadSet();$('k4').value='5678';$('k5').value='24B';commit()}");await go(14)
    await js("()=>{SLOW=0;return buses()}");await go(3);want('only the new stop\'s buses',await js("()=>[...new Set(BUS.rows.map(r=>r.head))]"),await js("()=>BUS.rows.length>0&&BUS.rows.every(r=>r.head==='Other bus')"));await pg.close()
    pg,js,go=await page(2027,1,6,21,30,at=True);await js("()=>{stopPos=null;buses()}");await go(20)
    await js("()=>{NOW.tom=null;NOW.tomAt=0;SLOW=4000;nowTomorrow()}");await go(1);await js("()=>{loadSet();$('k4').value='5678';commit()}");await go(60);await js("()=>{SLOW=0;nowTomorrow()}");await go(20)
    want('and tomorrow\'s bus from the new stop',await js("()=>NOW.tom&&NOW.tom.b.head"),await js("()=>!NOW.tom||NOW.tom.b.head==='Other bus'"));await pg.close()
    # 4. the night screen is about the morning you are going to wake up to
    for t,day,lv in(((2027,1,14,22,30),'Tomorrow',True),((2027,1,15,0,30),'Today',True),((2027,1,15,3,0),'Today',True),((2027,1,16,3,0),'Today',False),((2027,1,18,4,45),'Today',True)):
      pg,js,go=await page(*t,at=True,ls={'dimOn':'22:00','dimOff':'05:30'});await js("()=>{stopPos=null;buses()}");await go(4)
      await js("()=>{IS.W={kind:'cloud',day:0,t:15,hi:22,lo:13,lab:'Cloudy',h:[],hx:[],dd:[],td:{d:dsNow(0),k:'rain',lo:13,hi:22,txt:'Rain from 9am'},tm:{d:dsNow(1),k:'sun',lo:11,hi:27,txt:'Sunny'}};NOW.tom=null;NOW.tomAt=0;nowTomorrow()}");await go(4);await js("()=>niteRender()")
      s=await js("()=>[$('nto').innerText.replace(/\\s+/g,' ').trim(),$('nlv').innerText.replace(/\\s+/g,' ').trim(),NOW.tom&&NOW.tom.d]");want('%s: %s'%(datetime.datetime(*t).strftime('%a %H:%M'),day),s,s[0].startswith(day) and (('22' in s[0]) if day=='Today' else ('27' in s[0])) and bool(s[1])==lv);await pg.close()
    # the card layout after midnight: a Friday or Saturday night leads into a morning without a bus, a Thursday night doesn't
    for t,off in(((2027,1,15,23,30),True),((2027,1,16,0,30),True),((2027,1,17,0,30),True),((2027,1,15,0,30),False),((2027,1,17,23,30),False)):
      pg,js,go=await page(*t,at=True);await go(3);g=await js("()=>[nowMoment(),nowNoBus(nowMoment())]");want('%s: bus %s'%(datetime.datetime(*t).strftime('%a %H:%M'),'away' if off else 'here'),g,g==['wind',off]);await pg.close()
    # "5 min ago" on a story is worked out when it is read, not when it was fetched
    pg,js,go=await page(2027,1,6,14,0);await js("()=>{window.S={t:'x',dt:Date.now()-5*6e4,ago:'5 min ago'}}");await go(1500,20000);g=await js("()=>nwWhen(S)");want('a story 30 minutes old',g,g=='30 min ago');await pg.close()
    # the day the clocks change: sunrise and sunset move with them, and follow the place the weather is for
    for t in((2027,4,3,23,50),(2027,9,25,23,50)):
      pg=await b.new_page(service_workers='block',viewport={'width':1188,'height':863});z=13 if t[1]==4 else 12
      await pg.add_init_script("localStorage.setItem('rld','%s')"%(datetime.date(*t[:3])+datetime.timedelta(1)))   # not the 4am reload: it would work the times out again by itself
      async def h2(r):
        q=ROOT+FX(r.request.url.split('https://ipad.test/')[1].split('?')[0] or 'index.html') if r.request.url.startswith('https://ipad.test/') else '';await (r.fulfill(path=q) if q and os.path.exists(q) else r.abort())
      await pg.clock.install(time=datetime.datetime(*t,tzinfo=datetime.timezone(datetime.timedelta(hours=z))));await pg.route('**/*',h2);await pg.goto('https://ipad.test/index.html');
      while not await pg.evaluate('!!(window.rotTick&&window.sunCalc&&window.stTestReport)'):await pg.wait_for_timeout(100)
      for _ in range(5*60):await pg.clock.run_for(60000)
      g=await pg.evaluate("()=>[SR,SS,...sunCalc()]");want('sun times after the clocks change in %s'%('April' if t[1]==4 else 'September'),g,g[:2]==g[2:]);await pg.close()
    # a feed that is turned away is named itself, not the whole loop; YouTube, whose videos last a week, only after a day
    pg,js,go=await page(2027,1,6,20,40);iso=lambda h:"new Date(Date.now()-%s*36e5).toISOString()"%h
    for n,t,res,ok,w in(('YouTube refused for 2 hours',.1,'videos',2,None),('YouTube refused for 25 hours',.1,'videos',25,'YouTube'),('Valorant failing for 2 hours',.1,'valorant',2,'Valorant'),('the loop stopped 2 hours ago',2,'videos',2,'Data loop'),('all well again',.1,'',0,None)):
      g=await js("async()=>{const F=window.fetch;window.fetch=async u=>({ok:true,json:async()=>({t:%s,res:{valorant:'ok',news:'ok',videos:'ok',brand:'ok',...(%s?{[%s]:'fail'}:{})},ok:{valorant:%s,news:%s,videos:%s,brand:%s},last:{}})});await sysBeat();window.fetch=F;return[SRC.loop.bad?SRC.loop.n:null,SRC.loop.n]}"%(iso(t),json.dumps(res),json.dumps(res),*[iso(ok if k==res else t) for k in('valorant','news','videos','brand')]))
      want(n,g,g[0]==w)
    await pg.close()
    # 5. Wall Street's own holidays (New York time; NYSE's published rule)
    pg,js,go=await page(2027,1,1,8,0)
    for t,o,say in(((2026,12,31,12,0),1,'closes'),((2027,1,1,12,0),0,''),((2027,1,18,12,0),0,''),((2027,3,26,12,0),0,''),((2027,7,5,12,0),0,''),((2026,7,3,12,0),0,''),((2027,11,25,12,0),0,''),((2027,11,26,12,0),1,'1h 0m'),((2027,11,26,14,0),0,''),((2027,12,24,12,0),0,''),((2028,1,3,12,0),1,''),((2027,12,31,12,0),1,''),((2027,1,4,12,0),1,'')):
      await js("ms=>{const D=Date;window.__D=window.__D||D;const N=class extends __D{constructor(...a){a.length?super(...a):super(ms)}static now(){return ms}};window.Date=N}",int(datetime.datetime(*t,tzinfo=datetime.timezone(datetime.timedelta(hours=-4 if 3<t[1]<11 or (t[1]==3 and t[2]>=14) else -5))).timestamp()*1000))
      g=await js("()=>{mkt();return[IS.mk.open?1:0,IS.mk.txt]}");want('New York %s'%datetime.datetime(*t).strftime('%a %d %b %Y %H:%M'),g,g[0]==o and say in g[1])
    await js("ms=>{window.Date=class extends __D{constructor(...a){a.length?super(...a):super(ms)}static now(){return ms}}}",int(datetime.datetime(2026,12,31,17,0,tzinfo=datetime.timezone(datetime.timedelta(hours=-5))).timestamp()*1000))
    g=await js("()=>{mkt();return IS.mk.txt}");want('Thursday evening before New Year: opens on Monday',g,g=='US market opens in 3d 16h 30m');await b.close()
  print('truth ok' if not bad else 'truth FAILED');sys.exit(bool(bad))
asyncio.run(main())
