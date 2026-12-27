import numpy as np,soundfile as sf,subprocess,json,sys,os
C=json.load(open('cues.json')); SR=44100; T=C['T']; N=int(T*SR); g=C.get
vo,_=sf.read('voix.wav'); vo=np.pad(vo,(0,max(0,N-len(vo))))[:N]; sf.write('/tmp/vo.wav',vo,SR)
subprocess.run("ffmpeg -y -v error -i /tmp/vo.wav -af \"highpass=f=75,equalizer=f=220:t=q:w=1:g=1.2,equalizer=f=3200:t=q:w=1.2:g=2,acompressor=threshold=-20dB:ratio=2.4:attack=8:release=140:makeup=3,aecho=0.9:0.5:23|41:0.07|0.05\" -ar 44100 /tmp/vo2.wav",shell=True,check=True)
vo,_=sf.read('/tmp/vo2.wav'); vo=vo if vo.ndim==1 else vo[:,0]; vo=np.pad(vo,(0,max(0,N-len(vo))))[:N]
# voix arabe de l'Oustaz, si elle est là : arabe/bayt.wav (بيتنا بيتك), arabe/bab.wav (باب)
AR={'bayt':g('ar'),'bab':C['porte1']-.75}; ar=np.zeros(N)
for k,t in AR.items():
    if os.path.exists(f'arabe/{k}.wav'):
        x,r=sf.read(f'arabe/{k}.wav'); assert r==SR; x=x if x.ndim==1 else x[:,0]; i=int(t*SR); ar[i:i+len(x)]+=x
subprocess.run(['./music',str(T),str(C['reveal']),str(C['ensuite']-.3),str(C['mill']),str(C['fin']+2),'/tmp/m.f32'],check=True)
m=np.fromfile('/tmp/m.f32',np.float32).reshape(-1,2)[:N].astype(float); m=np.pad(m,((0,N-len(m)),(0,0)))
rms=lambda x:np.sqrt((x**2).mean()); act=np.abs(vo)>.02; m*=.075/rms(m); vo*=.135/rms(vo[act])
if ar.any(): a=np.abs(ar)>.02; ar*=.14/rms(ar[a]); vo=vo+ar
k=int(.25*SR); e=np.convolve((np.abs(vo)>.015).astype(float),np.ones(k)/k,'same'); e=np.convolve(np.minimum(1,e*3),np.ones(k)/k,'same')
rng=np.random.default_rng(3); fx=np.zeros((N,2)); tt=lambda d:np.arange(int(d*SR))/SR
from scipy.signal import lfilter
def put(x,t,a,p=0):
    i=int(t*SR); x=x[:max(0,N-i)]; fx[i:i+len(x),0]+=x*a*np.sqrt(.5*(1-p)); fx[i:i+len(x),1]+=x*a*np.sqrt(.5*(1+p))
lp=lambda x,a:lfilter([a],[1,a-1],x)
def bell(f,d): q=tt(d); return sum(np.sin(2*np.pi*f*r*q)*np.exp(-q*k)*a for r,k,a in((1,2.2,1),(2.01,3.6,.5),(3.02,5.5,.28),(5.4,9,.12)))*np.minimum(1,q*300)
hz=lambda n:440*2**((n-69)/12)
# sucre dans le café : petite chute et tintement de verre
q=tt(.35); x=np.sin(2*np.pi*(420+900*q)*q)*np.exp(-q*22); put(x,C['sucre1']+.45,.05,.1); put(bell(2350,.9),C['sucre1']+.75,.02,.2)
# calame sur le papier
d=C['lettre']-C['trait2']-.1; q=tt(d); x=rng.normal(size=len(q)); x=x-lp(x,.3); put(x*np.sin(np.pi*q/d)**.6*(.65+.35*np.sin(2*np.pi*11*q)),C['trait2']+.1,.014,.1)
def souffle(t):
    q=tt(1.6); x=rng.normal(size=len(q)); y=np.zeros_like(x); s=0
    for i in range(len(x)): a=.01+.28*(q[i]/1.6)**3; s+=a*(x[i]-s); y[i]=s
    put(y/abs(y).max()*(q/1.6)**2.2,t-1.6,.15)
souffle(C['reveal']); souffle(C['fin'])
for t,o in((C['reveal'],0),(C['fin']+.3,0)):
    for j,n in enumerate((62,69,74,78,81)): put(bell(hz(n),2.6),t+j*.05,.045,(j-2)*.25)
for j in range(28): put(bell(hz([62,65,67,69,74][j%5]+12*(j//10)),.35),C['v28']-.1+j*.052,.011,.6-(j%4)*.4)
for j,n in enumerate((74,77,81)): put(bell(hz(n),1.2),C['porte1']-.4+j*.07,.032)
for n,t in((74,C['niveaux']),(81,C['lecons'])): put(bell(hz(n),1.0),t+.1,.028)
for j,n in enumerate((69,74,78)): put(bell(hz(n),2),C['ar']+j*.12,.022)
q=tt(1.5); x=np.sin(2*np.pi*(95+35*np.sin(2*np.pi*2.1*q))*q)*np.sin(np.pi*q/1.5)**2; put(x*(.6+.4*lp(rng.normal(size=len(q)),.1)),C['porte2']-.1,.02,.2)
mix=vo[:,None]*np.sqrt(.5)*1.35+m*(1-.52*e)[:,None]+fx; mix*=np.clip((T-np.arange(N)/SR)/.8,0,1)[:,None]
sf.write('/tmp/mix.wav',mix/max(1,abs(mix).max()/.95),SR)
subprocess.run('ffmpeg -y -v error -i /tmp/mix.wav -af "loudnorm=I=-15:TP=-1.5:LRA=9,alimiter=limit=0.84:level=false" -ar 48000 son.wav',shell=True,check=True)
a=m*(1-.52*e)[:,None]; print('voix/musique dB',round(20*np.log10(rms(vo[act])/rms(a[act])),1),T)
