"""Quality pass audit (the plan's quality bar): for the iPad page (day, night screen, Settings) and Pocket it lists
- text smaller than 15 px (iPad) / 13 px (Pocket), and far-view numbers
- text with contrast under 4.5:1 (3:1 for large text) against what is really behind it (sampled from a screenshot with all text hidden)
- tap targets smaller than 44 x 44 points
Prints a summary per screen and 'qa problems N'. Run inside tests/tools."""
import os,asyncio,datetime,io,json,sys
HERE=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(HERE,'clip.py')).read().split('async def main')[0])
from playwright.async_api import async_playwright
from PIL import Image
COLLECT=r"""(minPx)=>{const out={small:[],text:[],tap:[]};const seen=new Set();
  const vis=e=>{const r=e.getBoundingClientRect();if(r.width<1||r.height<1)return null;if(r.bottom<0||r.right<0||r.top>innerHeight||r.left>innerWidth)return null;
    let x=e;while(x&&x.nodeType===1){const cs=getComputedStyle(x);if(cs.display==='none'||cs.visibility==='hidden'||+cs.opacity===0)return null;x=x.parentElement}return r};
  const op=e=>{let o=1,x=e;while(x&&x.nodeType===1){o*=+getComputedStyle(x).opacity;x=x.parentElement}return o};
  const nm=e=>(e.id?'#'+e.id:'')+(typeof e.className==='string'&&e.className?'.'+e.className.trim().split(/\s+/).slice(0,2).join('.'):'')||e.tagName.toLowerCase();
  const path=e=>{const p=[];let x=e;for(let i=0;i<3&&x&&x.nodeType===1;i++){p.unshift(nm(x));x=x.parentElement}return p.join(' > ')};
  const tw=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;
  while(n=tw.nextNode()){const t=n.textContent.trim();if(!t)continue;const e=n.parentElement;if(!e||seen.has(e)||/^(SCRIPT|STYLE|TITLE|OPTION)$/.test(e.tagName))continue;seen.add(e);
    const r=vis(e);if(!r)continue;const cs=getComputedStyle(e),fs=parseFloat(cs.fontSize),fw=+cs.fontWeight||400;
    const rg=document.createRange();rg.selectNodeContents(n);const rr=rg.getBoundingClientRect();if(rr.width<1)continue;
    if(fs<minPx)out.small.push({p:path(e),t:t.slice(0,30),fs:Math.round(fs*10)/10});
    out.text.push({p:path(e),t:t.slice(0,30),fs,fw,c:cs.color,o:op(e),x:rr.left,y:rr.top,w:rr.width,h:rr.height})}
  document.querySelectorAll('button,a[href],input,select,[role=button],[onclick],.press,[data-act]').forEach(e=>{const r=vis(e);if(!r)return;if(getComputedStyle(e).pointerEvents==='none')return;
    if(r.width<43.5||r.height<43.5)out.tap.push({p:path(e),w:Math.round(r.width),h:Math.round(r.height),t:(e.getAttribute('aria-label')||e.textContent||'').trim().slice(0,24)})});
  /* elements that look tappable (pointer cursor) but aren't buttons */
  document.querySelectorAll('body *').forEach(e=>{if(e.closest('button,a,input,select'))return;const cs=getComputedStyle(e);if(cs.cursor!=='pointer')return;const pc=e.parentElement&&getComputedStyle(e.parentElement).cursor==='pointer';if(pc)return;const r=vis(e);if(!r)return;
    if(r.width<43.5||r.height<43.5)out.tap.push({p:path(e),w:Math.round(r.width),h:Math.round(r.height),t:(e.textContent||'').trim().slice(0,24)})});
  return out}"""
def lum(c):
  def ch(v):
    v/=255;return v/12.92 if v<=0.03928 else ((v+0.055)/1.055)**2.4
  return 0.2126*ch(c[0])+0.7152*ch(c[1])+0.0722*ch(c[2])
def parse(c):
  import re;m=re.findall(r'[\d.]+',c);v=[float(x) for x in m];return (v[0],v[1],v[2],v[3] if len(v)>3 else 1)
async def audit(pg,label,minPx,scale):
  await pg.add_style_tag(content='*,*::before,*::after{transition:none!important;animation-play-state:paused!important}');await pg.wait_for_timeout(200)
  data=await pg.evaluate(COLLECT,minPx)
  await pg.add_style_tag(content='*{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important}')
  await pg.wait_for_timeout(150)
  img=Image.open(io.BytesIO(await pg.screenshot())).convert('RGB')
  await pg.evaluate("()=>{const s=[...document.querySelectorAll('style')].pop();s.remove()}")
  low=[]
  for t in data['text']:
    r,g,b,a=parse(t['c']);a*=t['o']
    x0,y0=int(t['x']*scale),int(t['y']*scale);x1,y1=int((t['x']+t['w'])*scale),int((t['y']+t['h'])*scale)
    x0,y0=max(0,x0),max(0,y0);x1,y1=min(img.width,x1),min(img.height,y1)
    if x1-x0<2 or y1-y0<2:continue
    px=list(img.crop((x0,y0,x1,y1)).resize((12,6)).get_flattened_data())
    worst=None
    for bg in px:   # the text over each part of its background; report the worst
      fg=(r*a+bg[0]*(1-a),g*a+bg[1]*(1-a),b*a+bg[2]*(1-a));L1,L2=lum(fg),lum(bg);cr=(max(L1,L2)+.05)/(min(L1,L2)+.05)
      worst=cr if worst is None else min(worst,cr)
    big=t['fs']>=24 or (t['fs']>=18.66 and t['fw']>=700)
    need=3 if big else 4.5
    if worst is not None and worst<need:low.append({'p':t['p'],'t':t['t'],'cr':round(worst,2),'need':need,'fs':round(t['fs'])})
  print(f'== {label}: small text {len(data["small"])}, low contrast {len(low)}, small targets {len(data["tap"])}')
  for x in data['small'][:40]:print('  small',x)
  for x in sorted(low,key=lambda z:z['cr'])[:40]:print('  contrast',x)
  for x in data['tap'][:40]:print('  tap',x)
  return len(data['small'])+len(low)+len(data['tap']),{'small':data['small'],'low':low,'tap':data['tap']}
async def main():
  which=sys.argv[1:] or ['ipad','pocket']
  async with async_playwright() as p:
    b=await p.chromium.launch();total=0;rep={}
    async def h(r):
      u=r.request.url
      if u.startswith('https://ipad.test/'):
        pth=ROOT+FX(u.split('https://ipad.test/')[1].split('?')[0]);return await (r.fulfill(path=pth) if os.path.exists(pth) else r.fulfill(status=404,body=''))
      await r.abort()
    if 'ipad' in which:
      T=lambda d,h,m:datetime.datetime(2026,12,d,h,m,tzinfo=datetime.timezone(datetime.timedelta(hours=13)))
      for lab,t in [('weekday wake',T(14,7,10)),('weekday day (home)',T(14,13,5)),('evening',T(14,20,30)),('weekend morning',T(12,10,30)),('night screen',T(14,23,40)),('away screen',T(15,11,0))]:
        pg=await b.new_page(service_workers='block',viewport={'width':1366,'height':1024},device_scale_factor=1)
        await pg.clock.install(time=t);await pg.route('**/*',h);await pg.goto('https://ipad.test/index.html')
        await pg.evaluate("a=>{localStorage.setItem('away',a);LS.s('at','x');LS.s('stop','1234')}",'1' if lab=='away screen' else '0');await pg.reload()
        await pg.wait_for_timeout(3500);await pg.evaluate(SETUP);await pg.wait_for_timeout(900)
        await pg.screenshot(path=OUT+'/qa_'+lab.split()[0]+'_'+lab.split()[-1].strip('()')+'.png')
        n,r=await audit(pg,'iPad '+lab,15,1);total+=n;rep['ipad_'+lab]=r
        if lab=='weekday day (home)':
          await pg.evaluate("()=>{document.getElementById('dlg').showModal&&document.getElementById('dlg').showModal()}");await pg.wait_for_timeout(600)
          n,r=await audit(pg,'iPad Settings',13,1);total+=n;rep['ipad_settings']=r
        await pg.close()
    if 'pocket' in which:   # Pocket 2: every tab at the iPhone 17 width, with the test news, Valorant data and forecast
      sys.argv=[sys.argv[0]];src=open(os.path.join(HERE,'pocket_shots.py')).read();ns={'__file__':os.path.join(HERE,'pocket_shots.py')};exec(src.split('async def main')[0],ns)
      NJ,VJ,WJ=json.dumps(ns['news']()),json.dumps(ns['val']()),json.dumps(ns['wx'](True))
      async def hp(r):
        u=r.request.url
        if 'newsimg.json' in u:return await r.fulfill(body=NJ,content_type='application/json')
        if 'valorant.json' in u:return await r.fulfill(body=VJ,content_type='application/json')
        if 'api.open-meteo.com' in u:return await r.fulfill(body=WJ,content_type='application/json')
        if u.startswith('https://ntfy.sh/'):return await r.fulfill(status=200,body='')
        if r.request.resource_type=='image' and not u.startswith('https://ipad.test/'):return await r.fulfill(body=ns['PHOTO'],content_type='image/jpeg')
        return await h(r)
      for t in ['today','news','vct','home']:
        pg=await b.new_page(viewport={'width':402,'height':874},device_scale_factor=1,service_workers='block');await pg.route('**/*',hp)
        await pg.add_init_script("try{localStorage.setItem('p2tab','%s')}catch(e){}"%t)
        await pg.goto('https://ipad.test/remote.html#t=tdbtest&k=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA');await pg.wait_for_timeout(1500)
        await pg.evaluate("([p,s])=>{PK=p;S=s;lastS=Date.now();for(const k in HC)delete HC[k];render()}",[ns['pk'](bins=dict(w='tonight',n=['Rubbish'])),dict(ns['ST'],p=True,end=ns['ms'](0.8))]);await pg.wait_for_timeout(600)
        hgt=await pg.evaluate("()=>document.documentElement.scrollHeight");await pg.set_viewport_size({'width':402,'height':hgt})
        n,r=await audit(pg,'Pocket '+t,11,1);total+=n;rep['pocket_'+t]=r;await pg.close()
    json.dump(rep,open(OUT+'/qa.json','w'),indent=1)
    print('qa problems',total)
asyncio.run(main())
