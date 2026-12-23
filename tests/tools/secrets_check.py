"""Nothing private in the repo: looks through every tracked file for things shaped like a key, a token, the Google bridge's address or an
Auckland Transport stop saved in the public settings. Prints where, never the value. Must print `secrets ok`."""
import os,re,subprocess,json
R=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
P={'32-character key':r'(?<![0-9a-zA-Z/+_-])[0-9a-f]{32}(?![0-9a-zA-Z/+_=-])','Google bridge address':r'script\.google\.com/macros/s/(?!AKfycbTEST|\W|…|\[|\.)[\w-]{30,}','GitHub token':r'gh[pousr]_\w{30,}|github_pat_\w{30,}',
   'Google key':r'AIza[\w-]{35}','private key':r'-----BEGIN [A-Z ]*PRIVATE KEY','Finnhub key':r'token=[a-z0-9]{20,}','Spotify secret':r'client_secret\W+[0-9a-f]{32}'}
bad=[]
for f in subprocess.run(['git','ls-files'],cwd=R,capture_output=True,text=True).stdout.split('\n'):
  p=os.path.join(R,f)
  if not f or not os.path.isfile(p) or re.search(r'\.(png|jpe?g|woff2?|m4a|ico)$',f) or f.startswith('tests/fixtures/data/'):continue
  for i,l in enumerate(open(p,encoding='utf8',errors='ignore'),1):
    for n,x in P.items():
      if re.search(x,l):bad.append(f'{f}:{i} looks like a {n}')
g=json.load(open(os.path.join(R,'glanceos.json')))
if 'stop' in g:bad.append('glanceos.json carries the stop')
print('secrets ok' if not bad else 'secrets FOUND\n'+'\n'.join(bad[:20]))
