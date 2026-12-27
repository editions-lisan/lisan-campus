# Fonds animés : parallaxe 3D d'après la profondeur, eau, lampe, trait d'or, couverture du livre ; fondus entre plans.
import cv2,numpy as np,sys,os
from math import sin,cos,pi,log
W,H,FPS,_=1080,1920,30,0
cv2.setNumThreads(1)
def ez(x): x=min(1,max(0,x)); return x*x*(3-2*x)
yy,xx=np.mgrid[0:H,0:W].astype(np.float32); X=(xx-W/2); Y=(yy-H/2)
import json,fx2
C=json.load(open('cues.json')); T=C['T']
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
        im=cv2.resize(cv2.imread(f'img/s{s.n}.png'),(W,H*16//15),interpolation=cv2.INTER_AREA) if False else cv2.imread(f'img/s{s.n}.png')
        s.h,s.w=im.shape[:2]; s.k=s.w/W
        if s.gain!=1: im=cv2.convertScaleAbs(im,alpha=s.gain,beta=4)
        if s.blur: 
            q=cv2.resize(im,None,fx=.25,fy=.25,interpolation=cv2.INTER_AREA); im=cv2.resize(cv2.GaussianBlur(q,(0,0),s.blur/4),(s.w,s.h),interpolation=cv2.INTER_CUBIC)
        if s.dark!=1: im=cv2.convertScaleAbs(im,alpha=s.dark)
        s.im=im
        d=cv2.resize(cv2.imread(f'img/d{s.n}.png',0),(W,H)).astype(np.float32)/255
        s.D=d-.45; s.XD=X*s.D; s.YD=Y*s.D
        u=s.w/768; s.F=fx2.FX[s.fx](s,C) if s.fx in fx2.FX else None
        if s.fx=='porte': s.door=doorlight(s,u)
    def frame(s,t):
        if s.im is None: s.load()
        p=(t-s.t0)/(s.t1-s.t0); z=s.z0+(s.z1-s.z0)*p; im=s.im; fx,fy=0,0
        if s.fx=='porte' and t>C['entre']-.2:
            e=max(0,(t-C['entre']+.2)/(C['fin']-C['entre']+.2)); e=min(1,e)**2.0; z*=5.0**e; fx=(DOOR[0]/768-.5)*s.w*(1-1/5.0**e)*1.02; fy=(DOOR[1]/1360-.5)*s.h*(1-1/5.0**e)*1.02
        if s.F is not None: im=s.F(im,t)
        if s.fx=='porte':
            m,room,sp=s.door; a=ez((t-C['phrase'])/2); e=ez((t-C['entre'])/(C['fin']-C['entre'])); k=.80+.20*a+.03*sin(t*1.7)
            R=np.minimum(255,room*k*(1-e)+np.float32([205,234,255])*e*(.45+.55*room/240)); im=(im*(1-m)+R*m).astype(np.uint8); im=cv2.addWeighted(im,1,sp,.42*k+.40*e,0)
        c=p-.5; k=s.k/z; mx=X*k-s.XD*(k*s.kz*c)+s.D*(s.dx*c)+s.w/2+fx; my=(Y)*k-s.YD*(k*s.kz*c)+s.D*(s.dy*c)+s.h/2+s.cy+fy
        return cv2.remap(im,mx.astype(np.float32),my.astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
class Q:  # les quatre matières côte à côte
    fin=.01
    def __init__(s,t0,t1): s.t0,s.t1=t0,t1; s.L=None
    def frame(s,t):
        if s.L is None:
            s.L=[]
            for n,m,w,c in (('table','msucre',1.0,None),('vapeur',None,1.0,.40),('tissu','mcoton',1.0,None),('boutique','menseigne',1.0,None)):
                q=[x for x in SC if getattr(x,'n','')==n][0]; f=q.frame(q.t1-.62 if n=='vapeur' else q.t1-.05); q.im=None
                s.L.append(cv2.resize(f,(548,974),interpolation=cv2.INTER_AREA))
        o=np.zeros((H,W,3),np.uint8); u=t-s.t0
        for k,(im,(cx,cy)) in enumerate(zip(s.L,((1,0),(0,0),(1,1),(0,1)))):
            e=1-(1-min(1,max(0,(u-k*.07)/.5)))**3; z=1+.018*u; h,w=im.shape[:2]; M=np.float32([[z,0,267-w/2*z],[0,z,477-h/2*z]]); c=cv2.warpAffine(im,M,(534,954),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); x=cx*546+int((1-e)*(560 if cx else -560)); y=cy*966; x0,x1=max(0,x),min(W,x+534)
            if x1>x0: o[y:y+954,x0:x1]=c[:,x0-x:x1-x]
        return o
g=C
SC=[P('table',0,g['cafe']+.15,1.03,1.14,.05,fx='sucre',fin=0), P('vapeur',g['cafe']-.2,g['coton']+.1,1.04,1.13,.08,dx=14,fx='vapeur',fin=.35), P('tissu',g['coton']-.2,g['magasin']+.1,1.12,1.04,.05,fx='coton',fin=.3), P('boutique',g['magasin']-.2,g['dune']+.1,1.03,1.15,.14,dx=18,fx='enseigne',fin=.3),
    Q(g['quatre']-.12,g['dune']+.3), P('dune',g['dune']-.6,g['secret']+.1,1.02,1.16,.10,dx=20,fx='sable',fin=.8), P('biblio',g['secret']-.7,g['espace']+.1,1.03,1.62,.16,fin=.9), P('main',g['espace']-.5,g['marche']+.1,1.04,1.12,.10,dx=16,fx='ecran',fin=.6),
    P('marche',g['marche']-.25,g['voyage']+.05,1.06,1.16,.16,dx=34,fin=.35), P('voyage',g['voyage']-.25,g['mill']+.15,1.06,1.16,.14,dx=30,fin=.35)]
VIS=['coton','eleve','magasin','etudes','marche']; dv=(g['jour']-.3-g['mill'])/len(VIS)
SC+=[P(n,g['mill']+k*dv-.02,g['mill']+(k+1)*dv+(.5 if k==len(VIS)-1 else .04),z,z+.07,.16,dx=(-1)**k*22,cy=c,fin=.14) for k,(n,z,c) in enumerate(zip(VIS,(1.42,1.36,1.5,1.3,1.28),(-250,-60,-190,60,-60)))]
SC+=[P('porte',g['jour']-.6,g['fin']+.12,1.05,1.12,.12,dx=20,fx='porte',fin=.8), P('patio',g['fin']-.05,T+.1,1.02,1.14,.22,dx=10,fin=.12)]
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
        a,b=(int(float(x)*FPS) for x in sys.argv[4:6]) if len(sys.argv)>5 else (0,n)
        for i in range(a+(b-a)*k//m,a+(b-a)*(k+1)//m): cv2.imwrite(f'frames/{i:05d}.jpg',frame(i/FPS),[cv2.IMWRITE_JPEG_QUALITY,93])
