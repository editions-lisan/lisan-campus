# découpe la narration, resserre les pauses, écrit cues.json / cues.js et la voix montée
import json,numpy as np,soundfile as sf
from scipy.signal import resample_poly
v,sr=sf.read('voix3r.wav'); v=v if v.ndim==1 else v[:,0]; h=int(.01*sr)
e=np.array([np.sqrt((v[i:i+h]**2).mean()) for i in range(0,len(v)-h,h)]); th=max(.004,e.max()*.018)
def trim(a,b):
    i,j=int(a*100),min(len(e)-1,int(b*100)); w=np.where(e[i:j]>th)[0]; return max(0,(i+w[0])*.01-.04),(i+w[-1])*.01+.10
# nom, début, fin (source), pause avant
S=[('sucre',0,2.35,1.0),('cafe',2.6,3.4,.62),('coton',4.15,5.45,1.25),('magasin',6.1,7.65,.75),
('quatre',8.2,9.75,1.0),('viennent',10.12,11.95,.35),('arabe1',12.7,13.55,.5),
('dune',14.75,16.0,.95),('souffle0',16.7,19.0,.5),
('secret',20.05,21.75,2.35),('trois',23.2,24.2,.6),('kaf',24.5,25.05,.35),('ta',25.3,25.75,.5),('ba',26.05,26.5,.5),('ecrire',27.3,28.75,.65),('vivre',29.05,29.95,.4),('livre',30.15,31.45,.35),('ecrivain',32.3,33.25,.75),('biblio',33.85,34.95,.75),('monde',35.55,37.75,.95),
('espace',39.25,41.35,1.2),('pas',41.75,42.95,.35),('alphabet',43.7,45.5,.45),('niveaux',46.4,47.25,.6),('lecons',47.55,48.85,.3),
('marche',49.55,50.4,.75),('voyage',51.05,52.2,.75),('mill',52.75,55.4,.8),
('jour',56.35,58.6,.95),('dit',59.1,60.85,.45),('maison',61.55,63.3,2.6),('fin1',63.8,66.15,2.0),('entrez',66.95,67.5,.6),('libre',68.25,70.55,.5)]
SR=44100; t=0; C={}; out=[]
for n,a,b,g in S:
    a,b=trim(a/1.03,b/1.03); d=.13 if n in('quatre',) else 0; a-=d; t+=g-d; C[n]=round(t+d,3); x=resample_poly(v[int(a*sr):int(b*sr)],SR,sr); f=int(.018*SR); x[:f]*=np.linspace(0,1,f); x[-2*f:]*=np.linspace(1,0,2*f); out.append((t,x)); C[n+'_e']=round(t+b-a,3); t+=b-a
T=round(t+3.6,2); N=int(T*SR); vo=np.zeros(N)
for a,x in out: i=int(a*SR); vo[i:i+len(x)]+=x
sf.write('voix_v2.wav',vo,SR)
C['T']=T
C['sucre1']=C['sucre']+1.75; C['sucre0']=C['sucre']+.55; C['cafe1']=C['cafe']+.35; C['cafe0']=C['cafe']-.05; C['coton1']=C['coton']+.95; C['coton0']=C['coton']+.25; C['magasin1']=C['magasin']+1.0; C['magasin0']=C['magasin']+.15
C['souffle']=C['souffle0']+.75; C['lisan']=C['espace']+1.2; C['conv']=C['alphabet']+.62; C['mill400']=C['mill']+1.25; C['phrase']=C['dit_e']+.3; C['entre']=C['maison_e']+.15; C['fin']=C['fin1']-.55
C['mill']+=0; open('cues.json','w').write(json.dumps(C,indent=0)); open('cues.js','w').write('const CUES='+json.dumps(C)+';')
print(T,{k:round(float(v),1) for k,v in C.items() if not k.endswith('_e')})
