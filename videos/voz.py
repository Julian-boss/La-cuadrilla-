# Voz: python3 voz.py CARPETA_VOZ salida_prefijo  (lee por stdin {"voz":"st5","vel":1.12,"textos":[...]}; imprime las duraciones)
# "st0" a "st9" son las voces de Supertonic 3 (0-4 mujer, 5-9 hombre). "claude-high" es la voz vieja, que sonaba a robot.
import sys,json,wave;sys.path.insert(0,sys.argv[1]+'/py1')
import sherpa_onnx as s,numpy as np
v,pre=sys.argv[1:3];o=json.load(sys.stdin);m=o['voz'];st=m.startswith('st')
if st:
    d=v+'/sherpa-onnx-supertonic-3-tts-int8-2026-05-11/';f=lambda n:d+n+'.int8.onnx'
    mc=s.OfflineTtsModelConfig(supertonic=s.OfflineTtsSupertonicModelConfig(duration_predictor=f('duration_predictor'),text_encoder=f('text_encoder'),vector_estimator=f('vector_estimator'),vocoder=f('vocoder'),tts_json=d+'tts.json',unicode_indexer=d+'unicode_indexer.bin',voice_style=d+'voice.bin'),num_threads=2)
else:
    d=f'{v}/x-vits-piper-es_MX-{m}/vits-piper-es_MX-{m}/'
    mc=s.OfflineTtsModelConfig(vits=s.OfflineTtsVitsModelConfig(model=d+f'es_MX-{m}.onnx',tokens=d+'tokens.txt',data_dir=d+'espeak-ng-data'),num_threads=2)
t=s.OfflineTts(s.OfflineTtsConfig(model=mc));r=[]
for i,x in enumerate(o['textos']):
    if st:
        g=s.GenerationConfig();g.sid=int(m[2:]);g.speed=o.get('vel') or 1.15;g.num_steps=16;g.extra={'lang':'es'};a=t.generate(x,g)
    else:a=t.generate(x,sid=0,speed=o.get('vel') or 1.0)
    y=np.array(a.samples,dtype='float32')
    if not len(y):sys.exit('Voz vacía: '+x)
    k=np.where(abs(y)>.01)[0];R=a.sample_rate;y=y[max(0,k[0]-R//60):k[-1]+R//18];y=y/abs(y).max()*.92
    if o.get('sin_pausas'): # recorta los silencios de adentro a 0.09 s, como hablan en TikTok
        h=R//100;q=np.array([abs(y[j:j+h]).max() for j in range(0,len(y),h)])<.03;ok=[];c=0
        for j,z in enumerate(q):
            c=c+1 if z else 0
            if c<=9:ok.append(y[j*h:(j+1)*h])
        y=np.concatenate(ok)
    w=wave.open(f'{pre}{i}.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(R);w.writeframes((y*32767).astype('<i2').tobytes());w.close();r.append(len(y)/R)
print(json.dumps(r))
