"""One rule for what may interrupt (js/say.js, owner 31 Dec 2026): every message has a level, one place decides. Two at once are both said, one
after the other; nothing is used up while nobody can see it, nothing is said twice, not even after a reload; your tap, pin and swipe
come first; and every kind of page is on the list. Must print `say ok`"""
import os,asyncio,sys,datetime,json,re
HERE=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(HERE,'clip.py')).read().split('async def main')[0])
from playwright.async_api import async_playwright
NZ=datetime.timezone(datetime.timedelta(hours=13));bad=[]
def want(n,g,ok):
  print(('ok   ' if ok else 'BAD  ')+n,g,flush=True)
  if not ok:bad.append(n)
# a Saturday afternoon with a holiday card and three things that can happen
SETUP="""()=>{GB.at=Date.now();GB.seen=Date.now();
  window.EVT=(m,id)=>({id:id||'e1',s:Date.now()+m*6e4,e:Date.now()+(m+60)*6e4,t:'Dentist',l:'',al:0});window.soonEv=m=>{GB.at=Date.now();GB.cal=gbCal({ev:[EVT(m)]});tmRender()};
  window.newMail=id=>{GB.at=Date.now();GB.mail=gbMail({n:1,m:[{id,t:Date.now(),f:'Sam',s:'Lunch',p:''}]});tmRender()};
  window.washDone=()=>{LS.s('wsh',JSON.stringify({st:'hang',s:Date.now()-36e5,len:60,at:Date.now()}));tmRender()};
  window.cur=()=>{const i=RT.tmo.items[RT.tmo.i];return i&&i.t}}"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    async def page(*t,ls={}):
      ctx=await b.new_context(service_workers='block',viewport={'width':1188,'height':863});pg=await ctx.new_page()
      async def h(r):
        u=r.request.url
        if u.startswith('https://ipad.test/'):
          q=ROOT+FX(u.split('https://ipad.test/')[1].split('?')[0] or 'index.html');return await (r.fulfill(path=q) if os.path.exists(q) and 'valorant.json' not in u else r.fulfill(status=404,body=''))
        await r.abort()
      L={'dimOn':'','away':'0','netDay':'2099-01-01','washLen':'60','gbu':'https://script.google.com/macros/s/AKfycbTESTtestTESTtestTESTtest1234/exec','gbk':'k'*32,**ls}
      await pg.add_init_script("if(!localStorage.getItem('seed')){localStorage.setItem('seed','1');for(const [k,v] of Object.entries(%s))localStorage.setItem(k,v)}"%json.dumps(L))
      await pg.clock.install(time=datetime.datetime(*t,tzinfo=NZ));await pg.route('**/*',h)
      async def go(s,step=500):
        for _ in range(int(s*1000/step)):await pg.clock.run_for(step);await pg.wait_for_timeout(1)
      async def load():
        await (pg.reload() if pg.url.startswith('https') else pg.goto('https://ipad.test/index.html'))
        while not await pg.evaluate('!!(window.tmRender&&window.wshInfo&&window.stTestReport)'):await pg.wait_for_timeout(50)
        await go(20);await pg.evaluate(SETUP)
      await load();return pg,pg.evaluate,go,load
    async def until(js,go,k,s):
      """seconds until page k is in front, -1 = not within s"""
      for n in range(s):
        if await js("()=>cur()")==k:return n
        await go(1)
      return -1
    SAT=(2027,1,9,14,0)
    # 1. a wash waiting to be hung out used to keep everything after it from ever coming forward
    pg,js,go,load=await page(*SAT);await js("()=>washDone()");n=await until(js,go,'wsh',10);want('a finished wash comes forward',n,0<=n<=9)
    await go(120);await js("()=>newMail('m0')");n=await until(js,go,'mail',5);want('something after it still comes forward',n,0<=n<=4);await pg.context.close()
    # 2. two at once: one, then the other, neither lost or cut short
    pg,js,go,load=await page(*SAT);await js("()=>soonEv(14)");await go(4);a=await js("()=>cur()");await go(4);await js("()=>newMail('m1')");await go(12);b1=await js("()=>cur()")
    n=await until(js,go,'mail',40);want('mail during the event: waits for it, then is said',[a,b1,n],a=='cal' and b1=='cal' and 5<=n<=30);await go(8);c=await js("()=>cur()");want('and gets its own time',c,c=='mail')
    await go(120);await js("()=>{setItems('tmo',stItems(),1,stItems().findIndex(x=>x.t==='yt'||x.t==='hol'||x.t==='wash'));tmRender()}");x=[]
    for _ in range(4):x.append(await js("()=>{const s=typeof sayNext==='function'?sayNext():stUrgent();return s?(s.k||'yes'):null}"));await go(2)
    want('nothing left to say',x,all(v is None for v in x))
    # 3. a reload isn't a reason to say it again
    await load();await js("()=>{soonEv(9);GB.seen=0;newMail('m1');GB.mail.m[0].t=1;}");x=await js("()=>{GB.cal=gbCal({ev:[{...EVT(9),s:%d}]});const s=typeof sayNext==='function'?sayNext():stUrgent();return s&&(s.k||s.r&&s.r.t)}"%int(datetime.datetime(2027,1,9,14,14,20,tzinfo=NZ).timestamp()*1000))
    M=await js("()=>LS.g('said','')");want('what was said is remembered through a reload, without any words from it',[x,M[:80]],len(M)>10 and not re.search('Dentist|Sam|m1|e1',M));await pg.context.close()
    pg,js,go,load=await page(*SAT);await js("()=>washDone()");await go(12);await load();x=await js("()=>typeof SAY!=='undefined'?(SAY.last?1:0):Object.keys(STF).length");want('a wash said before the reload is not said again',x,x==0);await pg.context.close()
    # 4. nothing is used up behind the away screen
    pg,js,go,load=await page(2027,1,6,16,20,ls={'away':'1','awayEnd':'16:30'});await js("()=>{LS.s('wsh',JSON.stringify({st:'hang',s:Date.now()-36e5,len:60,at:Date.now()}));tmRender()}");on=await js("()=>DM.on")
    await go(120,1000);await js("()=>tmRender()");await go(8*60+5,1000);off=await js("()=>DM.on")
    n=await until(js,go,'wsh',25);await go(12);want('said behind the away screen? no: when you are back',[on,off,n,await js("()=>typeof SAY!=='undefined'?Object.keys(SAY.m).length:-1")],on and not off and n>=0 and await js("()=>typeof SAY!=='undefined'&&SAY.last&&SAY.last.at>Date.now()-6e4"));await pg.context.close()
    # 5. the big card changes: the stack waits until that has landed; your tap comes first too
    pg,js,go,load=await page(*SAT);await go(2);await js("()=>{NOW.pin={l:'wx',u:Date.now()+36e5};IS.W=IS.W||null;nowApply()}");await go(1);await js("()=>newMail('m2')");await go(3);w=lambda:js("()=>typeof SAY==='undefined'?'said':SAY.last?'said':SAY.wait");a=await w();await go(10);c=await w()
    want('one card moves at a time',[a,c],a!='said' and c=='said');await pg.context.close()
    pg,js,go,load=await page(*SAT);await js("()=>{soonEv(200)}");await go(30);await js("()=>step('tmo',1)");await go(2);a=await js("()=>cur()");await js("()=>newMail('m3')");await go(5);c=await js("()=>cur()");n=await until(js,go,'mail',30);want('you just tapped to a page: it is left alone first',[a,c,n],c==a and a!='mail' and 3<=n<=20);await pg.context.close()
    # 6. the message is about the page already showing: it stays for its time
    pg,js,go,load=await page(*SAT);await js("()=>{soonEv(40);tmRender()}");await js("()=>{setItems('tmo',stItems(),1,stItems().findIndex(x=>x.t==='cal'))}");await go(8);await js("()=>soonEv(14)");await go(25);a=await js("()=>cur()");want('already showing: stays its 30 seconds',a,a=='cal');await pg.context.close()
    # 7. music keeps the front, a message that may sit beside it still comes forward, mail doesn't
    pg,js,go,load=await page(*SAT);await js("()=>{LS.s('spRt','t');SP.t=Infinity;SP.now={id:'s',t:'Song',a:'A',sh:'',rp:'',dev:'PC',d:2e5,p:1e3,at:Date.now(),art:''};tmRender()}");await go(3);await js("()=>newMail('m4')");await go(20);a=await js("()=>RT.tmo.items.map(x=>x.t)");await js("()=>soonEv(14)");n=await until(js,go,'cal',15);want('beside music: the event, not the mail',[a,n],a==['sp'] and n>=0);await pg.context.close()
    # 8. the big card: one order, and you can overrule it
    pg,js,go,load=await page(2027,1,6,7,0,ls={'at':'x','stop':'1234','routes':'24B','cmOn':'06:30','cmOff':'09:00'})
    L=await js("""()=>{IS.cx=[{at:Date.now()/1e3+1800,route:'24B'}];VAL.liveAll=[{id:'9',a:'Sentinels',b:'G2',ts:Date.now()}];LS.s('vfav','Sentinels');VAL.fav=null;const f=isFav;window.isFav=n=>n==='Sentinels';window.nowHome=()=>true;window.nowTomorrow=()=>({});TK.on=false;
      const o=k=>nowLeads(k).map(x=>x.join()),r={wake:o('wake'),wind:o('wind'),eve:o('eve'),home:o('home'),day:o('day')};NOW.pin=NOW.skip=null;r.top=nowLead('wake').join();NOW.skip={l:'bus',u:Date.now()+1e5};r.skip=nowLead('wake').join();NOW.pin={l:'wx',u:Date.now()+1e5};r.pin=nowLead('wake').join();return r}""")
    want('who takes the big card',L,L=={'wake':['bus,alert','vg,fav'],'wind':['vg,fav','bus,tom'],'eve':['vg,fav'],'home':['vg,fav','wx,home'],'day':['vg,fav'],'top':'bus,alert','skip':'vg,fav','pin':'wx,home'});await pg.context.close()
    # 9. a new kind of page has to pick a level
    kinds=set(re.findall(r"it\.t==='(\w+)'",re.search(r'function stPage.*?\n.*?\n.*?}',open(ROOT+'js/home.js').read(),re.S).group(0)));pg,js,go,load=await page(*SAT)
    rows=set(await js("()=>typeof SAYS==='undefined'?[]:SAYS.filter(r=>r.lv<3).map(r=>r.t).concat('sp')"));want('every page has a level',sorted(kinds^rows),kinds==rows);await b.close()
  print('say ok' if not bad else 'say FAILED');sys.exit(bool(bad))
asyncio.run(main())
