import sys,subprocess,numpy as np,os,json
from faster_whisper import WhisperModel
m=WhisperModel(os.environ.get('WM','/home/claude/vox/wt'),compute_type='int8',cpu_threads=2); L=os.environ.get('LG','ar'); R={}
for f in sys.argv[1:]:
    a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ar','16000','-ac','1','-f','f32le','-'],capture_output=True).stdout,np.float32)
    s,_=m.transcribe(a,language=L,word_timestamps=True,beam_size=5); W=[(w.word.strip(),round(w.start,2),round(w.end,2),round(w.probability,2)) for x in s for w in x.words]; R[f]=W
    # hauteur médiane
    import librosa; f0=librosa.yin(np.pad(a,(0,1)),fmin=60,fmax=400,sr=16000); e=librosa.feature.rms(y=np.pad(a,(0,1)))[0]; n=min(len(f0),len(e)); v=f0[:n][e[:n]>e.max()*.25]
    print(f,'F0',round(float(np.median(v))),'|',' '.join(f'{w}@{a}({p})' for w,a,b,p in W),flush=True)
json.dump(R,open('w.json','w'),ensure_ascii=False)
