"""The bus board (busboard/) with a pretend Auckland Transport: every route both ways lands on the right light, odd and other buses are left
out, a refused key is forgotten, lost data turns the lights off and comes back, nothing is asked while hidden, no CSP or page errors, nothing
wider than the screen. Must print `busboard ok`. SHOT=1 saves pictures to $OUT."""
import asyncio,json,math,os,random,re,threading,time,functools,http.server as H
from playwright.async_api import async_playwright
R=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))));OUT=os.environ.get('OUT','/tmp/glance-shots');os.makedirs(OUT,exist_ok=True)
D=json.loads(re.search(r'BUS_BOARD=(.*);\s*$',open(R+'/busboard/network.js',encoding='utf8').read(),re.S)[1])
class Q(H.SimpleHTTPRequestHandler):
  def log_message(s,*a):pass
srv=H.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=R));threading.Thread(target=srv.serve_forever,daemon=True).start()
URL='http://127.0.0.1:%d/busboard/'%srv.server_port
K=111320*math.cos(math.radians(36.885));random.seed(3);bad=[]
def check(n,ok,x=''):
  print(('  ok   ' if ok else '  BAD  ')+n,x)
  if not ok:bad.append(n)
def at(P,s):
  for a,c in zip(P,P[1:]):
    l=math.dist(a,c)
    if l and s<=l:return a[0]+s/l*(c[0]-a[0]),a[1]+s/l*(c[1]-a[1])
    s-=l
  return P[-1]
BUS=[]
for r in D['R']:
  P=[q for s in r['s'] for q in s[2]]
  for way in(0,1):
    for f in(.15,.35,.6,.8):BUS.append((r['c'],way,f,P if not way else P[::-1]))
def ent(i,rt,x,y,b,ts=0,occ=1):
  v={'trip':{'trip_id':f't{i}','route_id':rt},'vehicle':{'id':str(i)},'position':{'latitude':y/111320-36.885,'longitude':x/K+174.77},'timestamp':time.time()-ts,'occupancy_status':occ}
  if b is not None:v['position']['bearing']=b
  return{'id':str(i),'vehicle':v}
def feed(n=0,bearing=True):
  E=[]
  for i,(c,way,f,P) in enumerate(BUS):
    s=sum(math.dist(a,b) for a,b in zip(P,P[1:]))*f+n*90;x,y=at(P,s);X,Y=at(P,s+20)
    E.append(ent(i,c+'-202',x+random.uniform(-8,8),y+random.uniform(-8,8),(math.degrees(math.atan2(X-x,Y-y))%360 or 1) if bearing else None))
  x,y=D['N']['NMK'][2:4]
  return E+[ent('a','NX1-203',x,y,10),ent('b','25B-202',x+9000,y+9000,10),ent('c','30-202',x,y,180,ts=900),{'id':'d'},{'id':'e','vehicle':{'trip':None}},ent('f','<img src=x onerror=alert(1)>-1',x,y,10)]
async def says(g,x):   # polled from here: the page's CSP refuses Playwright's own waiting
  for _ in range(100):
    if x in await g.inner_text('#lst'):return
    await asyncio.sleep(.1)
  raise SystemExit('busboard FAILED: never said '+x)
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();S={'mode':'ok','n':0,'asked':0,'bearing':True}
    async def api(q):
      h={'access-control-allow-origin':'*','access-control-allow-headers':'*'}
      if q.request.method=='OPTIONS':return await q.fulfill(status=200,headers=h)
      S['asked']+=1;S['key']=q.request.headers.get('ocp-apim-subscription-key')
      if S['mode']=='lost':return await q.abort()
      if S['mode']=='no':return await q.fulfill(status=401,headers=h,body='{}')
      await q.fulfill(json={'response':{'entity':feed(S['n'],S['bearing']) if S['mode']=='ok' else []}},headers=h)
    er=[]
    async def page(w,h,init=''):
      c=await b.new_context(viewport={'width':w,'height':h},service_workers='block');g=await c.new_page();g.on('pageerror',lambda e:er.append(str(e)));g.on('console',lambda m:er.append(m.text) if 'Content Security' in m.text else None)
      await g.route('**/api.at.govt.nz/**',api);await g.add_init_script(init);await g.goto(URL);return g
    peek="""()=>{const o=setTimeout;window.__soon=[];window.setTimeout=(f,ms,...a)=>{if(ms>=30000)__soon.push(f);return o(f,ms,...a)};const n=Date.now;window.__skip=0;Date.now=()=>n()+__skip}"""
    g=await page(1188,863,'('+peek+')()')
    check('no key: timetable, nothing asked',S['asked']==0 and int(await g.inner_text('#n-all'))>50)
    await g.fill('#atkey','test-key');await g.click('#lgo');await says(g,'Live, updated')
    check('the key goes to Auckland Transport only',S['key']=='test-key' and 'test-key' not in g.url and await g.input_value('#atkey')=='')
    n=int(await g.inner_text('#n-all'));check('every bus on the board, others left out',n==len(BUS),f'{n} of {len(BUS)}')
    # each route by itself: its lights must be the ones the board would pick for those places
    right=tot=0
    for r in {r['g'] for r in D['R']}:
      await g.click(f'[data-g="{r}"]');lit=await g.evaluate("[...document.querySelectorAll('#board circle[r=\"0.19\"]')].map(c=>[+c.getAttribute('cx'),+c.getAttribute('cy')])")
      for c,way,f,P in BUS:
        z=next(q for q in D['R'] if q['c']==c)
        if z['g']!=r:continue
        s=(1-f if way else f)*sum(sum(math.dist(a,b) for a,b in zip(q[2],q[2][1:])) for q in z['s'])
        for e,o,pp in z['s']:
          l=sum(math.dist(a,b) for a,b in zip(pp,pp[1:]))
          if s<=l:break
          s-=l
        q=min(1,s/l);q=q if o>0 else 1-q;T=D['E'][e]['f' if (o>0)==(way==0) else 'b'];ids=sorted(T,key=lambda t:abs(t[1]-q))[:2]
        tot+=1;right+=any(math.dist(D['L'][i],w)<1.7 for i,_ in ids for w in lit)
      await g.click(f'[data-g="{r}"]')
    check('no timetable controls while live',not await g.is_visible('#time') and not await g.is_visible('#play'))
    check('lights in the right place',right>=tot*.97,f'{right} of {tot}')
    if os.environ.get('SHOT'):await g.screenshot(path=OUT+'/busboard_wide.png',full_page=True)
    S['mode']='lost';await g.evaluate("__soon.at(-1)()");await says(g,'one before')
    check('one missed update keeps the buses',int(await g.inner_text('#n-all'))==n)
    await g.evaluate("__skip=200000;__soon.at(-1)()");await says(g,'lights are off')
    check('old data turns the lights off',int(await g.inner_text('#n-all'))==0)
    S['mode']='ok';await g.evaluate("__soon.at(-1)()");await says(g,'Live, updated');check('comes back by itself',int(await g.inner_text('#n-all'))==n)
    await g.reload();await says(g,'Live, updated');check('remembers the key, opens live',True)
    k=S['asked'];await g.evaluate("Object.defineProperty(document,'hidden',{get:()=>true,configurable:true});__soon.at(-1)()");await g.wait_for_timeout(500);m=await g.evaluate('__soon.length');await g.wait_for_timeout(300)
    check('no new timer while hidden',m==await g.evaluate('__soon.length') and S['asked']<=k+1)
    await g.evaluate("Object.defineProperty(document,'hidden',{get:()=>false,configurable:true})");await g.click('#lx');check('back to the timetable',await g.is_visible('#lgo') and 'estimate' in await g.inner_text('#lst'))
    await g.click('#lgo');await g.click('#lx');await g.click('#lgo');await says(g,'Live, updated');check('off and on again quickly',int(await g.inner_text('#n-all'))==n);await g.click('#lx')
    S['mode']='none';await g.click('#lgo');await says(g,'no buses');check('no buses reporting is said',True)
    S['mode']='no';await g.reload();await says(g,'did not accept')
    check('a refused key is forgotten',await g.evaluate("localStorage.getItem('busboard-at')")is None and await g.is_visible('#atkey'))
    # no compass in the feed: buses wait until they have moved
    S.update(mode='ok',bearing=False,n=0);g=await page(390,844,'('+peek+')()');await g.fill('#atkey','k');await g.click('#lgo');await says(g,'Connected')
    S['n']=1;await g.evaluate("__soon.at(-1)()");await says(g,'Live, updated');n=int(await g.inner_text('#n-all'));check('no compass: shown once they move',n>=len(BUS)*.9,n)
    check('nothing wider than a phone',await g.evaluate('document.documentElement.scrollWidth<=innerWidth'))
    if os.environ.get('SHOT'):await g.screenshot(path=OUT+'/busboard_phone.png',full_page=True)
    er[:]=[e for e in er if e];check('no page or CSP errors',not er,er[:3]);await b.close()
  print('busboard ok' if not bad else 'busboard FAILED '+', '.join(bad))
asyncio.run(main())
