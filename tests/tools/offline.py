"""Wi-Fi loss and recovery (rewritten 23 Dec 2026). A real localhost server with the real offline layer (sw.js) and mocked AT, weather
and prices. 1 online: everything loads. 2 the Wi-Fi goes: cards keep their data, the page knows it is offline and doesn't flip back and
forth. 3 the page reloads while offline: it opens and shows the last weather, prices, timetable, news, Valorant and videos. 4 the Wi-Fi
comes back: within about 40 s, untouched, every source is fresh. 5 a short blip: only what failed is asked for again.
Must print `offline ok`."""
import os,asyncio,json,threading,http.server,functools,time,datetime
HERE=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(HERE,'atmock.py')).read().split('async def route(r)')[0]);exec(open(os.path.join(HERE,'wxmock.py')).read().split('if __name__')[0])
from playwright.async_api import async_playwright
NETUP={'v':True};PORT=8771;N={}
class Hd(http.server.SimpleHTTPRequestHandler):
  def __init__(s,*a,**k):super().__init__(*a,directory=ROOT,**k)
  def log_message(s,*a):pass
  def translate_path(s,p):
    q=p.split('?')[0].lstrip('/');return ROOT+FX(q or 'index.html')
  def do_GET(s):
    if not NETUP['v']:s.close_connection=True;s.connection.close();return
    super().do_GET()
  def do_HEAD(s):
    if not NETUP['v']:s.close_connection=True;s.connection.close();return
    super().do_HEAD()
def wx():
  j=mock();t0=datetime.datetime(2026,12,11);d=nz().replace(tzinfo=None);k=(d.date()-t0.date())
  sh=lambda s:(datetime.datetime.fromisoformat(s)+k).isoformat(timespec='minutes') if 'T' in s else (datetime.date.fromisoformat(s)+k).isoformat()
  j['current']['time']=d.replace(minute=0,second=0,microsecond=0).isoformat(timespec='minutes');j['hourly']['time']=[sh(x) for x in j['hourly']['time']];j['daily']['time']=[sh(x) for x in j['daily']['time']];return j
ST="""()=>({up:NET.up,drops:NET.drops.length,bad:Object.keys(SRC).filter(k=>SRC[k].bad),ok:Object.fromEntries(Object.entries(SRC).map(([k,v])=>[k,v.ok||0])),
 wx:$('wb').innerText.replace(/\\s+/g,' ').slice(0,40),bus:$('bl').innerText.replace(/\\s+/g,' ').slice(0,60),nw:RT.nw.items.length,nwErr:!!(RT.nw.items[0]||{}).err,vg:$('vgb').innerText.replace(/\\s+/g,' ').slice(0,50),vgn:VAL.res.length,yt:YT.v.length,stk:$('tsk').innerText.replace(/\\s+/g,' ').slice(0,60),rn:Object.values(RN),upl:$('upl').textContent,errs:ERRS.map(e=>e.w+': '+e.m)})"""
async def main():
  srv=http.server.ThreadingHTTPServer(('127.0.0.1',PORT),Hd);srv.daemon_threads=True;threading.Thread(target=srv.serve_forever,daemon=True).start();bad=[]
  def need(c,w):
    if not c:bad.append(w)
  async with async_playwright() as p:
    b=await p.chromium.launch();ctx=await b.new_context(viewport={'width':1188,'height':863});errs=[]
    async def ext(r):
      u=r.request.url
      if u.startswith(f'http://localhost:{PORT}'):return await r.continue_()
      if not NETUP['v']:return await r.abort('internetdisconnected')
      h=u.split('/')[2];N[h]=N.get(h,0)+1
      js=at_resp(u.split('api.at.govt.nz')[1]) if 'api.at.govt.nz' in u else wx() if 'open-meteo' in u else {'c':600.5,'d':1.2,'dp':.2,'h':603,'l':598,'o':599,'pc':599.3,'t':1} if 'finnhub' in u else None
      if js is None:return await r.abort()
      await r.fulfill(body=json.dumps(js),content_type='application/json',headers={'access-control-allow-origin':'*'})
    await ctx.route('**/*',ext);pg=await ctx.new_page();pg.on('pageerror',lambda e:errs.append(str(e)[:200]));U=f'http://localhost:{PORT}/index.html'
    await pg.goto(U);await pg.evaluate("()=>{const o={at:'x',stop:'1234',off:'7001',fh:'k',dimOn:'',away:'0',cmOn:'05:00',cmOff:'05:01'};for(const k in o)localStorage.setItem(k,o[k])}")
    await pg.reload();await pg.wait_for_timeout(9000);await pg.reload();await pg.wait_for_timeout(9000)
    a=await pg.evaluate(ST);print('1 online ',json.dumps(a)[:900]);need(a['up'] and await pg.evaluate("()=>!!navigator.serviceWorker.controller"),'not under the offline layer');need(all(a['ok'][k] for k in ('weather','bus','stocks','news')),'online: not everything loaded')
    # 2. the Wi-Fi goes: the usual checks run and fail
    NETUP['v']=False;await pg.evaluate("()=>{YT.t=0;weather();stocks(true);buses();news();valData();ytLoad()}");await pg.wait_for_timeout(3000);await pg.evaluate("()=>{valData();news()}");await pg.wait_for_timeout(3000)
    s=await pg.evaluate(ST);print('2 dropped',json.dumps(s)[:900]);need(not s['up'] and s['drops']==1,f'offline not steady: up {s["up"]} drops {s["drops"]}')
    need(s['wx'] and 'unavailable' not in s['wx'].lower() and 'min' in s['bus']+'Due' and not s['nwErr'] and s['nw']>2 and s['vgn'] and s['yt'],'dropped: a card lost its data');need(s['upl']=='Offline','clock tile does not say Offline')
    # 3. a reload while offline
    await pg.reload();await pg.wait_for_timeout(9000);s=await pg.evaluate(ST);print('3 reloaded offline',json.dumps(s)[:1000]);await pg.screenshot(path=OUT+'/offline_reload.png')
    need(not s['up'],'reload: thinks it is online');need('°' in s['wx'],'reload: no weather');need('24' in s['bus'] and 'AT returned' not in s['bus'],'reload: no timetable');need('$' in s['stk'],'reload: no prices');need(s['nw']>2 and not s['nwErr'],'reload: no news');need(s['vgn']>0,'reload: no Valorant');need(s['yt']>0,'reload: no videos')
    # 4. back, by itself
    t=await pg.evaluate("()=>{NET.since-=6e4;return Date.now()}");NETUP['v']=True;await pg.wait_for_timeout(42000);s=await pg.evaluate(ST);print('4 back     ',json.dumps(s)[:900])
    need(s['up'],'did not come back');need(all(s['ok'][k]>=t for k in ('weather','bus','stocks','news')),'back: not all fresh '+str({k:s['ok'][k]-t for k in ('weather','bus','stocks','news')}));need(not [k for k in s['bad'] if k not in ('valorant','loop')],'back: still failing '+str(s['bad']));need(s['rn'] and all(s['rn']),'route names never came back')
    # 5. a blip
    await pg.evaluate("()=>{window.CALLS=[];for(const k of ['weather','stocks','news']){const f=window[k];window[k]=(...a)=>{CALLS.push(k);return f(...a)}}}")
    NETUP['v']=False;await pg.evaluate("()=>weather()");await pg.wait_for_timeout(1500);NETUP['v']=True;await pg.evaluate("()=>{CALLS.length=0;netProbe()}");await pg.wait_for_timeout(5000);c=await pg.evaluate("()=>[CALLS,SRC.weather.bad,NET.up]");print('5 blip',c);need('weather' in c[0] and 'news' not in c[0] and not c[1] and c[2],'blip '+str(c))
    if errs:bad.append('page errors '+str(errs[:3]))
    await b.close()
  srv.shutdown();print('offline ok' if not bad else 'offline FAILED\n'+'\n'.join(bad))
asyncio.run(main())
