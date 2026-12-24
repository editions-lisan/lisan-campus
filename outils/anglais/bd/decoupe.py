# Découpe les planches (outils/anglais/bd/planches/, créées avec Google Flow, 2 x 2 cases) en cases verticales site/img/bd/<épisode>-<case>.webp
# Usage : python3 outils/anglais/bd/decoupe.py (opencv, pillow), puis images.json et node outils/anglais/bd/build_bd.js
import cv2,numpy as np,os,sys
from PIL import Image
R=os.path.dirname(os.path.abspath(__file__)); D=R+'/planches/'; S=R+'/../../../site/img/bd/'; os.makedirs(S,exist_ok=True)
P={}
for n in range(1,8):
    f=f'{D}planche-{n}.jpg'; I=cv2.imread(f); W=1932 if n==1 else 1449
    if I.shape[1]!=W:
        g=I.shape[1]<W; I=cv2.resize(I,(W,round(I.shape[0]*W/I.shape[1])),interpolation=cv2.INTER_CUBIC if g else cv2.INTER_AREA)
        if g: b=cv2.GaussianBlur(I,(0,0),1.6); I=cv2.addWeighted(I,1.55,b,-.55,0)
    P[n]=I
def efface(n,x,y,rx,ry,r=5):
    m=np.zeros(P[n].shape[:2],np.uint8); cv2.ellipse(m,(x,y),(rx,ry),0,0,360,255,-1); P[n]=cv2.inpaint(P[n],m,r,cv2.INPAINT_TELEA)
efface(6,1130,1815,9,17); efface(7,1260,735,6,12); efface(5,504,1088,19,19)
# (planche, x, haut, largeur, rapport hauteur/largeur)
A,B=1.5,4/3
C={'r1c1':[(3,39,150,662,A),(2,55,200,650,A),(3,745,330,662,B),(1,1100,103,630,B),(2,748,150,650,A),(3,39,1380,662,A),(2,55,1400,650,B),(1,200,990,630,B),(3,745,1410,662,A),(4,747,240,650,A),(1,1195,990,630,B),(4,55,1585,650,B),(2,748,1330,650,A),(4,747,1500,650,A)],
'r1c2':[(5,51,250,655,A),(6,55,230,650,A),(6,748,200,650,A),(6,55,1400,650,A),(6,748,1380,650,A),(5,743,230,655,A),(7,57,250,642,A),(7,750,290,642,A),(5,51,1500,655,A),(7,57,1480,642,A),(7,750,1490,642,A),(5,743,1400,655,A)]}
MIR={('r1c1',6)}  # case retournée : celui qui parle en premier est à gauche
if __name__=='__main__':
    for e,L in C.items():
        for i,(n,x,y,w,r) in enumerate(L,1):
            h=round(w*r); x+=2; w-=8; h=round(w*r); J=P[n][y:y+h,x:x+w]; assert J.shape[:2]==(h,w),(e,i,J.shape)
            if (e,i) in MIR: J=J[:,::-1]
            J=cv2.resize(J,(800,round(800*r)),interpolation=cv2.INTER_CUBIC); Image.fromarray(J[:,:,::-1]).save(f'{S}{e}-{i:02d}.webp',quality=78,method=6)
    print(sum(os.path.getsize(S+f) for f in os.listdir(S))//1024,'Ko')
