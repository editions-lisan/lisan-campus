# convertit au vol (stdin) un safetensors fp32 en bf16, sans tout garder en mémoire
import torch,struct,json,sys,numpy as np
i=sys.stdin.buffer
def rd(n):
    b=bytearray(n); m=memoryview(b); p=0
    while p<n:
        k=i.readinto(m[p:p+(1<<24)]); 
        if not k: raise SystemExit('fin prématurée')
        p+=k
    return b
n=struct.unpack('<Q',rd(8))[0]; h=json.loads(rd(n)); h.pop('__metadata__',None); it=sorted(h.items(),key=lambda x:x[1]['data_offsets'][0]); o=open(sys.argv[1],'wb'); q={}; off=0
for k,v in it:
    l=(v['data_offsets'][1]-v['data_offsets'][0])//(2 if v['dtype']=='F32' else 1); q[k]={'dtype':'BF16','shape':v['shape'],'data_offsets':[off,off+l]}; off+=l
b=json.dumps(q).encode(); b+=b' '*((8-len(b)%8)%8); o.write(struct.pack('<Q',len(b))); o.write(b)
for k,v in it:
    d=rd(v['data_offsets'][1]-v['data_offsets'][0])
    if v['dtype']=='F32': d=torch.frombuffer(d,dtype=torch.float32).to(torch.bfloat16).view(torch.uint8).numpy().tobytes()
    o.write(d)
print('ok',sys.argv[1],off)
