// Junta título, texto y hashtags de cada video en TEXTOS.md y en la página con botones de copiar. Uso: node videos/textos.js SALIDA (SALIDA/pagina queda lista para publicar; las portadas salen de las hojas -prueba.png)
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process'),leer=require('./leer.js'),sal=process.argv[2];
// día y guiones: 1 de tendencia, 1 de curiosidades y 1 de La Cuadrilla Digital (los que empiezan con d). Reyes y fechas van primero para que alcancen a pedir. Therians y aura van antes que Google (ahí dice "ya los expliqué"), y el pulpo después de therians
const DIAS=[['2026-12-25','02-que-pasaria-sol','02-doomsday-cara','02-digital-dos-negocios'],['2026-12-26','t01-gta-record','v05-torre-eiffel','d06-reyes'],['2026-12-27','t04-farmear-aura','v10-te-enganan','d01-tacos'],['2026-12-28','t05-therians','v01-sol-desaparece','d07-fechas'],['2026-12-29','t12-uvas','v03-pulpo','d03-a-o-b'],['2026-12-30','t06-google-mexico','v08-un-minuto','d02-errores'],['2026-12-31','t08-wrapped','v07-lluvia-vidrio','d10-que-vendes'],['2027-01-01','t09-pelis-2027','v02-hoyo-tierra','d05-te-buscan'],['2027-01-02','t02-gta-vs-minecraft','v09-tiburon-viejo','d08-en-vivo'],['2027-01-03','t03-concierto-fortnite','v06-siete-rayos','d04-logo'],['2027-01-04','t10-backrooms','v04-guerra-emus','d09-asi-se-pide'],['2027-01-05','t07-mrbeast-500','t11-artemis']];
const CUENTAS=[['TikTok de Seso Frito','Datos raros y retos que te fríen el seso 🧠🍳\nVideo nuevo diario 👇'],['YouTube de Seso Frito','Aquí se te fríe el seso 🧠🍳\nDatos raros, juegos, pelis, tendencias y preguntas locas de "¿qué pasaría si…?" en un minuto.\nVideos nuevos todos los días. Suscríbete y manda este canal a tu amigo más curioso.'],['Instagram de La Cuadrilla Digital','Flyers, logos y redes para tu negocio 📲\nChihuahua, México\nPide el tuyo por WhatsApp: 614 363 8161']];
const v=id=>{const j=path.join(__dirname,'guiones',id+'.json'),G=fs.existsSync(j)?JSON.parse(fs.readFileSync(j)):leer(path.join(__dirname,'guiones',id+'.txt')),digital=/digital|^d\d/.test(id);
 let texto=G.texto,tags=G.tags;if(!tags){tags=(texto.match(/#\S+/g)||[]).slice(0,5).join(' ');texto=texto.replace(/\s*#\S+/g,'').trim()}
 if([...G.titulo].length>90)console.error(`OJO ${id}: título de ${[...G.titulo].length} letras (YouTube acepta 100)`);
 if(tags.split(' ').length>5)console.error(`OJO ${id}: TikTok solo acepta 5 hashtags`);
 return{id,digital,titulo:G.titulo,texto,tags}};
const D=DIAS.map(([d,...x])=>({d,v:x.map(v)})),dia=d=>new Date(d+'T12:00').toLocaleDateString('es-MX',{weekday:'long',day:'numeric',month:'long'});
let md='# Textos para subir los videos\n\nCada bloque se copia tal cual. En YouTube el título va aparte.\n';
for(const {d,v:x}of D){md+=`\n## ${dia(d)}\n`;for(const q of x)md+=`\n**${q.id}.mp4**${q.digital?' (La Cuadrilla Digital)':''}\n\n\`\`\`\n${q.titulo}\n${q.texto}\n${q.tags}\n\`\`\`\n`}
md+='\n## Bios de las cuentas\n';for(const [n,t]of CUENTAS)md+=`\n**${n}**\n\n\`\`\`\n${t}\n\`\`\`\n`;
fs.writeFileSync(__dirname+'/TEXTOS.md',md);
const p=path.join(sal,'pagina');fs.mkdirSync(p,{recursive:true});
for(const {id}of D.flatMap(x=>x.v)){const h=path.join(sal,id+'-prueba.png'),o=path.join(p,id+'.jpg');if(fs.existsSync(h))execFileSync('ffmpeg',['-v','error','-y','-i',h,'-vf','crop=300:533:0:0','-frames:v','1','-q:v','4',o]);else if(!fs.existsSync(o))console.error('falta portada',id)}
const seso=fs.readFileSync(__dirname+'/seso.svg','utf8'),js=x=>JSON.stringify(x).replace(/</g,'\\u003c');
fs.writeFileSync(p+'/index.html',fs.readFileSync(__dirname+'/textos.html','utf8').replace('<!--SESO-->',()=>seso).replace('/*DIAS*/[]',()=>js(D)).replace('/*CUENTAS*/[]',()=>js(CUENTAS)));
console.log(p+'/index.html',D.flatMap(x=>x.v).length,'videos');
