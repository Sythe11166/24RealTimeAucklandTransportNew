# ENGINE=webkit python3 run.py …  puts this folder on the path: every test that opens Chromium opens WebKit (the iPad's engine family) instead
try:
  from playwright.async_api import Playwright,Page
  Playwright.chromium=property(lambda s:s.webkit)
  # WebKit calls a request the test blocked on purpose a page error; the page catches those itself
  _on=Page.on
  def on(self,event,f):return _on(self,event,(lambda e:None if 'due to access control checks' in str(e) else f(e)) if event=='pageerror' else f)
  Page.on=on
except ImportError:pass
