"""Valorant card pages after the 15 Dec 2026 overhaul (no menu, named dots, centred countdown, poster team page), at the
owner's 1188x863 window: every page of each case is drawn and saved to $OUT/vp_<case>_<n>.png, then checked for clipping
and cut text inside the card. Also checks a tap on a result with maps / a live match opens the wide view, and a swipe moves
pages. Must print `vpages ok`."""
import os,asyncio,json,time,copy
HERE=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(HERE,'clip.py')).read().split('async def main')[0])
from playwright.async_api import async_playwright
BASE=json.load(open(ROOT+'tests/fixtures/data/valorant.json'))
NOW=int(time.time()*1000);H=36e5
BASE['teams']['Sharper Esports']['mp']=[{'n':'Lotus','w':30,'l':12,'w9':6,'l9':1},{'n':'Bind','w':20,'l':20,'w9':2,'l9':3}]
BASE['teams']['Xipto Esports']['mp']=[{'n':'Haven','w':40,'l':15,'w9':1,'l9':1}]
def mt(i,a='Sharper Esports',b='Xipto Esports',**k):
  m={"id":str(910000+i),"a":a,"b":b,"sa":"–","sb":"–","ev":"VCT 2027: Pacific Kickoff","ph":"Main Event–Upper Final","ts":NOW+12*H,"url":"https://www.vlr.gg/x","bo":"3","fz":1};m.update(k);return m
SM=[{"n":"Lotus","a":13,"b":5,"pa":[{"n":"doffy","k":18,"d":10,"a":3,"ag":"jett","r":1.49,"acs":271}],"pb":[{"n":"Surf","k":9,"d":15,"a":2,"ag":"vyse","r":0.7,"acs":150}]},{"n":"Haven","a":11,"b":13,"pa":[],"pb":[]},{"n":"Bind","a":13,"b":9,"pa":[],"pb":[]}]
RES=mt(2,a='Sharper Esports',b='Jade Lions',sa="2",sb="1",ts=NOW-6*H,et=NOW-5*H,mp=[{"n":"Lotus","a":13,"b":5},{"n":"Haven","a":11,"b":13},{"n":"Bind","a":13,"b":9}],sm=SM)
LIVE=mt(3,a='LOUD',b='G2 Esports',sa="1",sb="0",ts=NOW-H,ev="VCT 2027: Americas Kickoff",mp=[{"n":"Bind","a":13,"b":9,"st":"d"},{"n":"Lotus","a":7,"b":5,"st":"l"},{"n":"Haven","a":None,"b":None}],rd=[['a']]*7+[['b']]*5)
def v(**k):
  j=copy.deepcopy(BASE);j['updated']=time.strftime('%Y-%m-%dT%H:%M:%S.000Z',time.gmtime());j.update(live=[],upcoming=[],results=[],xl=[],xu=[],xr=[]);j.update(k);return j
CASES=[
 ('rematch',v(upcoming=[mt(1,h2h={"a":3,"b":1})],results=[RES]),''),
 ('first',v(upcoming=[mt(4,a='QT DIG∞',b='Oasis Gaming',ev='VCT 2027: Masters Toronto',ph='Group A–Opener')]),''),
 ('soon',v(upcoming=[mt(5,ts=NOW+18*6e4+30e3,a='LEONES',b='9z Globant',ev='VCT 2027: Americas Kickoff - LATAM Final',ph='Final–Grand Final',bo='5',h2h={"a":6,"b":4})]),''),
 ('far',v(upcoming=[mt(6,ts=NOW+5*24*H,a='Murash Gaming',b='SCARZ',fz=0)]),''),
 ('live',v(live=[LIVE],results=[RES]),''),
 ('fav1',v(upcoming=[mt(7,a='Sharper Esports',b='Jade Lions',ts=NOW+30*H)],results=[RES]),'Sharper Esports'),
 ('fav3',v(upcoming=[mt(8,a='Sharper Esports',b='Jade Lions',ts=NOW+30*H)],results=[RES]),'Sharper Esports,Xipto Esports,LOUD'),
 ('favold',v(results=[RES,mt(9,a='Sentinels',b='G2 Esports',sa="1",sb="2",ts=NOW-53*H,ev='Red Bull Home Ground 2026')]),'Sentinels'),
 ('favnone',v(upcoming=[mt(10)],results=[RES]),'Sentinels'),
 ('favteam',(lambda j:(j['teams'].__setitem__('Sentinels',{'rs':[{'o':'G2 Esports','s':'1–2','w':0,'d':'2026-12-13'},{'o':'FNATIC','s':'2–0','w':1}],'rk':{'n':4,'rg':'North America','w':30,'l':12}}),j)[1])(v(upcoming=[mt(11)],results=[RES])),'Sentinels'),
 ('favtile',(lambda j:(j['logos'].__setitem__('Sentinels','https://owcdn.net/img/62875027c8e06.png'),j['lc'].__setitem__('Sentinels',{'u':'https://owcdn.net/img/62875027c8e06.png','f':'data/logos/0ced63cf2e05.png','v':2,'p':1}),j['teams'].__setitem__('Sentinels',{'rs':[{'o':'FNATIC','s':'1–2','w':0,'d':'2026-12-20'},{'o':'LOUD','s':'2–1','w':1}],'rk':{'n':15,'rg':'North America','w':5,'l':4}}),j)[3])(v(upcoming=[mt(11)],results=[RES])),'Sentinels'),
 ('favlive',v(live=[dict(LIVE,a='Sharper Esports')],results=[RES]),'Sharper Esports'),
]
async def main():
  probs=[];OK=os.environ.get('ONLY','').split(',') if os.environ.get('ONLY') else None
  async with async_playwright() as p:
    b=await p.chromium.launch()
    for name,data,fav in CASES:
      if OK and name not in OK:continue
      errs=[];body=json.dumps(data)
      def mk(body):
        async def h(r):
          u=r.request.url
          if u.startswith('https://ipad.test/'):
            q=u.split('https://ipad.test/')[1].split('?')[0]
            if q.endswith('data/valorant.json'):return await r.fulfill(body=body,content_type='application/json')
            pth=ROOT+FX(q);return await (r.fulfill(path=pth) if os.path.exists(pth) else r.fulfill(status=404,body=''))
          await r.abort()
        return h
      pg=await b.new_page(service_workers='block',viewport={'width':1188,'height':863},device_scale_factor=1);pg.on('pageerror',lambda e:errs.append(str(e)[:160]))
      await pg.add_init_script("try{localStorage.setItem('away','0');localStorage.setItem('dimOn','');localStorage.setItem('vfilt','vct');"+(f"localStorage.setItem('vfav',{json.dumps(fav)})" if fav else "localStorage.removeItem('vfav')")+"}catch(e){}")
      await pg.route('**/*',mk(body));await pg.goto('https://ipad.test/index.html');await pg.wait_for_timeout(3500);await pg.evaluate(SETUP);await pg.wait_for_timeout(300)
      await pg.add_style_tag(content='*{animation-duration:0s!important;transition-duration:0s!important}')
      await pg.evaluate("()=>valData()");await pg.wait_for_timeout(1500)
      n=await pg.evaluate("()=>TK.on?-1:VG.all.length")
      for i in range(max(1,n)):
        if n>0:await pg.evaluate("i=>{const r=RT.vg;r.i=i;paint('vg')}",i);await pg.wait_for_timeout(900)
        r=await pg.evaluate("""()=>{const v=document.getElementById('vg'),R=v.getBoundingClientRect();let clip=[],cut=[];
          v.querySelectorAll('*').forEach(e=>{if(!e.offsetParent||e.closest('.out')||e.closest('.nvpl')||e.closest('#vgpl'))return;const s=getComputedStyle(e);if(s.visibility==='hidden'||+s.opacity<.05)return;const q=e.getBoundingClientRect();if(q.width<1||q.height<1)return;
            if(q.right>R.right+1||q.bottom>R.bottom+1||q.left<R.left-1||q.top<R.top-1)clip.push((e.className&&e.className.baseVal!==undefined?e.className.baseVal:e.className)+':'+(e.textContent||'').trim().slice(0,24));
            if(e.children.length===0&&(e.scrollWidth>e.clientWidth+1)&&s.overflow!=='visible')cut.push(e.className+':'+e.textContent.trim().slice(0,30))});
          return {clip:clip.slice(0,4),cut:cut.slice(0,4),dots:document.getElementById('vgd').innerText.replace(/\\n/g,' | ')}}""")
        print(name,i,'dots:',r['dots'],'cut',r['cut'])
        if r['clip']:probs.append(f'{name} p{i}: clipped {r["clip"]}')
        if os.environ.get('DBG'):print(await pg.evaluate(os.environ['DBG']))
        await pg.locator('#vg').screenshot(path=f'{OUT}/vp_{name}_{i}.png')
      if name=='favtile':
        # the logo must be there on every visit, not only the first (23 Dec 2026: the layer was emptied on leaving the page but still
        # counted as drawn, so from the second visit on there was no logo), and a logo that fails to load must fall back, then recover
        LG="()=>{const L=document.querySelector('#vgpl .nvlg'),i=L&&L.querySelector('img');const q=i&&i.getBoundingClientRect();return {el:!!L,img:!!i,w:q?Math.round(q.width):0,vis:i?getComputedStyle(i).visibility:'',nat:i?i.naturalWidth:0}}"
        k=await pg.evaluate("()=>VG.all.findIndex(x=>x.t==='f'||x.t==='fav')")
        for visit in (1,2,3):
          await pg.evaluate("i=>{RT.vg.i=(i+1)%RT.vg.items.length;paint('vg')}",n-1);await pg.wait_for_timeout(700)
          await pg.evaluate("i=>{RT.vg.i=i;paint('vg')}",n-1);await pg.wait_for_timeout(900)
          q=await pg.evaluate(LG);print('logo visit',visit,q)
          if not q['img'] or q['w']<60 or q['vis']=='hidden' or not q['nat']:probs.append(f'favtile: no logo on visit {visit} {q}')
      if name=='live':
        await pg.evaluate("()=>{const r=RT.vg;r.i=VG.all.findIndex(p=>p.t==='l');paint('vg')}");await pg.wait_for_timeout(700)
        await pg.click('#vgb .fi:not(.out)');await pg.wait_for_timeout(2500)
        on=await pg.evaluate("()=>TK.on");print('tap live -> wide view',on)
        if not on:probs.append('tap on a live match did not open the wide view')
        await pg.screenshot(path=f'{OUT}/vp_live_wide.png')
      if name=='rematch':
        i0=await pg.evaluate("()=>RT.vg.i");box=await pg.locator('#vg').bounding_box()
        await pg.mouse.move(box['x']+box['width']*0.7,box['y']+box['height']/2);await pg.mouse.down();await pg.mouse.move(box['x']+box['width']*0.2,box['y']+box['height']/2,steps=6);await pg.mouse.up();await pg.wait_for_timeout(900)
        i1=await pg.evaluate("()=>RT.vg.i");print('swipe page',i0,'->',i1)
        if i1==i0:probs.append('swipe did not move the page')
        await pg.evaluate("()=>{const r=RT.vg;r.i=VG.all.findIndex(p=>p.t==='f');paint('vg')}");await pg.wait_for_timeout(700)
        await pg.click('#vgb .fi:not(.out)');await pg.wait_for_timeout(2500)
        on=await pg.evaluate("()=>TK.on");print('tap result -> wide view',on)
        if not on:probs.append('tap on a result with maps did not open the wide view')
        await pg.screenshot(path=f'{OUT}/vp_result_wide.png')
      if name=='favlive':
        on=await pg.evaluate("()=>TK.on");print('favourite live opens wide by itself',on)
        if not on:probs.append('favourite live match did not open the wide view')
        await pg.screenshot(path=f'{OUT}/vp_favlive_full.png')
      if name in('favnone','favteam','favtile'):
        y=await pg.evaluate("()=>VG.all.filter(p=>p.t==='y').map(p=>p.d.map(t=>t.n))");print('team pages',y)
        if not y:probs.append('favourite with no matches has no team page')
      if name=='favold':
        f=await pg.evaluate("()=>VG.all.filter(p=>p.t==='f').map(p=>p.d.a+' v '+p.d.b)");print('result pages',f)
        if any('Sentinels' in x for x in f):probs.append('a two-day-old favourite result still leads the result page')
      if errs:probs.append(f'{name}: page errors {errs[:3]}')
      await pg.close()
    await b.close()
  print('\n'.join(probs) if probs else 'vpages ok')
asyncio.run(main())
