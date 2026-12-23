# Now engine check: renders each moment (wake, bus cancelled, day, home, evening, wind-down, Saturday, Sunday) at a fake time
# with mocked AT + weather, prints the moment/lead and any clipped element per card. SIZES=1 for the small iPads. Screens go to $NOUT.
import asyncio,sys,json,os,datetime as D,types,re
_HERE=os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0,'/tmp');sys.path.insert(0,_HERE)
src=open(os.path.join(_HERE,'atmock.py')).read().split('async def main')[0]
AT=types.ModuleType('atm');AT.__dict__['__file__']=os.path.join(_HERE,'atmock.py');exec(src,AT.__dict__)
from wxmock import mock
_C={'__file__':os.path.join(_HERE,'clip.py')};exec(open(os.path.join(_HERE,'clip.py')).read().split('async def main')[0],_C);TRUNC=_C['TRUNC']
from playwright.async_api import async_playwright
O=os.environ.get('NOUT','/tmp/nt/');os.makedirs(O,exist_ok=True)
NZ=D.timezone(D.timedelta(hours=13))
base_resp=AT.at_resp
def wxm(t,rain_from=21):
  m=mock();b=D.datetime(t.year,t.month,t.day,tzinfo=NZ)
  hrs=[b+D.timedelta(hours=n) for n in range(6*24)]
  m['hourly']['time']=[h.strftime('%Y-%m-%dT%H:%M') for h in hrs]
  m['hourly']['weather_code']=[61 if rain_from<=n<=rain_from+9 else 3 if rain_from-3<=n<rain_from else 2 for n in range(len(hrs))]
  m['hourly']['precipitation_probability']=[80 if rain_from<=n<=rain_from+9 else 30 if rain_from-3<=n<rain_from else 5 for n in range(len(hrs))]
  m['hourly']['is_day']=[1 if 6<=h.hour<=20 else 0 for h in hrs]
  m['current']['time']=t.strftime('%Y-%m-%dT%H:00');m['current']['is_day']=1 if 6<=t.hour<=20 else 0;m['current']['weather_code']=2 if 6<=t.hour<=20 else 1
  if os.environ.get('WXCUR'): m['current'].update(json.loads(os.environ['WXCUR']))   # e.g. '{"wind_speed_10m":34}' (weather card states)
  m['daily']['time']=[(b.date()+D.timedelta(days=n)).isoformat() for n in range(6)]
  return m
FR=[('night','2026-12-13 23:40',{'dimOn':'22:00'},0,21),('fav1','2026-12-14 11:00',{'away':'0','vfav':'Sharper Esports'},0,21),('fav3','2026-12-14 11:00',{'away':'0','vfav':'Sharper Esports,GODX,Jade Lions'},0,21),('daywork','2026-12-14 13:00',{},0,21),('wake','2026-12-14 07:20',{},0,21),('alert','2026-12-14 07:24',{},1,21),('day','2026-12-14 11:00',{'away':'0'},0,21),('home','2026-12-14 17:30',{'binDay':'2'},0,21),
    ('eve','2026-12-14 20:05',{},0,30),('wind','2026-12-14 22:40',{'binDay':'2'},0,30),('sat','2026-12-12 11:00',{},0,30),('sun','2026-12-13 15:00',{},0,30),('settings','2026-12-14 11:00',{'away':'0'},0,21),('late','2026-12-13 21:45',{'dimOn':'23:30'},0,30),('vlive','2026-12-14 20:05',{},0,30),('vwide','2026-12-14 20:05',{'vfav':'LOUD'},0,30),('vlong','2026-12-14 20:05',{},0,30),('vlongw','2026-12-14 20:05',{'vfav':'Gesichtenhausen'},0,30),('satq','2026-12-12 11:00',{'cardq':'0'},0,30),('satnost','2026-12-12 11:00',{'pg_tmo_wash':'0','pg_tmo_yt':'0','pg_tmo_bin':'0','pg_tmo_sp':'0'},0,30),('thu','2026-12-10 18:00',{},0,40),('satyt','2026-12-12 11:00',{'pg_tmo_wash':'0'},0,30)]
ORI=[('L',1366,1024),('P',1024,1366)] if not os.environ.get('SIZES') else [('W',1188,863)] if os.environ['SIZES']=='w' else [('P',1024,1366)] if os.environ['SIZES']=='p' else [('mL',1133,744),('mP',744,1133),('aL',1180,820),('aP',820,1180),('sL',1024,768)]
# 'vlive': a Bo3 is live in the evening (the Valorant lead; a favourite's live match opens the wide view instead), map 2 in progress
_V=json.load(open(os.path.join(_HERE,'..','fixtures','data','valorant.json')))
_V['live']=[{"id":"900001","a":"LOUD","b":"ENVY","sa":"1","sb":"0","ev":"Champions Tour 2026: Americas Stage 2","ph":"Playoffs–Upper Final","ts":1797231600000,"url":"x","bo":"3","mp":[{"n":"Ascent","a":13,"b":9,"st":"d"},{"n":"Lotus","a":8,"b":6,"st":"l"},{"n":"Bind","a":0,"b":0,"st":"u"}],"rd":[['a']]*8+[['b']]*6,"v":1}]
_S=_V['results'][0]['sm'][0]   # real player rows from the fixture: the live wide view shows K/D/A per team
_V['live'][0]['pl']={'a':_S['pa'],'b':_S['pb']};_V['live'][0]['vt']=[['x','LOUD','Abyss'],['x','ENVY','Split'],['p','LOUD','Ascent'],['p','ENVY','Lotus'],['x','LOUD','Haven'],['x','ENVY','Pearl'],['d','','Bind']]
VLIVE=json.dumps(_V)
# 'vlong'/'vlongw': the longest names VLR gives (card and wide view), to catch text running into text
_L=json.loads(VLIVE);_L['live'][0].update(a='Gesichtenhausen',b='KRÜ Esports Academy',ev='Red Bull Home Ground 2026: Main Event',ph='Playoffs–Lower Bracket Semifinal')
VLONG=json.dumps(_L)
async def main():
  only=sys.argv[1:] 
  async with async_playwright() as p:
    b=await p.chromium.launch();out={}
    for name,ts,ls,cancel,rf in FR:
      if only and name not in only:continue
      t=D.datetime.strptime(ts,'%Y-%m-%d %H:%M').replace(tzinfo=NZ)
      AT.nz=lambda t=t:t
      def at_resp(path,t=t,cancel=cancel):
        m=re.search(r'filter\[date\]=(\d{4}-\d\d-\d\d).*start_hour\]=(\d+)',path)
        if '/stoptrips' in path and m and m.group(1)!=t.strftime('%Y-%m-%d'):
          d0=D.datetime.strptime(m.group(1),'%Y-%m-%d').replace(tzinfo=NZ)+D.timedelta(hours=int(m.group(2)))
          rows=[]
          for k in range(16):
            tt=d0+D.timedelta(minutes=12+k*11)
            rows.append({'type':'stoptrips','id':str(k),'attributes':{'route_id':('24R' if k%2==0 else '24B')+'-202','trip_id':'tom%d'%k,'stop_sequence':12,'departure_time':tt.strftime('%H:%M:%S'),'arrival_time':tt.strftime('%H:%M:%S'),'trip_headsign':os.environ.get('HEAD','Britomart'),'pickup_type':0}})
          return {'data':rows}
        r=base_resp(path)
        if cancel and 'tripupdates' in path:
          e=r['response']['entity']
          if e:e[0]['trip_update']['trip']['schedule_relationship']=3
        return r
      AT.at_resp=at_resp
      body=json.dumps(wxm(t,rf))
      for o,w,h in ORI:
        ctx=await b.new_context(service_workers='block',viewport={'width':w,'height':h},device_scale_factor=2)
        ms=int(t.timestamp()*1000)
        init="try{localStorage.setItem('at','x');localStorage.setItem('stop','1234');localStorage.setItem('cmOn','06:30');localStorage.setItem('cmOff','08:30');localStorage.setItem('vfilt','all');localStorage.setItem('dimOn','23:30');localStorage.setItem('off','7001');"+''.join(f"localStorage.setItem('{k}','{v}');" for k,v in ls.items())+"}catch(e){}"
        await ctx.add_init_script("(()=>{const off=%d-Date.now(),R=Date;class F extends R{constructor(...a){a.length?super(...a):super(R.now()+off)}static now(){return R.now()+off}};window.Date=F})();"%ms+init)
        def mk(body):
          async def route(r):
            if name in ('vlive','vwide','vlong','vlongw') and 'valorant.json' in r.request.url: return await r.fulfill(body=VLONG if name.startswith('vlong') else VLIVE,content_type='application/json')
            if 'open-meteo' in r.request.url: return await r.fulfill(body=body,content_type='application/json')
            if any(h in r.request.url for h in ('ytimg.com','ggpht.com','googleusercontent.com')): return await r.fulfill(path=os.path.join(_HERE,'..','..','icons','glance-512.png'),content_type='image/png')
            return await AT.route(r)
          return route
        await ctx.route('**/*',mk(body));pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('https://ipad.test/index.html');await pg.wait_for_timeout(9000)
        if name=='settings':await pg.click('#gear');await pg.wait_for_timeout(1200)
        if os.environ.get('EVAL'):print(name,'EVAL',await pg.evaluate(os.environ['EVAL']));await pg.wait_for_timeout(1800)
        if os.environ.get('FREEZE'):   # screenshot tests: stop every animation and caret so two runs give the same pixels
          await pg.add_style_tag(content='*,*::before,*::after{animation-duration:0s!important;animation-delay:0s!important;animation-iteration-count:1!important;transition:none!important;caret-color:transparent!important}');await pg.wait_for_timeout(400)
        if os.environ.get('PIN'):   # hold a card (pin) then screenshot the toast and the new layout
          bb=await pg.locator('#'+os.environ['PIN']).bounding_box();await pg.mouse.move(bb['x']+bb['width']/2,bb['y']+bb['height']/2);await pg.mouse.down();await pg.wait_for_timeout(800);await pg.mouse.up();await pg.wait_for_timeout(900)
        if os.environ.get('SWIPE'):
          bb=await pg.locator('#'+os.environ['SWIPE']).bounding_box();x=bb['x']+bb['width']/2;y=bb['y']+bb['height']/2;await pg.mouse.move(x,y);await pg.mouse.down();await pg.mouse.move(x-160,y+5,steps=6);await pg.mouse.up();await pg.wait_for_timeout(1200)
        st=await pg.evaluate("()=>({now:document.getElementById('app').dataset.now,lead:document.getElementById('app').dataset.lead,fv:document.getElementById('app').dataset.fv,nobus:document.getElementById('app').hasAttribute('data-nobus'),D:D.now,tom:D['tomorrow timetable'],errs:ERRS.slice(-3)})")
        # clipping audit of the lead + every card
        for _ in range(12):   # a card mid-change is measured once it is still
          if not await pg.evaluate("()=>Object.values(RT).some(r=>r.busy)"):break
          await pg.wait_for_timeout(200)
        clip=await pg.evaluate("""()=>{const bad=[];document.querySelectorAll('main>section').forEach(s=>{if(!s.offsetParent)return;const c=s.getBoundingClientRect();s.querySelectorAll('*').forEach(e=>{if(!e.offsetParent&&getComputedStyle(e).position!=='fixed')return;if(e.matches('.cvb1,.cvb2'))return;const r=e.getBoundingClientRect();if(!r.width||!r.height)return;if(r.right>c.right+1.5||r.bottom>c.bottom+1.5||r.left<c.left-1.5||r.top<c.top-1.5){if(getComputedStyle(e).visibility!=='hidden')bad.push(s.id+' '+e.tagName+'.'+String(e.className&&e.className.baseVal!==undefined?e.className.baseVal:e.className).slice(0,20))}})});return [...new Set(bad)].slice(0,8)}""")
        cut=await pg.evaluate(TRUNC)
        if os.environ.get('SWEEP'):   # fit pass (16 Dec 2026): every page of every card, text cut by an ellipsis/clamp or clipped
          await pg.add_style_tag(content='*,*::before,*::after{animation-duration:0s!important;transition:none!important}')
          for key in await pg.evaluate("()=>Object.keys(RT).filter(k=>RT[k].items.length>1)"):
            n=await pg.evaluate("k=>RT[k].items.length",key)
            for i in range(min(n,12)):
              await pg.evaluate("([k,i])=>{const r=RT[k];r.i=i;paint(k);[...document.querySelectorAll('.fi.out')].forEach(o=>o.remove())}",[key,i]);await pg.wait_for_timeout(450)
              if os.environ.get('STRESS'):   # long real-world text: each text that could be cut gets ~40% more words, then the page's own fit runs
                await pg.evaluate("""()=>{document.querySelectorAll('main *').forEach(e=>{if(!e.offsetParent)return;const s=getComputedStyle(e);if(!(s.textOverflow==='ellipsis'||s.webkitLineClamp!=='none'))return;
                  const t=[...e.childNodes].find(n=>n.nodeType===3&&n.textContent.trim().length>3);if(t&&!e.dataset.st){e.dataset.st=1;const w=t.textContent.trim().split(' ');t.textContent=t.textContent.trim()+' '+w.slice(0,Math.max(1,Math.ceil(w.length*.4))).join(' ')}});noCut(document.querySelector('main'))}""");await pg.wait_for_timeout(150)
              for c in await pg.evaluate(TRUNC):
                if c not in cut:cut.append(c+' ['+key+' p'+str(i)+']')
          SW.update(cut)
        if os.environ.get('ANIM'):   # what keeps moving forever in this moment (heat): name and where, visible ones only
          print('ANIM',name,o,await pg.evaluate("()=>{const L={};document.getAnimations().forEach(a=>{const t=a.effect&&a.effect.getTiming&&a.effect.getTiming();if(!t||t.iterations!==Infinity||a.playState!=='running')return;const el=a.effect.target;if(!el||!el.isConnected)return;const r=el.getBoundingClientRect();if(r.width<1||!el.checkVisibility||!el.checkVisibility({opacityProperty:true,visibilityProperty:true}))return;const k=(a.animationName||'?')+' @'+((el.closest('section,#ft,#nite,.tl')||{}).id||el.className||'');L[k]=(L[k]||0)+1});return L}"))
        if os.environ.get('LEADSHOT'):   # the Now lead card alone (design review)
          bb=await pg.evaluate("()=>{const l=document.querySelector('main').dataset.lead;const e=l==='bus'?$('bus'):l==='wx'?$('wx'):l==='vg'?$('vg'):null;if(!e)return null;const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height]}")
          if bb: await pg.screenshot(path=f'{O}lead_{name}_{o}.png',clip={'x':bb[0],'y':bb[1],'width':bb[2],'height':bb[3]})
        if os.environ.get('WXSHOT'):   # the weather card's pages, one picture each (design review)
          for k in range(await pg.evaluate("()=>RT.wx?RT.wx.items.length:0")):
            await pg.evaluate("k=>{RT.wx.i=k;paint('wx')}",k);await pg.wait_for_timeout(900);bb=await pg.evaluate("()=>{const r=$('wx').getBoundingClientRect();return r.width?[r.x,r.y,r.width,r.height]:null}")
            if bb: await pg.screenshot(path=f'{O}wx_{name}_{o}_{k}.png',clip={'x':bb[0],'y':bb[1],'width':bb[2],'height':bb[3]})
        await pg.screenshot(path=f'{O}{name}_{o}.png');out[name+'_'+o]=(st,clip,errs[:2]);print(name,o,st,'CLIP',clip,errs[:2],'CUT',cut);await ctx.close()
    await b.close()
SW=set()
asyncio.run(main())
if os.environ.get('SWEEP'):print('SWEEP',len(SW),'cut');[print('  ',c) for c in sorted(SW)]
