# monte narration et répliques, écrit cues.json / cues.js et vo.wav
import json,numpy as np,soundfile as sf
from scipy.signal import resample_poly
from math import gcd
SR=44100; W=json.load(open('words.json')); EN=json.load(open('en.json')); TK=json.load(open('takes.json')); SP={'rep2':1.0}
def rd(f):
    v,r=sf.read(f); v=v if v.ndim==1 else v[:,0]; g=gcd(r,SR); return resample_poly(v,SR//g,r//g)
N=rd('vo/nar_3.wav')
import subprocess
def tempo(x,k):
    sf.write('/tmp/a.wav',x,SR); subprocess.run(['ffmpeg','-y','-v','error','-i','/tmp/a.wav','-af',f'atempo={k}','/tmp/b.wav'],check=True); return sf.read('/tmp/b.wav')[0]
def trim(v,a,b):
    h=int(.01*SR); s=v[int(a*SR):int(b*SR)]; e=np.array([np.sqrt((s[i:i+h]**2).mean()) for i in range(0,len(s)-h,h)]); w=np.where(e>max(.004,np.abs(v).max()*.018))[0]; i,j=max(0,w[0]*h-int(.04*SR)),min(len(s),(w[-1]+1)*h+int(.09*SR)); return s[i:j].copy(),a+i/SR
S=[('q1',None,.75),('compris',(0,2.35),.5),('connais',(2.35,4.4),.4),('reste',(4.4,6.6),.45),('never',None,.7),('ecole',(7.0,8.9),.7),('jour',(8.92,10.75),.3),('rien',(10.85,12.2),.55),
('autre',(12.4,14.5),.95),('apprendre',(14.6,15.72),.35),('parlant',(15.72,17.5),.12),('ecoutez',(17.6,18.9),.75),('ecoute',None,.3),('repetez',(19.0,20.4),.45),('rep1',None,.35),('tel',(20.68,23.6),.45),('reussi',(23.66,25.6),.2),
('marcheN',(25.68,27.02),.75),('marche',None,.12),('restoN',(27.1,28.55),.42),('resto',None,.12),('travailN',(28.6,30.2),.42),('travail',None,.12),
('hist',(30.32,32.2),.75),('hist2',(32.22,33.95),.2),('yao',None,.45),('roman',(34.0,35.6),.55),('lire',(35.62,36.95),.15),('ecouter',(37.05,38.5),.12),('bande',(38.64,40.22),.4),('bd',(40.22,42.9),.2),
('trois',(43.1,44.5),.95),('lecons',(44.62,45.95),.28),('romans',(46.0,47.55),.28),('matin',(47.7,48.55),.95),('matin2',(48.6,49.8),.2),('meme',(49.95,51.3),.35),('q2',None,.4),('rep2',None,.55),('merci',None,.4),
('pleine',(51.5,52.75),.6),('pleine2',(52.85,54.6),.15),('fin1',(54.85,57.9),1.15),('avous',(58.35,59.9),.4),('libre',(60.2,62.9),.5)]
t=0; C={'W':{}}; out=[]
for n,w,g in S:
    g=round(g*.88,3)
    if w: x,_=trim(N,*w); x=tempo(x,1.07); x=x*(.115/np.sqrt((x[np.abs(x)>.02]**2).mean()))
    else:
        f=f'vo/{TK.get(n,n+"_1")}.wav'; v=rd(f); x,o=trim(v,0,len(v)/SR); k={'never':1.12,'rep1':len(x)/SR/4.667}.get(n,1); x=tempo(x,k) if k!=1 else x; x=x*(.115/np.sqrt((x[np.abs(x)>.02]**2).mean()))
        ws=[(a-o)/k for _,a,_ in W[f]]
        if n=='marche': ws=ws+[ws[-1]+.18] if len(ws)==5 else ws
        if n=='yao': ws=[ws[0],ws[1],ws[2],ws[-2],ws[-1]]
    t+=g; C[n]=round(t,3)
    if not w:
        T=EN[n][1].replace('…','').split(); C['W'][n]=[round(t+max(0,a),3) for a in ws]; print(n,len(T),len(ws),T if len(T)!=len(ws) else '')
    f0=int(.012*SR); x[:f0]*=np.linspace(0,1,f0); x[-3*f0:]*=np.linspace(1,0,3*f0); out.append((n,t,x)); t+=len(x)/SR; C[n+'_e']=round(t,3)
T=round(t+3.7,2); L=int(T*SR); V=np.zeros(L); D=np.zeros(L)
for n,a,x in out: i=int(a*SR); (V if n in dict((q[0],1) for q in S if q[1]) else D)[i:i+len(x)]+=x
sf.write('v_nar.wav',V,SR); sf.write('v_en.wav',D,SR); C['T']=T; C['fin']=round(C['fin1']-.45,3); C['dessin']=round(C['lire'],3); C['bandeP']=C['bande']; 
c=C
C['SC']=[['rue',0,c['compris']-.1,1.0,1.16],['gene',c['compris']-.1,c['autre']-.4,1.02,1.17],['chambre',c['autre']-.4,c['marcheN']-.12,1.0,1.09],['marche',c['marcheN']-.12,c['restoN']-.12,1.03,1.12],['resto',c['restoN']-.12,c['travailN']-.12,1.12,1.03],['bureau',c['travailN']-.12,c['hist']-.12,1.03,1.12],
 ['fin',c['hist']-.12,c['matin']-.12,1.0,1.02],['reponse',c['matin']-.12,c['merci']-.25,1.0,1.10],['rue2',c['merci']-.25,c['fin'],1.03,1.12],['fin',c['fin'],T+1,1.0,1.10]]
json.dump(C,open('cues.json','w'),indent=0); open('cues.js','w').write('const CUES='+json.dumps(C)+';'); print('durée',T,{k:round(v,1) for k,v in C.items() if isinstance(v,float) and not k.endswith('_e')})
