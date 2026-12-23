"""Start-up (23 Dec 2026): the page unlocks. Real clock, mocked weather. Checks at several times and shapes: the first frame already shows
the right time and nearly the final sky; the big time lands on the clock tile's time (under 1.5 px); the cards never show before the
reveal and all are at rest after it; nothing is left over; it leaves by itself with a dead network, a slow one, a photo that fails, a
missing script (7 s), Reduce Motion and at night (a plain fade). FILM=1 saves frames to $OUT/boot_<case>.png. Must print `boot ok`."""
import os,asyncio,json,io,time
HERE=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(HERE,'clip.py')).read().split('async def main')[0]);exec(open(os.path.join(HERE,'wxmock.py')).read().split('if __name__')[0])
from playwright.async_api import async_playwright
from PIL import Image
FILM=os.environ.get('FILM');W=(1188,863)
CASES={'day':{'h':'11:10'},'sunset':{'h':'20:28'},'dawn':{'h':'05:50'},'night':{'h':'23:20','dim':'22:30','off':'05:30'},'late':{'h':'22:05'},'away':{'h':'11:10','away':'1'},'portrait':{'h':'11:10','vp':(863,1188)},'ipad11':{'h':'13:05','vp':(1112,834)},
 'reduce':{'h':'11:10','rm':1},'dead':{'h':'11:10','net':'dead'},'slow':{'h':'11:10','net':'slow'},'broken':{'h':'11:10','net':'broken'},'badphoto':{'h':'11:10','net':'photo'},'again':{'h':'11:10','twice':1}}
INIT="""(()=>{try{if(!localStorage.getItem('seen')){localStorage.setItem('seen','1');localStorage.setItem('away','%s');localStorage.setItem('dimOn','%s');localStorage.setItem('dimOff','%s')}}catch(e){}
 const D0=Date,off=new D0('2026-12-11T%s:10+13:00').getTime()-D0.now();class D2 extends D0{constructor(...a){a.length?super(...a):super(D0.now()+off)}static now(){return D0.now()+off}};window.Date=D2;
 window.LOG={};const el=()=>Math.round(performance.now());const A=Element.prototype.animate;Element.prototype.animate=function(...x){const a=A.apply(this,x);if(this.classList&&this.classList.contains('btime')){LOG.go=el();a.finished.then(()=>{},()=>{});const me=this;
   const chk=()=>{const t=a.effect.getComputedTiming();if(me.isConnected){const ct=a.currentTime;if(t.progress>.5)a.currentTime=t.endTime;   /* where it ends, not the last frame this computer drew */
    const q=me.getBoundingClientRect(),h=document.getElementById('th').getBoundingClientRect(),m=document.getElementById('tn').getBoundingClientRect();LOG.land=[q.left-h.left,q.right-m.right,(q.top+q.height/2)-(h.top+h.height/2)].map(v=>+v.toFixed(2));if(t.progress>.5)a.currentTime=ct;LOG.p=t.progress;requestAnimationFrame(chk)}};requestAnimationFrame(chk)}return a};
 const w=()=>{const b=document.getElementById('boot'),v=document.getElementById('wx');if(v){const o=+getComputedStyle(v).opacity;if(o>0&&LOG.card==null)LOG.card=el();if(o>0&&v.offsetParent&&document.getElementById('nite').classList.contains('on'))LOG.flash=1;const bt=b&&b.querySelector('.btime');if(bt&&bt.offsetParent)LOG.big=1}if(!b&&document.body&&v&&LOG.end==null)LOG.end=el();if(el()<12000)requestAnimationFrame(w)};requestAnimationFrame(w)})()"""
async def main():
  bad=[];only=os.environ.get('ONLY','').split(',') if os.environ.get('ONLY') else list(CASES)
  async with async_playwright() as p:
    b=await p.chromium.launch()
    for name in only:
      c=CASES[name];net=c.get('net');errs=[]
      async def h(r):
        u=r.request.url
        if u.startswith('https://ipad.test/'):
          q=u.split('https://ipad.test/')[1].split('?')[0] or 'index.html'
          if net=='broken' and q=='js/app.js':return await r.fulfill(status=404,body='')
          if q.startswith('data/'):
            if net=='dead':return await r.abort()
            if net=='slow':await asyncio.sleep(6)
          pth=ROOT+FX(q);return await (r.fulfill(path=pth) if os.path.exists(pth) else r.fulfill(status=404,body=''))
        if 'open-meteo' in u and net!='dead':
          if net=='slow':await asyncio.sleep(6)
          return await r.fulfill(body=json.dumps(mock()),content_type='application/json',headers={'access-control-allow-origin':'*'})
        await r.abort()
      vp=c.get('vp',W);ctx=await b.new_context(viewport={'width':vp[0],'height':vp[1]},service_workers='block',reduced_motion='reduce' if c.get('rm') else 'no-preference')
      pg=await ctx.new_page();pg.on('pageerror',lambda e:errs.append(str(e)[:160]));await pg.route('**/*',h);await pg.add_init_script(INIT%(c.get('away','0'),c.get('dim',''),c.get('off',''),c['h']))
      for k in range(2 if c.get('twice') else 1):
        await pg.goto('https://ipad.test/index.html',wait_until='commit');await pg.wait_for_selector('#boot',state='attached',timeout=4000);
        first=await pg.evaluate("()=>{const s=getComputedStyle(document.documentElement);return [s.getPropertyValue('--bt'),s.getPropertyValue('--bd'),s.getPropertyValue('--b2').trim()]}")
        shots=[]
        if FILM:
          t0=time.time()
          while time.time()-t0<4:shots.append(Image.open(io.BytesIO(await pg.screenshot(type='jpeg',quality=80))));await asyncio.sleep(.02)
        await pg.wait_for_timeout(11000 if net=='broken' else 9000 if net=='slow' else 5200)
      r=await pg.evaluate("()=>({log:LOG,boot:!!$('boot'),cls:document.documentElement.className,on:BOOT.on,an:document.getAnimations().filter(a=>a.playState==='running'&&a.effect.target&&a.effect.getTiming().iterations!==Infinity&&a.effect.target.parentElement&&a.effect.target.parentElement.id==='app').length,op:[...document.querySelectorAll('#app>*')].filter(e=>e.offsetParent).map(e=>+getComputedStyle(e).opacity),tm:+getComputedStyle($('tm')).opacity,time:$('th').textContent+':'+$('tn').textContent,b2:getComputedStyle(document.documentElement).getPropertyValue('--b2').trim(),nite:document.body.classList.contains('nite'),rl:document.querySelectorAll('.rl').length})")
      L=r['log'];print(name,first[0],first[1],'| reveal',L.get('go'),'first card',L.get('card'),'gone',L.get('end'),'| landing px',L.get('land'),'| sky',first[2],'->',r['b2'],errs[:2])
      hh=int(c['h'][:2]);want='"%d:%s"'%(hh%12 or 12,c['h'][3:])
      if first[0]!=want:bad.append(f'{name}: first frame says {first[0]}, wanted {want}')
      if errs and net!='broken':bad.append(f'{name}: errors {errs[:2]}')
      if min(r['op'] or [1])<1 and net!='broken' or any(o<.99 for o in r['op']):bad.append(f'{name}: a card is not fully shown {r["op"]}')
      if net!='broken' and (r['boot'] or 'booting' in r['cls'] or r['an'] or r['tm']<1):bad.append(f'{name}: left over {r}')
      if L.get('flash'):bad.append(f'{name}: the cards flash behind the night screen')
      if name=='night' and L.get('big'):bad.append('night: a big white time in the dark')
      plain=c.get('rm') or r['nite'] or net=='broken'
      if not plain:
        if not L.get('land') or max(abs(v) for v in L['land'])>1.5:bad.append(f'{name}: the time lands off by {L.get("land")}')
        if L['go']<700 or L['go']>(4300 if net=='slow' else 3000):bad.append(f'{name}: reveal at {L["go"]} ms')
      elif L.get('go'):bad.append(f'{name}: should be a plain fade')
      if name=='again' and first[2]!=r['b2']:bad.append(f'again: the first sky {first[2]} is not the final one {r["b2"]}')
      if shots:
        k=[shots[int(i*(len(shots)-1)/11)] for i in range(12)];s=480/k[0].width;k=[i.resize((480,int(i.height*s))) for i in k];S=Image.new('RGB',(480*4,k[0].height*3))
        for i,im in enumerate(k):S.paste(im,(i%4*480,i//4*k[0].height))
        S.save(f'{OUT}/boot_{name}.png')
      await ctx.close()
    await b.close()
  print('boot ok' if not bad else 'boot FAILED\n'+'\n'.join(bad))
asyncio.run(main())
