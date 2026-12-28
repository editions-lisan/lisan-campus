import numpy as np,soundfile as sf,subprocess,json,sys,os
C=json.load(open('cues.json')); SR=44100; T=C['T']; N=int(T*SR); g=C.get
vo,_=sf.read('voix_v3.wav'); vo=np.pad(vo,(0,max(0,N-len(vo))))[:N]; sf.write('/tmp/vo.wav',vo,SR)
subprocess.run("ffmpeg -y -v error -i /tmp/vo.wav -af \"highpass=f=75,equalizer=f=220:t=q:w=1:g=1.2,equalizer=f=3200:t=q:w=1.2:g=2,acompressor=threshold=-20dB:ratio=2.4:attack=8:release=140:makeup=3,aecho=0.9:0.5:23|41:0.07|0.05\" -ar 44100 /tmp/vo2.wav",shell=True,check=True)
vo,_=sf.read('/tmp/vo2.wav'); vo=vo if vo.ndim==1 else vo[:,0]; vo=np.pad(vo,(0,max(0,N-len(vo))))[:N]
# voix arabe de l'Oustaz, si elle est là : arabe/bayt.wav (بيتنا بيتك), arabe/bab.wav (باب)
AR={'bayt':g('phrase')}; ar=np.zeros(N)
# léger écho de pièce pour poser la voix dans le lieu
subprocess.run('ffmpeg -y -v error -i arabe/voix_ar.wav -af "highpass=f=80,equalizer=f=3200:t=q:w=1.2:g=1.5,aecho=0.9:0.6:43|79:0.12|0.07" -ar 44100 -ac 1 /tmp/ar.wav',shell=True,check=True); x,_=sf.read('/tmp/ar.wav'); ar[:min(N,len(x))]=x[:N]
subprocess.run(['./music',str(T),str(C['dune']),str(C['espace']-.3),str(C['mill']),str(C['fin']+2.2),'/tmp/m.f32'],check=True)
m=np.fromfile('/tmp/m.f32',np.float32).reshape(-1,2)[:N].astype(float); m=np.pad(m,((0,N-len(m)),(0,0)))
rms=lambda x:np.sqrt((x**2).mean()); act=np.abs(vo)>.02; m*=.075/rms(m); vo*=.135/rms(vo[act])
if ar.any(): a=np.abs(ar)>.02; ar*=.142/rms(ar[a]); vo=vo+ar
k=int(.25*SR); e=np.convolve((np.abs(vo)>.015).astype(float),np.ones(k)/k,'same'); e=np.convolve(np.minimum(1,e*3),np.ones(k)/k,'same')
rng=np.random.default_rng(3); fx=np.zeros((N,2)); tt=lambda d:np.arange(int(d*SR))/SR
from scipy.signal import lfilter
def put(x,t,a,p=0):
    i=int(t*SR); x=x[:max(0,N-i)]; fx[i:i+len(x),0]+=x*a*np.sqrt(.5*(1-p)); fx[i:i+len(x),1]+=x*a*np.sqrt(.5*(1+p))
lp=lambda x,a:lfilter([a],[1,a-1],x)
def bell(f,d): q=tt(d); return sum(np.sin(2*np.pi*f*r*q)*np.exp(-q*k)*a for r,k,a in((1,2.2,1),(2.01,3.6,.5),(3.02,5.5,.28),(5.4,9,.12)))*np.minimum(1,q*300)
hz=lambda n:440*2**((n-69)/12)
from scipy.signal import butter,sosfilt
def bp(x,lo,hi): return sosfilt(butter(2,[lo,hi],'band',fs=SR,output='sos'),x)
def env(q,d,a=.15,r=.3): return np.clip(q/a,0,1)*np.clip((d-q)/r,0,1)
# sucre : pluie de petits cristaux sur le bois
d=2.5; q=tt(d); x=np.zeros(len(q)); 
for t0 in rng.uniform(0,d-.05,1500): i0=int(t0*SR); n0=min(220,len(x)-i0); x[i0:i0+n0]+=rng.uniform(.3,1)*np.exp(-np.arange(n0)/rng.uniform(12,40))*rng.normal(size=n0)
put(bp(x,2200,12000)*env(q,d,.25,.7),C['sucre0']-.35,.11,.15)
# vapeur : souffle doux ; coton : froissement ; enseigne : pinceau
q=tt(2.6); put(bp(rng.normal(size=len(q)),500,2600)*np.sin(np.pi*q/2.6)**2,C['cafe0']-.2,.020,-.1)
q=tt(1.3); put(bp(rng.normal(size=len(q)),900,4200)*np.sin(np.pi*q/1.3)**2*(.6+.4*np.sin(2*np.pi*3.1*q)),C['coton0']-.1,.026,.1)
q=tt(1.0); put(bp(rng.normal(size=len(q)),1500,7000)*np.sin(np.pi*q/1.0)**.8*(.6+.4*np.sin(2*np.pi*5*q)),C['magasin0'],.024,-.1)
# vent du désert
d=C['secret']-C['dune']+.6; q=tt(d); n=rng.normal(size=len(q)); lfo=lp(rng.normal(size=len(q)),.00006); lfo=lfo/abs(lfo).max(); g0=np.exp(-((q-(C['souffle']-C['dune']+1.4))/1.1)**2)
w=bp(n,180,700)*(.5+.5*lfo)*.6+bp(n,600,1700)*g0*.9; put(w*env(q,d,1.0,1.0),C['dune']-.6,.085); put(bp(rng.normal(size=len(q)),2500,9000)*g0*env(q,d),C['dune']-.6,.035,.3)
# lettres suspendues et famille de mots
for k,(n_,c) in enumerate(((69,'kaf'),(74,'ta'),(77,'ba'))): put(bell(hz(n_),2.8),C[c]-.05,.05,.5-k*.5)
for ns,c in(((74,77,81),'livre'),((72,76,79),'ecrivain'),((74,78,81,86),'biblio')):
    for j,n_ in enumerate(ns): put(bell(hz(n_),1.9),C[c]-.05+j*.07,.032,(j-1)*.3)
for j in range(9): put(bell(hz([62,69,74,78,81][j%5]+(12 if j>4 else 0)),1.8),C['monde']+j*.13,.022,.6-(j%4)*.4)
for n_,t in((74,C['niveaux']),(81,C['lecons'])): put(bell(hz(n_),1.0),t+.1,.026)
for j,n_ in enumerate((69,74,78,81)): put(bell(hz(n_),2.4),C['phrase']+j*.14,.024)
def souffle(t,d=1.7,a=.13):
    q=tt(d); x=rng.normal(size=len(q)); put((bp(x,200,900)+bp(x,900,5000)*(q/d)**2*.6)*(q/d)**2.4,t-d,a)
souffle(C['fin'])
for j,n_ in enumerate((62,69,74,78,81)): put(bell(hz(n_),3),C['fin']+.1+j*.06,.045,(j-2)*.25)
q=tt(1.4); x=np.sin(2*np.pi*(95+35*np.sin(2*np.pi*2.1*q))*q)*np.sin(np.pi*q/1.4)**2; put(x,C['entre'],.014,.2)
mix=vo[:,None]*np.sqrt(.5)*1.35+m*(1-.52*e)[:,None]+fx; mix*=np.clip((T-np.arange(N)/SR)/.8,0,1)[:,None]
sf.write('/tmp/mix.wav',mix/max(1,abs(mix).max()/.95),SR)
subprocess.run('ffmpeg -y -v error -i /tmp/mix.wav -af "loudnorm=I=-15:TP=-1.5:LRA=9,alimiter=limit=0.84:level=false" -ar 48000 son3.wav',shell=True,check=True)
a=m*(1-.52*e)[:,None]; print('voix/musique dB',round(20*np.log10(rms(vo[act])/rms(a[act])),1),T)
