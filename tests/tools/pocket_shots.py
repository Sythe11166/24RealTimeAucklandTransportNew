"""Pocket (remote.html) screenshots with a fake iPad snapshot: each tab and the main states, at phone sizes. Also checks nothing overflows."""
import os,asyncio,json,time
from playwright.async_api import async_playwright
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..'))+'/';OUT=os.environ.get('OUT','/tmp/glance-shots');os.makedirs(OUT,exist_ok=True)
now=int(time.time())
def pk(**o):
  b=dict(st='Test Street',off='Britomart',wm=4,k='wake',nb=False,hd=False,cx=[],at=int(time.time()*1000),
    L=[dict(r='24R',h='Britomart via Onehunga and Newmarket',e=now+9*60+20,s=now+8*60,lv=1,lt=80,aw=6,o=now+42*60,on=23),
       dict(r='24B',h='Britomart',e=now+21*60,s=now+21*60,lv=1,lt=0,aw=14,o=now+55*60,on=23),
       dict(r='24R',h='Britomart via Onehunga',e=now+36*60,s=now+36*60,lv=0,lt=0,aw=None),
       dict(r='24B',h='Britomart',e=now+52*60,s=now+52*60,lv=0,lt=0,aw=None)],
    w=dict(t=17,l='Partly cloudy',hi=21,lo=13,k='part',d=1,nx='Rain from 3pm'),tom=None);b.update(o);return b
ST={'p':False,'ty':'muffled','v':'1','end':0,'night':False,'up':int(time.time()*1000)-120000,'t':int(time.time()*1000)}
CASES=[('now',pk()),('go',pk(L=[dict(r='24R',h='Britomart via Onehunga',e=now+4*60+30,s=now+4*60,lv=1,lt=30,aw=2,o=now+38*60,on=23)]+pk()['L'][1:])),
  ('cancel',pk(cx=[dict(r='24B',a=now+15*60)])),('evening',pk(k='eve',tom=dict(l=7*60+21,m=7*60+28,r='24R'))),('weekend',pk(nb=True,k='wkd')),('need',{'need':'stop','at':int(time.time()*1000)})]
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();bad=[]
    for w,h in [(390,844),(375,667),(430,932)]:
      ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,service_workers='block')
      async def r(rt):
        u=rt.request.url
        if u.startswith('https://ipad.test/'):
          f=ROOT+u.split('https://ipad.test/')[1].split('?')[0].split('#')[0];return await (rt.fulfill(path=f) if os.path.exists(f) else rt.fulfill(status=404))
        await rt.abort()
      await ctx.route('**/*',r);pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
      await pg.goto('https://ipad.test/remote.html#t=tdbtest&k=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA');await pg.wait_for_timeout(800)
      for name,snap in CASES:
        await pg.evaluate("([p,s])=>{PK=p;S=s;lastS=Date.now();show();tab('now');renderNow()}",[snap,ST]);await pg.wait_for_timeout(350)
        over=await pg.evaluate("()=>[...document.querySelectorAll('.pg.on *,.top *,.tabs *')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.right>innerWidth+0.5||r.left<-0.5)||(e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).overflow!=='hidden'&&getComputedStyle(e).textOverflow!=='ellipsis'&&e.clientWidth)}).map(e=>e.className||e.tagName)")
        if over:bad.append((w,name,over[:4]))
        await pg.screenshot(path=f'{OUT}/pocket-{w}-{name}.png',full_page=True)
      for t in ['rain','ipad']:
        await pg.evaluate("t=>tab(t)",t);await pg.wait_for_timeout(350);await pg.screenshot(path=f'{OUT}/pocket-{w}-{t}.png',full_page=True)
      if errs:bad.append((w,'errors',errs))
      await ctx.close()
    # not paired
    ctx=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=2);await ctx.route('**/*',r)
    pg=await ctx.new_page();await pg.goto('https://ipad.test/remote.html');await pg.wait_for_timeout(600);await pg.screenshot(path=f'{OUT}/pocket-pair.png')
    print('pocket problems',bad)
asyncio.run(main())
