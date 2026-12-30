"""Night rain (30 Dec 2026, js/rain.js): lands on the digits, follows the real rain and wind, runs all night, stops when it isn't seen, and
every failure ends in the softer rain. FILM=1 saves frames. Must print `rain ok`."""
import os,io,json,asyncio
HERE=os.path.dirname(os.path.abspath(__file__));S=open(os.path.join(HERE,'smart.py')).read();exec(S.split('\nasync def main')[0],globals())
SET="([code,mm,wind,deg])=>{WX.code=code;IS.W.kind=code>50?'rain':'part';IS.W.wind=wind;IS.W.gust=wind;IS.W.deg=deg;const n=Date.now();IS.W.m15=[0,1,2].map(i=>({t:n-6e5+i*9e5,mm:mm/4}));DM.sig='';if(DM.on)niteSky()}"
async def main():
  bad=[];errs=[]
  def want(n,got,exp):
    ok=exp(got) if callable(exp) else got==exp;print(('ok  ' if ok else 'BAD ')+n,json.dumps(got)[:260])
    if not ok:bad.append(n)
  async with async_playwright() as p:
    b=await p.chromium.launch(args=[] if os.environ.get('ENGINE')=='webkit' else ['--use-gl=swiftshader','--enable-unsafe-swiftshader'])
    async def h(r):
      u=r.request.url
      if u.startswith('https://ipad.test/'):
        q=ROOT+FX(u.split('https://ipad.test/')[1].split('?')[0] or 'index.html');return await (r.fulfill(path=q) if os.path.exists(q) else r.fulfill(status=404,body=''))
      await r.abort()
    async def page(init='',**k):
      c=await b.new_context(service_workers='block',viewport={'width':1188,'height':863},**k);pg=await c.new_page();pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
      if init:await pg.add_init_script(init)
      await pg.route('**/*',h);await pg.goto('https://ipad.test/index.html');await pg.evaluate("()=>{for(const [k,v] of Object.entries({dimOn:'',away:'0',cardq:'0',nbr:'100'}))localStorage.setItem(k,v)}");await pg.reload();await pg.wait_for_timeout(3500)
      await pg.evaluate(WX,[[],'part',22,22]);await pg.evaluate(SET,[63,3,20,270]);await pg.evaluate("()=>{dimCalc=()=>{};setDim(true)}");await pg.wait_for_timeout(2600);return pg
    pg=await page();js=pg.evaluate
    st=lambda:js("()=>({canvas:!!document.querySelector('#nrw canvas'),soft:NR.soft,hit:NR.hit||0,run:!!(NR.tm||NR.ra),err:NR.no})")
    want('it lands: drawn by the graphics chip, digits found',await st(),lambda g:g['canvas'] and not g['soft'] and g['hit']>150 and g['run'])
    # ink near the tops of the digits against the same strip higher up: splashes are there
    async def ink(sel=None):
      im=Image.open(io.BytesIO(await js("async()=>{const b=await new Promise(r=>requestAnimationFrame(r));const c=document.createElement('canvas');c.width=NR.cv.width;c.height=NR.cv.height;nrFrame(performance.now());c.getContext('2d').drawImage(NR.cv,0,0);return c.toDataURL().split(',')[1]}") and __import__('base64').b64decode(await js("()=>{const c=document.createElement('canvas');c.width=NR.cv.width;c.height=NR.cv.height;nrFrame(performance.now());c.getContext('2d').drawImage(NR.cv,0,0);return c.toDataURL().split(',')[1]}")))).convert('RGBA');return im
    async def count(n=6):
      t=0
      for _ in range(n):
        im=await ink();a=im.getchannel('A');t+=sum(a.histogram()[40:]);await pg.wait_for_timeout(60)
      return t//n
    mid=await count()
    await js("()=>{NR.lv=NR.tlv=.15}");lo=await count();await js("()=>{NR.lv=NR.tlv=2}");hi=await count()
    want('drizzle, rain, downpour: clearly different',[lo,mid,hi],lambda g:g[0]*2<g[1] and g[1]*1.5<g[2])
    im=await ink();box=await js("()=>{const r=$('nit').getBoundingClientRect();return[r.left,r.top,r.right,r.bottom]}")
    want('heaviness from the millimetres',[await js("mm=>{const n=Date.now();IS.W.m15=[{t:n-6e5,mm:mm/4},{t:n+3e5,mm:mm/4}];return +nrLevel().toFixed(2)}",m) for m in (.3,2,8,30)],lambda g:g==sorted(g) and g[0]<.5 and .9<g[1]<1.5 and g[3]==2)
    want('the wind: from the west, the east, still',[await js("([w,d])=>{IS.W.wind=IS.W.gust=w;IS.W.deg=d;return +nrLean().toFixed(2)}",x) for x in ([40,270],[40,90],[0,0],[200,270])],lambda g:g[0]>.1 and g[1]<-.1 and abs(g[2])<.06 and g[3]<=.32)
    # what an eye gets from 5 ft: one dot of the picture there is about two of the page's pixels. The falling drops themselves, in the bands
    # beside the clock where nothing else is drawn, at the night brightness people use (30 Dec 2026: only the splashes could be seen)
    async def seen(nbr,code,mm):
      await js("n=>{LS.s('nbr',n);niteRender()}",nbr);await js(SET,[code,mm,20,270]);await js("()=>{NR.lv=NR.tlv}");await pg.wait_for_timeout(500);t=0
      for _ in range(3):
        im=Image.open(io.BytesIO(await pg.screenshot(scale='css'))).convert('L');w,hh=im.size;im=im.resize((w//2,hh//2),Image.BOX);w,hh=im.size
        for x0,x1 in((0,.2),(.8,1)):
          q=im.crop((int(w*x0),int(hh*.12),int(w*x1),int(hh*.6))).tobytes();m=sorted(q)[len(q)//2];t+=sum(v>=m+12 for v in q)/len(q)
        await pg.wait_for_timeout(120)
      return round(t/6*1000,1)
    see={k:await seen(*v) for k,v in {'drizzle 25%':('25',51,.2),'drizzle 50%':('50',51,.2),'light 50%':('50',61,1),'rain 50%':('50',63,3),'rain 100%':('100',63,3)}.items()}
    want('the falling drops can be seen from 5 ft, thousandths of the sky',see,lambda g:min(g.values())>=2)
    if os.environ.get('FILM'):await js(SET,[51,.2,20,270]);await js("()=>{LS.s('nbr','50');niteRender();NR.lv=NR.tlv}");await pg.wait_for_timeout(400);await pg.screenshot(path=OUT+'/rain_real_drizzle.png')
    await js("()=>{LS.s('nbr','100');niteRender()}");await js(SET,[63,3,20,270])
    k=await js("()=>{const a=NR.key;$('ntn').textContent=$('ntn').textContent==='07'?'08':'07';return a}");await pg.wait_for_timeout(1500);want('a new minute: the digits are read again',await js("k=>NR.key!==k&&NR.hit>100",k),True)
    ms=await js("()=>{let t=performance.now();for(let i=0;i<200;i++)nrFrame(performance.now()+i*33);const r=(performance.now()-t)/200;NR.win=NR.wn=0;NR.slow=0;return +r.toFixed(3)}");want('the processor’s share of a frame, ms',ms,lambda g:g<2)
    # all night: the timer ends the sound, not the picture
    await js("()=>{DM.n0=Date.now()-3*36e5;rsTimer()}");want('the timer is over: the picture carries on, the sound is done',await js("()=>[$('nfx').classList.contains('nrz'),!!(NR.tm||NR.ra),rsOver()]"),[False,True,True])
    await js("()=>{LS.s('nrAll','0')}");want('unless you say so: off at once',await js("()=>{rsTimer();return[$('nfx').classList.contains('nrz'),!!(NR.tm||NR.ra)]}"),[True,False])
    await js("()=>{LS.s('nrAll','1');rsTimer()}");await pg.wait_for_timeout(200);want('and back',(await st())['run'],True)
    await js(SET,[2,0,10,0]);await pg.wait_for_timeout(200);want('it stops raining: gone, nothing left running',await js("()=>[!!document.getElementById('nrw'),!!(NR.tm||NR.ra)]"),[False,False])
    await js(SET,[63,3,20,270]);await pg.wait_for_timeout(300);want('rains again: back',(await st())['run'],True)
    await js("()=>{LS.s('nrStyle','a');nrStart()}");await pg.wait_for_timeout(300);want('Softer in Settings',await js("()=>[NR.soft,document.querySelectorAll('.nra').length,!!(NR.tm||NR.ra)]"),['your setting',3,False])
    if os.environ.get('FILM'):await pg.screenshot(path=OUT+'/rain_soft.png')
    await js("()=>{LS.s('nrStyle','b');nrStart()}");await pg.wait_for_timeout(300);want('and back to landing',await st(),lambda g:g['canvas'] and not g['soft'] and g['run'])
    if os.environ.get('FILM'):
      for i in range(4):await pg.screenshot(path=OUT+f'/rain_b{i}.png');await pg.wait_for_timeout(130)
    await js("()=>{NR.win=10001;NR.wn=50;NR.slow=2;nrFrame(performance.now()+NR.win)}");want('falling behind for half a minute: softer for the night',await js("()=>[NR.soft,document.querySelectorAll('.nra').length]"),['the iPad was falling behind',3])
    await js("()=>setDim(false)");await pg.wait_for_timeout(300);want('woken: nothing running',(await st())['run'],False)
    await js("()=>setDim(true)");await pg.wait_for_timeout(600);want('the next night tries again',await st(),lambda g:g['run'] and not g['soft'])
    await js("()=>setDim(false)");await pg.wait_for_timeout(300)
    await js("()=>document.dispatchEvent(new Event('visibilitychange'))");await pg.wait_for_timeout(300);want('back in view with the widgets up: still nothing',(await st())['run'],False)
    await js("()=>setDim(true)");await pg.wait_for_timeout(600)
    await js("()=>{NR.gl.getExtension('WEBGL_lose_context').loseContext()}");await pg.wait_for_timeout(400);want('graphics taken away: softer',await js("()=>[document.querySelectorAll('.nra').length,!!(NR.tm||NR.ra)]"),[3,False])
    await js("()=>{$('nite').classList.add('away');NR.why='';NR.no='';NR.gl=null;nrStart()}");await pg.wait_for_timeout(200);want('away screen: not running',(await st())['run'],False);await pg.context.close()
    pg=await page("HTMLCanvasElement.prototype.getContext=(o=>function(t,...a){return /webgl/.test(t)?null:o.call(this,t,...a)})(HTMLCanvasElement.prototype.getContext)");want('no graphics support: softer, no error',await pg.evaluate("()=>[NR.soft,document.querySelectorAll('.nra').length]"),['no graphics support',3]);await pg.context.close()
    pg=await page(reduced_motion='reduce');want('Reduce Motion: still, not blank',await pg.evaluate("()=>[NR.soft,document.querySelectorAll('.nra').length,document.querySelector('.nra i').getAnimations().filter(a=>a.playState==='running').length]"),lambda g:g[0]=='Reduce Motion is on' and g[1]==3 and g[2]==0);await pg.context.close()
    await b.close()
  if errs:bad.append('errors');print(errs)
  print('rain ok' if not bad else 'RAIN FAILED '+' · '.join(bad))
if __name__=='__main__':asyncio.run(main())
