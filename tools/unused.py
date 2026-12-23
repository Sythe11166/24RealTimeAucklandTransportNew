#!/usr/bin/env python3
"""Find code nothing uses any more: python3 tools/unused.py   (add --css to list the CSS rules, --strict to fail when anything is found)
  names   functions, constants and top-level lets in js/ that appear nowhere else in js/, index.html or tests/
  css     class and id names in css/glance.css that never appear in js/ or index.html, and @keyframes no rule plays
  files   icons, brand and data files nothing refers to
A name built from pieces at run time ('w2'+x) can look unused: check before deleting. Run it before every merge (CLAUDE.md)."""
import re,glob,os,sys
R=os.path.abspath(os.path.join(os.path.dirname(__file__),'..'));rd=lambda p:open(os.path.join(R,p),encoding='utf8').read()
JS={os.path.basename(p):open(p,encoding='utf8').read() for p in glob.glob(R+'/js/*.js')};html=rd('index.html');T=''.join(open(p,encoding='utf8').read() for p in glob.glob(R+'/tests/tools/*.*') if os.path.isfile(p))
strip=lambda s:re.sub(r'(^|[\s;{}(,])//[^\n]*',r'\1',re.sub(r'/\*.*?\*/','',s,flags=re.S))
code={k:strip(v) for k,v in JS.items()};ALL='\n'.join(code.values())+html
names=set()
for s in code.values():
  names|=set(re.findall(r'(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(',s))
  for m in re.finditer(r'^(?:const|let)\s+(.+)$',s,flags=re.M):
    depth=0;part='';d=m.group(1);out=[]
    for ch in d:
      if ch in '([{':depth+=1
      if ch in ')]}':depth-=1
      if ch in ',;' and depth==0:out.append(part);part='';
      else:part+=ch
      if ch==';' and depth==0:break
    out.append(part)
    for x in out:
      q=re.match(r'\s*([A-Za-z_$][\w$]*)\s*(=|$)',x)
      if q:names.add(q.group(1))
cnt=lambda n,s:len(re.findall(r'(?<![\w$.])'+re.escape(n)+r'(?![\w$])',s))
dead=sorted(n for n in names if cnt(n,ALL)<=1);tests=[n for n in dead if cnt(n,T)]
print('names used nowhere:',', '.join(n+(' (tests only)' if n in tests else '') for n in dead) or 'none')
css=re.sub(r'/\*.*?\*/','',rd('css/glance.css'),flags=re.S);kf=re.findall(r'@(?:-webkit-)?keyframes\s+([\w-]+)',css);body=re.sub(r'@(?:-webkit-)?keyframes\s+[\w-]+\s*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}','',css)
dk=sorted({k for k in kf if not re.search(r'animation[^;}]*(?<![\w-])'+re.escape(k)+r'(?![\w-])',body) and k not in ALL});print('keyframes never played:',', '.join(dk) or 'none')
sel=set();[sel.update(re.findall(r'[.#]([A-Za-z_][\w-]*)',m)) for m in re.findall(r'([^{}]+)\{',body) if not m.strip().startswith('@')]
words=set(re.findall(r'[A-Za-z_][\w-]*',ALL));dc=sorted(c for c in sel if c not in words and not re.fullmatch(r'[0-9a-fA-F]{3,8}',c))
print('css names never used (%d):'%len(dc),', '.join(dc) if '--css' in sys.argv or len(dc)<40 else ', '.join(dc[:40])+' …')
ref=ALL+css+rd('sw.js')+rd('manifest.json') if os.path.exists(R+'/manifest.json') else ALL+css
nf=[f for f in glob.glob(R+'/icons/*')+glob.glob(R+'/brand/*')+glob.glob(R+'/fonts/*') if os.path.basename(f) not in ref];print('files nothing refers to:',', '.join(os.path.relpath(f,R) for f in nf) or 'none')
if '--strict' in sys.argv and (dead or dk or dc):sys.exit(1)
