# Z-Image Turbo sur processeur (bf16/AMX), couches lues au fil de l'eau : python zgen.py scène[:graine]…
import torch,json,numpy as np,glob,struct,sys,time,gc,cv2,os
from diffusers import ZImageTransformer2DModel,AutoencoderKL,FlowMatchEulerDiscreteScheduler
from zenc_io import st
torch.set_num_threads(2); D=torch.bfloat16; J=json.load(open('scenes.json')); W,H=J['size']; E=torch.load('zemb.pt'); KEEP=int(os.environ.get('KEEP',10))
I={}
for p in sorted(glob.glob('zi/tr/b*.safetensors')): I.update(st(p))
def rd(k): p,o,l,s,_=I[k]; return torch.from_numpy(np.fromfile(p,np.uint8,l,offset=o)).view(D).view(s)
with torch.device('meta'): m=ZImageTransformer2DModel.from_config(ZImageTransformer2DModel.load_config('zi/tr'))
m.load_state_dict({k:rd(k) for k in I if not k.startswith('layers.') or int(k.split('.')[1])<KEEP},assign=True,strict=False); m.eval()
def fill(mod,i): mod.load_state_dict({k:rd(f'layers.{i}.{k}') for k in mod.state_dict()},assign=True)
for i,l in enumerate(m.layers):
    if i>=KEEP: l.register_forward_pre_hook(lambda mod,a,i=i:fill(mod,i)); l.register_forward_hook(lambda mod,a,o:(mod.to_empty(device='meta'),None)[1])
for q in sys.argv[1:]:
    k,_,sd=q.partition(':'); sd=int(sd or J[k]['s']); t0=time.time(); s=FlowMatchEulerDiscreteScheduler.from_pretrained('zi/sch'); s.sigma_min=0.0; s.set_timesteps(9,mu=1.15)
    if os.path.exists(f'img/{k}_{sd}.lat'): continue
    w,h=J[k].get('size',[W,H]); x=torch.randn(1,16,h//8,w//8,generator=torch.Generator().manual_seed(sd))
    with torch.inference_mode():
        for i,t in enumerate(s.timesteps):
            if t<=0: break
            o=m([x[0][:,None].to(D)],(1000-t.expand(1))/1000,[E[k].to(D)],return_dict=False)[0]; x=s.step(-torch.stack([a.float() for a in o]).squeeze(2),t,x,return_dict=False)[0]
            torch.save(x,f'img/{k}.tmp'); print(k,i,round(time.time()-t0),'s',flush=True)
    os.replace(f'img/{k}.tmp',f'img/{k}_{sd}.lat')
