import os as _os
ROOT=_os.path.abspath(_os.path.join(_os.path.dirname(__file__),'..','..'))+'/'
FX=lambda p:('tests/fixtures/'+p) if p.startswith('data/') and _os.path.exists(ROOT+'tests/fixtures/'+p) else p   # the data loop's files: test copies
OUT=_os.environ.get('OUT','/tmp/glance-shots');_os.makedirs(OUT,exist_ok=True)
HERE=_os.path.dirname(_os.path.abspath(__file__))
import asyncio,os,re,json,time
exec(open(_os.path.join(HERE,'clip.py')).read().split('async def main')[0])
NOW=int(time.time()*1000)
YTJ=json.dumps({'at':NOW,'v':[{'id':'abc','t':'The Economics of Every Bus Route in Auckland Explained','ch':'Big A','av':'https://yt3.test/av.jpg','ts':NOW-2*3600e3,'th':'https://i.ytimg.test/th_red.jpg','c':[150,40,50]},{'id':'b2','t':'Two','ch':'Big A','av':'https://yt3.test/av.jpg','ts':NOW-26*3600e3,'th':'https://i.ytimg.test/th_blue.jpg'},{'id':'b3','t':'Three','ch':'Atrioc','av':'https://yt3.test/av.jpg','ts':NOW-60*3600e3,'th':'https://i.ytimg.test/th_green.jpg'}]})
SPS=[('longdev',"{id:'9',ti:'Good To Be',ar:'Some Artist',art:'https://i.scdn.test/blue.jpg',dur:200000,pos:80000,at:Date.now(),dev:'DESKTOP-SYTHE-GAMING-PC',dt:'computer',sh:1,rp:'context'}"),('blue',"{id:'1',ti:'Good To Be',ar:'Some Artist',art:'https://i.scdn.test/blue.jpg',dur:200000,pos:80000,at:Date.now(),dev:'SYTHE-PC',dt:'computer',sh:1,rp:'context'}"),
     ('red',"{id:'2',ti:'A Really Long Song Title That Keeps Going On',ar:'Artist One, Artist Two',art:'https://i.scdn.test/red.jpg',dur:180000,pos:20000,at:Date.now(),dev:'iPhone',dt:'smartphone',sh:0,rp:'track'}"),
     ('green',"{id:'3',ti:'Mornings',ar:'Band',art:'https://i.scdn.test/green.jpg',dur:240000,pos:200000,at:Date.now(),dev:'Kitchen speaker',dt:'speaker',sh:0,rp:'off'}")]
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    async def bridge(r):
      BR['n']+=1
      return await r.fulfill(body=_j.dumps(BR['j']),content_type='application/json',headers={'access-control-allow-origin':'*'})
    async def h(r):
      u=r.request.url
      if u.startswith('https://ipad.test/'):
        pth=ROOT+FX(u.split('https://ipad.test/')[1].split('?')[0])
        if pth.endswith('data/yt.json'): return await r.fulfill(body=YTJ,content_type='application/json')
        return await (r.fulfill(path=pth) if os.path.exists(pth) else r.fulfill(status=404,body=''))
      m=re.search(r'ytimg\.test/th_(\w+)\.jpg',u)
      if m:
        import io
        from PIL import Image as _I
        bb=io.BytesIO();_I.new('RGB',(320,180),{'red':(200,40,50),'blue':(40,90,200),'green':(40,160,80)}[m.group(1)]).save(bb,'JPEG');return await r.fulfill(body=bb.getvalue(),content_type='image/jpeg',headers={'access-control-allow-origin':'*'})
      await r.abort()
    errs=[];bad=[];BR={'j':None,'n':0}
    import json as _j
    import datetime
    t=datetime.datetime(2026,12,20,12,17,tzinfo=datetime.timezone(datetime.timedelta(hours=13)))
    pg=await b.new_page(service_workers='block',viewport={'width':1188,'height':863},device_scale_factor=2);pg.on('pageerror',lambda e:errs.append(str(e)));await pg.clock.install();await pg.route('**/*',h);await pg.route('https://script.google.com/**',bridge);await pg.goto('https://ipad.test/index.html')
    await pg.evaluate("()=>{localStorage.setItem('dimOn','');localStorage.setItem('away','0');localStorage.setItem('cmOn','05:00');localStorage.setItem('cmOff','05:01');LS.s('at','x');LS.s('stop','1234');LS.s('gbu','https://script.google.com/macros/s/AKfycbTESTtestTESTtestTESTtest1234/exec');LS.s('gbk','k'.repeat(32))}");await pg.reload();await pg.wait_for_timeout(3000)
    await pg.evaluate(SETUP);await pg.clock.set_fixed_time(t)
    await pg.evaluate("()=>{const dd=[];for(let k=0;k<6;k++){const dt=F5.format(new Date(Date.now()+k*864e5));dd.push({d:dt,p:5,hu:50,w:20,cc:20,hr:[8,9,10,11,12,13,14,15].map(x=>({h:x,p:5,hu:50,w:20}))})}IS.W=IS.W||{};IS.W.dd=dd}")

    T0=int(t.timestamp()*1000);M=60000
    def bj(ev=True,n=7,poison=False,ok=True):
      return {'ok':ok,'v':1,'at':T0,
        'mail':{'n':n,'more':False,'m':([{'id':'a1','f':'Mighty Ape','s':'Your order has shipped and is on its way to you today' if not poison else '<img src=x onerror="window.__x=1">Order','p':'Good news! Your parcel is with NZ Post and should arrive by end of day.','t':T0-12*M},
               {'id':'a2','f':'IRD','s':'Your income tax assessment is ready','p':'Log in to myIR to see it.','t':T0-60*M},
               {'id':'a3','f':'Kiwibank','s':'Statement available','p':'Your December statement is ready to view.','t':T0-180*M}][:min(3,n)] if n else [])},
        'cal':{'day':'2026-12-20','ev':([{'id':'e1','t':'Lunch with Sam','s':T0+13*M,'e':T0+73*M,'ad':False,'loc':'Ponsonby Rd, Auckland','c':'#6aa6e6'},
               {'id':'e2','t':'Christmas shopping','s':T0+103*M,'e':T0+193*M,'ad':False,'loc':'Sylvia Park','c':'#8bd17c'},
               {'id':'e3','t':'Call Dad','s':T0+283*M,'e':T0+313*M,'ad':False,'loc':'','c':'#ffd36e'},
               {'id':'e4','t':'Movie night','s':T0+433*M,'e':T0+583*M,'ad':False,'loc':'Flat','c':'#c9a7ff'},
               {'id':'e5','t':'Work','s':T0+(21*60+43)*M,'e':T0+(30*60)*M,'ad':False,'loc':'Glen Innes','c':'#6aa6e6'}] if ev else [])}}
    async def load(j):
      BR['j']=j;await pg.evaluate("async()=>{GB.t=0;await gbLoad(true);tmRender()}");await pg.wait_for_timeout(300);await pg.wait_for_timeout(1300)
    items="()=>RT.tmo.items.map(x=>x.t)"
    await load(bj())
    it=await pg.evaluate(items);cur=await pg.evaluate("()=>RT.tmo.items[RT.tmo.i].t")
    print('items',it,'showing',cur)
    for k in ('hol','cal','mail'):
      if k not in it: bad.append('missing '+k)
    if it[:1]!=['cal'] or cur!='cal': bad.append('event in 13 min should lead and show')
    # each page, short and tall: nothing outside the card, no "…", nothing under 15px, nothing empty
    CHK="""()=>{const c=document.querySelector('#tmo .fi:not(.out) .stc');if(!c)return['no card'];const B=c.getBoundingClientRect(),out=[];
      c.querySelectorAll('*').forEach(e=>{if(!e.offsetParent||e.hidden)return;const own=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());if(!own)return;const q=e.getBoundingClientRect(),s=getComputedStyle(e);
        if(q.right>B.right+1||q.bottom>B.bottom+1||q.left<B.left-1||q.top<B.top-1)out.push('outside: '+e.textContent.trim().slice(0,30));
        if(/…/.test(e.textContent))out.push('ellipsis: '+e.textContent.trim().slice(0,30));
        if(parseFloat(s.fontSize)<15)out.push('small '+s.fontSize+': '+e.textContent.trim().slice(0,20));
        if(s.whiteSpace==='nowrap'&&s.overflow!=='visible'&&(e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1))out.push('cut: '+e.textContent.trim().slice(0,30))});return out}"""
    for sz,hgt in (('short','134px'),('tall','330px'),('natural','')):
      await pg.evaluate("h=>{const t=$('tmo');t.style.height=h;t.style.flex=h?'none':'';refitAll()}",hgt);await pg.wait_for_timeout(300)
      for k in ('hol','cal','mail'):
        await pg.evaluate("k=>{const r=RT.tmo,i=r.items.findIndex(x=>x.t===k);r.i=i;paint('tmo')}",k);await pg.wait_for_timeout(1600)
        tone=await pg.evaluate("()=>$('tmo').style.getPropertyValue('--tone')")
        if k in ('hol','mail') and tone: bad.append(k+' '+sz+': white card washed '+tone)
        r=await pg.evaluate(CHK)
        await pg.locator('#tmo').screenshot(path=OUT+'/stackx_%s_%s.png'%(k,sz))
        if r: bad.append('%s %s: %s'%(k,sz,r[:3]))
        print(k,sz,'ok' if not r else r[:3])
    # YouTube (20 Dec 2026): one slot a round (2 videos at 2/3 of a page each), no "ago" line, title has room
    await pg.evaluate("async()=>{YT.t=0;if(typeof ytLoad==='function')await ytLoad();YT.v.forEach((x,k)=>x.ts=Date.now()-[2,26,60,80][k%4]*36e5);tmRender()}");await pg.wait_for_timeout(600)
    yi=await pg.evaluate("()=>{const r=RT.tmo,y=r.items.filter(x=>x.t==='yt');return {n:y.length,ids:y.map(x=>x.s),len:y.map(x=>r.o.len(x,12000)),all:r.items.length}}")
    print('yt slot',yi)
    if yi['n']==0: bad.append('yt: no YouTube pages')
    elif yi['n']>4: bad.append('yt: more than 4 pages a round')
    elif yi['n']==2 and yi['len']!=[8000,8000]: bad.append('yt: page length %s'%yi['len'])
    r2=await pg.evaluate("()=>{const r=RT.tmo;r.i=r.items.length-1;step('tmo',1);return r.items.filter(x=>x.t==='yt').map(x=>x.s)}")
    if yi['n']==2 and r2==yi['ids']: bad.append('yt: window did not move on a new round')
    for sz,hgt in (('short','134px'),('tall','330px'),('natural','')):
      await pg.evaluate("h=>{const t=$('tmo');t.style.height=h;t.style.flex=h?'none':'';refitAll()}",hgt);await pg.wait_for_timeout(300)
      await pg.evaluate("()=>{YTR.rd=0;tmRender();const r=RT.tmo,i=r.items.findIndex(x=>x.t==='yt');r.i=i;paint('tmo')}");await pg.wait_for_timeout(1600)
      r=await pg.evaluate(CHK)
      if await pg.evaluate("()=>!!document.querySelector('#tmo .fi:not(.out) .yts')"): r.append('ago line still there')
      await pg.locator('#tmo').screenshot(path=OUT+'/stackx_yt_%s.png'%sz)
      if r: bad.append('yt %s: %s'%(sz,r[:3]))
    await pg.evaluate("()=>{const t=$('tmo');t.style.height='';t.style.flex='';refitAll()}")
    # after a swap from a white page to a dark one (YouTube), the separation is the dark page's own, not the white page's leftover
    await pg.evaluate("k=>{const r=RT.tmo,i=r.items.findIndex(x=>x.t===k);r.i=i;paint('tmo')}",'hol');await pg.wait_for_timeout(1600)
    await pg.evaluate("k=>{const r=RT.tmo,i=r.items.findIndex(x=>x.t===k);r.i=i;paint('tmo')}",'yt');await pg.wait_for_timeout(1600)
    tn=await pg.evaluate("()=>{const a=$('tmo').style.getPropertyValue('--tone');sepCards();return [a,$('tmo').style.getPropertyValue('--tone')]}")
    print('yt tone after swap',tn)
    if tn[0]!=tn[1]: bad.append('yt kept the last page wash '+str(tn))
    # hide rules
    await load(bj(ev=False,n=0));it=await pg.evaluate(items);print('nothing on, nothing unread:',it)
    if 'cal' in it or 'mail' in it: bad.append('cal/mail should hide')
    await load({'ok':False,'e':'key'});it=await pg.evaluate(items);er=await pg.evaluate("()=>GB.err")
    print('refused:',er)
    if 'key' not in er: bad.append('refused key not reported')
    # only cal hidden when tomorrow is empty and nothing left today: events all earlier today
    j=bj();j['cal']['ev']=[{'id':'p','t':'Breakfast','s':T0-200*M,'e':T0-150*M,'ad':False,'loc':'','c':''}];await load(j)
    if 'cal' in await pg.evaluate(items): bad.append('cal should hide when today is over and tomorrow is empty')
    # Day off: hidden when the next holiday is more than 14 days away, shown the day before
    import datetime as _d
    async def at(y,m,d,hh=12):
      await pg.clock.set_fixed_time(_d.datetime(y,m,d,hh,0,tzinfo=_d.timezone(_d.timedelta(hours=13))));await pg.evaluate("()=>tmRender()");return await pg.evaluate(items)
    far=await at(2027,3,1);near=await at(2026,12,24);hi=await pg.evaluate("()=>{const h=holInfo();return h&&[h.n,h.name,h.run,h.br&&h.br.tot]}")
    print('1 Mar 2027:',far,'| 24 Dec 2026:',near,hi)
    if 'hol' in far: bad.append('Day off should hide 25 days out')
    if hi!=[1,'Christmas Day',4,11]: bad.append('holiday info '+str(hi))
    await pg.clock.set_fixed_time(t)
    # poisoned data stays text
    await load(bj(poison=True))
    await pg.evaluate("k=>{const r=RT.tmo,i=r.items.findIndex(x=>x.t==='mail');r.i=i;paint('tmo')}",'mail');await pg.wait_for_timeout(800)
    x=await pg.evaluate("()=>[!!document.querySelector('#tmo img[src=\"x\"]'),window.__x===1]")
    if any(x): bad.append('xss '+str(x))
    # new mail comes forward once; nothing fetched on the night screen
    j=bj();j['cal']['ev']=[];await load(j)
    j2=bj();j2['cal']['ev']=[];j2['mail']['m'].insert(0,{'id':'n9','f':'Mum','s':'Dinner on Sunday?','p':'Are you coming?','t':T0-1*M});j2['mail']['n']=8
    await pg.evaluate("()=>{const r=RT.tmo;r.i=0;paint('tmo')}");await load(j2);await pg.wait_for_timeout(1300);await pg.evaluate("()=>{NOW.chg=RT.tmo.tap=RT.tmo.at=0;settle('tmo');tmRender()}");await pg.wait_for_timeout(1300);print('  waits:',await pg.evaluate('()=>SAY.wait'));cur=await pg.evaluate("()=>RT.tmo.items[RT.tmo.i].t")
    print('after new mail showing',cur)
    if cur!='mail': bad.append('new mail should come forward')
    await pg.evaluate("()=>{const r=RT.tmo;r.i=0;paint('tmo');tmRender()}");cur2=await pg.evaluate("()=>RT.tmo.items[RT.tmo.i].t")
    if cur2=='mail' and (await pg.evaluate("()=>RT.tmo.items[0].t"))!='mail': bad.append('mail should come forward only once')
    n0=BR['n'];await pg.evaluate("async()=>{DM.on=true;GB.t=0;await gbLoad();DM.on=false}")
    if BR['n']!=n0: bad.append('fetched on the night screen')
    # music playing: the stack keeps it, plus an event about to start
    await load(bj());it=await pg.evaluate("()=>{SP.now={id:'1',ti:'Song',ar:'A',dur:2e5,pos:1e4,at:Date.now(),dev:'PC',dt:'computer',sh:0,rp:'off'};return stItems().map(x=>x.t)}")
    print('with music',it)
    if it!=['sp','cal']: bad.append('music + event soon '+str(it))
    print('errors',errs);print('stackx ok' if not bad and not errs else 'stackx FAIL '+'; '.join(bad))
    await b.close()
asyncio.run(main())
