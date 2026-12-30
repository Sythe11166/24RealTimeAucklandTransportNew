"""Whose logo a Valorant story wears: one team's only when it is that team's story (owner, 28 Dec 2026). The loop's rule and the page's.
Must print 'newsteam ok'."""
import os,re,json,subprocess,asyncio
HERE=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(HERE,'clip.py')).read().split('async def main')[0])
from playwright.async_api import async_playwright
T=['FUT Esports','Barça','Mandatory','Galatasaray','Mix My Miks','Any Questions Gaming','A Team','SRB','2G Esports','9z Team','YFP','VARREL','Sharper Esports','GAM Esports','G2 Esports','KRÜ Esports','FNATIC','Sentinels','MIBR','EDward Gaming','Team Heretics']
C=[('EMEA Kickoff OQ Recap: Barça, Mandatory, Galatasaray, and Mix My Miks',''),('China Kickoff OQ Recap: Any Questions Gaming and A Team',''),('Americas Kickoff OQ Recap: SRB, 2G, 9z, and YFP',''),
 ('Pacific Kickoff OQ Recap: VARREL, QT DIG∞, Xipto, Sharper',''),('VCT China Kickoff opening matches drawn',''),('FNATIC and G2 set up RBHG grand final with semifinal victories',''),('FNATIC and Sentinels lead the pack after day two of RBHG',''),
 ('GAM completes roster with Mihlog, gin, K1LLERS, Suka','GAM Esports'),("'That should have been me:' Sato has Champs ambitions with 'scary' G2 team",'G2 Esports'),('KRÜ signs Darker, Shyy, benG, raised, and david to assemble all-new five','KRÜ Esports'),
 ('EDward Gaming ushers in new era with Rossy, iamgrq, yosemite','EDward Gaming'),('FNATIC prevails at Red Bull Home Ground 2026','FNATIC'),('Sentinels sign cortezia from MIBR','Sentinels'),('Team Heretics finishes retool with hiro, chloric, Jamelinho213','Team Heretics')]
src=open(os.path.join(ROOT,'scripts/valorant.mjs')).read();rule=src[src.index('const FILL ='):src.index('async function articleTeams')]
js=rule+'\nconst T='+json.dumps(T)+',C='+json.dumps(C)+';console.log(JSON.stringify(C.map(([t])=>{const r=pickTeam(t,T.map((n,i)=>({n,u:"x",p:i?2:1})));return r?r.n:""})));console.log(JSON.stringify(pickTeam("Coach leaves after two seasons",[{n:"MIBR",p:0},{n:"G2",p:3}]).n))'
o=subprocess.run(['node','--input-type=module','-e',js],capture_output=True,text=True);loop=json.loads(o.stdout.split('\n')[0]) if o.stdout else [o.stderr];bad=0
def ok(c,t):
  global bad;print(('ok   ' if c else 'FAIL ')+t);bad+=not c
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();pg=await b.new_page(service_workers='block',viewport={'width':1188,'height':863});await pg.add_init_script("localStorage.setItem('dimOn','');localStorage.setItem('away','0')")
    async def h(r):
      u=r.request.url
      if u.startswith('https://ipad.test/'):
        q=ROOT+FX(u.split('https://ipad.test/')[1].split('?')[0]);return await (r.fulfill(path=q) if os.path.exists(q) else r.fulfill(status=404,body=''))
      await r.abort()
    await pg.route('**/*',h);await pg.goto('https://ipad.test/index.html');await pg.wait_for_timeout(2500)
    unread=await pg.evaluate("([T,C])=>{T.forEach(n=>VAL.logos[n]=VAL.logos[n]||'x');return C.map(([t])=>nwTeam({t,src:'Valorant · VLR.gg'}))}",[T,C])
    old=await pg.evaluate("([T,C])=>C.map(([t])=>nwTeam({t,tm:'Mix My Miks',src:'Valorant · VLR.gg'}))",[T,C])
    for i,(t,w) in enumerate(C):ok(loop[i]==w and unread[i]==w,f'{t[:58]!r} -> {w or "the VCT mark"}'+('' if loop[i]==w==unread[i] else f' (loop {loop[i]!r}, page {unread[i]!r})'))
    ok(old[0]=='' and old[2]=='','stories already tagged with one team are put right by the page itself')
    ok('MIBR' in o.stdout.split('\n')[1],'no team in the headline: the only one in the opening paragraph')
    await pg.evaluate("t=>{const n={t,tm:'Mix My Miks',src:'Valorant · VLR.gg',l:'https://www.vlr.gg/1'};RT.nw.busy=0;setItems('nw',[n]);paint('nw')}",C[0][0]);await pg.wait_for_timeout(2500);await pg.locator('#nw').screenshot(path=OUT+'/news_recap.png')
    ok(await pg.evaluate("()=>/vct-mark/.test($('nwbg').querySelector('.on img').src)"),'on the card: the VCT mark');await b.close()
  print('newsteam ok' if not bad else 'NEWSTEAM FAILED')
asyncio.run(main())
