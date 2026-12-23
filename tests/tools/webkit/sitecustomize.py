# ENGINE=webkit python3 run.py …  puts this folder on the path: every test that opens Chromium opens WebKit (the iPad's engine family) instead
try:
  from playwright.async_api import Playwright
  Playwright.chromium=property(lambda s:s.webkit)
except ImportError:pass
