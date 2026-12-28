# Remet sur la voix harmonisée l'attaque nette de la voix d'origine (enveloppe d'énergie), puis l'éclat des consonnes sourdes
import numpy as np,soundfile as sf,subprocess,sys
def rd(f,r=44100): 
    p=subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(r),'-f','f32le','-'],capture_output=True).stdout;return np.frombuffer(p,np.float32).astype(float)
def env(x,r,ms=6):
    w=np.hanning(int(ms*r/1000)|1);w/=w.sum();return np.sqrt(np.convolve(x*x,w,'same'))+1e-5
def attaque(orig,conv,out,force=1.0,r=44100):
    o,c=rd(orig),rd(conv);n=min(len(o),len(c));o,c=o[:n],c[:n]
    eo,ec=env(o,r),env(c,r);k=np.percentile(ec,97)/np.percentile(eo,97)
    g=np.clip(eo*k/ec,10**(-30/20),10**(9/20))**force
    y=c*g
    # éclat : les 10 premières ms de chaque attaque brusque viennent de l'original, au-dessus de 700 Hz
    X=np.fft.rfft(o);f=np.fft.rfftfreq(n,1/r);X[f<700]*=(f[f<700]/700)**2;hf=np.fft.irfft(X,n)*k
    e5=eo[::int(.004*r)];db=20*np.log10(e5/np.percentile(eo,97));i=1
    while i<len(db)-3:
        if db[i+2]-db[i-1]>18 and db[i+2]>-24:
            s=int((i-1)*.004*r);m=np.zeros(n);L=int(.03*r);m[s:s+L]=np.hanning(2*L)[L:][:len(m[s:s+L])];y+=2.2*hf*m;i+=20
        i+=1
    sf.write(out,np.clip(y*.9/max(1,np.abs(y).max()),-1,1),r)
if __name__=='__main__': attaque(*sys.argv[1:4])
