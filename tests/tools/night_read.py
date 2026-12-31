"""Can the night screen be read from bed (owner, 31 Dec 2026)? Measured, not judged: how big each line is, how far it stands out from the
black at the brightness people use, and that nothing touches, clips or wraps badly on any iPad, with the longest weather and a leave time.
SHOT=1 saves pictures. Must print `night read ok`"""
import os,asyncio,re,sys
HERE=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(HERE,'clip.py')).read().split('async def main')[0])
from playwright.async_api import async_playwright
OUT=os.environ.get('OUT','/tmp/glance-shots');os.makedirs(OUT,exist_ok=True);bad=[]
def want(n,g,ok):
  if not ok:bad.append(n);print('BAD ',n,g,flush=True)
READ="""()=>{const lum=c=>{const f=v=>(v/=255)<=.04045?v/12.92:((v+.055)/1.055)**2.4;return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])},o=[];
 document.querySelectorAll('#nic *').forEach(e=>{const t=[...e.childNodes].filter(n=>n.nodeType===3&&n.data.trim()).map(n=>n.data.trim()).join(' ');if(!t)return;const r=document.createRange();r.selectNodeContents(e);const b=r.getBoundingClientRect();if(!b.width)return;
  let op=1,p=e;while(p&&p.id!=='nite'){op*=+getComputedStyle(p).opacity;p=p.parentElement}const m=getComputedStyle(e).color.match(/[\\d.]+/g).map(Number),a=(m[3]==null?1:m[3])*op;
  o.push({t,id:(e.closest('#nit,#nid,#niw,#nto,#nlv,#naw')||{}).id,s:parseFloat(getComputedStyle(e).fontSize),w:getComputedStyle(e).fontWeight,c:(lum(m.slice(0,3).map(v=>v*a))+.05)/.05,b:[b.left,b.top,b.right,b.bottom].map(Math.round)})});return o}"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    async def h(r):
      u=r.request.url
      if u.startswith('https://ipad.test/'):
        q=ROOT+FX(u.split('https://ipad.test/')[1].split('?')[0] or 'index.html');return await (r.fulfill(path=q) if os.path.exists(q) else r.fulfill(status=404,body=''))
      await r.abort()
    for w,hh in((1188,863),(1366,1024),(1024,768),(1133,744),(1180,820),(863,1188),(768,1024)):
      pg=await b.new_page(service_workers='block',viewport={'width':w,'height':hh});await pg.route('**/*',h);await pg.goto('https://ipad.test/index.html')
      await pg.evaluate("()=>{localStorage.setItem('dimOn','');localStorage.setItem('away','0');localStorage.setItem('nrain','off')}");await pg.reload();await pg.wait_for_timeout(1500)
      for name,lab,tm,leave,away in(('usual','Partly cloudy','Partly cloudy',1,0),('longest','Light rain showers','Thunderstorms and showers',1,0),('no work','Raining','Dry',0,0),('no forecast','Clear','',0,0),('away','Partly cloudy','',0,1)):
        for nb in('25','50','100'):
          await pg.evaluate("""([lab,tm,leave,away,nb])=>{LS.s('nbr',nb);LS.s('nstyle','');IS.W={kind:'rain',day:0,t:19,hi:22,lo:13,lab,h:[],tm:tm?{k:'part',lo:13,hi:22,txt:tm}:null};
            window.nowTomorrow=()=>leave?{leave:405,b:{m:422,route:'24B'}}:null;dimCalc=()=>{};setDim(true);$('nite').classList.toggle('away',!!away);niteRender()}""",[lab,tm,leave,away,nb]);await pg.wait_for_timeout(60)
          R=await pg.evaluate(READ);k=f'{w}x{hh} {name} {nb}%';A=[x for x in R if x['id'] in('nid','niw','nto','nlv')]
          want(k+': says it',[x['t'] for x in R],(not leave or any('6:45am' in x['t'] for x in A)) and (not tm or any(tm in x['t'] for x in A)))
          for x in A:
            if w>=1188 and w>hh:want(k+': 5 ft size: '+x['t'],x['s'],x['s']>=(30 if x['t'].startswith('H ') else 35))
            want(k+': stands out: '+x['t'],round(x['c'],1),x['c']>={'25':2.6,'50':3.9,'100':6}[nb])
          c=[x for x in R if x['id']=='nit' and x['t'].isdigit()];want(k+': clock',[(x['w'],round(x['c'],1)) for x in c],all(int(x['w'])>=500 and x['c']>={'25':4,'50':7,'100':9}[nb] for x in c))
          for x in R:want(k+': on screen: '+x['t'],x['b'],x['b'][0]>=0 and x['b'][2]<=w and x['b'][1]>=0 and x['b'][3]<=hh)
          B=await pg.evaluate("()=>['nit','nid','niw','nto','nlv','naw'].map($).filter(e=>e&&e.offsetHeight).map(e=>{const r=e.getBoundingClientRect();return[e.id,r.top,r.bottom]}).concat([...document.querySelectorAll('#nite .nwm')].map(e=>{const r=e.getBoundingClientRect();return['wm',r.top,r.bottom]}))")
          for i in range(len(B)-1):want(k+f': {B[i][0]} clear of {B[i+1][0]}',[B[i],B[i+1]],B[i+1][1]>=B[i][2]-2)
          if os.environ.get('SHOT') and (w,nb) in((1188,'50'),(768,'50'),(1024,'50')) and name in('usual','longest','away'):await pg.wait_for_timeout(1700);await pg.screenshot(path=f'{OUT}/nread_{w}_{name}.png')
          if (w,hh,nb)==(1188,863,'50') and name=='usual':print([(x['t'],round(x['s']),round(x['c'],1)) for x in R])
      await pg.close()
    await b.close()
  print('night read ok' if not bad else 'night read FAILED (%d)'%len(bad));sys.exit(bool(bad))
asyncio.run(main())
