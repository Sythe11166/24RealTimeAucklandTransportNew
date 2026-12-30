"""Every check with one command (24 Dec 2026).
  python3 run.py            the quick set: what a change must pass before it is merged (GitHub runs it on every pull request too)
  python3 run.py full       everything, including the screenshots, the 24-hour soak and the whole year
  python3 run.py smart csp  just these
Each check says yes or no by itself; a check that only prints or takes pictures doesn't belong here. JOBS=n at once (default 2).
ENGINE=webkit runs them in WebKit, the iPad's engine family (GitHub does; it can't be installed where Claude works)."""
import sys,os,re,subprocess,time,concurrent.futures as F
H=os.path.dirname(os.path.abspath(__file__));R=os.path.dirname(os.path.dirname(H));PY=[sys.executable]
ok=lambda n:r'(?m)^%s ok\s*$'%n
Q={  # name: (command, what its output must contain, extra environment)
 'syntax':(['bash','-c','for f in js/*.js scripts/*.mjs sw.js;do node --check $f||exit 1;done;python3 -c "import json;[json.load(open(f)) for f in (\'glanceos.json\',\'scripts/package-lock.json\',\'tools/glanceos-tokens.json\')]";echo syntax ok'],ok('syntax'),{}),
 'unused':(PY+['tools/unused.py'],r'(?s)none.*none',{}),
 'secrets':(PY+['tests/tools/secrets_check.py'],ok('secrets'),{}),
 'err':(PY+['tests/tools/err.py'],r'(?m)^\[\]\s*$',{}),
 'csp':(PY+['tests/tools/csp.py'],r'csp violations 0\b',{}),'xss':(PY+['tests/tools/xss.py'],r'xss hits 0\b',{}),
 'bus':(PY+['tests/tools/atmock.py'],ok('bus'),{}),
 'vlrtime':(['node','tests/tools/vlrtime_test.mjs'],r'vlrtime ok',{}),'logos':(['node','tests/tools/logo_test.mjs'],r'logos ok',{}),'bridge':(['node','tests/tools/bridge_test.mjs'],r'bridge ok',{}),
 'year':(PY+['tests/tools/year.py'],ok('year'),{'QUICK':'1'}),'focus':(PY+['tests/tools/focus.py'],ok('focus'),{'ONLYW':'1'}),
 'guard':(PY+['tests/tools/guard.py'],r'checks \d+ failures 0\b',{}),'net_watch':(PY+['tests/tools/net_watch.py'],ok('net watch'),{}),
 'offline':(PY+['tests/tools/offline.py'],ok('offline'),{})}
for n in 'stopswap newsteam general plan rain facts bo1 smart boot wake stackx stackmove motion sounds stale qol night routes vfuzz vpages selftest'.split():Q[n]=(PY+['tests/tools/%s.py'%n],ok(n),{})
FULL={**Q,'year':(Q['year'][0],Q['year'][1],{}),'focus':(Q['focus'][0],Q['focus'][1],{}),'shots':(PY+['tests/tools/shots.py'],r'\b0 changed 0 new',{}),'soak':(PY+['tests/tools/soak.py'],r'page errors \[\]',{})}
WK={'PYTHONPATH':H+'/webkit'} if os.environ.get('ENGINE')=='webkit' else {}
def one(n,S):
  c,want,env=S[n];t=time.time()
  try:o=subprocess.run(c,cwd=R,env={**os.environ,**env,**WK,'OUT':os.environ.get('OUT','/tmp/glance-shots')+'/'+n},capture_output=True,text=True,timeout=1500);s=o.stdout+o.stderr
  except subprocess.TimeoutExpired as e:s='timed out'
  return n,bool(re.search(want,s)),time.time()-t,s
def run(names,S,jobs):
  bad=[]
  with F.ThreadPoolExecutor(jobs) as ex:
    for n,good,t,s in ex.map(lambda n:one(n,S),names):
      print(('pass ' if good else 'FAIL ')+n.ljust(10),'%4.0f s'%t,flush=True)
      if not good:bad.append(n);print('\n'.join('     '+x[:260] for x in s.strip().split('\n')[-12:]),flush=True)
  return bad
if __name__=='__main__':
  a=sys.argv[1:];S=FULL if a[:1]==['full'] else Q;names=[x for x in a if x!='full'] or list(S);S=S if all(n in S for n in names) else FULL
  for n in names:os.makedirs(os.environ.get('OUT','/tmp/glance-shots')+'/'+n,exist_ok=True)
  bad=run(names,S,int(os.environ.get('JOBS','2')));print('all ok' if not bad else 'FAILED: '+' '.join(bad));sys.exit(bool(bad))
