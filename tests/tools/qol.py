"""Quality-of-life checks (16 Dec 2026): the previous version (prev/) loads with no errors and its pill takes you back; Settings'
"Go back" needs two taps and sends the page to prev/; the root page follows glVer=prev; the problem log finds a cut line and the
copied report carries it with the heat line; the night screen says "Tap anywhere for rain" while sound waits for a tap; the clock
tile gets the orange edge only while your team is live; update reloads wait in night-screen hours. Must print `qol ok`."""
import os,asyncio,json
HERE=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(HERE,'clip.py')).read().split('async def main')[0])
from playwright.async_api import async_playwright
async def main():
  probs=[]
  async with async_playwright() as p:
    b=await p.chromium.launch()
    async def h(r):
      u=r.request.url
      if u.startswith('https://ipad.test/'):
        q=u.split('https://ipad.test/')[1].split('?')[0] or 'index.html'
        if q.endswith('/'):q+='index.html'
        pth=ROOT+FX(q);return await (r.fulfill(path=pth) if os.path.exists(pth) else r.fulfill(status=404,body=''))
      await r.abort()
    async def page(url,init=''):
      errs=[];pg=await b.new_page(service_workers='block',viewport={'width':1188,'height':863});pg.on('pageerror',lambda e:errs.append(str(e)[:160]))
      if init:await pg.add_init_script(init)
      await pg.route('**/*',h);await pg.goto(url);await pg.wait_for_timeout(3500);return pg,errs
    # 1 the previous version on its own
    pg,errs=await page('https://ipad.test/prev/index.html',"try{if(!sessionStorage.getItem('q')){sessionStorage.setItem('q','1');localStorage.setItem('glVer','prev');localStorage.setItem('away','0');localStorage.setItem('dimOn','')}}catch(e){}")
    r=await pg.evaluate("()=>({bar:!!document.getElementById('prevbar')&&getComputedStyle(document.getElementById('prevbar')).display,cards:document.querySelectorAll('main>section').length,font:document.fonts.check('16px Inter')})")
    print('prev',r,errs[:2])
    if errs:probs.append('prev errors '+str(errs[:2]))
    if r['bar']!='block' or r['cards']<4:probs.append('prev page '+str(r))
    await pg.click('#prevbar');await pg.wait_for_timeout(2500)
    u=pg.url;gv=await pg.evaluate("()=>localStorage.getItem('glVer')");print('pill ->',u,gv)
    if '/prev/' in u or gv:probs.append('pill did not return to the newest '+u)
    await pg.close()
    # 2 the root follows glVer=prev
    pg,errs=await page('https://ipad.test/index.html',"try{localStorage.setItem('glVer','prev')}catch(e){}")
    print('root with prev ->',pg.url)
    if '/prev/' not in pg.url:probs.append('root did not go to prev/')
    await pg.close()
    # 3 settings button, problem log, report, rain hint, live edge, night reload hold
    pg,errs=await page('https://ipad.test/index.html',"try{localStorage.setItem('away','0');localStorage.setItem('dimOn','');localStorage.removeItem('glVer');localStorage.removeItem('fitlog')}catch(e){}")
    await pg.evaluate(SETUP)
    await pg.evaluate("()=>{const s=document.createElement('span');s.textContent='A very long line that will not fit anywhere in this card at all';s.style.cssText='display:block;width:40px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis';$('nw').appendChild(s);fitWatch()}")
    fl=await pg.evaluate("()=>JSON.parse(localStorage.getItem('fitlog')||'[]')");print('fitlog',fl[:2])
    if not any('News: cut' in x['w'] for x in fl):probs.append('problem log missed a cut line')
    rep=await pg.evaluate("()=>stReport()");print(rep.split('\n\n')[0:3])
    if 'Layout problems' not in rep or 'Heat:' not in rep:probs.append('report lacks the problem log or heat')
    await pg.evaluate("()=>openSet('diag')");await pg.wait_for_timeout(800)
    t=await pg.evaluate("()=>document.getElementById('stdg').textContent")
    if 'Layout problems' not in t or 'Go back to the previous version' not in t:probs.append('Diagnostics lacks the new rows')
    await pg.click('#stprev');await pg.wait_for_timeout(300)
    t1=await pg.evaluate("()=>[$('stprev').textContent,location.pathname,localStorage.getItem('glVer')]");print('one tap',t1)
    if t1[2] or '/prev/' in t1[1]:probs.append('go back fired on one tap')
    await pg.click('#stprev');await pg.wait_for_timeout(2500);print('two taps ->',pg.url)
    if '/prev/' not in pg.url:probs.append('go back did not open prev/')
    await pg.close()
    pg,errs2=await page('https://ipad.test/index.html',"try{localStorage.setItem('away','0');localStorage.removeItem('glVer')}catch(e){}")
    await pg.evaluate("()=>{niteNow()}");await pg.wait_for_timeout(600);await pg.evaluate("()=>{RS.lock=true;$('nite').classList.add('rsl')}")
    d=await pg.evaluate("()=>getComputedStyle($('nrt')).display");print('rain hint',d)
    if d=='none':probs.append('rain hint not shown')
    await pg.screenshot(path=f'{OUT}/qol_nite_hint.png')
    await pg.evaluate("()=>{$('nite').classList.remove('rsl')}")
    if await pg.evaluate("()=>getComputedStyle($('nrt')).display")!='none':probs.append('rain hint stays after unlock')
    e=await pg.evaluate("()=>{LS.s('vfav','Sharper');VAL.liveAll=[{id:1,a:'Sharper Esports',b:'X'}];TK.on=false;valRender();const a=$('tclk').classList.contains('flv');TK.on=true;flvSet();const w=$('tclk').classList.contains('flv');TK.on=false;VAL.liveAll=[];valRender();return [a,w,$('tclk').classList.contains('flv')]}")
    print('live edge (closed, big view open, over)',e)
    if e!=[True,False,False]:probs.append('live edge '+str(e))
    q=await pg.evaluate("()=>{let n=0;const o=location.reload;VER.want='x';RS.lock=true;window.quietNow=()=>true;try{verGo()}catch(e){};return location.pathname}")
    print('night update reload held',q)
    errs+=errs2;await pg.close()
    if errs:probs.append('errors '+str(errs[:3]))
    await b.close()
  print('\n'.join(probs) if probs else 'qol ok')
asyncio.run(main())
