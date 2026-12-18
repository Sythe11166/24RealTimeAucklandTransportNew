import os as _os
ROOT=_os.path.abspath(_os.path.join(_os.path.dirname(__file__),'..','..'))+'/'
FX=lambda p:('tests/fixtures/'+p) if p.startswith('data/') and _os.path.exists(ROOT+'tests/fixtures/'+p) else p   # the data loop's files: test copies
OUT=_os.environ.get('OUT','/tmp/glance-shots');_os.makedirs(OUT,exist_ok=True)
HERE=_os.path.dirname(_os.path.abspath(__file__))
import asyncio,os,re,json,time
exec(open(_os.path.join(HERE,'clip.py')).read().split('async def main')[0])
NOW=int(time.time()*1000)
YTJ=json.dumps({'at':NOW,'v':[{'id':'abc','t':'The Economics of Every Bus Route in Auckland Explained','ch':'Big A','av':'https://yt3.test/av.jpg','ts':NOW-2*3600e3,'th':'https://i.ytimg.test/th_red.jpg','c':[150,40,50]},{'id':'b2','t':'Two','ch':'Big A','av':'https://yt3.test/av.jpg','ts':NOW-26*3600e3,'th':'https://i.ytimg.test/th_blue.jpg'},{'id':'b3','t':'Three','ch':'Atrioc','av':'https://yt3.test/av.jpg','ts':NOW-60*3600e3,'th':'https://i.ytimg.test/th_green.jpg'}]})
SPS=[('longdev',"{id:'9',ti:'Good To Be',ar:'Some Artist',art:'https://i.scdn.test/blue.jpg',dur:200000,pos:80000,at:Date.now(),dev:'DESKTOP-SYTHE-GAMING-PC',dt:'computer',sh:1,rp:'context'}"),('blue',"{id:'1',ti:'Good To Be',ar:'Some Artist',art:'https://i.scdn.test/blue.jpg',dur:200000,pos:80000,at:Date.now(),dev:'SYTHE-PC',dt:'computer',sh:1,rp:'context'}"),
     ('red',"{id:'2',ti:'A Really Long Song Title That Keeps Going On',ar:'Artist One, Artist Two',art:'https://i.scdn.test/red.jpg',dur:180000,pos:20000,at:Date.now(),dev:'iPhone',dt:'smartphone',sh:0,rp:'track'}"),
     ('green',"{id:'3',ti:'Mornings',ar:'Band',art:'https://i.scdn.test/green.jpg',dur:240000,pos:200000,at:Date.now(),dev:'Kitchen speaker',dt:'speaker',sh:0,rp:'off'}")]
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    async def h(r):
      u=r.request.url
      if u.startswith('https://ipad.test/'):
        pth=ROOT+FX(u.split('https://ipad.test/')[1].split('?')[0])
        if pth.endswith('data/yt.json'): return await r.fulfill(body=YTJ,content_type='application/json')
        return await (r.fulfill(path=pth) if os.path.exists(pth) else r.fulfill(status=404,body=''))
      m=re.search(r'\.test/(.+\.jpg)',u)
      if m: return await r.fulfill(path=OUT+'/sp/'+m.group(1),headers={'access-control-allow-origin':'*','content-type':'image/jpeg'})
      await r.abort()
    errs=[]
    for lab,w,hh in [('L',1112,834),('P',834,1112)]:
      pg=await b.new_page(service_workers='block',viewport={'width':w,'height':hh},device_scale_factor=2);pg.on('pageerror',lambda e:errs.append(str(e)));await pg.clock.install();await pg.route('**/*',h);await pg.goto('https://ipad.test/index.html')
      await pg.evaluate("()=>{localStorage.setItem('dimOn','');localStorage.setItem('away','0');localStorage.setItem('cmOn','05:00');localStorage.setItem('cmOff','05:01');LS.s('at','x')}");await pg.reload();await pg.wait_for_timeout(3000)
      await pg.evaluate(SETUP);await pg.wait_for_timeout(500)
      shot=lambda n:pg.locator('#tmo').screenshot(path=OUT+f'/st_{lab}_{n}.png')
      # weather days for washing
      await pg.evaluate("()=>{const dd=[];for(let k=0;k<6;k++){const dt=F5.format(new Date(Date.now()+k*864e5));const g=[[5,55,18,30],[10,62,22,40],[60,85,12,90],[15,60,26,30],[30,70,10,60],[5,50,20,20]][k];dd.push({d:dt,p:g[0],hu:g[1],w:g[2],cc:g[3],hr:[8,9,10,11,12,13,14,15,16,17].map(h=>({hr:h,p:h>=14?40:5,hu:h<11?75:58}))})}IS.W.dd=dd}")
      # force each card by faking the clock-based checks
      import datetime
      def ts(y,mo,d,hh,mi): return datetime.datetime(y,mo,d,hh,mi,tzinfo=datetime.timezone(datetime.timedelta(hours=13)))
      cases=[('bin_tonight',ts(2026,12,13,20,0),"LS.s('binDay','1');LS.s('binRec','2');LS.s('binRecDate','2026-12-14')"),
             ('bin_tonight_r',ts(2026,12,13,20,0),"LS.s('binRecDate','2026-12-21')"),
             ('bin_early',ts(2026,12,14,6,20),""),('bin_today',ts(2026,12,14,8,30),""),
             ('wash_wk',ts(2026,12,11,11,0),"LS.s('binDay','-1')"),('wash_thu',ts(2026,12,10,17,0),""),
             ('wash_day',ts(2026,12,12,11,0),""),('wash_poor',ts(2026,12,12,11,0),"IS.W.dd.forEach(x=>{x.p=80;x.hu=90})"),
             ('yt',ts(2026,12,9,15,0),"YT.t=0;YT.v[0]&&(YT.v[0].ts=Date.now()-2*36e5)")]
      for n,t,js in cases:
        await pg.clock.set_fixed_time(t)
        await pg.evaluate("()=>{const dd=[];for(let k=0;k<6;k++){const dt=F5.format(new Date(Date.now()+k*864e5));const g=[[5,55,18,30],[10,62,22,40],[60,85,12,90],[15,60,26,30],[30,70,10,60],[5,50,20,20]][k];dd.push({d:dt,p:g[0],hu:g[1],w:g[2],cc:g[3],hr:[8,9,10,11,12,13,14,15,16,17].map(h=>({hr:h,p:h>=14?40:5,hu:h<11?75:58}))})}IS.W.dd=dd}")
        await pg.evaluate("()=>{"+js+";RT.tmo.s='';tmRender();paint('tmo')}");await pg.wait_for_timeout(1400)
        print(n,await pg.evaluate("()=>[new Date().toString(),nowDow(),Math.round(nowMin()),JSON.stringify(binInfo()),$('app').dataset.st,$('app').dataset.dp,getComputedStyle($('tmo')).display]"))
        if await pg.evaluate("()=>!!$('tmo').offsetParent"): await shot(n)
      await pg.clock.resume()
      for n,o in SPS:
        await pg.evaluate("()=>{spSet("+o+");RT.tmo.s='';tmRender();paint('tmo')}");await pg.wait_for_timeout(1600);await pg.evaluate("spTick()");await pg.wait_for_timeout(1100);await shot('sp_'+n)
      await pg.screenshot(path=OUT+f'/st_{lab}_page_sp.png')
      # nothing playing, morning: bus card takes the slot
      await pg.evaluate("()=>{SP.now=null;YT.v=[];$('app').dataset.dp='am';$('bus').classList.remove('quiet');tmRender();refitAll()}");await pg.wait_for_timeout(1200)
      await pg.screenshot(path=OUT+f'/st_{lab}_page_am.png')
      await pg.close()
    print('errors',errs[:5])
    await b.close()
asyncio.run(main())
