// Junta título, texto y hashtags de cada video en TEXTOS.md y en la página con botones de copiar. Uso: node videos/textos.js SALIDA (SALIDA/pagina queda lista para publicar; las portadas salen de las hojas -prueba.png)
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process'),leer=require('./leer.js'),sal=process.argv[2];
// día, video y publicación. Solo La Cuadrilla Digital (los de Seso Frito siguen en guiones/ por si se retoman)
const DIAS=[['2026-12-26','e04-flyersaurio','p01-soy-cubeto'],['2026-12-27','d06-reyes','p05-reyes'],['2026-12-28','e01-soy-cubeto','p02-que-hacemos'],['2026-12-29','e03-el-sobrino','p03-a-o-b'],['2026-12-30','d01-tacos','p07-asi-de-facil'],['2026-12-31','d07-fechas','p04-tres-errores'],['2027-01-01','e02-precio-inbox','p06-logo'],['2027-01-02','d02-errores','p08-etiqueta'],['2027-01-03','d05-te-buscan','p09-cuanto-cuesta'],['2027-01-04','d03-a-o-b'],['2027-01-05','d04-logo'],['2027-01-06','d08-en-vivo'],['2027-01-07','d09-asi-se-pide'],['2027-01-08','d10-que-vendes']];
const {POSTS}=require('./publicaciones.js');
const CUENTAS=[['Nombre','La Cuadrilla Digital | Flyers y logos'],['Bio de Instagram y Facebook','Soy Cubeto 🪣 Hago flyers, logos y redes para tu negocio\n📍 Chihuahua\n💬 Dime qué vendes y te cotizo\n👇 WhatsApp 614 363 8161',150],['Bio de TikTok','Flyers, logos y redes para tu negocio 🪣 WhatsApp 614 363 8161',80],['Enlace del perfil','https://wa.me/526143638161']];
for(const [n,t,m]of CUENTAS)if(m&&t.length>m)console.error(`OJO ${n}: ${t.length} de ${m} letras`);
const v=id=>{const P=POSTS.find(q=>q.id===id);if(P)return{...P,foto:true};const j=path.join(__dirname,'guiones',id+'.json'),G=fs.existsSync(j)?JSON.parse(fs.readFileSync(j)):leer(path.join(__dirname,'guiones',id+'.txt')),digital=/digital|^[de]\d/.test(id);
 let texto=G.texto,tags=G.tags;if(!tags){tags=(texto.match(/#\S+/g)||[]).slice(0,5).join(' ');texto=texto.replace(/\s*#\S+/g,'').trim()}
 if([...G.titulo].length>90)console.error(`OJO ${id}: título de ${[...G.titulo].length} letras (YouTube acepta 100)`);
 if(tags.split(' ').length>5)console.error(`OJO ${id}: TikTok solo acepta 5 hashtags`);
 return{id,digital,titulo:G.titulo,texto,tags}};
const D=DIAS.map(([d,...x])=>({d,v:x.map(v)})),dia=d=>new Date(d+'T12:00').toLocaleDateString('es-MX',{weekday:'long',day:'numeric',month:'long'});
let md='# Textos de La Cuadrilla Digital\n\nCada bloque se copia tal cual.\n';
for(const {d,v:x}of D){md+=`\n## ${dia(d)}\n`;for(const q of x)md+=`\n**${q.id}.${q.foto?'png':'mp4'}**\n\n\`\`\`\n${q.titulo}\n${q.texto}\n${q.tags}\n\`\`\`\n`}
md+='\n## Perfil\n';for(const [n,t]of CUENTAS)md+=`\n**${n}**\n\n\`\`\`\n${t}\n\`\`\`\n`;
fs.writeFileSync(__dirname+'/TEXTOS.md',md);
const p=path.join(sal,'pagina');fs.mkdirSync(p,{recursive:true});
const pub=n=>path.join(sal,'publicaciones',n+'.png'),jpg=(e,o,vf)=>execFileSync('ffmpeg',['-v','error','-y','-i',e,'-vf',vf,'-frames:v','1','-q:v','2',o]);
for(const {id,foto}of D.flatMap(x=>x.v)){const h=foto?pub(id):path.join(sal,id+'-prueba.png'),o=path.join(p,id+'.jpg');if(!fs.existsSync(h)){if(!fs.existsSync(o))console.error('falta portada',id);continue}jpg(h,o,foto?'null':'crop=300:533:0:0')}
jpg(pub('foto-de-perfil'),p+'/foto-de-perfil.jpg','null');
const js=x=>JSON.stringify(x).replace(/</g,'\\u003c');
fs.writeFileSync(p+'/index.html',fs.readFileSync(__dirname+'/textos.html','utf8').replace('/*DIAS*/[]',()=>js(D)).replace('/*CUENTAS*/[]',()=>js(CUENTAS)));
console.log(p+'/index.html',D.flatMap(x=>x.v).length,'piezas');
