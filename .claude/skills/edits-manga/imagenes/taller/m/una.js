// arma un edit corto con UNA sola figura: 7 golpes por los tres escenarios. Se usa desde una.html?f=nombre
import*as G from'./guion.js';const{D,R,fig,s,PULSO,usar}=G;
/** movimiento por defecto según el nombre de la capa. r: giro de→a en grados · s: escala de→a · z: hacia la cámara · o: temblor */
const mueve=n=>/atras|cola/.test(n)?{r:[14,0],o:2}:/mano|puno/.test(n)?{r:[8,0],s:[.74,1.05],z:.45,o:1.4}:/izq/.test(n)?{r:[12,0],o:1.6}:/der/.test(n)?{r:[-12,0],o:1.6}:null;
export async function una(n,op={}){const I=await(await fetch(`capas/${n}/info.json`)).json();let L={};try{const r=await fetch(`lazos/${n}.json`);if(r.ok)L=await r.json()}catch{}
 const an={};for(const c of I.capas){const m=mueve(c.n);if(m)an[c.n]=m}Object.assign(an,L.mueve||{});
 // encuadre: la cabeza queda cerca del borde de arriba (2,15) y el ancho entra en cuadro
 const alto=+(op.alto||L.alto||Math.min(2.7,2.15/(I.w/I.h)));D[n]={alto,y:+(op.y??L.y??(2.15-alto)),x:+(op.x??L.x??0),onda:L.onda??3.4,an};
 const c={luz:[.60,.80,.90]},P=k=>k*PULSO+.02,C=R[op.luz]||R.oro;
 usar([
  s('pasto',u=>[fig(n,-3.4,C,u)],{x:.5,rol:3},{v:1,sem:1}),
  s('pasto',u=>[fig(n,-3.2,R.viol,u,{x:.3}),fig(n,-7.2,C,u,{x:-1.8,fondo:.25})],{x:-.7,rol:-4},{v:-1,sem:2}),
  s('chorro'),
  s('ciudad',u=>[fig(n,-3.0,R.cian,u,{giro:-8-u*6,luz:[.46,.60,.70],ropa:.6})],{x:.5,rol:3},{sem:1}),
  s('ciudad',u=>[fig(n,-4.0,R.cian,u,{x:-.75,y:.1,giro:-6-u*6,neg:1}),fig(n,-2.7,R.cian,u,{x:.95,y:-.3,giro:-10-u*6,luz:[.38,.50,.60],ropa:.4,fase:.7})],{x:-.5,rol:-3},{sem:2,red:.85,panel:1}),
  s('nubes',u=>[fig(n,-3.4,R.cian,u,{...c})],{x:.4,rol:2,abajo:1},{sem:1}),
  s('nubes',u=>[fig(n,-3.0,R.blanco,u,{x:.1,...c}),fig(n,-6.4,R.cian,u,{x:-1.9,y:.1,luz:[.45,.62,.72],fondo:.12})],{x:-.6,rol:-3},{sem:4,fin:1})],
  [0,P(1),P(2),P(2)+.32,P(3)+.32,P(4)+.32,P(5)+.32,P(6)+.32],P(6)+.32+.34)}
