import numpy as np, subprocess
from numpy.fft import rfft, irfft, rfftfreq
sr=44100
src=np.fromfile('/tmp/loop.raw',np.float32).reshape(-1,2).astype(np.float64)   # the seamless 66 s window recording
N=len(src); f=rfftfreq(N,1/sr); rng=np.random.default_rng(7)
def circ_filter(x,H):   # zero-phase filter applied around the loop, so the loop stays seamless
    return np.stack([irfft(rfft(x[:,c])*H,N) for c in range(x.shape[1])],1)
def hp(fc,o=2):  return 1/np.sqrt(1+(fc/np.maximum(f,1))**(2*o))
def lp(fc,o=2):  return 1/np.sqrt(1+(f/fc)**(2*o))
def shelf(fc,db): g=10**(db/20); return 1+(g-1)/(1+(fc/np.maximum(f,1))**2)
def room_ir(rt60,lpf,n_s=1.2,seed=0):   # small-room reverb: decaying noise, darker over time
    r=np.random.default_rng(seed); n=int(n_s*sr); t=np.arange(n)/sr
    ir=r.standard_normal((n,2))*np.exp(-6.91*t/rt60)[:,None]
    F=rfftfreq(n,1/sr); ir=np.stack([irfft(rfft(ir[:,c])*(1/np.sqrt(1+(F/lpf)**4)),n) for c in range(2)],1)
    ir[:int(.004*sr)]*=np.linspace(0,1,int(.004*sr))[:,None]; return ir/np.sqrt((ir**2).sum())
def circ_conv(x,ir):
    irp=np.zeros((N,2)); irp[:len(ir)]=ir
    return np.stack([irfft(rfft(x[:,c])*rfft(irp[:,c]),N) for c in range(2)],1)
def soften(x,ratio,thr_db,att=.01,rel=.25):   # gentle compressor on transients; envelope computed around the loop
    m=np.abs(x).max(1); pad=int(sr*1.0); m=np.concatenate([m[-pad:],m,m[:pad]])
    a=np.exp(-1/(att*sr)); r_=np.exp(-1/(rel*sr)); env=np.empty_like(m); e=0
    for i in range(0,len(m),32):   # block-wise peak follower (fast enough)
        v=m[i:i+32].max(); c=a if v>e else r_; e=c**32*e+(1-c**32)*v; env[i:i+32]=e
    env=env[pad:-pad]; db=20*np.log10(env+1e-9); med=np.median(db)
    over=np.maximum(0,db-(med+thr_db)); g=10**(-(over*(1-1/ratio))/20)
    k=int(.02*sr); g=np.convolve(np.concatenate([g[-k:],g,g[:k]]),np.ones(k)/k,'same')[k:-k]
    return x*g[:,None]
def gusts(x,depth_db):   # slow swells with whole cycles per loop (stays seamless)
    t=np.arange(N)/N; g=depth_db*(.6*np.sin(2*np.pi*2*t+1.1)+.4*np.sin(2*np.pi*3*t+.3))
    return x*(10**(g/20))[:,None]
def limit(x,over_db=14):   # look-ahead peak limiter: nothing pokes out more than 14 dB above the average (sharp peaks are what wake people)
    from scipy.ndimage import minimum_filter1d,uniform_filter1d
    c=np.sqrt((x**2).mean())*10**(over_db/20); m=np.abs(x).max(1); g=np.minimum(1,c/np.maximum(m,1e-9))
    k=int(.006*sr); g=minimum_filter1d(g,2*k+1,mode='wrap'); g=uniform_filter1d(g,2*k+1,mode='wrap'); return x*g[:,None]
def norm(x,target=-27):
    x=limit(x)   # equal loudness for every option (weighted towards the 300 Hz–3 kHz the ear hears most)
    w=circ_filter(x,hp(300,1)*lp(3500,1)); r=20*np.log10(np.sqrt((w**2).mean())); y=x*10**((target-r)/20)
    pk=np.abs(y).max(); return y*(.7/pk) if pk>.7 else y
def save(x,name):
    x.astype(np.float32).tofile('/tmp/o.raw')
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(sr),'-ac','2','-i','/tmp/o.raw','-c:a','aac','-b:a','128k','-movflags','+faststart','data/'+name],check=True)
    w=circ_filter(x.mean(1,keepdims=True),np.ones_like(f)); S=np.abs(rfft(x.mean(1)))**2
    bands=[(20,120),(120,500),(500,2000),(2000,6000),(6000,20000)]; tot=S.sum()
    crest=20*np.log10(np.abs(x).max()/np.sqrt((x**2).mean()))
    print(name,'crest %.1f dB'%crest,' '.join('%d-%d:%d%%'%(a,b,100*S[(f>=a)&(f<b)].sum()/tot) for a,b in bands))
FLAT=hp(130,3)   # walls pass bass far more than treble: cutting below ~130 Hz keeps it out of your flatmate's room

# 1. Muffled, through the window: glass + wall transmission (treble falls away ~12 dB/octave above ~1 kHz), a small bedroom's reverb, slow wind swells
x=circ_filter(src,FLAT*lp(1000,2)*shelf(250,2.5))
x=.82*x+.18*circ_conv(x,room_ir(.35,2500,seed=1))
x=gusts(soften(x,3,4),1.2); save(norm(x),'rain-muffled.m4a')

# 2. Tin roof: drops drumming on corrugated iron above a ceiling, over the rain outside.
#    Each drop rings the roof's panel modes (inharmonic, 25–70 ms decays); bigger drips fall from the gutter now and then.
roof=np.zeros((N,2)); modes=np.array([410,690,1040,1460,1980,2650,3420])
def drop(t0,amp,fscale,taus,pan):
    L=int(.25*sr); t=np.arange(L)/sr; s=np.zeros(L)
    for fm,tau in zip(modes*fscale*rng.uniform(.93,1.07,len(modes)),taus): s+=rng.uniform(.3,1)*np.sin(2*np.pi*fm*t+rng.uniform(0,6.28))*np.exp(-t/tau)
    s*=np.minimum(1,t/.0008)*amp; idx=(t0+np.arange(L))%N
    roof[idx,0]+=s*np.sqrt(1-pan); roof[idx,1]+=s*np.sqrt(pan)
for _ in range(int(150*N/sr)):          # light, constant patter
    drop(rng.integers(N),rng.pareto(3)*.06+.02,rng.uniform(.85,1.2),rng.uniform(.018,.05,len(modes)),rng.uniform(.15,.85))
for _ in range(int(1.1*N/sr)):          # heavier gutter drips: lower and longer
    drop(rng.integers(N),rng.uniform(.13,.22),rng.uniform(.6,.75),rng.uniform(.06,.12,len(modes)),rng.uniform(.1,.9))
roof=circ_filter(roof,FLAT*lp(2600,2))           # heard through the ceiling
roof=.75*roof+.25*circ_conv(roof,room_ir(.5,3000,seed=2))   # the roof space rings a little
bed=circ_filter(src,FLAT*lp(1300,2))*0.55
x=soften(roof*(np.sqrt((bed**2).mean())/np.sqrt((roof**2).mean()))*1.1+bed,4,3,att=.004); save(norm(x),'rain-roof.m4a')

# 3. Steady sleep rain: the sharpest drops evened right out, tilted towards a soft pink-noise balance (what sleep research favours),
#    slightly wider stereo so it surrounds you rather than coming from one point
x=circ_filter(src,FLAT*lp(2200,1)*shelf(600,-3))
x=soften(x,6,2.5,att=.005,rel=.4)
d=int(.009*sr); x=np.stack([x[:,0]+.25*np.roll(x[:,1],d),x[:,1]+.25*np.roll(x[:,0],-d)],1)
x=.85*x+.15*circ_conv(x,room_ir(.45,2000,seed=3)); save(norm(gusts(x,.6)),'rain-steady.m4a')

# the original, unchanged sound at the same loudness, for comparison
save(norm(circ_filter(src,FLAT)),'rain-window.m4a')
