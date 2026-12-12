import os as _os
ROOT=_os.path.abspath(_os.path.join(_os.path.dirname(__file__),'..','..'))+'/'
FX=lambda p:('tests/fixtures/'+p) if p.startswith('data/') and _os.path.exists(ROOT+'tests/fixtures/'+p) else p   # the data loop's files: test copies
OUT=_os.environ.get('OUT','/tmp/glance-shots');_os.makedirs(OUT,exist_ok=True)
HERE=_os.path.dirname(_os.path.abspath(__file__))
import asyncio,os,sys,json
from playwright.async_api import async_playwright
PORT=sys.argv[1]
INIT="""(()=>{const R=u=>typeof u==='string'?u.replace('https://ntfy.sh/','http://127.0.0.1:%s/'):u;const F=window.fetch;window.fetch=(u,o)=>F(R(u),o);const E=window.EventSource;window.EventSource=function(u,o){return new E(R(u),o)};window.EventSource.prototype=E.prototype})()"""%PORT
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(args=['--disable-features=BlockInsecurePrivateNetworkRequests,PrivateNetworkAccessSendPreflights,PrivateNetworkAccessRespectPreflightResults,LocalNetworkAccessChecks','--disable-web-security'])
    async def h(r):
      u=r.request.url
      if u.startswith('https://ipad.test/'):
        pth=ROOT+FX(u.split('https://ipad.test/')[1].split('?')[0]).split('#')[0]
        if pth.endswith('.html') and os.path.exists(pth):   # the mock relay is on localhost, so let the page's CSP allow it in this test only
          return await r.fulfill(body=open(pth).read().replace('https://ntfy.sh','https://ntfy.sh http://127.0.0.1:%s'%PORT),content_type='text/html')
        await (r.fulfill(path=pth) if os.path.exists(pth) else r.fulfill(status=404,body=''));return
      if u.startswith('http://127.0.0.1'):return await r.continue_()
      await r.abort()
    ctx=await b.new_context(service_workers='block');await ctx.add_init_script(INIT)
    import datetime as _d   # a fixed 9pm Auckland time so night-only behaviour is the same whatever the real clock says
    _n=_d.datetime.now(_d.timezone(_d.timedelta(hours=13)));_t=_n.replace(hour=21,minute=0,second=0)
    await ctx.add_init_script("(()=>{const off=%d,R=Date;class F extends R{constructor(...a){a.length?super(...a):super(R.now()+off)}static now(){return R.now()+off}};window.Date=F})();"%int((_t-_n).total_seconds()*1000));await ctx.route('https://**/*',h)
    ip=await ctx.new_page();await ip.goto('https://ipad.test/index.html')
    await ip.evaluate("()=>{localStorage.setItem('dimOn','22:00');localStorage.setItem('dimOff','05:30');localStorage.setItem('rmon','1')}")
    await ip.reload();await ip.wait_for_timeout(2500)
    link=await ip.evaluate("()=>{const l=rmLink();rmConnect();return l}")
    await ip.wait_for_timeout(1500)
    print('ipad:',await ip.evaluate("()=>[D['phone remote'],rmWanted(),RM.es&&RM.es.readyState]"))
    ph=await ctx.new_page();await ph.set_viewport_size({'width':390,'height':844});import time as _t;t0=_t.time();await ph.goto(link.replace(link.split('/remote.html')[0],'https://ipad.test'))
    await ph.wait_for_function("()=>typeof PK!=='undefined'&&PK&&PK.v===2",timeout=15000);print('first day on the phone after %.1f s'%(_t.time()-t0))
    await ph.wait_for_timeout(3000)
    print('phone:',await ph.evaluate("()=>[document.getElementById('st').textContent,document.getElementById('rsub').textContent]"))
    print('pocket today:',await ph.evaluate("()=>[!!PK,PK&&PK.v,PK&&PK.need,document.getElementById('hero').innerText.slice(0,40),document.getElementById('grid').children.length]"))
    await ph.screenshot(path=OUT+'/phone-now.png')
    await ph.click('.tb button[data-p=rain]');await ph.wait_for_timeout(400)
    await ph.click('#en button[data-v=\"60\"]');await ph.wait_for_timeout(4000)
    print('after 1h:',await ip.evaluate("()=>[DM.end?Math.round((DM.end-Date.now())/6e4):0,D['phone remote']]"),await ph.evaluate("()=>document.getElementById('rsub').textContent"))
    await ph.evaluate("()=>{document.getElementById('ent2').value='01:30';document.getElementById('ent2').dispatchEvent(new Event('change'))}");await ph.wait_for_timeout(4000)
    print('after 1:30:',await ip.evaluate("()=>new Date(DM.end).toLocaleTimeString('en-NZ',{timeZone:'Pacific/Auckland'})"),await ph.evaluate("()=>[document.getElementById('rsub').textContent,document.getElementById('ent').textContent]"))
    await ph.click('#vo button[data-v=\"0\"]');await ph.wait_for_timeout(3500)
    print('vol:',await ip.evaluate("()=>LS.g('rsvol')"))
    await ph.click('.tb button[data-p=ipad]');await ph.wait_for_timeout(300);await ph.click('#hdy');await ph.wait_for_timeout(4000)
    print('home today:',await ip.evaluate("()=>[LS.g('homeDay'),homeDay()]"),await ph.evaluate("()=>document.getElementById('hdy').classList.contains('on')"))
    await ph.screenshot(path=OUT+'/phone.png')
    await ph.screenshot(path=OUT+'/phone-ipad.png')
asyncio.run(main())
