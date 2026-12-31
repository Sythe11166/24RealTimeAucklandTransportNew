"""Tests for the tests (24 Dec 2026): plants one small bug at a time in a copy of the page and checks that something notices.
A bug nobody notices ("SURVIVED") is a hole in the checks, not in the page. Based on mutation testing as Google runs it: a few believable
bugs in code that matters, not every possible one. Run after changing the tests: python3 mutate.py [name…]. Must print `mutate ok`."""
import os,sys,shutil,subprocess
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import run as RUN
from concurrent.futures import ThreadPoolExecutor
M=[ # name, file, the right code, the bug, checks that ought to notice (first one to notice wins)
 ('match times as UTC','scripts/vlrtime.mjs','t = wall - off(t); return t;','return wall;',['vlrtime']),
 ('washing: any wet evening will do','js/plan.js','z-from>=120','z-from>=0',['plan']),
 ('washing: hang it out that same evening','js/plan.js','const y=x.k-1,','const y=x.k,',['plan']),
 ('leave offered too late to ask','js/plan.js','f>=21&&f<=70','f>=60&&f<=70',['plan']),
 ('booked leave forgotten','js/core.js','||lvBooked().some(x=>ds>=x.a&&ds<=x.b)','',['plan']),
 ('rain runs behind the widgets','js/rain.js','const nrOk=()=>DM.on&&','const nrOk=()=>',['rain']),
 ('rain stuck when the graphics go','js/rain.js',"NR.gl=null;NR.why='the iPad took the graphics back';nrSoft(NR.why)",'',['rain']),
 ('shade measured mid-change','js/sky.js','const mv0=RT.tmo&&RT.tmo.busy;','const mv0=0;',['plan']),
 ('holiday a day early','js/core.js','A(add(b,2),nb)}else if(D===0)','A(add(b,1),nb)}else if(D===0)',['year']),
 ('tomorrow is today','js/now.js',"dsNow(nowMin()<Math.max(120,Math.min(720,hm(LS.g('dimOff','05:30'))))?0:1)",'dsNow(0)',['year','smart']),
 ('days as 24 hours','js/core.js','dsNow=n=>dsAdd(F5.format(new Date()),n||0)','dsNow=n=>F5.format(new Date(Date.now()+(n||0)*864e5))',['year']),
 ('bins ignore holidays','js/home.js','isHoliday(x)&&!arr','!1&&!arr',['year']),
 ('html not escaped','js/core.js',"replace(/</g,'&lt;')","replace(/</g,'<')",['xss']),
 ('quotes not escaped','js/core.js',".replace(/\"/g,'&quot;')","",['xss']),
 ('AT blocked by the security policy','index.html','https://api.at.govt.nz ','',['bus','csp']),
 ('inline script allowed in','index.html',"script-src 'self'","script-src 'self' 'unsafe-inline'",['csp']),
 ('a bus you have missed','js/home.js','b=L.find(x=>x.mins-wm>=0)','b=L.find(x=>x.mins-wm>=-9)',['bus','guard','facts']),
 ('delay ignored','js/transit.js','d=b?b.delay:u.delay}','d=0}',['bus','facts']),
 ('fewer buses not noticed','js/transit.js','if(Math.abs(dn)>=2)','if(Math.abs(dn)>=99)',['net_watch']),
 ('sound at night','js/media.js','return inWin(a,b)||(DM.on','return false&&(DM.on',['sounds','night']),
 ('dropped connection counts as a fault','js/core.js',"netErr=e=>!!e&&(e instanceof TypeError||e.name==='AbortError')",'netErr=e=>false',['offline']),
 ('old weather looks fresh','js/core.js','STALE={weather:60','STALE={weather:6000',['stale']),
 ('high and low swapped','js/sky.js','hi:Math.round(d.temperature_2m_max[0]),lo:Math.round(d.temperature_2m_min[0])','hi:Math.round(d.temperature_2m_min[0]),lo:Math.round(d.temperature_2m_max[0])',['facts']),
 ('wind never windy','js/sky.js','(c.wind_speed_10m||0)>=30','(c.wind_speed_10m||0)>=300',['facts']),
 ('drizzle that is not falling','js/sky.js','next>=.2)return k','next>=0)return k',['facts']),
 ('drying ignores rain','js/home.js','100-1.1*x.p','100-0*x.p',['facts']),
 ('a falling stock shown rising','js/home.js','up=q.d>=0','up=q.d<=0',['facts']),
 ('Bo1 shows the series score','js/valorant.js',"const nvIsB1=m=>String(m.bo)==='1'||Math.max(+m.sa||0,+m.sb||0)>=13","const nvIsB1=m=>false",['bo1','vpages']),
 ('hang washing out in the rain','js/smart.js','x.hr>=h&&x.p>=40','x.hr>=h&&x.p>=99',['smart']),
 ('a holiday is a work day','js/media.js','onLeave(d)||isHoliday(d)','onLeave(d)',['facts','year']),
 ('page change never ends','js/rotor.js','r.busy=0','r.busy=1',['stackmove']),
 ('a stopped song still counts as playing','js/media.js','return n-SP.mv>(pos>0||!dur?25e3:dur+3e4)','return false',['music']),
 ('night words dim again','css/glance.css','--nr:calc(.36 + var(--nb)*.64)','--nr:calc(var(--nb)*.64)',['night_read']),
 ('sun times forget the clock change','js/sky.js',"if(sk!==sunK)","if(!sunK)",['truth']),
 ('the bus back on Friday night','js/now.js',"[0,6].includes(dsDow(nowTomDate()))","[0,6].includes(dsDow(dsNow(1)))",['truth']),
 ('YouTube turned away for an hour is an alarm','js/app.js','(HBLIM[k]||60)','60',['truth']),
 ('one message blocks the next','js/say.js',"if(k&&!said(r.t+'|'+k))return{r,k:r.t+'|'+k}","if(k)return said(r.t+'|'+k)?null:{r,k:r.t+'|'+k}",['say']),
 ('a match stays live without data','js/valorant.js','n-VAL.upd>2*36e5','n-VAL.upd>9e9',['truth']),
 ('a finished detour stays','js/transit.js','n-(ALR.ok||0)>36e5?[]:','',['truth']),
 ("the old stop's bus tomorrow",'js/now.js',"  if(key!==netKey())return;   /* the stop was changed while AT answered */","  ",['truth','stopswap']),
 ('Wall Street never closes for a holiday','js/transit.js','return off.includes(ds)?0:','return ',['truth']),
 ('a refused key is not noticed','js/transit.js',"careNote('at',r.status===401||r.status===403)","careNote('at',0)",['facts']),
]
R=RUN.R
def go(m):
  n,f,a,b,T=m
  if not T:return n,None,''
  d='/tmp/mut/'+n.replace(' ','_');shutil.rmtree(d,ignore_errors=True);shutil.copytree(R,d,ignore=shutil.ignore_patterns('.git','node_modules','*.m4a','prev','__pycache__'))
  p=os.path.join(d,f);s=open(p).read()
  if a not in s:return n,False,'THE CODE CHANGED: update this entry'
  open(p,'w').write(s.replace(a,b))
  for t in T:
    c,want,env=RUN.Q[t]
    import re
    try:o=subprocess.run(c,cwd=d,env={**os.environ,**env,'OUT':'/tmp/mut/out'},capture_output=True,text=True,timeout=900);s=o.stdout+o.stderr
    except subprocess.TimeoutExpired:s=''
    if not re.search(want,s):shutil.rmtree(d,ignore_errors=True);return n,True,t
  shutil.rmtree(d,ignore_errors=True);return n,False,'tried '+', '.join(T)
if __name__=='__main__':
  os.makedirs('/tmp/mut/out',exist_ok=True);pick=[m for m in M if m[4] and (len(sys.argv)<2 or any(x in m[0] for x in sys.argv[1:]))];left=[]
  with ThreadPoolExecutor(int(os.environ.get('JOBS','2'))) as ex:
    for n,c,w in ex.map(go,pick):
      print(('caught by '+w if c else 'SURVIVED ('+w+')').ljust(34),n,flush=True)
      if not c:left.append(n)
  print('mutate ok' if not left else 'mutate: %d of %d not noticed'%(len(left),len(pick)))
