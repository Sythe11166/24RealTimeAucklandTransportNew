# AT="2027-01-06 23:20" python3 run.py …  puts this folder on the path: the test, the page and the loop's readers all believe it is that
# Auckland time. Three checks were found (30 Dec 2026) that only passed at the hour they were written in; `run.py hours` goes looking for more.
# ENGINE=webkit still works beside it.
import os as _os,sys as _sys
for _d in list(_sys.path):   # a Mac's Python finds its packages through a file with this same name: run that one first, or nothing can be imported
  _q=_os.path.join(_d,'sitecustomize.py')
  if _os.path.isfile(_q) and _os.path.basename(_d) not in('at','webkit'):
    try:exec(compile(open(_q).read(),_q,'exec'),{'__name__':'sitecustomize','__file__':_q})
    except Exception:pass
    break
import os,sys
_w=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'webkit')
if os.environ.get('ENGINE')=='webkit':exec(open(_w+'/sitecustomize.py').read())
if os.environ.get('AT'):
  import time as _t,datetime as _d,zoneinfo as _z
  _off=_d.datetime.fromisoformat(os.environ['AT']).replace(tzinfo=_z.ZoneInfo('Pacific/Auckland')).timestamp()-float(os.environ.get('AT0') or _t.time())
  _now=_t.time;_t.time=lambda:_now()+_off
  class _D(_d.datetime):
    @classmethod
    def now(c,tz=None):return c.fromtimestamp(_t.time(),tz)
    @classmethod
    def utcnow(c):return c.fromtimestamp(_t.time(),_d.timezone.utc).replace(tzinfo=None)
    @classmethod
    def today(c):return c.now()
  _d.datetime=_D
  _js='(()=>{const O=%d,D=Date,N=class extends D{constructor(...a){if(a.length)super(...a);else super(D.now()+O)}static now(){return D.now()+O}};globalThis.Date=N})()'%round(_off*1000)
  import tempfile;_f=os.path.join(tempfile.gettempdir(),'glance_at_%d.cjs'%os.getpid());open(_f,'w').write(_js);os.environ['NODE_OPTIONS']=(os.environ.get('NODE_OPTIONS','')+' --require '+_f).strip()
  try:
    from playwright.async_api import Browser
    _c,_p=Browser.new_context,Browser.new_page
    async def _ctx(self,**k):c=await _c(self,**k);await c.add_init_script(_js);return c
    async def _pg(self,**k):p=await _p(self,**k);await p.add_init_script(_js);return p
    Browser.new_context,Browser.new_page=_ctx,_pg
  except ImportError:pass
