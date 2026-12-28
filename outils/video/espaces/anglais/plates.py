# fonds animés : parallaxe d'après la profondeur, coupes franches (rythme de BD)
import cv2,numpy as np,sys,json
W,H,FPS=1080,1920,30; cv2.setNumThreads(1)
C=json.load(open('cues.json')); T=C['T']
yy,xx=np.mgrid[0:H,0:W].astype(np.float32); X=xx-W/2; Y=yy-H/2
KZ={'rue':(.16,26),'gene':(.12,-20),'chambre':(.12,18),'marche':(.14,-24),'resto':(.12,22),'bureau':(.12,-22),'rue2':(.12,18),'reponse':(0,0),'fin':(.05,8)}
class P:
    def __init__(s,n,a,b,z0,z1): s.n,s.t0,s.t1,s.z0,s.z1=n,a,b,z0,z1; s.im=None
    def load(s):
        s.im=cv2.imread(f'img/s{s.n}.png'); s.h,s.w=s.im.shape[:2]; d=cv2.resize(cv2.imread(f'img/d{s.n}.png',0),(W,H)).astype(np.float32)/255-.45; s.D=d
    def frame(s,t):
        if s.im is None: s.load()
        p=(t-s.t0)/(s.t1-s.t0); z=s.z0+(s.z1-s.z0)*p; k=s.w/W/z; kz,dx=KZ[s.n]; c=p-.5
        mx=X*k-X*s.D*(k*kz*c)+s.D*(dx*c)+s.w/2; my=Y*k-Y*s.D*(k*kz*c)+s.h/2
        return cv2.remap(s.im,mx.astype(np.float32),my.astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
SC=[P(*x) for x in C['SC']]
def frame(t):
    for s in SC:
        if s.t0<=t<s.t1: r=s
        elif t>=s.t1: s.im=None
    return r.frame(t)
if __name__=='__main__':
    if sys.argv[1]=='test':
        for t in sys.argv[2:]: cv2.imwrite(f'frames/{min(round(T*FPS)-1,round(float(t)*FPS)):05d}.jpg',frame(float(t)))
    else:
        k,m=int(sys.argv[1]),int(sys.argv[2]); n=round(T*FPS)
        for i in range(n*k//m,n*(k+1)//m): cv2.imwrite(f'frames/{i:05d}.jpg',frame(i/FPS),[1,93])
