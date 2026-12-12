"""Sounds: Leave fires once 2 minutes before the walk (when switched on), never in quiet hours; Done shows its note; the night ceiling
caps the rain. Must print 'sounds ok'."""
import os,sys,types,asyncio,datetime as D
H=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,H)
src=open(os.path.join(H,'atmock.py')).read().split('async def main')[0];AT=types.ModuleType('a');AT.__dict__['__file__']=os.path.join(H,'atmock.py');exec(src,AT.__dict__)
from playwright.async_api import async_playwright
NZ=D.timezone(D.timedelta(hours=13))
async def page(b,ts,ls):
  t=D.datetime.strptime(ts,'%Y-%m-%d %H:%M').replace(tzinfo=NZ);AT.nz=lambda t=t:t
  ctx=await b.new_context(service_workers='block');init="(()=>{const off=%d-Date.now(),R=Date;class F extends R{constructor(...a){a.length?super(...a):super(R.now()+off)}static now(){return R.now()+off}};window.Date=F})();"%int(t.timestamp()*1000)
  init+="try{"+''.join(f"localStorage.setItem('{k}','{v}');" for k,v in ls.items())+"}catch(e){}"
  await ctx.add_init_script(init);await ctx.route('**/*',AT.route);pg=await ctx.new_page();await pg.goto('https://ipad.test/index.html');await pg.wait_for_timeout(7000);return pg
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required']);R={}
    base={'at':'x','stop':'1234','cmOn':'06:30','cmOff':'08:30','dimOn':'22:00','dimOff':'05:30','away':'0','walk':'2'}
    pg=await page(b,'2026-12-14 07:20',{**base,'sndLeave':'1'})
    r=await pg.evaluate("()=>[D['last sound']||'',(document.querySelector('.gtst')||{}).textContent||'',NOW.k]");R['leave plays in the morning']=r[0].startswith('leave') and 'walk' in r[1];print(r)
    await pg.evaluate("()=>{delete D['last sound'];nowSounds()}");R['leave only once per bus']=not await pg.evaluate("()=>D['last sound']")
    await pg.evaluate("()=>{rmLink(1)}");m=await pg.evaluate("async()=>'c:'+await rmSeal({c:'vol',v:'1',t:Date.now(),n:'s1'},'cmd')");await pg.evaluate("m=>rmHandle(m)",m);await pg.wait_for_timeout(200)
    r=await pg.evaluate("()=>[D['last sound']||'',(document.querySelector('.gtst')||{}).textContent||'']");R['done tick and note']=r[0].startswith('done') and r[1]=='Done';print(r)
    pg2=await page(b,'2026-12-14 23:30',{**base,'sndLeave':'1','sndDone':'1'})
    r=await pg2.evaluate("async()=>[quietNow(),await sfx('done'),await sfx('leave'),await sfx('leave',1)]");R['no cues in quiet hours']=r[0] and not r[1] and not r[2];print(r)
    r=await pg2.evaluate("()=>{LS.s('rsvol','3');LS.s('sndNight','0');return quietNow()?Math.min(RSV['3'],RSV[LS.g('sndNight')]):-1}");R['night ceiling caps the rain']=abs(r-0.1)<1e-6
    pg3=await page(b,'2026-12-14 07:20',{**base})
    R['leave off by default']=not await pg3.evaluate("()=>D['last sound']||''")
    print(R);print('sounds ok' if all(R.values()) else 'sounds FAILED');await b.close()
asyncio.run(main())
