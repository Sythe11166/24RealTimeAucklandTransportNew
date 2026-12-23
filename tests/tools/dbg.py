# Focus cards W-B (21 Dec 2026): every focus state x every landscape iPad size x hard data (long stop and street names, long headsigns,
# a disruption, very late buses, no next bus, no bus at all, bins with no rain, rain already falling, no bins tomorrow).
# Audits each tile: nothing spills out of a tile or the card, no text under 15px, no "…", the big answer fits its column,
# 2-4 tiles shown when there are 2+ to show, and the third of three runs full width. Must print "focus ok".
# Screens of every case at the owner's 1188x863 go to $OUT/focus/.
import asyncio,os,sys,re,json,datetime as D
_HERE=os.path.dirname(os.path.abspath(__file__))
_src=open(os.path.join(_HERE,'now_moments.py')).read().split('\nasync def main')[0]
G={'__file__':os.path.join(_HERE,'now_moments.py')};exec(_src,G)
from playwright.async_api import async_playwright
AT=G['AT'];NZ=G['NZ'];wxm=G['wxm'];base_resp=G['base_resp'];FRD={f[0]:f for f in G['FR']};TRUNC=G['TRUNC']
OUT=os.path.join(os.environ.get('OUT','/tmp/glance-shots'),'focus');os.makedirs(OUT,exist_ok=True)
SIZES=[('L11',1112,834),('L13',1366,1024),('L10',1080,810),('mini',1133,744),('L11M',1180,820),('L13w',1188,863)]
if os.environ.get('ONLYW'):SIZES=[('L13w',1188,863)]
if os.environ.get('ONLY'):SIZES=[x for x in SIZES if x[0]==os.environ['ONLY']]
LONGSTOP="stopPos.name='Great North Road opposite Countdown Grey Lynn';"
LONGOFF="OFF.name='Customs Street West opposite Commercial Bay';"
LONGHEAD="(IS.busAll||[]).forEach(b=>b.head='New Lynn To Wynyard Quarter Via Sandringham Road And Dominion Road');"
ALERT="IS.alerts=[{h:'Detour: Routes 22N, 22R, 24B and 24R detoured via Ponsonby Road because of roadworks on Karangahape Road',ok:0}];"
CASES={
 'wake':[('base',''),('long',LONGSTOP+LONGOFF+LONGHEAD),('alert',ALERT),('alertlong',ALERT+LONGSTOP+LONGOFF+LONGHEAD),
   ('late',"(IS.busAll||[]).forEach(b=>{b.late=1260});"),('nonext',"IS.busAll=(IS.busAll||[]).slice(0,1);"),
   ('later',"(IS.busAll||[]).forEach(b=>{b.mins+=40;b.exp+=2400});"),('nobus',"IS.busAll=[];"),('nooff',"OFF.rows={};"),('nowx',"IS.W=null;"),
   ('jacket',"IS.W.kind='part';IS.W.hx.forEach(x=>x.p=x.hr===16&&x.d===F5.format(new Date())?80:5);"),
   ('eventfirst',"LS.s('gbu','https://script.google.com/macros/s/AKfycbTESTtestTESTtestTESTtest1234/exec');LS.s('gbk','k'.repeat(32));GB.at=Date.now();GB.cal={ev:[{id:'e',t:'Breakfast with the regional leadership group',s:Date.now()+25*6e4,e:Date.now()+85*6e4,ad:false,loc:'',c:''}]};")],
 'alert':[('base',''),('long',LONGSTOP+LONGOFF+LONGHEAD)],
 'home':[('base',''),('binsonly',"IS.W.hx.forEach(x=>x.p=5);"),('raining',"IS.W.hx.forEach((x,i)=>x.p=i<5?90:5);"),
   ('allnight',"IS.W.hx.forEach(x=>x.p=90);"),('nobins',"LS.s('binDay','-1');"),('washing',"LS.s('washMode','auto');")],
 'wind':[('base',''),('nobins',"LS.s('binDay','-1');"),('longhead',"NOW.tom&&(NOW.tom.b.head='New Lynn To Wynyard Quarter Via Sandringham Road');"+LONGSTOP),('nonext',"NOW.tom&&(NOW.tom.n=null);"),
   ('early',"GB.at=Date.now();{const d0=smDay0(nowTomDate()),t=NOW.tom;t.R.forEach(r=>r.ar=r.m+30);t.b.ar=t.b.m+30;const s=t.b.ar-9;GB.cal={ev:[{id:'e',t:'Breakfast with the regional leadership group',s:d0+s*6e4,e:d0+(s+60)*6e4,ad:false,loc:'',c:''}]}};")]}
AUDIT=r"""()=>{const w=document.querySelector('main[data-fv] .nfv .wb');if(!w||!w.offsetParent)return {err:'no focus card'};
 const P=[],card=w.closest('section').getBoundingClientRect(),T=[...w.querySelectorAll('.wbg>.wbt')].filter(t=>!t.hidden),cand=w.querySelectorAll('.wbg>.wbt').length;
 const inside=(r,c)=>r.left>=c.left-1&&r.right<=c.right+1&&r.top>=c.top-1&&r.bottom<=c.bottom+1;
 w.querySelectorAll('*').forEach(e=>{if(!e.offsetParent||e.closest('[hidden]'))return;const r=e.getBoundingClientRect();if(!r.width)return;
   if(!inside(r,card))P.push('outside card: '+(e.className.baseVal??e.className)+' '+(e.textContent||'').trim().slice(0,30));
   const t=e.closest('.wbt');if(t&&e!==t&&!inside(r,t.getBoundingClientRect()))P.push('outside tile: '+(e.className.baseVal??e.className)+' '+(e.textContent||'').trim().slice(0,30));
   const own=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());if(own){const fs=parseFloat(getComputedStyle(e).fontSize);if(fs<14.9)P.push('small text '+fs.toFixed(1)+': '+e.textContent.trim().slice(0,30));
     if(/…/.test(e.textContent))P.push('ellipsis: '+e.textContent.trim().slice(0,30));
     if(e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).overflow!=='visible')P.push('cut: '+e.textContent.trim().slice(0,40))}});
 T.forEach(t=>{if(t.scrollHeight>t.clientHeight+1||t.scrollWidth>t.clientWidth+1)P.push('tile overflows: '+t.className+' '+t.textContent.trim().slice(0,30))});
 const h=w.querySelector('.wbh'),L=w.querySelector('.wbl');if(h&&h.getBoundingClientRect().right>L.getBoundingClientRect().right+1)P.push('hero wider than its column');
 if(L.scrollHeight>L.clientHeight+1)P.push('left column overflows');
 if(cand>=2&&T.length<2)P.push('only '+T.length+' tile(s) of '+cand);
 if(T.length===3&&!T[2].classList.contains('wide'))P.push('third tile not wide');
 if(T.length>4)P.push('more than 4 tiles');
 return {n:T.length,cand,P,tiles:T.map(t=>t.className.replace('wbt ','').replace(' wide','')+(t.classList.contains('wide')?'*':''))}}"""
if os.environ.get('DBG'):AUDIT=AUDIT.replace('return {n:T.length','return {dbg:(()=>{const t=w.querySelector(".t-off");if(!t)return 0;const r=t.getBoundingClientRect(),g=t.querySelector(".wbsign").getBoundingClientRect(),l=t.querySelector(".wbol");return [r.top,r.bottom,g.top,g.bottom,t.clientHeight,t.scrollHeight,l.clientHeight,l.scrollHeight,getComputedStyle(t).paddingBottom,t.className,t.querySelector(".wf").className]})(),n:T.length')
TL=[]
async def main():
  bad=[];rows=[]
  async with async_playwright() as p:
    b=await p.chromium.launch()
    for name,cases in CASES.items():
      f=FRD[name];t=D.datetime.strptime(f[1],'%Y-%m-%d %H:%M').replace(tzinfo=NZ);cancel=f[3];ls=f[2]
      def at_resp(path,t=t,cancel=cancel):
        m=re.search(r'filter\[date\]=(\d{4}-\d\d-\d\d).*start_hour\]=(\d+)',path)
        if '/stoptrips' in path and m and m.group(1)!=t.strftime('%Y-%m-%d'):
          d0=D.datetime.strptime(m.group(1),'%Y-%m-%d').replace(tzinfo=NZ)+D.timedelta(hours=int(m.group(2)))
          return {'data':[{'type':'stoptrips','id':str(k),'attributes':{'route_id':('24R' if k%2==0 else '24B')+'-202','trip_id':'tom%d'%k,'stop_sequence':12,'departure_time':(d0+D.timedelta(minutes=12+k*11)).strftime('%H:%M:%S'),'arrival_time':(d0+D.timedelta(minutes=12+k*11)).strftime('%H:%M:%S'),'trip_headsign':'Britomart','pickup_type':0}} for k in range(16)]}
        r=base_resp(path)
        if cancel and 'tripupdates' in path:
          e=r['response']['entity']
          if e:e[0]['trip_update']['trip']['schedule_relationship']=3
        return r
      AT.at_resp=at_resp;AT.nz=lambda t=t:t;body=json.dumps(wxm(t,f[4]))
      for o,W,H in SIZES:
        ctx=await b.new_context(service_workers='block',viewport={'width':W,'height':H},device_scale_factor=(3 if os.environ.get('TILES') else 2) if o=='L13w' else 1)
        ms=int(t.timestamp()*1000)
        init="try{localStorage.setItem('at','x');localStorage.setItem('stop','1234');localStorage.setItem('cmOn','06:30');localStorage.setItem('cmOff','08:30');localStorage.setItem('vfilt','all');localStorage.setItem('dimOn','23:30');localStorage.setItem('off','7001');"+''.join(f"localStorage.setItem('{k}','{v}');" for k,v in ls.items())+"}catch(e){}"
        await ctx.add_init_script("(()=>{const off=%d-Date.now(),R=Date;class F extends R{constructor(...a){a.length?super(...a):super(R.now()+off)}static now(){return R.now()+off}};window.Date=F})();"%ms+init)
        def mk(body):
          async def route(r):
            if '/fonts/' in r.request.url and os.environ.get('SLOWFONTS'): await asyncio.sleep(9.9)   # a font that comes after the card was fitted
            if 'open-meteo' in r.request.url: return await r.fulfill(body=body,content_type='application/json')
            return await AT.route(r)
          return route
        await ctx.route('**/*',mk(body));pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('https://ipad.test/index.html');await pg.wait_for_timeout(9000)
        await pg.add_style_tag(content='*,*::before,*::after{animation-duration:0s!important;animation-delay:0s!important;transition:none!important}')
        for cn,js in cases:
          await pg.evaluate("()=>{const c=x=>x==null?x:JSON.parse(JSON.stringify(x));if(!window.__S)window.__S={b:c(IS.busAll),a:c(IS.alerts),w:c(IS.W),sn:stopPos&&stopPos.name,on:OFF.name,or:c(OFF.rows),tom:c(NOW.tom),bd:LS.g('binDay',''),wm:LS.g('washMode','')};const S=window.__S;IS.busAll=c(S.b);IS.alerts=c(S.a);IS.W=c(S.w);if(stopPos)stopPos.name=S.sn;OFF.name=S.on;OFF.rows=c(S.or);NOW.tom=c(S.tom);LS.s('binDay',S.bd);LS.s('washMode',S.wm)}")   # each case starts from the moment's own data
          await pg.evaluate("js=>{try{(new Function(js))()}catch(e){console.log(e)}const m=document.querySelector('main');NOW.h={};NOW.dk='';nowApply();nowDraw(m.dataset.lead,($('bus').dataset.why)||'home')}",js)
          await pg.wait_for_timeout(700)
          a=await pg.evaluate(AUDIT);cut=[c for c in await pg.evaluate(TRUNC) if '#bus' in c or '#wx' in c or 'wb' in c]
          P=(a.get('P') or [])+([a['err']] if a.get('err') else [])+cut+errs[-1:]
          if [x for x in P if 'outside tile' in x]:
            M='''()=>{const w=document.querySelector('main[data-fv] .nfv .wb');const t=w.querySelector('.t-then'),q=e=>{const r=e.getBoundingClientRect();return [e.className,r.left,r.right,r.top,r.bottom,e.scrollWidth,e.clientWidth,e.offsetWidth,e.hasAttribute('hidden')].map(x=>typeof x==='number'?Math.round(x*10)/10:x)};return JSON.stringify({tile:q(t),pr:getComputedStyle(t).paddingRight,kids:[...t.querySelectorAll('*')].map(q),n:w.querySelector('.wbg').dataset.n,z:getComputedStyle(document.body).zoom})}'''
            print('M1',cn,await pg.evaluate(M));await pg.evaluate('()=>{window.LOG=[];wbFit()}');print('M2 after another fit',await pg.evaluate(M));await pg.wait_for_timeout(800);print('M3',(await pg.evaluate(AUDIT)).get('P'))
          rows.append((name,cn,o,a.get('n'),a.get('cand'),a.get('tiles'),a.get('dbg','')))
          if P:bad.append((name,cn,o,P[:4]))
          if o=='L13w':
            bb=await pg.evaluate("()=>{const s=document.querySelector('main[data-fv] .nfv .wb');if(!s)return null;const r=s.closest('section').getBoundingClientRect();return [r.x,r.y,r.width,r.height]}")
            if bb:await pg.screenshot(path=f'{OUT}/{name}_{cn}.png',clip={'x':bb[0],'y':bb[1],'width':bb[2],'height':bb[3]})
            if os.environ.get('TILES'):   # every visible tile on its own (design review)
              for k,tb in enumerate(await pg.evaluate("()=>[...document.querySelectorAll('main[data-fv] .wbg>.wbt:not([hidden])')].map(t=>{const r=t.getBoundingClientRect();return [r.x,r.y,r.width,r.height,t.className.replace('wbt ','').replace(' wide','')+'|'+(t.querySelector('small,.wbhd')||t).textContent.trim().slice(0,24)]})")):
                os.makedirs(OUT+'/tiles',exist_ok=True);await pg.screenshot(path=f'{OUT}/tiles/{name}_{cn}_{k}.png',clip={'x':tb[0]-6,'y':tb[1]-6,'width':tb[2]+12,'height':tb[3]+12});TL.append((f'{name}_{cn}_{k}',tb[4],tb[2],tb[3]))
        await ctx.close()
    await b.close()
  for r in rows:
    if os.environ.get('V') or r[2]=='L13w':print(*r)
  for x in bad:print('BAD',*x)
  print('focus ok' if not bad else 'focus FAIL %d'%len(bad))
  if os.environ.get('TILES'):json.dump(TL,open(OUT+'/tiles/index.json','w'))
asyncio.run(main())
