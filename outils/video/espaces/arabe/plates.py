# Fonds animés : parallaxe 3D d'après la profondeur, eau, lampe, trait d'or, couverture du livre ; fondus entre plans.
import cv2,numpy as np,sys,os
from math import sin,cos,pi,log
W,H,FPS,_=1080,1920,30,0
cv2.setNumThreads(1)
def ez(x): x=min(1,max(0,x)); return x*x*(3-2*x)
yy,xx=np.mgrid[0:H,0:W].astype(np.float32); X=(xx-W/2); Y=(yy-H/2)
bg=cv2.imread('bg.png')
import json
C=json.load(open('cues.json')); T=C['T']
ALIF=[(396,668),(388,720),(380,775),(371,830),(362,885),(352,940),(343,995)]
ALIF=np.stack([np.interp(np.linspace(0,1,80),np.linspace(0,1,7),np.array(ALIF)[:,k]) for k in (0,1)],1)
DOOR=(376,470)
def glow(s,c,r,col):
    gy,gx=np.mgrid[0:s.h//4,0:s.w//4]*4.; g=np.exp(-((gx-c[0])**2+(gy-c[1])**2)/r**2); return np.dstack([g*k for k in col]).clip(0,255).astype(np.uint8)
def doorlight(s,u):  # l'intérieur de la maison : lumière chaude dégradée, derrière l'hôte
    im=s.im; h,w=s.h,s.w; P=lambda q:[(np.float32(q)*u).astype(np.int32)]; m=np.zeros((h,w),np.uint8); cv2.fillPoly(m,P([[316,305],[484,340],[484,500],[440,520],[440,1215],[312,1225]]),255)
    dark=(im.max(2)<78).astype(np.uint8)*255; m=cv2.bitwise_and(m,cv2.morphologyEx(dark,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8))); sky=np.zeros_like(m); cv2.fillPoly(sky,P([[172,302],[578,302],[578,322],[484,350],[484,430],[316,430],[316,320],[172,312]]),255); b=im.astype(np.int16); sky=cv2.bitwise_and(sky,((b[...,0]>b[...,2]-4)*255).astype(np.uint8)); m=cv2.max(m,sky)
    n,lab,st,_=cv2.connectedComponentsWithStats(m); m=np.isin(lab,1+np.where(st[1:,4]>900*u*u)[0]).astype(np.uint8)*255; m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((13,13),np.uint8)); m=cv2.GaussianBlur(m,(0,0),1.6*u).astype(np.float32)[...,None]/255
    gy,gx=np.mgrid[0:h,0:w].astype(np.float32); r=np.sqrt(((gx-385*u)/(150*u))**2+((gy-600*u)/(330*u))**2); c=np.exp(-r**1.6*1.25)[...,None]; room=np.float32([10,34,84])*(1-c)+np.float32([74,158,240])*c
    sp=cv2.GaussianBlur(cv2.resize((room*m).astype(np.uint8),None,fx=.25,fy=.25),(0,0),30*u/4*1.4); return m,room,cv2.resize(sp,(w,h))
class P:
    def __init__(s,n,t0,t1,z0=1.10,z1=1.20,kz=.10,dx=0,dy=0,cy=0,blur=0,dark=1,gain=1.0,fx=None,fin=.5,tint=0):
        s.tint=tint
        s.n,s.t0,s.t1,s.z0,s.z1,s.kz,s.dx,s.dy,s.cy,s.fx,s.fin=n,t0,t1,z0,z1,kz,dx,dy,cy,fx,fin; s.blur,s.dark,s.gain=blur,dark,gain; s.im=None
    def load(s):
        im=cv2.resize(cv2.imread(f'img/s{s.n}.png'),(W*16//15,H*16//15),interpolation=cv2.INTER_AREA) if False else cv2.imread(f'img/s{s.n}.png')
        s.h,s.w=im.shape[:2]; s.k=s.w/W
        if s.gain!=1: im=cv2.convertScaleAbs(im,alpha=s.gain,beta=4)
        if s.blur: 
            q=cv2.resize(im,None,fx=.25,fy=.25,interpolation=cv2.INTER_AREA); im=cv2.resize(cv2.GaussianBlur(q,(0,0),s.blur/4),(s.w,s.h),interpolation=cv2.INTER_CUBIC)
        if s.dark!=1: im=cv2.convertScaleAbs(im,alpha=s.dark)
        if s.tint: im=cv2.addWeighted(im,1-s.tint,cv2.resize(bg,(s.w,s.h)),s.tint,0)
        s.im=im
        d=cv2.resize(cv2.imread(f'img/d{s.n}.png',0),(W,H)).astype(np.float32)/255
        s.D=d-.45; s.XD=X*s.D; s.YD=Y*s.D
        if s.fx=='xx':
            hy=.512*H; v=np.clip((yy-hy)/(H-hy),0,1); s.v=v; s.amp=np.where(yy>hy+4,.35+7*v,0).astype(np.float32); s.ph=(46*np.log(v+.03)+X*.004*(1.2-v)).astype(np.float32); s.ph2=(71*np.log(v+.05)-X*.007).astype(np.float32)
        u=s.w/768
        if s.fx=='alif':
            s.path=(np.float32(ALIF)*u); y=cv2.cvtColor(s.im,cv2.COLOR_BGR2GRAY); s.ink=cv2.GaussianBlur(cv2.dilate((y<105).astype(np.uint8)*255,np.ones((3,3),np.uint8)),(0,0),1.4)[...,None].astype(np.float32)/255; s.lamp=glow(s,(5*u,60*u),260*u,(20,70,130))
        if s.fx=='porte': s.door=doorlight(s,u)
    def frame(s,t):
        if s.im is None: s.load()
        p=(t-s.t0)/(s.t1-s.t0); z=s.z0+(s.z1-s.z0)*p; im=s.im; fx,fy=0,0
        if s.fx=='porte' and t>C['porte2']-.2:
            e=max(0,(t-C['porte2']+.2)/(C['fin']-C['porte2']+.2)); e=min(1,e)**2.0; z*=5.0**e; fx=(DOOR[0]/768-.5)*s.w*(1-1/5.0**e)*1.02; fy=(DOOR[1]/1360-.5)*s.h*(1-1/5.0**e)*1.02
        if s.fx=='alif':
            f=.55+.18*sin(t*7.3)+.12*sin(t*12.9+1)+.10*sin(t*23.1+2); im=cv2.addWeighted(im,1,cv2.resize(s.lamp,(s.w,s.h)),max(0,f)*.6,0)
            q=ez((t-C['trait2']-.1)/max(.8,C['lettre']-C['trait2']-.2)); wd=int(40*s.w/768)
            if q>0:
                n=max(2,int(len(s.path)*q)); L=np.zeros((s.h//2,s.w//2,3),np.uint8); cv2.polylines(L,[(s.path[:n]*8).astype(np.int32)],0,(60,165,255),wd//2,cv2.LINE_AA,4)
                g=cv2.GaussianBlur(cv2.resize(L,None,fx=.5,fy=.5),(0,0),12); g2=cv2.GaussianBlur(cv2.resize(L,None,fx=.25,fy=.25),(0,0),20); pul=1+.12*sin(t*3.2)
                for G,a in ((g,.8*pul),(g2,1.3*pul)): im=cv2.addWeighted(im,1,cv2.resize(G,(s.w,s.h)),a,0)
                M=np.zeros((s.h,s.w,3),np.uint8); cv2.polylines(M,[(s.path[:n]*16).astype(np.int32)],0,(95,190,250),wd,cv2.LINE_AA,4); w=(M[...,2:]/255.)*s.ink; im=(im*(1-.92*w)+np.float32([88,186,252])*.92*w+im*(w*.35)).clip(0,255).astype(np.uint8)
        if s.fx=='porte':
            m,room,sp=s.door; a=ez((t-C['maison'])/2); e=ez((t-C['porte2'])/(C['fin']-C['porte2'])); k=.80+.20*a+.03*sin(t*1.7)
            R=np.minimum(255,room*k*(1-e)+np.float32([205,234,255])*e*(.45+.55*room/240)); im=(im*(1-m)+R*m).astype(np.uint8); im=cv2.addWeighted(im,1,sp,.42*k+.40*e,0)
        c=p-.5; k=s.k/z; mx=X*k-s.XD*(k*s.kz*c)+s.D*(s.dx*c)+s.w/2+fx; my=(Y)*k-s.YD*(k*s.kz*c)+s.D*(s.dy*c)+s.h/2+s.cy+fy
        return cv2.remap(im,mx.astype(np.float32),my.astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
class N:
    def __init__(s,t0,t1,fin=.5): s.t0,s.t1,s.fin=t0,t1,fin
    def frame(s,t):
        z=1.0+.012*(t-s.t0)/2; M=np.float32([[z,0,W/2*(1-z)],[0,z,H/2*(1-z)]]); return cv2.warpAffine(bg,M,(W,H),flags=cv2.INTER_LINEAR)
g=C
SC=[P('cafe',0,g['w1']+.1,1.06,1.18,.12,dx=26,fin=0), P('cafe',g['w1']-.1,g['w3']+.05,1.34,1.42,.12,dx=-20,cy=60,fin=.2), P('coton',g['w3']-.1,g['w4']+.05,1.06,1.16,.16,dx=-30,fin=.2), P('magasin',g['w4']-.1,g['reveal']+.1,1.05,1.17,.14,dx=36,fin=.2),
    N(g['reveal']-.05,g['trait1']-.1,.1), P('plume',g['trait1']-.55,g['v28']+.2,1.05,1.20,.10,dx=22,fx='alif',fin=.6), N(g['v28']-.4,g['ensuite']+.1,.5),
    P('eleve',g['ensuite']-.5,g['niveaux']+.2,1.2,1.26,.1,blur=26,dark=.55,fin=.6,tint=.45), P('eleve',g['niveaux']-.45,g['marche']+.05,1.06,1.18,.14,dx=-34,fin=.6), P('marche',g['marche']-.15,g['etudes']+.05,1.06,1.14,.16,dx=34,fin=.25), P('etudes',g['etudes']-.15,g['voyage']+.05,1.06,1.14,.16,dx=-34,fin=.25), P('voyage',g['voyage']-.15,g['mill']+.1,1.06,1.14,.14,dx=30,fin=.25),
    N(g['mill']-.4,g['accueil']-.1,.5), P('porte',g['accueil']-.6,g['fin']+.1,1.05,1.12,.12,dx=20,fx='porte',fin=.7), N(g['fin']-.05,T+.1,.1)]
def frame(t):
    out=None
    for s in SC:
        if s.t0<=t<s.t1:
            f=s.frame(t); a=1 if s.fin==0 else ez((t-s.t0)/s.fin); out=f if out is None or a>=1 else cv2.addWeighted(f,a,out,1-a,0)
        elif hasattr(s,'im') and s.im is not None and t>=s.t1: s.im=None
    return out
if __name__=='__main__':
    if sys.argv[1]=='test':
        r=[cv2.resize(frame(float(t)),(540,960),interpolation=cv2.INTER_AREA) for t in sys.argv[2:]]; n=4; r+= [r[0]*0]*((-len(r))%n); cv2.imwrite('chk.jpg',np.vstack([np.hstack(r[i:i+n]) for i in range(0,len(r),n)]))
    else:
        k,m=int(sys.argv[2]),int(sys.argv[3]); n=round(T*FPS); 
        for i in range(n*k//m,n*(k+1)//m): cv2.imwrite(f'frames/{i:05d}.jpg',frame(i/FPS),[cv2.IMWRITE_JPEG_QUALITY,93])
