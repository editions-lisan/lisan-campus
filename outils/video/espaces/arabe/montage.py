# découpe la narration, resserre les pauses, écrit cues.json / cues.js et la voix montée
import json,numpy as np,soundfile as sf
from scipy.signal import resample_poly
v,sr=sf.read('voix2r.wav'); v=v if v.ndim==1 else v[:,0]; h=int(.01*sr)
e=np.array([np.sqrt((v[i:i+h]**2).mean()) for i in range(0,len(v)-h,h)]); th=max(.004,e.max()*.018)
def trim(a,b):
    i,j=int(a*100),min(len(e)-1,int(b*100)); w=np.where(e[i:j]>th)[0]; return max(0,(i+w[0])*.01-.04),(i+w[-1])*.01+.10
# nom, début, fin (source), pause avant
S=[('sucre',0,2.99,.9),('cafe',2.99,4.6,.12),('parl',4.6,9.3,.55),('w1',9.8,10.7,.75),('w2',10.75,11.8,.42),('w3',11.95,13.2,.42),('w4',13.3,14.8,.42),('viennent',14.85,17.3,.45),('suite',17.6,19.9,.7),('reveal',20.1,21.7,1.0),('lisan',21.7,24.0,.05),
('trait1',24.4,26.8,1.35),('trait2',26.9,28.6,.55),('lettre0',28.7,31.0,.3),('v28',31.05,32.2,.95),('v28b',32.2,34.25,.05),('premier',34.45,37.6,.75),('porte1',37.75,39.3,.6),
('ensuite',39.6,41.45,1.0),('dialog',41.5,42.8,.42),('vie',42.85,44.7,.45),('niveaux',44.85,46.4,.7),('lecons',46.5,48.4,.42),('rythme',48.45,50.05,.5),('tel',50.2,52.2,.25),
('marche',52.7,54.1,.75),('etudes',54.2,55.8,.45),('voyage',55.9,57.4,.45),('mill',57.7,59.45,.7),('mill400',59.45,61.8,.02),
('accueil',62.0,63.9,.9),('acc2',64.5,66.9,.25),('maison',67.2,70.2,2.75),('entrez',70.3,71.4,1.0),('entrez2',71.6,72.9,.35),('porte2',72.95,74.9,.55),
('fin',75.6,77.2,1.6),('fin2',77.45,79.4,.3),('libre',80.3,82.29,.65)]
SR=44100; t=0; C={}; out=[]
for n,a,b,g in S:
    a,b=trim(a/1.07,b/1.07); d=.13 if n=='w1' else 0; a-=d; t+=g-d; C[n]=round(t+d,3); x=resample_poly(v[int(a*sr):int(b*sr)],SR,sr); f=int(.018*SR); x[:f]*=np.linspace(0,1,f); x[-2*f:]*=np.linspace(1,0,2*f); out.append((t,x)); C[n+'_e']=round(t+b-a,3); t+=b-a
T=round(t+3.3,2); N=int(T*SR); vo=np.zeros(N)
for a,x in out: i=int(a*SR); vo[i:i+len(x)]+=x
sf.write('voix.wav',vo,SR)
C['T']=T; C['sucre1']=C['sucre']+1.9; C['cafe1']=C['cafe']+.5; C['arabe1']=C['parl_e']-.9; C['lettre']=C['lettre0']+.75; C['ar']=C['acc2_e']+.35
C['reveal']-=.12; C['fin']-=.35; C['maisonfr']=C['maison']; C['maison']=C['ar']
json.dump(C,open('cues.json','w'),indent=0); L=json.load(open('letters.json')); open('cues.js','w').write('const CUES='+json.dumps(C)+',LETTERS='+json.dumps(L,ensure_ascii=False)+';')
print(T,{k:round(float(v),1) for k,v in C.items() if not k.endswith('_e')})
