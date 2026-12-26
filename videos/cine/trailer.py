# Música y efectos "de película" en estéreo. Se usa con musica=trailer. python3 trailer.py VOZ_DIR salida.wav < {"dur":..,"cortes":[..],"efectos":[[nombre,t,(t2)],..]}
# tema_X cambia la música desde ese momento: persecucion, tension, suspenso, silencio, heroe, pelea, feliz, titulo, cta, terror
import sys,json,wave
import numpy as np
o=json.load(sys.stdin);R=44100;DUR=o['dur'];n=int(DUR*R)+1;N=n+3*R;B=np.zeros((N,2));E=np.zeros((N,2));g=np.random.default_rng(11);PI=2*np.pi
def pon(x,s,v=1.,pan=0.,rev=0.):
    if x.ndim==1:a=(pan+1)*np.pi/4;x=np.stack([x*np.cos(a),x*np.sin(a)],1)*1.2
    i=int(s*R)
    if i<0:x=x[-i:];i=0
    j=min(N,i+len(x))
    if j>i:
        B[i:j]+=v*x[:j-i]
        if rev:E[i:j]+=v*rev*x[:j-i]
def T(d):return np.arange(int(d*R))/R
def Hz(m):return 440*2**((m-69)/12)
def ap(x,d=.004,c=.03): # entrada y salida suaves para que no truene
    k=min(len(x)//2,max(1,int(d*R)));q=min(len(x)//2,max(1,int(c*R)));x=x.copy();w=np.linspace(0,1,k);z=np.linspace(1,0,q)
    if x.ndim==2:w=w[:,None];z=z[:,None]
    x[:k]*=w;x[-q:]*=z;return x
def banda(x,a,b,s=.25): # deja pasar solo de a a b Hz
    F=np.fft.rfft(x);f=np.maximum(np.fft.rfftfreq(len(x),1/R),1);l=np.log2(f);F*=1/(1+np.exp(-(l-np.log2(a))/s*3))/(1+np.exp((l-np.log2(b))/s*3));return np.fft.irfft(F,len(x))
def ruido(d,a=20,b=18000):x=banda(g.uniform(-1,1,int(d*R)),a,b);return x/max(1e-9,abs(x).max())
def barre(d,f0,f1,an=.8,curva=1.,env=None): # soplido que se mueve de f0 a f1
    m=int(d*R);u=np.linspace(0,1,m);c=np.log2(f0)+(np.log2(f1)-np.log2(f0))*u**curva;F=np.fft.rfft(g.uniform(-1,1,m));l=np.log2(np.maximum(np.fft.rfftfreq(m,1/R),1));x=0
    for q in np.arange(min(np.log2(f0),np.log2(f1))-1,max(np.log2(f0),np.log2(f1))+1.01,.5):x=x+np.fft.irfft(F*np.exp(-((l-q)/.45)**2),m)*np.exp(-((c-q)/an)**2)
    x=x/abs(x).max();return x*(np.sin(np.pi*u)**1.5 if env is None else env(u))
MEM={}
def arm(k,f,d,A,det=(0,),vib=0,mx=9000): # instrumento sumando armónicos: A(h,u,h*f) es el volumen de cada uno
    key=(k,round(f,2),d)
    if key in MEM:return MEM[key]
    u=T(d);x=np.zeros((len(u),2))
    for j,c in enumerate(det):
        ph=PI*f*2**(c/1200)*u+(vib*np.sin(PI*5.2*u+j*1.7)*np.minimum(1,u*2) if vib else 0);y=np.zeros(len(u))
        for h in range(1,int(min(36,mx/f))+1):y+=A(h,u,h*f)*np.sin(h*ph+g.uniform(0,PI))
        p=(j+.5)/len(det)*np.pi/2;x[:,0]+=y*np.cos(p);x[:,1]+=y*np.sin(p)
    x/=abs(x).max();MEM[key]=x=ap(x);return x
def cuerda(m,d=.22):return arm('cu',Hz(m),d,lambda h,u,f:h**-1.05*np.exp(-u*(5+h*.7))*np.minimum(1,u*180),(-9,0,8))
def arco(m,d):return arm('ar',Hz(m),d,lambda h,u,f:h**-1.1*np.exp(-h/16)*np.minimum(1,u*9)*np.minimum(1,(d-u)*7),(-12,-4,5,13),.12)
def metal(m,d):return arm('me',Hz(m),d,lambda h,u,f:h**-.75*np.exp(-h/(2.2+11*np.minimum(1,u*14)*np.exp(-u*1.5)))*np.minimum(1,u*45)*np.minimum(1,(d-u)*12),(-7,0,7),.05)
def coro(m,d):
    w=lambda f:np.exp(-((f-740)/190)**2)+.62*np.exp(-((f-1180)/220)**2)+.24*np.exp(-((f-2750)/420)**2)+.1*np.exp(-((f-300)/260)**2)
    return arm('co',Hz(m),d,lambda h,u,f:w(f)*np.minimum(1,u*4)*np.minimum(1,(d-u)*4),(-15,-6,4,14),.35,4200)
def braam(m,d=1.7):x=np.tanh(2.4*arm('br',Hz(m),d,lambda h,u,f:h**-.62*np.exp(-h/(2.5+20*np.exp(-((u-.16)/.28)**2)))*np.minimum(1,u*30)*np.exp(-u*1.5),(-11,-3,4,12)));return ap(x,.004,.25)
def pulso(m,d=.3):return arm('pu',Hz(m),d,lambda h,u,f:(h%2)*h**-1.2*np.exp(-u*(7+h)),(0,))
def marimba(m,d=.45):u=T(d);f=Hz(m);return ap(np.sin(PI*f*u)*np.exp(-7*u)+.35*np.sin(PI*4*f*u)*np.exp(-16*u)+.12*np.sin(PI*9.2*f*u)*np.exp(-30*u))
def bajo(m,d=.35):u=T(d);f=Hz(m);return ap(np.tanh(1.6*(np.sin(PI*f*u)+.35*np.sin(PI*2*f*u)+.15*np.sin(PI*3*f*u)))*np.exp(-3.2*u))
def taiko(k=1.):u=T(.6);return ap(.75*np.tanh(2.6*np.sin(PI*(74*k*u+2.8*(1-np.exp(-28*u))))*np.exp(-8.5*u))+.3*np.sin(PI*(190*k*u+2*(1-np.exp(-40*u))))*np.exp(-15*u)+.55*ruido(.6,220,1700)*np.exp(-28*u)+.3*ruido(.6,1700,7000)*np.exp(-60*u),.001)
def tarola(d=.22):u=T(d);return ap(ruido(d,900,9000)*np.exp(-19*u)+.5*np.sin(PI*190*u)*np.exp(-30*u),.001)
def plat(d=.06):u=T(d);return ap(ruido(d,6500,16000)*np.exp(-60*u),.001)
def crash(d=2.):u=T(d);x=np.stack([ruido(d,2500,15000),ruido(d,2500,15000)],1);return ap(x*np.exp(-2.6*u)[:,None],.001,.3)
def palma():u=T(.16);return ap(ruido(.16,900,4200)*(np.exp(-55*u)+.7*np.exp(-70*abs(u-.012))+.5*np.exp(-70*abs(u-.024))),.001)
def boom(d=2.2,f=34):u=T(d);x=np.sin(PI*(f*1.35*u+6*(1-np.exp(-11*u))));return ap(.7*np.tanh(3.2*x*np.exp(-2.6*u))+.3*np.sin(PI*(f*4*u+14*(1-np.exp(-12*u))))*np.exp(-7*u)+.8*ruido(d,140,1100)*np.exp(-9*u)+.4*ruido(d,900,5500)*np.exp(-22*u),.001,.3)
def subir(d):return barre(d,300,7000,.9,1.3,lambda u:u**2.6)+.25*np.sin(PI*np.cumsum(110+620*np.linspace(0,1,int(d*R))**2)/R)*np.linspace(0,1,int(d*R))**3
# ---------- música ----------
def persecucion(a,b):
    q=.1;O=[38,38,50,38,38,51,38,50,38,38,50,38,53,51,50,49];C=[0,0,-4,-2];k=0
    while a+k*q<b-.02:
        s=a+k*q;p=k%16;m=O[p]+C[(k//16)%4];pon(cuerda(m+12),s,.34 if p%4 else .5,-.15,.12);pon(cuerda(m),s,.3,.15,.08)
        if p in(0,3,6,8,11,14):pon(taiko(1 if p in(0,8)else 1.35),s,.8 if p in(0,8)else .42,-.3+.1*(p%7),.2)
        if p in(4,12):pon(tarola(),s,.3,.1,.25)
        if p==0:
            for h in(26,38,45):pon(metal(h+C[(k//16)%4]+12,.75),s,.26,0,.3)
        k+=1
def tension(a,b):
    u=T(b-a);pon(ap(sum(np.sin(PI*Hz(m)*u*(1+.0015*d))for m in(26,33)for d in(-1,1))*.25,.05,.1),a,.6,0,.1);k=0
    for c in[a]+[c for c in o['cortes']if a+.05<c<b-.05]:pon(boom(1.6,40),c,.85,0,.25);pon(braam(26,1.3),c,.42,0,.35)
    while a+k*.2<b-.05:pon(cuerda(62 if k%4 else 63,.12),a+k*.2,.22,.4 if k%2 else -.4,.25);pon(plat(),a+k*.2+.1,.14,.3);k+=1
def suspenso(a,b):
    d=b-a
    for m,v in((38,.3),(45,.24),(50,.2),(53,.16)):pon(arco(m,d+.05)*np.linspace(.35,1,int((d+.05)*R))[:,None],a,v,0,.35)
    for m in(62,65,69):pon(coro(m,max(.6,d*.62)),b-max(.6,d*.62),.2,0,.55)
    k=0
    while a+k*.62<b-.3:pon(taiko(.8),a+k*.62,.75,0,.3);pon(taiko(.8),a+k*.62+.17,.4,0,.3);k+=1
    pon(subir(min(2.2,d)),b-min(2.2,d),.42,0,.2)
def silencio(a,b):pass
def heroe(a,b):
    z=.15
    for i,(m,t,d)in enumerate([(50,0,.3),(57,2,.3),(62,4,.9),(66,4,.9),(69,4,.9),(64,10,.35),(67,10,.35),(71,10,.35),(66,12,.9),(69,12,.9),(74,12,.9)]):pon(metal(m,d),a+t*z,.3,(-.3,.3,0)[i%3],.45)
    k=0
    while a+k*z<b-.05:
        if k%8 in(0,3,4,6):pon(taiko(1.1),a+k*z,.6,0,.25)
        if k%2:pon(tarola(.12),a+k*z,.16,.2,.2)
        pon(cuerda((50,57,62,57)[k%4]+(0 if k<10 else -2)),a+k*z,.34,-.2,.15);k+=1
    pon(crash(),a,.22,0,.3)
def pelea(a,b):
    q=.094;AC=[(38,62,66,69),(35,62,66,71),(43,62,67,71),(45,61,64,69)];ME=[74,0,0,69,0,0,71,0,74,0,76,0,78,0,76,0];k=0
    while a+k*q<b-.02:
        s=a+k*q;p=k%16;c=AC[(k//16)%4];pon(cuerda(c[0]+(12 if p%2 else 0)+(7 if p%8==6 else 0)),s,.42,-.2,.1);pon(cuerda(c[1+p%3]),s,.24,.3,.2)
        if p in(0,3,6,10,12):pon(taiko(1.05),s,.8 if p in(0,6,12)else .5,0,.2)
        if p in(4,12):pon(tarola(),s,.42,.05,.3)
        if p%2==0:pon(plat(),s,.16,.4)
        if ME[p]:pon(metal(ME[p],.34),s,.27,0,.4);pon(metal(ME[p]-12,.34),s,.16,-.2,.3)
        if p==0:
            for m in c[1:]:pon(coro(m,1.45),s,.13,0,.5)
            pon(crash(1.4),s,.15,0,.2)
        k+=1
def feliz(a,b): # cumbia chiquita con marimba y güiro
    z=.155;AC=[(48,64,67,72),(43,62,67,71),(45,64,69,72),(43,62,67,71)];ME=[76,0,79,76,0,74,72,0,74,0,79,0,83,81,79,0,84,0,83,79,0,76,79,0];k=0
    while a+k*z<b-.02:
        s=a+k*z;p=k%8;c=AC[(k//8)%4]
        if p in(0,3,4,7):pon(bajo(c[0]-(5 if p in(4,7)else 0)),s,.55)
        if p in(2,3,6,7):
            for m in c[1:]:pon(marimba(m,.25),s,.15,-.35,.12)
        for e,v in((0,.17),(.5,.09))if p%2==0 else((0,.1),):pon(barre(.09 if p%2==0 else .05,2600,5200,.7),s+e*z,v,.45)
        if p in(2,6):pon(palma(),s,.3,.15,.2)
        if p in(0,4):pon(taiko(1.5),s,.36)
        if ME[k%24]:pon(marimba(ME[k%24]),s,.34,.1,.2);pon(marimba(ME[k%24]+12,.3),s,.1,.2,.2)
        k+=1
def titulo(a,b):
    d=b-a
    for m,v in((38,.3),(45,.26),(50,.22),(57,.18)):pon(arco(m,d),a,v,0,.4)
    for m in(62,66,69,74):pon(coro(m,d*.9),a+.1,.17,0,.6)
    k=0
    while a+k*.5<b-.2:pon(taiko(.9),a+k*.5,.6,0,.35);k%2 and pon(taiko(1.3),a+k*.5+.25,.35,.3,.3);k+=1
    c=[c for c in o['cortes']if a+.1<c<b-.1]
    for s in c:pon(boom(2.4,36),s,.9,0,.3);pon(braam(33,1.9),s,.45,0,.45)
def cta(a,b): # mismo tema del héroe, pero alegre
    z=.13;AC=[(38,62,66,69),(35,62,66,71),(43,62,67,71),(45,61,64,69)];ME=[74,0,69,0,71,0,74,76,78,0,76,0,74,0,71,0,69,0,71,0,74,0,76,0,81,0,78,0,76,0,74,0];k=0
    while a+k*z<b-.02:
        s=a+k*z;p=k%16;c=AC[(k//16)%4]
        if p in(0,6,8):pon(taiko(1.25),s,.6)
        if p in(4,12):pon(palma(),s,.5,0,.25);pon(tarola(.14),s,.2)
        if p%2==0:pon(plat(),s,.15,.35)
        if p in(0,3,6,8,11,14):pon(bajo(c[0],.3),s,.5)
        if p%4==2:
            for m in c[1:]:pon(pulso(m,.24),s,.15,-.3,.15)
        if ME[k%32]:pon(marimba(ME[k%32]),s,.3,.15,.25);pon(metal(ME[k%32]-12,.24),s,.1,-.15,.3)
        k+=1
    pon(crash(1.5),a,.2,0,.3)
def terror(a,b):
    d=b-a
    for m,v in((26,.4),(33,.3),(44,.17),(45,.17)):pon(arco(m,d),a,v,0,.4)
    k=0
    while a+k*.5<b-.1:pon(cuerda((86,85)[k%2],.3),a+k*.5,.2,.5-(k%2),.6);k+=1
    pon(subir(min(1.6,d)),b-min(1.6,d),.4,0,.2)
# ---------- efectos ----------
def gruñe(d,f0,f1,f2,asp=.5):
    u=np.linspace(0,1,int(d*R));f=np.interp(u,[0,.28,1],[f0,f1,f2])*(1+.03*banda(g.standard_normal(len(u)),2,14)*6);ph=PI*np.cumsum(f)/R;x=np.zeros(len(u));F=lambda q:np.exp(-((q-420)/260)**2)+.7*np.exp(-((q-950)/330)**2)+.32*np.exp(-((q-2300)/600)**2)+.35*np.exp(-((q-120)/90)**2)
    for h in range(1,34):x+=F(h*(f0+f1+f2)/3)*np.sin(h*ph+g.uniform(0,PI))
    tr=.55+.45*np.sign(np.sin(PI*np.cumsum(27+9*np.sin(PI*1.7*u))/R))*.8;a=banda(g.standard_normal(len(u)),60,400);x=x/abs(x).max()*(.75+.25*np.clip(a/a.std(),-1,1));s=ruido(d,280,3600)*asp;tr=np.convolve(tr,np.ones(160)/160,'same')
    return ap(np.tanh(2.6*(x+s)*tr)*np.interp(u,[0,.06,.6,1],[0,1,.85,0]),.004,.12)
def f_rugido(s):pon(gruñe(1.15,72,118,58),s,.62,0,.3);pon(gruñe(1.15,143,240,110,.2),s+.01,.22,.2,.3)
def f_rugidote(s):pon(gruñe(1.55,66,138,48,.75),s,.95,-.15,.35);pon(gruñe(1.5,131,282,92,.4),s+.02,.42,.25,.35);pon(gruñe(1.5,34,60,30,.2),s,.5);pon(boom(1.8,38),s,.6,0,.2)
def f_pisada(s):
    pon(boom(1.5,33),s,1.15,0,.22);u=T(.7);pon(ap(ruido(.7,1800,8000)*np.exp(-9*u)*(.4+.6*(g.uniform(0,1,len(u))>.985).astype(float).cumsum()%2),.001),s+.03,.16,.35,.2)
    for k in range(5):v=T(.09);pon(ap(np.sin(PI*(1500+700*g.uniform(0,1))*v)*np.exp(-40*v),.001),s+.06+.07*k+.02*g.uniform(0,1),.07,g.uniform(-.8,.8),.2)
def f_golpe(s):pon(boom(1.2,42),s,.8,0,.2)
def f_porrazo(s):pon(boom(2.4,35),s,1.2,0,.35);pon(braam(26,1.6),s,.55,0,.4);pon(crash(1.6),s,.25,0,.3);u=T(.12);pon(ap(ruido(.12,300,5000)*np.exp(-38*u),.0005),s,.7,0,.15)
def f_caida(s):f_porrazo(s);pon(barre(1.3,2600,180,1.,.6,lambda u:np.exp(-4*u)),s,.6,.1,.3);[pon(ap(ruido(.05,900,6000)*np.exp(-70*T(.05)),.001),s+.2+k*.09+.05*g.uniform(0,1),.2*np.exp(-k*.25),g.uniform(-.8,.8),.25)for k in range(8)]
def f_alarma(s):
    for k in range(6):u=T(.13);f=(1180,880)[k%2];pon(ap(np.tanh(3*np.sin(PI*f*u))*.5,.004,.02),s+k*.15,.13,.6,.15)
def f_ladra(s):
    for k in(0,.2):
        u=np.linspace(0,1,int(.13*R));f=np.interp(u,[0,.25,1],[430,860,380]);ph=PI*np.cumsum(f)/R;x=sum(np.sin(h*ph)*h**-.7 for h in range(1,9));pon(ap(np.tanh(1.5*x/3+.6*ruido(.13,900,4500)[:len(u)])*np.sin(np.pi*u)**.6),s+k,.22,-.35,.2)
def f_pop(s):u=T(.14);pon(ap(np.sin(PI*(420*u+1700*u*u))*np.exp(-24*u)),s,.4,g.uniform(-.5,.5),.12)
def f_subida(s):pon(subir(1.),s-1.,.5,0,.15)
def f_viento(s,e):d=e-s;u=np.linspace(0,1,int(d*R));w=np.stack([banda(g.standard_normal(len(u)),180,900),banda(g.standard_normal(len(u)),180,900)],1);pon(ap(w/abs(w).max()*(.6+.4*np.sin(PI*7*d*u))[:,None],.15,.3),s,.45,0,.1)
def f_arcoiris(s):
    for i,m in enumerate((72,74,76,79,81,84,88)):u=T(.2);f=Hz(m);pon(ap(np.sign(np.sin(PI*f*u))*.35*np.exp(-9*u)+.3*np.sin(PI*2*f*u)*np.exp(-12*u)),s+i*.105,.42,-.6+.2*i,.25)
def f_trombon(s):
    for k,(m,d)in enumerate(((50,.22),(49,.22),(48,.7))):
        u=T(d);f=Hz(m)*(1-(.05*u/d if k==2 else 0));ph=PI*np.cumsum(f*(1+(.012*np.sin(PI*5.5*u)if k==2 else 0)))/R;w=.35+.65*np.sin(np.pi*np.minimum(1,u/d))**.7;x=sum(h**-.8*np.exp(-h/(2+7*w))*np.sin(h*ph)for h in range(1,16));pon(ap(x/abs(x).max(),.02,.08),s+k*.25,.5,0,.25)
def f_meteoro(s,e):
    d=e-s;u=np.linspace(0,1,int(d*R));pon(ap(np.sin(PI*np.cumsum(2300*(.17)**u)/R)*u**1.2*.5+.12*np.sin(PI*np.cumsum(4600*(.17)**u)/R)*u,.05,.01),s,.34,-.2,.4);pon(barre(d,900,3200,1.1,1.,lambda q:q**2.2),s,.62,.2,.2)
def f_rayon(s): # disco rayado: la música se corta de golpe
    for a,d,f0,f1 in((0,.13,500,2600),(.14,.22,2900,260)):u=np.linspace(0,1,int(d*R));ph=PI*np.cumsum(np.interp(u,[0,1],[f0,f1]))/R;pon(ap((.5*np.sin(ph)+.3*np.sin(2.01*ph)+barre(d,f0,f1,.5,1.,lambda q:np.ones(len(q))))*(.6+.4*np.sign(np.sin(PI*95*u*d))),.003,.03),s+a,.5,0,.08)
def f_grillos(s,e):
    t=s
    while t<e:
        for k in range(3):u=T(.045);pon(ap(np.sin(PI*4300*u)*np.sin(np.pi*u/.045)),t+k*.06,.11,.5,.3)
        t+=.42
def f_estrella(s):
    for i,m in enumerate((88,95,100,107)):u=T(1.1);pon(ap(np.sin(PI*Hz(m)*u)*np.exp(-5*u)+.3*np.sin(PI*2.76*Hz(m)*u)*np.exp(-9*u)),s+i*.055,.2,-.3+.2*i,.6)
def f_brocha(s):
    pon(barre(.55,500,3800,.9,.8),s,.75,-.2,.2);pon(barre(.4,3400,900,.8),s+.18,.4,.3,.2)
    for k in range(9):u=T(.05);f=500+900*g.uniform(0,1);pon(ap(np.sin(PI*(f*u+f*4*u*u))*np.exp(-45*u)),s+.12+.045*k,.16,g.uniform(-.6,.6),.1)
def f_aplauso(s):
    for k in range(150):t=1.9*g.uniform(0,1)**1.3;u=T(.03);f=900+1500*g.uniform(0,1);pon(ap(ruido(.03,f,f*2.4)*np.exp(-120*u),.0005,.008),s+t,.11*(1-t/2.2),g.uniform(-.95,.95),.12)
def f_campana(s):
    for k,m in((0,88),(.16,84)):u=T(.9);pon(ap(np.sin(PI*Hz(m)*u)*np.exp(-4.5*u)+.45*np.sin(PI*2.4*Hz(m)*u)*np.exp(-8*u)+.2*np.sin(PI*5.1*Hz(m)*u)*np.exp(-16*u)),s+k,.3,.2,.35)
def f_trueno(s):u=T(2.2);x=banda(g.standard_normal(len(u)),25,700);y=banda(g.standard_normal(len(u)),2,18);pon(ap(np.tanh(2.2*x/abs(x).max()*(1+1.4*y/abs(y).max()))*np.exp(-1.7*u),.002,.4),s+.05,.95,.1,.35);pon(ap(ruido(.25,900,9000)*np.exp(-22*T(.25)),.0005),s,.55,-.1,.4)
TE=sorted([(f[1],f[0][5:])for f in o['efectos']if f[0].startswith('tema_')])
for i,(a,k)in enumerate(TE):globals()[k](a,TE[i+1][0]if i+1<len(TE)else DUR)
# la música se calla de golpe cuando cambia el tema (menos la cola del cuarto)
M=B.copy();B[:]=0;ME_=E.copy();E[:]=0
for i,(a,k)in enumerate(TE):
    if k in('silencio',):
        s=int(a*R);e=int((TE[i+1][0]if i+1<len(TE)else DUR)*R);w=np.linspace(1,0,int(.05*R))[:,None];M[s:s+len(w)]*=w;M[s+len(w):e]=0;w2=np.linspace(1,0,int(.5*R))[:,None];ME_[s:s+len(w2)]*=w2;ME_[s+len(w2):e]=0
for c in o['cortes']:pon(barre(.34,500,2600,1.),c-.2,.22,g.uniform(-.4,.4),.1)
for f in o['efectos']:
    if not f[0].startswith('tema_'):globals()['f_'+f[0]](*f[1:])
# cuarto grande: eco de 2.2 s
def cuarto(X):
    L=int(2.2*R);u=np.arange(L)/R;h=np.stack([banda(g.standard_normal(L),140,6500)for _ in(0,1)],1)*np.exp(-3.1*u)[:,None];h[:int(.012*R)]=0;h/=np.sqrt((h**2).sum(0));m=1<<int(np.ceil(np.log2(len(X)+L)));return np.fft.irfft(np.fft.rfft(X,m,axis=0)*np.fft.rfft(h,m,axis=0),m,axis=0)[:len(X)]
Y=(M*.8+B+cuarto(ME_*.8+E)*.55)[:n]
# menos retumbe y más presencia, para que se oiga bien en la bocina de un celular
F=np.fft.rfft(Y,axis=0);f=np.maximum(np.fft.rfftfreq(len(Y),1/R),1);Y=np.fft.irfft(F*(10**(np.interp(np.log2(f),np.log2([20,34,60,110,240,900,2500,6000,15000]),[-60,-18,-9,-5,0,1,4,4,1])/20))[:,None],len(Y),axis=0)
e=np.sqrt(np.convolve((Y**2).mean(1),np.ones(2205)/2205,'same'));Y/=np.maximum(1,(e/.2)**.55)[:,None]
k=int(.35*R);Y[-k:]*=np.linspace(1,.2,k)[:,None]
# ---------- mezcla: la voz siempre queda por encima de la música ----------
import subprocess
win=lambda x,d:np.convolve(x,np.hanning(int(d*R))/np.hanning(int(d*R)).sum(),'same')
VO=np.zeros(n);obj=np.full(n,9.)
for p,t,v in o.get('voces',[]):
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar',str(R),'-f','f32le','-'],capture_output=True).stdout,'<f4').astype(float);h=banda(x,300,4000);r=np.sqrt(win(h*h,.05));r=np.sqrt((h[r>.15*r.max()]**2).mean());x=x*(.105*v/r);x=np.tanh(x*1.15)/1.15;a=int(t*R);b=min(n,a+len(x));VO[a:b]+=x[:b-a];obj[max(0,a-int(.05*R)):b]=.105*v*10**(-10/20)
m=banda(Y.mean(1),300,4000);m=np.sqrt(win(m*m,.09)+1e-12);Y*=win(np.minimum(1,obj/m),.13)[:,None];Y+=VO[:,None]
# volumen parejo (-14 LUFS aprox.) y tope para que no truene
F=np.fft.rfft(Y,axis=0);K=np.fft.irfft(F*(10**(np.interp(f,[0,38,60,120,900,1700,3000,22050],[-60,-12,-4,-.7,0,2.6,4,4])/20))[:,None],n,axis=0);q=int(.4*R);z=np.array([(K[i:i+q]**2).mean(0).sum()for i in range(0,n-q,q//4)]);l=-.691+10*np.log10(z+1e-12);z=z[l>-60];l=-.691+10*np.log10(z);z=z[l>-.691+10*np.log10(z.mean())-10];Y*=10**((-13.2-(-.691+10*np.log10(z.mean())))/20)
c=max(1,int(.004*R));p=abs(Y).max(1);p=np.pad(p,(0,-len(p)%c)).reshape(-1,c).max(1);p=np.maximum.reduce([np.roll(p,k)for k in(-2,-1,0,1,2)]);gq=np.minimum(1,.8/np.maximum(p,1e-9));gq=np.convolve(gq,np.ones(3)/3,'same');Y*=np.interp(np.arange(n),(np.arange(len(gq))+.5)*c,gq)[:,None];Y=np.clip(Y,-.84,.84)
w=wave.open(sys.argv[2],'wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(R);w.writeframes((Y*32767).astype('<i2').tobytes());w.close()
