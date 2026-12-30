# ENGINE=webkit python3 run.py …  puts this folder on the path: every test that opens Chromium opens WebKit (the iPad's engine family) instead
import os as _os,sys as _sys
for _d in list(_sys.path):   # a Mac's Python finds its packages through a file with this same name: run that one first, or nothing can be imported
  _q=_os.path.join(_d,'sitecustomize.py')
  if _os.path.isfile(_q) and _os.path.basename(_d) not in('at','webkit'):
    try:exec(compile(open(_q).read(),_q,'exec'),{'__name__':'sitecustomize','__file__':_q})
    except Exception:pass
    break
try:
  from playwright.async_api import Playwright,Page
  Playwright.chromium=property(lambda s:s.webkit)
  # WebKit calls a request the test blocked on purpose a page error; the page catches those itself
  _on=Page.on
  def on(self,event,f):return _on(self,event,(lambda e:None if 'due to access control checks' in str(e) else f(e)) if event=='pageerror' else f)
  Page.on=on
except ImportError:pass
