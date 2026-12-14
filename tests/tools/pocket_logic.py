"""Pocket's favourite-team rules (working agreement §5), checked with the browser deliberately in UTC so a wrong time zone shows.
Each case sets the clock and the Valorant data, then reads teamMatch() and the team card's text. Must print "pocket logic ok"."""
import asyncio,os,json,datetime as D
from playwright.async_api import async_playwright
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..'))+'/'
NZ=D.timezone(D.timedelta(hours=13))
T=lambda y,mo,d,h,mi=0:int(D.datetime(y,mo,d,h,mi,tzinfo=NZ).timestamp()*1000)
NOW=T(2026,12,14,9,0)   # Monday 9am in Auckland = Sunday 8pm UTC
S=lambda id,a,b,sa,sb,ts,et=None:dict(id=id,a=a,b=b,sa=sa,sb=sb,ts=ts,ev='VCT 2027: Americas Kickoff',ph='Playoffs–Upper Final',**({'et':et} if et else {}))
CASES=[
 # (name, data, expect kind, expect id, text that must appear, text that must not appear)
 ('yesterday is labelled yesterday, not today',dict(results=[S('r1','Sentinels','G2',2,1,T(2026,12,13,20),T(2026,12,13,22,30))]),'last','r1','Yesterday','Today'),
 ('00:30 NZ counts as today (11:30 UTC the day before)',dict(results=[S('r2','Sentinels','G2',2,0,T(2026,12,13,22),T(2026,12,14,0,30))]),'last','r2','Today','Yesterday'),
 ('two results today: the one that finished last',dict(results=[S('a','Sentinels','G2',2,1,T(2026,12,14,1),T(2026,12,14,3)),S('b','Sentinels','NRG',0,2,T(2026,12,14,4),T(2026,12,14,6))]),'last','b','Lost',None),
 ('finish time beats start time',dict(results=[S('long','Sentinels','G2',3,2,T(2026,12,14,1),T(2026,12,14,7)),S('short','Sentinels','NRG',2,0,T(2026,12,14,4),T(2026,12,14,5))]),'last','long','Won',None),
 ('live is live, never a result',dict(live=[S('l','Sentinels','G2',1,0,T(2026,12,14,8))],results=[S('r','Sentinels','NRG',2,0,T(2026,12,14,1),T(2026,12,14,3))]),'live','l','LIVE','Won'),
 ('a future match is next, never a result',dict(upcoming=[S('u','G2','Sentinels','','',T(2026,12,15,10))],results=[]),'next','u','Tomorrow · 10am','Won'),
 ('past its start but not live yet: starting soon',dict(upcoming=[S('d','Sentinels','G2','','',T(2026,12,14,8,40))]),'next','d','Starting soon','8:40'),
 ('a finished match left in upcoming is not next',dict(upcoming=[S('x','Sentinels','G2','','',T(2026,12,14,8,40))],results=[S('x','Sentinels','G2',2,0,T(2026,12,14,6),T(2026,12,14,8,50))]),'last','x','Won','Starting soon'),
 ('a result with no score is not shown as won or lost',dict(results=[S('n','Sentinels','G2','','',T(2026,12,14,1),T(2026,12,14,3))]),None,None,None,'Won'),
 ('nothing at all: empty state',dict(),None,None,'No Sentinels matches',None)]
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();ctx=await b.new_context(timezone_id='UTC',service_workers='block')
    await ctx.add_init_script("(()=>{let off=%d-Date.now();const R=Date;class F extends R{constructor(...a){a.length?super(...a):super(R.now()+off)}static now(){return R.now()+off}};window.Date=F})();"%NOW)
    async def r(rt):
      u=rt.request.url
      if u.startswith('https://ipad.test/'):
        f=ROOT+u.split('https://ipad.test/')[1].split('?')[0].split('#')[0];return await (rt.fulfill(path=f) if os.path.exists(f) else rt.fulfill(status=404))
      await rt.abort()
    await ctx.route('**/*',r);pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('https://ipad.test/remote.html');await pg.wait_for_timeout(800)
    bad=[]
    for name,data,kind,mid,must,mustnot in CASES:
      v=dict(updated='x',live=[],upcoming=[],results=[],xl=[],xu=[],xr=[],fu=[],fr=[]);v.update(data)
      got=await pg.evaluate("v=>{D.val=v;LSs('p2fav','Sentinels');const t=teamMatch();const h=document.createElement('div');h.innerHTML=teamCard(false);return [t&&t.k,t&&t.m.id,h.textContent]}",v)
      ok=got[0]==kind and got[1]==mid and (must is None or must in got[2]) and (mustnot is None or mustnot not in got[2])
      print(('ok   ' if ok else 'FAIL ')+name+' -> '+json.dumps(got[:2])+' '+got[2][:70])
      if not ok:bad.append(name)
    # the results list: an older result says its day; today's doesn't
    lst=await pg.evaluate("()=>{const a=matchRow({id:'1',a:'X',b:'Y',sa:2,sb:0,ts:Date.now()-50*36e5,et:Date.now()-48*36e5},'res'),c=matchRow({id:'2',a:'X',b:'Y',sa:2,sb:0,ts:Date.now()-3*36e5,et:Date.now()-2*36e5},'res');const d=document.createElement('div');d.innerHTML=a;const e=document.createElement('div');e.innerHTML=c;return [d.querySelector('.mst').textContent,e.querySelector('.mst').textContent]}")
    print('results list:',lst);
    # trip times: Auckland wall clock in a UTC browser (Mon 9am NZ: way home at 4:30pm, tomorrow's commute at 6:30am)
    tp=await pg.evaluate("()=>{PK={v:2,at:Date.now(),p2:{ae:'16:30',co:'06:30'}};const t=tripPlan();return [t.k,fmtT(t.when),fmtT(nzAt(1,390)),nowM()]}")
    print('trip:',tp)
    if tp!=['home','4:30pm','6:30am',540]:bad.append('trip times '+json.dumps(tp))
    # the forecast card in a UTC browser: the hour strip starts at 4pm Auckland time and highlights the 4pm/5pm hour nearest 4:30
    H=[T(2026,12,14,0)//1000+3600*i for i in range(48)]
    wx={'hourly':{'time':H,'temperature_2m':[15+i%24*.3 for i in range(48)],'apparent_temperature':[14]*48,'precipitation_probability':[10]*48,'precipitation':[0]*48,'weather_code':[2]*48,'wind_speed_10m':[10]*48,'is_day':[1]*48}}
    hr=await pg.evaluate("w=>{D.wx=w;const d=document.createElement('div');d.innerHTML=tripCard();return [...d.querySelectorAll('.tr-hrs em')].map(e=>e.textContent)}",wx)
    print('trip hours:',hr)
    if hr[:1]!=['4pm']:bad.append('trip hours '+json.dumps(hr))
    # a forecast that doesn't reach the hours we describe (an old cached one) is not shown as if it did
    old_={'hourly':{k:(v[:6] if isinstance(v,list) else v) for k,v in wx['hourly'].items()}}
    gap=await pg.evaluate("w=>{D.wx=w;D.at.wx=Date.now();const d=document.createElement('div');d.innerHTML=tripCard();return d.textContent}",old_)
    print('old forecast:',gap[:60])
    wdl=await pg.evaluate("()=>{D.news={rnz:[{t:'R1',l:'https://www.rnz.co.nz/a',p:2,c:'world'}],tr:[],wd:[{t:'H1',l:'https://www.nzherald.co.nz/b',p:3,s:'NZ Herald'},{t:'R1',l:'https://www.nzherald.co.nz/c',p:1,s:'NZ Herald'}]};return allStories().filter(x=>x.sec==='world').map(x=>x.t+'/'+x.src)}")
    print('world stories:',wdl)
    if sorted(wdl)!=['H1/NZ Herald','R1/RNZ']: bad.append(['world: RNZ + Herald, no duplicate headline',wdl])
    if 'Updating the forecast' not in gap or '12am' in gap:bad.append('old forecast shown')
    if lst[0]!='FinalSat 12' or lst[1]!='Final':bad.append('results list day labels')
    if errs:bad.append(errs[:2])
    print('pocket logic ok' if not bad else 'pocket logic FAILED '+json.dumps(bad))
asyncio.run(main())
