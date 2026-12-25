# Música y efectos propios: python3 sonido.py VOZ_DIR salida.wav < {"dur":..,"cortes":[..],"efectos":[["apagar",t],["golpe",t],["subida",t],["tic",t0,t1],["viento",t0,t1],["fuga",t]]}
import sys,json,wave;sys.path.insert(0,sys.argv[1]+'/py1')
import numpy as np
o=json.load(sys.stdin);R=44100;n=int(o['dur']*R);t=np.arange(n)/R;b=np.zeros(n);g=np.random.default_rng(4)
def pon(x,s,v):
    i=int(s*R);j=min(n,i+len(x))
    if i>=0 and j>i:b[i:j]+=v*x[:j-i]
def suave(x,k):return np.convolve(x,np.ones(k)/k,'same')
# colchón oscuro que cambia de acorde cada 6 s
A=[(36,43,51),(32,39,48),(34,41,50),(31,38,47)]
al=o.get('musica')=='alegre'
tono=int(o.get('tono') or 0)
if al: # música alegre: bajo, acordes cortos, melodía, palmas y platillo
    A=[[(48,52,55),(43,47,50),(45,48,52),(41,45,48)],[(45,48,52),(41,45,48),(48,52,55),(43,47,50)],[(41,45,48),(43,47,50),(45,48,52),(48,52,55)]][tono%3];N=[72,76,79,76,74,79,83,79,72,76,81,76,72,77,81,77];z=[.25,.235,.22][tono%3];k=tono and tono%5-2;A=[tuple(m+k for m in a) for a in A];N=[m+k for m in N]
    def nota(m,d,k):u=np.arange(int(d*R))/R;f=440*2**((m-69)/12);return (np.sin(2*np.pi*f*u)+.4*np.sin(4*np.pi*f*u)+.2*np.sin(6*np.pi*f*u))*np.exp(-k*u)*np.minimum(1,u*300)
    for i in range(int(o['dur']/z)):
        a=A[(i//8)%4]
        if i%4==0:u=np.arange(int(.25*R))/R;pon(np.sin(2*np.pi*(52*u+4*(1-np.exp(-30*u))))*np.exp(-14*u),i*z,.6)
        if i%8==4:u=np.arange(int(.2*R))/R;pon(suave(g.uniform(-1,1,len(u)),3)*np.exp(-22*u),i*z,.4)
        if i%2==1:
            u=np.arange(int(.05*R))/R;x=g.uniform(-1,1,len(u));pon((x-suave(x,4))*np.exp(-70*u),i*z,.12)
            for m in a:pon(nota(m+12,.3,9),i*z,.09)
        if i%4 in(0,3):pon(nota(a[0]-12,.35,5),i*z,.3)
        if i%16<13:pon(nota(N[(i%8//2)+4*((i//8)%4)]+(12 if i%2 else 0),.4,7),i*z,.1)
if o.get('musica')=='flow': # ritmo con bajo profundo y platillos rápidos
    al=True;z=[.107,.103,.11][tono%3];B=[33,33,36,31,29,29,31,36];K=[0,6,10,16,22,26]
    for i in range(int(o['dur']/z)):
        k=i%32;m=B[(i//32)%8]+tono%4
        if k in K:u=np.arange(int(.75*R))/R;f=440*2**((m-69)/12);pon(np.tanh(2.2*np.sin(2*np.pi*(f*u+6*(1-np.exp(-34*u))/6)))*np.exp(-3.4*u),i*z,.42)
        if k in(8,24):u=np.arange(int(.2*R))/R;x=g.uniform(-1,1,len(u));pon((x-suave(x,3))*np.exp(-17*u),i*z,.33)
        if k%2==0 or k in(13,15,29,31):u=np.arange(int(.04*R))/R;x=g.uniform(-1,1,len(u));pon((x-suave(x,3))*np.exp(-95*u),i*z,.11)
        if k in(0,3,6,12,16,19,24,28):
            n_=m+36+[0,7,3,10,12,7,3,0][(k//4)%8];u=np.arange(int(.5*R))/R;f=440*2**((n_-69)/12);pon((np.sin(2*np.pi*f*u)+.3*np.sin(6*np.pi*f*u))*np.exp(-6*u)*np.minimum(1,u*300),i*z,.09)
for i in range(0 if al else int(o['dur']/6)+1):
    u=np.arange(int(7.5*R))/R;e=np.minimum(1,u/1.5)*np.minimum(1,(7.5-u)/1.5);x=0
    for m in A[i%4]:
        f=440*2**((m-69)/12)
        for d in(.997,1,1.004):x=x+np.sin(2*np.pi*f*d*u)+.35*np.sin(4*np.pi*f*d*u)+.12*np.sin(8*np.pi*f*d*u)
    pon(x*e/9,i*6,.5)
q=60/100 # latido
for i in range(0 if al else int(o['dur']/q)):
    u=np.arange(int(.3*R))/R;k=np.sin(2*np.pi*(48*u+3*(1-np.exp(-28*u))))*np.exp(-13*u);pon(k,i*q,.55 if i%2==0 else .25)
    m=A[int(i*q/6)%4][[0,2,1,2][i%4]]+24;u=np.arange(int(.5*R))/R;pon(np.sin(2*np.pi*440*2**((m-69)/12)*u)*np.exp(-6*u)*np.minimum(1,u*200),i*q,.1)
def boom():u=np.arange(int(1.6*R))/R;return np.sin(2*np.pi*(38*u+5*(1-np.exp(-9*u))))*np.exp(-2.6*u)+.35*suave(g.uniform(-1,1,len(u)),30)*np.exp(-7*u)
def sopl(d=.4):u=np.linspace(0,1,int(d*R));return suave(g.uniform(-1,1,len(u)),8)*np.sin(np.pi*u)**2
for c in o['cortes']:pon(sopl(),c-.22,.5)
for f in o['efectos']:
    s=f[1]
    if f[0]=='golpe':pon(boom(),s,.95)
    if f[0]=='pop':u=np.arange(int(.14*R))/R;pon(np.sin(2*np.pi*(420*u+1500*u*u))*np.exp(-26*u)*np.minimum(1,u*600),s,.42)
    if f[0]=='moneda':
        for k,h in((0,988),(.08,1319)):u=np.arange(int(.35*R))/R;pon(np.sign(np.sin(2*np.pi*h*u))*np.exp(-9*u)*.25,s+k,.5)
    if f[0]=='error':u=np.arange(int(.4*R))/R;pon(np.sign(np.sin(2*np.pi*110*u))*np.exp(-5*u)*.35,s,.5)
    if f[0]=='apagar':u=np.arange(int(1.1*R))/R;pon(np.sign(np.sin(2*np.pi*np.cumsum(420*np.exp(-3.4*u))/R))*np.exp(-1.6*u)*.3,s,.45);pon(boom(),s+.12,1)
    if f[0]=='subida':u=np.linspace(0,1,int(1.1*R));pon((suave(g.uniform(-1,1,len(u)),5)+.4*np.sin(2*np.pi*np.cumsum(180+700*u*u)/R))*u**2.5,s-1.1,.4)
    if f[0]=='tic':
        x=s
        while x<f[2]:u=np.arange(int(.05*R))/R;pon(np.sin(2*np.pi*1900*u)*np.exp(-90*u),x,.22);x+=.17
    if f[0]=='viento':u=np.arange(int((f[2]-s)*R))/R;w=suave(suave(g.uniform(-1,1,len(u)),40),25);pon(w/abs(w).max()*(.6+.4*np.sin(1.7*u))*np.minimum(1,u)*np.minimum(1,(f[2]-s-u)*2),s,.35)
    if f[0]=='fuga':u=np.arange(int(1.8*R))/R;pon(suave(g.uniform(-1,1,len(u)),12)*np.exp(-1.7*u),s,.9);pon(boom(),s,1)
b*=np.minimum(1,(o['dur']-t)/1.2);b=np.tanh(b*1.1);b=b/abs(b).max()*.9
w=wave.open(sys.argv[2],'wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(R);w.writeframes((b*32767).astype('<i2').tobytes());w.close()
