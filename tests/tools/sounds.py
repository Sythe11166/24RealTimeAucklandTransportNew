"""Sounds: Leave fires once 2 minutes before the walk (when switched on), never in quiet hours; the night ceiling
caps the rain. Must print 'sounds ok'."""
import os,sys,types,asyncio,datetime as D
H=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,H)
src=open(os.path.join(H,'atmock.py')).read().split('async def main')[0];AT=types.ModuleType('a');AT.__dict__['__file__']=os.path.join(H,'atmock.py');exec(src,AT.__dict__)
from playwright.async_api import async_playwright
NZ=D.timezone(D.timedelta(hours=13))
async def page(b,ts,ls):
  t=D.datetime.strptime(ts,'%Y-%m-%d %H:%M').replace(tzinfo=NZ);AT.nz=lambda t=t:t
  ctx=await b.new_context(service_workers='block');init="(()=>{const off=%d-Date.now(),R=Date;class F extends R{constructor(...a){a.length?super(...a):super(R.now()+off)}static now(){return R.now()+off}};window.Date=F})();"%int(t.timestamp()*1000)
  init+="try{"+''.join(f"localStorage.setItem('{k}','{v}');" for k,v in ls.items())+"}catch(e){}"
  await ctx.add_init_script(init);await ctx.route('**/*',AT.route);pg=await ctx.new_page();await pg.goto('https://ipad.test/index.html');await pg.wait_for_timeout(7000);return pg
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required']);R={}
    base={'at':'x','stop':'1234','cmOn':'06:30','cmOff':'08:30','dimOn':'22:00','dimOff':'05:30','away':'0','walk':'2'}
    pg=await page(b,'2026-12-14 07:20',{**base,'sndLeave':'1'})
    r=await pg.evaluate("()=>[D['last sound']||'',(document.querySelector('.gtst')||{}).textContent||'',NOW.k]");R['leave plays in the morning']=r[0].startswith('leave') and 'walk' in r[1];print(r)
    await pg.evaluate("()=>{delete D['last sound'];nowSounds()}");R['leave only once per bus']=not await pg.evaluate("()=>D['last sound']")
    pg2=await page(b,'2026-12-14 23:30',{**base,'sndLeave':'1','sndWash':'1'})
    r=await pg2.evaluate("async()=>[quietNow(),await sfx('wash'),await sfx('leave'),await sfx('leave',1)]");R['no cues in quiet hours']=r[0] and not r[1] and not r[2];print(r)
    r=await pg2.evaluate("()=>{LS.s('rsvol','3');LS.s('sndNight','0');return quietNow()?Math.min(RSV['3'],RSV[LS.g('sndNight')]):-1}");R['night ceiling caps the rain']=abs(r-0.1)<1e-6
    pg3=await page(b,'2026-12-14 07:20',{**base})
    R['leave off by default']=not await pg3.evaluate("()=>D['last sound']||''")
    # Settle: two loops of different length, the near drops leave first, both stop together (31 Dec 2026)
    r=await pg3.evaluate('''async()=>{LS.s('rstype','settle');LS.s('rsnd','on');rsUnlock();RS.force='on';const W=ms=>new Promise(r=>setTimeout(r,ms));for(let i=0;i<60&&!RS.src2;i++){await rsSync();await W(200)}
      const o={two:!!(RS.src&&RS.src2),a:RS.le-RS.ls,b:RS.two&&RS.two.le-RS.two.ls,gap:[RS,RS.two].map(x=>{const d=x.buf.getChannelData(0),sr=x.buf.sampleRate;return Math.abs(d[Math.round(x.ls*sr)]-d[Math.round(x.le*sr)-1])})};
      const C=new OfflineAudioContext(1,101*60*50+10,8000),at=P=>{const v=m=>{let p=[0,1];for(const q of P){if(m<=q[0])return p[1]+(q[1]-p[1])*(m-p[0])/((q[0]-p[0])||1);p=q}return p[1]};return[0,30,60,110].map(v)};o.far=at(RSN.far);o.near=at(RSN.near);
      LS.s('rstype','outside');await rsSync();await W(1500);await rsSync();o.back=[RS.bt,!!RS.src,!!RS.src2];LS.s('rsnd','off');RS.force='off';await rsSync();await W(1900);o.off=[RS.src,RS.src2];return o}''');print(r)
    R['Settle: two loops, 71 and 59 seconds']=r['two'] and 70<r['a']<72 and 58<r['b']<60;R['Settle: the loops join']=max(r['gap'])<.12
    R['Settle: the drops leave before the rain']=all(a>=b for a,b in zip(r['far'],r['near'])) and r['near'][3]<.01 and .4<r['far'][3]<.6
    R['another sound: the second loop goes']=r['back']==['outside',True,False];R['off: both stop']=r['off']==[None,None]
    print(R);print('sounds ok' if all(R.values()) else 'sounds FAILED');await b.close()
asyncio.run(main())
