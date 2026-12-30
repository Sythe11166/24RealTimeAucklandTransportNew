"""A whole night, fast-forwarded (16 Dec 2026, owner: "does the tap keep the night for the entire night and stop the rain at the
right time?"). Night screen 10pm–5:30am, rain on, 2-hour timer. The page starts locked (Chromium told to need a gesture, like
iOS), a tap at 10:10pm unlocks it; the clock runs to 5:40am in 1-minute steps. Logged every 10 minutes: night screen up, rain
playing, its volume, the tap hint. Then a reload at 4:02am (the 4am reload or iOS dropping the page) to see what the timer does.
The sound stops at its timer; the picture carries on (owner, 30 Dec 2026). Audio files are replaced by a silent buffer (Chromium has no AAC). Must print `night ok`."""
import os,asyncio,datetime,json
HERE=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(HERE,'clip.py')).read().split('async def main')[0])
from playwright.async_api import async_playwright
TZ=datetime.timezone(datetime.timedelta(hours=13))
T0=datetime.datetime(2026,12,16,21,55,tzinfo=TZ)
END=os.environ.get('END','2')
INIT="""try{if(!sessionStorage.getItem('n')){sessionStorage.setItem('n','1');Object.entries(%s).forEach(([k,v])=>localStorage.setItem(k,v))}}catch(e){}"""%json.dumps({'away':'0','dimOn':'22:00','dimOff':'05:30','rsnd':'on','rsend':END,'rsvol':'2','rld':'','rldAt':str(0)})
STUB="""()=>{window.rsLoad=async()=>{if(RS.buf)return;RS.buf=RS.ctx.createBuffer(1,22050*4,22050);RS.bt=rsType();RS.ls=0;RS.le=4}}"""
STATE="""()=>({t:new Intl.DateTimeFormat('en-NZ',{timeZone:'Pacific/Auckland',hour:'numeric',minute:'2-digit'}).format(new Date()),nite:DM.on,body:document.body.classList.contains('nite'),
  play:!!RS.src&&!RS.fo,fade:!!RS.fo,gain:RS.g?+RS.g.gain.value.toFixed(3):null,ctx:RS.ctx?RS.ctx.state:'none',lock:RS.lock,hint:getComputedStyle($('nrt')).display!=='none',
  pic:!$('nfx').classList.contains('nrz'),endsAt:rsEndAt()?new Intl.DateTimeFormat('en-NZ',{timeZone:'Pacific/Auckland',hour:'numeric',minute:'2-digit'}).format(new Date(rsEndAt())):'',n0:DM.n0})"""
async def main():
  probs=[];log=[]
  async with async_playwright() as p:
    b=await p.chromium.launch(args=['--autoplay-policy=user-gesture-required'])
    async def h(r):
      u=r.request.url
      if u.startswith('https://ipad.test/'):
        q=u.split('https://ipad.test/')[1].split('?')[0] or 'index.html'
        pth=ROOT+FX(q);return await (r.fulfill(path=pth) if os.path.exists(pth) else r.fulfill(status=404,body=''))
      await r.abort()
    pg=await b.new_page(service_workers='block',viewport={'width':1188,'height':863});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)[:160]))
    await pg.add_init_script(INIT);await pg.clock.install(time=T0);await pg.route('**/*',h)
    await pg.goto('https://ipad.test/index.html');await pg.wait_for_timeout(2500);await pg.evaluate(STUB)
    async def S():   # the page may reload itself at 4am while we ask
      for _ in range(4):
        try:return await pg.evaluate(STATE)
        except Exception:await pg.wait_for_timeout(1500)
    async def run(mins,every=10,tap_at=None):
      for i in range(mins):
        await pg.clock.run_for(60000)
        st=await S()
        if tap_at and st['t']==tap_at:
          await pg.mouse.click(600,430);await pg.wait_for_timeout(400);await pg.clock.run_for(1000);st=await S();st['t']+=' (tap)'
        if i%every==0 or '(tap)' in st['t']:log.append(st);print(st['t'],'night' if st['nite'] else 'widgets',
          'RAIN' if st['play'] else 'fading' if st['fade'] else '-','gain',st['gain'],'ctx',st['ctx'],'hint' if st['hint'] else '','pic' if st['pic'] else '','ends',st['endsAt'])
    await run(4)                          # 9:59pm: before night
    await run(380,tap_at='10:10 pm')      # to 4:15am
    pre=await S()
    # what a reload does at 4:15am (the 4am reload, or iOS throwing the page away overnight)
    await pg.reload();await pg.wait_for_timeout(2500);await pg.evaluate(STUB);await pg.clock.run_for(65000)
    post=await S();print('after reload',post)
    await run(90)                         # to 5:45am
    fin=await pg.evaluate(STATE)
    await b.close()
  # checks
  def at(t):return next((x for x in log if x['t'].startswith(t)),None)
  a=at('10:20 pm');z=at('11:50 pm');y=at('12:20 am')
  if not(a and a['nite'] and a['play']):probs.append('rain not playing at 10:20pm '+str(a))
  if not(z and z['nite'] and z['play']):probs.append('rain not playing at 11:50pm '+str(z))
  if not(y and y['nite'] and not y['play'] and not y['fade']):probs.append('rain still on at 12:20am '+str(y))
  if any(not x['nite'] for x in log if x['t'][-2:]=='am' and not x['t'].startswith('5:3') and not x['t'].startswith('5:4') and '(tap)' not in x['t']):probs.append('night screen dropped during the night')
  if not post['nite']:probs.append('night screen not back after reload')
  if post['hint'] or post.get('play'):probs.append(f"after a 4am reload the rain sound wants to start again (hint {post['hint']}, ends {post['endsAt']})")
  if not post['pic'] or not(y and y['pic']):probs.append('the rain picture should carry on all night (owner, 30 Dec 2026)')
  if fin['nite']:probs.append('night screen still up at 5:45am')
  if errs:probs.append('errors '+str(errs[:3]))
  print('\n'.join(probs) if probs else 'night ok')
asyncio.run(main())
