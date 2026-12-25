#version 300 es
precision highp float;
uniform vec2 R;uniform float t,p,T;uniform int S;uniform sampler2D D,N,K;out vec4 o;
#define sat(x) clamp(x,0.,1.)
#define ss smoothstep
float h(vec2 a){a=fract(a*vec2(123.34,456.21));a+=dot(a,a+45.32);return fract(a.x*a.y);}
float h3(vec3 a){a=fract(a*vec3(.1031,.1030,.0973));a+=dot(a,a.yxz+33.33);return fract((a.x+a.y)*a.z);}
float n2(vec2 a){vec2 i=floor(a),f=fract(a);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float n3(vec3 a){vec3 i=floor(a),f=fract(a);f=f*f*(3.-2.*f);
 return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+1.),f.x),f.y),f.z);}
float f2(vec2 a){float s=0.,w=.5;for(int i=0;i<5;i++){s+=w*n2(a);a=a*2.03+7.1;w*=.5;}return s;}
float f3(vec3 a){float s=0.,w=.5;for(int i=0;i<5;i++){s+=w*n3(a);a=a*2.03+7.1;w*=.5;}return s;}
float rid(vec3 a){float s=0.,w=.5;for(int i=0;i<4;i++){s+=w*(1.-abs(2.*n3(a)-1.));a=a*2.1+3.7;w*=.5;}return s;}
vec2 vor(vec2 a){vec2 i=floor(a),f=fract(a);float d=9.,e=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),r=g+vec2(h(i+g),h(i+g+31.))-f;float q=dot(r,r);if(q<d){e=d;d=q;}else e=min(e,q);}return vec2(sqrt(d),sqrt(e)-sqrt(d));}
mat2 rt(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float cap(vec2 q,vec2 a,vec2 b,float r){vec2 u=q-a,v=b-a;return length(u-v*sat(dot(u,v)/dot(v,v)))-r;}
float box(vec2 q,vec2 b,float r){vec2 d=abs(q)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
vec3 stars(vec2 q,float a){vec3 c=vec3(0);for(int i=0;i<3;i++){vec2 g=q*(26.+float(i)*22.),k=floor(g),f=fract(g)-.5;float r=h(k+float(i)*17.3);if(r>.8){vec2 w=(vec2(h(k+3.),h(k+9.))-.5)*.7;c+=ss(.11,.0,length(f-w))*(r-.8)*5.*(.65+.35*sin(T*2.5+r*90.))*mix(vec3(.7,.82,1),vec3(1,.9,.75),h(k+5.));}}
 vec3 m=texture(K,vec2(.42+q.x*.22,.5+q.y*.2)).rgb;return (c*1.15+m*m*2.2+m*.12)*a;}
// Tierra: l posición local, luz L, li intensidad, hielo 0..1, ciudad 0..1, amb luz de estrellas
vec4 tierra(vec2 q,vec2 c,float r,float ro,vec3 L,float li,float hi,float ci,float amb){vec2 l=(q-c)/r;float d2=dot(l,l),d=sqrt(d2);vec3 g=vec3(.25,.55,1.)*pow(sat(1.-(d-1.)*4.),4.)*step(1.,d)*(li*(.35+.65*sat(dot(normalize(vec3(l,.2)),L)*.7+.4))+amb*.8);
 if(d>=1.)return vec4(g,0.);float z=sqrt(1.-d2);vec3 n=vec3(l,z),m=n;m.yz=rt(.34)*m.yz;m.xz=rt(ro)*m.xz;vec2 u=vec2(atan(m.x,m.z)/6.28318+.5,asin(clamp(m.y,-1.,1.))/3.14159+.5);
 float lod=log2(4096./(r*R.x*6.28))+.2;vec3 a=textureLod(D,u,lod).rgb;a=pow(a,vec3(1.15))*1.35;float cl=ss(.5,.78,f3(m*3.2+vec3(T*.02,0,0))+.12*n3(m*18.));
 float e=ss(-.06,.07,abs(m.y)+.42*(f3(m*4.)-.5)-(1.12-hi*1.45));float gr=dot(a,vec3(.33));vec3 ic=mix(vec3(.55,.72,.95),vec3(.95,.98,1.),sat(gr*1.4+.35*f3(m*14.)));float ck=1.-ss(.0,.05,abs(f3(m*9.)-.5));ic*=1.-.25*ck;
 a=mix(a,ic,e);a=mix(a,vec3(1),cl*.8*(1.-hi*.7));float df=sat(dot(n,L)*1.15+.05);vec3 k=a*df*li;k+=a*amb*(.18+1.25*sat(dot(n,normalize(vec3(-.5,.55,.65)))))*mix(vec3(.75,.88,1.1),vec3(.8,.92,1.05),e);
 vec3 nn=textureLod(N,u,lod).rgb;nn=pow(sat(nn-.09),vec3(1.2));k+=nn*vec3(3.4,2.4,1.2)*ci*(1.-df*li)*(1.-cl*.6);
 k+=vec3(.3,.6,1.)*pow(1.-z,3.)*(li*sat(dot(n,L)+.35)+amb*1.4);return vec4(k,ss(1.,.985,d));}
// Sol: on 1 encendido, 0 apagado
vec4 sol(vec2 q,vec2 c,float r,float on){vec2 l=(q-c)/r;float d=length(l);float a=atan(l.y,l.x);
 float ray=.75+.5*n2(vec2(a*5.,T*.5))+.35*n2(vec2(a*13.,-T*.7));vec3 g=vec3(1.,.42,.09)*(pow(sat(1.9/(d+.9)-.34),3.)*ray*1.5+.22/(d*d+.2)*1.)*on*step(1.,d);
 if(d>=1.)return vec4(g+vec3(.5,.07,.02)*pow(sat(1.-(d-1.)*7.),3.)*(1.-on)*.5,0.);float z=sqrt(1.-d*d);vec3 n=vec3(l,z);n.xz=rt(T*.07)*n.xz;float f=f3(n*3.5+f3(n*5.+T*.18)*1.6+T*.07),rr=rid(n*4.5+T*.05);
 vec3 v=mix(vec3(.75,.1,.0),vec3(1.,.5,.05),ss(.25,.55,f));v=mix(v,vec3(1.,.9,.5),ss(.5,.72,f+.12*rr));v*=1.05+.6*pow(1.-z,2.);
 vec3 m=mix(vec3(.045,.03,.03),vec3(.11,.075,.07),f)*(.35+z)+vec3(1.,.16,.02)*pow(sat(rr*1.12),9.)*.9+vec3(.6,.1,.03)*pow(1.-z,4.)*.35;
 return vec4(mix(m,v,on),1.);}
float persona(vec2 u){float d=length(u-vec2(0,.9))-.095;d=min(d,cap(u,vec2(0,.73),vec2(0,.45),.115));d=min(d,cap(u,vec2(-.055,.42),vec2(-.07,.03),.05));d=min(d,cap(u,vec2(.055,.42),vec2(.07,.03),.05));d=min(d,cap(u,vec2(-.13,.72),vec2(-.17,.42),.036));return min(d,cap(u,vec2(.13,.72),vec2(.17,.42),.036));}
float arbol(vec2 u){float w=.05*(n2(u*14.)-.5)+.05*(n2(u*30.)-.5);float d=length(u-vec2(0,.72))-.25;d=min(d,length(u-vec2(-.2,.58))-.18);d=min(d,length(u-vec2(.2,.56))-.19);d=min(d,length(u-vec2(.04,.95))-.16);return d+w;}
// Paisaje: dia 0..1, luna 0..1, disco del sol 0..1, nieve 0..1
vec3 paisaje(vec2 q,float dia,float lu,float so,float ni){float H=-.2;vec2 sp=vec2(.17,.36);
 vec3 c=mix(vec3(.62,.82,1.),vec3(.1,.34,.78),sat((q.y-H)*1.2))*dia;float nu=ss(.48,.8,f2(vec2(q.x*2.2+T*.015,(q.y-H)*5.)));c=mix(c,vec3(1.,.98,.95)*dia,nu*.75*dia);
 c+=stars(q+vec2(.1,0),1.-dia)*ss(H,H+.25,q.y)*1.5+vec3(.035,.08,.16)*(1.-dia)*ss(.8,H,q.y);
 float sd=length(q-sp);c+=so*(vec3(1.,.93,.7)*(ss(.062,.05,sd)*2.+.05/(sd+.04)*.55)+vec3(1.,.8,.4)*.012/(sd*sd+.012)*.35);
 vec2 ml=(q-vec2(-.21,.31))/.085;float md=length(ml);if(md<1.){float mz=sqrt(1.-md*md);float cr=.62+.5*f2(ml*2.6+3.)-.3*ss(.32,.1,vor(ml*2.4).x);vec3 mc=vec3(.95,.95,.9)*cr*(.35+.65*mz);c=mix(c,mc*lu+vec3(.012,.018,.03)*(1.-lu),ss(1.,.95,md)*(1.-dia*.55));}else c+=vec3(.5,.6,.8)*.02/((md-1.)*(md-1.)+.12)*lu*(1.-dia);
 float am=dia+(1.-dia)*(.2+.1*lu+.24*ni);vec3 lt=mix(vec3(.45,.65,1.15),vec3(1.05,1.,.9),dia);
 float m1=H+.05+.12*f2(vec2(q.x*2.6+4.,1.))-.02;if(q.y<m1)c=mix(vec3(.2,.3,.42),vec3(.75,.85,1.),ni)*am*lt*(.8+.4*f2(q*9.))+vec3(.35,.5,.7)*.35*dia;
 // ciudad al fondo
 float bx=q.x*26.,bi=floor(bx),bh=H+.02+.13*pow(h(vec2(bi,3.)),1.6)*ss(.42,.1,abs(q.x+.08));if(q.y<bh&&q.y>H-.02&&fract(bx)>.08){c=mix(vec3(.02,.025,.045),vec3(.42,.5,.6),dia)*(.9+.2*h(vec2(bi,8.)));vec2 w=vec2(fract(bx)*4.,q.y*110.),wi=floor(w),wf=fract(w);if(wf.x>.25&&wf.y>.35&&h(wi+bi*7.)>.42)c+=vec3(1.,.72,.32)*(1.-dia)*1.1*(1.-ni);}
 float m2=H-.0+.03*sin(q.x*5.+1.)*.6;if(q.y<m2){float y=(m2-q.y);vec2 g=vec2(q.x/(y+.1),1./(y+.1));float gr=f2(g*vec2(9.,5.))*.6+f2(g*vec2(40.,14.))*.5;vec3 v=mix(vec3(.13,.32,.07),vec3(.42,.6,.18),gr);v=mix(v,vec3(.78,.88,1.)*(.75+.35*gr),ni);c=v*am*lt*(1.15-.55*sat(y));}
 float m3=-.47+.05*cos(q.x*3.);if(q.y<m3){float y=m3-q.y;float gr=f2(q*vec2(26.,40.))*.7+.4*n2(q*vec2(120.,60.));vec3 v=mix(vec3(.08,.24,.05),vec3(.36,.56,.15),gr);v=mix(v,vec3(.82,.91,1.)*(.7+.4*gr),ni);c=v*am*lt*(1.1-.8*sat(y*1.3));}
 for(int i=0;i<4;i++){float x=i==0?-.4:i==1?.41:i==2?-.24:.27,s=i<2?.3:.13,y=i<2?-.5:-.24;vec2 u=(q-vec2(x,y))/s;if(abs(u.x)<.6&&u.y>-.1&&u.y<1.3){if(cap(u,vec2(0,-.05),vec2(0,.5),.045)<0.)c=vec3(.2,.13,.08)*am*lt;float a=arbol(u);if(a<0.){float sh=ss(.3,-.2,u.y-.7-u.x*.4)*.5;vec3 v=mix(vec3(.1,.3,.07),vec3(.34,.56,.16),n2(u*22.)*.6+.4-sh);v=mix(v,vec3(.85,.93,1.),ni*ss(.3,.7,n2(u*9.)+u.y*.3));c=v*am*lt;}}}
 vec2 u=(q-vec2(.0,-.485))/.17;float pe=persona(u);if(pe<.03&&ni<.5){vec3 v=u.y>.82?vec3(.2,.13,.1):u.y>.43?vec3(.75,.18,.14):vec3(.13,.18,.32);c=mix(c,v*am*lt*1.1+vec3(.9,.8,.6)*.25*ss(.03,.0,abs(pe))*so,ss(.012,-.006,pe));}
 return c;}
vec3 nevar(vec2 q,vec3 c,float k){for(int i=0;i<5;i++){float s=5.+float(i)*4.;vec2 g=q*s+vec2(sin(T*.5+float(i))*.4,T*(1.5+float(i)*.25));vec2 b=floor(g),f=fract(g)-.5;float r=h(b+float(i)*13.);vec2 w=(vec2(h(b+2.),h(b+7.))-.5)*.6;c+=vec3(.75,.88,1.)*ss(.13,.02,length(f-w))*step(.45,r)*k*(.95-float(i)*.13);}return c;}
vec3 mar(vec2 q){float Y=.4,gi=ss(.0,.45,p)*.27;vec3 c;if(q.y>Y+.012*sin(q.x*20.+T)*(1.-ss(.0,.2,p))){c=stars(q,1.2)+vec3(.02,.05,.1);c=nevar(q,c,.5);
  float m=Y+.09*f2(vec2(q.x*3.,2.))*ss(.05,.4,p);if(q.y<m)c=vec3(.6,.75,.95)*(.35+.4*f2(q*18.));return c;}
 float dp=(Y-q.y);c=mix(vec3(.03,.2,.36),vec3(.004,.02,.06),sat(dp*1.1));c+=vec3(.05,.25,.4)*.3*f2(vec2(q.x*4.+T*.1,q.y*3.-T*.05))*sat(1.-dp);
 float fo=-.62+.1*f2(vec2(q.x*4.,5.));for(int i=0;i<3;i++){float x=float(i-1)*.29+.03,hy=-.5+.05*float(i==1);vec2 u=q-vec2(x,hy);float y=u.y;if(y>0.){float w=.02+y*.16;float s=f2(vec2(u.x*16.+sin(y*14.-T*2.)*.5,y*9.-T*1.6));float a=ss(w*2.2,0.,abs(u.x+.03*sin(y*10.-T*1.5)))*ss(.62,.0,y)*ss(.25,.75,s+.25);c+=mix(vec3(1.,.42,.08),vec3(.12,.25,.32),sat(y*2.4))*a*1.5;}c+=vec3(1.,.35,.06)*.004/(dot(u,u)+.006)*(.8+.2*sin(T*5.+x*9.));if(abs(u.x)<.026+.02*sat(-y*4.)+.012*n2(q*50.)&&y<0.)c=vec3(.13,.075,.05)*(.6+n2(q*60.))+vec3(1.,.3,.05)*ss(-.07,0.,y)*.6;}
 if(q.y<fo)c=vec3(.09,.075,.075)*(.5+f2(q*24.))+vec3(.5,.16,.04)*ss(-.12,0.,q.y-fo)*.35;
 for(int i=0;i<4;i++){float k=float(i);vec2 u=q-vec2(-.3+.21*k+.03*sin(T*.7+k*2.),-.2+.16*sin(k*2.4)+.035*sin(T*1.1+k));u/=.055+.012*k*.5;float a=length(u*vec2(1.,1.25));vec3 jc=i%2==0?vec3(.35,.85,1.):vec3(.95,.45,1.);if(u.y>-.05)c+=jc*(ss(1.,.9,a)*.28+ss(.14,.0,abs(a-.93))*.6);for(int j=-2;j<3;j++){float x=float(j)*.34;if(u.y<0.&&u.y>-2.4)c+=jc*ss(.09,.0,abs(u.x-x-.16*sin(u.y*3.+T*2.4+float(j))))*.4*ss(-2.4,-.2,u.y);}c+=jc*.025/(a*a+.25);}
 float ib=Y-gi+.035*(f2(vec2(q.x*7.,3.))-.5)*ss(0.,.1,gi);if(q.y>ib){vec2 v=vor(q*vec2(7.,9.)+f2(q*6.));float ck=ss(.09,.0,v.y);c=mix(vec3(.3,.62,.85),vec3(.82,.94,1.),sat((q.y-ib)*4.))*(.42+.4*f2(q*13.))+vec3(.75,.93,1.)*ck*.4;c+=vec3(.5,.85,1.)*ss(.018,.0,q.y-ib)*.6;}
 return c;}
vec3 bunker(vec2 q){float Y=.44;if(q.y>Y+.03*f2(vec2(q.x*5.,1.)))return nevar(q,stars(q,1.2)+vec3(.02,.04,.09),.6);float dp=Y-q.y;vec2 v=vor(q*vec2(9.,13.)+f2(q*5.)*1.5);vec3 c=mix(vec3(.15,.12,.12),vec3(.11,.05,.035),sat(dp))*(.55+.7*f2(q*15.))*(1.-.45*ss(.1,.0,v.y));if(dp<.05)c=vec3(.7,.83,1.)*(.35+.3*f2(q*20.));
 float my=-.56+.03*sin(q.x*9.+T)+.05*f2(vec2(q.x*5.+T*.2,T*.1));float lv=ss(.0,.2,-(q.y-my));c+=vec3(1.,.27,.03)*ss(.5,.0,q.y-my)*.32*(.8+.2*sin(T*2.));if(q.y<my){float f=rid(vec3(q*6.,T*.15));c=mix(vec3(.35,.04,0.),vec3(1.,.62,.12),pow(f,2.2)*1.35)+vec3(1.,.5,.1)*ss(.03,.0,my-q.y);}
 float sx=abs(q.x);if(sx<.022&&q.y<Y+.05&&q.y>-.3){c=vec3(.1,.1,.12);float e=-.3+mod(T*.16,.74);c+=vec3(1.,.8,.4)*ss(.03,.0,abs(q.y-e))*1.2;}
 for(int k=-1;k<2;k+=2){float x=float(k)*.38;if(abs(q.x-x)<.013&&q.y<.2&&q.y>my-.02){c=vec3(.25,.12,.08)+vec3(1.,.4,.06)*ss(.5,1.,fract(q.y*7.-T*1.3))*1.2;}}
 for(int j=0;j<3;j++)for(int i=0;i<2;i++){vec2 ce=vec2(i==0?-.2:.2,.24-float(j)*.23);vec2 u=q-ce;float ap=ss(.02+.1*float(j*2+i),.12+.1*float(j*2+i),p+.12);float b=box(u,vec2(.165,.085),.02);c+=vec3(1.,.6,.22)*.0035/(b*b+.004)*step(0.,b)*ap*.35;if(b<0.){int id=j*2+i;vec3 w=id==1||id==4?vec3(.55,.25,.75):vec3(1.,.72,.4);c=w*(.16+.62*ap*ss(.2,.0,length((u-vec2(0,.07))*vec2(.7,1.))));if(b>-.007)c=vec3(.3,.27,.27);
   if(id==1||id==4){for(int m=-3;m<4;m++){vec2 e=u-vec2(float(m)*.043,-.075);float g=min(cap(e,vec2(0),vec2(.0,.045),.003),length((e-vec2(.0,.05))*vec2(.8,1.4))-.016);if(g<0.)c=vec3(.18,.62,.22)*(.4+.8*ap);}}
   else for(int m=-1;m<2;m++){vec2 e=(u-vec2(float(m)*.09+.012*sin(T*1.3+float(m+id)*2.),-.08))/.105;if(persona(e)<0.)c=vec3(.09,.06,.07)+vec3(.25,.12,.05)*float(m==0);}
   if(abs(u.y+.081)<.004)c=vec3(.2,.17,.17);}}
 return c;}
void main(){vec2 q=(gl_FragCoord.xy-.5*R)/R.x;q*=1.-.07*p;vec3 c=vec3(0);
 if(S==0){float fl=ss(.7,.6,p),on=fl*(p>.5?.72+.28*step(.35,h(vec2(floor(t*22.),1.))):1.);c=stars(q,1.);vec4 s=sol(q,vec2(.0,.36),.34,on);c=mix(c,s.rgb,s.a)+s.rgb*(1.-s.a);vec4 e=tierra(q,vec2(.0,-.1),.1,-1.5-T*.2,normalize(vec3(0.,.9,.35)),1.25*on,0.,1.,.12);c=mix(c,e.rgb,e.a)+e.rgb*(1.-e.a);}
 else if(S==1)c=paisaje(q,1.,.6,1.,0.);
 else if(S==2){float fr=mix(.46,-.13,sat(p*1.12));c=stars(q,1.);float ll=ss(-.11,-.13,fr);float w=.045+(.5-q.y)*.1;float b=ss(w,w*.25,abs(q.x))*ss(fr+.02,fr-.03,q.y)*step(-.2,q.y);float st=n2(vec2(q.x*60.,q.y*5.+T*7.));c+=vec3(1.,.72,.25)*b*(.35+.8*st);c+=vec3(1.,.85,.5)*ss(.02,.0,abs(q.y-fr))*ss(w*1.1,0.,abs(q.x))*1.6*(1.-ll);vec4 s=sol(q,vec2(0.,.5),.25,0.);c=mix(c,s.rgb,s.a)+s.rgb*(1.-s.a);vec4 e=tierra(q,vec2(0,-.22),.13,-1.4-t*.12,normalize(vec3(0,.85,.5)),1.3*(1.-ll),0.,1.,.12);c=mix(c,e.rgb,e.a)+e.rgb*(1.-e.a);}
 else if(S==3){float d=ss(.42,.36,p);c=paisaje(q,d,ss(.55,.5,p)*.9+.1,d,0.);}
 else if(S==4)c=paisaje(q*.85+vec2(0,.12),0.,ss(.3,.16,p),0.,0.);
 else if(S==5){c=stars(q,1.);vec4 e=tierra(q,vec2(0,.09),.4,-1.35-t*.1,normalize(vec3(-.6,.4,.6)),.2*(1.-p),.12+.45*p,.9-.4*p,.62);c=mix(c,e.rgb,e.a)+e.rgb*(1.-e.a);}
 else if(S==6){c=stars(q,1.);vec4 e=tierra(q,vec2(0,.09),.4+.05*p,-1.75-t*.1,normalize(vec3(-.6,.4,.6)),.05,.57+.48*sat(p*1.3),.5*(1.-p),.72);c=mix(c,e.rgb,e.a)+e.rgb*(1.-e.a);}
 else if(S==7)c=mar(q);
 else if(S==8)c=bunker(q);
 else if(S==9){c=paisaje(q,0.,0.,0.,1.);c=nevar(q,c*1.25,.9);}
 else if(S==10){vec2 k=vec2(0,.1);c=stars(q,1.);float a=T;vec2 pos=vec2(cos(a),sin(a)*.42)*.4;vec2 u=(q-k)/vec2(1.,.42);float df=mod(a-atan(u.y,u.x),6.28318),rg=abs(length(u)-.4);c+=vec3(.35,.6,1.)*ss(.01,.002,rg)*(.25+.9*exp(-df*1.3));
  vec4 s=sol(q,k,.17,0.),e=tierra(q,k+pos,.085-.02*sin(a),-T*.5,normalize(vec3(-.4,.5,.7)),.2,1.05,0.,.75);
  if(sin(a)>0.){c=mix(c,e.rgb,e.a)+e.rgb*(1.-e.a);c=mix(c,s.rgb,s.a)+s.rgb*(1.-s.a);}else{c=mix(c,s.rgb,s.a)+s.rgb*(1.-s.a);c=mix(c,e.rgb,e.a)+e.rgb*(1.-e.a);}}
 else{float D0=t/max(p,1e-4),tv=.24*D0,te=max(0.,t-tv);vec2 k=vec2(0,.1);float a=-.75+min(t,tv)-tv;vec2 P0=vec2(cos(a),sin(a)*.42)*.4,tg=normalize(vec2(-sin(a),cos(a)*.62));
  vec2 w=P0+tg*(te*.55+te*te*.12),cam=mix(vec2(0),w-vec2(.03,.0)+vec2(.02*sin(T*2.),.02*cos(T*1.7)),ss(0.,1.6,te));vec2 O=k-cam,E=O+w;float ve=ss(0.,1.8,te);
  c=stars(q+cam*.12,1.);vec2 z2=vec2(dot(q,tg),dot(q,vec2(-tg.y,tg.x)));for(int i=0;i<3;i++){float s=18.+float(i)*14.,b=floor(z2.y*s),x=z2.x*.9+te*(2.2+h(vec2(b,float(i)))*2.5)+h(vec2(b,4.+float(i)))*9.;float f=fract(x);c+=vec3(.55,.75,1.)*ss(.12,.0,abs(fract(z2.y*s)-.5))*ss(.0,.25,f)*ss(.3,.26,f)*step(.55,h(vec2(b,floor(x))))*ve*.55;}
  vec2 u=(q-O)/vec2(1.,.42);float rg=abs(length(u)-.4);c+=vec3(.35,.6,1.)*ss(.01,.002,rg)*.4;
  if(te>0.){vec2 v=q-E;float al=dot(v,tg),pe=dot(v,vec2(-tg.y,tg.x));c+=vec3(.35,.65,1.)*(ss(.05,.0,abs(pe))*.55+ss(.012,.0,abs(pe)))*ss(-min(te*.6,1.1),.0,al)*step(al,0.);}
  if(te<=0.){vec4 s=sol(q,O,.17,0.);c=mix(c,s.rgb,s.a)+s.rgb*(1.-s.a);}else{float dl=length(q-O);c+=vec3(.7,.85,1.)*exp(-te*3.)*(.03/(dl*dl+.02)+1.5*ss(.035,.0,abs(dl-te*1.4)));}
  vec4 e=tierra(q,E,.09+.08*ve,-1.6-T*.5,normalize(vec3(-.4,.5,.7)),.2,.1,.8,.75);c=mix(c,e.rgb,e.a)+e.rgb*(1.-e.a);}
 c*=1.-.45*dot(q*vec2(1.,.55),q*vec2(1.,.55))*1.6;c=c/(1.+max(max(c.r,max(c.g,c.b))-1.,0.)*.55);c=pow(max(c,0.),vec3(.88));c+=(h(gl_FragCoord.xy+fract(T)*91.)-.5)*.014;o=vec4(c,1);}
