import sys,torch,time
torch.set_num_threads(2)
if not hasattr(torch.jit,'script'): pass
torch.jit.script=lambda f=None,*a,**k:f if f is not None else (lambda g:g)
sys.path.insert(0,'ov')
import types
for n in('openvoice.text',):  # seule la conversion sert : pas besoin de la lecture de texte
    m=types.ModuleType(n); m.text_to_sequence=lambda *a,**k:[]; sys.modules[n]=m
from openvoice.api import ToneColorConverter
c=ToneColorConverter('ov/ck/converter/config.json',device='cpu',enable_watermark=False); c.load_ckpt('ov/ck/converter/checkpoint.pth')
T={'f':c.extract_se('o/reff_1.wav'),'h':c.extract_se('o/refh_1.wav')}
for a in sys.argv[1:]:
    s,t,o,*u=a.split(':'); tau=float(u[0]) if u else .3; k=time.time(); c.convert(f'o/{s}.wav',c.extract_se(f'o/{s}.wav'),T[t],f'o/{o}.wav',tau=tau); print(o,round(time.time()-k,1),'s')
