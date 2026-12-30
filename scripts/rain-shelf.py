"""What the cube shelf does to the iPad's sound: the air itself, simulated (3D finite differences, 11 mm cells, good to about 3 kHz), with the
shelf and without it, and the difference taken. iPad Pro 12.9 on its edge in a 33 x 33 x 38 cm cube, speakers in its two short edges facing the side walls."""
import numpy as np,sys
c=343.;dx=.011;dt=dx/c/np.sqrt(3)*.999;lam2=(c*dt/dx)**2
def sim(shelf,ipz,off,T=.045,soft=0.0):
    X,Y,Z=int(1.0/dx),int(.95/dx),int(1.15/dx);air=np.ones((X,Y,Z),bool);w=int(round(.33/dx));d=int(round(.38/dx));x0=(X-w)//2;y0=int(.28/dx);z0=int(.12/dx);t=2
    if shelf:
        air[x0-t:x0+w+t,y0-t:y0+w+t,z0-t:z0+d]=False;air[x0:x0+w,y0:y0+w,z0:z0+d]=True
        air[:, :,z0+d-1:z0+d]&=True
    iw,ih=int(round(.28/dx)),int(round(.215/dx));ix=x0+(w-iw)//2+off;iz=z0+d-1-int(round(ipz/dx))
    air[ix:ix+iw,y0+1:y0+1+ih,iz:iz+2]=False
    S=[(ix-1,y0+1+int(h/dx),iz) for h in(.05,.165)]+[(ix+iw,y0+1+int(h/dx),iz) for h in(.05,.165)]
    A=air.astype(np.float32);K=np.zeros_like(A)
    def nb(q):
        o=np.zeros_like(q);o[1:]+=q[:-1];o[:-1]+=q[1:];o[:,1:]+=q[:,:-1];o[:,:-1]+=q[:,1:];o[:,:,1:]+=q[:,:,:-1];o[:,:,:-1]+=q[:,:,1:];return o
    K=nb(A);edge=np.zeros_like(A)
    for ax in range(3):
        for e in(0,-1):
            s=[slice(None)]*3;s[ax]=e;edge[tuple(s)]+=1
    lam=np.sqrt(lam2);wall=(6-edge-K)*A                                  # hard faces touching each cell: board soaks up about 6% (soft=1: a bed throw's worth)
    beta=(edge*1.0+wall*(.016+.25*soft))*A*lam/2;K=K                     # outer faces let sound leave
    p=np.zeros_like(A);q=np.zeros_like(A);n=int(T/dt);fs=1/dt
    src=np.zeros(n);k=np.arange(n);t0=40;src=np.exp(-((k-t0)/9.)**2)*-(k-t0)/9.;rec=[]
    R=[(X//2+rx,y0+w//2+ry,Z-6) for rx in(-18,0,18) for ry in(-8,12)]
    den=1/(1+beta);a1=(2-lam2*K)*den;a2=(1-beta)*den;l=(lam2*den).astype(np.float32)
    for i in range(n):
        r=a1*p+l*nb(p*A)-a2*q;r*=A
        for s in S:r[s]+=src[i]*.25
        q,p=p,r.astype(np.float32);rec.append([p[g] for g in R])
    rec=np.array(rec);f=np.fft.rfftfreq(16384,dt);H=np.abs(np.fft.rfft(rec*np.hanning(2*n)[n:,None],16384,axis=0));return f,H
f0=np.array([125,160,200,250,315,400,500,630,800,1000,1250,1600,2000,2500,3150])
def band(f,H):return np.array([10*np.log10((H[(f>x*2**(-1/6))&(f<x*2**(1/6))]**2).mean()) for x in f0])
if __name__=='__main__':
    out=[]
    for ipz,off in((.04,0),(.09,1),(.15,-1)):
        a=band(*sim(1,ipz,off))-band(*sim(0,ipz,off));out.append(a);print(ipz,' '.join('%+5.1f'%v for v in a),flush=True)
    m=np.mean(out,0);print('Hz  ',' '.join('%5d'%x for x in f0));print('mean',' '.join('%+5.1f'%v for v in m));np.savez('shelf.npz',f=f0,m=m,all=np.array(out))
    b=band(*sim(1,.09,0,soft=1))-band(*sim(0,.09,0));print('with a folded towel lining the cube',' '.join('%+5.1f'%v for v in b))
