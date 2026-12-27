import torch,sys,soundfile as sf,time
from qwen_tts import Qwen3TTSModel
torch.set_num_threads(2)
m=Qwen3TTSModel.from_pretrained("vd",device_map="cpu",dtype=torch.bfloat16)
V="Voix de femme adulte d'une trentaine d'années, chaude, posée et souriante, timbre légèrement grave et velouté, diction française très claire. Narration de film documentaire : intime, sincère, rythme calme avec de vraies pauses, jamais publicitaire."
for a in sys.argv[1:]:
    seed,src,out=a.split(':'); torch.manual_seed(int(seed)); t=time.time()
    w,sr=m.generate_voice_design(text=open(src).read().strip(),language="French",instruct=V)
    sf.write(out,w[0],sr); print(out,round(len(w[0])/sr,1),'s en',round(time.time()-t),flush=True)
