"""Waking up (24 Dec 2026): a tap on the night screen, a tap on the away screen, "I'm home today", and each screen ending by itself all play
the same unlock as the start-up. Checks every frame: the travelling clock starts on that screen's clock and lands on the clock tile (1.5 px),
there is never a bright or black flash of the wrong screen, the cards are at rest after it, nothing is left over, a second wake works too,
and Reduce Motion / Settings stay plain. FILM=1 saves frames. SLOW=6 slows the processor and prints the longest frame. Must print `wake ok`."""
import os,asyncio,json,io,time
HERE=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(HERE,'clip.py')).read().split('async def main')[0]);exec(open(os.path.join(HERE,'wxmock.py')).read().split('if __name__')[0])
from playwright.async_api import async_playwright
from PIL import Image
FILM=os.environ.get('FILM');SLOW=int(os.environ.get('SLOW','1'))
CASES={'away_home':('11:10',{},"$('nhd').click()"),'away_tap':('11:10',{},'tap'),'night_tap':('23:20',{},'tap'),'away_ends':('16:29',{},'@16:30:02'),'night_ends':('05:29',{},'@05:30:02'),
 'portrait':('11:10',{'vp':(863,1188)},"$('nhd').click()"),'ipad11':('23:20',{'vp':(1112,834)},'tap'),'reduce':('11:10',{'rm':1},"$('nhd').click()"),'twice':('23:20',{},'tap')}
INIT="""(()=>{try{localStorage.setItem('dimOn','22:00');localStorage.setItem('dimOff','05:30')}catch(e){}
 const D0=Date;window.OFFMS=new D0('2026-12-14T%s:10+13:00').getTime()-D0.now();class D2 extends D0{constructor(...a){a.length?super(...a):super(D0.now()+OFFMS)}static now(){return D0.now()+OFFMS}};window.Date=D2})()"""
REC="""()=>{window.LOG={f:[],fr:[]};const t0=performance.now();let l=t0;const nt=$('nth').getBoundingClientRect();LOG.from=[nt.left,nt.top+nt.height/2];LOG.away0=$('nite').classList.contains('away');
 const w=t=>{LOG.fr.push(Math.round(t-l));l=t;const b=document.querySelector('#boot .btime'),n=$('nite'),o=+getComputedStyle(n).opacity;
  if(b){const a=b.getAnimations().find(x=>x.effect.getKeyframes().some(k=>k.transform));if(a&&!LOG.land){const q=b.getBoundingClientRect();LOG.start=[q.left,q.top+q.height/2];const c=a.currentTime;a.currentTime=a.effect.getComputedTiming().endTime;
    const e=b.getBoundingClientRect(),h=$('th').getBoundingClientRect(),m=$('tn').getBoundingClientRect();LOG.land=[e.left,e.right,e.top+e.height/2];a.currentTime=c}LOG.ran=1}
  /* the time is always somewhere: on the old screen, travelling, or in the tile */
  const tv=b?+getComputedStyle(b).opacity:0,nv=o*+getComputedStyle($('nic')).opacity,mv=+getComputedStyle($('tm')).opacity;if(tv+nv+mv<.4)LOG.gap=(LOG.gap||0)+1;
  if(o>.03&&n.classList.contains('away')!==LOG.away0)LOG.flash=1;if(performance.now()-t0<2600)requestAnimationFrame(w)};requestAnimationFrame(w)}"""
async def main():
  bad=[];only=os.environ.get('ONLY','').split(',') if os.environ.get('ONLY') else list(CASES)
  async with async_playwright() as p:
    b=await p.chromium.launch()
    async def h(r):
      u=r.request.url
      if u.startswith('https://ipad.test/'):
        q=ROOT+FX(u.split('https://ipad.test/')[1].split('?')[0] or 'index.html');return await (r.fulfill(path=q) if os.path.exists(q) else r.fulfill(status=404,body=''))
      if 'open-meteo' in u:return await r.fulfill(body=json.dumps(mock()),content_type='application/json',headers={'access-control-allow-origin':'*'})
      await r.abort()
    for name in only:
      t,o,act=CASES[name];vp=o.get('vp',(1188,863));errs=[]
      ctx=await b.new_context(viewport={'width':vp[0],'height':vp[1]},service_workers='block',reduced_motion='reduce' if o.get('rm') else 'no-preference');pg=await ctx.new_page();pg.on('pageerror',lambda e:errs.append(str(e)[:160]))
      await pg.route('**/*',h);await pg.add_init_script(INIT%t);await pg.goto('https://ipad.test/index.html');await pg.wait_for_timeout(4500)
      if not await pg.evaluate("()=>DM.on&&document.body.classList.contains('nite')"):bad.append(name+': did not start on the night or away screen');continue
      if SLOW>1:await (await ctx.new_cdp_session(pg)).send('Emulation.setCPUThrottlingRate',{'rate':SLOW})
      for turn in range(2 if name=='twice' else 1):
        if turn:await pg.evaluate("()=>{DM.awake=0;dimCalc()}");await pg.wait_for_timeout(2200)
        await pg.evaluate(REC);sh=[]
        if act=='tap':await pg.mouse.click(vp[0]*.7,vp[1]*.6)
        elif act[0]=='@':await pg.evaluate("t=>{OFFMS+=new Date('2026-12-14T'+t+'+13:00').getTime()-Date.now();minuteChecks()}",act[1:])
        else:await pg.evaluate("()=>{%s}"%act)
        if FILM:
          t0=time.time()
          while time.time()-t0<1.5:sh.append(Image.open(io.BytesIO(await pg.screenshot(type='jpeg',quality=80))))
        await pg.wait_for_timeout(3000)
        r=await pg.evaluate("()=>({L:LOG,on:DM.on,boot:!!$('boot'),cls:document.documentElement.className,nite:document.body.classList.contains('nite'),away:$('nite').classList.contains('away'),vis:getComputedStyle($('nite')).visibility,op:[...document.querySelectorAll('#app>*')].filter(e=>e.offsetParent).map(e=>+getComputedStyle(e).opacity),tm:+getComputedStyle($('tm')).opacity,an:document.getAnimations().filter(a=>a.playState==='running'&&a.effect.target&&a.effect.target.parentElement&&a.effect.target.parentElement.id==='app').length,bt:document.documentElement.style.getPropertyValue('--bt'),cards:[...document.querySelectorAll('#app>section')].filter(e=>e.offsetParent).length})")
        L=r['L'];fin=await pg.evaluate("()=>{const h=$('th').getBoundingClientRect(),m=$('tn').getBoundingClientRect();return [h.left,m.right,h.top+h.height/2]}")
        if L.get('land'):L['land']=[round(a-b,2) for a,b in zip(L['land'],fin)]
        fr=L['fr'][:70];print(name,turn or '','| from',L.get('from'),'start',L.get('start'),'land',L.get('land'),'| longest frame',max(fr[1:55] or [0]),'over 34ms:',sum(x>34 for x in fr[1:55]),errs[:2])
        if o.get('rm'):
          if L.get('ran'):bad.append(name+': should be plain')
        else:
          if not L.get('land') or max(map(abs,L['land']))>1.5:bad.append(f"{name}: lands off {L.get('land')}")
          if L.get('start') and (abs(L['start'][0]-L['from'][0])>vp[0]*.12 or abs(L['start'][1]-L['from'][1])>vp[1]*.12):bad.append(f"{name}: starts away from the clock {L['start']} {L['from']}")
        if L.get('gap',0)>0 and not o.get('rm'):bad.append(f"{name}: no time on screen for {L['gap']} frames")
        if L.get('flash'):bad.append(name+': the wrong screen flashed')
        if r['on'] or r['boot'] or 'waking' in r['cls'] or r['nite'] or r['away'] or r['vis']!='hidden' or r['an'] or r['tm']<1 or r['bt'] or min(r['op'])<1 or r['cards']<3:bad.append(name+': left over '+json.dumps({k:v for k,v in r.items() if k!='L'}))
        if errs:bad.append(name+': '+errs[0])
        if sh:
          k=[sh[int(i*(len(sh)-1)/11)] for i in range(12)];k=[i.resize((480,int(i.height*480/i.width))) for i in k];S=Image.new('RGB',(1920,k[0].height*3))
          for i,im in enumerate(k):S.paste(im,(i%4*480,i//4*k[0].height))
          S.save(f'{OUT}/wake_{name}.png')
      await ctx.close()
    await b.close()
  print('wake ok' if not bad else 'wake FAILED\n'+'\n'.join(bad))
asyncio.run(main())
