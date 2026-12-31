"""Planning ahead (30 Dec 2026, js/plan.js): the washing week, the leave planner, the short week. Fake clock and forecast, real 2027 holidays.
Checks what is said, when nothing is, the buttons, and that every page fits every stack shape. Must print `plan ok`."""
import os,io,json,asyncio
HERE=os.path.dirname(os.path.abspath(__file__));S=open(os.path.join(HERE,'smart.py')).read();exec(S.split('\nasync def main')[0],globals())
# one day = [rain chance 9-4, humidity, rain chance after work]
DD="""L=>{SS=1240;SR=360;IS.W.dd=L.map((x,k)=>({d:dsNow(k),p:x[0],hu:x[1],w:18,cc:30,hr:[9,10,11,12,13,14,15,16,17].map(h=>({hr:h,p:x[0],hu:x[1]})),ev:[16,17,18,19,20].map(h=>({hr:h,p:x[2],hu:x[1]}))}))}"""
G=[5,50,5];B=[80,85,80];E=[60,75,5]   # good all day, bad all day, wet day with a dry evening
async def main():
  bad=[];errs=[]
  async with async_playwright() as p:
    b=await p.chromium.launch()
    async def h(r):
      u=r.request.url
      if u.startswith('https://ipad.test/'):
        q=ROOT+FX(u.split('https://ipad.test/')[1].split('?')[0] or 'index.html');return await (r.fulfill(path=q) if os.path.exists(q) else r.fulfill(status=404,body=''))
      await r.abort()
    pg=await b.new_page(service_workers='block',viewport={'width':1188,'height':863},device_scale_factor=2);pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
    await pg.clock.install(time=T('2027-01-13 19:30'));await pg.route('**/*',h);await pg.goto('https://ipad.test/index.html')
    await pg.evaluate("()=>{for(const [k,v] of Object.entries({dimOn:'',away:'0',cardq:'0'}))localStorage.setItem(k,v)}");await pg.reload();await pg.clock.run_for(5000);js=pg.evaluate
    def want(n,got,exp):
      ok=exp(got) if callable(exp) else got==exp;print(('ok  ' if ok else 'BAD ')+n,json.dumps(got,ensure_ascii=False)[:330])
      if not ok:bad.append(n)
    async def at(t,dd=None,keep=0):
      await pg.clock.set_fixed_time(T(t))
      if not keep:await js("()=>{['washPk','lvB','lvNo','leaveTo','homeDay','wsh'].forEach(k=>LS.s(k,''));LV.done=null;LV.ask=0;LV.ck='';SP.now=null;GB.cal={ev:[]};GB.at=Date.now();YT.v=[];NWX.ch=[];VAL.up=[];NOW.tomAt=Date.now()}")
      await js(WX,[[],'part',22,22])
      if dd:await js(DD,dd)
    W=lambda:js("()=>{const w=washInfo();return w&&(w.d7?[w.h,w.b,w.hs,w.bs]:w.mode)}")
    # ---- washing. 13 Jan 2027 is an ordinary Wednesday
    await at('2027-01-13 19:30',[G]*8);want('dry weekend, Wednesday: nothing',await W(),None)
    await at('2027-01-14 19:30',[G]*8);want('dry weekend, Thursday: the weekend card as before',await W(),'wk')
    await at('2027-01-13 15:00',[B]*8);want('Wednesday afternoon: too early',await W(),None)
    await at('2027-01-13 19:30',[B,B,B,B,G,G,B,B]);want('one wet day',await W(),['Skip Saturday','Sunday is drier','Skip Saturday','Sunday is drier'])
    await at('2027-01-13 17:00',[E,B,B,B,B,B,B,B]);want('tonight is the only chance',await W(),['Wash tonight','Dry until sunset, then a wet weekend','Wash tonight','Dry until sunset'])
    await at('2027-01-13 17:00',[B,B,B,B,B,B,B,B]);want('nothing all week: says so',await W(),['Dry it indoors','No good drying day this week','Dry it indoors','No good day this week'])
    await at('2027-01-14 17:00',[B,B,B,B,B,G,B,B]);want('a dry work day: wash the night before',await W(),['Wash Monday night','Hang it out before work. Looks dry so far','Wash Mon night','Hang out before work'])
    pk=await js("()=>LS.g('washPk','')");want('and it is remembered',pk,'2027-01-18|2027-01-19')
    await at('2027-01-18 17:30',[B,G,B,B,B,B,B,B],1);want('Monday evening: now',await W(),['Wash tonight','Hang it out before work. Dry all tomorrow','Wash tonight','Hang out before work'])
    want('with the start button',await js("()=>/data-wsh=\"start\"/.test(washPage(washInfo()))"),True)
    await at('2027-01-18 17:30',[B,B,B,B,B,B,B,B],1);want('the forecast turned: nothing',await W(),None)
    await at('2027-01-14 17:00',[B,B,B,B,E,B,B,B]);want('one dry evening',await W(),['Wash Monday night','Wet weekend. Dry that evening','Wash Mon night','Dry that evening'])
    # his iPad, 31 December 2026 9:49pm: the drier weekend day was only good in the evening, and the whole stack stopped
    await at('2026-12-31 21:49',[B,B,E,B,B,B,B,B]);want('only a weekend evening is dry',await js("()=>{try{const w=washInfo();return w&&w.h}catch(e){return 'CRASH '+e.message}}"),lambda g:g and 'CRASH' not in g and 'undefined' not in g)
    want('one broken card leaves the others',await js("()=>{const r=SAYS.find(r=>r.t==='wash'),a=r.at;r.at=()=>{throw new Error('x')};try{return stItems().length}catch(e){return 'CRASH'}finally{r.at=a}}"),lambda g:g!='CRASH')
    # the real one from the ideas page: 30 December 2026, New Year's Day Friday, Monday off
    R=[[55,75,55],[40,70,40],[35,70,35],[75,80,75],[20,55,20],[20,55,20],[15,55,15],[20,55,20]]
    await at('2026-12-30 21:00',R);want('the real New Year week',await W(),['Skip Saturday','Sunday or Monday, both days off','Skip Saturday','Sunday is drier'])
    await at('2027-01-02 10:00',[B,G,G,G,G,G,G,G]);want('Saturday itself is wet',await W(),['Wash tomorrow','Dry, and you’re home','Wash tomorrow','Dry, and a day off'])
    await at('2027-01-04 10:00',[G]*8);want('a public holiday Monday: today’s drying card',await W(),'day')
    await at('2027-01-11 10:00',[G]*8);want('an ordinary Monday: nothing',await W(),None)
    await at('2027-01-14 17:00',[G]*3);want('a short forecast never breaks it',await W(),lambda g:g in(None,'wk'))
    await js("()=>{IS.W.dd.forEach(d=>{delete d.ev})}");want('an old stored forecast (no evenings)',await W(),lambda g:g in(None,'wk'))
    # ---- leave
    L=lambda:js("()=>{const k=lvInfo();return k&&[k.p.n,k.p.L.length,lvSpan(k.p.L),k.st]}")
    await at('2027-01-01 10:00');want('10 days for 4',await L(),[10,4,'2–5 February',''])
    await at('2026-12-30 21:00');want('a work evening too',await L(),[10,4,'2–5 February',''])
    await at('2027-01-06 14:00');want('during a work day: nothing',await L(),None)
    await at('2027-01-02 23:00');want('late at night: nothing',await L(),None)
    await at('2027-10-30 10:00');want('Christmas: 11 for 3',await L(),[11,3,'29–31 December',''])
    await at('2027-01-01 10:00');await js("()=>{settle('tmo',1);RT.tmo.items=[];RT.tmo.s='';tmRender()}")
    want('it is in the stack',await js("()=>stItems().map(x=>x.t)"),lambda g:'lve' in g and 'hol' in g)
    show="k=>{const r=RT.tmo;settle('tmo',1);tmRender();r.i=Math.max(0,r.items.findIndex(x=>x.t===k));paint('tmo')}"
    await js(show,'lve');await pg.clock.run_for(1500)
    if await pg.locator('#tmo .fi:not(.out) [data-lv=ask]:visible').count():await pg.locator('#tmo .fi:not(.out) [data-lv=ask]').click();await pg.clock.run_for(2500)
    await pg.locator('#tmo .fi:not(.out) [data-lv=yes]:visible').click(timeout=3000);await pg.clock.run_for(300)
    want('booked: kept, and says so',await js("()=>[LS.g('lvB'),$('tmo').innerText.includes('Leave booked')]"),['[{"a":"2027-02-02","b":"2027-02-05"}]',True])
    want('those are days off now',await js("()=>[onLeave('2027-02-03'),dsOff('2027-02-03'),onLeave('2027-02-01'),dsOff('2027-02-09')]"),[True,True,False,False])
    await pg.locator('#tmo .fi:not(.out) [data-lv=undo]').click();await pg.clock.run_for(300);want('undo',await js("()=>[LS.g('lvB'),lvInfo().p.n]"),['[]',10])
    await js("()=>lvDo('no')");await pg.clock.set_fixed_time(T('2027-01-01 10:01'));want('not this one: the holiday is never offered again',await js("()=>lvPlans('2027-01-01').some(p=>p.H.includes('2027-02-01')||p.H.includes('2027-02-08'))"),False)
    await at('2027-01-01 10:00');await js("()=>LS.s('lvB',JSON.stringify([{a:'2027-02-02',b:'2027-02-05'}]))");want('booked: next to it is left alone',await js("()=>lvPlans('2027-01-01').filter(p=>p.H.includes('2027-02-08')||p.H.includes('2027-02-01')).length"),0)
    await js("()=>lvSet()");want('Settings lists it',await js("()=>$('lvset').innerText"),lambda g:'2 Feb' in g or '2–5 February' in g);await js("()=>document.querySelector('[data-lvx]').click()");want('and removes it',await js("()=>[lvBooked().length,$('lvset').hidden]"),[0,True])
    await js("()=>LS.s('lvB','{\"broken\"')");want('a broken note is ignored',await js("()=>[lvBooked(),dsOff('2027-02-03')]"),[[],False])
    await at('2027-02-02 12:00');await js("()=>LS.s('lvB',JSON.stringify([{a:'2027-02-02',b:'2027-02-05'}]))");want('on leave: a home day, no bus tomorrow',await js("()=>[homeDay(),nowMoment()!=='wake']"),[True,True])
    # ---- the short week
    K=lambda:js("()=>{const h=holInfo();return h&&h.wk&&[h.wk.n,h.wk.why]}")
    await at('2027-01-31 18:00');want('short week',await K(),[4,'Monday is Auckland Anniversary'])
    await at('2027-01-31 12:00');want('not before Sunday evening',await K(),None)
    await at('2027-06-20 18:00');want('a Friday off',await K(),[4,'Friday is Matariki'])
    await at('2027-12-26 18:00');want('two days off',await K(),[3,'Back on Wednesday'])
    await at('2027-01-31 18:00');await js("()=>LS.s('lvB',JSON.stringify([{a:'2027-02-02',b:'2027-02-05'}]))");want('the whole week off: no work week to count',await K(),None)
    # ---- a card that changes colour without turning: the white one never keeps the navy one's shade
    show="k=>{const r=RT.tmo;settle('tmo',1);tmRender();r.i=Math.max(0,r.items.findIndex(x=>x.t===k));paint('tmo')}"
    await at('2027-01-14 17:00',[G]*8);await js(show,'wash');await pg.clock.run_for(1800);await js("()=>sepCards()");navy=await js("()=>$('tmo').style.getPropertyValue('--t1')")
    await js("()=>$('tmo').style.setProperty('--tone','rgba(0,0,0,.4)')");await js(DD,[B]*8);await js("()=>{RT.tmo.turned=1;tmRender()}");await pg.clock.run_for(1200)
    want('navy to white in place: no shade left',await js("()=>[$('tmo').style.getPropertyValue('--t1'),$('tmo').style.getPropertyValue('--tone'),$('tmo')._sep]"),lambda g:g[0]!=navy and g[1]=='' and g[2]==g[0])
    await js(show,'wash');await js("()=>{$('tmo').classList.add('sg');RT.tmo.busy=RT.tmo.busy||1;sepCards()}");await pg.clock.run_for(1800);want('the sky updating mid-change: no shade',await js("()=>[RT.tmo.busy?1:0,$('tmo').style.getPropertyValue('--tone')]"),[0,''])
    # ---- every page in every stack shape
    P={'week_skip':('2026-12-30 21:00',R,'wash',''),'week_tonight':('2027-01-13 17:00',[E,B,B,B,B,B,B,B],'wash',''),'week_before':('2027-01-14 17:00',[B,B,B,B,B,B,G,B],'wash',''),'week_none':('2027-01-13 17:00',[B]*8,'wash',''),
       'leave':('2027-01-01 10:00',None,'lve',''),'leave_ask':('2027-01-01 10:00',None,'lve','LV.ask=Date.now()+9e4'),'leave_xmas':('2027-10-30 10:00',None,'lve',''),'leave_yes':('2027-01-01 10:00',None,'lve',"lvDo('yes')"),'leave_no':('2027-01-01 10:00',None,'lve',"lvDo('no')"),'week4':('2027-01-31 18:00',None,'hol','')}
    for name,(t,dd,k,x) in P.items():
      await at(t,dd);await js("()=>{"+x+"}")
      for sn,st in (('natural',''),('short','height:137px'),('tiny','height:118px'),('small','height:180px;width:350px'),('tall','height:298px'),('narrow','height:300px;width:330px'),('big','height:420px;width:620px')):
        await js("s=>{const e=$('tmo');['height','width','flex','alignSelf'].forEach(k=>e.style[k]='');if(s)s.split(';').concat('flex:none','align-self:start').forEach(q=>{const[k,v]=q.split(':');e.style.setProperty(k,v)})}",st);await js(show,k);await pg.clock.run_for(1800)
        tone=await js("()=>$('tmo').style.getPropertyValue('--tone')")
        if tone:bad.append(name+' '+sn+' shaded '+tone)
        o=await js(CHK);r=await js("()=>{const c=document.querySelector('#tmo .fi:not(.out) .stc');if(!c)return['no page'];const R=c.getBoundingClientRect();return[...c.querySelectorAll('*')].filter(e=>e.offsetParent&&!e.closest('svg')).filter(e=>{const q=e.getBoundingClientRect();return q.width&&(q.right>R.right+1||q.bottom>R.bottom+1||q.top<R.top-1)}).map(e=>e.className+' out')}")
        await pg.locator('#tmo').screenshot(path=OUT+f'/plan_{name}_{sn}.png')
        if o or r:bad.append(name+' '+sn);print('BAD',name,sn,o,r)
    await b.close()
  if errs:bad.append('errors');print(errs)
  print('plan ok' if not bad else 'PLAN FAILED '+' · '.join(bad))
if __name__=='__main__':asyncio.run(main())
