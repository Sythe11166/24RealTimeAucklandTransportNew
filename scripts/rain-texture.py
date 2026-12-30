"""Does it read as rain? The ear tells textures apart by simple statistics of the loudness contour in each hearing band (McDermott & Simoncelli 2011):
how uneven it is (variation, skew), and how much neighbouring bands move together. Measured on 40 s, against the real recording and plain noise."""
import numpy as np,sys
from scipy.signal import hilbert,butter,sosfiltfilt,decimate
from numpy.fft import rfft,irfft,rfftfreq
sr=44100
C=[300,450,650,950,1350,1900,2700,3800,5400]
def stats(m):
    m=m[:40*sr];E=[]
    for c in C:
        s=butter(2,[c/2**.17,c*2**.17],'band',fs=sr,output='sos');e=np.abs(hilbert(sosfiltfilt(s,m)))**.3
        n=110;e=e[:len(e)//n*n].reshape(-1,n).mean(1);E.append(e)                 # 400 a second
    E=np.array(E);mu=E.mean(1);cv=E.std(1)/mu;sk=((E-mu[:,None])**3).mean(1)/E.std(1)**3
    cc=np.corrcoef(E);nb=np.array([cc[i,i+1] for i in range(len(C)-1)]);far=np.array([cc[i,i+3] for i in range(len(C)-3)]);return cv,sk,nb,far
def load(n):return np.fromfile(n+'.raw',np.float32).reshape(-1,2).mean(1).astype(float)
if __name__=='__main__':
    N={n:stats(load(n)) for n in sys.argv[1:]}
    r=np.random.default_rng(0);w=r.standard_normal(40*sr);N['plain noise']=stats(w);ref=N['window'];sc=[np.abs(a-b).mean() for a,b in zip(ref,N['plain noise'])]
    for n,s in N.items():print('%-12s variation %.3f  skew %+.2f  neighbours %.2f  far bands %+.3f   low/high variation %.3f/%.3f'%(n,s[0].mean(),s[1].mean(),s[2].mean(),s[3].mean(),s[0][:3].mean(),s[0][-3:].mean()))
