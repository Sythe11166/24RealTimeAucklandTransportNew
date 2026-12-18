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
    async def h(r):
      u=r.request.url
      if u.startswith('https://ipad.test/'):
        pth=ROOT+FX(u.split('https://ipad.test/')[1].split('?')[0])
        if pth.endswith('data/yt.json'): return await r.fulfill(body=YTJ,content_type='application/json')
        return await (r.fulfill(path=pth) if os.path.exists(pth) else r.fulfill(status=404,body=''))
      await r.abort()
    errs=[];bad=[]
    import datetime
    t=datetime.datetime(2026,12,10,17,0,tzinfo=datetime.timezone(datetime.timedelta(hours=13)))
    pg=await b.new_page(service_workers='block',viewport={'width':1188,'height':863},device_scale_factor=2);pg.on('pageerror',lambda e:errs.append(str(e)));await pg.clock.install();await pg.route('**/*',h);await pg.goto('https://ipad.test/index.html')
    await pg.evaluate("()=>{localStorage.setItem('dimOn','');localStorage.setItem('away','0');localStorage.setItem('cmOn','05:00');localStorage.setItem('cmOff','05:01');LS.s('at','x')}");await pg.reload();await pg.wait_for_timeout(3000)
    await pg.evaluate(SETUP);await pg.clock.set_fixed_time(t)
    await pg.evaluate("()=>{const dd=[];for(let k=0;k<6;k++){const dt=F5.format(new Date(Date.now()+k*864e5));dd.push({d:dt,p:5,hu:50,w:20,cc:20,hr:[8,9,10,11,12,13,14,15].map(x=>({h:x,p:5,hu:50,w:20}))})}IS.W=IS.W||{};IS.W.dd=dd}")
    # 1. side dots: one per page, grouped by widget, the current one on
    await pg.evaluate("()=>{YT.t=0;const n=Date.now();YT.v.forEach((v,i)=>v.ts=n-(2+i*20)*36e5);LS.s('binDay','-1');RT.tmo.s='';tmRender();paint('tmo')}");await pg.wait_for_timeout(300)
    d=await pg.evaluate("()=>{const it=RT.tmo.items.map(x=>x.t),d=document.querySelector('#tmo .stkd');return {it,n:d?d.children.length:0,gp:d?[...d.children].map(i=>i.classList.contains('gp')):[],on:d?[...d.children].findIndex(i=>i.classList.contains('on')):-1,show:d&&d.classList.contains('show'),yd:!!document.querySelector('#tmo .ytdots')}}")
    print('dots',d)
    if d['n']!=len(d['it']) or d['on']!=0 or not d['show'] or d['yd']: bad.append('dots')
    exp=[i>0 and d['it'][i]!=d['it'][i-1] for i in range(len(d['it']))]
    if d['gp']!=exp: bad.append('dot groups')
    await pg.evaluate("step('tmo',1)");await pg.wait_for_timeout(700)
    d2=await pg.evaluate("()=>[...document.querySelectorAll('#tmo .stkd i')].findIndex(i=>i.classList.contains('on'))")
    if d2!=1: bad.append('dots follow page')
    await pg.locator('#tmo').screenshot(path=OUT+'/motion_dots.png')
    await pg.wait_for_timeout(2600)
    if await pg.evaluate("()=>document.querySelector('#tmo .stkd').classList.contains('show')"): bad.append('dots stay')
    # 2. rolling numbers: a value that changes rolls, only its changed digits, down when it falls
    r=await pg.evaluate("""()=>{const e=document.createElement('b');e.textContent='12';document.body.appendChild(e);roll(e,'12');roll(e,'11');const a=e.querySelectorAll('.rl').length,dn=!!e.querySelector('.rl.dn');roll(e,'21');const up=!e.querySelector('.rl.dn');return {a,dn,up}}""")
    print('roll',r)
    if r!={'a':1,'dn':True,'up':True}: bad.append('roll')
    r2=await pg.evaluate("""()=>{const h=$('tn').textContent;roll($('tn'),h==='59'?'00':String(+h+1).padStart(2,'0'));return !!$('tn').querySelector('.rl')}""")
    if not r2: bad.append('clock roll')
    # 3. pops: once when it appears, not again on a redraw that still has it
    pp=await pg.evaluate("""()=>{const r=document.createElement('div');document.body.appendChild(r);r.innerHTML='<span data-pop="go">Go</span>';mv(r,'tp');const a=r.querySelector('.pop1')?1:0;r.innerHTML='<span data-pop="go">Go</span>';mv(r,'tp');const b=r.querySelector('.pop1')?1:0;r.innerHTML='<span>3</span>';mv(r,'tp');r.innerHTML='<span data-pop="go">Go</span>';mv(r,'tp');const c=r.querySelector('.pop1')?1:0;return [a,b,c]}""")
    print('pop',pp)
    if pp!=[1,0,1]: bad.append('pop once')
    # 4. glide: a layout change animates the cards that moved (transform only), then nothing keeps running
    g=await pg.evaluate("""()=>{const m=$('app');glide(()=>{m.dataset.fv='wx';m.dataset.lead='wx';areasFix()});const A=document.getAnimations().filter(a=>a.effect&&a.effect.target&&a.effect.target.closest&&a.effect.target.closest('#app'));return A.length}""")
    print('glide animations',g)
    if g<1: bad.append('glide')
    await pg.wait_for_timeout(900)
    g2=await pg.evaluate("()=>document.getAnimations().filter(a=>a.playState==='running'&&a.effect&&a.effect.getTiming().iterations===Infinity).length")
    if g2: bad.append('forever animation after glide')
    # 5. a dock tile changing job rises in once
    tc=await pg.evaluate("""()=>{const e=$('trn');TL.h.trn=null;e.classList.remove('alt');tlSet('trn','<b>a</b>');e.classList.add('alt');tlSet('trn','<b>b</b>');return e.classList.contains('tlchg')}""")
    if not tc: bad.append('tile change')
    # 6. quiet hours and Reduce Motion: no motion
    q=await pg.evaluate("""()=>{const old=window.quietNow;window.quietNow=()=>true;const e=document.createElement('b');document.body.appendChild(e);roll(e,'1');roll(e,'2');window.quietNow=old;return e.querySelectorAll('.rl').length}""")
    if q: bad.append('quiet hours roll')
    await pg.close()
    print('errors',errs[:5])
    print('motion ok' if not bad and not errs else 'motion FAIL '+', '.join(bad))
    await b.close()
asyncio.run(main())
