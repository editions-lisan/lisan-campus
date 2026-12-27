import torch,json,numpy as np,glob,struct
from transformers import AutoTokenizer,AutoConfig,Qwen3Model
torch.set_num_threads(2); J=json.load(open('scenes.json')); D=torch.bfloat16
def st(p):
    n=struct.unpack('<Q',open(p,'rb').read(8))[0]; f=open(p,'rb'); f.seek(8); h=json.loads(f.read(n)); return {k:(p,8+n+v['data_offsets'][0],v['data_offsets'][1]-v['data_offsets'][0],v['shape'],v['dtype']) for k,v in h.items() if k!='__metadata__'}
I={}
for p in sorted(glob.glob('zi/te/m*.safetensors')): I.update(st(p))
def rd(k):
    p,o,l,s,dt=I[k]; return torch.from_numpy(np.fromfile(p,np.uint8,l,offset=o)).view({'BF16':torch.bfloat16,'F16':torch.float16,'F32':torch.float32}[dt]).view(s).to(D)
c=AutoConfig.from_pretrained('zi/te'); c._attn_implementation='sdpa'
with torch.device('meta'): m=Qwen3Model(c)
m.rotary_emb=type(m.rotary_emb)(c)
def fill(mod,pre): mod.load_state_dict({k:rd(pre+k) for k in mod.state_dict()},assign=True)
fill(m.embed_tokens,'model.embed_tokens.'); fill(m.norm,'model.norm.')
for i,l in enumerate(m.layers):
    l.register_forward_pre_hook(lambda mod,a,i=i:fill(mod,f'model.layers.{i}.'))
    l.register_forward_hook(lambda mod,a,o:(mod.to_empty(device='meta'),None)[1])
tk=AutoTokenizer.from_pretrained('zi/tok'); T=[k for k in J if isinstance(J[k],dict)]
P=[tk.apply_chat_template([{'role':'user','content':J[k]['p']+J['style']}],tokenize=False,add_generation_prompt=True,enable_thinking=True) for k in T]
x=tk(P,padding='max_length',max_length=256,truncation=True,return_tensors='pt'); mk=x.attention_mask.bool()
with torch.inference_mode(): h=m(input_ids=x.input_ids,attention_mask=x.attention_mask,output_hidden_states=True).hidden_states[-2]
torch.save({k:h[i][mk[i]].clone() for i,k in enumerate(T)},'zemb.pt'); print({k:int(mk[i].sum()) for i,k in enumerate(T)})
