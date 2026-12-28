import sys,json
from faster_whisper import WhisperModel
import glob,os,subprocess,numpy as np
def au(f): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ar','16000','-ac','1','-f','f32le','-'],capture_output=True).stdout,np.float32)
m=WhisperModel(os.environ.get('WM','small'),compute_type='int8',cpu_threads=2)
R={}
for f in sys.argv[1:]:
    fr=os.path.basename(f).startswith('nar'); s,_=m.transcribe(au(f),language='fr' if fr else 'en',word_timestamps=True,beam_size=5); W=[(w.word.strip(),round(w.start,2),round(w.end,2)) for x in s for w in x.words]; R[f]=W; print(f,' '.join(f'{w}@{a}' for w,a,b in W) if fr else ' '.join(w for w,a,b in W)+f'  [{W[0][1]}–{W[-1][2]}]',flush=True)
json.dump(R,open('words.json','w'))
