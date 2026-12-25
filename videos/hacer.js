// Uso: node videos/hacer.js CARPETA_SALIDA guion1.json guion2.json ...
// Saca un .mp4 vertical y una hoja de cuadros (.png) por guion.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),{spawn}=require('child_process');
const run=(c,a)=>new Promise((ok,no)=>spawn(c,a,{stdio:['ignore','inherit','inherit']}).on('close',x=>x?no(Error(c+' '+x)):ok()));
const F=30,W=4,[salida,...gs]=process.argv.slice(2);
(async()=>{const b=await chromium.launch();fs.mkdirSync(salida,{recursive:true});
for(const g of gs){const G=JSON.parse(fs.readFileSync(g)),id=path.basename(g,'.json'),f=path.join(salida,'cuadros-'+id),svg=fs.readFileSync(path.join(__dirname,G.tema=='seso'?'seso.svg':'cubeto.svg'),'utf8');
fs.rmSync(f,{recursive:true,force:true});fs.mkdirSync(f);
const ps=await Promise.all([...Array(W)].map(async()=>{const p=await b.newPage({viewport:{width:1080,height:1920}});await p.goto('file://'+__dirname+'/plantilla.html');p.info=await p.evaluate(([G,s])=>cargar(G,s),[G,svg]);return p}));
const {dur,cortes,desborde}=ps[0].info,N=Math.round(dur*F);if(desborde.length)console.log('OJO, texto muy largo en',id,desborde);
const wav=path.join(salida,id+'.wav');
await Promise.all([run('python3',[__dirname+'/musica.py',wav,dur,G.bpm||(G.tema=='seso'?126:112),G.tema=='seso'?3:0,cortes.slice(1,-1).join(',')]),
...ps.map(async(p,w)=>{for(let i=w;i<N;i+=W){await p.evaluate(t=>dibujar(t),i/F);await p.screenshot({path:`${f}/${String(i).padStart(4,'0')}.jpg`,type:'jpeg',quality:90})}await p.close()})]);
const mp4=path.join(salida,id+'.mp4');
await run('ffmpeg',['-v','error','-y','-framerate',''+F,'-i',f+'/%04d.jpg','-i',wav,'-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-ar','44100','-movflags','+faststart','-shortest',mp4]);
const m=cortes.slice(0,-1).map(c=>`eq(n,${Math.round((c+1.2)*F)})`).join('+');
await run('ffmpeg',['-v','error','-y','-i',mp4,'-vf',`select='${m}',scale=270:-1,tile=${cortes.length-1}x1`,'-frames:v','1','-update','1',path.join(salida,id+'.png')]);
fs.rmSync(f,{recursive:true});fs.rmSync(wav);console.log(mp4,dur+'s')}
await b.close()})().catch(e=>{console.error(e);process.exit(1)});
