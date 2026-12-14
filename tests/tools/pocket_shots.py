"""Pocket 2 (remote.html) screenshots: every tab and state at the iPhone 17 (402 wide), the smallest (375) and the Pro Max (440).
Serves the test news and Valorant data (match times moved next to the fake clock, Sentinels given an upcoming match), a fake
Open-Meteo forecast and fake iPad answers (PK/S). Checks nothing spills sideways or gets cut off. Must print "pocket problems []".
SHOTS=1: fixed clock (Mon 14 Dec 2026 10:00 NZ) and every animation jumps to its end state, for shots.py."""
import asyncio,os,json,time,datetime as D,io
from playwright.async_api import async_playwright
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..'))+'/';OUT=os.environ.get('OUT','/tmp/glance-shots');os.makedirs(OUT,exist_ok=True)
NZ=D.timezone(D.timedelta(hours=13))
SHOTS=os.environ.get('SHOTS')
FIX=int(D.datetime(2026,12,14,10,0,tzinfo=NZ).timestamp())
NOW=FIX if SHOTS else int(time.time())
ms=lambda h=0:int((NOW+h*3600)*1000)
FX=ROOT+'tests/fixtures/data/'
def photo():   # a soft photo-like placeholder for news pictures
  try:
    from PIL import Image,ImageDraw
    im=Image.new('RGB',(800,500));d=ImageDraw.Draw(im)
    for y in range(500):d.line([(0,y),(800,y)],fill=(int(40+y*.16),int(70+y*.2),int(110+y*.12)))
    d.ellipse((520,90,700,270),fill=(255,214,160));d.rectangle((0,380,800,500),fill=(34,52,44))
    b=io.BytesIO();im.save(b,'JPEG',quality=82);return b.getvalue()
  except Exception:return open(ROOT+'icons/glance-512.png','rb').read()
PHOTO=photo()
def news():
  j=json.load(open(FX+'newsimg.json'));cats=['national','political','world','ldr','national','world','political','national']
  for i,x in enumerate(j.get('rnz',[])):x['p']=ms(-0.5-i*1.3);x['c']=cats[i%len(cats)]
  for i,x in enumerate(j.get('tr',[])):x['ts']=ms(-2-i*3)
  return j
def val(live=False):
  j=json.load(open(FX+'valorant.json'))
  for i,m in enumerate(j.get('upcoming',[])):m['ts']=ms(3+i*5)
  for i,m in enumerate(j.get('results',[])):m['ts']=ms(-5-i*6)
  for k in ('xu','fu'):
    for i,m in enumerate(j.get(k,[])):m['ts']=ms(20+i*7)
  sen={'id':'9001','a':'Sentinels','b':'G2 Esports','sa':'–','sb':'–','ev':'VCT 2027: Americas Kickoff','ph':'Playoffs–Upper Final','ts':ms(26),'bo':'3'}
  j.setdefault('fu',[]).insert(0,sen);j.setdefault('fr',[]).insert(0,{'id':'9000','a':'Sentinels','b':'FNATIC','sa':'2','sb':'1','ev':'Red Bull Home Ground 2026','ph':'Main Event–Semifinals','ts':ms(-30)})
  if live:j['live']=[dict(sen,sa='1',sb='1',ts=ms(-1))]
  j['updated']=time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime(NOW-120))
  return j
def wx(rain=False,hr=0):   # a forecast from the day before the case's clock to three days after it
  b=D.datetime.fromtimestamp(ms(hr)/1000,NZ).replace(hour=0,minute=0,second=0,microsecond=0)-D.timedelta(days=1)
  H=[b+D.timedelta(hours=n) for n in range(120)];import math
  T=[round(16+5*math.sin((h.hour-9)/24*2*math.pi),1) for h in H]
  code=[(63 if rain and 15<=h.hour<=19 else 3 if 12<=h.hour<=14 else 2 if 7<=h.hour<=18 else 0) for h in H]
  pp=[(75 if rain and 15<=h.hour<=19 else 20 if 12<=h.hour<=14 else 5) for h in H]
  return {'hourly':{'time':[int(h.timestamp()) for h in H],'temperature_2m':T,'apparent_temperature':[t-1.5 for t in T],'precipitation_probability':pp,
    'precipitation':[1.2 if p>60 else 0 for p in pp],'weather_code':code,'wind_speed_10m':[14]*len(H),'is_day':[1 if 6<=h.hour<=20 else 0 for h in H]}}
def pk(**o):
  b=dict(v=2,at=ms(),k='day',hd=False,nb=False,bins=None,p2=dict(loc=[-36.88,174.72],ae='16:30',co='06:30',wk=4,fav=['Sentinels']),
    nt=[dict(k='al',ti='Detour on Dominion Road',x="Won't stop at Test Street",tag='Detour',r='24B',b='Tue',n='15',m='Dec',tm='4:05pm',ph=0),dict(k='tt',ti='Fewer 24B buses',x='16 fewer trips',tag='Timetable',r='24B',b='Thu',n='17',m='Dec',tm='',ph=0)])
  b.update(o);return b
ST={'p':False,'ty':'muffled','v':'1','end':0,'night':False,'hd':False,'up':ms()-120000,'t':ms()}
# (name, tab, clock offset in hours from Mon 10am, PK, S, rain forecast, live match, extra js)
BIG="""const st=document.createElement('style');st.textContent='html{font-size:23px!important}';document.head.appendChild(st);bigText();for(const k in HC)delete HC[k];render()"""
CASES=[('today','today',0,pk(),ST,False,False,''),
  ('today-rain','today',0,pk(bins=dict(w='tonight',n=['Rubbish','Recycling'])),ST,True,False,''),
  ('today-evening','today',10,pk(nt=[]),ST,False,False,''),
  ('today-weekend','today',-48,pk(nt=[]),ST,False,False,''),
  ('news','news',0,pk(),ST,False,False,''),
  ('news-transport','news',0,pk(),ST,False,False,"document.querySelector('[data-sec=transport]').click()"),
  ('news-story','news',0,pk(),ST,False,False,"document.querySelector('[data-sec=top]').click();document.querySelector('.story.big').click()"),
  ('vct','vct',0,pk(),ST,False,False,''),
  ('vct-live','vct',0,pk(),ST,False,True,''),
  ('home','home',0,pk(),dict(ST,p=True,end=ms(0.8),night=False,hd=True),False,False,''),
  ('home-off','home',0,pk(),ST,False,False,''),
  # the iPhone's text size turned up (Dynamic Type xxxLarge: body 23 pt)
  ('today-bigtext','today',0,pk(bins=dict(w='tonight',n=['Rubbish','Recycling'])),ST,True,False,BIG),
  ('vct-bigtext','vct',0,pk(),ST,False,True,BIG),
  ('news-bigtext','news',0,pk(),ST,False,False,BIG),
  ('home-bigtext','home',0,pk(),dict(ST,p=True,end=ms(0.8)),False,False,BIG)]
FREEZE="*,*::before,*::after{animation-duration:0s!important;animation-delay:0s!important;animation-iteration-count:1!important;transition:none!important;caret-color:transparent!important}"
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();bad=[]
    for w,h in [(402,874),(375,667),(440,956)]:
      for name,tb,hr,P,S,rain,live,js in CASES:
        if w!=402 and (name in ('today-weekend','news-transport','home-off') or 'bigtext' in name):continue
        ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,service_workers='block',timezone_id='Pacific/Auckland',has_touch=True,is_mobile=True)
        t0=ms(hr)
        await ctx.add_init_script("(()=>{let off=%d-Date.now();const R=Date;class F extends R{constructor(...a){a.length?super(...a):super(R.now()+off)}static now(){return R.now()+off}};window.Date=F;"%t0+
          ("addEventListener('DOMContentLoaded',()=>{const st=document.createElement('style');st.textContent='%s';document.head.appendChild(st)});"%FREEZE if SHOTS else '')+
          "try{localStorage.setItem('p2tab','%s')}catch(e){}})();"%tb)
        NJ,VJ,WJ=json.dumps(news()),json.dumps(val(live)),json.dumps(wx(rain,hr))
        def mkr(NJ,VJ,WJ):
         async def r(rt):
           u=rt.request.url
           if u.startswith('https://ipad.test/'):
             f=ROOT+u.split('https://ipad.test/')[1].split('?')[0].split('#')[0];return await (rt.fulfill(path=f) if os.path.exists(f) else rt.fulfill(status=404))
           if 'raw.githubusercontent.com' in u:
             if 'newsimg.json' in u:return await rt.fulfill(body=NJ,content_type='application/json')
             if 'valorant.json' in u:return await rt.fulfill(body=VJ,content_type='application/json')
             if '/data/logos/' in u:
               f=FX+'logos/'+u.split('/data/logos/')[1].split('?')[0];return await (rt.fulfill(path=f) if os.path.exists(f) else rt.fulfill(status=404))
             return await rt.fulfill(status=404)
           if 'api.open-meteo.com' in u:return await rt.fulfill(body=WJ,content_type='application/json')
           if u.startswith('https://ntfy.sh/'):return await rt.fulfill(status=200,body='',content_type='text/plain')
           if u.startswith('https://') and rt.request.resource_type=='image':return await rt.fulfill(body=PHOTO,content_type='image/jpeg')
           await rt.abort()
         return r
        await ctx.route('**/*',mkr(NJ,VJ,WJ));pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('https://ipad.test/remote.html#t=tdbtest&k=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA');await pg.wait_for_timeout(1500)
        await pg.evaluate("([p,s])=>{PK=p;S=s;lastS=Date.now();for(const k in HC)delete HC[k];render()}",[P,S]);await pg.wait_for_timeout(500)
        if js:await pg.evaluate("()=>{"+js+"}");await pg.wait_for_timeout(700)
        over=await pg.evaluate("""()=>{const sel=document.querySelector('.sheet.on')?'.sht *':'.pg.on *,.tabs *';return [...document.querySelectorAll(sel)].filter(e=>{const r=e.getBoundingClientRect();if(!r.width||e.closest('.chips'))return false;const cs=getComputedStyle(e);
          if(r.right>innerWidth+.5||r.left<-.5)return true;const clip=cs.textOverflow==='ellipsis'||cs.webkitLineClamp!=='none'||e.closest('.tl');return !clip&&cs.overflow!=='visible'&&e.scrollWidth>e.clientWidth+1&&!['IMG','svg','INPUT'].includes(e.tagName)}).map(e=>e.className+':'+(e.textContent||'').slice(0,24))}""")
        if over:bad.append((w,name,over[:5]))
        if errs:bad.append((w,name,'errors',errs[:3]))
        if 'story' in name:await pg.screenshot(path=f'{OUT}/pocket-{w}-{name}.png')
        else:
          await pg.screenshot(path=f'{OUT}/pocket-{w}-{name}-top.png')   # what the phone shows first, tab bar and all
          await pg.add_style_tag(content='.tabs,.toast,.edge,.nav{display:none!important}');await pg.screenshot(path=f'{OUT}/pocket-{w}-{name}.png',full_page=True)
        await ctx.close()
    # not paired: News, VCT and the forecast still work; Home explains pairing
    ctx=await b.new_context(viewport={'width':402,'height':874},device_scale_factor=2,timezone_id='Pacific/Auckland',service_workers='block')
    async def r2(rt):
      u=rt.request.url
      if u.startswith('https://ipad.test/'):
        f=ROOT+u.split('https://ipad.test/')[1].split('?')[0].split('#')[0];return await (rt.fulfill(path=f) if os.path.exists(f) else rt.fulfill(status=404))
      if 'newsimg.json' in u:return await rt.fulfill(body=json.dumps(news()),content_type='application/json')
      if 'valorant.json' in u:return await rt.fulfill(body=json.dumps(val()),content_type='application/json')
      if 'api.open-meteo.com' in u:return await rt.fulfill(body=json.dumps(wx()),content_type='application/json')
      if rt.request.resource_type=='image' and u.startswith('https://'):return await rt.fulfill(body=PHOTO,content_type='image/jpeg')
      await rt.abort()
    await ctx.add_init_script("(()=>{let off=%d-Date.now();const R=Date;class F extends R{constructor(...a){a.length?super(...a):super(R.now()+off)}static now(){return R.now()+off}};window.Date=F;"%ms()+
      ("addEventListener('DOMContentLoaded',()=>{const st=document.createElement('style');st.textContent='%s';document.head.appendChild(st)});"%FREEZE if SHOTS else '')+"try{localStorage.setItem('p2tab','home')}catch(e){}})();")
    await ctx.route('**/*',r2);pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('https://ipad.test/remote.html');await pg.wait_for_timeout(1800);await pg.screenshot(path=f'{OUT}/pocket-pair.png')
    await pg.click('[data-p=today]');await pg.wait_for_timeout(600);await pg.screenshot(path=f'{OUT}/pocket-pair-today.png',full_page=True)
    if errs:bad.append(('pair','errors',errs[:3]))
    if not SHOTS:
      ctx2=await b.new_context(viewport={'width':402,'height':874},device_scale_factor=2,timezone_id='Pacific/Auckland');await ctx2.route('**/*',r2)
      pg=await ctx2.new_page();await pg.goto('https://ipad.test/remote.html');await pg.wait_for_timeout(450);await pg.screenshot(path=f'{OUT}/pocket-boot.png')
    print('pocket problems',bad)
asyncio.run(main())
