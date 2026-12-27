# agrandit ×2 (RealESRGAN) mêlé à l'original pour garder le grain de peau, puis étalonnage léger
import torch,cv2,sys,numpy as np
from spandrel import ModelLoader
torch.set_num_threads(2); m=ModelLoader().load_from_file('esr2.pth').model.eval().to(torch.bfloat16).to(memory_format=torch.channels_last)
for q in sys.argv[1:]:
    n,sd=q.split('_')[:2]; im=cv2.imread(f'img/{q}.png'); h,w=im.shape[:2]; o=np.zeros((h*2,w*2,3),np.float32); st=340; pd=16
    x=torch.from_numpy(im[...,::-1].copy()).permute(2,0,1)[None].float()/255
    for y in range(0,h,st):
        a,b=max(0,y-pd),min(h,y+st+pd)
        with torch.inference_mode(): r=m(x[:,:,a:b].to(torch.bfloat16)).float().clamp(0,1)[0].permute(1,2,0).numpy()
        o[y*2:min(h,y+st)*2]=r[(y-a)*2:(y-a)*2+(min(h,y+st)-y)*2]
    o=(o*255).astype(np.uint8)[...,::-1]; l=cv2.resize(im,(w*2,h*2),interpolation=cv2.INTER_LANCZOS4); f=cv2.addWeighted(o,.68,l,.32,0); f=cv2.resize(f,(1152,2040),interpolation=cv2.INTER_AREA); cv2.imwrite(f'img/s{n}.png',f); print(n,flush=True)
