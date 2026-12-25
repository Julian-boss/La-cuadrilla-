// Lee un guion .json o .txt. En el .txt: datos "clave=valor" y luego escenas que empiezan con "- frase".
//   t: palabra=Título | palabra=Título    n: 0>500;suf= millones;en=palabra    c: piezas    s: sello    e: golpe palabra
// Los números y los nombres en inglés se convierten solos a cómo se dicen; {lo que se ve|lo que se dice} para casos especiales.
const fs=require('fs');
const U='cero uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciséis diecisiete dieciocho diecinueve veinte veintiuno veintidós veintitrés veinticuatro veinticinco veintiséis veintisiete veintiocho veintinueve'.split(' '),D='x x x treinta cuarenta cincuenta sesenta setenta ochenta noventa'.split(' '),C='x ciento doscientos trescientos cuatrocientos quinientos seiscientos setecientos ochocientos novecientos'.split(' ');
const num=n=>n<30?U[n]:n<100?D[n/10|0]+(n%10?' y '+U[n%10]:''):n===100?'cien':n<1000?C[n/100|0]+(n%100?' '+num(n%100):''):n<1e6?(n<2000?'mil':num(n/1000|0).replace(/uno$/,'ún')+' mil')+(n%1000?' '+num(n%1000):''):(n<2e6?'un millón':num(n/1e6|0).replace(/uno$/,'ún')+' millones')+(n%1e6?' '+num(n%1e6):'');
const DIC={'GTA':'ge te a','Minecraft':'máincraft','Fortnite':'fórtnait','Drake':'dreik','TikTok':'tik tok','YouTube':'yutub','Spotify':'espótifai','Wrapped':'rapt','MrBeast':'míster bist','Backrooms':'bákrums','Google':'gúguel','Battlefield':'bátelfild','Toy Story':'toi estóri','Spider-Verso':'espáider verso','Spider-Man':'espáiderman','Star Wars':'estar uors','Starfighter':'estar fáiter','Avengers':'avényers','Secret Wars':'sícret uors','Doomsday':'dúmsdei','Frozen':'fróusen','skins':'esquins','skin':'esquin','therians':'zérians','therian':'zérian','quadrobics':'cuadróbics','Haaland':'jáland','Eiffel':'éifel','Lustig':'lústig','Sullivan':'súlivan','Koch':'coc','Reid':'rid','Jeremy':'yéremi','Christina':'cristina','Rayyan':'rayán','Kane Parsons':'kein pársons','Inky':'ínki','Team':'tim','Hollywood':'jólivud','Infinite':'ínfinit','Bad Bunny':'bad boni','Malcolm':'málcom','PlayStation':'pléi esteishon','Groenlandia':'groenlandia','Guinness':'guínes','Double P':'dobol pi','FC':'efe ce','INE':'ine','Shrek':'shrek','flyer':'flaier'};
const re=new RegExp(`\\{[^}]*\\}|(?<![\\p{L}\\d])(?:${Object.keys(DIC).sort((a,b)=>b.length-a.length).join('|')})(?![\\p{L}])|\\$?\\d[\\d,.]*\\d%?|\\$?\\d%?`,'gu');
const pe=x=>x.length+2+(/[.?!…]$/.test(x)?3:/[,:]$/.test(x)?1.5:0);
const decir=q=>{const t=q.replace(re,m=>{if(m[0]==='{')return m;if(DIC[m])return`{${m}|${DIC[m]}}`;let n=m.replace(/[$%,]/g,'');const [a,b]=n.split('.');return`{${m}|${num(+a)}${b?' punto '+num(+b):''}${m.endsWith('%')?' por ciento':''}${m[0]==='$'?' pesos':''}}`}),sv=[],voz=[],pesos=[];
 for(const k of t.match(/(?:\{[^}]*\}|[^\s{])+/g)){const v=k.replace(/\{([^|}]*)\|([^}]*)\}/g,'$1').split(' '),d=k.replace(/\{([^|}]*)\|([^}]*)\}/g,'$2');voz.push(d);const p=d.split(' ').reduce((s,x)=>s+pe(x),0),n=v.reduce((s,x)=>s+x.length,0);v.forEach(x=>{sv.push(x);pesos.push(p*x.length/n)})}
 return{voz:voz.join(' '),sv:sv.join(' '),pesos}};
const nk=x=>isNaN(+x)?x:+x,nw=x=>/^(0|0?\.\d+)$/.test(x)?+x:x; // fracción de la escena (0 a 1) o palabra
module.exports=f=>{const t=fs.readFileSync(f,'utf8');if(f.endsWith('.json'))return JSON.parse(t);
 const G={motor:'m3d',escenario:'libre',voz:'st5',vel:1.17,sin_pausas:true,fps:24,min:62,sello:'SESO FRITO',color:'#FFC914',escenas:[]};let e;
 for(const l of t.split('\n')){if(!l.trim())continue;let m;if(l.startsWith('- ')){const d=decir(l.slice(2).trim());e={...d,titulos:[],efectos:[],cosas:[]};if(!G.escenas.length)e.efectos.push(['golpe',.02]);G.escenas.push(e);continue}
  if(!e){m=/^(\w+)=(.*)$/.exec(l);if(!m)throw Error('línea rara: '+l);G[m[1]]=nk(m[2]);continue}
  m=/^\s*(\w+): ?(.*)$/.exec(l);if(!m)throw Error('línea rara: '+l);const [,k,v]=m;
  if(k==='t')e.titulos=v.split(' | ').map(x=>{const i=x.indexOf('=');return i<0||x.slice(0,i).includes('<')?[0,x]:[nw(x.slice(0,i)),x.slice(i+1)]});
  else if(k==='n'){const [r,...o]=v.split(';'),[a,b]=r.split('>').map(Number);e.num={de:a,a:b};for(const x of o){const i=x.indexOf('=');e.num[x.slice(0,i)]=(x.startsWith('en=')?nw:nk)(x.slice(i+1))}e.efectos.push(['tic',e.num.en??0,'+'+(e.num.dur||1.3)*.8])}
  else if(k==='c'){e.cosas=v.trim().split(/\s+/);let n=0;for(const c of e.cosas){const w=/>([^<~!@*^\/]+)/.exec(c);if(w&&w[1]!=='0'){if(c.startsWith('sacude'))e.efectos.push(['golpe',nw(w[1])]);else if(n++<3)e.efectos.push(['pop',nw(w[1])])}}}
  else if(k==='s')e.sello=v;else if(k==='cola')e.cola=+v;else if(k==='e')for(const x of v.split(' | ')){const [a,...b]=x.split(' ');e.efectos.push([a,...b.map(nw)])}
  else throw Error('no conozco '+k)}
 return G};
