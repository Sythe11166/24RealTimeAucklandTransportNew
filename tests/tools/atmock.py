import os as _os
ROOT=_os.path.abspath(_os.path.join(_os.path.dirname(__file__),'..','..'))+'/'
FX=lambda p:('tests/fixtures/'+p) if p.startswith('data/') and _os.path.exists(ROOT+'tests/fixtures/'+p) else p   # the data loop's files: test copies
OUT=_os.environ.get('OUT','/tmp/glance-shots');_os.makedirs(OUT,exist_ok=True)
HERE=_os.path.dirname(_os.path.abspath(__file__))
import asyncio,os,re,json,time,datetime

def nz(): return datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=13)))
def at_resp(path):
  n=nz()
  if '/gtfs/v3/stops?' in path and re.search(r'stop_code(%5D|\])=7001',path): return {'data':[{'type':'stops','id':'7001-1','attributes':{'stop_id':'7001-1','stop_code':'7001','stop_name':'Customs Street West Stop 7001'}}]}
  if '/stops/7001-1/stoptrips' in path:   # where you get off: 23 stops on, 34 min later
    return {'data':[{'type':'stoptrips','id':'o%d'%k,'attributes':{'trip_id':'trip%d-2024'%k,'stop_sequence':35,'arrival_time':(n+datetime.timedelta(minutes=38+k*9)).strftime('%H:%M:%S'),'service_date':n.strftime('%Y-%m-%d')}} for k in range(12)]}
  if '/gtfs/v3/stops?' in path: return {'data':[{'type':'stops','id':'1234-20241105','attributes':{'stop_id':'1234-20241105','stop_code':'1234','stop_lat':-36.887,'stop_lon':174.745,'stop_name':'Test Street'}}]}
  if '/routes' in path: return {'data':[{'attributes':{'route_long_name':'BRITOMART TO NEW LYNN'}}]}
  if '/stoptrips' in path:
    rows=[]
    for k in range(12):
      t=n+datetime.timedelta(minutes=4+k*9)
      rows.append({'type':'stoptrips','id':str(k),'attributes':{'route_id':('24R' if k%2==0 else '24B')+'-202','trip_id':'trip%d-2024'%k,'stop_sequence':12,'departure_time':t.strftime('%H:%M:%S'),'arrival_time':t.strftime('%H:%M:%S'),'service_date':n.strftime('%Y-%m-%d'),'trip_headsign':os.environ.get('HEAD','BRITOMART'),'pickup_type':0}})
    return {'data':rows}
  if 'tripupdates' in path:
    ids=re.search(r'tripid=([^&]*)',path);ids=ids.group(1).split(',') if ids else []
    ents=[{'id':i,'trip_update':{'trip':{'trip_id':i,'schedule_relationship':0},'stop_time_update':{'stop_sequence':8,'departure':{'delay':60}},'vehicle':{'id':'v'+i}}} for i in ids[:4]]
    return {'status':'OK','response':{'entity':ents}}
  if 'vehiclelocations' in path:
    ids=re.search(r'tripid=([^&]*)',path);ids=ids.group(1).split(',') if ids else []
    return {'status':'OK','response':{'entity':[{'id':i,'vehicle':{'trip':{'trip_id':i},'position':{'latitude':-36.88,'longitude':174.74},'occupancy_status':1}} for i in ids]}}
  if 'servicealerts' in path: return {'status':'OK','response':{'entity':[]}}
  return {'response':{'entity':[]}}
async def route(r):
  u=r.request.url
  if u.startswith('https://ipad.test/'):
    pth=ROOT+FX(u.split('https://ipad.test/')[1].split('?')[0])
    return await (r.fulfill(path=pth) if os.path.exists(pth) else r.fulfill(status=404,body=''))
  if 'api.at.govt.nz' in u:
    return await r.fulfill(body=json.dumps(at_resp(u.split('api.at.govt.nz')[1])),content_type='application/json',headers={'access-control-allow-origin':'*'})
  await r.abort()
async def main():
  from playwright.async_api import async_playwright
  async with async_playwright() as p:
    b=await p.chromium.launch();bad=[]
    for lab,w,hh,mode in ([('L',1112,834,'day'),('L',1112,834,'am'),('P',834,1112,'day')] if not os.environ.get('SIZE') else [('S',int(os.environ['SIZE'].split('x')[0]),int(os.environ['SIZE'].split('x')[1]),m) for m in ('day','am')]):
      pg=await b.new_page(service_workers='block',viewport={'width':w,'height':hh});errs=[]
      pg.on('pageerror',lambda e:errs.append(str(e)))
      await pg.route('**/*',route);await pg.goto('https://ipad.test/index.html')
      ls={'at':'x','stop':'1234','dimOn':'','away':'0','off':os.environ.get('OFF','7001')};ls.update({'cmOn':'00:00','cmOff':'23:59'} if mode=='am' else {'cmOn':'05:00','cmOff':'05:01'})
      await pg.evaluate("o=>{for(const k in o)localStorage.setItem(k,o[k])}",ls);await pg.reload();await pg.wait_for_timeout(9000)
      print(lab,mode,'pageerrors',errs[:4])
      print(' ERRS',await pg.evaluate("()=>JSON.stringify((typeof ERRS!=='undefined'?ERRS:[]).map(e=>[e.w,String(e.m||e.e||e.msg||'').slice(0,200)]))"))
      print(' D',(await pg.evaluate("()=>JSON.stringify(Object.fromEntries(Object.entries(D).filter(([k])=>/bus|stop|timetable|fail|empty|spotify|video|stack/i.test(k))))"))[:700])
      print(' st',await pg.evaluate("()=>[$('app').dataset.dp,$('app').dataset.st,getComputedStyle($('tmo')).display,$('bus').innerText.replace(/\\s+/g,' ').slice(0,160),$('tlv').innerText.replace(/\\s+/g,' ').slice(0,100)]"))
      T=await pg.evaluate("()=>({bus:$('bus').innerText,tl:$('tlv').innerText,e:ERRS.length,n:IS.busAll.length,off:OFF.name||''})")
      bad+=[f'{lab} {mode}: '+m for m,x in (('page errors',errs),('caught errors',T['e']),('no 24R on the card','24R' not in T['bus']),('no Leave now',not re.search(r'Go|min|Coming home',T['tl'],re.I)),('buses missing (%s)'%T['n'],T['n']<4),('get-off stop missing','Customs' not in T['off'])) if x]
      if os.environ.get('DBG'):print(' DBG',await pg.evaluate(open('/tmp/svdbg.js').read()))
      await pg.screenshot(path=OUT+f'/atm_{lab}_{mode}.png');await pg.close()
    print('bus ok' if not bad else 'bus FAILED '+str(bad));await b.close()
asyncio.run(main())
