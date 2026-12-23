"""Network watch: fake AT timetables for 8 days (normal weekdays, a Saturday, a summer timetable from day 5 with fewer 24B trips,
and a later first 24R) plus a planned detour in the service alerts. Checks the changes found, the learning of the normal day,
and draws the smart-stack card short and tall. Must print 'net watch ok'."""
import os,asyncio,datetime,json
HERE=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(HERE,'clip.py')).read().split('async def main')[0])
from playwright.async_api import async_playwright
STUB=r"""()=>{LS.s('at','x');LS.s('stop','1234');LS.s('routes','24R,24B');localStorage.removeItem('netDay');localStorage.removeItem('netBase');localStorage.removeItem('netHist');localStorage.removeItem('netCh');
  stopPos={id:'1234-1',code:'1234',name:'Test Street'};NWX.ch=[];NWX.plan=[];
  window.MAXHR=+(new URLSearchParams(location.search).get('mx')||window.MAXHR||4);window.at=async u=>{const m=/date\]=([\d-]+)&filter\[start_hour\]=(\d+)/.exec(u);if(!m)return{data:[]};const hr=+((/hour_range\]=(\d+)/.exec(u)||[])[1]||1);if(hr>(+(window.MAXHR||4)))throw new Error('AT returned 400 for stoptrips');window.NCALLS=(window.NCALLS||0)+1;const ds=m[1],h=+m[2],k=Math.round((Date.parse(ds)-Date.parse(F5.format(new Date())))/864e5),dow=new Date(ds+'T12:00:00Z').getUTCDay();
    const D=[];const add=(rt,from,to,step)=>{for(let t=from;t<=to;t+=step)if(t>=h*60&&t<(h+hr)*60)D.push({attributes:{route_id:rt+'-202',departure_time:String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')+':00',service_date:ds,pickup_type:0}})};
    if(dow===0||dow===6){add('24R',420,1320,30);add('24B',450,1290,30)}
    else{add('24R',k>=4?390:360,k>=4?1410:1380,15);add('24B',365,1350,k>=4?20:15)}return{data:D}};}"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();errs=[]
    async def h(r):
      u=r.request.url
      if u.startswith('https://ipad.test/'):
        pth=ROOT+FX(u.split('https://ipad.test/')[1].split('?')[0]);return await (r.fulfill(path=pth) if os.path.exists(pth) else r.fulfill(status=404,body=''))
      await r.abort()
    pg=await b.new_page(service_workers='block',viewport={'width':1366,'height':1024},device_scale_factor=2);pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.clock.install(time=datetime.datetime(2026,12,13,10,5,tzinfo=datetime.timezone(datetime.timedelta(hours=13))))  # Sunday
    await pg.route('**/*',h);await pg.goto('https://ipad.test/index.html'+('?mx='+os.environ['MX'] if os.environ.get('MX') else ''));await pg.wait_for_timeout(3000)
    await pg.evaluate(STUB);await pg.evaluate("async()=>{await netCheck(true);NWX.plan=[{h:'Stops skipped: Routes 22N, 22R, 24B, 24R, R Link - Wellesley Street West, Auckland Central',d:'',rt:['22N','22R','24B','24R','25B'],f:Date.now()+9*36e5,t:0},{h:'Detour: Route 24B - New Windsor Road closed between Blockhouse Bay Road and Tiverton Road',d:'',rt:['24B'],f:Date.now()+10*36e5,t:0}]}")
    await pg.wait_for_timeout(500)
    ch=await pg.evaluate("()=>NWX.ch");items=await pg.evaluate("()=>netItems()");base=await pg.evaluate("()=>Object.keys(JSON.parse(LS.g('netBase','{}')))")
    print('changes',json.dumps(ch));print('items',json.dumps(items),await pg.evaluate('()=>NWX.plan.length'));print('normal days learnt',base)
    ok=any('24B' in c['t'] and 'fewer trips' in c['t'] and c['to']!=c['from'] for c in ch) and any('starts later' in c['t'] for c in ch) and items[0]['k']=='al' and items[0]['ti'].startswith('Stops skipped on 24') and items[0]['x'].startswith('Wellesley') and set(base)>={'wk','su'}
    # the card, short then tall
    await pg.evaluate("()=>{SP.now=null;YT.v=[];LS.s('binDay','-1');IS.W&&(IS.W.dd=null);RT.tmo.s='';tmRender();{const r=RT.tmo,i=r.items.findIndex(x=>x.t==='rte');if(i>=0)r.i=i}paint('tmo')}");await pg.wait_for_timeout(1500)
    shown=await pg.evaluate("()=>$('tmo').dataset.pg");print('stack shows',shown,await pg.evaluate("()=>$('tmo').getBoundingClientRect().height"))
    await pg.evaluate(SETUP);aud=[a for a in await pg.evaluate(AUDIT) if 'sky' not in a.get('in','')];print('clipping',aud[:3])
    await pg.locator('#tmo').screenshot(path=OUT+'/net_tall.png')
    await pg.set_viewport_size({'width':1112,'height':834});await pg.evaluate("()=>{document.querySelector('#app').dataset.dp='day';refitAll&&refitAll();RT.tmo.s='';tmRender();{const r=RT.tmo,i=r.items.findIndex(x=>x.t==='rte');if(i>=0)r.i=i}paint('tmo')}");await pg.wait_for_timeout(1200);await pg.locator('#tmo').screenshot(path=OUT+'/net_l2.png')
    await pg.set_viewport_size({'width':1106,'height':829});await pg.evaluate("()=>{refitAll&&refitAll();RT.tmo.s='';tmRender();{const r=RT.tmo,i=r.items.findIndex(x=>x.t==='rte');if(i>=0)r.i=i}paint('tmo')}");await pg.wait_for_timeout(1200);await pg.locator('#tmo').screenshot(path=OUT+'/net_1106.png');print('rows shown 1106',await pg.evaluate("()=>[...document.querySelectorAll('#tmo .nit')].filter(r=>!r.hidden).length"),await pg.evaluate("()=>{const c=document.querySelector('#tmo .stc.net');return c&&[c.scrollHeight,c.clientHeight]}"))
    await pg.set_viewport_size({'width':1188,'height':863});await pg.evaluate("()=>{document.querySelector('#app').dataset.dp='day';refitAll&&refitAll();RT.tmo.s='';tmRender();{const r=RT.tmo,i=r.items.findIndex(x=>x.t==='rte');if(i>=0)r.i=i}paint('tmo')}");await pg.wait_for_timeout(1500);await pg.locator('#tmo').screenshot(path=OUT+'/net_1188.png')
    await pg.evaluate("()=>{const t=$('tmo');t.style.height='134px';t.style.flex='none';rteFit()}");await pg.wait_for_timeout(600);await pg.locator('#tmo').screenshot(path=OUT+'/net_1188s.png')
    t1188=await pg.evaluate("()=>[...document.querySelectorAll('#tmo .fi:not(.out) .rteh')].filter(t=>t.offsetParent).map(t=>[t.textContent,t.scrollWidth<=t.clientWidth+1,getComputedStyle(t).fontSize,$('tmo').getBoundingClientRect().height])");print('title 1188',t1188);ok=ok and t1188 and all(x[1] for x in t1188);await pg.evaluate("()=>{const t=$('tmo');t.style.height='';t.style.flex=''}")
    await pg.set_viewport_size({'width':1194,'height':834});await pg.evaluate("()=>{NWX.plan=[];refitAll&&refitAll();RT.tmo.s='';tmRender();{const r=RT.tmo,i=r.items.findIndex(x=>x.t==='rte');if(i>=0)r.i=i}paint('tmo')}");await pg.wait_for_timeout(1200);await pg.locator('#tmo').screenshot(path=OUT+'/net_one.png')
    await pg.set_viewport_size({'width':1024,'height':1366});await pg.evaluate("()=>{refitAll&&refitAll();RT.tmo.s='';tmRender();{const r=RT.tmo,i=r.items.findIndex(x=>x.t==='rte');if(i>=0)r.i=i}paint('tmo')}");await pg.wait_for_timeout(1200);await pg.locator('#tmo').screenshot(path=OUT+'/net_p.png')
    aud=[a for a in await pg.evaluate(AUDIT) if 'sky' not in a.get('in','')];print('clipping portrait',aud[:3])
    print('errors',errs)
    print('net watch ok' if ok and shown=='rte' and not errs else 'NWX WATCH FAILED')
    await b.close()
asyncio.run(main())
