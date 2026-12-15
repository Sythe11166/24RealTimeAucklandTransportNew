"""Your routes (15 Dec 2026, owner picked A + B): the stop flag card and the trip line card, tall and short, at the owner's
1188x863 window and a big iPad, for a detour + skipped stop, a skipped stop alone, your stop closed and timetable-only weeks.
Checks clipping inside the card and that the line was drawn; screenshots $OUT/rt_<case>_<page>_<size>.png. Must print `routes ok`."""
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
 'both':"[{h:'Stops skipped: Routes 22N, 22R, 24B, 24R, R Link - Wellesley Street West, Auckland Central',d:'',rt:['24B','24R'],f:Date.now()+3*36e5,t:0},{h:'Detour: Route 24B - New Windsor Road closed between Blockhouse Bay Road and Tiverton Road',d:'',rt:['24B'],f:Date.now()+5*36e5,t:0}]",
 'skip':"[{h:'Stops skipped: Routes 24B, 24R - Wellesley Street West, Auckland Central',d:'',rt:['24B','24R'],f:Date.now()+3*36e5,t:0}]",
 'closed':"[{h:'Stop closed: Test Street stop closed for roadworks',d:'',rt:['24R'],f:Date.now()+4*36e5,t:0,ms:true}]",
 'tt':"[]",
}
async def main():
  probs=[]
  async with async_playwright() as p:
    b=await p.chromium.launch();errs=[]
    async def h(r):
      u=r.request.url
      if u.startswith('https://ipad.test/'):
        pth=ROOT+FX(u.split('https://ipad.test/')[1].split('?')[0]);return await (r.fulfill(path=pth) if os.path.exists(pth) else r.fulfill(status=404,body=''))
      await r.abort()
    for case,plan in PLANS.items():
      for size in ('1188','tall'):
        W,H=(1188,863) if size=='1188' else (1366,1024)
        pg=await b.new_page(service_workers='block',viewport={'width':W,'height':H},device_scale_factor=1);pg.on('pageerror',lambda e:errs.append(str(e)[:150]))
        await pg.clock.install(time=T0);await pg.route('**/*',h);await pg.goto('https://ipad.test/index.html');await pg.wait_for_timeout(3000)
        await pg.evaluate(STUB);await pg.evaluate("async()=>{await netCheck(true);NWX.plan=%s;OFF.name='Britomart'}"%plan)
        await pg.evaluate("()=>{SP.now=null;YT.v=[];LS.s('binDay','-1');LS.s('away','0');document.querySelector('#app').dataset.dp='day';refitAll&&refitAll();RT.tmo.s='';tmRender();paint('tmo')}");await pg.wait_for_timeout(1200)
        pages=await pg.evaluate("()=>RT.tmo.items.map(x=>x.t)")
        for i,t in enumerate(pages):
          if t not in('trip','net'):continue
          await pg.evaluate("i=>{RT.tmo.i=i;paint('tmo')}",i);await pg.wait_for_timeout(1300)
          r=await pg.evaluate("""()=>{const c=$('tmo'),R=c.getBoundingClientRect();let clip=[];c.querySelectorAll('.fi:not(.out) *').forEach(e=>{if(!e.offsetParent&&e.tagName!=='svg'&&!(e instanceof SVGElement))return;const q=e.getBoundingClientRect();if(q.width<1||q.height<1)return;
            if(q.right>R.right+1||q.bottom>R.bottom+1||q.left<R.left-1||q.top<R.top-1)clip.push((e.getAttribute('class')||e.tagName)+':'+(e.textContent||'').trim().slice(0,20))});
            const svg=c.querySelector('.fi:not(.out) .tln svg');let ov=[];if(svg){const S=svg.getBoundingClientRect(),T=[...svg.querySelectorAll('text')].map(t=>t.getBoundingClientRect());
            T.forEach((a,i)=>{if(a.left<S.left-1||a.right>S.right+1||a.top<S.top-1||a.bottom>S.bottom+1)ov.push('text out: '+svg.querySelectorAll('text')[i].textContent);T.forEach((b2,j)=>{if(j>i&&a.left<b2.right&&b2.left<a.right&&a.top<b2.bottom&&b2.top<a.bottom)ov.push('texts touch: '+svg.querySelectorAll('text')[i].textContent+' / '+svg.querySelectorAll('text')[j].textContent)})})}
            return {h:Math.round(R.height),clip:clip.slice(0,4),svg:!!svg,ov,txt:c.querySelector('.fi:not(.out)').innerText.replace(/\\n+/g,' | ').slice(0,160)}}""")
          print(case,size,t,r['h'],r['txt'],r['ov'])
          if r['clip']:probs.append(f"{case} {size} {t}: clipped {r['clip']}")
          if r['ov']:probs.append(f"{case} {size} {t}: {r['ov']}")
          if t=='trip' and not r['svg']:probs.append(f'{case} {size}: no line drawn')
          await pg.locator('#tmo').screenshot(path=f'{OUT}/rt_{case}_{t}_{size}.png')
        if size=='1188':
          await pg.evaluate("()=>{const t=$('tmo');t.style.height='134px';t.style.flex='none'}")
          for i,t in enumerate(pages):
            if t not in('trip','net'):continue
            await pg.evaluate("i=>{RT.tmo.i=i;paint('tmo')}",i);await pg.wait_for_timeout(1300);await pg.locator('#tmo').screenshot(path=f'{OUT}/rt_{case}_{t}_short.png')
        if case=='both' and size=='1188':print('pocket nt',json.dumps(await pg.evaluate("()=>pocketSnap().nt"))[:400])
        await pg.close()
    await b.close()
  if errs:probs.append('page errors '+str(errs[:3]))
  print('\n'.join(probs) if probs else 'routes ok')
asyncio.run(main())
