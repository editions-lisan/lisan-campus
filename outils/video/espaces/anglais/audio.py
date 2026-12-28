# mixage : récit, répliques anglaises, musique highlife, bruitages de BD (tout est fabriqué ici)
import numpy as np,soundfile as sf,subprocess,json
from scipy.signal import butter,sosfilt,lfilter
C=json.load(open('cues.json')); SR=44100; T=C['T']; N=int(T*SR); rms=lambda x:np.sqrt((x**2).mean())
def voc(f,af):
    subprocess.run(['ffmpeg','-y','-v','error','-i',f,'-af',af,'-ar','44100','-ac','1','/tmp/o.wav'],check=True); v,_=sf.read('/tmp/o.wav'); return np.pad(v,(0,max(0,N-len(v))))[:N]
na=voc('v_nar.wav','highpass=f=80,equalizer=f=200:t=q:w=1:g=1,equalizer=f=3400:t=q:w=1.2:g=2.2,acompressor=threshold=-20dB:ratio=2.4:attack=8:release=140:makeup=3,aecho=0.9:0.5:19|33:0.05|0.03')
en=voc('v_en.wav','highpass=f=95,equalizer=f=3000:t=q:w=1.2:g=2,acompressor=threshold=-20dB:ratio=2.6:attack=6:release=120:makeup=3,aecho=0.9:0.6:37|71:0.10|0.06')
na*=.135/rms(na[abs(na)>.02]); en*=.142/rms(en[abs(en)>.02])
subprocess.run(['./music',str(T),str(C['reste']+.75),str(C['autre']-.05),str(C['marcheN']-.1),str(C['matin']-.12),str(C['rep2']-.05),str(C['fin']),'/tmp/m.f32'],check=True)
m=np.fromfile('/tmp/m.f32',np.float32).reshape(-1,2)[:N].astype(float); m=np.pad(m,((0,N-len(m)),(0,0))); m*=.085/rms(m[int(C['marcheN']*SR):int(C['hist']*SR)])
k=int(.22*SR); act=((abs(na)+abs(en))>.015).astype(float); e=np.convolve(act,np.ones(k)/k,'same'); e=np.convolve(np.minimum(1,e*3),np.ones(k)/k,'same')
rng=np.random.default_rng(5); fx=np.zeros((N,2)); tt=lambda d:np.arange(int(d*SR))/SR
def put(x,t,a,p=0):
    i=int(t*SR); 
    if i<0: x=x[-i:]; i=0
    x=x[:max(0,N-i)]; fx[i:i+len(x),0]+=x*a*np.sqrt(.5*(1-p)); fx[i:i+len(x),1]+=x*a*np.sqrt(.5*(1+p))
def bp(x,lo,hi): return sosfilt(butter(2,[lo,hi],'band',fs=SR,output='sos'),x)
def pop(f=420,up=1.9,d=.13): q=tt(d); ph=2*np.pi*np.cumsum(f*(1+(up-1)*(q/d)**.6))/SR; return np.sin(ph)*np.exp(-q*24)*np.minimum(1,q*500)
def tap(): q=tt(.09); return bp(rng.normal(size=len(q)),700,3200)*np.exp(-q*55)
def bell(f,d=1.4): q=tt(d); return sum(np.sin(2*np.pi*f*r*q)*np.exp(-q*k)*a for r,k,a in((1,3.2,1),(2.76,7,.4),(5.4,14,.18)))*np.minimum(1,q*400)
def whoosh(d,lo,hi): q=tt(d); return bp(rng.normal(size=len(q)),lo,hi)*np.sin(np.pi*np.clip(q/d,0,1))**2.2
W=C['W']
for n,p,f in(('q1',-.4,400),('never',-.6,330),('marche',.4,430),('resto',.4,380),('travail',0,480),('yao',0,300),('q2',-.4,440),('rep2',.2,520),('merci',-.5,470)): put(pop(f),C[n]-.12,.20,p)
put(pop(380),C['connais']+.1,.18); put(pop(360),C['ecoutez']-.35,.22); put(pop(300,1.6,.18),C['fin']+.12,.24)
# les mots qui tombent, la bulle vide, puis elle se dégonfle
for i in range(7): put(pop(620-60*i,.55,.10),C['reste']+.12+i*.055,.075,(i-3)*.2)
q=tt(1.05); f=520*np.exp(-q*1.5)*(1+.05*np.sin(2*np.pi*13*q)); x=(np.sin(2*np.pi*np.cumsum(f)/SR)*.6+bp(rng.normal(size=len(q)),700,2600)*.5)*np.sin(np.pi*q/1.05)**.7; put(x,C['rien']-.1,.055)
q=tt(1.6); put(np.sin(2*np.pi*55*q)*np.exp(-q*2.4)*np.minimum(1,q*60),C['rien']-.05,.20)
# cartouches
for n in('compris','connais','reste','ecole','jour','rien','autre','apprendre','ecoutez','repetez','tel','reussi','marcheN','restoN','travailN','hist','hist2','roman','bande','matin','pleine'): put(tap(),C[n]-.10,.11,.1)
# l'application : départ du micro, résultat
put(bell(660,.35),C['repetez']+.0,.05); put(bell(880,.35),C['repetez']+.11,.05); put(bell(523,.5),C['tel']+.35,.05)
for j,f in enumerate((784,988)): put(bell(f),C['tel']+.42+j*.085,.05,(j-.5)*.3)
# coupes : petits souffles ; plume et page de BD
for n in('compris','marcheN','restoN','travailN','hist'): put(whoosh(.34,500,5200),C[n]-.30,.055,.2)
d=1.35; q=tt(d); x=bp(rng.normal(size=len(q)),1800,8200)*(.45+.55*np.abs(np.sin(2*np.pi*5.5*q)))*np.sin(np.pi*q/d)**.5; i=int(C['dessin']*SR); s=np.linspace(-.6,.6,len(x)); fx[i:i+len(x),0]+=x*.05*np.sqrt(.5*(1-s)); fx[i:i+len(x),1]+=x*.05*np.sqrt(.5*(1+s))
put(whoosh(1.3,250,2600),C['bande']-.15,.10)
for j,n in enumerate(('trois','lecons','romans')): put(pop(360+90*j),C[n]-.1,.24,(-.4,.4,0)[j]); put(bell((587,740,880)[j],.9),C[n]-.08,.045)
for j,f in enumerate((587,740,880,1175)): put(bell(f,1.8),C['pleine2']+j*.07,.05,(j-1.5)*.25)
put(whoosh(.8,300,6000),C['fin']-.7,.10); put(bell(1175,1.2),C['libre'],.04)
# rue : rumeur, deux petits coups de klaxon au loin
def amb(a,b,g):
    q=tt(b-a); n=rng.normal(size=len(q)); lf=lfilter([.00005],[1,-.99995],rng.normal(size=len(q))); lf/=abs(lf).max(); x=bp(n,90,520)*(.8+.3*lf)+bp(rng.normal(size=len(q)),600,2200)*.10; put(x*np.clip(q/.4,0,1)*np.clip((b-a-q)/.35,0,1),a,g)
amb(0,C['autre']-.4,.055); amb(C['matin']-.12,C['fin'],.05)
def horn(t,a,p): 
    q=tt(.16); x=sum(np.sign(np.sin(2*np.pi*f*q))*.3+np.sin(2*np.pi*f*q) for f in(415,523)); put(bp(x*np.clip(q/.01,0,1)*np.clip((.16-q)/.03,0,1),300,1800),t,a,p)
horn(.18,.030,.7); horn(.40,.030,.75); horn(C['ecole']-.35,.022,-.7); horn(C['matin2']+.2,.02,.6)
v=(na+en)[:,None]*np.sqrt(.5)*1.35; mx=v+m*(1-.56*e)[:,None]+fx; mx*=np.clip((T-np.arange(N)/SR)/.5,0,1)[:,None]
sf.write('/tmp/mix.wav',mx/max(1,abs(mx).max()/.95),SR)
subprocess.run('ffmpeg -y -v error -i /tmp/mix.wav -af "loudnorm=I=-15:TP=-1.5:LRA=9,alimiter=limit=0.84:level=false" -ar 48000 son.wav',shell=True,check=True)
a=act>0; print('voix/musique dB',round(20*np.log10(rms(v[a])/rms((m*(1-.56*e)[:,None])[a])),1),'fx max',round(abs(fx).max(),2),T)
