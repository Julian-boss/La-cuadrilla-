// El Flyersaurio: un flyer gigante con patas, garras, cola y mal carácter. Con {disco:1} es el logo feo.
import {THREE,cl,ss,mix,azar,mat,luz,M,G,en,esf,cap,cil,lienzo,brillo} from './motor.js';
import {dibujo} from './arte.js';
export const AN=5,AL=AN/.72,BASE=2.5; // ancho y alto del flyer, y a qué altura empieza
const curva=(x,y)=>-x*x*.05+.07*Math.sin(x*1.6+y*.9);
const losa=(w,h,d,disco)=>{const g=disco?new THREE.CylinderGeometry(w/2,w/2,d,64,1):new THREE.BoxGeometry(w,h,d,22,26,1);if(disco){g.rotateX(1.5708);return g}const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)+curva(p.getX(i),p.getY(i)));g.computeVertexNormals();return g};
// contorno irregular como papel roto. Devuelve puntos arriba y abajo
const boca=(w,h,s,j)=>{const n=26,A=[],B=[];for(let i=0;i<=n;i++){const k=i/n*2-1,e=Math.pow(Math.max(0,1-k*k),.55);A.push([k*w/2,h/2*e+(i%n?(azar(i*3+s)-.5)*j:0)]);B.push([k*w/2,-h/2*e+(i%n?(azar(i*5+s)-.5)*j:0)])}const q=new THREE.Shape();A.forEach(([x,y],i)=>i?q.lineTo(x,y):q.moveTo(x,y));B.slice().reverse().slice(1).forEach(([x,y])=>q.lineTo(x,y));return new THREE.ShapeGeometry(q)};
export const flyersaurio=(o={})=>{const W=o.disco?5.6:AN,H=o.disco?5.6:AL,D=.42;
 const pt=lienzo(256,256,(c,w,h)=>{c.fillStyle='#fff';c.fillRect(0,0,w,h);for(let i=0;i<46;i++){c.fillStyle=i%3?'#a9c39f':'#d7e6cf';c.beginPath();c.ellipse(azar(i)*w,azar(i*3)*h,6+azar(i*5)*17,5+azar(i*7)*13,azar(i)*3,0,7);c.fill()}});
 const P=new THREE.MeshStandardMaterial({color:'#4fae4a',map:pt,roughness:.5}),HU=mat('#fff3d6',{roughness:.35}),N=mat('#0b0d14',{roughness:.15}),pap=new THREE.MeshStandardMaterial({color:'#f4f1e8',roughness:.8});
 // arte: un lienzo que se puede barrer de un diseño a otro
 const cv=document.createElement('canvas');cv.width=720;cv.height=1000;const X=cv.getContext('2d'),tx=new THREE.CanvasTexture(cv);tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=8;const F=new THREE.MeshStandardMaterial({map:tx,roughness:.62,emissive:'#fff',emissiveMap:tx,emissiveIntensity:.32});
 const g=new THREE.Group(),cu=new THREE.Group(),panza=new THREE.Group();cu.position.y=BASE;cu.add(panza);let vis;
 if(o.disco){const t=dibujo('arte','logo-malo').t,m=new THREE.MeshStandardMaterial({map:t,roughness:.6,transparent:true,alphaTest:.4,emissive:'#fff',emissiveMap:t,emissiveIntensity:.3}),pl=M(new THREE.PlaneGeometry(W,H),m,[0,H/2,D/2+.02]);panza.add(M(losa(W,H,D,1),pap,[0,H/2,0]),pl)}
 else{const m=M(losa(W,H,D),[pap,pap,pap,pap,F,pap],[0,H/2,0]);panza.add(m)}
 // boca: hoyo en el papel, dientes y lengua
 const bw=3.5,bh=1.9,bo=new THREE.Group(),by=o.disco?H*.4:H*.545,papel=M(boca(bw+.34,bh+.34,2,.3),mat('#fbf7ec',{side:2,roughness:.9})),hoyo=M(boca(bw,bh,7,.16),new THREE.MeshStandardMaterial({color:'#4a0a16',roughness:.9,side:2}),[0,0,.03]),fuego=brillo('#ff5a2a',2.6,0),len=M(esf(.62),mat('#e8566f',{roughness:.35}),[0,-.5,.06],null,[1.25,.5,.25]);
 papel.castShadow=hoyo.castShadow=false;const DI=[];for(let i=0;i<8;i++)for(const s of[1,-1]){const k=(i+.5)/8*2-1,d=M(new THREE.ConeGeometry(.15+.05*azar(i*3+s),.62,8),HU,null,[s>0?3.1416:0,0,0]);d.k=k;d.s=s;DI.push(d);bo.add(d)}
 bo.add(papel,hoyo,len,fuego);bo.position.set(0,by,D/2+.05);panza.add(bo);
 // ojos de rana arriba del papel
 const ojo=x=>{const e=new THREE.Group(),b=M(esf(.66,36),mat('#fff',{roughness:.12})),iris=M(esf(.34),new THREE.MeshStandardMaterial({color:'#ff3b1f',emissive:'#ff3b1f',emissiveIntensity:.9,roughness:.2}),null,null,[1,1,.35]),pu=M(esf(.2),N,null,null,[.45,1.35,.35]),br=M(esf(.075),luz('#fff',1.4)),mi=new THREE.Group();iris.position.z=.55;pu.position.z=.655;br.position.set(.14,.17,.7);mi.add(iris,pu,br);const pa=M(new THREE.SphereGeometry(.71,32,18,0,6.2832,0,1.5708),P),pb=M(new THREE.SphereGeometry(.7,32,18,0,6.2832,0,1.5708),P,null,[3.1416,0,0]),ce=M(cap(.13,1.0),mat('#1f5a2a',{roughness:.7}),null,[0,0,1.5708]);e.add(b,mi,pa,pb,ce,M(cil(.5,.62,.7),P,[0,-.55,-.1]));Object.assign(e,{mi,pa,pb,ce,iris,pu,br,x});e.position.set(x*1.12,H+.3,.12);return e},oi=ojo(-1),od=ojo(1);panza.add(oi,od);
 // cresta de papel doblado
 const cr=[-1.9,-.95,0,.95,1.9].map((x,i)=>{const c=M(new THREE.ConeGeometry(.42,1.25-.16*Math.abs(x),4),mat(['#ff00c8','#ffe600','#39ff14','#00d5ff','#ff7a00'][i],{roughness:.6}),[x,H+.42-.05*Math.abs(x)*(o.disco?9:1),-.22],[-.12,.785,-x*.13],[1,1,.45]);return c});panza.add(...cr);
 // brazos cortos con garras
 const br=x=>{const co=G(M(cap(.2,.5),P,[0,-.38,0]),M(esf(.3),P,[0,-.82,.06],null,[1,.8,1]),...[-1,0,1].map(k=>M(new THREE.ConeGeometry(.075,.34,10),HU,[k*.17,-1.08,.16],[2.75,0,k*.25]))),s=G(M(esf(.42),P),M(cap(.27,.55),P,[0,-.45,0]),co);co.position.y=-.86;s.co=co;s.position.set(x*(W/2+.12),o.disco?H*.42:H*.4,.1);return s},bi=br(-1),bd=br(1);panza.add(bi,bd);
 // cola
 const co=[...Array(11)].map((_,i)=>{const r=.86-i*.066,e=M(esf(r,20),P);if(i%2===0&&i<10)e.add(M(new THREE.ConeGeometry(r*.35,r*.9,4),mat(['#ffe600','#ff00c8','#00d5ff'][i/2%3|0],{roughness:.6}),[0,r*1.1,0],null,[1,1,.5]));cu.add(e);return e});
 // cadera y patas
 cu.add(M(esf(1.25),P,[0,-.32,-.95],null,[1.5,.6,.85]));
 const pi=x=>{const s=G(M(esf(.82),P,[0,-.78,-.05],null,[.95,1.02,1]),M(cap(.44,.75),P,[0,-1.35,.05]),M(esf(.8),P,[0,-2.12,.4],null,[1.02,.46,1.4]),...[-1,0,1].map(k=>M(new THREE.ConeGeometry(.17,.5,12),HU,[k*.46,-2.28,1.42-.12*Math.abs(k)],[1.75,0,-k*.16])));s.position.set(x*1.35,BASE-.05,-.25);return s},pI=pi(-1),pD=pi(1);
 g.add(cu,pI,pD);
 // --- arte ---
 g.arte=(base,sobre,k=0,pinta,dir=1)=>{/* dir -1: de abajo hacia arriba */if(o.disco)return;const q=[base,sobre,k.toFixed(3),pinta||'',dir].join();if(q===vis)return;vis=q;const I=n=>dibujo('arte',n).t.image;X.setTransform(1,0,0,1,0,0);X.drawImage(I(base),0,0);if(sobre&&k>0){const y=dir>0?k*1180-90:1000-(k*1180-90);X.save();X.beginPath();X.moveTo(0,dir>0?0:1000);X.lineTo(720,dir>0?0:1000);const L=[];for(let i=0;i<=36;i++){const x=720-i*20,c=Math.pow(Math.max(0,Math.sin(i*1.9+1)),3)*110+40*Math.sin(i*.7);L.push([x,y+dir*c*Math.min(1,k*4)])}L.forEach(([a,b])=>X.lineTo(a,b));X.closePath();X.clip();X.drawImage(I(sobre),0,0);X.restore();if(pinta){X.lineWidth=34;X.lineCap=X.lineJoin='round';L.forEach(([a,b],i)=>{if(!i)return;X.strokeStyle=(i*20/720+.02)>.5?pinta[0]:pinta[1];X.beginPath();X.moveTo(...L[i-1]);X.lineTo(a,b);X.stroke()});X.lineWidth=7;X.strokeStyle='#ffffffb0';X.beginPath();L.forEach(([a,b],i)=>i?X.lineTo(a,b-9):X.moveTo(a,b-9));X.stroke()}}tx.needsUpdate=true};
 // --- cuerpo: malo 1=furioso 0=buena onda; abre=boca; mira=[x,y]; paso=[izq,der] altura de cada pata; ---
 g.pose=({T=0,malo=1,abre=.12,mira=[0,0],paso=[0,0],i=[.9,.35,1.1],d=[.9,.35,1.1],incl=.06,ladea=0,sube=0,cerrado=0,giraCola=1,sinboca=0,ojos=1})=>{
  P.color.set('#46a544').lerp(new THREE.Color('#62cf55'),1-malo);
  cu.position.y=BASE+sube+.07*Math.sin(T*3)+.18*(paso[0]+paso[1]);cu.rotation.set(incl,0,ladea+.05*(paso[1]-paso[0]));
  pI.position.y=BASE-.05+paso[0]*1.25+Math.min(0,sube)*.5;pD.position.y=BASE-.05+paso[1]*1.25+Math.min(0,sube)*.5;pI.rotation.x=-paso[0]*.55;pD.rotation.x=-paso[1]*.55;
  for(const [b,q,x]of[[bi,i,-1],[bd,d,1]]){b.rotation.set(-q[0],0,x*q[1]);b.co.rotation.set(-q[2],0,-x*(q[3]||0))}
  const k=cl(abre,.05,1.15),bb=!sinboca;bo.visible=bb;if(bb){papel.scale.y=mix(.12,1,k);hoyo.scale.y=mix(.05,1,k);len.visible=k>.35;len.scale.set(1.25,.5*k,.25);len.position.y=-.52*k;DI.forEach(q=>{const e=Math.pow(Math.max(0,1-q.k*q.k),.55);q.position.set(q.k*(bw/2-.12),q.s*(bh/2*e*mix(.05,1,k))-q.s*.16*mix(.6,1.25,k),.13);q.scale.setScalar(mix(.62,1,k)*(.75+.25*e))})}
  const pes=(T*.37+.4)%1<.04?1:0;for(const e of[oi,od]){const cie=cl(cerrado+pes,0,1);e.mi.rotation.set(-mira[1]*.5,mira[0]*.6,0);e.iris.material.color.set('#ff3b1f').lerp(new THREE.Color('#6b3d17'),1-malo);e.iris.material.emissive.set('#ff3b1f');e.iris.material.emissiveIntensity=.95*malo;e.iris.scale.set(mix(1.15,1,malo)*ojos,mix(1.15,1,malo)*ojos,.35);e.pu.scale.set(mix(1.1,.42,malo)*ojos,mix(1.1,1.35,malo)*ojos,.35);
   // párpados: enojado baja hacia el centro
   e.pa.rotation.set(mix(mix(-1.05,-.62,malo),.02,cie),0,-e.x*.34*malo);e.pb.rotation.set(3.1416+mix(mix(1.2,.95,malo),.0,cie),0,0);e.ce.position.set(0,mix(.92,.66,malo)-.45*cie,.5-.1*(1-malo));e.ce.rotation.z=1.5708-e.x*mix(-.16,.42,malo)}
  co.forEach((c,q)=>{const a=q*.24;c.position.set(Math.sin(a+T*1.7*giraCola)*.16*q+.05*q*q*.35,-.1-q*.17+q*q*.021,-1.15-q*.62)});cr.forEach((c,q)=>c.rotation.z=-(q-2)*.12+.06*Math.sin(T*5+q))};
 Object.assign(g,{cu,panza,bo,fuego,oi,od,bi,bd,pI,pD,H,W,by,P,F,cresta:cr});g.arte('malo0');g.pose({});return g};
// pisadas: lista de segundos en que cae cada pata (izquierda, derecha, izquierda...). Devuelve alturas y temblor
export const pisadas=(u,L,dur=.55)=>{const paso=[0,0];let golpe=0,ult=9;L.forEach((t,k)=>{const q=(u-(t-dur))/dur;if(q>0&&q<1)paso[k%2]=q<.62?ss(0,.62,q):1-((q-.62)/.38)**2;if(u>=t){golpe=Math.max(golpe,Math.exp(-(u-t)*6.5));ult=u-t}});return{paso,golpe,ult}};
