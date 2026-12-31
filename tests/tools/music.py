"""The music card shows only while music is really playing (owner, 31 Dec 2026: "staying at the front even tho im not playing music").
A pretend Spotify stops in every way the real one can: politely, by never saying so (the PC went to sleep mid-song), by refusing to answer,
by a sign-in that ended, by the Wi-Fi going out. Each time the card has to go by itself, and music that really plays has to stay. Must print `music ok`"""
import asyncio,os,sys,json
from playwright.async_api import async_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))+'/'
FX=lambda p:('tests/fixtures/'+p) if p.startswith('data/') and os.path.exists(ROOT+'tests/fixtures/'+p) else p
bad=[]
def want(n,got,ok):
  print(('ok   ' if ok else 'BAD  ')+n,got,flush=True)
  if not ok:bad.append(n)
T0=1799200800000   # Wed 6 Jan 2027, 3pm in Auckland
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    async def page():
      S={'mode':'play','pos':60000,'at':0,'dur':200000,'id':'s1','n':0,'tok':200,'rp':'off'}
      pg=await b.new_page(service_workers='block',viewport={'width':1188,'height':863});await pg.clock.install(time=T0/1000);S['clock']=0
      async def h(r):
        u=r.request.url
        if u.startswith('https://ipad.test/'):
          q=ROOT+FX(u.split('https://ipad.test/')[1].split('?')[0] or 'index.html');return await (r.fulfill(path=q) if os.path.exists(q) else r.fulfill(status=404,body=''))
        C={'access-control-allow-origin':'*'}
        if 'accounts.spotify.com/api/token' in u:
          return await r.fulfill(status=S['tok'],headers=C,json={'access_token':'t','expires_in':3600} if S['tok']==200 else {'error':'invalid_grant'})
        if 'api.spotify.com' in u:
          S['n']+=1;m=S['mode']
          if m=='down':return await r.abort()
          if m in('429','500','401'):return await r.fulfill(status=int(m),headers=C,body='')
          if m=='204':return await r.fulfill(status=204,headers=C)
          pos=S['pos']+(S['clock'] if m=='play' else 0)
          if m=='over':pos=S['dur']
          if m=='zero':pos=0
          return await r.fulfill(headers=C,json={'is_playing':m!='paused','progress_ms':(pos%S['dur']) if S['rp']=='track' and m=='play' else pos,'repeat_state':S['rp'],'shuffle_state':False,'device':{'name':'PC','type':'Computer'},'item':{'id':S['id'],'name':'A song','duration_ms':S['dur'],'artists':[{'name':'Someone'}],'album':{'images':[]}}})
        await r.abort()
      await pg.route('**/*',h);await pg.goto('https://ipad.test/index.html')
      await pg.evaluate("t=>{for(const [k,v] of Object.entries({dimOn:'',away:'0',spRt:'r',spAt:'t',spExp:String(t+36e5),spSince:String(t),vfav:''}))localStorage.setItem(k,v)}",T0);await pg.reload()
      async def go(s):
        for _ in range(s):S['clock']+=1000;await pg.clock.run_for(1000);await pg.wait_for_timeout(8)
      return pg,S,go,lambda:pg.evaluate("()=>$('tmo').dataset.pg==='sp'&&!!($('app').dataset.st||'').includes('sp')")
    async def case(n,secs,show,**k):
      pg,S,go,sp=await page();await go(45)
      if not await sp():want(n+': music shows first',await pg.evaluate("()=>[D.spotify,SP.now,$('app').dataset.st]"),False);await pg.close();return
      if k.pop('refresh',0):await pg.evaluate("()=>LS.s('spExp','0')")
      if k.get('mode')=='frozen':S['pos']+=S['clock']
      S.update(k);await go(secs);g=await sp();want(n,[await pg.evaluate("()=>D.spotify"),'asked %d times'%S['n']],g==show)
      if not show:   # and it comes back when music does
        S.update(mode='play',tok=200,id='s2',pos=1000-S['clock']);await pg.evaluate("()=>{LS.s('spRt','r')}");await go(130 if k.get('mode')!='429' else 900);want('   music again: it comes back',await pg.evaluate("()=>D.spotify"),await sp())
      await pg.close()
    only=os.environ.get('ONLY')
    C=[('stopped politely',40,False,dict(mode='204')),('paused',40,False,dict(mode='paused')),
       ('the PC slept mid-song: Spotify still says playing, the song never moves',100,False,dict(mode='frozen')),
       ('the song ended and nothing followed',100,False,dict(mode='over')),
       ('Spotify is refusing answers (too many)',200,False,dict(mode='429')),('Spotify is broken',200,False,dict(mode='500')),
       ('the Wi-Fi went out',200,False,dict(mode='down')),('the sign-in ended',200,False,dict(mode='401',tok=400,refresh=1)),
       ('a speaker that never gives its place in the song: gone once the song must be over',320,False,dict(mode='zero')),
       ('music really playing stays',100,True,dict()),('one song on repeat for ages stays',900,True,dict(rp='track')),
       ('a speaker that never gives its place: stays while the song could be on',90,True,dict(mode='zero')),('a short blip stays',30,True,dict(mode='500'))]
    for n,s,show,k in C:
      if not only or only in n:await case(n,s,show,**dict(k))
    await b.close()
  print('music ok' if not bad else 'music FAILED');sys.exit(bool(bad))
asyncio.run(main())
