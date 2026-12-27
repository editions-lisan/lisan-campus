import cv2,numpy as np,sys
rng=np.random.default_rng(5)
def fbm(h,w,s,o=4):
    a=np.zeros((h,w),np.float32); k=1
    for i in range(o): 
        n=rng.normal(size=(max(2,int(h/s*2**i))+2,max(2,int(w/s*2**i))+2)).astype(np.float32); a+=cv2.resize(n,(w,h),interpolation=cv2.INTER_CUBIC)*k; k*=.5
    return a
def place(n,W,H,w,cx,cy,rough=0,s=14):
    m=cv2.imread(f'v2/m_{n}.png',0).astype(np.float32)/255; h=int(m.shape[0]*w/m.shape[1]); m=cv2.resize(m,(w,h),interpolation=cv2.INTER_AREA); M=np.zeros((H,W),np.float32); y,x=int(cy-h/2),int(cx-w/2); M[y:y+h,x:x+w]=m
    if rough: gy,gx=np.mgrid[0:H,0:W].astype(np.float32); M=cv2.remap(M,gx+fbm(H,W,s)*rough,gy+fbm(H,W,s)*rough,cv2.INTER_LINEAR)
    return M
def sucre():
    im=cv2.imread('img/table_31.png').astype(np.float32); H,W=im.shape[:2]; M=place('sukkar',W,H,600,350,650,1.6,9); M=(cv2.GaussianBlur(M,(0,0),1.2)+fbm(H,W,3,2)*.09>.5).astype(np.float32)
    st=(rng.random((H,W))<.022*np.exp(-cv2.distanceTransform((M<.5).astype(np.uint8),cv2.DIST_L2,5)/16)).astype(np.float32); st=cv2.dilate(st,np.ones((2,2)))
    hgt=cv2.GaussianBlur(M,(0,0),7)*M+fbm(H,W,2.2,1)*.05*M; gx=cv2.Sobel(hgt,cv2.CV_32F,1,0); sh=np.clip(.80+gx*1.3+rng.normal(size=(H,W))*.13,.25,1.08)
    S=cv2.warpAffine(cv2.GaussianBlur(np.maximum(M,st*.6),(0,0),4),np.float32([[1,0,9],[0,1,5]]),(W,H)); im*=(1-.62*S)[...,None]
    A=np.maximum(M,st)[...,None]; return im*(1-A)+np.float32([232,240,246])*sh[...,None]*A,M
def coton():
    im=cv2.imread('img/tissu_33.png').astype(np.float32); H,W=im.shape[:2]; M=place('qutn_f',W,H,int(W*.86),W*.5,H*.345,1.5,16); D=cv2.distanceTransform((M>.5).astype(np.uint8),cv2.DIST_L2,5); pts=np.argwhere(D>1.5); I=np.zeros((H,W),np.float32); 
    for y,x in pts[rng.permutation(len(pts))[:5000]]:
        r=int(max(6,D[y,x]*rng.uniform(.75,1.1))); p=np.zeros_like(I); cv2.circle(p,(int(x),int(y)),r,1,-1,cv2.LINE_AA) if 0 else None
        y0,y1,x0,x1=max(0,y-r),min(H,y+r+1),max(0,x-r),min(W,x+r+1); gy,gx=np.mgrid[y0:y1,x0:x1]; d=np.sqrt((gy-y)**2+(gx-x)**2)/r; k=np.clip(1-d**2,0,1)**.5; I[y0:y1,x0:x1]=np.maximum(I[y0:y1,x0:x1],k*r)
    A=np.clip(I/3,0,1); I+=fbm(H,W,7,3)*2.2*A; g=cv2.GaussianBlur(I,(0,0),1.2); gx=cv2.Sobel(g,cv2.CV_32F,1,0)/8; gy=cv2.Sobel(g,cv2.CV_32F,0,1)/8; sh=np.clip(.86+.16*gx+.14*gy,.45,1.06)
    S=cv2.warpAffine(cv2.GaussianBlur(A,(0,0),8),np.float32([[1,0,10],[0,1,12]]),(W,H)); im*=(1-.7*S)[...,None]; A=cv2.GaussianBlur(A,(0,0),1.0)[...,None]
    return im*(1-A)+np.float32([236,242,246])*sh[...,None]*A,M
def sable():
    im=cv2.imread('img/dune_35.png').astype(np.float32); H,W=im.shape[:2]; m=cv2.imread('v2/m_arabiyya_f.png',0); h,w=m.shape
    cy=.605*H; ww=W*.95; hh=ww*h/w*1.02; k=.93; q=np.float32([[W/2-ww/2*k,cy-hh/2],[W/2+ww/2*k,cy-hh/2+14],[W/2+ww/2,cy+hh/2+18],[W/2-ww/2,cy+hh/2]]); M=cv2.warpPerspective(m,cv2.getPerspectiveTransform(np.float32([[0,0],[w,0],[w,h],[0,h]]),q),(W,H),flags=cv2.INTER_AREA).astype(np.float32)/255
    gy,gx=np.mgrid[0:H,0:W].astype(np.float32); M=cv2.remap(M,gx+fbm(H,W,9)*.5,gy+fbm(H,W,9)*.5,cv2.INTER_LINEAR)
    d=cv2.GaussianBlur(M,(0,0),3.4); e=cv2.Sobel(d,cv2.CV_32F,0,1)/8+.35*cv2.Sobel(d,cv2.CV_32F,1,0)/8; up=np.clip(e*15,0,.85); lo=np.clip(-e*15,0,.8); base=cv2.GaussianBlur(im,(0,0),7); f=im*(1-M[...,None])+base*M[...,None]*.66
    n=1+rng.normal(size=(H,W,1))*.03; f=f*(1-.66*up[...,None])+np.float32([52,96,150])*lo[...,None]*.95; return f*n,M
def enseigne():
    im=cv2.imread('img/boutique_34.png').astype(np.float32); H,W=im.shape[:2]; S=4; big=cv2.resize(im,None,fx=1,fy=1); m=cv2.imread('v2/m_makhzan_r.png',0); h0=182; w0=int(m.shape[1]*h0/m.shape[0]); cx,cy=320,251
    M=np.zeros((H*S,W*S),np.uint8); q=cv2.resize(m,(w0*S,h0*S),interpolation=cv2.INTER_AREA); y,x=int(cy*S-h0*S/2),int(cx*S-w0*S/2); M[y:y+h0*S,x:x+w0*S]=q; Sh=cv2.warpAffine(M,np.float32([[1,0,-3.4*S],[0,1,3.4*S]]),(W*S,H*S))
    B=np.zeros_like(M); quad=np.float32([[36,148],[604,150],[604,352],[36,351]]); cv2.polylines(B,[(quad*S).astype(np.int32)],1,255,int(3.2*S),cv2.LINE_AA)
    for sx in (96,544): cv2.fillPoly(B,[np.int32([[(sx+dx)*S,(251+dy)*S] for dx,dy in ((0,-15),(9,0),(0,15),(-9,0))])],255,cv2.LINE_AA)
    f=lambda a:cv2.resize(a,(W,H),interpolation=cv2.INTER_AREA).astype(np.float32)[...,None]/255
    M1,S1,B1=f(M),f(Sh),f(B); tex=(cv2.cvtColor(im.astype(np.uint8),cv2.COLOR_BGR2GRAY).astype(np.float32)/205)[...,None]; wear=np.clip(.96+fbm(H,W,30,4)[...,None]*.05,.75,1.0)
    out=im
    for a,c in ((S1,(52,120,206)),(B1,(58,92,24)),(M1,(48,78,18))): k=a*wear; out=out*(1-k)+np.float32(c)*np.clip(tex,.5,1.2)*k
    return out,np.maximum(np.maximum(M1,S1),B1)[...,0]
if __name__=='__main__':
    for n in sys.argv[1:]:
        im,M=globals()[n](); cv2.imwrite(f'v2/i_{n}.png',im.clip(0,255).astype(np.uint8)); cv2.imwrite(f'v2/k_{n}.png',(M*255).clip(0,255).astype(np.uint8))
