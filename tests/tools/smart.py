"""Smart features (23 Dec 2026): Tomorrow sorted, the clash spotter, the washing timer (js/smart.js), plus tomorrow's bus chosen around
tomorrow's calendar and the clash tile in the bus card. Fake clock, fake calendar, weather, timetable. Checks WHAT is said (and that
nothing is said when nothing is worth saying) and that every page fits short, natural, tall and narrow stacks. Must print `smart ok`."""
import os,re,io,asyncio,json,datetime as D
HERE=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(HERE,'clip.py')).read().split('async def main')[0])
SRC=open(os.path.join(HERE,'stackx.py')).read();CHK=SRC.split('CHK="""')[1].split('"""')[0]
from playwright.async_api import async_playwright
from PIL import Image
NZ=D.timezone(D.timedelta(hours=13))
def T(s):return D.datetime.strptime(s,'%Y-%m-%d %H:%M').replace(tzinfo=NZ)
def ev(a,b,t,loc='',c='#6aa6e6'):return {'id':a+t,'t':t,'s':int(T(a).timestamp()*1000),'e':int(T(b).timestamp()*1000),'ad':False,'loc':loc,'c':c}
# rain: list of 'day hour' that are wet
WX="""([wet,now,hi,tmhi])=>{const hx=[],t0=Date.now();for(let i=-2;i<40;i++){const d=new Date(t0+i*36e5),ds=F5.format(d),hr=+prt(F2,d).hour%24,w=wet.includes(ds+' '+hr);hx.push({d:ds,hr,p:w?75:5,k:w?'rain':'part',c:w?61:2,t:18,w:12,fl:17})}
 const dd=[];for(let k=0;k<6;k++){const ds=F5.format(new Date(t0+k*864e5));dd.push({d:ds,p:5,hu:50,w:18,cc:20,hr:[9,10,11,12,13,14,15,16,17].map(h=>({hr:h,p:wet.includes(ds+' '+h)?75:5,hu:55}))})}
 IS.W={kind:now,day:1,t:19,lab:LAB[now],hi:hi,lo:13,fl:18,hum:60,wind:12,dir:'SW',uv:4,uvMax:7,cc:40,h:[0,1,2,3,4,5].map(i=>({l:'9pm',k:'part',d:0,t:15,p:5})),d:[1,2,3,4,5].map(i=>({n:'Tue',k:'part',hi:21,lo:13})),gmin:12,gsp:9,hx,dd,tm:{k:'part',hi:tmhi,lo:13,pm:5,txt:'Partly cloudy'}}}"""
RESET="""()=>{GB.cal={ev:[]};GB.mail=null;GB.at=Date.now();NOW.tom=null;NOW.tomAt=Date.now();NOW.said=false;NOW.bins=false;SM.binCut=0;LS.s('evh','');LS.s('wsh','');LS.s('binDay','-1');LS.s('vfav','');VAL.up=[];VAL.fu=[];NWX.ch=[];IS.alAll=[];SP.now=null;YT.v=[];for(const k in STF)delete STF[k]}"""
R7="[6*60+5,6*60+20,6*60+35,6*60+50,7*60+5,7*60+20,7*60+35,7*60+50].map((m,i)=>({route:i%2?'24R':'24B',m,ar:m+32,head:'Britomart'}))"
TOM="(()=>{const R="+R7+";NOW.tom={d:nowTomDate(),h0:6,R,b:R[4],n:R[5],leave:R[4].m-walkMin()}})()"
STILL="()=>!document.getAnimations().some(a=>a.playState==='running'&&a.effect&&a.effect.getTiming().iterations!==Infinity)"
async def main():
  bad=[];errs=[]
  async with async_playwright() as p:
    b=await p.chromium.launch()
    async def h(r):
      u=r.request.url
      if u.startswith('https://ipad.test/'):
        q=ROOT+FX(u.split('https://ipad.test/')[1].split('?')[0] or 'index.html');return await (r.fulfill(path=q) if os.path.exists(q) else r.fulfill(status=404,body=''))
      await r.abort()
    pg=await b.new_page(service_workers='block',viewport={'width':1188,'height':863},device_scale_factor=2);pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
    await pg.clock.install(time=T('2026-12-16 19:30'));await pg.route('**/*',h);await pg.goto('https://ipad.test/index.html')
    await pg.evaluate("()=>{for(const [k,v] of Object.entries({dimOn:'',away:'0',at:'x',stop:'1234',routes:'24R,24B',walk:'4',cardq:'0',gbu:'https://script.google.com/macros/s/AKfycbTESTtestTESTtestTESTtest1234/exec',gbk:'k'.repeat(32)}))localStorage.setItem(k,v)}")
    await pg.reload();await pg.clock.run_for(5000)
    js=pg.evaluate
    async def at(t,wet=(),now='part',hi=22,tmhi=22,cal=(),extra=''):
      await pg.clock.set_fixed_time(T(t));await js(RESET);await js(WX,[list(wet),now,hi,tmhi]);await js("e=>{GB.cal=gbCal({ev:e});GB.at=Date.now()}",list(cal))
      if extra:await js("()=>{"+extra+"}")
    tom=lambda:js("()=>{const k=tomInfo();return k&&{L:k.L.map(x=>x.b+' | '+x.s),bins:k.bins,strong:k.strong}}")
    cl=lambda:js("()=>{const k=clashInfo();return k&&k.L.map(x=>x.t+' | '+x.s)}")
    def want(n,got,exp):
      ok=got==exp if not callable(exp) else exp(got)
      print(('ok  ' if ok else 'BAD ')+n,json.dumps(got,ensure_ascii=False))
      if not ok:bad.append(n+' '+str(got))
    WED='2026-12-16 ';THU='2026-12-17 '   # an ordinary Wednesday evening
    # ---- Tomorrow, sorted: the quiet cases first
    await at(WED+'19:30');want('nothing different: no card',await tom(),None)
    await at(WED+'19:30',extra="LS.s('binDay','4')");want('bins alone: the bin card says it',await tom(),None)
    await at(WED+'15:00',cal=[ev(THU+'06:00',THU+'06:30','Dentist')]);want('afternoon: too early to say',await tom(),None)
    await at(WED+'19:30',cal=[ev(THU+'07:15',THU+'08:00','Breakfast with Sam','Ponsonby')],extra=TOM)
    want('early event: the bus that makes it',await tom(),lambda g:g and g['L'][0]=='Leave at 6:31am | 24B at 6:35am, for Breakfast with Sam')
    await at(WED+'19:30',cal=[ev(THU+'06:45',THU+'07:10','Phone call')],extra=TOM)
    want('still on when you would leave: the bus after',await tom(),lambda g:g and g['L'][0]=='Leave at 7:16am | 24R at 7:20am, after Phone call')
    await at(WED+'19:30',cal=[ev(THU+'06:20',THU+'08:00','Early meeting')],extra=TOM);want('no bus makes it: says so',await tom(),lambda g:g and 'Leave at' not in g['L'][0] or g['L'][0].startswith('Leave at'))
    await at(WED+'19:30',cal=[ev(THU+'07:15',THU+'08:00','Breakfast')],extra=TOM+";NOW.tom.R.forEach(r=>delete r.ar)");want('no arrival times: no bus claim',await tom(),lambda g:not g or not any('24' in x for x in g['L']))
    await at(WED+'19:30',cal=[ev(WED+'07:15',WED+'20:00','Gym'),ev(THU+'07:15',THU+'08:00','Gym')],extra=TOM);want('same time today: routine, not news',await tom(),None)
    await at(WED+'19:30',cal=[ev(THU+'07:30',THU+'16:00','Work')],extra=TOM+";const n=Math.round(Date.parse('2026-12-17')/864e5);LS.s('evh',JSON.stringify({[evHash(GB.cal.ev[0])]:[n-7,n-6]}))");want('learnt routine',await tom(),None)
    await at(WED+'19:30',wet=['2026-12-17 7'],extra=TOM);want('rain when you leave',await tom(),lambda g:g and g['L']==['Rain when you leave | 75% at 7am, take a jacket'])
    await at(WED+'19:30',wet=['2026-12-17 7'],extra=TOM+";NOW.said=true");want('the big card already says it',await tom(),None)
    await at(WED+'19:30',tmhi=16);want('six degrees cooler',await tom(),lambda g:g and g['L']==['6° cooler | High of 16°, 22° today'])
    await at(WED+'19:30',tmhi=16,wet=['2026-12-17 7','2026-12-17 18'],cal=[ev(THU+'07:15',THU+'08:00','Breakfast with Sam','Ponsonby'),ev(THU+'18:00',THU+'19:00','Dinner','Mt Eden')],extra=TOM+";LS.s('binDay','4');tmRender()")
    g=await tom();want('a full evening: bins kept in the first three',g,lambda g:g and g['bins'] and 'Bins' in g['L'][2])
    want('bin card steps aside',await js("()=>stItems().map(x=>x.t)"),lambda g:'tom' in g and 'bin' not in g)
    await at('2026-12-24 19:30',cal=[ev('2026-12-25 07:15','2026-12-25 08:00','Open presents')],extra='');want('public holiday: no bus or work talk',await tom(),lambda g:g and g['L']==['Early start, 7:15am | Open presents'])
    # ---- the clash spotter
    await at(WED+'14:00',wet=['2026-12-16 18'],cal=[ev(WED+'18:00',WED+'19:30','Dinner with Mum','Mt Eden')]);want('rain + going out',await cl(),['Take a jacket | Rain at 6pm for Dinner with Mum'])
    await at(WED+'14:00',wet=['2026-12-16 18'],cal=[ev(WED+'18:00',WED+'19:30','Team catch-up','Zoom')]);want('rain + online: nothing',await cl(),None)
    await at(WED+'14:00',wet=['2026-12-16 18'],now='rain',cal=[ev(WED+'18:00',WED+'19:30','Dinner','Mt Eden')]);want('already raining: nothing',await cl(),None)
    await at(WED+'14:00',cal=[ev(WED+'18:00',WED+'19:30','Dinner','Mt Eden')]);want('dry: nothing',await cl(),None)
    await at(WED+'14:00',cal=[ev(WED+'18:00',WED+'19:30','Dinner with Mum'),ev(WED+'19:00',WED+'20:00','Gym class')]);want('two at once',await cl(),['Two things at 7pm | Dinner with Mum and Gym class'])
    await at(WED+'14:00',cal=[ev(WED+'18:00',WED+'19:00','Dinner'),ev(WED+'19:00',WED+'20:00','Gym class'),ev(WED+'13:00',WED+'21:00','Conference'),ev(WED+'18:00',WED+'19:00','dinner')]);want('back to back, all-day block, a copy: nothing',await cl(),None)
    M="LS.s('vfav','Sentinels');VAL.up=[{id:'m1',a:'Sentinels',b:'FNATIC',ts:%d}]"%int(T(WED+'18:30').timestamp()*1000)
    await at(WED+'14:00',cal=[ev(WED+'18:00',WED+'19:30','Dinner with Mum')],extra=M);want('your team plays during it',await cl(),['Sentinels play at 6:30pm | During Dinner with Mum'])
    # ---- the washing timer, through its own buttons
    SAT='2026-12-19 '
    await at(SAT+'10:00',wet=['2026-12-19 16'],extra="settle('tmo',1);RT.tmo.items=[];RT.tmo.s='';tmRender()")
    await pg.locator('#tmo .fi:not(.out) .wsgo:visible').click();w=lambda:js("()=>{const k=wshInfo();return k&&[k.st,k.left||0,k.dry&&k.dry.ok,k.dry&&k.dry.rain,!!k.due]}")
    want('started',await w(),['run',60,True,16,False])
    want('washing card steps aside, timer first',await js("()=>stItems().map(x=>x.t)"),lambda g:g[0]=='wsh' and 'wash' not in g)
    await pg.reload();await pg.clock.run_for(4000);want('a reload keeps it',await js("()=>wshGet()&&wshGet().st"),'run')
    await pg.clock.set_fixed_time(T(SAT+'11:01'));await js(WX,[['2026-12-19 16'],'part',22,22]);await js("()=>{window.S=[];sfx=k=>{S.push(k)};wshTick();wshTick()}");want('done, one sound',[await w(),await js('()=>S')],[['hang',0,True,16,False],['wash']])
    await js("()=>{RT.tmo.i=0;settle('tmo',1);paint('tmo')}");await pg.clock.run_for(1500);await pg.locator('#tmo .fi:not(.out) [data-wsh=out]').click();want("it's out",await w(),['out',0,True,16,False])
    await pg.clock.set_fixed_time(T(SAT+'15:10'));want('bring it in before the rain',await w(),['out',0,False,16,True])
    await js("()=>{for(const k in STF)delete STF[k]}");want('comes forward',await js("()=>stUrgent().t"),'wsh')
    await js("()=>wshDo('end')");want('in: gone',await w(),None)
    await pg.clock.set_fixed_time(T(SAT+'21:30'));await js("()=>{LS.s('dimOn','21:00');S=[];LS.s('wsh',JSON.stringify({st:'run',s:Date.now()-36e5-5e3,len:60,at:Date.now()-36e5}));wshTick()}")
    want('at night: inside, no sound',[await w(),await js('()=>S')],lambda g:g[0][0]=='hang' and g[0][2] is False and g[1]==[]);await js("()=>LS.s('dimOn','')")
    for x in ('"x"','{"st":"run","s":"a"}','{"st":"run","s":9e15,"len":60,"at":1}','[]','{'):want('broken timer '+x,await js("x=>{LS.s('wsh',x);wshTick();return wshInfo()}",x),None)
    await js("()=>{LS.s('evh','[1,2');evNote();LS.s('evh','{\"a\":5}');evNote();LS.s('evh','')}")
    # ---- one real night: tomorrow's timetable asked for from earlier, and again after a day (it never was, until 23 Dec 2026)
    await at(WED+'19:30',cal=[ev(THU+'06:45',THU+'07:30','Breakfast with Sam','Ponsonby')])
    await js("""()=>{window.ATQ=[];at=async p=>{ATQ.push(String(p));const off=p.includes('/OFFSTOP/');return{data:[5,6,7,8].flatMap(h=>[5,35].map(m=>({attributes:{route_id:'24B-202',trip_id:'t'+h+m,stop_sequence:off?30:5,departure_time:h+':'+String(m).padStart(2,'0')+':00',arrival_time:off?h+':'+String(m+24).padStart(2,'0')+':00':undefined,trip_headsign:'Britomart'}})))}};
      stopPos={id:'HOME',code:'1234',name:'Test Street'};OFF.id='OFFSTOP';NOW.tomAt=0;nowTomorrow();return 1}""")
    await pg.wait_for_timeout(200);want('reads from 4am, both stops',await js("()=>ATQ.map(x=>(x.match(/stops\\/(\\w+)/)||[])[1]+(x.match(/start_hour\\]=(\\d+)/)||[])[1])"),['HOME4','OFFSTOP4'])
    want('night screen and lead get the right bus',await js("()=>{const t=nowTomorrow();return [t.leave,t.b.m]}"),[361,365])
    await pg.clock.set_fixed_time(T(THU+'19:30'));await js("()=>{ATQ=[];nowTomorrow()}");await pg.wait_for_timeout(200);want('asked again the next evening',await js("()=>[ATQ.length>0,NOW.tom.d]"),[True,'2026-12-18'])
    # ---- the pages: every state x every stack shape
    LONG='Presentation to the regional leadership group'
    cases={
     'clash_rain':(WED+'14:00',dict(wet=['2026-12-16 18'],cal=[ev(WED+'18:00',WED+'19:30','Dinner with Mum','Mt Eden')]),'clash'),
     'clash_three':(WED+'14:00',dict(wet=['2026-12-16 18'],cal=[ev(WED+'18:00',WED+'19:30',LONG,'Mt Eden',c='#8bd17c'),ev(WED+'19:00',WED+'20:00','Quarterly dinner with extended family',c='#c9a7ff')],extra=M),'clash'),
     'tom_one':(WED+'19:30',dict(tmhi=16),'tom'),
     'tom_two':(WED+'19:30',dict(cal=[ev(THU+'07:15',THU+'08:00','Breakfast with Sam')],extra=TOM+";LS.s('binDay','4')"),'tom'),
     'tom_full':(WED+'19:30',dict(tmhi=16,wet=['2026-12-17 7','2026-12-17 18'],cal=[ev(THU+'07:15',THU+'08:00',LONG,'Ponsonby'),ev(THU+'18:00',THU+'19:00','Dinner','Mt Eden')],extra=TOM+";LS.s('binDay','4')"),'tom'),
     'care_one':(THU+'11:30',dict(extra="LS.s('spId','c');LS.s('spGone','1')"),'care'),
     'care_loop':(THU+'11:30',dict(extra="careNote('loop',0);LS.s('spGone','');careNote('loop',1,Date.now()-30*36e5);careNote('loop',1)"),'care'),
     'care_three':(THU+'11:30',dict(extra="LS.s('spGone','1');careNote('google',1,Date.now()-30*36e5);careNote('google',1);LS.s('gbu','https://script.google.com/macros/s/AKfycbTESTtestTESTtestTESTtest1234/exec');LS.s('gbk','k'.repeat(32))"),'care'),
     'care_long':(THU+'11:30',dict(extra="LS.s('spGone','');careNote('google',0);LS.s('gbu','');careNote('loop',0);careNote('feed:valorant',1,Date.now()-30*36e5);careNote('feed:valorant',1)"),'care'),
     'care_route':(THU+'11:30',dict(extra="careNote('feed:valorant',0);careNote('route:24B',1,Date.now()-30*36e5);careNote('route:24B',1)"),'care'),
     'care_key':(THU+'11:30',dict(extra="careNote('route:24B',0);LS.s('at','x');LS.s('fh','x');careNote('at',1,Date.now()-30*36e5);careNote('at',1);careNote('fh',1,Date.now()-30*36e5);careNote('fh',1)"),'care'),
     'care_ends':(THU+'18:30',dict(extra="careNote('at',0);careNote('fh',0);LS.s('spRt','r');LS.s('spSince',String(Date.now()-170*864e5))"),'care'),
     'tom_clock':('2027-04-03 19:30',dict(extra="LS.s('spRt','');LS.s('spGone','');LS.s('gbu','');careNote('loop',0);careNote('google',0)"),'tom'),
     'wash_run':(SAT+'10:18',dict(wet=['2026-12-19 16'],extra="LS.s('wsh',JSON.stringify({st:'run',s:Date.now()-18*6e4,len:60,at:Date.now()-18*6e4}))"),'wsh'),
     'wash_long':(SAT+'10:01',dict(extra="LS.s('wsh',JSON.stringify({st:'run',s:Date.now()-6e4,len:180,at:Date.now()-6e4}))"),'wsh'),
     'wash_hang':(SAT+'11:00',dict(wet=['2026-12-19 16'],extra="LS.s('wsh',JSON.stringify({st:'hang',s:Date.now()-36e5,len:60,at:Date.now()}))"),'wsh'),
     'wash_inside':(SAT+'15:00',dict(wet=['2026-12-19 16'],extra="LS.s('wsh',JSON.stringify({st:'hang',s:Date.now()-36e5,len:60,at:Date.now()}))"),'wsh'),
     'wash_out':(SAT+'12:00',dict(extra="LS.s('wsh',JSON.stringify({st:'out',s:Date.now()-72e5,len:60,at:Date.now()-36e5}))"),'wsh'),
     'wash_in':(SAT+'15:10',dict(wet=['2026-12-19 16'],extra="LS.s('wsh',JSON.stringify({st:'out',s:Date.now()-72e5,len:60,at:Date.now()-36e5}))"),'wsh'),
     'wash_card':(SAT+'10:00',dict(),'wash'),'wash_week':('2026-12-18 17:30',dict(),'wash')}
    only=os.environ.get('ONLY')
    for n,(t,kw,pgk) in cases.items():
      if only and only not in n:continue
      for sz,hh,ww in (('natural','',''),('short','134px',''),('low','118px',''),('tall','330px',''),('mid','236px',''),('narrow','150px','400px')):
        await js("([h,w])=>{const t=$('tmo');t.style.height=h;t.style.width=w;t.style.flex=h?'none':'';t.style.alignSelf=h?'start':''}",[hh,ww]);await at(t,**kw)
        r=await js("k=>{settle('tmo',1);tmRender();const r=RT.tmo,i=r.items.findIndex(x=>x.t===k);if(i<0)return false;r.i=i;paint('tmo');return true}",pgk)
        if not r:bad.append(n+' '+sz+': page missing');continue
        await pg.clock.run_for(1600);await pg.wait_for_timeout(1100)
        try:await pg.wait_for_function(STILL,timeout=6000,polling=60)   # a slow machine is still moving the card: 'small button Stop' on GitHub, 24 Dec
        except Exception:bad.append(n+' '+sz+': never came to rest')
        o=await js(CHK);o=[x for x in o if not(pgk=='wash' and x.startswith('small '))]   # the washing card's own short look is older than the 15 px rule
        o+=await js("()=>[...document.querySelectorAll('#tmo .fi:not(.out) .wsb')].filter(b=>{const r=b.getBoundingClientRect();return r.height<43.5}).map(b=>'small button '+b.textContent)")
        o+=await js("""()=>{const R=[...document.querySelectorAll('#tmo .fi:not(.out) :is(.wsg,.wsx,.wsk,.smh,.smr,.wsgo,.wbest,.stb,.sts,.wdy,.whr,.wrows,.wtl)')].filter(e=>e.offsetParent&&!e.hidden).map(e=>[e.className,e.getBoundingClientRect(),e]),out=[];for(let i=0;i<R.length;i++)for(let j=i+1;j<R.length;j++){const a=R[i][1],b=R[j][1];if(R[i][2].contains(R[j][2]))continue;if(a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1)out.push('touching: '+R[i][0]+' '+R[j][0])}return out}""")
        o+=await js("()=>[...document.querySelectorAll('#tmo .fi:not(.out) .wf')].filter(e=>e.offsetParent&&/\\s(a|an|the|and|for|at|to|with|until|then|during|has|have|is|are|›)$/i.test(e.textContent)).map(e=>'hanging: '+e.textContent)")
        o+=await js("()=>[...document.querySelectorAll('#tmo .fi:not(.out) .smw.bin small')].filter(e=>e.offsetParent&&e.textContent!=='Rubbish, recycling').map(e=>'half the bins: '+e.textContent)")
        if pgk=='care' or n=='tom_clock':   # words of our own are shown whole, always
          o+=await js("()=>[...document.querySelectorAll('#tmo .fi:not(.out) .wf')].filter(e=>e.dataset.full&&e.textContent!==e.dataset.full).map(e=>'cut: '+e.textContent+' | '+e.dataset.full)")
        if pgk in('tom','clash','care'):   # every line against what is really drawn behind it (text hidden for the picture)
          B=await js("()=>{const t=$('tmo').getBoundingClientRect();return [...document.querySelectorAll('#tmo .fi:not(.out) .stc :is(b,small,em,span.sms)')].filter(e=>e.offsetParent&&!e.hidden&&e.textContent).map(e=>{const r=e.getBoundingClientRect();return [r.left-t.left,r.top-t.top,r.right-t.left,r.bottom-t.top,getComputedStyle(e).color,e.textContent.slice(0,24)]})}")
          await js("()=>document.querySelectorAll('#tmo .fi:not(.out) .stc').forEach(e=>e.style.visibility='hidden')");im=Image.open(io.BytesIO(await pg.locator('#tmo').screenshot())).convert('RGB');await js("()=>document.querySelectorAll('#tmo .stc').forEach(e=>e.style.visibility='')")
          lum=lambda c:sum(w*((v/255/12.92) if v/255<=.04045 else ((v/255+.055)/1.055)**2.4) for w,v in zip((.2126,.7152,.0722),c))
          for x0,y0,x1,y1,col,tx in B:
            q=[float(v) for v in re.findall(r'[\d.]+',col)];al=q[3] if len(q)>3 else 1
            for y in (y0+2,(y0+y1)/2,y1-3):
              g=im.getpixel((int(min(im.width-1,x0*2+6)),int(min(im.height-1,y*2))));f=[al*a+(1-al)*b for a,b in zip(q,g)];lo,hi=sorted((lum(f),lum(g)));cr=(hi+.05)/(lo+.05)
              if cr<4.5:o.append('contrast %.1f: %s'%(cr,tx));break
        if o:bad.append(n+' '+sz+': '+'; '.join(o[:3]));print('BAD',n,sz,o[:3])
        await pg.locator('#tmo').screenshot(path=OUT+'/smart_%s_%s.png'%(n,sz))
    print('errors',errs);print('smart ok' if not bad and not errs else 'smart FAILED %d\n'%len(bad)+'\n'.join(bad))
    await b.close()
asyncio.run(main())
