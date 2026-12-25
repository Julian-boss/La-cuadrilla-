# Música original generada: python3 musica.py salida.wav duracion bpm tono cortes(coma)
import wave,array,math,random,sys
o,L,bpm,tr,cs=sys.argv[1],float(sys.argv[2]),float(sys.argv[3]),int(sys.argv[4]),[float(x) for x in sys.argv[5].split(',')]
R=22050;b=[0.0]*int(R*L);random.seed(1);q=60/bpm
def n(t,m,d,v,k):
    f=440*2**((m+tr-69)/12);s=int(t*R)
    for i in range(min(int(d*R),len(b)-s)):
        x=i/R;b[s+i]+=v*math.exp(-k*x)*min(1,x*200)*(math.sin(6.2832*f*x)+.35*math.sin(12.566*f*x))
def drum(t,h):
    s=int(t*R)
    for i in range(min(int(.16*R),len(b)-s)):
        x=i/R;b[s+i]+=.09*random.uniform(-1,1)*math.exp(-45*x) if h else .5*math.exp(-20*x)*math.sin(6.2832*(50*x+4*(1-math.exp(-30*x))))
if len(sys.argv)>6 and sys.argv[6]=='navidad':
    A=[(64,1),(64,1),(64,2),(64,1),(64,1),(64,2),(64,1),(67,1),(60,1.5),(62,.5),(64,4)]
    M=A+[(65,1),(65,1),(65,1.5),(65,.5),(65,1),(64,1),(64,1),(64,.5),(64,.5),(64,1),(62,1),(62,1),(64,1),(62,2),(67,2)]+A+[(65,1),(65,1),(65,1.5),(65,.5),(65,1),(64,1),(64,1),(64,.5),(64,.5),(67,1),(67,1),(65,1),(62,1),(60,4)]
    B=[48,48,48,48,41,48,43,43,48,48,48,48,41,48,43,48];t=0;i=0
    while t<L:n(t,M[i%len(M)][0]+12,.7,.16,5);t+=M[i%len(M)][1]*q;i+=1
    i=0
    while i*q<L:
        r=B[(i//4)%16]
        if i%2==0:n(i*q,r,.5,.24,4)
        else:
            for z in(12,16,19):n(i*q,r+z,.3,.06,9)
        drum(i*q,1);drum((i+.5)*q,1);i+=1
else:
    C=[(48,[60,64,67,72]),(45,[57,60,64,69]),(41,[60,65,69,72]),(43,[59,62,67,71])]
    i=0
    while i*q/2<L:
        t=i*q/2;r,c=C[(i//8)%4];n(t,c[[0,2,1,3,2,1,3,2][i%8]],.4,.13,7)
        if i%4==0:n(t,r,.5,.25,4)
        drum(t,i%2);i+=1
for t in cs:n(t,84,.5,.12,7);n(t+.09,88,.5,.12,7)
m=max(map(abs,b));a=array.array('h',(int(26000*x/m*min(1,(L-j/R)/1.2)) for j,x in enumerate(b)))
w=wave.open(o,'wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(R);w.writeframes(a.tobytes())
