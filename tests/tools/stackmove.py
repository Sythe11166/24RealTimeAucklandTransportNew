"""Changes inside one widget and between widgets (23 Dec 2026). A stack with three YouTube channels, three route alerts and music, at the
owner's 1188x863 and three stack heights. Checks: every step uses the right motion (flip = same channel, chan = another channel, board =
next alert, the glass swap only between widgets); while a change runs, new data, the calendar's minute tick, clock steps and taps never
interrupt or replay it; every change ends with one page, at rest, no leftovers; pages stay put when new data arrives; quiet hours fade.
FILM=1 saves frames of each motion to $OUT/tx_<motion>_<size>.png. Must print `stackmove ok`."""
import os,asyncio,json,time,io,datetime
HERE=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(HERE,'clip.py')).read().split('async def main')[0])
from playwright.async_api import async_playwright
from PIL import Image,ImageDraw
FILM=os.environ.get('FILM')
T0=datetime.datetime(2026,12,10,17,0,tzinfo=datetime.timezone(datetime.timedelta(hours=13)));NOW=int(T0.timestamp()*1000);H=36e5
def yv(i,t,ch,h,col,g='main'):return {'id':i,'t':t,'ch':ch,'av':f'https://yt3.test/{ch.split()[0]}.jpg','ts':NOW-h*H,'th':f'https://i.ytimg.test/{col}.jpg','g':g}
YT={'at':NOW,'v':[yv('a1','I Tried the Cheapest Way Across the Country','Atrioc',3,'red'),yv('a2','Marketing Monday: the Airline Edition','Atrioc',30,'purple'),
  yv('b1','The Economics of Every Bus Route in Auckland Explained','Big A',20,'blue'),yv('b2','Why Nobody Can Build Trains Anymore','Big A',40,'teal'),yv('b3','A Short One','Big A',66,'green'),
  yv('c1','How Wellington Rebuilt Its Bus Network','CityMoose',50,'orange','transit')]}
COL={'red':(200,40,50),'purple':(120,60,190),'blue':(40,90,200),'teal':(20,150,160),'green':(40,160,80),'orange':(230,130,30),'Atrioc':(250,200,60),'Big':(90,200,250),'CityMoose':(120,220,120)}
def pic(c,w=320,h=180):
  im=Image.new('RGB',(w,h),COL.get(c,(90,90,90)));d=ImageDraw.Draw(im);d.ellipse((w*.1,h*.15,w*.5,h*.85),fill=tuple(min(255,x+60) for x in COL.get(c,(90,90,90))));d.rectangle((w*.58,h*.3,w*.92,h*.42),fill=(255,255,255));d.rectangle((w*.58,h*.52,w*.8,h*.62),fill=(255,255,255))
  b=io.BytesIO();im.save(b,'JPEG');return b.getvalue()
NET="""[{k:'al',kd:'Detour',tag:'Detour',r:'24B',rs:['24B'],t:'Detour: New Windsor Road closed',ti:'Detour',pl:'New Windsor Road',w:'Fri 11 Dec, 8pm',x:''},
 {k:'al',kd:'Stop closed',tag:'Stop closed',r:'24R',rs:['24R'],t:'Stop closed: Wellesley Street West',pl:'Wellesley Street West',w:'Sat 12 Dec',x:''},
 {k:'tt',tag:'Timetable',r:'24B',t:'Fewer 24B buses',ti:'Fewer 24B buses',x:'16 fewer trips',w:'Mon 14 – Tue 15 Dec'}]"""
ST="""()=>{const b=$('tb'),F=[...b.children].filter(x=>x.classList.contains('fi')),n=F.find(x=>!x.classList.contains('out'));const r=RT.tmo;
 const o=F.find(x=>x.classList.contains('out'));return {n:F.length,oa:!!o&&o.getAnimations({subtree:true}).length>0,tx:n&&n.dataset.tx||'',sg:$('tmo').classList.contains('sg'),busy:r.busy,it:r.items[r.i].t+':'+(r.items[r.i].id||'').slice(0,12),q:!!n&&n.classList.contains('q'),fbg:b.querySelectorAll('.fbg').length,
  an:document.getAnimations().filter(a=>a.playState!=='finished'&&a.effect.target&&a.effect.target.closest('#tb')&&a.effect.getTiming().iterations!==Infinity).length}}"""
async def main():
  bad=[];errs=[]
  async with async_playwright() as p:
    b=await p.chromium.launch()
    async def h(r):
      u=r.request.url
      if u.startswith('https://ipad.test/'):
        q=u.split('https://ipad.test/')[1].split('?')[0]
        if q=='data/yt.json':return await r.fulfill(body=json.dumps(YT),content_type='application/json')
        pth=ROOT+FX(q);return await (r.fulfill(path=pth) if os.path.exists(pth) else r.fulfill(status=404,body=''))
      if '.test/' in u and u.endswith('.jpg'):return await r.fulfill(body=pic(u.split('/')[-1][:-4]),content_type='image/jpeg',headers={'access-control-allow-origin':'*'})
      await r.abort()
    pg=await b.new_page(service_workers='block',viewport={'width':1188,'height':863},device_scale_factor=1);pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
    await pg.route('**/*',h);await pg.add_init_script("try{localStorage.setItem('away','0');localStorage.setItem('dimOn','');localStorage.setItem('cmOn','05:00');localStorage.setItem('cmOff','05:01');localStorage.setItem('binDay','-1')}catch(e){}")
    await pg.clock.install(time=T0);await pg.goto('https://ipad.test/index.html');await pg.wait_for_timeout(2500)
    await pg.evaluate("()=>{const NI="+NET+";window.washInfo=()=>null;window.netItems=()=>NI;window.rotTick0=rotTick;window.rotTick=()=>{};YT.t=0;return ytLoad()}");await pg.evaluate(SETUP);await pg.wait_for_timeout(1500)
    print('items',await pg.evaluate("()=>RT.tmo.items.map(x=>x.t+':'+(x.t==='yt'?x.id:x.id.slice(0,8)))"))
    async def st():return await pg.evaluate(ST)
    async def goto(i):await pg.evaluate("i=>{const r=RT.tmo;settle('tmo',1);r.i=i;r.last=r.items[i];redraw('tmo')}",i);await pg.wait_for_timeout(50)
    async def film(name):
      ims=[]
      for t in (0,90,180,270,340,430,540,700):
        await pg.evaluate("t=>document.getAnimations().filter(a=>a.effect.target&&a.effect.target.closest('#tmo')).forEach(a=>{a.pause();a.currentTime=t})",t)
        ims.append(Image.open(io.BytesIO(await pg.locator('#tmo').screenshot())))
      w,hh=ims[0].size;S=Image.new('RGB',(w*4+30,hh*2+10),(20,30,60))
      for k,im in enumerate(ims):S.paste(im,((k%4)*(w+10),(k//4)*(hh+10)))
      S.save(f'{OUT}/tx_{name}.png');await pg.evaluate("()=>document.getAnimations().forEach(a=>{if(a.playState==='paused')a.play()})")
    # 1. the whole round, step by step, at each height
    kinds=[]
    for sz,css in (('nat',''),('tall','330px'),('short','134px'),('tiny','115px')):
      await pg.evaluate("c=>{const t=$('tmo');t.style.height=c;t.style.flex=c?'none':'';YTR.rd=0;RT.tmo.s='';tmRender()}",css);await pg.wait_for_timeout(1200)
      n=await pg.evaluate("()=>RT.tmo.items.length");await goto(0);seen=[]
      for k in range(n):
        a=await pg.evaluate("()=>{const r=RT.tmo;return r.items[r.i]}");await pg.evaluate("()=>step('tmo',1)");s=await st();c=await pg.evaluate("()=>{const r=RT.tmo;return r.items[r.i]}")
        want='' if a['t']!=c['t'] else ('flip' if a['ch']==c['ch'] else 'chan') if a['t']=='yt' else 'board'
        seen.append((a['t'],c['t'],s['tx'] or 'swap'))
        if s['tx']!=want or s['sg']!=(want=='') or not s['oa']:bad.append(f'{sz} {a["t"]}->{c["t"]}: {s} wanted {want or "swap"}')
        if FILM and (want or 'swap') not in [x for x,_ in kinds if _==sz]:await film((want or 'swap')+'_'+sz);kinds.append((want or 'swap',sz))
        await pg.wait_for_timeout(1250);s=await st()
        if s['n']!=1 or s['tx'] or s['sg'] or s['busy'] or not s['q'] or s['fbg'] or s['an']:bad.append(f'{sz} not at rest after {want or "swap"}: {s}')
        cl=await pg.evaluate("()=>{const c=$('tmo').getBoundingClientRect(),o=[];$('tb').querySelectorAll('.fi *').forEach(e=>{if(e.closest('[hidden],.spbl')||!e.offsetParent&&!(e instanceof SVGElement))return;const q=e.getBoundingClientRect();if(q.width>1&&q.height>1&&(q.right>c.right+1||q.bottom>c.bottom+1||q.left<c.left-1||q.top<c.top-1))o.push((e.className.baseVal??e.className)+':'+e.textContent.slice(0,20))});return o.slice(0,3)}")
        if cl:bad.append(f'{sz} {c["t"]} outside the card: {cl}')
      print(sz,seen)
    await pg.evaluate("()=>{const t=$('tmo');t.style.height='';t.style.flex=''}")
    # 2. nothing interrupts a change: new data, a clock step and taps while it runs
    for start,name in ((0,'board'),(3,'flip'),(4,'chan'),(2,'swap')):
      await pg.evaluate("()=>{YTR.rd=0;RT.tmo.s='';tmRender()}");await pg.wait_for_timeout(1200);await goto(start)
      r=await pg.evaluate("""async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms)),r=RT.tmo;step('tmo',1);const n=$('tb').lastElementChild,id=r.items[r.i].id,h=n.innerHTML;let same=true,rep=0;
        $('tb').addEventListener('animationstart',()=>{},{once:true});
        for(let k=0;k<5;k++){await W(60);YT.v[0].t+='!';const it=stItems();it.forEach(x=>{x.s+='~'+k});setItems('tmo',it,1);step('tmo',1,1);if(n!==$('tb').lastElementChild||n.innerHTML!==h)same=false}
        const mid=r.items[r.i].id===id;const an=document.getAnimations().filter(a=>a.playState==='running'&&a.effect.target&&a.effect.target.closest('#tb')).length;
        await W(1100);return {same,mid,an,after:r.items[r.i].id===id,busy:r.busy,n:$('tb').children.length}}""")
      print('interrupt',name,r)
      if not(r['same'] and r['mid'] and r['after'] and not r['busy'] and r['n']==1):bad.append(f'{name} interrupted {r}')
      await pg.evaluate("()=>{YT.v[0].t=YT.v[0].t.replace(/!+$/,'');YT.v.forEach(v=>0)}")
    # 3. taps: two quick taps = two changes, one after the other, never on top of each other
    await pg.evaluate("()=>{YTR.rd=0;RT.tmo.s='';tmRender()}");await pg.wait_for_timeout(1200);await goto(0)
    r=await pg.evaluate("""async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms)),r=RT.tmo;let mx=0;step('tmo',1);step('tmo',1);step('tmo',1);for(let k=0;k<30;k++){await W(90);mx=Math.max(mx,[...$('tb').children].length)}return {i:r.i,mx,busy:r.busy}}""");print('taps',r)
    if r!={'i':2,'mx':2,'busy':0}:bad.append('taps '+str(r))
    # 4. new data keeps the page you are looking at, even when the list grows or reorders; the page going away moves on once
    r=await pg.evaluate("""async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms)),r=RT.tmo;await W(1200);const k=r.items.findIndex(x=>x.t==='yt');r.i=k;r.last=r.items[k];redraw('tmo');const id=r.items[k].id,n=$('tb').lastElementChild;
      const it=stItems();it.unshift({t:'bin',s:'x'});setItems('tmo',it,1);const a={stay:r.items[r.i].id===id,same:$('tb').lastElementChild===n,busy:r.busy};
      const it2=stItems().filter(x=>x.id!==id);setItems('tmo',it2,1);a.moved=r.items[r.i].id!==id&&r.busy===1;await W(1200);a.one=$('tb').children.length===1;return a}""");print('stays',r)
    if not all([r['stay'],r['same'],not r['busy'],r['moved'],r['one']]):bad.append('stays '+str(r))
    # 5. two rounds of YouTube bring other channels and videos; all channels appear within a few rounds
    r=await pg.evaluate("()=>{const o=[];for(let k=0;k<4;k++){YTR.rd=k;o.push(ytSlot().map(v=>v.id))}YTR.rd=0;return o}");print('rounds',r)
    if set(sum(r,[]))!={'a1','a2','b1','b2','b3','c1'} or any(len(x)!=len(set(x)) or len(x)>4 for x in r) or r[0]!=['a1','a2','b1','b2']:bad.append('rounds '+str(r))
    # 6. quiet hours: a plain fade, no glass
    r=await pg.evaluate("()=>{const q=window.quietNow;window.quietNow=()=>true;RT.tmo.s='';tmRender();settle('tmo',1);step('tmo',1);const o=[$('tb').lastElementChild.dataset.tx,$('tmo').classList.contains('sg')];window.quietNow=q;return o}");print('quiet',r)
    if r!=['fade',False]:bad.append('quiet '+str(r))
    # 7. every other card: data landing mid-change waits, and the change ends clean
    await pg.wait_for_timeout(1200)
    for k in ('wx','nw','vg'):
      r=await pg.evaluate("""async k=>{const W=ms=>new Promise(r=>setTimeout(r,ms)),r=RT[k];if(r.items.length<2)return 'one page';settle(k,1);step(k,1);const n=rotLive(r);await W(120);redraw(k);if(k==='wx')staleTick();const kept=rotLive(r)===n&&r.busy===1;await W(1100);return [kept,r.busy,$(r.box).querySelectorAll('.fi').length,document.getAnimations().filter(a=>a.playState==='running'&&a.effect.target&&a.effect.target.closest('#'+r.box+' .fi.out')).length]}""",k);print(k,r)
      if r!='one page' and r!=[True,0,1,0]:bad.append(k+' '+str(r))
    # 8. music comes forward with the stack's own animation, waits for a change in progress, and scrolls back to the page it covered
    r=await pg.evaluate("""async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms)),r=RT.tmo,S=(id,ti,sh)=>({id,ti,ar:'Band',art:'https://i.scdn.test/'+id+'.jpg',art64:'',dur:2e5,pos:1e4,at:Date.now(),dev:'PC',dt:'computer',sh,rp:'off'}),o={};
      LS.s('spRt','test');SP.t=Infinity;   /* signed in, not polling: a card with no sign-in behind it is put away (spOld) */
      YTR.rd=0;r.s='';tmRender();await W(1200);r.i=3;r.last=r.items[3];redraw('tmo');step('tmo',1);const mid=rotLive(r),id=r.items[r.i].id;spSet(S('red','One',0));await W(300);
      o.waits=rotLive(r)===mid&&r.items[r.i].id===id&&r.busy===1;await W(900);o.came=r.items[r.i].t;o.swap=$('tmo').classList.contains('sg');await W(1300);o.rest=[r.busy,$('tb').children.length,r.items[0].t];
      const n=rotLive(r);spSet(S('red','One',1));o.quiet=rotLive(r)===n&&!r.busy;await W(100);spSet(S('blue','Two',1));await W(150);o.song=rotLive(r).dataset.tx;window.SPX=[S('teal','Three',1),id];return o}""")
    if FILM:await film('song_nat')
    r2=await pg.evaluate("""async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms)),r=RT.tmo,o={};await W(1200);spSet(null);o.dir=$('tmo').style.getPropertyValue('--dir');o.sg=$('tmo').classList.contains('sg');o.back=r.items[r.i].id===window.SPX[1];return o}""")
    if FILM:await film('back_nat')
    r3=await pg.evaluate("""async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms)),r=RT.tmo,o={};await W(1300);step('tmo',1);spSet(window.SPX[0]);await W(100);spSet(null);await W(2600);o.blip=[r.items[r.i].t,r.busy,$('tb').children.length];
      const si=window.stItems;window.netItems=()=>[];YT.v=[];tmRenderTx();await W(700);o.hid=!$('tmo').offsetParent;spSet(window.SPX[0]);await W(60);o.opens=!!$('tmo').offsetParent||'wait';await W(1500);o.shown=!!$('tmo').offsetParent&&r.items[r.i].t==='sp'&&$('tb').children.length===1&&!r.busy;return o}""")
    print('music',r,r2,r3)
    if r!={'waits':True,'came':'sp','swap':True,'rest':[0,1,'sp'],'quiet':True,'song':'song'}:bad.append('music in '+str(r))
    if r2!={'dir':'-1','sg':True,'back':True}:bad.append('music out '+str(r2))
    if r3['blip'][1:]!=[0,1] or r3['blip'][0]=='sp' or not r3['shown']:bad.append('music edge '+str(r3))
    await b.close()
  if errs:bad.append('errors '+str(errs[:4]))
  print('stackmove ok' if not bad else 'stackmove FAILED\n'+'\n'.join(bad[:20]))
asyncio.run(main())
