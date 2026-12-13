"""Pocket (remote.html) screenshots with fake iPad snapshots: each hero (commute, cancelled, live match, tomorrow, weather by day/night),
the Rain and iPad tabs, the start-up and not-paired screens, at 375/390/430 wide. Checks nothing spills sideways. Must print 'pocket problems []'."""
import os,asyncio,time
from playwright.async_api import async_playwright
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..'))+'/';OUT=os.environ.get('OUT','/tmp/glance-shots');os.makedirs(OUT,exist_ok=True)
SHOTS=os.environ.get('SHOTS')   # screenshot tests: a fixed clock (Mon 14 Dec 2026 10:00 NZ) and no animations, so two runs match
FIX=1797195600
now=FIX if SHOTS else int(time.time());ms=(lambda:FIX*1000) if SHOTS else (lambda:int(time.time()*1000))
H=[dict(l=l,k=k,d=1,t=t,p=p) for l,k,t,p in [('Now','part',17,0),('11am','part',18,10),('12pm','cloud',18,20),('1pm','cloud',19,30),('2pm','rain',18,60),('3pm','rain',17,80),('4pm','cloud',17,40)]]
def pk(**o):
  b=dict(v=2,at=ms(),bt=ms(),k='day',hd=False,nb=False,
    bus=dict(st='Test Street',wm=4,n=dict(r='24R',e=now+9*60+20,lv=1,lt=80,aw=6,o=now+42*60,on=23,of='Britomart'),n2=dict(r='24B',e=now+21*60)),cx=[],
    w=dict(t=17,fl=16,l='Partly cloudy',k='part',d=1,hi=21,lo=13,uv=7,wind=14,nx='Rain from 2pm',h=H),home=dict(at='4:30pm',t=19,k='cloud',p=20),
    tw=dict(k='rain',hi=19,lo=12,x='Rain from 3pm'),sun=[351,1232],bins=None,
    mk=dict(o=0,q=[dict(s='VOO',c=612.4,dp=0.42),dict(s='VEU',c=68.12,dp=-0.31)]),
    vg=dict(k='next',a='Sentinels',b='Shopify Rebellion',sa='–',sb='–',ev='Red Bull Home Ground 2026',ts=ms()+26*3600*1000,la='',lb='',fa=1),
    nw=[dict(t='Firefighters battling three blazes in Havelock North',l='https://www.rnz.co.nz/news/a',c='national'),dict(t='Auckland’s new bus network changes start next month with more frequent routes',l='https://www.rnz.co.nz/news/b',c='auckland'),dict(t='Government announces review of fuel taxes',l='https://www.rnz.co.nz/news/c',c='politics')])
  b.update(o);return b
ST={'p':False,'ty':'muffled','v':'1','end':0,'night':False,'hd':False,'up':ms()-120000,'t':ms()}
CASES=[('commute',pk(k='wake')),('cancel',pk(k='wake',cx=[dict(r='24B',a=now+15*60)])),('day',pk(nt=[dict(k='al',ti='Detour on Dominion Road',x="Won't stop at Test Street",tag='Detour',r='24B',b='Tue',n='15',m='Dec',tm='4:05pm',ph=0),dict(k='tt',ti='Fewer 24B buses',x='16 fewer trips',tag='Timetable',r='24B',b='Thu–Fri',n='17–18',m='Dec',tm='',ph=0)])),('clear',pk(nt=[])),
  ('live',pk(vg=dict(k='live',a='Sentinels',b='FNATIC',sa='1',sb='1',ev='Red Bull Home Ground 2026 · Grand Final',ts=ms(),la='',lb='',fa=1))),
  ('evening',pk(k='eve',w=dict(pk()['w'],d=0,k='sun',l='Clear night',t=14),tom=dict(l=7*60+3,m=7*60+8,r='24R'),bins=dict(w='tonight',n=['Rubbish','Recycling']),home=None)),
  ('weekend',pk(k='wkd',nb=True,home=None,w=dict(pk()['w'],k='rain',l='Showers',nx='Rain until 3pm'))),('setup',dict(v=2,at=ms(),k='day',need='key',hd=False,nb=False)),('stale',pk(at=ms()-35*60000,nt=[dict(k='tt',ti='Fewer 24B buses',x='16 fewer trips',tag='Timetable',r='24B',b='Thu',n='17',m='Dec',tm='',ph=0)]))]
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();bad=[]
    async def r(rt):
      u=rt.request.url
      if u.startswith('https://ipad.test/'):
        f=ROOT+u.split('https://ipad.test/')[1].split('?')[0].split('#')[0];return await (rt.fulfill(path=f) if os.path.exists(f) else rt.fulfill(status=404))
      await rt.abort()
    for w,h in [(390,844),(375,667),(430,932)]:
      ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,service_workers='block')
      if SHOTS:await ctx.add_init_script("(()=>{const off=%d-Date.now(),R=Date;class F extends R{constructor(...a){a.length?super(...a):super(R.now()+off)}static now(){return R.now()+off}};window.Date=F;addEventListener('DOMContentLoaded',()=>{const st=document.createElement('style');st.textContent='*,*::before,*::after{animation-duration:0s!important;animation-delay:0s!important;animation-iteration-count:1!important;transition:none!important;caret-color:transparent!important}';document.head.appendChild(st)})})();"%(FIX*1000))
      await ctx.route('**/*',r);pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
      await pg.goto('https://ipad.test/remote.html#t=tdbtest&k=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA')
      if w==390:await pg.wait_for_timeout(500);await pg.screenshot(path=f'{OUT}/pocket-boot.png')
      await pg.wait_for_timeout(1800)
      for name,snap in CASES:
        await pg.evaluate("([p,s])=>{PK=p;S=s;lastS=Date.now();show();tab('today');TH='';renderToday()}",[snap,ST]);await pg.wait_for_timeout(400)
        over=await pg.evaluate("()=>[...document.querySelectorAll('.pg.on *,.tabs *')].filter(e=>{const r=e.getBoundingClientRect();if(!r.width)return false;const cs=getComputedStyle(e);return r.right>innerWidth+.5||r.left<-.5||(e.scrollWidth>e.clientWidth+1&&cs.overflow!=='hidden'&&cs.textOverflow!=='ellipsis'&&!/^(svg|path|circle|rect)$/i.test(e.tagName))}).map(e=>(e.className&&e.className.baseVal!==undefined?e.className.baseVal:e.className)||e.tagName)")
        if over:bad.append((w,name,over[:5]))
        await pg.screenshot(path=f'{OUT}/pocket-{w}-{name}.png',full_page=True)
      if w==390:   # an older iPad that answers without a day, and a snapshot that failed
        await pg.evaluate("s=>{PK=null;noPk=1;S=s;lastS=Date.now();tab('today');TH='';renderToday()}",ST);await pg.wait_for_timeout(300);await pg.screenshot(path=f'{OUT}/pocket-390-old.png')
        await pg.evaluate("()=>{PK={v:2,at:Date.now(),k:'',err:'x is undefined'};TH='';renderToday()}");await pg.wait_for_timeout(300);await pg.screenshot(path=f'{OUT}/pocket-390-err.png')
      for t in ['rain','ipad']:
        await pg.evaluate("([t,s])=>{S=Object.assign({},s,{p:true,end:Date.now()+47*6e4});show();tab(t)}",[t,ST]);await pg.wait_for_timeout(400);await pg.screenshot(path=f'{OUT}/pocket-{w}-{t}.png',full_page=True)
      if errs:bad.append((w,'errors',errs))
      await ctx.close()
    ctx=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=2);await ctx.route('**/*',r)
    pg=await ctx.new_page();await pg.goto('https://ipad.test/remote.html');await pg.wait_for_timeout(1800);await pg.screenshot(path=f'{OUT}/pocket-pair.png')
    print('pocket problems',bad)
asyncio.run(main())
