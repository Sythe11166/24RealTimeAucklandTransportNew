import os as _os
ROOT=_os.path.abspath(_os.path.join(_os.path.dirname(__file__),'..','..'))+'/'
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
            path=ROOT+u.split('https://ipad.test/')[1].split('?')[0]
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
            for eco in ['1','0']:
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
        steps=[('menu','#vgm'),('schedule','#vgs .vnr[data-go="week"]'),('back','#vgs .vnback'),('results','#vgs .vnr[data-go="res"]'),('result','#vgs .vml .go .vm'),
               ('more stats','#vgs .vmore'),('veto','#vgs .vxseg [data-vt="vt"]'),('team from stats','#vgs .vxt[data-team]'),
               ('back','#vgs .vnback'),('back','#vgs .vnback'),('expand','#vgs .vexp .nvsb')]
        bad=[]
        for name,sel in steps:
            try: await pg.tap(sel,timeout=4000); await pg.wait_for_timeout(450)
            except Exception as e: bad.append(name+': '+str(e).split('\n')[0][:80])
        st=await pg.evaluate("({tk:TK.on,menu:!document.getElementById('vgs').hidden})")
        for name,sel in [('close big view','#vgb .fi:not(.out) .tkclose'),('menu','#vgm'),('bracket','#vgs .vnr[data-go="br"]'),('back','#vgs .vnback'),('event','#vgs .vnr[data-go^="ev"]'),('back','#vgs .vnback'),('standings','#vgs .vnr[data-go="st"]'),('EMEA tab','#vgs [data-vt="EMEA"]'),('back','#vgs .vnback'),('top','#vgs .vnr[data-go="top"]'),('team from top','#vgs .vdtp [data-team]'),('close','#vgs .vsx'),('tap card','#vgb')]:
            try: await pg.tap(sel,timeout=4000); await pg.wait_for_timeout(450)
            except Exception as e: bad.append(name+': '+str(e).split('\n')[0][:80])
        print('VALORANT FLOWS | after expand:',st,'| failed steps:',bad,'| errors:',errs[:4])
        # 3. settings panes + night screen
        names=await pg.evaluate("[...document.querySelectorAll('.st-it')].map(b=>b.dataset.p)")
        bad=[]
        await pg.tap('#gear'); await pg.wait_for_timeout(500)
        for n in names:
            try: await pg.tap(f'.st-it[data-p="{n}"]',timeout=3000); await pg.wait_for_timeout(250)
            except Exception as e: bad.append(n)
        await pg.tap('.st-it[data-p="pow"]'); await pg.wait_for_timeout(200)
        await pg.tap('label:has(#c_dyn)'); await pg.wait_for_timeout(400)
        dyn=await pg.evaluate("({eco:document.body.classList.contains('eco'),stored:localStorage.getItem('eco'),secbar:getComputedStyle(document.getElementById('ts')).display})")
        await pg.tap('#sdone'); await pg.wait_for_timeout(400)
        diag=await pg.evaluate("D['screen fit']")
        await pg.evaluate("LS.s('dimOn','00:00');LS.s('dimOff','23:59');dimCalc()"); await pg.wait_for_timeout(2000)
        nite=await pg.evaluate("({on:document.getElementById('nite').classList.contains('on'),time:document.getElementById('nth').textContent+':'+document.getElementById('ntn').textContent})")
        print('SETTINGS panes',names,'failed',bad,'| dynamic toggle ->',dyn,'| fit:',diag,'| night',nite,'| errors',errs[4:8])
asyncio.run(main())
