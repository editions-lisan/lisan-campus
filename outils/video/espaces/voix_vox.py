# voix (VoxCPM2, Apache-2.0) : voix inventées d'après une description ; aucune voix de personne réelle
import torch,sys,json,time,numpy as np,soundfile as sf
torch.jit.script=lambda f=None,*a,**k:f if f is not None else (lambda g:g)
torch.set_num_threads(2); import os; os.environ['TQDM_DISABLE']='1'
from voxcpm import VoxCPM
# 8 Go de mémoire : couches créées directement en bfloat16, sans initialisation, et mémoire de contexte réduite
import torch.nn as nn
from voxcpm.model import voxcpm2 as V2
for K in (nn.Linear,nn.Embedding):
    def wrap(o):
        def f(self,*a,**k): k.setdefault('dtype',torch.bfloat16); o(self,*a,**k)
        return f
    K.__init__=wrap(K.__init__); K.reset_parameters=lambda self:None
# poids lus directement dans le fichier (pages récupérables) au lieu d'une copie en mémoire
_l=V2.VoxCPM2Model.load_state_dict
V2.VoxCPM2Model.load_state_dict=lambda self,sd,strict=True:_l(self,sd,strict=strict,assign=True)
_v=V2.VoxCPMConfig.model_validate_json.__func__
V2.VoxCPMConfig.model_validate_json=classmethod(lambda c,*a,**k:(lambda x:(setattr(x,'max_length',1024),x)[1])(_v(c,*a,**k)))
m=VoxCPM.from_pretrained('/home/claude/vox/m',load_denoiser=False,optimize=False,device='cpu')
SR=m.tts_model.sample_rate; import gc,ctypes; gc.collect(); ctypes.CDLL('libc.so.6').malloc_trim(0); print('prêt',SR,flush=True)
for j in json.load(open(sys.argv[1])):
    for s in j['seeds']:
        torch.manual_seed(s); np.random.seed(s); t=time.time(); k={x:j[x] for x in('reference_wav_path','prompt_wav_path','prompt_text') if x in j}
        w=m.generate(text=(f"({j['v']})" if j.get('v') else '')+j['t'],cfg_value=j.get('cfg',2.0),inference_timesteps=j.get('n',12),max_len=j.get('max',48),retry_badcase=False,**k); f=f"o/{j['k']}_{s}.wav"; sf.write(f,w,SR); print(f,round(len(w)/SR,1),'s en',round(time.time()-t),flush=True)
