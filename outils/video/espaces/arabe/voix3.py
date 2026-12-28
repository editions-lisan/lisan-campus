# v3 : voix arabes (VoxCPM2) et nouvelle phrase de fin, posées sans toucher au montage de l'image
import numpy as np,soundfile as sf,json,subprocess
from scipy.signal import resample_poly
SR=44100; X='/home/claude/vox/o/'
def cut(f,a,b,k=1.0):
    x,r=sf.read(X+f+'.wav'); x=x[int(max(0,a)*r):int(b*r)]; x=resample_poly(x,147,160)
    if k!=1: sf.write('/tmp/a.wav',x,SR); subprocess.run(['ffmpeg','-y','-v','error','-i','/tmp/a.wav','-af',f'atempo={k}','/tmp/b.wav'],check=True); x,_=sf.read('/tmp/b.wav')
    n,m=int(.015*SR),int(.06*SR); x=x.copy(); x[:n]*=np.linspace(0,1,n); x[-m:]*=np.linspace(1,0,m); return x
lv=lambda x,g=1:x*g*.14/np.sqrt((x[abs(x)>abs(x).max()*.12]**2).mean())
C=json.load(open('cues_v2.json')); N=int(C['T']*SR)
W=dict(sukkar=('motsb_1',0,.76,1.1,3.09,.85),qahwa=('motsb_1',1.03,1.62,1,4.52,1),qutn=('motsb_1',2.42,2.98,1,6.88,1),makhzan=('motsb_1',3.38,4.16,1,9.07,1),
 kitab=('livresb_1',0,.60,1,31.58,1),katib=('livresb_1',1.05,1.74,1,33.10,1),maktaba=('livresb_1',2.35,3.0,1,34.86,1),
 bikam=('bikam_2',1.59,2.53,1.05,48.33,1),rihla=('rihla_2',1.59,2.85,1.08,50.27,1),bayt=('hoteb_2',1.32,2.56,.93,58.86,1.12))
ar=np.zeros(N)
for n,(f,a,b,k,t,g) in W.items(): x=lv(cut(f,a,b,k),g); i=int(t*SR); ar[i:i+len(x)]+=x; print(n,round(t,2),'→',round(t+len(x)/SR,2))
sf.write('arabe/voix_ar.wav',ar,SR)
v,_=sf.read('voix_v2.wav'); v=np.pad(v,(0,max(0,N-len(v))))[:N].copy()
def move(a,b,d):
    i,j=int(a*SR),int(b*SR); s=v[i:j].copy(); v[i:j]=0; k=i+int(d*SR); v[k:k+len(s)]+=s
move(C['mill']-.12,C['mill_e']+.12,.45); move(C['voyage']-.1,C['voyage_e']+.1,-.05); move(C['marche']-.12,C['marche_e']+.12,-.27)
i=int((C['entrez']-.1)*SR); old=v[int(C['fin1']*SR):int(C['fin1_e']*SR)]; v[i:]=0; t=C['entrez']
r=lambda x:np.sqrt((x[abs(x)>abs(x).max()*.12]**2).mean())
for a,b,gap in((.86,1.34,.0),(1.72,2.68,.32),(3.70,4.32,.42),(4.72,5.99,.10)):
    x=cut('fra_3',a,b); x*=r(old)/r(cut('fra_3',.86,5.99)); t+=gap; i=int(t*SR); v[i:i+len(x)]+=x; print('fin',round(t,2)); t+=len(x)/SR
    if a==4.72: L=t
print('fin du texte',round(t,2),'T',C['T']); sf.write('voix_v3.wav',v,SR)
C['libre']=round(C['entrez']+.8,2)
for k,d in(('mill',.45),('mill_e',.45),('mill400',.45),('voyage',-.05),('marche',-.27)): C[k]=round(C[k]+d,3)
json.dump(C,open('cues.json','w')); open('cues.js','w').write('const CUES='+json.dumps(C)+';')
