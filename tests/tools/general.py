"""General news: the loop's reader with pretend papers, and the card with what it wrote (owner, 29 Dec 2026: "there are no general news widgets
popping up"). Must print 'general ok'."""
import os,re,json,subprocess,asyncio,tempfile,time
HERE=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(HERE,'clip.py')).read().split('async def main')[0])
from playwright.async_api import async_playwright
bad=0
def ok(c,t):
  global bad;print(('ok   ' if c else 'FAIL ')+t);bad+=not c
D1='https://www.1news.co.nz/2026/12/29/';D2='https://www.nzherald.co.nz/nz/';D3='https://www.nzherald.co.nz/world/'
def item(t,l,w=0,d='A short summary.',h=1):
  return '<item><title><![CDATA[%s]]></title><link>%s</link><description><![CDATA[%s]]></description><pubDate>%s</pubDate>%s</item>'%(t,l,d,time.strftime('%a, %d %b %Y %H:%M:%S +0000',time.gmtime(time.time()-h*600)),'<media:content url="https://img.test/%s.jpg?auth=1&amp;width=%d" type="image/jpeg" height="9" width="%d"/>'%(l.strip('/').split('/')[-1],w,w) if w else '')
ONE=[item("Fire chief's heroic West Melton mission in 40-year-old truck",D1+'fire-chief/',2112,h=1),item('Smashed and set alight: Toilet vandals cost councils $220,000',D1+'toilets/',1920,h=3),item('Concerns for man missing from Manurewa',D1+'manurewa/',1920,h=5),item('No picture anywhere for this one',D1+'nopic/',0,h=6),item('A story from somewhere else','https://evil.test/x/',1920)]
HER=[item('Fire chief\u2019s heroic West Melton wildfire mission in 40-year-old truck',D2+'fire-chief/AAA/',300,h=1),item('Good news on \u014camaru water tests, but boil-water notice still in place',D2+'oamaru/BBB/',300,h=2),item('Subscribers only: the year in politics',D2+'politics/premium/CCC/',300,h=2)]
WOR=[item(t,D3+w+'/',300,h=4+i) for i,(w,t) in enumerate([('volcano','Volcano wakes in Iceland'),('vote','Portugal heads to the polls'),('ice','Glacier loses its last ice cave'),('sat','Satellite lands safely at sea')])]
def loop(mode,cwd,force=1):
  rss=lambda a:'<rss><channel>'+''.join(a)+'</channel></rss>'
  feeds={'1news.co.nz/arc/outboundfeeds/rss/category':rss(ONE),'section/nz/':rss(HER),'section/world/':rss(WOR)} if mode!='down' else {}
  if mode=='robot':feeds={k:re.sub(r'<media:content[^>]*>','',v) for k,v in feeds.items()}      # what RNZ did: stories, but no pictures anywhere
  js='const F=%s,M=%s;globalThis.fetch=async u=>{u=String(u);const r=(s,b)=>({ok:s<400,status:s,text:async()=>b,arrayBuffer:async()=>new ArrayBuffer(0)});for(const k in F)if(u.includes(k))return r(200,F[k]);if(M==="robot")return r(200,"<title>Client Challenge</title>");if(M!=="down"&&u.includes("nzherald.co.nz/")&&!u.includes("/rss/"))return r(200,`<meta property="og:image" content="https://img.test/full-${u.split("/").slice(-3).join("-")}.jpg?width=1200">`);return r(404,"")};'%(json.dumps(feeds),json.dumps(mode))
  open(cwd+'/mock.mjs','w').write(js);os.makedirs(cwd+'/data',exist_ok=True)
  p=subprocess.run(['node','--import',cwd+'/mock.mjs',ROOT.rstrip('/')+'/scripts/newsimg.mjs']+(['--force'] if force else []),cwd=cwd,capture_output=True,text=True,env={**os.environ,'NEWSMARK':cwd+'/mark'})
  try:j=json.load(open(cwd+'/data/newsimg.json'))
  except Exception:j={}
  return p.returncode,j,p.stdout+p.stderr
T=tempfile.mkdtemp();rc,J,log=loop('ok',T);G=J.get('gn',[]);S={}
for x in G:S.setdefault(x['s'],[]).append(x['t'])
ok(rc==0 and len(G)==7,'reader: seven stories with pictures (%s, %d)'%(rc,len(G)))
if not G:print(log)
ok(len(S.get('1News',[]))==3 and len(S.get('NZ Herald',[]))==4,'each story carries its own paper')
ok(sum('West Melton' in x['t'] for x in G)==1,'the same story in both papers is told once')
ok(not any('No picture' in x['t'] or 'evil' in x['l'] or 'premium' in x['l'] for x in G),'no story without a picture, from another site, or behind the paywall')
ok(sum(D3 in x['l'] for x in G)==3,'three world stories at most')
ok(all('300' not in J['img'][x['l']]['u'] for x in G),"the Herald's small thumbnail is never used: its article has the full picture")
ok('width=2112' in J['img'][D1+'fire-chief/']['u'] and '&amp;' not in J['img'][D1+'fire-chief/']['u'],"1News: the feed's own large picture")
rc,j,_=loop('robot',T+'/r') if os.makedirs(T+'/r') is None else 0
ok(rc==1 and j.get('gn')==[],'stories without one picture (what RNZ did): the pass counts as failed')
rc,_,log=loop('ok',T+'/r',0);ok(rc==1 and 'checked recently' in log,'and stays failed until it really looks again')
rc,j,_=loop('down',T);ok(rc==1 and len(j.get('gn',[]))==7,'every paper down: the last good stories stay, the pass counts as failed')
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    for name,data in (('general',J),('empty',{**J,'gn':[],'rnz':[{'t':'Old RNZ story','l':'https://www.rnz.co.nz/x','d':'','p':1}]})):
      pg=await b.new_page(service_workers='block',viewport={'width':1188,'height':863});await pg.add_init_script("localStorage.setItem('dimOn','');localStorage.setItem('away','0')")
      def handler(data):
       async def h(r):
          u=r.request.url
          if 'newsimg.json' in u:return await r.fulfill(body=json.dumps(data),content_type='application/json')
          if u.startswith('https://img.test/'):return await r.fulfill(path=os.path.join(ROOT,'icons/glance-512.png'))
          if u.startswith('https://ipad.test/'):
            q=ROOT+FX(u.split('https://ipad.test/')[1].split('?')[0]);return await (r.fulfill(path=q) if os.path.exists(q) else r.fulfill(status=404,body=''))
          await r.abort()
       return h
      await pg.route('**/*',handler(data));await pg.goto('https://ipad.test/index.html');await pg.wait_for_timeout(4000)
      L=await pg.evaluate("()=>RT.nw.items.map(n=>({t:n.t||'',s:n.src||'',e:n.err||''}))")
      if name=='general':
        g=[x for x in L if x['s'] in('1News','NZ Herald')];ok(len(g)==7,'the card has all seven general stories (%d)'%len(g))
        await pg.evaluate("()=>{const i=RT.nw.items.findIndex(n=>n.src==='NZ Herald');RT.nw.busy=0;setItems('nw',[RT.nw.items[i]]);paint('nw')}");await pg.wait_for_timeout(2500)
        await pg.locator('#nw').screenshot(path=OUT+'/news_general.png');ok('NZ Herald' in await pg.locator('#nw').inner_text(),'and names the paper it came from')
      else:ok(not any('RNZ' in x['s']+x['t'] for x in L),'data from before the change: no RNZ story, no crash')
      await pg.close()
    await b.close()
  print('general ok' if not bad else 'GENERAL FAILED')
asyncio.run(main())
