# Gives every route a lane it keeps along each street it shares, with no sideways shifts and as few crossings as it can. Writes lane.json (about 2 minutes).
import json,math,random
from net import *
ST=.42
def ang(a,b):return round(math.degrees(math.atan2(b[1]-a[1],b[0]-a[0])))%360
ORD=['CityLink','20','18','22','24','25','64','27','30','InnerLink','OuterLink','70','75','76','TāmakiLink','65','66','67','68','74']
P={k:[p for i,p in enumerate(drawn(k)) if i==0 or p!=drawn(k)[i-1]] for k in E}
var=[(r[0],r[1],[edge(a,b) for a,b in zip(r[3].split(),r[3].split()[1:])]) for r in R]
on={k:sorted({g for _,g,s in var for e,_ in s if e==k},key=ORD.index) for k in E}
def head(k,o,end):   # heading when leaving (end=0) or arriving (end=1), travelling with orientation o
    p=P[k] if o>0 else P[k][::-1];return ang(p[-2],p[-1]) if end else ang(p[0],p[1])
turn=lambda a,b:(b-a+180)%360-180     # + = right turn on screen (y down)
steps={}                              # (group, e1,o1, e2,o2)
LOOP='INN'                            # this one closes on itself
for c,g,s in var:
    for (a,o),(b,q) in zip(s,s[1:]+(s[:1] if c==LOOP else [])):steps[(g,a,o,b,q)]=1;steps[(g,b,-q,a,-o)]=1
steps=list(steps)
# pairs that leave a shared street together: (g,h,e1,o1, e2/o2 of g, e3/o3 of h)
by={}
for g,a,o,b,q in steps:by.setdefault((a,o),{}).setdefault(g,set()).add((b,q))
pairs=[]
for (a,o),G in by.items():
    gs=sorted(G)
    for i,g in enumerate(gs):
        for h in gs[i+1:]:
            for x in G[g]:
                for y in G[h]:pairs.append((g,h,a,o,x,y))
# lane: + = right of the direction of travel along the street as listed
random.seed(5);lane={k:{g:i-(len(v)//2) for i,g in enumerate(v)} for k,v in on.items()}
S_of={k:[] for k in E};P_of={k:[] for k in E}
for i,s in enumerate(steps):
    for k in {s[1],s[3]}:S_of[k].append(i)
for i,p in enumerate(pairs):
    for k in {p[2],p[4][0],p[5][0]}:P_of[k].append(i)
def cs(i):
    g,a,o,b,q=steps[i];d1=lane[a][g]*o;d2=lane[b][g]*q;t=abs(turn(head(a,o,1),head(b,q,0)));return abs(d1-d2)*(14 if t<1 else 1.2)
def cp(i):
    g,h,a,o,x,y=pairs[i];s=(lane[a][g]-lane[a][h])*o
    if x==y:return 0 if s*(lane[x[0]][g]-lane[x[0]][h])*x[1]>0 else 9
    w=head(a,o,1);t=turn(w,head(*x,0))-turn(w,head(*y,0))
    return 0 if t==0 or s*t>0 else 9
def ck(k):
    q=0
    if set(k.split('-')) in ({'BRI','CIV'},{'CIV','KRD'}):   # CityLink keeps west of the 18 on Queen St: it turns west at Britomart
        a,b=P[k][0],P[k][-1];q=40 if (b[1]-a[1])*(lane[k]['CityLink']-lane[k]['18'])<0 else 0
    if set(k.split('-'))=={'ONE','CHU'}:q=40 if (P[k][-1][0]-P[k][0][0])*(lane[k]['67']-lane[k]['74'])<0 else 0   # the 67 turns off south
    v=sorted(lane[k].values());gap=sum(b-a-1 for a,b in zip(v,v[1:]));return q+gap*2.5+abs(sum(v)/len(v))*.7
tot=lambda ks:sum(cs(i) for i in {i for k in ks for i in S_of[k]})+sum(cp(i) for i in {i for k in ks for i in P_of[k]})+sum(ck(k) for k in ks)
import os,sys
KS=list(E);best=None;KEEP=json.load(open('lane.json')) if os.path.exists('lane.json') and 'fresh' not in sys.argv else None   # starts from the picked lanes; `fresh` starts again
for run in range(6):
    if KEEP:lane={k:dict(v) for k,v in KEEP.items()}
    elif run:lane={k:{g:x for g,x in zip(v,random.sample(range(-3,4),len(v)))} for k,v in on.items()}
    T0=3 if KEEP else 20;cur=tot(KS)
    for it in range(260000):
        T=max(.05,T0*(1-it/250000)**2);k=random.choice(KS);old=dict(lane[k]);ks=[k];olds=None;r=random.random()
        if r<.25:
            g=random.choice(on[k]);ks=[e for e in KS if g in lane[e] and random.random()<.35 or e==k];olds={e:dict(lane[e]) for e in ks};c=random.choice((-1,1))
            c0=tot(ks)
            for e in ks:
                n=lane[e][g]+c
                w=[h for h in lane[e] if lane[e][h]==n]
                if w:lane[e][w[0]]-=c
                lane[e][g]=n
        else:
            c0=tot(ks);olds={k:old}
            if r<.55 and len(on[k])>1:a,b=random.sample(on[k],2);lane[k][a],lane[k][b]=lane[k][b],lane[k][a]
            elif r<.8:
                c=random.choice((-1,1));lane[k]={g:x+c for g,x in lane[k].items()}
            else:
                g=random.choice(on[k]);n=random.randint(-3,3)
                if n in lane[k].values():
                    h=[h for h in lane[k] if lane[k][h]==n][0];lane[k][h]=lane[k][g]
                lane[k][g]=n
        d_=tot(ks)-c0
        if any(abs(x)>4 for e in ks for x in lane[e].values()) or d_>0 and random.random()>math.exp(-d_/T):
            for e,v in olds.items():lane[e]=v
    c=tot(KS)
    if best is None or c<best[0]:best=(c,{k:dict(v) for k,v in lane.items()})
    print('run',run,round(c,1))
lane=best[1]
jog=[(s[0],s[1],s[3],lane[s[1]][s[0]]*s[2],lane[s[3]][s[0]]*s[4]) for i,s in enumerate(steps) if cs(i)>=14]
cr=[p[:3]+(p[4][0],p[5][0]) for i,p in enumerate(pairs) if cp(i)]
print('sideways shifts',len(jog)//2,jog[::2][:20]);print('crossings',len(cr),cr[:30])
json.dump(lane,open('lane.json','w'))
