import sys,json,time,torch
torch.set_num_threads(2)
torch.jit.script=getattr(torch.jit,"script",None) or (lambda f=None,*a,**k:f if f is not None else (lambda g:g))
import silma_tts.api as A
import torchaudio,soundfile as _sf
torchaudio.load=lambda f,**k:(lambda x:(torch.from_numpy(x[0].T.copy()),x[1]))(_sf.read(f,dtype='float32',always_2d=True))
_c=A.cached_path
A.cached_path=lambda p,**k:'/home/claude/vox/silma/'+p.rsplit('/',1)[1] if 'silma-ai/silma-tts' in p else _c(p,**k)
_l=torch.load
torch.load=lambda *a,**k:_l(*a,**{**k,'mmap':True})
m=A.SilmaTTS(enable_normalizer=False,force_tashkeel=False,device='cpu'); print('prêt',flush=True)
J=json.load(open(sys.argv[1]))
for j in J:
    for s in j.get('seeds',[1]):
        t=time.time()
        try:
            w,sr,_=m.infer(ref_file=j['ref'],ref_text=j['rt'],gen_text=j['t'],file_wave=f"o/{j['k']}_{s}.wav",seed=s,speed=j.get('sp',.9),nfe_step=j.get('n',32),normalize_numbers=False,force_tashkeel=False,show_info=lambda *a:None)
            print(j['k'],s,round(len(w)/sr,2),'s en',round(time.time()-t),flush=True)
        except Exception as e: print(j['k'],'ERR',repr(e)[:300],flush=True)
