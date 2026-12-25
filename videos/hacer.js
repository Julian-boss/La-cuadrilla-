// Uso: node videos/hacer.js CARPETA_SALIDA guion1.json guion2.json ...
// Saca un .mp4 vertical y una hoja de cuadros (.png) por guion.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),{spawn,spawnSync}=require('child_process');
const run=(c,a)=>new Promise((ok,no)=>spawn(c,a,{stdio:['ignore','inherit','inherit']}).on('close',x=>x?no(Error(c+' '+x)):ok()));
const F=30,W=4,[salida,...gs]=process.argv.slice(2);
(async()=>{const b=await chromium.launch();fs.mkdirSync(salida,{recursive:true});
for(const g of gs){const G=JSON.parse(fs.readFileSync(g)),id=path.basename(g,'.json'),f=path.join(salida,'cuadros-'+id),voces=[],svg=fs.readFileSync(path.join(__dirname,G.tema=='seso'?'seso.svg':'cubeto.svg'),'utf8');
fs.rmSync(f,{recursive:true,force:true});fs.mkdirSync(f);
if(G.voz){ // la duración de cada escena sale de la voz
const txt=[];G.escenas.forEach(e=>{txt.push(e.voz);if(e.voz2)txt.push(e.voz2)});const V=process.env.VOZ_DIR;if(!V)throw Error('Falta VOZ_DIR (ver LEEME.md)');
const pre=path.join(f,'voz');const r=spawnSync('python3',[__dirname+'/voz.py',V,pre],{input:JSON.stringify({voz:G.voz,vel:G.vel,sin_pausas:G.sin_pausas,textos:txt}),encoding:'utf8'});if(r.status)throw Error(r.stderr);
const d=JSON.parse(r.stdout.trim().split('\n').pop());let k=0,T=0;
const partes=(s,a,l)=>{const w=s.split(' '),q=[];let c='';for(const x of w){if(c&&(c+' '+x).length>(G.rapido?18:24)){q.push(c);c=x}else c=c?c+' '+x:x;if(/[.!?]$/.test(x)){q.push(c);c=''}}if(c)q.push(c);const n=q.join('').length;let z=a;return q.map(x=>{const y=z+l*x.length/n,o=[z,y,x];z=y;return o})};
for(const e of G.escenas){const a=G.rapido?.06:.3;voces.push([pre+k+'.wav',T+a]);e.hablas=[[a,a+d[k]]];e.subs=partes(e.sv||e.voz,a,d[k]);let fin=a+d[k++];
if(e.voz2){e.rev=fin+(G.rapido?2.4:3.2);const b=e.rev+(G.rapido?.15:.35);voces.push([pre+k+'.wav',T+b]);e.hablas.push([b,b+d[k]]);e.subs.push(...partes(e.sv2||e.voz2,b,d[k]));fin=b+d[k++]}
e.dur=+(fin+(G.rapido?.14:.45)).toFixed(2);T+=e.dur}G.escenas.at(-1).dur+=1}
const ps=await Promise.all([...Array(W)].map(async()=>{const p=await b.newPage({viewport:{width:1080,height:1920}});await p.goto('file://'+__dirname+'/plantilla.html');p.info=await p.evaluate(([G,s])=>cargar(G,s),[G,svg]);return p}));
const {dur,cortes,desborde}=ps[0].info,N=Math.round(dur*F);if(desborde.length)console.log('OJO, texto muy largo en',id,desborde);
const wav=path.join(salida,id+'.wav');
await Promise.all([run('python3',[__dirname+'/musica.py',wav,dur,G.bpm||(G.tema=='seso'?126:112),G.tema=='seso'?3:0,cortes.slice(1,-1).join(','),G.navidad?'navidad':'']),
...ps.map(async(p,w)=>{for(let i=w;i<N;i+=W){await p.evaluate(t=>dibujar(t),i/F);await p.screenshot({path:`${f}/${String(i).padStart(4,'0')}.jpg`,type:'jpeg',quality:90})}await p.close()})]);
const mp4=path.join(salida,id+'.mp4');
await run('ffmpeg',['-v','error','-y','-framerate',''+F,'-i',f+'/%04d.jpg','-i',wav,...voces.flatMap(v=>['-i',v[0]]),...(voces.length?['-filter_complex',`[1]volume=.16[m];`+voces.map((v,i)=>`[${i+2}]aresample=44100,adelay=${Math.round(v[1]*1000)}:all=1[v${i}];`).join('')+`[m]${voces.map((v,i)=>`[v${i}]`).join('')}amix=inputs=${voces.length+1}:normalize=0:duration=first,loudnorm=I=-15:TP=-1.5[a]`,'-map','0:v','-map','[a]']:[]),'-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-ar','44100','-movflags','+faststart','-shortest',mp4]);
const m=cortes.slice(0,-1).map(c=>`eq(n,${Math.round((c+(G.escenas[cortes.indexOf(c)].rev?G.escenas[cortes.indexOf(c)].rev+.8:Math.min(1.2,G.escenas[cortes.indexOf(c)].dur*.6)))*F)})`).join('+');
await run('ffmpeg',['-v','error','-y','-i',mp4,'-vf',`select='${m}',scale=270:-1,tile=${cortes.length-1}x1`,'-frames:v','1','-update','1',path.join(salida,id+'.png')]);
fs.rmSync(f,{recursive:true});fs.rmSync(wav);console.log(mp4,dur+'s')}
await b.close()})().catch(e=>{console.error(e);process.exit(1)});
