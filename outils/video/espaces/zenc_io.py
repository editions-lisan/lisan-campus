import struct,json
def st(p):
    n=struct.unpack('<Q',open(p,'rb').read(8))[0]; f=open(p,'rb'); f.seek(8); h=json.loads(f.read(n)); return {k:(p,8+n+v['data_offsets'][0],v['data_offsets'][1]-v['data_offsets'][0],v['shape'],v['dtype']) for k,v in h.items() if k!='__metadata__'}
