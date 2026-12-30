"""Rain made from drops, not from a recording. Every layer is a Poisson shower of tiny impacts (random time, random size), each kind of surface
with its own ring; thousands a second blur into the hush, a few a second stay as drops. That gives real rain's statistics for free: sparse in the
treble, dense in the bass, neighbouring bands moving together (McDermott & Simoncelli 2011). Everything wraps, so the loop has no seam.
Makes settle.m4a and settle-near.m4a (copy to data/rain-*.m4a) and the two candidates that were turned down. See docs/rain-settle.md"""
import numpy as np,sys,subprocess
from numpy.fft import rfft,irfft,rfftfreq
sr=44100
class Sound:
    def __init__(s,sec,seed):s.N=int(sec*sr);s.f=rfftfreq(s.N,1/sr);s.t=np.arange(s.N)/sr;s.r=np.random.default_rng(seed)
    def wander(s,db,pmin=17,pmax=None):                     # slow change made of whole turns per loop
        pmax=pmax or s.N/sr;g=np.zeros(s.N)
        for k in range(max(1,int(s.N/sr/pmax)),int(s.N/sr/pmin)+1):g+=s.r.normal()/k**.5*np.sin(2*np.pi*k*s.t/(s.N/sr)+s.r.uniform(0,6.28))
        return db*g/np.abs(g).max()
    def shower(s,rate,fc,bw,size=3.,lo=0,gate=None):        # impacts per second, ring at fc (Hz) with bandwidth bw (octaves)
        n=s.r.poisson(rate*s.N/sr);T=s.r.integers(0,s.N,n)
        if gate is not None:                                 # more drops when the squall is heavier
            T=T[s.r.random(n)<np.clip(10**(gate[T]/10)/10**(np.abs(gate).max()/10),0,1)]
        a=np.minimum(s.r.pareto(size,len(T))+.3,3.5)*s.r.choice([-1,1],len(T));x=np.zeros(s.N);np.add.at(x,T,a)
        k=np.log2(np.maximum(s.f,20)/fc);H=np.exp(-.5*(k/(bw/2))**2)
        ph=np.exp(1j*0);return irfft(rfft(x)*H*ph,s.N)
def rms(x):return np.sqrt((x**2).mean())
def filt(x,H):return np.stack([irfft(rfft(x[:,c])*H,len(x)) for c in range(x.shape[1])],1)
def field(S,pts,rate,gate_db=1.5,width=1.):                  # a hush: bands of showers shaped to a target spectrum pts {Hz:dB}
    ks=np.array(sorted(pts));v=np.array([pts[k] for k in ks]);out=np.zeros((S.N,2));g0=S.wander(gate_db)
    for fc in 2**np.arange(np.log2(140),np.log2(9500),.5):
        db=np.interp(np.log2(fc),np.log2(ks),v);g=g0*.7+S.wander(gate_db*.6,pmin=9)
        m=S.shower(rate*(fc/1000)**-.35,fc,.75);L=S.shower(rate*(fc/1000)**-.35,fc,.75);R=S.shower(rate*(fc/1000)**-.35,fc,.75)
        w=width*np.clip((np.log2(fc)-8)/3,0,1)               # wide in the treble, together in the bass
        for c,x in((0,L),(1,R)):y=np.sqrt(1-w)*m/rms(m)+np.sqrt(w)*x/rms(x);out[:,c]+=y*10**((db+g)/20)
    return out
def drops(S,rate,lo,hi,dec=(.004,.011),size=3.2,soft=1.,gate=None):      # single soft drops: leaves, sill, wet ground
    n=S.r.poisson(rate*S.N/sr);T=S.r.integers(0,S.N,n);o=np.zeros((S.N,2));L=int(.09*sr);tt=np.arange(L)/sr
    if gate is not None:T=T[S.r.random(len(T))<np.clip(.5+gate[T]/6,.15,1)]
    for t0 in T:
        x=np.zeros(L);f0=np.exp(S.r.uniform(np.log(lo),np.log(hi)))
        for _ in range(4):
            q=f0*S.r.uniform(.7,1.7);x+=np.sin(2*np.pi*q*tt+S.r.uniform(0,6.28))*np.exp(-tt/S.r.uniform(*dec))*S.r.uniform(.3,1)
        x+=S.r.standard_normal(L)*np.exp(-tt/.0025)*.5;x*=1-np.exp(-tt/(.0006*soft));x*=min(S.r.pareto(size)*.5+.25,1.4)
        F=rfftfreq(L,1/sr);x=irfft(rfft(x)/np.sqrt(1+(F/(3800/soft))**4),L)
        p=S.r.uniform(.2,.8);i=(t0+np.arange(L))%S.N;o[i,0]+=x*np.sqrt(1-p);o[i,1]+=x*np.sqrt(p)
    return o
def finish(x,ref=None,over=11.5):
    N=len(x);f=rfftfreq(N,1/sr);hp=1/np.sqrt(1+(150/np.maximum(f,1))**8);x=filt(x,hp)          # no bass into the shelf, the wall or the flatmate
    w=filt(x,(1/np.sqrt(1+(300/np.maximum(f,1))**2))*(1/np.sqrt(1+(f/3500)**2)));x=x*10**((-27-20*np.log10(rms(w)))/20) if ref is None else x*ref
    from scipy.ndimage import minimum_filter1d,uniform_filter1d
    c=rms(x)*10**(over/20);m=np.abs(x).max(1);g=np.minimum(1,c/np.maximum(m,1e-9));k=int(.008*sr);g=uniform_filter1d(minimum_filter1d(g,2*k+1,mode='wrap'),2*k+1,mode='wrap');return x*g[:,None]
PINKER={140:3,250:2,500:0,1000:-3.5,2000:-8,4000:-14,8000:-23,9500:-28}      # after each half octave: soft, about 4 to 5 dB an octave down
def settle():      # two layers of different length, so together they don't repeat for nearly two hours
    A=Sound(71,11);far=field(A,PINKER,2600,1.4)
    B=Sound(59,12);g=B.wander(3,pmin=11);near=field(B,{140:-20,300:-9,600:-2,1200:0,2500:-3,5000:-9,9500:-20},70,2.2)*.34
    d=drops(B,7,420,1500,soft=1.6,gate=g);near=near/rms(near)+d/rms(d)*.62;return far,near
def leaves():
    S=Sound(90,21);g=S.wander(3,pmin=11);b=field(S,{140:0,300:1,700:0,1500:-3,3000:-7,6000:-14,9500:-24},500,2.);d=drops(S,16,350,1100,dec=(.006,.016),soft=2.2,gate=g);return b/rms(b)+d/rms(d)*.7
def distant():
    S=Sound(90,31);b=field(S,{140:4,250:3,500:0,1000:-5,2000:-12,4000:-21,8000:-33,9500:-38},3500,1.2);return b
def measure(x):
    m=x.mean(1);N=len(m);P=np.abs(rfft(m*np.hanning(N)))**2;f=rfftfreq(N,1/sr)
    B=[10*np.log10(P[(f>=c/2**.5)&(f<c*2**.5)].sum()) for c in(250,500,1000,2000,4000,8000)]
    h=int(.125*sr);E=20*np.log10(np.sqrt((m[:N//h*h].reshape(-1,h)**2).mean(1))+1e-9);jump=max(E[i]-np.median(E[max(0,i-32):i]) for i in range(8,len(E)))
    # picked-out ticks 2-5 kHz: 3 ms energy more than 9 dB over the local level
    H=((f>2000)&(f<5000));z=irfft(rfft(m)*H,N);k=int(.003*sr);e=10*np.log10((z[:N//k*k].reshape(-1,k)**2).mean(1)+1e-12);from_=np.convolve(e,np.ones(101)/101,'same');tk=(e>from_+9).sum()/(N/sr)
    return dict(slope='%.1f dB/oct'%np.polyfit(range(5),B[:5],1)[0],swing='%.1f dB'%(np.percentile(E,97)-np.percentile(E,3)),jump='%.1f dB'%jump,ticks='%.1f/s'%tk,crest='%.1f dB'%(20*np.log10(np.abs(x).max()/rms(x))),mono='%.1f dB'%(20*np.log10(rms(x.mean(1))/rms(x))),band_4k_8k='%.0f/%.0f'%(B[4]-B[2],B[5]-B[2]))
def save(x,n,br='112k'):
    x.astype(np.float32).tofile(n+'.raw');subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(sr),'-ac','2','-i',n+'.raw','-c:a','aac','-b:a',br,'-movflags','+faststart',n+'.m4a'],check=True)
if __name__=='__main__':
    far,near=settle();far=finish(far);near=finish(near)*10**(-4.5/20);save(far,'settle');save(near,'settle-near')
    k=np.arange(60*sr);mix=far[k%len(far)]+near[k%len(near)];mix=mix*10**((-27-20*np.log10(rms(filt(mix,(1/np.sqrt(1+(300/np.maximum(rfftfreq(len(mix),1/sr),1))**2))*(1/np.sqrt(1+(rfftfreq(len(mix),1/sr)/3500)**2))))))/20)
    save(mix,'mix_settle');print('settle ',measure(mix))
    for n,fn in(('leaves',leaves),('distant',distant)):y=finish(fn());save(y,n);print(n,measure(y))
