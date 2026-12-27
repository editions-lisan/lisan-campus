// Musique originale, série des espaces · Arabe : oud (cordes doubles), qanun discret, darbouka douce ; mode nahawand sur ré. Base : kora (Karplus-Strong), balafon, calebasse, basse, nappe. gcc -O3 -march=native -ffast-math music.c -o music -lm ; ./music <durée> <t_reveal> <t_app> <t_id> <t_fin> out.f32
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#define SR 44100
static float *L,*R; static long N; static unsigned s=1812;
static float rnd(){ s=s*1664525u+1013904223u; return (s>>8)/8388608.f-1.f; }
static void add(long i,float x,float pan){ if(i>=0&&i<N){ L[i]+=x*sqrtf(.5f*(1-pan)); R[i]+=x*sqrtf(.5f*(1+pan)); } }
static void kora(double t,double f,float v,float pan){ // corde pincée, caisse résonnante
  double P=SR/f; int n=(int)P; float fr=P-n+.5f; if(fr>=1){n++;fr-=1;} static float b[4096]; float lp=0; for(int i=0;i<n;i++){ float x=rnd(); lp+=.38f*(x-lp); b[i]=lp; }
  { float m=0; for(int i=0;i<n;i++)m+=b[i]; m/=n; for(int i=0;i<n;i++)b[i]-=m; }
  int pk=n/4; static float c[4096]; for(int i=0;i<n;i++)c[i]=b[i]-.7f*b[(i+n-pk)%n]; memcpy(b,c,n*sizeof(float));
  long a=t*SR,len=SR*3.2; float ap=0,px=0,h=0; double g=pow(.001,1.0/(f*2.9)); float C=(1-fr)/(1+fr); int k=0; float r1=0,r2=0; double w=2*M_PI*145/SR,rr=.991;
  for(long i=0;i<len;i++){ float y=b[k]; int k2=(k+1)%n; float av=.5f*(b[k]+b[k2])*g; float o=C*av+px-C*ap; px=av; ap=o; b[k]=o; k=k2;
    float e=i<40?i/40.f:1; float res=y*.06f+2*rr*cos(w)*r1-rr*rr*r2; r2=r1; r1=res; add(a+i,(y*.9f+res*.35f)*v*e*(1-(float)i/len),pan); } }
static void oud(double t,double f,float v,float pan){ kora(t,f*1.0013,v*.62f,pan-.06f); kora(t+.007,f*.9988,v*.55f,pan+.06f); }
static void dum(double t,float v){ long a=t*SR,len=SR*.4; for(long i=0;i<len;i++){ double q=(double)i/SR; add(a+i,(sin(2*M_PI*(82*q+1.6*(1-exp(-q*30))))*exp(-q*10)+.06f*rnd()*exp(-q*120))*v,.05);} }
static void tek(double t,float v){ long a=t*SR,len=SR*.16; float p=0; for(long i=0;i<len;i++){ double q=(double)i/SR; float x=rnd(),h=x-p; p=x; add(a+i,(.55f*h*exp(-q*85)+.5f*sin(2*M_PI*385*q)*exp(-q*42)+.25f*sin(2*M_PI*910*q)*exp(-q*60))*v,.18);} }
static void bala(double t,double f,float v,float pan){ long a=t*SR,len=SR*.7; for(long i=0;i<len;i++){ double q=(double)i/SR; float e=exp(-q*8),e2=exp(-q*26); float x=sin(2*M_PI*f*q)*e+.35f*sin(2*M_PI*f*3.98*q)*e2+.12f*sin(2*M_PI*f*9.2*q)*exp(-q*60); x+=.05f*rnd()*exp(-q*200); add(a+i,x*v*(i<30?i/30.f:1),pan);} }
static void bass(double t,double f,float v,double d){ long a=t*SR,len=SR*d; for(long i=0;i<len;i++){ double q=(double)i/SR; float e=(1-exp(-q*60))*exp(-q*1.6)*(1-q/d); add(a+i,(sin(2*M_PI*f*q)+.25f*sin(4*M_PI*f*q))*e*v,0);} }
static void cala(double t,float v){ long a=t*SR,len=SR*.35; for(long i=0;i<len;i++){ double q=(double)i/SR; double f=62+70*exp(-q*38); add(a+i,(sin(2*M_PI*f*q)*exp(-q*13)+.12f*rnd()*exp(-q*160))*v,-.05);} }
static void shak(double t,float v,float pan){ long a=t*SR,len=SR*.09; float p=0; for(long i=0;i<len;i++){ double q=(double)i/SR; float x=rnd(),h=x-p; p=x; add(a+i,h*v*(q<.02?q/.02:exp(-(q-.02)*55)),pan);} }
static void pad(double t,double d,double f,float v,float pan){ long a=t*SR,len=SR*d; double ph=(rnd()+1)*3; for(long i=0;i<len;i++){ double q=(double)i/SR; float e=pow(sin(M_PI*q/d),1.3); float x=0; for(int k=1;k<=4;k++)x+=sin(2*M_PI*f*k*(1+.0016*(k%2?1:-1))*q+ph*k+.3*sin(2*M_PI*.17*q))/(k*k); add(a+i,x*e*v,pan);} }
static double hz(int m){ return 440*pow(2,(m-69)/12.0); }
int main(int c,char**v){ double T=atof(v[1]),tR=atof(v[2]),tA=atof(v[3]),tI=atof(v[4]),tF=atof(v[5]); N=(T+1)*SR; L=calloc(N,4); R=calloc(N,4);
  double bpm=88, b=60/bpm, bar=4*b; // grille calée pour qu'une mesure commence au dévoilement
  double off=fmod(tR,bar)-bar;
  // fa majeur pentatonique élargi (accordage de kora) : F  Dm  Bb  C
  int ro[4]={38,34,43,45}; int ch[4][3]={{50,57,65},{53,58,62},{50,58,62},{52,57,61}};
  int ar[4][8]={{50,57,62,65,64,62,57,62},{53,58,62,65,62,58,65,62},{50,55,62,67,65,62,58,62},{52,57,61,64,67,64,61,57}};
  int me[4][8]={{69,0,70,69,0,67,65,64},{65,0,67,65,62,0,65,0},{67,0,69,70,0,69,67,65},{64,0,65,64,61,0,57,0}};
  int k=0; for(double t=off;t<T;t+=bar,k++){ int h=k%4; double E=t+.02; int full=E>=tR-.1&&E<tF-.1, app=E>=tA-.1&&E<tI-.1, id=E>=tI-.1; if(t+bar<0)continue;
    for(int j=0;j<3;j++) pad(t-.3,bar+1.4,hz(ch[h][j]),(id||full?.052:.042),(j-1)*.5);
    pad(t-.3,bar+1.4,hz(ro[h]+12),.05,0);
    for(int j=0;j<16;j++){ double q=t+j*b/4+((j&1)?.012:0); if(q<.25||q>T-3.2)continue; int n=ar[h][(j/2)%8]; float ve=(j%8==0?.34:.22)*(1+.12*rnd()); if(E<tR-.1){ if(j%4==2||j%2) continue; ve*=.95; } else if(j%2) { if(rnd()<.25) continue; n+= (j%4==1)?0:12; ve*=.5; if(n>84)n-=12; }
      oud(q+.004*rnd(),hz(n),ve,((n%5)-2)*.22); }
    if(E>=tR-.1||id) for(int j=0;j<8;j++){ int n=me[h][j]; double q=t+j*b/2; if(!n||q>T-3)continue; if(app){ bala(q,hz(n-12),.13,.35); } else if(k%2==0||id) { oud(q,hz(n),.30,-.25); if(id) kora(q+.01,hz(n+12),.07,.4); }; }
    if(E>=tR-.1&&t<T-4){ bass(t,hz(ro[h]),.34,b*1.9); bass(t+2.5*b,hz(ro[h]+(h==3?0:7)),.22,b*1.4); }
    if(full&&t<tF-.2){ dum(t,.40); tek(t+.5*b,.10); tek(t+1.5*b,.12); dum(t+2*b,.34); tek(t+3*b,.12); if(k%4==3){tek(t+3.5*b,.08);tek(t+3.75*b,.07);} for(int j=0;j<16;j++) shak(t+j*b/4+((j&1)?.012:0),(j%4==2?.085:.04),.25); }
  }
  // accord final
  double e=T-3.1; int F[7]={38,50,57,62,66,69,74}; for(int j=0;j<7;j++) oud(e+j*.09,hz(F[j]),.36,(j-3)*.2); bass(e,hz(38),.3,3);
  // réverbération de Schroeder légère
  int d1[4]={1557,1617,1491,1422},d2[4]={1580,1640,1514,1445}; float *W=calloc(N,4),*V=calloc(N,4);
  for(int ch2=0;ch2<2;ch2++){ float*in=ch2?R:L,*o=ch2?V:W; int*d=ch2?d2:d1; for(int j=0;j<4;j++){ float*bf=calloc(d[j],4); int p=0; float lp=0; for(long i=0;i<N;i++){ float y=bf[p]; lp=y*.7f+lp*.3f; bf[p]=in[i]*.25f+lp*.84f; p=(p+1)%d[j]; o[i]+=y; } free(bf);} int A[2]={556,441}; for(int j=0;j<2;j++){ float*bf=calloc(A[j],4); int p=0; for(long i=0;i<N;i++){ float y=bf[p]-.5f*o[i]; bf[p]=o[i]+.5f*y; o[i]=y; p=(p+1)%A[j]; } free(bf);} }
  FILE*f=fopen(v[6],"wb"); long M=T*SR; for(long i=0;i<M;i++){ float g=fmin(1,i/(1.2*SR))*fmin(1,(M-i)/(1.0*SR)); float o[2]={(L[i]+.42f*W[i])*g,(R[i]+.42f*V[i])*g}; fwrite(o,4,2,f);} fclose(f); return 0; }
