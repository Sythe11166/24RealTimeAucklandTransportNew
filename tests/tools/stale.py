# Stale state check (Cycle 6): every card is made stale (weather 2 h, news 4 h, stocks 30 min in market hours, Valorant 1 h, bus 15 min)
# at the user's 1188×863 window and in portrait; prints each card's label and any clipping. Must print "stale ok". Screens: $NOUT/stale_*.png
import os, subprocess, sys, re
HERE = os.path.dirname(os.path.abspath(__file__))
EV = """async()=>{const n=Date.now();localStorage.setItem('fh','x');SRC.weather.ok=n-2*36e5;SRC.news.ok=n-4*36e5;VAL.upd=n-36e5;BUS.at=n-15*6e4;
 IS.mk.open=true;IS.qs=[{s:'VOO',q:{c:612.4,d:2.57,dp:.42,pc:609.83,h:613.1,l:608.2,o:610}},{s:'VEU',q:{c:68.12,d:-.21,dp:-.31,pc:68.33,h:68.5,l:67.9,o:68.3}}];LSTK=n-30*6e4;
 for(const k in STL)STL[k]=false;staleTick();await new Promise(r=>setTimeout(r,2500));
 const lab=id=>{const e=document.getElementById(id);return e?[e.classList.contains('stale'),[...e.querySelectorAll('.asof,.skn small,.nvph,.nvsb')].filter(x=>x.offsetParent&&/as of/i.test(x.textContent)).map(x=>x.textContent.trim().slice(-40))]:null};
 const clip=[];document.querySelectorAll('#wx .asof,#bus .asof,#nw .asof,#tsk .skn small,#vg .fi:not(.out) *').forEach(e=>{if(!e.offsetParent||!/as of/i.test(e.textContent)||e.children.length>1)return;if(e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).overflow!=='visible')clip.push(e.className+':'+e.textContent.slice(0,30))});
 return {wx:lab('wx'),bus:lab('bus'),nw:lab('nw'),tsk:lab('tsk'),vg:lab('vg'),clip}}"""
ok = True
for sizes in ('w', 'p'):
    env = dict(os.environ, SIZES=sizes, EVAL=EV, NOUT=os.environ.get('NOUT', '/tmp/nt/') + 'stale_')
    r = subprocess.run([sys.executable, os.path.join(HERE, 'now_moments.py'), 'day'], env=env, capture_output=True, text=True)
    out = r.stdout + r.stderr; print(out[-2500:])
    m = re.search(r"EVAL (\{.*\})", out)
    if not m: ok = False; continue
    d = m.group(1)
    for k in ('wx', 'bus', 'nw', 'tsk', 'vg'):
        if "'%s': [True, ['" % k not in d and "'%s': [True, [\"" % k not in d: print('missing label on', k); ok = False
    if "'clip': []" not in d: ok = False
    if "CLIP [] []" not in out: print('clipping'); ok = False
print('stale ok' if ok else 'stale FAILED')
