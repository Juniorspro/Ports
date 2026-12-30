import*as M from'./motor.js';import*as E from'./escenas.js';const{cl,mix,ss,eo,rnd}=M;
// la música va a 118 pulsos por minuto: un corte cada 0,508 s, apenas después del golpe
export const PULSO=.508;const P=k=>k*PULSO+.02;
export const CORTES=[0,P(1),P(2),P(3),P(4),P(5),P(6),3.42,3.74,...Array.from({length:17},(_,i)=>P(8+i))];
export const R={oro:[2.6,1.75,.55],verde:[.35,2.9,1.05],rojo:[3.1,1.05,.55],cian:[1.0,1.9,2.4],viol:[2.0,.85,2.9],blanco:[1.5,1.9,2.2],naran:[2.9,.95,.75]};
// figura base por personaje: tamaño y capas animadas (r: de→a en grados; o: temblor; s: escala; z: hacia cámara)
export const D={
 d3_67:{alto:3.75,y:-1.34,x:.05,ropa:.55,onda:3,an:{brazo_der:{r:[-10,0],o:1.6},brazo_izq:{r:[10,0],o:1.2}}},
 d5_191:{alto:2.3,y:-0.1,x:.1,onda:3,an:{brazo_izq:{r:[14,0],s:[.72,1.04],z:.42,o:1.8},brazo_der:{r:[-16,0],o:2}}},
 d5_52:{alto:2.45,y:-0.28,x:.0,onda:2.6,piel:.92,an:{brazo_der:{r:[-9,0],s:[.70,1.03],z:.5,o:1.1},puno_atras:{r:[14,0],o:2}}},
 c2_46:{alto:3.2,y:-1.05,x:.0,onda:3.4,an:{brazo_der:{r:[-6,0],o:1.2}}},
 d4_3:{alto:3.0,y:-0.86,x:.1,onda:4.2,fo:1.1,an:{brazo_izq:{r:[7,0],o:1.6}}},
 d2_3:{alto:2.45,y:-0.26,x:.0,onda:2.6,an:{mano_arriba:{r:[-12,0],s:[.8,1.05],z:.36,o:2},mano_abajo:{r:[10,0],s:[.85,1.05],z:.42,o:1.6}}},
 d4_119:{alto:2.95,y:-0.72,x:.0,onda:2.6,piel:1.05,an:{brazo_izq:{r:[-13,0],o:1.6},brazo_der:{r:[13,0],o:1.6,f:.3}}},
 d5_22:{alto:2.75,y:-0.28,x:.05,onda:4,an:{brazo_izq:{r:[-16,2],s:[.8,1.06],z:.5,o:2.4},brazo_der:{r:[16,-2],o:2.4}}},
 d3_98:{alto:3.15,y:-0.86,x:.05,onda:4,an:{brazo_izq:{r:[-12,0],s:[.9,1.04],z:.2,o:1.8},brazo_der:{r:[7,0],o:1.2}}},
 d4_45:{alto:2.3,y:-0.12,x:0,onda:2.4,an:{manos:{r:[0,0],s:[.86,1.03],z:.2,o:.8}}},
 d4_32:{alto:2.35,y:0.02,x:.25,onda:3.4,an:{brazo_izq:{r:[10,0],s:[.62,1.05],z:.6,o:1.2},puno_atras:{r:[14,0],o:2}}},
 d5_82:{alto:2.5,y:-0.1,x:.0,onda:3.2,piel:1.25,an:{brazo_izq:{r:[-9,0],s:[.62,1.03],z:.6,o:1.1},puno_atras:{r:[-14,0],o:2}}},
 b1_55:{alto:2.75,y:-0.5,x:0,onda:3.2,an:{brazo_izq:{r:[5,0],o:.8},brazo_der:{r:[-5,0],o:.8}}},
 d3_110:{alto:3.4,y:-1.35,x:0,onda:3.6,an:{brazo_izq:{r:[-12,0],o:2},brazo_der:{r:[12,0],o:2}}},
 b1_49:{alto:2.6,y:-0.4,x:0,onda:3,an:{manos:{r:[0,0],s:[.72,1.05],z:.5,o:1.2}}},
 d5_138:{alto:2.95,y:-0.8,x:0,onda:3.6,ropa:.8,an:{brazo_der:{r:[-3,0],o:.6},arito:{r:[0,0],o:9,h:2.2}}},
 b1_4:{alto:2.75,y:-0.42,x:0,onda:3,an:{puno:{r:[-14,0],s:[.7,1.08],z:.4,o:1.8},brazo_izq:{r:[14,0],o:2}}},
 d4_33:{alto:3.0,y:-0.62,x:0,onda:3.6,an:{manos:{r:[-6,0],s:[.7,1.12],z:.6,o:1.4}}}};
export const FIGS=Object.keys(D);
/** arma la figura para el tiempo u (s desde el corte) */
export function fig(n,z,rim,u,ex={}){const b=D[n],k=eo(u,7.5),kk=eo(u,5),an={};for(const c in b.an){const a=b.an[c];an[c]={r:(mix(a.r[0]*1.45,a.r[1],k)-Math.sign(a.r[0])*u*9)*(ex.amp??1),s:a.s?mix(a.s[0],a.s[1],k)+u*.20:1,z:(a.z||0)*(k+u*.45),o:a.o*1.7,h:a.h,f:a.f}}
 const o={n,...b,z,rim,fuerza:ex.fondo?.55:1,rim2:rim.map((v,i)=>v*.22+[.05,.12,.16][i]),an,x:(b.x||0)+(ex.x||0),y:b.y+(ex.y||0)+u*.05*(ex.sube??1),alto:b.alto*(ex.e||1),incl:(ex.incl??.10)*(1-kk)*(z<-5?.4:1)-.03*Math.sin(u*5.2),resp:.008*Math.sin(u*7.5),onda:b.onda*1.55*(1+1.6*Math.exp(-u*8)),giro:(n.charCodeAt(n.length-1)%2?1:-1)*(2.6*(1-kk)-u*3.2),fase:z*1.3};
 for(const c of['x','y','e','amp','sube','incl'])delete ex[c];return Object.assign(o,ex)}
// tipos de toma: {e:escena, f:(u)=>figuras, c:cámara, ...}
export const s=(e,f,c={},o={})=>({e,f,c,...o});const G=[.62,.71,.76];
export const TOMAS=[
 // --- pasto
 s('pasto',u=>[fig('d3_67',-3.5,R.oro,u,{x:-.05})],{x:.5,rol:3},{v:1,sem:1}),
 s('pasto',u=>[fig('d5_191',-3.2,R.verde,u,{x:.25,y:.05}),fig('d3_67',-7.2,R.oro,u,{x:-1.75,fondo:.25})],{x:-.7,rol:-4},{v:-1,sem:2}),
 s('pasto',u=>[fig('d5_52',-3.3,R.rojo,u,{x:-.2}),fig('d5_191',-7.4,R.verde,u,{x:2.1,y:.1,fondo:.25})],{x:.7,rol:4},{v:1,sem:3}),
 s('pasto',u=>[fig('c2_46',-3.2,R.cian,u,{x:.25}),fig('d5_52',-7.2,R.rojo,u,{x:-1.9,fondo:.25})],{x:-.7,rol:-4},{v:-1,sem:4}),
 s('pasto',u=>[fig('d4_3',-3.35,R.oro,u,{x:.05}),fig('c2_46',-7.6,R.cian,u,{x:2.2,y:.2,fondo:.25})],{x:.7,rol:4},{v:1,sem:5}),
 s('pasto',u=>[fig('d2_3',-3.2,R.viol,u,{x:.1}),fig('d4_3',-7.4,R.oro,u,{x:-2.0,y:.2,fondo:.25})],{x:-.7,rol:-4},{v:-1,sem:6}),
 s('pasto',u=>[fig('d4_119',-3.5,R.naran,u,{x:-.05}),fig('d2_3',-7.4,R.viol,u,{x:2.1,y:.1,fondo:.25})],{x:.7,rol:4},{v:1,sem:7}),
 s('chorro'),
 // --- caída y ciudad
 s('pasto',u=>[fig('d5_22',-3.0,R.cian,u,{x:.05,y:-.15,giro:-14-u*8,luz:[.42,.56,.64],ropa:.7}),fig('d4_119',-6.4,R.naran,u,{x:-1.7,fondo:.55})],{x:0,rol:0,quieta:1},{v:-1,sem:8,trama0:1,gris:.5,fr:1.5,cla:[.02,.045,.03]}),
 s('ciudad',u=>[fig('d5_22',-3.0,R.cian,u,{x:.0,y:-.15,giro:-20-u*7,luz:[.44,.58,.68],ropa:.6})],{x:.5,rol:3},{sem:1}),
 s('ciudad',u=>[fig('d5_22',-4.0,R.cian,u,{x:-.75,y:.1,giro:-16-u*6,neg:1}),fig('d5_22',-2.6,R.cian,u,{x:1.0,y:-.45,giro:-24-u*7,luz:[.36,.48,.58],ropa:.35,piel:.7,fase:.7})],{x:-.5,rol:-3},{sem:2,red:.85}),
 s('ciudad',u=>[fig('d5_22',-3.9,R.cian,u,{x:.75,y:.1,giro:-16-u*6,neg:1}),fig('d5_22',-2.6,R.cian,u,{x:-1.05,y:-.45,giro:-24-u*7,luz:[.36,.48,.58],ropa:.35,piel:.7,fase:.7})],{x:.5,rol:3},{sem:3,red:.85}),
 s('ciudad',u=>[fig('d5_22',-4.1,R.cian,u,{x:.45,y:.2,giro:-14-u*6,neg:1}),fig('d5_22',-4.4,R.cian,u,{x:-1.0,y:.2,giro:-12-u*6,neg:1,fase:.4}),fig('d5_22',-2.9,R.cian,u,{x:-.1,y:-.2,giro:-20-u*6,luz:[.44,.58,.68],ropa:.4,fase:.7})],{x:-.4,rol:-2},{sem:4,red:.8,panel:1}),
 // --- mar de nubes
 s('nubes',u=>[fig('d4_45',-3.4,R.cian,u,{x:0,luz:[.60,.80,.90]})],{x:.4,rol:2,abajo:1},{sem:1}),
 s('nubes',u=>[fig('d4_32',-3.2,R.cian,u,{x:.15,luz:[.60,.78,.88]}),fig('d4_45',-6.2,R.cian,u,{x:-1.75,y:.0,luz:[.45,.62,.72],fondo:.12})],{x:-.7,rol:-3},{sem:2,ana:.5}),
 s('nubes',u=>[fig('d5_82',-3.2,R.cian,u,{x:-.05,luz:[.62,.80,.90]}),fig('d4_32',-6.4,R.cian,u,{x:1.9,y:.0,luz:[.45,.62,.72],fondo:.12})],{x:.7,rol:3},{sem:3,ana:.5}),
 s('nubes',u=>[fig('b1_55',-3.7,R.cian,u,{x:.1,luz:[.48,.64,.74]}),fig('d5_82',-6.6,R.cian,u,{x:-1.9,y:.1,luz:[.45,.62,.72],fondo:.12}),fig('d3_98',-2.3,R.cian,u,{x:-.5,y:-2.0+eo(Math.max(0,u-.16),5)*.95,e:.8,giro:-10+u*20,luz:[.40,.62,.76],sube:3})],{x:-.6,rol:-3},{sem:4}),
 // --- segunda vuelta por la ciudad
 s('ciudad',u=>[fig('d3_98',-3.0,R.cian,u,{x:.05,y:.0,giro:7+u*6,luz:[.46,.60,.70],ropa:.6})],{x:-.5,rol:-3},{sem:5}),
 s('ciudad',u=>[fig('d3_98',-4.0,R.cian,u,{x:.8,y:.2,giro:6+u*5,neg:1}),fig('d3_98',-2.7,R.cian,u,{x:-1.0,y:-.3,giro:10+u*6,luz:[.38,.50,.60],ropa:.35,piel:.75,fase:.7})],{x:.5,rol:3},{sem:6,red:.85}),
 s('ciudad',u=>[fig('d3_98',-3.9,R.cian,u,{x:-.75,y:.2,giro:6+u*5,neg:1}),fig('d3_98',-2.7,R.cian,u,{x:1.05,y:-.3,giro:10+u*6,luz:[.38,.50,.60],ropa:.35,piel:.75,fase:.7})],{x:-.5,rol:-3},{sem:7,red:.85}),
 s('ciudad',u=>[fig('d3_98',-4.1,R.cian,u,{x:-.6,y:.25,giro:4+u*5,neg:1}),fig('d3_98',-4.4,R.cian,u,{x:1.05,y:.25,giro:3+u*5,neg:1,fase:.4}),fig('d3_98',-2.95,R.cian,u,{x:.1,y:-.05,giro:8+u*5,luz:[.46,.60,.70],ropa:.4,fase:.7})],{x:.4,rol:2},{sem:8,red:.8,panel:1}),
 // --- nubes, final
 s('nubes',u=>[fig('b1_49',-3.3,R.cian,u,{x:0,luz:[.62,.82,.92]})],{x:.4,rol:2,abajo:1},{sem:5}),
 s('nubes',u=>[fig('d5_138',-3.3,R.cian,u,{x:.25,luz:[.58,.76,.86]}),fig('b1_49',-6.3,R.cian,u,{x:-1.8,luz:[.45,.62,.72],fondo:.12})],{x:-.7,rol:-3},{sem:6,ana:.5}),
 s('nubes',u=>[fig('b1_4',-3.2,R.cian,u,{x:-.05,y:.1,luz:[.66,.84,.94]}),fig('d5_138',-6.4,R.cian,u,{x:1.95,luz:[.45,.62,.72],fondo:.12})],{x:.7,rol:3},{sem:7,ana:.5}),
 s('nubes',u=>[fig('d4_33',-3.3,R.blanco,u,{x:.05,y:.15,luz:[.70,.90,1.0]}),fig('b1_4',-6.4,R.cian,u,{x:-1.9,y:.1,luz:[.45,.62,.72],fondo:.12})],{x:0,rol:0},{sem:8,fin:1})];
const PRE=.125;            // segundos de "carga" antes de cada corte
/** cámara de la toma: entra muy cerca y girada, frena, deriva y retrocede de golpe antes del corte */
function camara(T,u,d){const c=T.c,k=eo(u,c.quieta?30:13),k2=eo(u,4),sal=ss(PRE*1.05,0,d)**1.6;const z=mix(-1.45,0,k)-.34*u+.95*sal,x=(c.x||0)*(1-k)-(c.x||0)*.10*k2+(c.x||0)*.30*u,y=1.12+(c.abajo?-.75*(1-k):.10*(1-k))+.03*u,t=1.12+(c.abajo?-.5*(1-k):0);const v=Math.exp(-u*14)*.05*Math.sin(u*95);return{p:[x+v,y+v*.6,z],m:[x*.35,t+.02*Math.sin(u*3),-3.4],r:((c.rol||0)*(1-k)+(c.rol||0)*-.12*k2)*.01745,f:46+10*(1-k)+9*sal}}
function pinta(T,t,t0,t1){return(tt,j)=>{const u=Math.max(0,tt-t0),d=t1-tt,c=camara(T,u,d),g={...T,figs:T.f(u)};if(T.e==='pasto')for(const f of g.figs){f.y+=.40;f.alto*=.90;f.fuerza=(f.fuerza||1)*(1.25+1.1*Math.exp(-u*7))}else for(const f of g.figs)f.fuerza=(f.fuerza||1)*(1.15+.9*Math.exp(-u*7));E[T.e](c,j,tt,g)}}
let txt;export function titulo(f='G O K U'){const c=document.createElement('canvas');c.width=M.W;c.height=M.H;const x=c.getContext('2d');x.scale(M.K,M.K);x.font='34px titulo';x.textAlign='center';x.setTransform(M.K,0,-.18*M.K,M.K,M.W/2+.18*M.K*757,0);x.fillStyle='#eafcff';x.shadowColor='#6fe0ff';x.shadowBlur=9;x.fillText(f,0,757);x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='destination-out';for(let i=0;i<5;i++)x.fillRect(0,(733+i*6.3)*M.K,M.W,1.1*M.K);txt=M.deImagen(c)}
export let DUR=12.55;
/** cambia el edit entero: lista de tomas, segundos de corte (uno por toma, más el del final) y duración */
export function usar(tomas,cortes,fin){TOMAS.splice(0,TOMAS.length,...tomas);CORTES.splice(0,CORTES.length,...cortes);DUR=fin}
/** todo el video: elige la toma, calcula cada efecto a partir de «u» (desde el corte) y «d» (hasta el próximo) y dibuja */
export function cuadro(t){const C=CORTES;let i=0;while(i<TOMAS.length-1&&t>=C[i+1])i++;const T=TOMAS[i],t0=C[i],t1=C[i+1],u=t-t0,d=Math.max(0,t1-t),fin=t>=C[TOMAS.length],q=t-C[TOMAS.length];
 const r=rnd(i*97+3),r2=rnd(i*97+100),lado=i%2?1:-1,fx={c:[.5+(r()-.5)*.14,.52+(r()-.5)*.10],rs:Math.floor(t*30)*3.7+i,txt:.42*(Math.sin(t*61)>-.3?1:.25)*(Math.sin(t*23+2)>-.75?1:.1)};
 if(T.e==='chorro'){const p=cl(u/(t1-t0)),b=p>.5,S=b?TOMAS[i+1]:TOMAS[i-1];const k=Math.min(ss(-.02,.03,u),1);
  Object.assign(fx,{alarga:k,suba:(b?mix(.22,-.02,(p-.5)*2):mix(.0,-.26,p*2))*k,exp:mix(1.5,.95,p),umb:.55*k,glow:1.1,ca:.006,vin:.95,ana:.0,trama:ss(.7,1,p)*.35,tinte:[.86,1.05,1.12],sat:1.25,c:[.5,.5],obt:0,dof:0,txt:.3});
  return M.saca(t,fx,b?pinta(S,t,t-.2-p*.05,t+9):pinta(S,t,t-.34,t+9),null,txt)}
 // --- carga antes del corte
 const p1=ss(PRE,0,d),p2=ss(.092,.030,d),p3=ss(.034,.004,d);
 // --- llegada después del corte
 const e=k=>i===0?Math.exp(-u*k)*.9:Math.exp(-u*k),llega=T.trama0?0:1;
 const ex0=T.e==='pasto'?.40:.46;fx.exp=(1+1.0*p1+2.6*p2+llega*(T.e==='nubes'?2.0:3.4)*e(15))*(T.exp||1)*ex0;fx.umb=Math.max(.95*p2,llega*.62*e(12));fx.trama=p2;fx.tramaT=8.6;
 fx.desZ=.10*p1+.34*p2+llega*(.80*e(19)+.05*e(7));fx.zoom=1+llega*.42*e(17)+.03*p1;fx.barr=llega*.55*e(15)+.35*p2;fx.onda=llega*.030*e(12.5);fx.sat=1-.55*p2;fx.onF=165;
 fx.destello=.40*p3+llega*(i%3===0?.97:.34)*e(55);fx.bruma=.6*p3+llega*e(32);fx.rayas=.75*ss(.06,.01,d)+llega*1.9*Math.max(0,e(15)-.10);
 fx.ca=.0011+.004*p2+llega*.006*e(12);fx.rota=lado*llega*.10*e(14);fx.dir=[lado*llega*.05*e(11),llega*.02*e(11)*(T.c.abajo?3:0)];fx.obt=(.7+.3*e(8))/60;fx.dof=.022;fx.ana=(T.ana||.12)+.25*e(6);fx.red=(T.red||0)*(.55+.45*e(3));fx.glow=.50+.25*e(5)+llega*.7*e(12);fx.umB=.72;
 if(T.e==='ciudad'){fx.tinte=[.90,1.0,1.10];fx.barra=.0+.05*e(16)}if(T.e==='nubes')fx.tinte=[.93,1.01,1.06];
 if(T.trama0){const k=Math.exp(-u*6.5);fx.trama=Math.max(fx.trama,k*.95);fx.umb=Math.max(fx.umb,.75*Math.exp(-u*9));fx.exp=(1+1.1*k+1.0*p1+2.6*p2)*ex0;fx.tramaT=9.5;fx.alarga=.5*Math.exp(-u*45);fx.red=.55*Math.exp(-u*2)}
 fx.txt*=1-.95*cl(p2+llega*e(12)*1.5);let esB=null;if(T.panel){const k=ss(.215,.03,d);fx.panel=mix(1,.16,k**1.15);if(fx.panel<.999){const S=TOMAS[i+1];esB=pinta(S,t,t-.32,t+9)}}
 let esc=pinta(T,t,t0,t1);
 if(fin){ // remate: el último golpe se deshace en puntos y se apaga
  const k=ss(0,.30,q);esc=pinta(T,t,t0,t+9);Object.assign(fx,{exp:mix(2.4,.55,ss(0,.12,q)),umb:.9*(1-k*.5),trama:1,tramaT:mix(8,15,k),destello:Math.exp(-q*40)*.9,bruma:0,rayas:Math.exp(-q*12),desZ:.55*Math.exp(-q*14)+.08,onda:.012*Math.exp(-q*8),barra:.16*ss(.02,.2,q),ca:.004+.012*k,zoom:1+.12*k,fin:ss(.14,.31,q),barr:.4*k,txt:0,panel:1});esB=null}
 M.saca(t,fx,esc,esB,txt)}
