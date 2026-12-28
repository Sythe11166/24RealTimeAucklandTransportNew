"""Changing the bus stop in Settings (owner, 28 Dec 2026: at his parents' the bus card followed the new stop, Your routes kept his own
stop's news). Home stop -> parents' stop -> home again, through the real Settings save, with a pretend AT that also answers slowly.
Must print 'stopswap ok'."""
import os,asyncio,datetime
HERE=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(HERE,'clip.py')).read().split('async def main')[0])
from playwright.async_api import async_playwright
AT=r"""()=>{window.SLOW=0;window.CALLS=0;window.ALERTS=[
 {alert:{header_text:{translation:[{text:'Detour: Route 24B - Homestead Road closed'}]},active_period:[],informed_entity:[{route_id:'24B-202'}]}},
 {alert:{header_text:{translation:[{text:'Detour: Route 70 - Parents Avenue closed'}]},active_period:[],informed_entity:[{route_id:'70-202'}]}}];
 window.at=async u=>{CALLS++;const wait=SLOW;if(wait)await new Promise(r=>setTimeout(r,wait));
  if(/servicealerts/.test(u))return{response:{entity:ALERTS}};if(/realtime/.test(u))return{response:{entity:[]}};
  let m=/stop_code\]=(\d+)/.exec(u);if(m)return{data:[{id:m[1]+'-1',attributes:{stop_id:m[1]+'-1',stop_name:m[1]==='1234'?'Home Street':'Parents Avenue',stop_lat:-36.8,stop_lon:174.7}}]};
  m=/stops\/(\d+)-1\/stoptrips\?filter\[date\]=([\d-]+)&filter\[start_hour\]=(\d+)&filter\[hour_range\]=(\d+)/.exec(u);if(!m)return{data:[]};
  const home=m[1]==='1234',ds=m[2],h=+m[3],hr=+m[4],k=Math.round((Date.parse(ds)-Date.parse(F5.format(new Date())))/864e5),D=[];
  const add=(rt,step)=>{for(let t=360;t<=1380;t+=step)if(t>=h*60&&t<(h+hr)*60)D.push({attributes:{trip_id:rt+t,trip_headsign:rt+' Town',stop_sequence:3,route_id:rt+'-202',departure_time:String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')+':00',service_date:ds,pickup_type:0}})};
  if(home)add('24B',k===3?30:15);else add('70',20);return{data:D}}}"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();errs=[];bad=[]
    def ok(c,t):
      print(('ok   ' if c else 'FAIL ')+t)
      if not c:bad.append(t)
    async def h(r):
      u=r.request.url
      if u.startswith('https://ipad.test/'):
        q=ROOT+FX(u.split('https://ipad.test/')[1].split('?')[0]);return await (r.fulfill(path=q) if os.path.exists(q) else r.fulfill(status=404,body=''))
      await r.abort()
    pg=await b.new_page(service_workers='block',viewport={'width':1188,'height':863});pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.add_init_script("if(!localStorage.getItem('seed')){localStorage.setItem('seed','1');for(const [k,v] of Object.entries({at:'x',stop:'1234',routes:'24B',away:'0',netV:'2',netDay:'2027-02-09',netCh:JSON.stringify([{t:'Fewer 99X buses|9 fewer trips',r:'99X',from:'2027-02-09',to:'2027-02-12'}])}))localStorage.setItem(k,v)}")
    await pg.clock.install(time=datetime.datetime(2027,2,9,11,0,tzinfo=datetime.timezone(datetime.timedelta(hours=13))))  # an ordinary Tuesday
    await pg.route('**/*',h);await pg.goto('https://ipad.test/index.html');await pg.wait_for_timeout(500);await pg.evaluate(AT)
    say=lambda:pg.evaluate("()=>netItems().map(x=>[x.r,x.ti,x.x].join(' ')).join(' / ')");card=lambda:pg.evaluate("()=>JSON.stringify((RT.tmo.items||[]).filter(x=>x.t==='rte'))")
    async def go(n,s=300):
      for _ in range(n):await pg.clock.run_for(s);await pg.wait_for_timeout(3)
    async def swap(stop,routes):await pg.evaluate("([s,r])=>{loadSet();$('k4').value=s;$('k5').value=r;commit()}",[stop,routes])
    ok('99X' not in await say(),'news kept from before stops were told apart is dropped')
    await pg.evaluate("()=>{stopPos=null;buses().then(()=>netCheck(true))}");await go(320)
    a=await say();ok('Fewer 24B' in a and 'Homestead' in a,'home: '+a);ok('24B' in await card(),'and on the card')
    # the swap, looked at straight away and after the new stop is read
    await swap('5678','70');await pg.wait_for_timeout(30);x=await say();ok('24B' not in x and 'Homestead' not in x and '24B' not in await card(),"parents' stop: home's news goes at once ("+(x or 'nothing yet')+')')
    await go(320);x=await say();ok('Parents Avenue' in x and '24B' not in x,'and theirs comes: '+x);ok('24B' not in await card() and '70' in await card(),'on the card too')
    ok(await pg.evaluate("()=>Object.values(JSON.parse(LS.g('netBase'))).every(d=>d['70']&&!d['24B'])"),"their normal day is learnt from their stop only")
    ok(await pg.evaluate("()=>!NWX.ch.length"),'no made-up timetable changes from comparing two stops')
    # home again: straight back, nothing learnt twice
    await swap('1234','24B');await pg.wait_for_timeout(30);x=await say();ok('Fewer 24B' in x and 'Parents' not in x,'home again: '+x)
    await pg.evaluate("()=>CALLS=0");await go(320);x=await say();n=await pg.evaluate("CALLS");ok('Fewer 24B' in x and 'Homestead' in x and n<20,f'all back, without reading the week again ({n} reads)')
    # changed while AT is still answering for the old stop
    await pg.evaluate("()=>{SLOW=900;ALR.t=0;IS.alAll=null;buses();netCheck(true)}");await go(4);await swap('5678','70');await go(30);x=await say();ok('24B' not in x and 'Homestead' not in x,'a late answer for the old stop is thrown away: '+(x or 'nothing yet'))
    await pg.evaluate("SLOW=0");await go(400);x=await say();ok('Parents Avenue' in x and '24B' not in x and await pg.evaluate("()=>Object.values(JSON.parse(LS.g('netBase'))).every(d=>!d['24B'])"),'and settles on the new one: '+x)
    ok(await pg.evaluate("()=>BUS.rows.every(r=>r.route==='70')&&BUS.rows.length>0"),'the bus card has the new stop\'s buses')
    # routes only, then many stops
    await swap('5678','70, 24B');k=await pg.evaluate("LS.g('netFor')");await swap('5678','24b,70');ok(k==await pg.evaluate("LS.g('netFor')"),'the same routes in another order are the same')
    for i in range(6):await swap(str(2000+i),'70')
    ok(await pg.evaluate("()=>Object.keys(JSON.parse(LS.g('netPast'))).length")<=4,'only the last few stops are kept');ok(not errs,'no errors '+str(errs[:2]))
    print('stopswap ok' if not bad else 'STOPSWAP FAILED');await b.close()
asyncio.run(main())
