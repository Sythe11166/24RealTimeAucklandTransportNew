import os as _os
ROOT=_os.path.abspath(_os.path.join(_os.path.dirname(__file__),'..','..'))+'/'
FX=lambda p:('tests/fixtures/'+p) if p.startswith('data/') and _os.path.exists(ROOT+'tests/fixtures/'+p) else p   # the data loop's files: test copies
OUT=_os.environ.get('OUT','/tmp/glance-shots');_os.makedirs(OUT,exist_ok=True)
HERE=_os.path.dirname(_os.path.abspath(__file__))
import asyncio, os, json
from playwright.async_api import async_playwright

NET=('Failed to fetch','ERR_FAILED','Load failed','NetworkError','net::')
async def page(p,w,h,ls):
    pg=await (await p.chromium.launch()).new_page(service_workers='block',viewport={'width':w,'height':h},has_touch=True)
    errs=[]; pg.on('pageerror',lambda e:errs.append('PAGEERROR '+str(e)))
    pg.on('console',lambda m: errs.append('console '+m.text) if m.type=='error' and not any(x in m.text for x in NET) else None)
    async def hdl(r):
        u=r.request.url
        if u.startswith('https://ipad.test/'):
            path=ROOT+FX(u.split('https://ipad.test/')[1].split('?')[0])
            if os.path.exists(path): await r.fulfill(path=path); return
        await r.abort()
    await pg.route('**/*',hdl)
    await pg.goto('https://ipad.test/index.html')
    ls={'dimOn':'','dimOn0':'22:00',**(ls or {})}
    if ls: await pg.evaluate("o=>{for(const k in o)localStorage.setItem(k,o[k])}",ls); await pg.reload()
    await pg.wait_for_timeout(5000)
    return pg,errs
async def main():
    async with async_playwright() as p:
        # 1. layouts + modes
        for (w,h,lab) in [(1112,834,'landscape'),(834,1112,'portrait'),(1366,1024,'12.9 landscape')]:
            for eco in ['1']:
                pg,errs=await page(p,w,h,{'eco':eco})
                r=await pg.evaluate("""(()=>{const ids={};document.querySelectorAll('[id]').forEach(e=>ids[e.id]=(ids[e.id]||0)+1);
                  const dup=Object.entries(ids).filter(([k,v])=>v>1).map(([k])=>k);
                  const cards=[...document.querySelectorAll('main > section.g, #ft')].filter(e=>e.offsetParent).map(e=>{const b=e.getBoundingClientRect();return {id:e.id,out:b.right>innerWidth+1||b.bottom>innerHeight+1||b.left<-1||b.top<-1,h:Math.round(b.height)}});
                  return {dup,off:cards.filter(c=>c.out).map(c=>c.id),tiny:cards.filter(c=>c.h<40).map(c=>c.id),errs:ERRS.filter(e=>!/fetch|network|load failed|HTTP|AT key|abort/i.test(e.m)).map(e=>e.w+': '+e.m),eco:document.body.classList.contains('eco'),secbar:getComputedStyle(document.getElementById('ts')).display}})()""")
                print(lab.ljust(15),'eco' if eco=='1' else 'dyn','|',json.dumps(r),'|',errs[:3])
                await pg.close()
        # 2. Valorant flows with real taps
        pg,errs=await page(p,1112,834,{})
        await pg.evaluate("window.showNote=()=>{}")   # banners would cover the buttons being tapped
        # Valorant since 15 Dec 2026: no menu; tap = next page, tap a live match = the wide view, its close button = back
        bad=[]
        n=await pg.evaluate("RT.vg.items.length")
        i0=await pg.evaluate("(()=>{const k=RT.vg.items.findIndex(x=>x.t!=='l');if(k>=0){RT.vg.i=k;paint('vg')}return RT.vg.i})()");await pg.wait_for_timeout(900)
        try: await pg.tap('#vgb',timeout=4000,position={'x':40,'y':60}); await pg.wait_for_timeout(900)
        except Exception as e: bad.append('tap page: '+str(e).split('\n')[0][:80])
        i1=await pg.evaluate("RT.vg.i")
        if n>1 and i1==i0: bad.append('tap did not turn the page')
        lv=await pg.evaluate("(()=>{const k=RT.vg.items.findIndex(x=>x.t==='l');if(k<0)return false;RT.vg.i=k;paint('vg');return true})()");await pg.wait_for_timeout(900)
        if lv:
          try: await pg.tap('#vgb .fi:not(.out) [data-lid]',timeout=4000); await pg.wait_for_timeout(900)
          except Exception as e: bad.append('live: '+str(e).split('\n')[0][:80])
        st=await pg.evaluate("({pages:RT.vg.items.length,tk:TK.on})")
        if lv and not st['tk']: bad.append('live tap did not open the wide view')
        if st['tk']:
          try: await pg.tap('#vgb .fi:not(.out) .tkclose',timeout=4000); await pg.wait_for_timeout(600)
          except Exception as e: bad.append('close big view: '+str(e).split('\n')[0][:80])
        print('VALORANT FLOWS | pages/wide view:',st,'| failed steps:',bad,'| errors:',errs[:4])
        # 3. settings panes + night screen
        names=await pg.evaluate("[...document.querySelectorAll('.st-it')].map(b=>b.dataset.p)")
        bad=[]
        await pg.tap('#gear'); await pg.wait_for_timeout(500)
        for n in names:
            try: await pg.tap(f'.st-it[data-p="{n}"]',timeout=3000); await pg.wait_for_timeout(250)
            except Exception as e: bad.append(n)
        await pg.tap('.st-it[data-p="pow"]'); await pg.wait_for_timeout(200)
        dyn=await pg.evaluate("({eco:document.body.classList.contains('eco'),toggle:!!document.getElementById('c_dyn'),secbar:getComputedStyle(document.getElementById('ts')).display})")
        await pg.tap('#sdone'); await pg.wait_for_timeout(400)
        diag=await pg.evaluate("D['screen fit']")
        await pg.evaluate("LS.s('dimOn','00:00');LS.s('dimOff','23:59');dimCalc()"); await pg.wait_for_timeout(2000)
        nite=await pg.evaluate("({on:document.getElementById('nite').classList.contains('on'),time:document.getElementById('nth').textContent+':'+document.getElementById('ntn').textContent})")
        print('SETTINGS panes',names,'failed',bad,'| eco only (no toggle) ->',dyn,'| fit:',diag,'| night',nite,'| errors',errs[4:8])
asyncio.run(main())
