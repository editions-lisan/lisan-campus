// musique originale : guitares highlife, balafon, basse, percussions légères — ./music T gene autre marche puis plein fin sortie.f32
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#define SR 44100
static float *L,*R;static long N;static double T;static unsigned s=7;static double rn(){s=s*1664525u+1013904223u;return s/2147483648.0-1;}
static double hz(double n){return 440*pow(2,(n-69)/12);}
static void add(long i,double v,double p){if(i<0||i>=N)return;L[i]+=v*sqrt(.5*(1-p));R[i]+=v*sqrt(.5*(1+p));}
static void pluck(double t,double n,double d,double a,double p,double br){double f=hz(n);double per=SR/f;int m=(int)per;double fr=per-m;static float b[4096];double lp=0;for(int i=0;i<=m;i++){lp+=br*(rn()-lp);b[i]=lp;}double mean=0;for(int i=0;i<=m;i++)mean+=b[i];mean/=m+1;double pk=0;for(int i=0;i<=m;i++){b[i]-=mean;if(fabs(b[i])>pk)pk=fabs(b[i]);}
 long i0=t*SR,len=d*SR;int k=0;double prev=0,ap=0,xp=0,g=pow(.001,per/SR/(d*1.15)),c=(1-(fr))/(1+(fr));for(long i=0;i<len;i++){double x=b[k]/pk;double y=.5*(x+prev);prev=x;double z=c*y+xp-c*ap;xp=y;ap=z;b[k]=z*g*pk;k=(k+1)%m;double e=i<60?i/60.:1;if(i>len-900)e*=(len-i)/900.;add(i0+i,x*a*e,p);}}
static void bala(double t,double n,double a,double p){double f=hz(n);long i0=t*SR,len=.9*SR;for(long i=0;i<len;i++){double q=i/(double)SR;double v=sin(2*M_PI*f*q)*exp(-q*7)+.33*sin(2*M_PI*f*3.93*q)*exp(-q*19)+.10*sin(2*M_PI*f*9.2*q)*exp(-q*42)+.05*sin(2*M_PI*f*2.0*q+3*sin(2*M_PI*170*q))*exp(-q*12);add(i0+i,v*a*(i<40?i/40.:1),p);}}
static void bass(double t,double n,double d,double a){double f=hz(n);long i0=t*SR,len=d*SR;for(long i=0;i<len;i++){double q=i/(double)SR,e=(1-exp(-q*220))*exp(-q*2.6);if(i>len-1200)e*=(len-i)/1200.;double v=sin(2*M_PI*f*q)+.42*sin(4*M_PI*f*q)*exp(-q*4)+.16*sin(6*M_PI*f*q)*exp(-q*9);add(i0+i,tanh(v*1.2)*a*e,0);}}
static void kick(double t,double a){long i0=t*SR,len=.26*SR;double ph=0;for(long i=0;i<len;i++){double q=i/(double)SR;ph+=2*M_PI*(48+95*exp(-q*38))/SR;add(i0+i,sin(ph)*exp(-q*13)*a,0);}}
static void shak(double t,double a,double p,double d){long i0=t*SR,len=d*SR;double h=0,x1=0;for(long i=0;i<len;i++){double q=i/(double)SR,x=rn();h=.72*(h+x-x1);x1=x;double e=sin(M_PI*fmin(1,q/d));add(i0+i,h*a*e*e,p);}}
static void clap(double t,double a){for(int k=0;k<3;k++){long i0=(t+k*.011)*SR,len=.13*SR;double b=0,c=0;for(long i=0;i<len;i++){double q=i/(double)SR,x=rn();b+=.34*(x-b);c+=.09*(b-c);add(i0+i,(b-c)*a*exp(-q*(k==2?26:70)),.12);}}}
static void wood(double t,double f,double a,double p){long i0=t*SR,len=.09*SR;for(long i=0;i<len;i++){double q=i/(double)SR;add(i0+i,(sin(2*M_PI*f*q)+.4*sin(2*M_PI*f*2.7*q))*exp(-q*58)*a,p);}}
int main(int c,char**v){T=atof(v[1]);double G=atof(v[2]),A=atof(v[3]),M=atof(v[4]),P=atof(v[5]),B=atof(v[6]),F=atof(v[7]);N=(T+1)*SR;L=calloc(N,4);R=calloc(N,4);double bt=60./106,bar=4*bt;
 int ch[4][3]={{62,66,69},{62,67,71},{61,64,69},{62,67,71}};int bs[4]={38,43,45,43};
 // la grille est calée sur A (reprise), et recalée sur B (la bulle pleine)
 double seg[3][2]={{0,G},{A,P},{B,T-2.2}};
 for(int sg=0;sg<3;sg++){double a=seg[sg][0],z=seg[sg][1];int nb=0;for(double t=a;t<z-.05;t+=bar,nb++){int k=nb%4;int full=sg==2||(sg==1&&t>M-bar*.6),mid=sg==1&&t>A+bar*1.8;int*C=ch[k];
  #define IN(x) ((x)<z-.04)
  // guitare 1 : arpège syncopé en tierces
  int pt[10]={0,3,4,6,7,9,10,12,13,15},no[10]={0,1,2,1,2,0,2,1,2,1},oc[10]={12,12,12,12,12,24,12,12,12,12};
  for(int i=0;i<10;i++){double q=t+pt[i]*bt/4;if(pt[i]%2)q+=.012;if(!IN(q))continue;pluck(q,C[no[i]]+oc[i],.75,(.17+.05*(pt[i]%4==0))*(sg==0?1:.9),-.42,.55);if(full&&i%2==0)pluck(q+.004,C[(no[i]+1)%3]+oc[i],.6,.09,-.3,.5);}
  // guitare 2 : contretemps étouffés
  if(mid||full)for(int i=0;i<4;i++){double q=t+(i+.5)*bt;if(IN(q))for(int j=0;j<3;j++)pluck(q+j*.007,C[j]+(j==0?12:0),.16,.10,.45,.7);}
  if(sg||nb>0){int bp[5]={0,6,8,11,14};double bi[5]={0,0,7,0,-5};for(int i=0;i<5;i++){double q=t+bp[i]*bt/4;if(IN(q)&&(mid||full||i==0||i==2))bass(q,bs[k]+bi[i],bt*(i==0?1.2:.6),full?.27:.22);}}
  for(int i=0;i<16;i++){double q=t+i*bt/4+(i%2?.014:0);if(IN(q)&&(sg||nb>0))shak(q,(i%4==2?.055:.026)*(full?1:.7),.35,i%4==2?.07:.045);}
  if(mid||full){int kp[4]={0,7,8,14};for(int i=0;i<(full?4:3);i+=1)if(IN(t+kp[i]*bt/4))kick(t+kp[i]*bt/4,i%2?.26:.42);if(full){if(IN(t+bt))clap(t+bt,.38);if(IN(t+3*bt))clap(t+3*bt,.38);}}
  if(full){int w[5]={0,3,6,10,12};for(int i=0;i<5;i++)if(IN(t+w[i]*bt/4))wood(t+w[i]*bt/4,1180,.055,-.6);}
  // balafon : petite réponse chantante
  if(full||(mid&&k%2==1)){int mt[4][7]={{0,2,3,6,8,10,14},{0,3,4,6,10,12,-1},{0,2,4,7,8,11,14},{2,3,6,8,12,-1,-1}},mn[4][7]={{78,81,83,81,78,76,74},{79,78,79,83,81,79,0},{76,79,81,85,83,81,79},{79,78,76,74,71,0,0}};for(int i=0;i<7;i++)if(mt[k][i]>=0){double q=t+mt[k][i]*bt/4;if(IN(q))bala(q,mn[k][i],full?.12:.08,.38);}}
 }}
 // accroc de la scène muette : une corde étouffée, puis plus rien ; petite note seule sur « Puis, un matin »
 pluck(G,49,.5,.30,0,.35);pluck(G+.02,50,.4,.22,.1,.3);
 for(int i=0;i<4;i++){double q=P+.2+i*1.1;if(q<B-.6){pluck(q,(int[]){74,78,81,78}[i],1.6,.15,-.2+.13*i,.4);}}
 // montée vers la bulle pleine
 for(int i=0;i<12;i++){double q=B-bt*1.5+i*bt/8;shak(q,.012+.0045*i,.2*(i%2?1:-1),.05);}
 // accord final
 double e=T-2.2;int fc[6]={50,57,62,66,69,74};for(int i=0;i<6;i++)pluck(e+i*.028,fc[i]+12*(i<1?0:0),2.1,.20,(i-3)*.18,.5);bass(e,38,1.6,.28);kick(e,.4);for(int i=0;i<4;i++)bala(e+.18+i*.10,(int[]){78,81,86,90}[i],.09,.3);
 // réverbération courte
 int dl[6]={1427,1913,2309,2791,3181,3701};static float bL[6][4096],bR[6][4096];float *x=malloc(N*4),*y=malloc(N*4);memcpy(x,L,N*4);memcpy(y,R,N*4);for(int k=0;k<6;k++){int p=0,q=0;double lo=0,ro=0;int a=dl[k],b=dl[k]+37;for(long i=0;i<N;i++){double l=bL[k][p],r=bR[k][q];lo+=.45*(l-lo);ro+=.45*(r-ro);bL[k][p]=x[i]*.5+y[i]*.2+lo*.62;bR[k][q]=y[i]*.5+x[i]*.2+ro*.62;p=(p+1)%a;q=(q+1)%b;L[i]+=l*.055;R[i]+=r*.055;}}
 FILE*f=fopen(v[8],"wb");for(long i=0;i<N;i++){float o[2]={L[i],R[i]};fwrite(o,4,2,f);}fclose(f);return 0;}
