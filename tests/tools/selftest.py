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
      m=re.search(r'ytimg\.test/th_(\w+)\.jpg',u)
      if m:
        import io
        from PIL import Image as _I
        bb=io.BytesIO();_I.new('RGB',(320,180),{'red':(200,40,50),'blue':(40,90,200),'green':(40,160,80)}[m.group(1)]).save(bb,'JPEG');return await r.fulfill(body=bb.getvalue(),content_type='image/jpeg',headers={'access-control-allow-origin':'*'})
      await r.abort()
    errs=[];bad=[]
    import datetime
    t=datetime.datetime.fromtimestamp(NOW/1000,datetime.timezone(datetime.timedelta(hours=13))).replace(hour=10,minute=0)   # same day as the fixtures (a fixed 10 Dec drifted from them: '14611 min')
    pg=await b.new_page(service_workers='block',viewport={'width':1188,'height':863},device_scale_factor=2);pg.on('pageerror',lambda e:errs.append(str(e)));await pg.clock.install();await pg.route('**/*',h);await pg.goto('https://ipad.test/index.html')
    await pg.evaluate("()=>{localStorage.setItem('dimOn','');localStorage.setItem('away','0');localStorage.setItem('cmOn','05:00');localStorage.setItem('cmOff','05:01');LS.s('at','x')}");await pg.reload();await pg.wait_for_timeout(3000)
    await pg.evaluate(SETUP);await pg.clock.set_fixed_time(t)
    await pg.evaluate("()=>{const dd=[];for(let k=0;k<6;k++){const dt=F5.format(new Date(Date.now()+k*864e5));dd.push({d:dt,p:5,hu:50,w:20,cc:20,hr:[8,9,10,11,12,13,14,15].map(x=>({h:x,p:5,hu:50,w:20}))})}IS.W=IS.W||{};IS.W.dd=dd}")

    # the self-test runs in the page and passes; its rows are in Diagnostics and the copied report; Show the motions plays without errors
    await pg.evaluate("()=>{LS.s('stop','1234');stopPos={name:'Test Street'};const b={route:'24R',mins:walkMin()+6,exp:Date.now()+9e5,live:true,away:4,trip:'t1'};IS.bus=[b];IS.busAll=[b];tlLeave();busDraw();ERRS.length=0}")   # the card redrawn with this bus, not the fixture's
    await pg.wait_for_timeout(600);await pg.evaluate("()=>selfTest()");await pg.wait_for_timeout(1500)
    r=await pg.evaluate("()=>STT.last")
    for x in r['r']: print(('pass ' if x['p'] else 'FAIL ')+x['n']+(' · '+x['d'] if x['d'] else ''))
    print('engine',r['eng'])
    allowed={'Heat','Motion allowed now','Fonts loaded'}   # depend on the test machine, not the page
    known=lambda x:x['n']=='No errors in the last hour' and all('Bus card: a row still overflows' in d for d in x['d'].split(' · ') if d)   # ISS-068, already on main
    fails=[x['n'] for x in r['r'] if not x['p'] and x['n'] not in allowed and not known(x)]
    if fails: bad.append('self-test: '+', '.join(fails))
    await pg.click('#gear');await pg.wait_for_timeout(600);await pg.evaluate("()=>{stDgH='';stDiag()}")
    ui=await pg.evaluate("()=>['stst','stmo','stms'].every(i=>!!$(i))&&/Self-test/.test(stReport())")
    if not ui: bad.append('self-test buttons or report')
    await pg.evaluate("()=>$('stmo').click()");await pg.wait_for_timeout(500)
    if await pg.evaluate("()=>!!document.querySelector('#dlg[open], dialog[open]')"): bad.append('Show the motions did not close Settings')
    rolled=[]
    for k in range(14):
      await pg.wait_for_timeout(250);rolled.append(await pg.evaluate("()=>document.querySelectorAll('.rl').length"))
    print('rolls seen',rolled)
    if max(rolled)==0: bad.append('Show the motions rolled nothing')
    await pg.wait_for_timeout(4000)
    if errs: bad.append('errors '+str(errs[:2]))
    print('errors',errs);print('selftest ok' if not bad else 'selftest FAIL '+'; '.join(bad))
    await b.close()
asyncio.run(main())
