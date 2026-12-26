// Cubeto, la mascota de La Cuadrilla (el mismo de cubeto.svg) en 3D. Se mueve con las mismas poses que mono().
import {THREE,mat,luz,M,G,esf,cap,cil,toro,caja,texto3,capa} from './motor.js';
const AZ='#1f7bff',MA='#12254D',NO='#0A1A3A',BL='#f5f8fd';
export const cubeto=(o={})=>{const A=mat(AZ,{roughness:.32}),W=mat(BL,{roughness:.35}),N=mat('#0f2350',{roughness:.95,envMapIntensity:.25}),K=mat(NO,{roughness:.25});
 const R=y=>.64+.24*y/1.5,lat=(y0,y1,d,m)=>M(new THREE.CylinderGeometry(R(y1)+d,R(y0)+d,y1-y0,56,1,true),m,[0,(y0+y1)/2,0]);
 // cuerpo: el origen queda en la base de la cubeta
 const cu=G(M(new THREE.LatheGeometry([[0,0],[.56,0],[.62,.03],[.645,.09],[.88,1.5],[.8,1.5]].map(a=>new THREE.Vector2(...a)),56),A),lat(.86,1.16,.012,W),M(toro(.89,.085),W,[0,1.52,0],[1.5708,0,0]),M(cil(.88,.88,.06,56),W,[0,1.52,0]));
 // gorra
 const go=G(M(new THREE.SphereGeometry(.66,44,24,0,6.2832,0,1.5708),N,[0,0,0],null,[1,.92,1]),M(toro(.655,.035),W,[0,.03,0],[1.5708,0,0]),M(esf(.075),A,[0,.62,0]));
 const vs=new THREE.Shape();vs.moveTo(-.56,0);vs.quadraticCurveTo(-.5,.74,0,.76);vs.quadraticCurveTo(.5,.74,.56,0);vs.lineTo(-.56,0);const vg=new THREE.ExtrudeGeometry(vs,{depth:.05,bevelEnabled:true,bevelSize:.03,bevelThickness:.025,bevelSegments:3,curveSegments:24});
 go.add(M(vg,A,[0,.05,.36],[1.5708-.12,0,0]));const lc=texto3('LC',.27,W,.2);lc.position.set(0,.34,.6);lc.rotation.x=-.42;go.add(lc);go.position.set(0,1.56,-.02);go.rotation.x=-.1;cu.add(go);
 // cara
 const ojo=x=>{const g=G(M(esf(.235,36),K,[0,0,-.03],null,[1,1.12,.5]),M(esf(.2,36),mat('#fff',{roughness:.15}),null,null,[1,1.14,.6]),M(esf(.105),K,[-x*.12,-.01,.075],null,[1,1.05,.5]),M(esf(.034),luz('#fff',1),[-x*.12+.04,.045,.128]));g.position.set(x,1.0,Math.sqrt(R(1)**2-x*x)-.0);g.rotation.y=x*.7;return g},oi=ojo(-.285),od=ojo(.285);
 const ceja=x=>M(cap(.032,.2),K,[x,1.33,Math.sqrt(R(1.33)**2-x*x)+.03],[-.12,x*.7,1.5708]),ci=ceja(-.285),cd=ceja(.285);
 const boca=G(M(esf(.17,30),K,null,null,[1,1,.3]),M(esf(.1),mat('#ff6f86'),[0,-.075,.025],null,[1,.6,.3]));boca.position.set(0,.6,R(.6)+.005);boca.rotation.x=.16;
 const D=(r,h,z,m,y=0)=>{const q=new THREE.Shape();q.moveTo(-r,0);q.quadraticCurveTo(0,-.035,r,0);q.bezierCurveTo(r*.95,-h*1.3,-r*.95,-h*1.3,-r,0);return M(new THREE.ExtrudeGeometry(q,{depth:.03,bevelEnabled:true,bevelSize:.018,bevelThickness:.012,bevelSegments:3,curveSegments:24}),m,[0,y,z])},risa=G(D(.21,.23,0,K),M(esf(.1),mat('#ff6f86'),[0,-.135,.03],null,[1.05,.5,.22]),M(caja(.3,.045,.03,.015),mat('#fff'),[0,-.03,.035]));risa.position.set(0,.72,R(.62)+.005);risa.rotation.x=.16;cu.add(risa);
 const cie=M(toro(.13,.03,2.6),K,[.285,.95,R(1)-.02],[0,.2,.27]);cu.add(cie);
 const son=M(toro(.17,.03,2.2),K,[0,.72,R(.62)+.02],[.16,0,-1.5708-1.1]);cu.add(oi,od,ci,cd,boca,son);cu.position.y=.42;
 // brazos y piernas
 const br=x=>{const co=G(M(cap(.075,.3),W,[0,-.2,0]),M(cil(.12,.12,.09,28),W,[0,-.4,0]),M(esf(.185,28),A,[0,-.55,0],null,[1,1.05,.9]),M(cap(.062,.1),A,[-x*.13,-.47,.1],[.5,0,x*.6])),s=G(M(esf(.12),W),M(cap(.075,.32),W,[0,-.21,0]));co.position.y=-.42;s.add(co);s.position.set(x*.8,1.38,0);s.co=co;return s},bi=br(-1),bd=br(1);
 const pi=x=>{const s=G(M(cap(.08,.3),W,[0,-.14,0]),M(esf(.2),A,[0,-.37,.08],null,[.95,.62,1.4]),M(cil(.2,.2,.05,32),W,[0,-.47,.08],null,[.95,1,1.4]));s.position.set(x*.32,.5,0);return s},pI=pi(-1),pD=pi(1);
 const t=G(cu,bi,bd),g=G(t,pI,pD);if(o.capa){const m=mat(o.capa,{roughness:.6});g.capa=capa(o.capa,2.15,2.1);g.capa.position.set(0,.84,-.9);t.add(g.capa,M(toro(.86,.06),m,[0,1.84,0],[1.5708,0,0]),...[-1,1].map(x=>M(esf(.1),m,[x*.5,1.84,.74])))}Object.assign(g,{cabeza:cu,torso:t,gorra:go,bi,bd,pI,pD,oi,od});
 g.pose=({i=[0,.12,.15],d=[0,.12,.15],hab=.12,cejas=0,ojos=1,cab=[0,0,0],T=0,pies=0,mira=0,guino=0,viento=1})=>{const f=q=>Math.max(q,.22);bi.rotation.set(-i[0],0,-f(i[1]));bi.co.rotation.set(-i[2],0,i[3]||0);bd.rotation.set(-d[0],0,f(d[1]));bd.co.rotation.set(-d[2],0,-(d[3]||0));
  const ab=hab>.14,tr=cejas<-.4&&cab[0]>.2;const oo=ojos>1.15||cejas>.05||cejas<-.38;boca.visible=ab&&oo;risa.visible=ab&&!oo;risa.scale.set(1.06-.12*hab,.35+hab*.95,1);cie.visible=!!guino;od.visible=!guino;son.visible=!ab;boca.scale.set(1.05-.3*hab,.25+hab*.85,1);son.rotation.z=tr?1.5708-1.1:-1.5708-1.1;son.position.y=tr?.5:.72;
  const pa=(T*.31+(o.sem||0))%1<.035?.08:1;oi.scale.set(1+(ojos-1)*.5,ojos*pa,1);od.scale.set(1+(ojos-1)*.5,ojos*pa,1);for(const e of[oi,od])e.children.slice(2).forEach(k=>{k.position.x0??=k.position.x;k.position.x=k.position.x0+mira*.05});
  ci.rotation.z=1.5708-cejas;cd.rotation.z=1.5708+cejas;ci.position.y=cd.position.y=1.33+.05*(ojos-1)*2;
  t.rotation.set(cab[0]*.45+.015*Math.sin(T*2.1),cab[1]*.6+.03*Math.sin(T*1.3),cab[2]*.7+.02*Math.sin(T*1.9));cu.scale.set(1,1+.012*Math.sin(T*3),1);pI.rotation.x=pies;pD.rotation.x=-pies;g.capa&&g.capa.mover(T,viento)};g.pose({});return g};
