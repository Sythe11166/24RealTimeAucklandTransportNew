"""A year on its own (24 Dec 2026): the page at the moments that break always-on software, in the real time zone. Every public holiday from
Christmas 2026 to January 2028, both clock changes minute by minute, midnight, New Year, a leap day, and an ordinary day each fortnight;
each at several times of day, through every card page. Then a year of failures: keys refused, Spotify's six-month sign-in, routes gone from the
timetable, storage full, the data loop stopped, no matches for months. Checks: no errors, no undefined/NaN/Invalid, right holidays, today and
tomorrow always one calendar day apart, and that the page says so when it needs its owner. Must print `year ok`. QUICK=1 for a short run."""
import os,sys,asyncio,json,datetime as D
from zoneinfo import ZoneInfo
HERE=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(HERE,'clip.py')).read().split('async def main')[0])
from playwright.async_api import async_playwright
NZ=ZoneInfo('Pacific/Auckland');U=D.timezone.utc
def T(s):return D.datetime.strptime(s,'%Y-%m-%d %H:%M').replace(tzinfo=NZ).astimezone(U)
# employment.govt.nz: observed public holidays, Auckland (worked out by hand from the rules, not from the page's code)
HOLS={'2026-12-25':'Christmas Day','2026-12-28':'Boxing Day','2027-01-01':"New Year's Day",'2027-01-04':"Day after New Year's Day",'2027-02-01':'Auckland Anniversary Day','2027-02-08':'Waitangi Day','2027-03-26':'Good Friday',
 '2027-03-29':'Easter Monday','2027-04-26':'Anzac Day','2027-06-07':"King's Birthday",'2027-06-25':'Matariki','2027-10-25':'Labour Day','2027-12-27':'Christmas Day','2027-12-28':'Boxing Day','2028-01-03':"New Year's Day",'2028-01-04':"Day after New Year's Day"}
WX="""()=>{const hx=[],t0=Date.now();for(let i=-2;i<40;i++){const d=new Date(t0+i*36e5),p=prt(F2,d);hx.push({d:F5.format(d),hr:+p.hour%24,p:i%9===0?70:5,k:i%9===0?'rain':'part',c:2,t:14+i%8,w:12,fl:13})}
 const dd=[];for(let k=0;k<6;k++)dd.push({d:dsAdd(F5.format(new Date()),k),p:10,hu:55,w:18,cc:20,hr:[9,10,11,12,13,14,15,16,17].map(h=>({hr:h,p:5,hu:55}))});
 IS.W={kind:'part',day:1,t:18,lab:'Partly cloudy',hi:21,lo:12,fl:17,hum:60,wind:12,dir:'SW',uv:4,uvMax:7,cc:40,h:[1,2,3,4,5,6].map(i=>({l:i+'pm',k:'part',d:1,t:15,p:5})),d:[1,2,3,4,5].map(i=>({n:'Tue',k:'part',hi:21,lo:13})),gmin:12,gsp:9,hx,dd,td:{d:dsNow(0),k:'part',hi:21,lo:12,pm:5,txt:'Partly cloudy'},tm:{d:dsNow(1),k:'part',hi:22,lo:13,pm:5,txt:'Partly cloudy'}}}"""
LOOK="""()=>{const bad=[],R=k=>RT[k]&&RT[k].items.length;tick();minuteChecks();dpApply();nowApply();tlAll();tmRender();valRender();
 for(const k of ['wx','nw','tmo','vg']){for(let i=0;i<R(k);i++){settle(k,1);RT[k].i=i;paint(k);settle(k,1)}}
 for(const c of ['tmo','vg','nw','wx','bus','ft','nite'])  {const t=($(c)||{}).innerText||'';const m=t.match(/.{0,24}(undefined|NaN|Invalid|\\[object|null|Infinity).{0,24}/);if(m)bad.push(c+': '+m[0].replace(/\\s+/g,' '))}
 const td=F5.format(new Date()),nx=nowTomDate(),want=nowMin()<330?td:dsAdd(td,1);if(nx!==want)bad.push('tomorrow is '+nx+', wanted '+want);
 for(let k=0;k<8;k++)if(netDs(k)!==dsAdd(td,k))bad.push('day +'+k+' is '+netDs(k));
 for(const h of [420,720,1380]){const b0=new Date(smDay0(dsAdd(td,1))+h*6e4);if(F5.format(b0)!==dsAdd(td,1)||nowMinAt(b0)!==h)bad.push('tomorrow '+h+' is '+F5.format(b0)+' '+nowMinAt(b0))}
 return {bad,errs:ERRS.map(e=>e.w+': '+e.m),items:RT.tmo.items.map(x=>x.t),mom:nowMoment(),hol:isHoliday(td)?holName(td):''}}"""
async def main():
  bad=[];pe=[]
  async with async_playwright() as p:
    b=await p.chromium.launch();quick=os.environ.get('QUICK')
    async def h(r):
      u=r.request.url
      if u.startswith('https://ipad.test/'):
        q=ROOT+FX(u.split('https://ipad.test/')[1].split('?')[0] or 'index.html');return await (r.fulfill(path=q) if os.path.exists(q) else r.fulfill(status=404,body=''))
      await r.abort()
    async def fresh(t,ls={}):
      ctx=await b.new_context(service_workers='block',viewport={'width':1188,'height':863},timezone_id='Pacific/Auckland');pg=await ctx.new_page();pg.on('pageerror',lambda e:pe.append(str(e)[:200]))
      await pg.clock.install(time=t);await pg.route('**/*',h);d={'at':'x','stop':'1234','routes':'24R,24B','walk':'4','binDay':'3','vfav':'Sentinels',**ls}
      await pg.add_init_script("for(const [k,v] of Object.entries(%s))if(localStorage.getItem(k)==null)localStorage.setItem(k,v)"%json.dumps(d))
      await pg.goto('https://ipad.test/index.html');await pg.clock.run_for(5000)
      await pg.evaluate("()=>{window.nowMinAt=d=>{const p=prt(F2,d);return (+p.hour%24)*60+ +p.minute}}");return pg
    pg=await fresh(T('2026-12-24 12:00'))
    # ---- the calendar itself
    got=await pg.evaluate("()=>{const o={};for(let d='2026-12-24';d<'2028-01-10';d=dsAdd(d,1))if(isHoliday(d))o[d]=holName(d);return o}")
    if got!=HOLS:bad.append('holidays: '+str({k:(got.get(k),HOLS.get(k)) for k in set(got)|set(HOLS) if got.get(k)!=HOLS.get(k)}))
    # ---- the year
    days=set()
    for x in HOLS:
      d=D.date.fromisoformat(x)
      for k in (-1,0,1):days.add(d+D.timedelta(days=k))
    d=D.date(2027,1,9)
    while d<D.date(2028,1,8):days.add(d);d+=D.timedelta(days=14 if not quick else 60)
    ts=[T(f'{x} {t}') for x in sorted(days) for t in (['00:20','07:05','11:30','16:50','19:40','23:35'] if not quick else ['07:05','23:35'])]
    ts+=[T('2028-02-29 09:00'),T('2028-02-28 23:59'),T('2026-12-31 23:59'),T('2027-01-01 00:01')]
    for day in ('2027-04-03','2027-04-04','2027-04-05','2027-09-25','2027-09-26','2027-09-27'):   # clock changes: every half hour, in real elapsed time
      t0=T(day+' 00:00');ts+=[t0+D.timedelta(minutes=30*k) for k in range(48 if not quick else 6)]
    seen={}
    for t in sorted(set(ts)):
      await pg.evaluate("d=>{LS.s('rld',d);ERRS.length=0}",t.astimezone(NZ).strftime('%Y-%m-%d'));await pg.clock.set_fixed_time(t);await pg.evaluate(WX);r=await pg.evaluate(LOOK);l=t.astimezone(NZ)
      for i in r['items']:seen[i]=seen.get(i,0)+1
      seen['@'+r['mom']]=seen.get('@'+r['mom'],0)+1
      x=r['bad']+[e for e in r['errs'] if 'fetch' not in e.lower() and 'updating' not in e.lower()]
      if x:bad.append(l.strftime('%a %d %b %Y %H:%M')+': '+'; '.join(x[:3]))
    print(len(set(ts)),'moments; seen',dict(sorted(seen.items())))
    if pe:bad.append('page errors '+str(pe[:3]))
    print('\n'.join('  '+x for x in bad[:25]) or '  the calendar year: nothing wrong')
    if os.environ.get('ONLY')=='year':return
    await pg.context.close();pe.clear()
    # ---- the clocks changing is said the evening before
    for t,w in (('2027-04-03 19:00','Clocks go back'),('2027-09-25 19:00','Clocks go forward'),('2027-04-10 19:00',None)):
      pg=await fresh(T(t));await pg.evaluate(WX);r=await pg.evaluate("()=>{const k=tomInfo();return k?k.L.map(x=>x.b):[]}")
      if (w is None)==any('Clocks' in x for x in r) or (w and not any(w in x for x in r)):bad.append(f'{t}: {r}, wanted {w}')
      await pg.context.close()
    # ---- bins in holiday weeks (Auckland Council: a day later on or after a public holiday that week, except the ones in glanceos.json)
    for bd,t,w in (('5','2026-12-24 19:00',None),('5','2026-12-25 19:00','late'),('5','2026-12-26 06:30','late'),('1','2026-12-27 19:00','tonight'),('3','2026-12-29 19:00','tonight'),
                   ('3','2027-02-02 19:00',None),('3','2027-02-03 19:00','late'),('3','2027-05-04 19:00','tonight'),('1','2027-10-24 19:00',None),('1','2027-10-25 19:00','late'),('4','2027-06-23 19:00','tonight')):
      pg=await fresh(T(t),{'binDay':bd,'binRecDate':'2026-12-02'});r=await pg.evaluate("async()=>{await sysCfg();const b=binInfo();return b?(b.late?'late':b.when):null}")
      if r!=w:bad.append(f'bins: day {bd}, {t}: {r}, wanted {w}')
      await pg.context.close()
    print('bins checked')
    # ---- a year of things that need the owner: said plainly, and gone once fixed
    async def care(t,js,ls={}):
      pg=await fresh(T(t),ls);await pg.evaluate(WX)
      if js:await pg.evaluate("()=>{"+js+"}")
      r=await pg.evaluate("()=>{const k=typeof careInfo==='function'?careInfo():'missing';tmRender();return {k,shown:RT.tmo.items.some(x=>x.t==='care')}}");await pg.context.close();return r
    day="864e5"
    for n,t,js,ls,want in [
      ('nothing wrong','2027-05-05 11:00','',{},None),
      ('Spotify: two weeks to go','2027-06-14 19:00','',{'spRt':'r','spId':'c','spSince':str(int(T('2026-12-28 12:00').timestamp()*1000))},'Spotify'),
      ('Spotify: three months in','2027-03-28 19:00','',{'spRt':'r','spId':'c','spSince':str(int(T('2026-12-28 12:00').timestamp()*1000))},None),
      ('Spotify: refused','2027-07-05 19:00',"LS.s('spGone','1')",{'spId':'c'},'Spotify'),
      ('bus key refused a day','2027-05-05 19:00',"careNote('at',1,Date.now()-26*36e5);careNote('at',1)",{},'Bus key'),
      ('bus key refused just now','2027-05-05 19:00',"careNote('at',1)",{},None),
      ('route gone two days','2027-05-05 19:00',"careNote('route:24B',1,Date.now()-50*36e5);careNote('route:24B',1)",{},'24B'),
      ('Google down a day','2027-05-05 19:00',"careNote('google',1,Date.now()-26*36e5);careNote('google',1)",{'gbu':'https://script.google.com/macros/s/AKfycbTESTtestTESTtestTESTtest1234/exec','gbk':'k'*32},'Google'),
      ('data loop stopped a day','2027-05-05 19:00',"careNote('loop',1,Date.now()-26*36e5);careNote('loop',1)",{},'GitHub'),
      ('storage full','2027-05-05 19:00',"careNote('store',1,Date.now()-26*36e5);careNote('store',1)",{},'iPad')]:
      r=await care(t,js,ls);k=r['k'];ok=(k is None and not r['shown']) if want is None else bool(k and k!='missing' and want in json.dumps(k) and r['shown'])
      print('ok ' if ok else 'BAD',n,json.dumps(k,ensure_ascii=False)[:150]);
      if not ok:bad.append('care: '+n+' '+str(r)[:160])
    # storage full: settings still save (caches make room)
    pg=await fresh(T('2027-05-05 11:00'));r=await pg.evaluate("()=>{KEEP.put('wx',{a:'x'.repeat(2e5)});let i=0;try{for(;;)localStorage.setItem('junk'+i++,'y'.repeat(5e4))}catch(e){}try{for(;;)localStorage.setItem('pad'+i++,'y'.repeat(500))}catch(e){}LS.s('walk','7'+'0'.repeat(900));return LS.g('walk','').length}")
    if r!=901:bad.append('storage full: a setting did not save')
    await pg.context.close()
    if pe:bad.append('page errors '+str(pe[:3]))
    await b.close()
  print('year ok' if not bad else 'year FAILED %d\n'%len(bad)+'\n'.join(bad[:40]))
asyncio.run(main())
