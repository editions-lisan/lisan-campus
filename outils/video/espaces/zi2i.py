# image → image : python zi2i.py sortie init.png scène pas_de_départ graine
import torch,sys,json,time,cv2,os,numpy as np
A=sys.argv[1:]; jobs=[A[i:i+5] for i in range(0,len(A),5)]
from diffusers import AutoencoderKL
torch.set_num_threads(2); v=AutoencoderKL.from_pretrained('zi/vae',torch_dtype=torch.bfloat16); v.enable_tiling(); Z={}
for o,f,k,st0,sd in jobs:
    a=cv2.imread(f)[...,::-1].copy(); x=torch.from_numpy(a).permute(2,0,1)[None].float()/127.5-1
    with torch.inference_mode(): Z[o]=((v.encode(x.to(torch.bfloat16)).latent_dist.mode().float()-v.config.shift_factor)*v.config.scaling_factor)
del v
src=open('zgen.py').read(); exec(src[:src.index('for q in sys.argv[1:]:')])
for o,f,k,st0,sd in jobs:
    t0=time.time(); s0=float(st0); n=4; sg=[s0*(1-k/n)**.85 if k<n else 0. for k in range(n+1)]
    x=(1-s0)*Z[o]+s0*torch.randn(Z[o].shape,generator=torch.Generator().manual_seed(int(sd)))
    with torch.inference_mode():
        for a,b in zip(sg,sg[1:]):
            q=m([x[0][:,None].to(D)],torch.tensor([1-a]),[E[k].to(D)],return_dict=False)[0]; x=x-(b-a)*torch.stack([c.float() for c in q]).squeeze(2)
    torch.save(x,f'img/{o}.lat'); print(o,round(time.time()-t0),'s',flush=True)
