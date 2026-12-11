#!/usr/bin/env python3
"""Build css/tokens.css from tools/glanceos-tokens.json (the GlanceOS design system's tokens.json).
Run: python3 tools/build-tokens.py   (from the repo root). The dashboard is dark, so themed colours use the 'night' value."""
import json,os
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
T=json.load(open(os.path.join(R,'tools','glanceos-tokens.json')))
out=['/* GlanceOS tokens, generated from tools/glanceos-tokens.json by tools/build-tokens.py. Do not edit by hand. */',':root{']
for t in T['color']['tokens']:
    v=t['value'];v=v.get('night',v.get('day')) if isinstance(v,dict) else v
    out.append(f'  --{t["name"]}:{v};')
for fam in ('spacing','radius'):
    for t in T.get(fam,{}).get('tokens',[]): out.append(f'  --{t["name"]}:{t["value"]};')
for t in T.get('shadow',{}).get('tokens',[]):
    v=t['value'];v=v.get('night',v.get('day')) if isinstance(v,dict) else v
    out.append(f'  --{t["name"]}:{v};')
out.append('  --ft:"Inter",-apple-system,BlinkMacSystemFont,"SF Pro Text",system-ui,sans-serif;')
out.append('  --fd:"Inter Display","Inter",-apple-system,"SF Pro Display",system-ui,sans-serif;')
# short aliases used by the dashboard. Not --sun: the sky engine (js/sky.js) owns --sun as a 0-1 glow strength
for a,b in [('horizon','horizon-500'),('ember','ember-600'),('night','night-950')]: out.append(f'  --{a}:var(--{b});')
out.append('}')
open(os.path.join(R,'css','tokens.css'),'w').write('\n'.join(out)+'\n')
print('wrote css/tokens.css,',len(out)-3,'tokens')
