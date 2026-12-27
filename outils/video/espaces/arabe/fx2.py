# « La matière devient mot » : effets des plans du film Arabe
import cv2,numpy as np,glob,json
from math import sin,cos,pi
def ez(x): x=min(1,max(0,x)); return x*x*(3-2*x)
def fbm(h,w,s,o=3,seed=0):
    r=np.random.default_rng(seed); a=np.zeros((h,w),np.float32); k=1
    for i in range(o): a+=cv2.resize(r.normal(size=(max(2,int(h/s*2**i))+2,max(2,int(w/s*2**i))+2)).astype(np.float32),(w,h),interpolation=cv2.INTER_CUBIC)*k; k*=.5
    return a
class Mot:  # image du décor nu → image du mot en matière, découverte de droite à gauche
    file=None; t0='';dur=1.6; soft=.05; bruit=.05; marge=26
    def __init__(s,p,C):
        s.p=p; s.C=C; s.B=cv2.imread(f'img/s{s.file}.png'); s.B=cv2.resize(s.B,(p.w,p.h)); m=cv2.resize(cv2.imread(f'v2/k_{s.file}.png',0),(p.w,p.h),interpolation=cv2.INTER_AREA); s.m=m
        k=cv2.dilate(m,np.ones((s.marge*2+1,)*2,np.uint8)); s.K=cv2.GaussianBlur(k,(0,0),s.marge/2.2).astype(np.float32)/255; ys,xs=np.where(m>90); s.box=(xs.min(),xs.max(),ys.min(),ys.max()); gx=np.arange(p.w,dtype=np.float32)[None]; x0,x1=xs.min()-30,xs.max()+30
        s.T=np.clip((x1-gx)/(x1-x0),0,1)*np.ones((p.h,1),np.float32)+fbm(p.h,p.w,40,3,3)*s.bruit; s.P=np.stack([xs,ys],1).astype(np.float32); s.rng=np.random.default_rng(4); s.start=C[s.t0] if isinstance(s.t0,str) else s.t0; s.init()
    def init(s): pass
    def q(s,t): return (t-s.start)/s.dur
    def mix(s,im,t):
        q=s.q(t)
        if q<=-.1: return im
        if q>1.4: 
            if not hasattr(s,'full'): a=s.K[...,None]; s.full=(im*(1-a)+s.B*a).astype(np.uint8)
            return s.full
        a=(np.clip((q*1.18-s.T)/s.soft,0,1)*s.K)[...,None]; return (im*(1-a)+s.B*a).astype(np.uint8)
class Sucre(Mot):
    file='msucre'; t0='sucre0'; dur=2.0; soft=.035; bruit=.03; marge=22
    def init(s):
        n=5200; i=s.rng.integers(len(s.P),size=n); s.L=s.P[i]+s.rng.normal(size=(n,2))*7; far=s.rng.random(n)<.12; s.L[far]+=s.rng.normal(size=(far.sum(),2))*42; tx=s.T[s.L[:,1].astype(int).clip(0,s.p.h-1),s.L[:,0].astype(int).clip(0,s.p.w-1)]
        s.tl=s.start+(tx/1.18+s.rng.normal(size=n)*.02)*s.dur; s.v=np.stack([90+s.rng.normal(size=n)*46,-620+s.rng.normal(size=n)*90],1); s.z=s.rng.uniform(1.1,2.6,n); s.lum=s.rng.uniform(.45,.95,n)
    def __call__(s,im,t):
        o=s.mix(im,t); F=.42; u=(s.tl-t)/F; k=np.where((u>0)&(u<1))[0]
        if len(k):
            o=o.copy(); a=s.L[k]+s.v[k]*(u[k]**1.35)[:,None]; b=s.L[k]+s.v[k]*(np.minimum(1.1,u[k]+.030)**1.35)[:,None]; lay=np.zeros_like(o)
            for A,B,z,l,uu in zip((a*16).astype(int),(b*16).astype(int),s.z[k],s.lum[k],u[k]): cv2.line(lay,(int(A[0]),int(A[1])),(int(B[0]),int(B[1])),(int(236*l),int(240*l),int(244*l)),max(1,int(round(z*(1+1.1*uu)))),cv2.LINE_AA,4)
            o=cv2.max(o,cv2.addWeighted(lay,.95,cv2.GaussianBlur(lay,(0,0),1.2),.25,0))
        return o
class Coton(Mot):
    file='mcoton'; t0='coton0'; dur=1.15; soft=.12; bruit=.07; marge=34
    def init(s): n=70; s.f=s.P[s.rng.integers(len(s.P),size=n)]+s.rng.normal(size=(n,2))*60; s.fv=np.stack([s.rng.normal(size=n)*50,-40-s.rng.random(n)*90],1); s.ft=s.start+s.rng.random(n)*1.6; s.fr=s.rng.uniform(3,11,n)
    def __call__(s,im,t):
        o=s.mix(im,t); lay=np.zeros((s.p.h//2,s.p.w//2),np.uint8)
        for i in range(len(s.f)):
            u=t-s.ft[i]
            if 0<u<2.4: x,y=(s.f[i]+s.fv[i]*u+np.array([sin(u*2+i)*16,0]))/2; cv2.circle(lay,(int(x*8),int(y*8)),int(s.fr[i]*4),int(150*sin(pi*u/2.4)),-1,cv2.LINE_AA,3)
        lay=cv2.GaussianBlur(lay,(0,0),2.4); return cv2.add(o,cv2.cvtColor(cv2.resize(lay,(s.p.w,s.p.h)),cv2.COLOR_GRAY2BGR))
class Vapeur:
    def __init__(s,p,C):
        s.p,s.C=p,C; s.w,s.h=p.w//3,p.h//3; m=cv2.imread('v2/m_qahwa.png',0); W=int(s.w*.80); m=cv2.resize(m,(W,int(m.shape[0]*W/m.shape[1])),interpolation=cv2.INTER_AREA); M=np.zeros((s.h,s.w),np.float32); y=int(s.h*.335-m.shape[0]/2); x=(s.w-W)//2; M[y:y+m.shape[0],x:x+W]=m/255.; s.M=M; s.yb=y+m.shape[0]
        s.N=[fbm(s.h*2,s.w,k,3,i) for i,k in enumerate((70,52,26,34))]; s.gy,s.gx=np.mgrid[0:s.h,0:s.w].astype(np.float32); s.cup=(.5*s.w,.735*s.h)
    def n(s,i,v): o=int(v)%s.h; return s.N[i][o:o+s.h]
    def __call__(s,im,t):
        q=t-s.C['cafe0']; a=(1-ez((q+.15)/1.0)); f=1-ez((t-s.C['coton']+.22)/.42); A=1.0+70*a+40*(1-f); dx=s.n(0,40+t*26)*A*.8+s.n(2,t*44)*(1.1+A*.08); dy=s.n(1,90+t*30)*A*.7+s.n(3,t*40)*(1.2+A*.08)+a*130
        m=cv2.remap(s.M,s.gx+dx,s.gy+dy,cv2.INTER_LINEAR); m=cv2.GaussianBlur(m,(0,0),1.15+7*a); fil=np.abs(s.n(3,500+t*46)-.5*s.n(2,t*50)); tex=np.clip(1.12-.34*fil+.16*s.n(2,300+t*34),.46,1.2)
        up=np.zeros_like(m)
        for k in range(1,8): up+=cv2.remap(m,s.gx+s.n(2,200+t*40)*k*1.7,s.gy+k*7+s.n(3,t*30)*k*.8,cv2.INTER_LINEAR)*(1-k/8)
        w=m*tex*.86*ez((q+.1)/.8); halo=(cv2.GaussianBlur(up,(0,0),2.2)*.075*np.clip(1.1-.55*fil,0,1.3)+cv2.GaussianBlur(m,(0,0),11)*.16)*ez(q/.9)*1.6
        cy=(s.cup[1]-s.gy)/s.h; col=np.exp(-((s.gx-s.cup[0]-s.n(0,t*26)*22*np.clip(cy*3,0,1))/(s.w*(.05+.30*np.clip(cy,0,1))))**2)*np.clip(cy/.04,0,1)*np.exp(-np.clip(cy,0,1)*3.4)*np.clip(.55+.5*s.n(2,t*52),0,1.3)*.55
        g=np.clip(np.maximum(w,halo*.75+w*.3)+col*.6*(1-np.clip(w,0,1)),0,.96)*f; g=cv2.resize(g.astype(np.float32),(s.p.w,s.p.h),interpolation=cv2.INTER_CUBIC).clip(0,1)[...,None]; return (im+(np.float32([226,240,252])-im*.9)*g).clip(0,255).astype(np.uint8)
class Enseigne(Mot):
    file='menseigne'; t0='magasin0'; dur=.95; soft=.03; bruit=.012; marge=6
    def __call__(s,im,t): return s.mix(im,t)
class Sable(Mot):
    file='msable'; t0='souffle'; dur=2.3; soft=.30; bruit=.045; marge=40
    def init(s):
        h,w=s.p.h//3,s.p.w//3; r=fbm(h,w*4,5,3,8); r=cv2.GaussianBlur(np.random.default_rng(8).normal(size=(h,w*4)).astype(np.float32),(0,0),sigmaX=60,sigmaY=1.1); r2=cv2.GaussianBlur(np.random.default_rng(18).normal(size=(h,w*4)).astype(np.float32),(0,0),sigmaX=34,sigmaY=3.2); r=r/r.std()*.45+r2/r2.std()*.8; gy,gx=np.mgrid[0:h,0:w*4].astype(np.float32); r=cv2.remap(r,gx,gy+fbm(h,w*4,150,2,12)*13+fbm(h,w*4,46,2,13)*3.5,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT); s.S=np.clip(.5+r*.24,0,1.2); c=cv2.GaussianBlur(fbm(h,w*4,120,2,9),(0,0),sigmaX=50,sigmaY=14); s.G=np.clip(.55+c/c.std()*.35,0,1.4); s.hw=(h,w)
    def __call__(s,im,t):
        o=s.mix(im,t); h,w=s.hw; q=s.q(t); a=.30+1.0*ez((q+.35)/.4)*(1-ez((q-.75)/.7)); u=4000+t*520; i=int(u)%(3*w-2); fr_=u-int(u); j=int(2000+t*300)%(3*w); d=((s.S[:,i:i+w]*(1-fr_)+s.S[:,i+1:i+1+w]*fr_)*.75+.20)*s.G[:,j:j+w]*a; y=np.linspace(0,1,h)[:,None]; d=d*np.clip((y-.06)/.12,0,1); fr=np.exp(-((s.T[::3,::3][:h,:w]-min(1.25,max(-.2,q*1.18)))/.24)**2)*(1 if -.1<q<1.2 else 0); sl=np.linspace(0,1,w)[None]; d=cv2.warpAffine(d.astype(np.float32),np.float32([[1,0,0],[.10,1,-.05*w]]),(w,h),borderMode=cv2.BORDER_REFLECT); d=.80*(1-np.exp(-d*(.24+.85*fr)*1.05))
        d=cv2.resize(d.astype(np.float32),(s.p.w,s.p.h),interpolation=cv2.INTER_CUBIC).clip(0,1)[...,None]; return (o*(1-d)+np.float32([112,182,238])*d).astype(np.uint8)
class Ecran:
    def __init__(s,p,C):
        s.p,s.C=p,C; im=p.im; b=im.astype(np.int16); g=((b[...,1]-np.maximum(b[...,0],b[...,2])>45)*255).astype(np.uint8); g=cv2.morphologyEx(g,cv2.MORPH_OPEN,np.ones((9,9))); n,l,st,_=cv2.connectedComponentsWithStats(g); g=(l==1+st[1:,4].argmax()).astype(np.uint8)*255; s.g=cv2.GaussianBlur(cv2.dilate(cv2.morphologyEx(g,cv2.MORPH_CLOSE,np.ones((25,25))),np.ones((5,5))),(0,0),1.2).astype(np.float32)[...,None]/255
        c=max(cv2.findContours(g,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE)[0],key=cv2.contourArea); r=cv2.boxPoints(cv2.minAreaRect(c)); r=r[np.argsort(r[:,1])]; t=r[:2][np.argsort(r[:2,0])]; d=r[2:][np.argsort(r[2:,0])]; s.quad=np.float32([t[0],t[1],d[1],d[0]]); print('écran',s.quad.round().tolist())
        s.qw=780; s.qh=int(s.qw*np.linalg.norm(s.quad[3]-s.quad[0])/np.linalg.norm(s.quad[1]-s.quad[0])); s.pages={n:cv2.resize(cv2.imread(f'cap/full_{n}.png'),None,fx=780/975,fy=780/975,interpolation=cv2.INTER_AREA) for n in ('l1','u2','u7')}
        spill=(b[...,1]-np.maximum(b[...,0],b[...,2])).clip(0); s.fix=im.copy(); s.fix[...,1]=(b[...,1]-spill*.9).clip(0,255).astype(np.uint8)
        A=C; s.K=[('l1',A['espace']-.6,[(A['espace'],0),(A['alphabet']-.1,250),(A['conv']-.15,900)]),('u2',A['conv']-.15,[(A['conv']-.15,1800),(A['niveaux']-.1,2260)]),('u7',A['niveaux']-.1,[(A['niveaux']-.1,820),(A['marche'],1420)])]
    def page(s,t):
        k=max(i for i,x in enumerate(s.K) if x[1]<=t or i==0); n,_,q=s.K[k]; y=q[0][1]
        for (a,ya),(b,yb) in zip(q,q[1:]):
            if t>=a: y=ya+(yb-ya)*ez((t-a)/(b-a))
        P=s.pages[n]; bar=64; y=y*2; i=int(y); f=y-i; c=P[i:i+s.qh+1]; c=cv2.addWeighted(c[:-1],1-f,c[1:],f,0); H=254 if n!='l1' or y>1 else 0; c=c.copy(); hd=P[:H]
        if H: c[:H]=hd
        return np.vstack([np.full((bar,s.qw,3),hd[4,4] if H else c[4,4],np.uint8),c[:-bar]])
    def __call__(s,im,t):
        c=s.page(t); M=cv2.getPerspectiveTransform(np.float32([[0,0],[s.qw,0],[s.qw,c.shape[0]],[0,c.shape[0]]]),s.quad); e=cv2.warpPerspective(c,M,(s.p.w,s.p.h),flags=cv2.INTER_AREA,borderMode=cv2.BORDER_REPLICATE); return (s.fix*(1-s.g)+e*.96*s.g).astype(np.uint8)
FX={'sucre':Sucre,'vapeur':Vapeur,'coton':Coton,'enseigne':Enseigne,'sable':Sable,'ecran':Ecran}
