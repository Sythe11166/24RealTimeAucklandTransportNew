"""Your routes, E "stop by stop" in AT blue (16 Dec 2026): every kind of change (detour, detour on now, skipped stop, your stop
closed, cancelled, roadworks, other disruption, three at once, timetable, holiday) at the owner's 1188x863 window, a tall stack and
the short stack; LONG=1 uses very long stop names. Checks: nothing outside the card or the drawing, no labels touching, the left
column never cut, the line drawn. Screenshots $OUT/rt_<case>_<page>_<size>.png. Must print `routes ok`."""
import os,asyncio,datetime,json
HERE=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(HERE,'clip.py')).read().split('async def main')[0])
from playwright.async_api import async_playwright
STUB=r"""()=>{LS.s('at','x');LS.s('stop','1234');LS.s('routes','24R,24B');localStorage.removeItem('netDay');localStorage.removeItem('netBase');localStorage.removeItem('netHist');localStorage.removeItem('netCh');
  stopPos={id:'1234-1',code:'1234',name:'Test Street'};NWX.ch=[];NWX.plan=[];
  window.MAXHR=+(new URLSearchParams(location.search).get('mx')||window.MAXHR||4);window.at=async u=>{const m=/date\]=([\d-]+)&filter\[start_hour\]=(\d+)/.exec(u);if(!m)return{data:[]};const hr=+((/hour_range\]=(\d+)/.exec(u)||[])[1]||1);if(hr>(+(window.MAXHR||4)))throw new Error('AT returned 400 for stoptrips');window.NCALLS=(window.NCALLS||0)+1;const ds=m[1],h=+m[2],k=Math.round((Date.parse(ds)-Date.parse(F5.format(new Date())))/864e5),dow=new Date(ds+'T12:00:00Z').getUTCDay();
    const D=[];const add=(rt,from,to,step)=>{for(let t=from;t<=to;t+=step)if(t>=h*60&&t<(h+hr)*60)D.push({attributes:{route_id:rt+'-202',departure_time:String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')+':00',service_date:ds,pickup_type:0}})};
    if(dow===0||dow===6){add('24R',420,1320,30);add('24B',450,1290,30)}
    else{add('24R',k>=4?390:360,k>=4?1410:1380,15);add('24B',365,1350,k>=4?20:15)}return{data:D}};}"""
T0=datetime.datetime(2026,12,13,10,5,tzinfo=datetime.timezone(datetime.timedelta(hours=13)))
PLANS={
 'detour':"[{h:'Detour: Route 24B - New Windsor Road closed between Blockhouse Bay Road and Tiverton Road',d:'Due to watermain renewal works by Watercare, New Windsor Road will be closed between Blockhouse Bay Road and Tiverton Road from 8pm to 5am. Route 24B will detour via Blockhouse Bay Road, Whitney Street and Tiverton Road. Stops 8261, 8263 and 8265 will not be served during the closure. Please use temporary stops on Whitney Street. We apologise for any inconvenience.',rt:['24B'],f:Date.now()+5*36e5,t:0}]",
 'detour_now':"[{h:'Detour: Route 24B - New Windsor Road closed between Blockhouse Bay Road and Tiverton Road',d:'',rt:['24B'],f:Date.now()-36e5,t:0,live:1}]",
 'skip':"[{h:'Stops skipped: Routes 22N, 22R, 24B, 24R, R Link - Wellesley Street West, Auckland Central',d:'',rt:['24B','24R'],f:Date.now()+3*36e5,t:0}]",
 'mine':"[{h:'Stop closed: Test Street stop closed for roadworks',d:'',rt:['24R'],f:Date.now()+4*36e5,t:0,ms:true}]",
 'cx':"[{h:'Cancellations: Some 24R trips cancelled tonight due to driver shortages',d:'',rt:['24R'],f:Date.now()+2*36e5,t:0}]",
 'works':"[{h:'Roadworks: Route 24B - Sandringham Road, expect delays of up to 10 minutes',d:'',rt:['24B'],f:Date.now()+6*36e5,t:0}]",
 'dis':"[{h:'Service disruption: Routes 24B, 24R - Karangahape Road protest march, buses may be delayed or diverted',d:'',rt:['24B','24R'],f:Date.now()+7*36e5,t:0}]",
 'three':"[{h:'Detour: Route 24B - New Windsor Road closed',d:'',rt:['24B'],f:Date.now()+5*36e5,t:0},{h:'Stops skipped: Routes 24R - Wellesley Street West',d:'',rt:['24R'],f:Date.now()+26*36e5,t:0},{h:'Stop closed: Test Street stop closed',d:'',rt:['24R'],f:Date.now()+50*36e5,t:0,ms:true}]",
}
CH={'tt':"[{from:F5.format(new Date()),to:F5.format(new Date(Date.now()+864e5)),r:'24B',t:'Fewer 24B buses|16 fewer trips through the middle of the day',ph:0}]",
    'hol':"[{from:F5.format(new Date(Date.now()+2*864e5)),to:F5.format(new Date(Date.now()+2*864e5)),r:'24R',t:'24R runs a Sunday timetable|Auckland Anniversary Day',ph:1}]"}
LONG=os.environ.get('LONG')
CHECK=r"""()=>{const c=$('tmo'),R=c.getBoundingClientRect(),f=c.querySelector('.fi:not(.out)');let clip=[];f.querySelectorAll('*').forEach(e=>{if(!(e instanceof SVGElement)&&!e.offsetParent)return;if(e.hidden)return;const q=e.getBoundingClientRect();if(q.width<1||q.height<1)return;
  if(q.right>R.right+1||q.bottom>R.bottom+1||q.left<R.left-1||q.top<R.top-1)clip.push((e.getAttribute('class')||e.tagName)+':'+(e.textContent||'').trim().slice(0,20))});
  const svg=f.querySelector('.rted svg');let ov=[];if(svg){const S=svg.getBoundingClientRect();svg.querySelectorAll('path,circle,rect,text').forEach(e=>{const q=e.getBoundingClientRect();if(q.left<S.left-1||q.right>S.right+1||q.top<S.top-1||q.bottom>S.bottom+1)ov.push('outside drawing: '+e.tagName+' '+(e.textContent||'').slice(0,20))});
    const T=[...svg.querySelectorAll('text')],B=T.map(t=>t.getBoundingClientRect());B.forEach((a,i)=>B.forEach((b2,j)=>{if(j>i&&a.left<b2.right-1&&b2.left<a.right-1&&a.top<b2.bottom-1&&b2.top<a.bottom-1)ov.push('labels touch: '+T[i].textContent+' / '+T[j].textContent)}))}
  const L=f.querySelector('.rtel');const cut=L&&L.scrollHeight>L.clientHeight+1?['left column cut']:[];
  return {h:Math.round(R.height),clip:clip.slice(0,4),svg:!!svg,ov:ov.concat(cut),txt:f.innerText.replace(/\n+/g,' | ').slice(0,150)}}"""
async def main():
  probs=[]
  async with async_playwright() as p:
    b=await p.chromium.launch();errs=[]
    async def h(r):
      u=r.request.url
      if u.startswith('https://ipad.test/'):
        pth=ROOT+FX(u.split('https://ipad.test/')[1].split('?')[0]);return await (r.fulfill(path=pth) if os.path.exists(pth) else r.fulfill(status=404,body=''))
      await r.abort()
    cases=[(k,v,'[]') for k,v in PLANS.items()]+[(k,'[]',v) for k,v in CH.items()]
    for case,plan,ch in cases:
      for size in ('1188','tall','short','tiny'):
        W,H=(1366,1024) if size=='tall' else (1188,863)
        pg=await b.new_page(service_workers='block',viewport={'width':W,'height':H},device_scale_factor=1);pg.on('pageerror',lambda e:errs.append(str(e)[:150]))
        await pg.clock.install(time=T0);await pg.route('**/*',h);await pg.goto('https://ipad.test/index.html');await pg.wait_for_timeout(3000)
        await pg.evaluate(STUB)
        st,en=('Great North Road near Bond Street Kingsland','Britomart Transport Centre Lower Albert Street') if LONG else ('Test Street','Britomart')
        await pg.evaluate("([pl,ch,st,en])=>{window.busAlerts=async()=>{};NWX.plan=eval(pl).map(x=>({...x,h:x.h}));NWX.ch=eval(ch);stopPos.name=st;OFF.name=en;IS.alAll=NWX.plan.filter(x=>x.live).map(x=>({h:x.h,d:x.d,rt:x.rt,rel:1,ms:x.ms}));NWX.plan=NWX.plan.filter(x=>!x.live)}",[plan,ch,st,en])
        await pg.evaluate("()=>{SP.now=null;YT.v=[];LS.s('binDay','-1');LS.s('away','0');document.querySelector('#app').dataset.dp='day';RT.tmo.s='';tmRender();paint('tmo')}");await pg.wait_for_timeout(900)
        if size=='short':await pg.evaluate("()=>{const t=$('tmo');t.style.height='134px';t.style.flex='none'}")
        if size=='tall':await pg.evaluate("()=>{const t=$('tmo');t.style.height='330px';t.style.flex='none'}")
        if size=='tiny':await pg.evaluate("()=>{const t=$('tmo');t.style.height='115px';t.style.flex='none'}")
        pages=await pg.evaluate("()=>RT.tmo.items.map(x=>x.t)")
        if pages.count('rte')<1:probs.append(f'{case} {size}: no routes page')
        for i,t in enumerate(pages):
          if t!='rte':continue
          await pg.evaluate("i=>{RT.tmo.i=i;paint('tmo')}",i);await pg.wait_for_timeout(1100)
          r=await pg.evaluate(CHECK)
          print(case,size,i,r['h'],r['txt'],r['ov'][:3])
          if r['clip']:probs.append(f"{case} {size} p{i}: clipped {r['clip']}")
          if r['ov']:probs.append(f"{case} {size} p{i}: {r['ov'][:3]}")
          if size not in('short','tiny') and not r['svg']:probs.append(f'{case} {size} p{i}: no line drawn')
          await pg.locator('#tmo').screenshot(path=f'{OUT}/rt_{case}_{i}_{size}{"_long" if LONG else ""}.png')
          # tap = AT's full text over the card (16 Dec 2026): fits, nothing outside the card, the stack holds still, tap again closes
          await pg.evaluate("()=>document.querySelector('#tmo .fi:not(.out) .stc.rte').click()");await pg.wait_for_timeout(150)
          fr=await pg.evaluate("""()=>{const c=$('tmo'),R=c.getBoundingClientRect(),f=c.querySelector('.fi:not(.out) .rtfull');if(!f||f.hidden)return{err:'did not open'};const q=f.getBoundingClientRect();
            return{fits:f.scrollHeight<=f.clientHeight+1,out:q.bottom>R.bottom+1||q.right>R.right+1,hold:RT.tmo.at>Date.now()+3e4,fs:getComputedStyle(f.querySelector('b')).fontSize,txt:f.innerText.replace(/\\n+/g,' | ').slice(0,90)}}""")
          if fr.get('err') or not fr['fits'] or fr['out'] or not fr['hold']:probs.append(f"{case} {size} p{i}: full text {fr}")
          await pg.locator('#tmo').screenshot(path=f'{OUT}/rt_{case}_{i}_{size}_full{"_long" if LONG else ""}.png')
          await pg.evaluate("()=>document.querySelector('#tmo .fi:not(.out) .stc.rte').click()")
          if not await pg.evaluate("()=>document.querySelector('#tmo .fi:not(.out) .rtfull').hidden"):probs.append(f'{case} {size} p{i}: full text did not close')
        await pg.close()
    await b.close()
  if errs:probs.append('page errors '+str(errs[:3]))
  print('\n'.join(probs) if probs else 'routes ok')
asyncio.run(main())
