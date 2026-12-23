"""How smooth are the changes? (23 Dec 2026) Steps the stack, news and weather with the processor slowed 6x and measures, only while
things move: the longest gap between frames, frames over 34 ms, and main-thread work after the first frame (work during a motion is what
makes it stutter; work before it starts is not seen). ROOTDIR=/path compares another checkout. Prints one line per card."""
import os,asyncio,json,re,io
HERE=os.path.dirname(os.path.abspath(__file__));src=open(os.path.join(HERE,'stackmove.py')).read()
exec(src.split('ST="""')[0])
if os.environ.get('ROOTDIR'):ROOT=os.environ['ROOTDIR'].rstrip('/')+'/'
def photo():
  import random;random.seed(1);im=Image.effect_noise((1600,900),90).convert('RGB');b=io.BytesIO();im.save(b,'JPEG',quality=85);return b.getvalue()
PH=photo()
M="""async ([k,n])=>{const W=ms=>new Promise(r=>setTimeout(r,ms)),out={gap:[],slow:0,frames:0,work:0};
 for(let q=0;q<n;q++){step(k,1);await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));let last=performance.now(),t0=last,mx=0;const po=[];
  while(performance.now()-t0<1000){await new Promise(r=>requestAnimationFrame(r));const t=performance.now(),d=t-last;last=t;mx=Math.max(mx,d);out.frames++;if(d>34)out.slow++}
  out.gap.push(Math.round(mx));await W(1400)}return out}"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    async def h(r):
      u=r.request.url
      if u.startswith('https://ipad.test/'):
        q=u.split('https://ipad.test/')[1].split('?')[0]
        if q=='data/yt.json':return await r.fulfill(body=json.dumps(YT),content_type='application/json')
        pth=ROOT+FX(q);return await (r.fulfill(path=pth) if os.path.exists(pth) else r.fulfill(status=404,body=''))
      if '.test/' in u and u.endswith('.jpg'):return await r.fulfill(body=pic(u.split('/')[-1][:-4],1280,720),content_type='image/jpeg')
      if re.search(r'\.(jpe?g|png|webp)',u) or 'weserv' in u:return await r.fulfill(body=PH,content_type='image/jpeg')
      await r.abort()
    pg=await b.new_page(service_workers='block',viewport={'width':1188,'height':863},device_scale_factor=2)
    await pg.route('**/*',h);await pg.add_init_script("try{localStorage.setItem('away','0');localStorage.setItem('dimOn','');localStorage.setItem('cmOn','05:00');localStorage.setItem('cmOff','05:01');localStorage.setItem('binDay','-1')}catch(e){}")
    await pg.goto('https://ipad.test/index.html');await pg.wait_for_timeout(2500)
    await pg.evaluate("()=>{const NI="+NET+";window.quietNow=()=>false;window.washInfo=()=>null;window.netItems=()=>NI;window.rotTick=()=>{};const d=Date.now()-"+str(NOW)+";YT.t=0;return ytLoad().then(()=>YT.v.forEach(v=>v.ts+=d))}");await pg.evaluate(SETUP);await pg.wait_for_timeout(3000)
    c=await pg.context.new_cdp_session(pg);await c.send('Performance.enable');await c.send('Emulation.setCPUThrottlingRate',{'rate':6})
    for k,n in (('tmo',7),('nw',5),('wx',3)):
      m0={x['name']:x['value'] for x in (await c.send('Performance.getMetrics'))['metrics']}
      r=await pg.evaluate(M,[k,n]);m1={x['name']:x['value'] for x in (await c.send('Performance.getMetrics'))['metrics']}
      d=lambda q:round((m1[q]-m0[q])*1000/n)
      print(k,'longest gap ms',r['gap'],'| slow frames',r['slow'],'of',r['frames'],'| per change: layout',round((m1['LayoutCount']-m0['LayoutCount'])/n),'times',d('LayoutDuration'),'ms, style',d('RecalcStyleDuration'),'ms, script',d('ScriptDuration'),'ms')
    await b.close()
asyncio.run(main())
