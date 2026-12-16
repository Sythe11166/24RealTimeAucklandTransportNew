"""Valorant card stress test (15 Dec 2026, owner: "ensure all data is accurate and not prone to breaking the widget long term").
Feeds the page's normal data path (valData -> valRender) with broken, missing, odd and huge valorant.json files, then shows every
page the card would rotate through (and the live takeover for a favourite). Fails on a page error, words like undefined/NaN/null
on screen, an empty card, or anything clipped inside the card. Must print `vfuzz ok`."""
import os,asyncio,json,time,copy,random
HERE=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(HERE,'clip.py')).read().split('async def main')[0])
from playwright.async_api import async_playwright
BASE=json.load(open(ROOT+'tests/fixtures/data/valorant.json'))
NOW=int(time.time()*1000);H=36e5
def mt(i,a='Sentinels',b='G2 Esports',**k):
  m={"id":str(900000+i),"a":a,"b":b,"sa":"–","sb":"–","ev":"VCT 2027: Americas Kickoff","ph":"Playoffs–Upper Final","ts":NOW+(i+1)*H,"url":"https://www.vlr.gg/x","bo":"3"};m.update(k);return m
LIVE=mt(1,sa="1",sb="0",ts=NOW-H,mp=[{"n":"Bind","a":13,"b":9,"st":"d"},{"n":"Lotus","a":7,"b":5,"st":"l"},{"n":"Haven","a":None,"b":None}],rd=[['a']]*7+[['b']]*5)
RES=mt(2,sa="2",sb="1",ts=NOW-5*H,et=NOW-2*H,mp=[{"n":"Bind","a":13,"b":9},{"n":"Lotus","a":11,"b":13},{"n":"Haven","a":14,"b":12}])
def v(**k):
  j=copy.deepcopy(BASE);j['updated']=time.strftime('%Y-%m-%dT%H:%M:%S.000Z',time.gmtime());j.update(k);return j
LONG='Team Heretics Esports Global Academy Development Squad'
def many(n):
  return [mt(10+i,a=f'Team {i} '+'X'*(i%17),b=f'Opp {i}',ts=NOW+(i+1)*6e5) for i in range(n)]
CASES=[
 ('base',v(),''),
 ('empty_object',{},''),
 ('invalid_json','{"updated":"2026-12-15T00:00:00Z","live":[{"id":',''),
 ('all_lists_empty',v(live=[],upcoming=[],results=[],xl=[],xu=[],xr=[],fu=[],fr=[],news=[]),''),
 ('lists_wrong_type',v(live={},upcoming="x",results=5,news=None,teams=[],logos=[]),''),
 ('null_fields',v(live=[mt(1,a=None,b=None,sa=None,sb=None,ts=None,ev=None,ph=None,mp=None,bo=None)],upcoming=[mt(2,ev=None,ph=None,bo=None)],results=[mt(3,sa=None,sb=None,ts=NOW-H,mp=[None,{"n":None,"a":None,"b":"x"}])]),''),
 ('numbers_as_text',v(live=[dict(LIVE,bo="x",mp=[{"n":"Bind","a":"13","b":"9","st":"d"},{"n":"Lotus","a":"7","b":"5","st":"l"}])]),''),
 ('long_names',v(live=[dict(LIVE,a=LONG,b='Ninjas in Pyjamas Brasil Academia 2027 🏆',ev='VCT 2027: Americas Kickoff Presented By A Very Long Sponsor Name Indeed',ph='Playoffs–Lower Bracket Quarterfinal Decider')],upcoming=[mt(4,a=LONG,b=LONG)],results=[dict(RES,a=LONG,b='Z')]),''),
 ('html_in_names',v(upcoming=[mt(5,a='<b>Bold</b>',b='"quote" & <i>')]),''),
 ('huge_lists',v(upcoming=many(300),results=[dict(RES,id=str(800000+i)) for i in range(200)],live=[dict(LIVE,id=str(700000+i)) for i in range(30)]),''),
 ('live_no_maps',v(live=[dict(LIVE,mp=[],rd=None)]),''),
 ('live_five_maps_bo5',v(live=[dict(LIVE,bo="5",sa="2",sb="2",mp=[{"n":n,"a":13,"b":10,"st":"d"} for n in ['Bind','Lotus','Haven','Abyss']]+[{"n":"Sunset","a":3,"b":4,"st":"l"}])]),''),
 ('live_overtime',v(live=[dict(LIVE,mp=[{"n":"Bind","a":17,"b":16,"st":"l"}],rd=[['a','d']]*17+[['b','e']]*16)]),''),
 ('duplicate_ids',v(live=[LIVE],results=[dict(RES,id=LIVE['id'])],upcoming=[dict(mt(6),id=LIVE['id'])]),''),
 ('upcoming_in_past',v(upcoming=[mt(7,ts=NOW-50*H)],results=[]),''),
 ('far_future',v(upcoming=[mt(8,ts=NOW+400*24*H)]),''),
 ('tbd_teams',v(upcoming=[mt(9,a='TBD',b='TBD')],live=[]),''),
 ('bad_logos',v(logos={'Sentinels':'https://nowhere.invalid/x.png','G2 Esports':None},lc={'Sentinels':{'f':'logos/missing.png'}},live=[LIVE]),''),
 ('live_players_junk',v(live=[dict(LIVE,pl={'a':[None,{'n':'zekken','k':'x'}],'b':'oops'})]),''),
 ('player_stats_junk',v(results=[dict(RES,sm=[{"n":"Bind","a":13,"b":9,"pa":[{"n":None,"k":"x","ag":None}],"pb":None},None])]),''),
 ('fav_live_takeover',v(live=[LIVE],results=[RES]),'Sentinels'),
 ('fav_result_auto',v(live=[],results=[dict(RES,sm=[{"n":"Bind","a":13,"b":9,"pa":[{"n":"zekken","k":20,"d":10,"a":3,"ag":"raze","r":1.3,"acs":250}],"pb":[{"n":"leaf","k":12,"d":15,"a":2,"ag":"jett","r":0.8,"acs":180}]}])]),'Sentinels'),
 ('fav_never_played',v(live=[],upcoming=[mt(11,a='Sentinels',b='Team Brand New')],results=[],fu=[],fr=[]),'Sentinels'),
 ('fav_unknown_team',v(),'Nobody Gaming'),
 ('bo1_live_header_only',v(live=[dict(LIVE,bo="1",sa="5",sb="3",mp=[],rd=None)]),''),
 ('patch_and_news_junk',v(patch={"p":None,"ts":"x"},news=[None,{"t":None},{"t":"x","ts":"never"}]),''),
]
BAD=['undefined','NaN','[object','null ','Infinity']
async def main():
  probs=[]
  async with async_playwright() as p:
    b=await p.chromium.launch()
    for name,data,fav in CASES:
      errs=[]
      body=data if isinstance(data,str) else json.dumps(data)
      def mk(body):
       async def h(r):
        u=r.request.url
        if u.startswith('https://ipad.test/'):
          q=u.split('https://ipad.test/')[1].split('?')[0]
          if q.endswith('data/valorant.json'):return await r.fulfill(body=body,content_type='application/json')
          pth=ROOT+FX(q);return await (r.fulfill(path=pth) if os.path.exists(pth) else r.fulfill(status=404,body=''))
        await r.abort()
       return h
      h=mk(body)
      pg=await b.new_page(service_workers='block',viewport={'width':1188,'height':863},device_scale_factor=1);pg.on('pageerror',lambda e:errs.append(str(e)[:160]))
      await pg.add_init_script("try{localStorage.setItem('away','0');localStorage.setItem('dimOn','');localStorage.setItem('vfilt','vct');"+(f"localStorage.setItem('vfav',{json.dumps(fav)})" if fav else "localStorage.removeItem('vfav')")+"}catch(e){}")
      await pg.route('**/*',h);await pg.goto('https://ipad.test/index.html');await pg.wait_for_timeout(3500);await pg.evaluate(SETUP);await pg.wait_for_timeout(300)
      await pg.evaluate("()=>valData()");await pg.wait_for_timeout(1500)
      n=await pg.evaluate("()=>TK.on?-1:VG.all.length")
      shots=[]
      for i in range(max(1,n if n>0 else 1)):
        if n>0:
          try:await pg.evaluate("i=>{setItems('vg',[VG.all[i]],true)}",i)
          except Exception as e:probs.append(f'{name} p{i}: draw threw '+str(e).split('\n')[0][:150]+' '+(str(e).split('at ')[1][:60] if 'at ' in str(e) else ''))
          await pg.wait_for_timeout(700)
        r=await pg.evaluate("""()=>{const v=document.getElementById('vg'),R=v.getBoundingClientRect(),t=v.innerText;let clip=[];
          v.querySelectorAll('*').forEach(e=>{if(!e.offsetParent||e.closest('.out')||e.closest('.nvpl')||e.closest('#vgpl'))return;const s=getComputedStyle(e);if(s.visibility==='hidden'||+s.opacity<.05)return;const q=e.getBoundingClientRect();
            if(q.width<1||q.height<1)return;if(q.right>R.right+1||q.bottom>R.bottom+1||q.left<R.left-1||q.top<R.top-1)clip.push((e.className&&e.className.baseVal!==undefined?e.className.baseVal:e.className)+':'+(e.textContent||'').trim().slice(0,24))});
          return {t,clip:clip.slice(0,4),w:R.width}}""")
        for bw in BAD:
          if bw in r['t']+' ':probs.append(f'{name} p{i}: shows "{bw.strip()}" in: '+r['t'].replace('\n',' ')[:120])
        if len(r['t'].strip())<3:probs.append(f'{name} p{i}: empty card')
        if r['clip']:probs.append(f'{name} p{i}: clipped {r["clip"]}')
        if i<2:await pg.locator('#vg').screenshot(path=f'{OUT}/vfuzz_{name}_{i}.png')
      if n==-1:  # live takeover: check the wide/takeover view too
        await pg.wait_for_timeout(1500);await pg.screenshot(path=f'{OUT}/vfuzz_{name}_full.png')
      if errs:probs.append(f'{name}: page errors {errs[:3]}')
      print(name,'pages',n,'errors',len(errs))
      await pg.close()
    await b.close()
  print('\n'.join(probs) if probs else 'vfuzz ok')
asyncio.run(main())
