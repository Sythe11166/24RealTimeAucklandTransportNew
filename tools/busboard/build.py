# Draws the lines (parallel, true round corners), places the lights, names and route numbers, and writes busboard/network.js.
import json,math,re
from net import *
ST=.42;PITCH=.8;R0=1.15
lane=json.load(open('lane.json'));keys=list(E);KI={k:i for i,k in enumerate(keys)}
# the 27's two ends run into one: its eastern leg takes the lane that lines up with the western one
for k in('TKG-HLL','HLL-HBO','HBO-WKW'):
    k=k if k in lane else '-'.join(k.split('-')[::-1]);w=next(q for q in lane if set(q.split('-'))=={'WKS','WKW'});same=(k.split('-')[1]=='WKW' or k in('TKG-HLL','HLL-HBO'))==(w.split('-')[1]=='WKW');assert list(lane[k])==['27'],k;lane[k]['27']=lane[w]['27']*(1 if same else -1)
P={k:[p for i,p in enumerate(drawn(k)) if i==0 or p!=drawn(k)[i-1]] for k in E}
var=[(r[0],r[1],[edge(a,b) for a,b in zip(r[3].split(),r[3].split()[1:])]) for r in R]
def offline(segs):     # exact parallel lines: move each straight, then meet the next one where they cross
    out=[];L_=[]
    for a,b,o in segs:
        l=d(a,b);n=(-(b[1]-a[1])/l,(b[0]-a[0])/l);q=(a[0]+n[0]*o,a[1]+n[1]*o);w=(b[0]+n[0]*o,b[1]+n[1]*o);L_.append((q,w))
    pts=[L_[0][0]]
    for (p,q),(r,s) in zip(L_,L_[1:]):
        x1,y1=q[0]-p[0],q[1]-p[1];x2,y2=s[0]-r[0],s[1]-r[1];c=x1*y2-y1*x2
        if abs(c)<1e-6:
            assert d(q,r)<1e-6,('shift',q,r);continue
        t=((r[0]-p[0])*y2-(r[1]-p[1])*x2)/c;pts.append((p[0]+t*x1,p[1]+t*y1))
    return pts+[L_[-1][1]]
def arcs(p,offs):      # true circular corners, concentric for lines side by side; also the straights and corners as separate pieces
    o=[p[0]];pc=[]
    for i in range(1,len(p)-1):
        a,c,b=p[i-1],p[i],p[i+1];u=[(a[j]-c[j])/d(a,c) for j in(0,1)];v=[(b[j]-c[j])/d(b,c) for j in(0,1)]
        cr=(-u[0])*v[1]-(-u[1])*v[0];A=math.acos(max(-1,min(1,u[0]*v[0]+u[1]*v[1])));side=1 if cr>0 else -1
        r=max(.5,R0-side*offs[i-1]);t=min(r/math.tan(A/2),.46*d(a,c) if i>1 else .9*d(a,c),.46*d(b,c) if i<len(p)-2 else .9*d(b,c));r=t*math.tan(A/2)
        p0=[c[j]+u[j]*t for j in(0,1)];w=[u[j]+v[j] for j in(0,1)];h=math.hypot(*w);q=[c[j]+w[j]/h*r/math.sin(A/2) for j in(0,1)];a0=math.atan2(p0[1]-q[1],p0[0]-q[0]);tn=(math.pi-A)*side
        k=[(q[0]+r*math.cos(a0+tn*k/12),q[1]+r*math.sin(a0+tn*k/12)) for k in range(13)];pc+=[(0,[o[-1],k[0]]),(1,k)];o+=k
    return o+[p[-1]],pc+[(0,[o[-1],p[-1]])]
def trim(p,a,b):       # shorten a line at its start and end
    T=L(p);s=0;o=[at(p,a)[:2]]
    for x,y in zip(p,p[1:]):
        s+=d(x,y)
        if a+1e-6<s<T-b-1e-6:o.append(y)
    return o+[at(p,T-b)[:2]]
def near(p,z):
    b=(9,z,(1,0))
    for a,c in zip(p,p[1:]):
        l=d(a,c)
        if l<1e-9:continue
        t=max(0,min(1,((z[0]-a[0])*(c[0]-a[0])+(z[1]-a[1])*(c[1]-a[1]))/l/l));q=(a[0]+t*(c[0]-a[0]),a[1]+t*(c[1]-a[1]));e=d(q,z)
        if e<b[0]:b=(e,q,((c[0]-a[0])/l,(c[1]-a[1])/l))
    return b
def at(p,s):
    for a,b in zip(p,p[1:]):
        l=d(a,b)
        if s<=l and l:return(a[0]+s/l*(b[0]-a[0]),a[1]+s/l*(b[1]-a[1]),(b[0]-a[0])/l,(b[1]-a[1])/l)
        s-=l
    return(*p[-1],(p[-1][0]-p[-2][0])/d(p[-1],p[-2]),(p[-1][1]-p[-2][1])/d(p[-1],p[-2]))
# lines that stop just short of a street they would otherwise cross in their last few metres: (route, last stop) -> how much
TRIM={('30','CIV'):1.5,('CityLink','KRD'):.8,('25','CIV'):1.1,('18','BRI'):1,('27','BRI'):.9,('70','BRI'):.9,('76','BRI'):.3,('22','VIA'):.5,('24','VIA'):.5,('64','NMK'):1.9,('OuterLink','NMK'):1.4,
('18','NLY'):.7,('22','NLY'):.7,('67','NLY'):.7,('68','NLY'):.8,('20','STL'):1,('64','STL'):1.5,('OuterLink','STL'):.8,('30','ONE'):1,('74','ONE'):1,('68','ONE'):.5,('75','GLI'):.9,('TāmakiLink','GLI'):.9,('76','GLI'):.5,('65','GLI'):1,('74','GLI'):.9}
TRIM1={'67B':(.7,1)}   # and for one variant only
NODES={r[0]:r[3].split() for r in R}
paths={};pieces={}
for c,g,s in var:
    segs=[]
    for k,o in s:
        p=P[k] if o>0 else P[k][::-1];off=lane[k][g]*ST*o
        segs+=[(a,b,off) for a,b in zip(p,p[1:])]
    if c=='INN':(a,b,o)=segs[0];mid_=((a[0]+b[0])/2,(a[1]+b[1])/2);segs=[(mid_,b,o)]+segs[1:]+[(a,mid_,o)]      # a closed loop
    raw=offline(segs);dirs=[];offs=[]
    for a,b,f in segs:
        h=round(math.atan2(b[1]-a[1],b[0]-a[0]),4)
        if not dirs or dirs[-1]!=h:dirs.append(h);offs.append(f)
    assert len(raw)==len(offs)+1,(c,len(raw),len(offs))
    p,q=arcs(raw,offs);p=trim(p,*TRIM1[c]) if c in TRIM1 else trim(p,TRIM.get((g,NODES[c][0]),0),TRIM.get((g,NODES[c][-1]),0))
    paths[c]=(g,p);pieces[c]=q
groups=list(dict.fromkeys(r[1] for r in R));lights=[]
# LIGHTS. 1: one grid for the whole board, so lines side by side have their lights in step. 2: one in the middle of a corner.
# 3: never where another route's line crosses. 4: never two of one route closer than SMIN
CLEAR=.5;SMIN=.6
def crossed(g,z,h):
    for c,(q,p) in paths.items():
        if q==g:continue
        e,_,w=near(p,z)
        if e<CLEAR and (abs(w[0]*h[0]+w[1]*h[1])<.93 or e<.36):return True
    return False
# ENDS. Every line finishes on a grid spot, at least ENDC clear of any line crossing it, level with the lines beside it that finish at
# the same place, so its round end always shows whole
ENDC=.68;ENDS=[]
for c,(g,p) in paths.items():
    if c=='INN':continue
    for e in(0,1):
        q=p if e==0 else p[::-1];l=d(q[0],q[1]);u=((q[1][0]-q[0][0])/l,(q[1][1]-q[0][1])/l);f=-1 if u[0]<-.01 or abs(u[0])<.01 and u[1]<0 else 1
        ENDS.append(dict(c=c,g=g,e=e,z=q[0],u=u,f=f,l=l,n=NODES[c][0 if e==0 else -1]))
def spot(E,k):         # the k-th grid spot inwards from the tip
    v=(E['u'][0]*E['f'],E['u'][1]*E['f']);s=(E['z'][0]*v[0]+E['z'][1]*v[1])/PITCH;n=(math.ceil(s-.001)+k) if E['f']>0 else (math.floor(s+.001)-k);t=(n-s)*PITCH*E['f'];return n,t,(E['z'][0]+t*E['u'][0],E['z'][1]+t*E['u'][1])
def clear(E,z):
    for c,(g,p) in paths.items():
        if g==E['g']:continue
        a,q,h=near(p,z);same=abs(h[0]*E['u'][0]+h[1]*E['u'][1])>.93
        if a<ENDC and (not same or a<.415):return False
        if same and a<.47 and min(d(q,p[0]),d(q,p[-1]))>.05 and crossed(g,q,h):return False      # the line beside it must be able to have a light there too
    return True
def cut_():
    for E in ENDS:
        T=L(E['p0']);z=d(E['z'],E['now']);g,p=paths[E['c']];E['t']=z
    for c in {E['c'] for E in ENDS}:
        a={E['e']:E['t'] for E in ENDS if E['c']==c};paths[c]=(paths[c][0],trim(next(E['p0'] for E in ENDS if E['c']==c),a[0],a[1]))
for E in ENDS:E['p0']=paths[E['c']][1];E['k']=0;E['now']=spot(E,0)[2]
cut_()
for _ in range(4):
    for E in ENDS:
        while not clear(E,spot(E,E['k'])[2]):
            E['k']+=1
            if spot(E,E['k'])[1]>E['l']:print('no room to finish',E['c'],E['n']);E['k']-=1;break
    for E in ENDS:     # level with its neighbours
        for F in ENDS:
            if E is F or E['n']!=F['n'] or abs(E['u'][0]*F['u'][0]+E['u'][1]*F['u'][1]-1)>.01:continue
            w=(F['z'][0]-E['z'][0],F['z'][1]-E['z'][1])
            if abs(w[0]*E['u'][1]-w[1]*E['u'][0])<1.3:
                while (spot(E,E['k'])[0]-spot(F,F['k'])[0])*E['f']<0:E['k']+=1
    for E in ENDS:E['now']=spot(E,E['k'])[2]
    cut_()
CAPS=[]
for E in ENDS:
    if any(q==E['g'] and c!=E['c'] and near(p,E['now'])[0]<.1 and min(d(E['now'],p[0]),d(E['now'],p[-1]))>.05 for c,(q,p) in paths.items()):continue   # another branch of the same route carries on
    if not any(k[0]==groups.index(E['g']) and d(k[1:],E['now'])<.05 for k in CAPS):CAPS.append([groups.index(E['g']),round(E['now'][0],3),round(E['now'][1],3)])
isend=lambda w:any(k[0]==groups.index(w[1]) and d(k[1:],w[0])<.02 for k in CAPS)
dots=[]                                                # [spot, route, service, corner?, heading]
for g in groups:
    for c,(q,p) in paths.items():
        if q!=g:continue
        for corner,k in pieces[c]:
            cand=[]
            if corner:
                if L(k)>.5:cand.append(k[6])
            else:
                a,b=k;l=d(a,b)
                if l<.05:continue
                u=((b[0]-a[0])/l,(b[1]-a[1])/l);f=-1 if u[0]<-.01 or abs(u[0])<.01 and u[1]<0 else 1;v=(u[0]*f,u[1]*f);lo,hi=sorted((a[0]*v[0]+a[1]*v[1],b[0]*v[0]+b[1]*v[1]))
                for n in range(math.ceil((lo-.001)/PITCH),math.floor((hi+.001)/PITCH)+1):
                    t=(n*PITCH-lo)/l if f>0 else (hi-n*PITCH)/l;cand.append((a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])))
            for z in cand:
                e,_,h=near(p,z)
                if e>.02 or crossed(g,z,h) or any(w[1]==g and w[3]==corner and d(z,w[0])<.05 for w in dots):continue
                dots.append([z,g,c,corner,h])
for E in ENDS:           # an end always has its light
    g,p=paths[E['c']]
    if [groups.index(g),round(E['now'][0],3),round(E['now'][1],3)] in CAPS and not any(w[1]==g and d(w[0],E['now'])<.02 for w in dots):dots.append([E['now'],g,E['c'],0,near(p,E['now'])[2]])
def beside(w):         # the lines running alongside this spot
    o=[]
    for q in groups:
        if q==w[1]:continue
        for c,(g,p) in paths.items():
            if g!=q:continue
            e,s,h=near(p,w[0])
            if e<.47 and abs(h[0]*w[4][0]+h[1]*w[4][1])>.93 and abs((s[0]-w[0][0])*w[4][0]+(s[1]-w[0][1])*w[4][1])<.08:o.append(q);break
    return o
def rows(D):           # 5: on a shared street a row has a light on every line, or on none
    while True:
        keep=[w for w in D if all(any(v[1]==q and d(v[0],w[0])<.5 and abs((v[0][0]-w[0][0])*w[4][0]+(v[0][1]-w[0][1])*w[4][1])<.12 for v in D) for q in w[5]) or isend(w)]
        if len(keep)==len(D):return D
        D=keep
for w in dots:w.append(beside(w))
S=rows(sorted([w for w in dots if not w[3]],key=lambda w:not isend(w)))
S=rows([w for i,w in enumerate(S) if not any(v[1]==w[1] and d(v[0],w[0])<SMIN for v in S[:i])])
# 6: a corner gets one only with nearly a full step of room on both sides, for every line going round it
C=rows([w for w in dots if w[3] and not any(v[1]==w[1] and d(v[0],w[0])<.7 for v in S)])
C=rows([w for i,w in enumerate(C) if not any(v[1]==w[1] and d(v[0],w[0])<.7 for v in C[:i])])
for z,g,c,_,h,_ in S+C:
    best=None                                          # which street, and how far along it
    for v_,h_,s in var:
        if v_!=c:continue
        for k,o in s:
            pk=P[k];sk=offline([(x,y,lane[k][g]*ST) for x,y in zip(pk,pk[1:])]);e2=near(sk,z)[0]
            if best is None or e2<best[0]-1e-6:
                q3=near(pk,z)[1];s3=0
                for x,y in zip(pk,pk[1:]):
                    if abs(d(x,q3)+d(q3,y)-d(x,y))<1e-6:s3+=d(x,q3);break
                    s3+=d(x,y)
                best=(e2,k,o,s3/L(pk))
    _,k,o,f=best;lights.append([round(z[0],3),round(z[1],3),groups.index(g),KI[k],round(f,3),round(h[0]*o,3),round(h[1]*o,3)])
for c,(g,p) in paths.items():                          # the longest stretch without a light
    s=sorted(next((sum(d(a,b) for a,b in zip(p[:i+1],p[1:i+1]))+d(p[i],l[:2]) for i in range(len(p)-1) if abs(d(p[i],l[:2])+d(l[:2],p[i+1])-d(p[i],p[i+1]))<.004),0) for l in lights if l[2]==groups.index(g) and near(p,l[:2])[0]<.02)
    m_=max(y-x for x,y in zip(s,s[1:]));print(c,'longest gap',round(m_,1),end='; ')
print()
# names: the clearest of the spots around each place
samp=[]
for c,(g,p) in paths.items():
    T=L(p);samp+=[at(p,i*.2)[:2] for i in range(int(T/.2)+1)]
samp+=[(k[1]+x,k[2]+y) for k in CAPS for x in(-.3,0,.3) for y in(-.3,0,.3)]
NAMES=[('WYN','Wynyard Quarter'),('BRI','Britomart'),('TLP','Three Lamps'),('HBY','Herne Bay'),('WMR','Westmere'),('PCB','Pt Chevalier Beach'),('PTC','Pt Chevalier'),('WSP','Zoo'),('GLY','Grey Lynn'),('KRD','K Rd'),('CIV','Civic'),('UNI','University'),('PRN','Parnell'),('HOS','Hospital'),('NMK','Newmarket'),('MEV','Mt Eden'),('KGL','Kingsland'),('STL','St Lukes'),('MTA','Mt Albert'),('AVO','Avondale'),('RSB','Rosebank'),('NLY','New Lynn'),('BHB','Blockhouse Bay'),('NWB','New Windsor'),('OWA','Ōwairaka'),('BSA','Sandringham'),('BDO','Balmoral'),('BMK','Epsom'),('GRL','Greenlane'),('DMA','Mt Roskill'),('TKG','Three Kings'),('ROY','Royal Oak'),('ONE','Onehunga'),('HBO','Hillsborough'),('WKW','Waikowhai'),('LYN','Lynfield'),('RMG','Remuera'),('MDB','Meadowbank'),('GLI','Glen Innes'),('OKB','Ōkahu Bay'),('MIS','Mission Bay'),('SHE','St Heliers'),('EAS','Eastridge'),('GLD','Glendowie'),('ELL','Ellerslie'),('PAN','Panmure'),('SYL','Sylvia Park'),('PEN','Penrose'),('OTA','Ōtāhuhu')]
Z=.8;boxes=[];lab=[]
def place(k,t,z,w):
    x,y=N[k]['x'],N[k]['y'];best=None
    for dx,dy,an in [(0,-1,'middle'),(0,1,'middle'),(1,0,'start'),(-1,0,'end'),(1,-1,'start'),(-1,-1,'end'),(1,1,'start'),(-1,1,'end')]:
        for r in [.4+.15*i for i in range(20)]:
            for sl in ((0,) if an!='middle' else (0,.8,-.8,1.6,-1.6)):
                X=x+dx*r+sl;Y=y+dy*(r+z*.36);x0=X if an=='start' else X-w if an=='end' else X-w/2;b=(x0-.16,Y-z*.5,x0+w+.16,Y+z*.5)
                hit=sum(b[0]-.22<q[0]<b[2]+.22 and b[1]-.12<q[1]<b[3]+.12 for q in samp);ov=sum(not(b[2]<c[0] or b[0]>c[2] or b[3]<c[1] or b[1]>c[3]) for c in boxes)
                s=hit*6+ov*300+r*9+abs(sl)*3+(0 if an=='middle' or dy==0 else .6)
                if best is None or s<best[0]:best=(s,X,Y+z*.35,an,b,hit)
    return best
order=sorted(NAMES,key=lambda n:-len([1 for q in samp if d(q,(N[n[0]]['x'],N[n[0]]['y']))<2.5]))
for k,t in order:
    s,X,Y,an,b,hit=place(k,t,Z,len(t)*Z*.545);boxes.append(b);lab.append([k,t,round(X,2),round(Y,2),an])
    if hit:print('name on a line:',t,hit)
# route numbers: past the ends of the line, then on clear stretches (the lights under a number are left out)
SP={c:[at(p,i*.2)[:2] for i in range(int(L(p)/.2)+1)] for c,(g,p) in paths.items()}
SH={'CityLink':'City','InnerLink':'Inner','OuterLink':'Outer','TāmakiLink':'Tāmaki'};B=.72;tags=[]
free=lambda b:all(b[2]<c[0] or b[0]>c[2] or b[3]<c[1] or b[1]>c[3] for c in boxes)
for g in groups:
    t=SH.get(g,g);w=len(t)*B*.62+.44;h=B*1.36;mine=[]
    ends=[]
    for c,(q,p) in paths.items():
        if q==g and c!='INN':
            for a,b in((p[0],p[1]),(p[-1],p[-2])):
                if not any(d(a,e[0])<1 for e in ends):ends.append((a,b))
    cand=[];oth=[(k[1]+x,k[2]+y) for k in CAPS for x in(-.2,0,.2) for y in(-.2,0,.2) for _ in range(9)]+[q for c2,(q2,p2) in paths.items() if q2!=g for q in SP[c2]]
    for c,(q,p) in paths.items():
        if q!=g:continue
        T=L(p)
        for i in range(8,int(T/.25)-8):
            x0,y0,hx,hy=at(p,i*.25)
            if min(hx*q[2]+hy*q[3] for q in(at(p,max(0,i*.25-1)),at(p,min(T,i*.25+1))))<.99:continue     # never over a corner, it would look like the line stops
            for side in (0,1,-1):          # on the line, or beside it and touching it
                k=side*(abs(hy)*w/2+abs(hx)*h/2);x,y=x0-hy*k,y0+hx*k;b=(x-w/2,y-h/2,x+w/2,y+h/2)
                n=sum(b[0]-.14<z[0]<b[2]+.14 and b[1]-.14<z[1]<b[3]+.14 for z in oth);cand.append((n+(2.5 if side else 0),0,x,y,b))
    want=2 if min(L(p) for q,p in paths.values() if q==g)<26 else 3
    for _ in range(want):
        c=[z for z in cand if free(z[4]) and all(d(z[2:4],m)>7 for m in mine)]
        if not c:break
        ctr=lambda z:min([d(z[2:4],m) for m in mine] or [12]);z=min(c,key=lambda z:(z[0]-min(ctr(z),14)*.12));
        if z[0]>6 and mine:break
        mine.append(z[2:4]);boxes.append((z[4][0]-.2,z[4][1]-.2,z[4][2]+.2,z[4][3]+.2));tags.append([groups.index(g),t,round(z[2],2),round(z[3],2),round(w,2),round(h,2),z[0]])
over=[(t[1],t[6]) for t in tags if t[6]>2.5];print('numbers touching another line:',over)
n0=len(lights);lights=[l for l in lights if not any(t[0]==l[2] and abs(l[0]-t[2])<t[4]/2+.22 and abs(l[1]-t[3])<t[5]/2+.22 for t in tags)]
have={(l[2],l[3]) for l in lights};need={(groups.index(g),KI[k]) for c,g,s in var for k,_ in s};print('streets that lost their light:',[(groups[a],keys[b]) for a,b in need-have])
mind=min(d(a[:2],b[:2]) for i,a in enumerate(lights) for b in lights[:i]);print('lights',len(lights),'under numbers',n0-len(lights),'closest',round(mind,2))
NJ='../../busboard/network.js';old=json.loads(re.search(r'BUS_BOARD=(.*);\s*$',open(NJ).read(),re.S)[1]);T={r['c']:r['t'] for r in old['V']}   # the timetable estimate is kept as it is
pc=lambda p:'M'+'L'.join(f'{round(x,3):g} {round(y,3):g}' for x,y in p)
V=[]
for r in R:
    s=[]
    for a,b in zip(r[3].split(),r[3].split()[1:]):
        k,o=edge(a,b);g=real(k,r[0]);s.append([KI[k],o,[[round(x),round(y)] for x,y in(g if o>0 else g[::-1])]])
    q=r[3].split();V.append(dict(c=r[0],g=groups.index(r[1]),to=[q[-1],q[0]],s=s,t=T[r[0]]))
xs=[q[0] for _,p in paths.values() for q in p];ys=[q[1] for _,p in paths.values() for q in p];print('extent',min(xs),max(xs),min(ys),max(ys))
D=json.dumps(dict(G=[[g,COL[g]] for g in groups],P=[[groups.index(g),pc(p)] for g,p in paths.values()],V=V,L=lights,B=[t[:6] for t in tags],T=CAPS,N=[[n[1],n[2],n[3],n[4],*[round(z) for z in m(N[n[0]]['p'])],n[0]] for n in lab]),separators=(',',':'),ensure_ascii=False)
open(NJ,'w').write("/* Lines, lights and timetable estimate, worked out by tools/busboard/build.py from Auckland Transport's route lines (April 2025) and timetables. G routes, P lines, T their ends, V services, L lights, B route numbers, N places */\nconst BUS_BOARD="+D+';\n');print('kB',len(D)//1000)
