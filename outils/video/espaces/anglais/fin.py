# nouvelle phrase de fin (VoxCPM2, à partir de la voix de synthèse du récit)
import numpy as np,soundfile as sf,json
from scipy.signal import resample_poly
SR=44100; C=json.load(open('cues.json')); v,_=sf.read('v_nar_v1.wav'); X,r=sf.read('/home/claude/vox/o/fre_3.wav')
R=lambda x:np.sqrt((x[abs(x)>abs(x).max()*.12]**2).mean()); old=R(v[int(C['fin1']*SR):int(C['fin1_e']*SR)]); t=C['libre']; v[int((t-.15)*SR):]=0
S=[(.36,1.52,0),(2.20,2.84,.22),(3.24,4.30,.08),(4.68,5.52,.20)]; g=old/R(X[int(.36*r):int(5.5*r)])
for a,b,p in S:
    x=resample_poly(X[int(a*r):int(b*r)],147,160)*g; n,m=int(.015*SR),int(.06*SR); x[:n]*=np.linspace(0,1,n); x[-m:]*=np.linspace(1,0,m); t+=p; i=int(t*SR); v[i:i+len(x)]+=x; t+=len(x)/SR
sf.write('v_nar.wav',v,SR); print('fin',round(t,2),C['T'])
