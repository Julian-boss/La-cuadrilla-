# Voz: python3 voz.py CARPETA_VOZ salida_prefijo  (lee por stdin una lista JSON de textos; imprime las duraciones)
import sys,json,wave,re;sys.path.insert(0,sys.argv[1]+'/py1')
import sherpa_onnx as s,numpy as np
v,pre=sys.argv[1:3];o=json.load(sys.stdin);m=o['voz'];d=f'{v}/x-vits-piper-es_MX-{m}/vits-piper-es_MX-{m}/'
t=s.OfflineTts(s.OfflineTtsConfig(model=s.OfflineTtsModelConfig(vits=s.OfflineTtsVitsModelConfig(model=d+f'es_MX-{m}.onnx',tokens=d+'tokens.txt',data_dir=d+'espeak-ng-data'),num_threads=2)))
r=[]
for i,x in enumerate(o['textos']):
    a=t.generate(x,sid=0,speed=o.get('vel',1.08));y=np.array(a.samples,dtype='float32')
    if not len(y):sys.exit('Voz vacía: '+x)
    k=np.where(abs(y)>.01)[0];y=y[max(0,k[0]-400):k[-1]+1500];y=y/abs(y).max()*.92
    w=wave.open(f'{pre}{i}.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(a.sample_rate);w.writeframes((y*32767).astype('<i2').tobytes());w.close();r.append(len(y)/a.sample_rate)
print(json.dumps(r))
