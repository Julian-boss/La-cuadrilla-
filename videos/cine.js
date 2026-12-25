// Videos estilo "¿Qué pasaría si...?" con escenas 3D. Uso: VOZ_DIR=... node videos/cine.js SALIDA guion.json [prueba]
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),{spawn,spawnSync}=require('child_process');
const run=(c,a,o={})=>new Promise((ok,no)=>{const x=spawn(c,a,{stdio:['pipe','inherit','inherit']});if(o.input)x.stdin.write(o.input);x.stdin.end();x.on('close',k=>k?no(Error(c+' '+k)):ok())});
const F=30,W=4,AN=720,AL=1280,[sal,g,prueba]=process.argv.slice(2),V=process.env.VOZ_DIR;
(async()=>{const G=JSON.parse(fs.readFileSync(g)),id=path.basename(g,'.json'),f=path.join(sal,'c-'+id);fs.rmSync(f,{recursive:true,force:true});fs.mkdirSync(f,{recursive:true});
const m3=G.motor==='m3d',d=[],decir=(q,k)=>{const r=spawnSync('python3',[__dirname+'/voz.py',V,path.join(f,k)],{input:JSON.stringify({voz:G.voz,vel:G.vel,sin_pausas:G.sin_pausas,...q}),encoding:'utf8'});if(r.status)throw Error(r.stderr);return JSON.parse(r.stdout.trim().split('\n').pop())};
d.push(...decir({textos:G.escenas.map(e=>e.voz)},'voz'));
// personajes: {"villano":true} baja el tono; "boca" es el volumen de la voz para mover los labios
G.escenas.forEach((e,i)=>{const w=path.join(f,`voz${i}.wav`);if(e.actor){d[i]=decir({...e.actor,textos:[e.voz]},'act')[0];const k=e.actor.tono||1;spawnSync('ffmpeg',['-v','error','-y','-i',path.join(f,'act0.wav'),'-af',`aresample=44100,asetrate=${Math.round(44100*k)},aresample=44100,atempo=${(1/k).toFixed(4)},aecho=.9:.25:22:.15`,w])}
 if(m3){const b=spawnSync('ffmpeg',['-v','error','-i',w,'-ac','1','-ar','15000','-f','s16le','-'],{maxBuffer:1e9}).stdout,x=new Int16Array(b.buffer.slice(b.byteOffset,b.byteOffset+(b.length&~1)));e.boca=[0,0,0];for(let k=0;k<x.length;k+=500){let s=0;for(let j=k;j<Math.min(k+500,x.length);j++)s+=x[j]*x[j];e.boca.push(+Math.min(1,Math.sqrt(s/500)/5200).toFixed(2))}}});let T=0;const voces=[],ef=[],cortes=[];
G.escenas.forEach((e,i)=>{const a=i?.1:.05,w=(e.sv||e.voz).split(' ');const pe=x=>x.length+2+(/[.?!]$/.test(x)?3:/[,:]$/.test(x)?1.5:0),n=w.reduce((s,x)=>s+pe(x),0);let z=a;e.pal=w.map(x=>{const y=z+d[i]*pe(x)/n,o=[z,y,x];z=y;return o});
 e.lineas=[];let ini=0,l=0;w.forEach((x,k)=>{l+=x.length+1;if(l>(m3?13:30)||/[.?!]$/.test(x)||k==w.length-1){e.lineas.push([ini,k]);ini=k+1;l=0}});
 e.dur=+(a+d[i]+(i==G.escenas.length-1?1.1:.16)+(e.cola||0)).toFixed(3);voces.push([path.join(f,`voz${i}.wav`),T+a]);if(i)cortes.push(T);
 for(const x of e.efectos||[])ef.push([x[0],...x.slice(1).map(k=>T+k*e.dur)]);T+=e.dur});
const bs=await Promise.all([...Array(W)].map(()=>chromium.launch({args:['--allow-file-access-from-files']}))),b={close:()=>Promise.all(bs.map(x=>x.close()))},glsl=fs.readFileSync(__dirname+'/cine/escenas.glsl','utf8');
const mk=async(_,i)=>{const p=await bs[i].newPage({viewport:{width:1080,height:1920}});p.setDefaultTimeout(120000);await p.goto('file://'+__dirname+(m3?'/m3d/m3d.html':'/cine/cine.html'));p.on('pageerror',e=>console.error(e));p.on('console',m=>m.type()=='error'&&console.error(m.text()));await p.waitForFunction(()=>window.cargar);p.TT=await p.evaluate(([a,b,c,d])=>cargar(a,b,c,d),[G,glsl,AN,AL]);return p};
const foto=(p,t,o)=>p.evaluate(t=>dibujar(t),t).then(()=>p.screenshot({path:o,type:'jpeg',quality:90}));
const ps=await Promise.all([...Array(W)].map(mk));console.log(id,T.toFixed(1)+'s');
if(prueba){const L=[];let k=0,TT=ps[0].TT;G.escenas.forEach((e,i)=>{for(const q of(prueba=='2'?[.35,.85]:[.75]))L.push(TT[i]+q*e.dur)});const t0=Date.now();
 await Promise.all(ps.map(async(p,w)=>{for(let i=w;i<L.length;i+=W)await foto(p,L[i],`${f}/p${String(i).padStart(2,'0')}.jpg`)}));console.log('ms por cuadro',(Date.now()-t0)*1/L.length);await b.close();
 await run('ffmpeg',['-v','error','-y','-i',f+'/p%02d.jpg','-vf',`scale=300:-1,tile=6x${Math.ceil(L.length/6)}`,'-frames:v','1','-update','1',path.join(sal,id+'-prueba.png')]);return}
const wav=path.join(f,'m.wav'),N=Math.round(T*F);
await Promise.all([run('python3',[__dirname+'/cine/sonido.py',V,wav],{input:JSON.stringify({dur:T,cortes,efectos:ef,musica:G.musica})}),...ps.map(async(p,w)=>{for(let i=w;i<N;i+=W)await foto(p,i/F,`${f}/${String(i).padStart(4,'0')}.jpg`)})]);await b.close();
const mp4=path.join(sal,id+'.mp4');
await run('ffmpeg',['-v','error','-y','-framerate',''+F,'-i',f+'/%04d.jpg','-i',wav,...voces.flatMap(v=>['-i',v[0]]),'-filter_complex',voces.map((v,i)=>`[${i+2}]aresample=44100,adelay=${Math.round(v[1]*1000)}:all=1[v${i}];`).join('')+`${voces.map((v,i)=>`[v${i}]`).join('')}amix=inputs=${voces.length}:normalize=0,apad,asplit[v][s];[1]volume=.55[m];[m][s]sidechaincompress=threshold=.05:ratio=4:attack=15:release=250[mm];[mm][v]amix=inputs=2:normalize=0:duration=first,loudnorm=I=-14:TP=-1.5[a]`,'-map','0:v','-map','[a]','-c:v','libx264','-preset','veryfast','-crf','22','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-ar','44100','-movflags','+faststart','-t',T.toFixed(2),mp4]);
fs.rmSync(f,{recursive:true});console.log(mp4)})().catch(e=>{console.error(e);process.exit(1)});
