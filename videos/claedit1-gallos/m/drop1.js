// 15,2–25,2 s: primer drop
import*as Z from'./motor.js';import{sol,polvo,brasas,plumas,niebla,T3,frase,tem,CR,RJ,RO,OR,NG,RIM,imp}from'./base.js';
const{X,q,som,pan,B,nB,cl,mix,ss,oq,bk,re,ei,eo,io,gol,li,az,TAU,camara,franja,vid,nivel,W0,H0,D}=Z;
/** golpe de cámara en cada pulso */
export const gp=(t,L)=>L.reduce((a,[k,f,s])=>{const v=tem(t,B(k),f,8,k);return[a[0]+v[0],a[1]+v[1],a[2]+v[2],a[3]+(s??60)*gol(t,B(k),7)]},[0,0,0,0]);
/** tarjeta plana: color + trama + letra gigante atrás + cabeza */
export function carta(t,k,o){const l=t-B(k),h=l<.3135?0:1,e=oq((l-(h?.3135:0))/.22,4),{bg,bg2,pt,img:n,w,x=0,y=0,rz=0,tx,tc=[1,1,1],lado,d=1,py=0,th=520,ax=.5}=o;pan(h&&bg2?bg2:bg);
 q(X.puntos,{x:260,y:-560,z:-300,w:2100,rz:0,sol:[...pt,1],op:.5});q(X.puntos,{x:-300,y:640,z:-300,w:2100,rz:180,sol:[...pt,1],op:.35});
 if(tx){const T=X[tx],W=o.tw||1010,Ht=W*T.h/T.w,sq=mix(1.5,1,e);T3(tx,{x:0,y:o.ty??420,z:-120,w:W*(h?1.0:1),h:Ht*sq,sol:h&&o.tc2?[...o.tc2,1]:undefined,rz:h?-3:3},{pr:110,k:14,lado:lado||[.50,.03,.04],fin:[.12,.0,.01],dx:h?1:-1})}else{q(X.disco,{x:0,y:120,z:-200,w:2300,h:2300,sol:[...pt,1],op:.55});for(let i=0;i<3;i++){const r=(l*1.7+i*.33)%1;q(X.aro,{x:0,y:60,z:-150,w:500+2300*r,h:500+2300*r,sol:[...pt,1],op:.8*(1-r)})}}
 const s=(h?1.13:1)*mix(1.22,1,e)*(1+l*.05),dx=(h?-1:1)*(1-e)*330,O={x:x+dx,y:y,z:60,w:w*s,ay:o.ay??1,rz:rz+(h?-5:4)*1+(1-e)*(h?-8:8),sx:d,con:1.12,rim:[1,.9,.7,.9],rdir:[-.03*d,-.02],...o.q};som(X[n],O,(h?-1:1)*54,-50,34,.5);q(X[n],O)}
const POS=['v42','v91','v30','v95','v443','v80','v83','v14','v32','v75','v55','v30','v42','v443','v95','v91'],IZQ={v83:1,v14:1,v32:1,v75:1,v55:1};
export default[
 // --- golpe: alas abiertas y rayos
 {a:B(24),b:B(26),v:[['ray',0,t=>(t-B(24))*24+2]],d(t){const l=t-B(24),g=gp(t,[[24,60,150],[25,34,90]]),e=oq(l/.42,4);camara({x:g[0],y:g[1],rz:g[2]+1.4*Math.sin(l*2),z:mix(820,0,e)-l*110-g[3]});
   pan([0,0,0],{col0:[.10,.01,.02],col1:[.50,.035,.03]});q(vid('ray'),{x:0,y:300,z:-900,h:3300,suma:1,tin:[1.1,.55,.6],op:.95,con:1.2});
   sol(t*3,0,300,-600,520,{lr:11,ray:1.5,c:[1,.2,.08],tin:[1,.62,.5]});niebla(t,-620,-420,{op:.55,c:[.42,.05,.06],v:240,s:1500});
   T3('I WONDER',{x:0,y:mix(1300,640,re(l/.55,1.8,7)),z:-230,w:1060},{pr:170,k:18,dy:-1.2});q(X.aro,{x:0,y:330,z:-300,w:600+5200*oq(l/.7,2),h:600+5200*oq(l/.7,2),suma:1,sol:[1,.6,.3,1],op:.9*(1-cl(l/.7))});
   const f=.5+.5*Math.sin(l*TAU/.627-1.3),A=mix(-260,150,io(f,2)),O={x:0,y:-1090+18*Math.sin(l*10),z:60,w:mix(1500,2120,e),ay:1,ala:[A,0,170,780],con:1.14,rim:[1,.42,.16,1.5],rdir:[0,-.03],pie:[.6,.4]};q(X.g227,O);
   plumas(t*2.2,16,{op:1,s:1.1,z:260,c:1,v:-2.2});brasas(t,46,{v:1.4,s:1.2})},
  p:t=>imp(t,24,{vi:.34,ab:.007+.05*gol(t,B(24),7)+.02*gol(t,B(25),8),zb:.20*gol(t,B(24),7)+.07*gol(t,B(25),9),blo:.35,ray:[.5,.62,.75,.95],rac:[1,.45,.25],con:1.1,fl:[1,.93,.8,cl(1.05*gol(t,B(24),13)+.28*gol(t,B(25),14))],som:[.03,0,.02]})},
 // --- WAITING / el sol sale de golpe
 {a:B(26),b:B(28),d(t){const l=t-B(26),g=gp(t,[[26,26,60],[27,44,120]]),h=t>=B(27);camara({x:g[0]+mix(-160,160,l/1.25),y:g[1],rz:g[2]-2,z:120-l*90-g[3]});pan([0,0,0],{col0:h?[.98,.45,.10]:[.05,.02,.07],col1:h?[1,.80,.30]:[.80,.16,.05]});
   const yy=h?mix(-120,330,oq((t-B(27))/.5,3)):mix(-900,-560,oq(l/.6,3));sol(t*2,0,yy,-700,h?640:560,{lr:9,ray:h?1.7:1.1});niebla(t,-700,-600,{op:.5,c:h?[1,.55,.25]:[.55,.12,.10],v:300,s:1500});
   if(!h)T3('WAITING',{x:-95,y:580,z:-240,w:1010},{pr:110,k:14});else q(X.aro,{x:0,y:200,z:-500,w:900+4200*oq((t-B(27))/.6,2),h:900+4200*oq((t-B(27))/.6,2),suma:1,sol:[1,.9,.6,1],op:.8*(1-cl((t-B(27))/.6))});
   q(X.m382,{x:-200,y:-1130,z:-420,w:3300,ay:1,sol:[.20,.03,.04,.94]});q(null,{x:0,y:-680,z:-10,w:3000,h:1200,ay:0,rz:-3,col0:[.035,.01,.02],col1:[.02,.0,.01]});
   const pa=l*TAU*1.6;for(let i=0;i<5;i++){const x=-1010+i*400+l*230;q(X[i==2?'g87':'g107'],{x,y:-705-x*.052+Math.abs(Math.sin(pa+i*1.3))*22,z:i==2?20:-30-i*20,h:i==2?900:520,ay:1,rz:3*Math.sin(pa+i),sol:[.03,.008,.015,1],rim:[1,.5,.15,1.8],rdir:[0,-.012]})}q(null,{x:0,y:-742,z:30,w:3000,h:1200,ay:0,rz:-3,col0:[.02,.006,.012],col1:[.02,.0,.01]});brasas(t,30,{v:.9})},
  p:t=>({vi:.3,ab:.006+.03*gol(t,B(26),8)+.03*gol(t,B(27),8),zb:.12*gol(t,B(27),8),blo:.34,ray:[.5,.5,.6,.9],fl:[1,.9,.7,cl(.35*gol(t,B(26),14)+.7*gol(t,B(27),13))]})},
 // --- tarjetas
 {a:B(28),b:B(29),mk:0,d(t){const g=gp(t,[[28,30,70],[28.5,22,50]]);camara({x:g[0],y:g[1],rz:g[2],z:-g[3]});carta(t,28,{bg:RO,bg2:[.06,.015,.02],pt:[.35,.01,.03],img:'p53',w:1420,x:-230,y:-1130,lado:[.18,.0,.02]})},p:t=>({vi:.12,ab:.006+.03*gol(t,B(28),9)+.02*gol(t,B(28.5),9),con:1.06,fl:[1,1,1,.5*gol(t,B(28),18)]})},
 {a:B(29),b:B(30),mk:1,d(t){const g=gp(t,[[29,30,70],[29.5,22,50]]);camara({x:g[0],y:g[1],rz:g[2],z:-g[3]});carta(t,29,{bg:[1,.72,.14],bg2:CR,pt:[.90,.36,.03],img:'p41',w:1440,x:-210,y:-1200,tc2:[.80,.05,.07],lado:[.62,.05,.05]})},p:t=>({vi:.12,ab:.006+.03*gol(t,B(29),9)+.02*gol(t,B(29.5),9),con:1.06,fl:[1,1,1,.5*gol(t,B(29),18)]})},
 {a:B(30),b:B(31),mk:0,d(t){const g=gp(t,[[30,30,70],[30.5,22,50]]),h=t>=B(30.5);camara({x:g[0],y:g[1],rz:g[2],z:-g[3]});carta(t,30,{bg:[.05,.012,.02],bg2:RO,pt:[.55,.03,.05],img:'g87',w:1130,x:0,y:-900,tx:'WHOLE',tw:1040,ty:610,lado:[.70,.06,.06],q:{con:1.2}})},p:t=>({vi:.14,ab:.006+.03*gol(t,B(30),9)+.02*gol(t,B(30.5),9),con:1.06,fl:[1,1,1,.5*gol(t,B(30),18)]})},
 // --- tiras de miradas en cuartos de pulso
 {a:B(31),b:B(32),mk:0,my:-905,d(t){const l=t-B(31),n=Math.min(3,Math.floor(l/.157+.02)),g=gp(t,[[31,24,30],[31.25,16,20],[31.5,20,20],[31.75,26,30]]);camara({x:g[0],y:g[1]});pan([.02,.005,.01]);
   const S=[['f471',1180,-170,[1,.66,.55],0],['f549',1750,60,[1.05,.9,.8],-120],['f471',1960,-330,[1.1,.5,.4],420],['f549',2300,140,[1.1,.75,.5],-330]];for(let i=0;i<=n;i++){const e=oq((l-i*.157)/.16,4),y=720-i*480,[k,w,dy,ti,dx]=S[i];q(null,{x:0,y,z:-4,w:1200,h:470,col:i%2?OR:RO});franja(-540+g[0]*0,y-232,1080,464*e,()=>q(X[k],{x:dx+(i%2?1:-1)*((1-e)*700+l*60),y:y+dy,w,sx:i==3?-1:1,con:1.25,tin:ti}))}T3('LIFE',{x:0,y:0,z:60,w:mix(1300,930,oq(l/.2,4))*(1+.05*gol(t,B(31.5),12))},{pr:150,k:15})},
  p:t=>({vi:.2,ab:.01,con:1.08,fl:[1,.9,.8,.22*Math.max(...[31,31.25,31.5,31.75].map(k=>gol(t,B(k),20)))]})},
 // --- corrida en stop-motion
 {a:B(32),b:B(36),mk:t=>[0,1,1,0][Math.floor(nB(t)-32)]||0,n:8,d(t){const n4=Math.floor((nB(Z.TC)-32)*4),u=(nB(t)-32)*4-n4,k=Math.floor(n4/4),g=gp(t,[[32,40,110],[33,26,60],[34,36,90],[35,26,60]]),l=t-B(32);camara({x:g[0],y:g[1],rz:g[2]-3,z:-g[3]-20*l});
   const C=[[RO,[.45,.01,.03],CR],[[1,.72,.14],[.92,.38,.03],[.12,.01,.02]],[CR,[.93,.68,.40],RJ],[[.05,.012,.02],[.42,.02,.04],OR]][k];pan(C[0]);q(X.puntos,{x:200,y:-500,z:-300,w:2300,sol:[...C[1],1],op:.7});q(X.puntos,{x:-300,y:760,z:-300,w:2300,rz:180,sol:[...C[1],1],op:.45});
   const ub=(nB(t)%1);q(X.circ,{x:0,y:130,z:-280,w:1420*(1+.10*Math.exp(-ub*7)),h:1420*(1+.10*Math.exp(-ub*7)),sol:[...C[2],1],op:1});q(X.aro,{x:0,y:130,z:-270,w:1420+1900*oq(ub,2),h:1420+1900*oq(ub,2),sol:[...C[2],1],op:.9*(1-ub)});
   for(let i=0;i<16;i++){const y=-880+az(i,5)*1800,w=300+700*az(i,6),x=1500-((l*(2600+1800*az(i,7))+az(i,8)*3400)%3400);q(null,{x,y,z:-60+az(i,9)*200,w,h:5+9*az(i,3),col:C[2],op:.55})}
   q(null,{x:0,y:-690,z:-40,w:3200,h:900,ay:0,col0:C[1],col1:C[1].map(v=>v*.55)});
   const pz=(m,o)=>{const p=POS[(m+160)%16],T=X[p],h=Math.min(1330,930*T.h/T.w);return[T,{x:-125,y:-740,z:40,h,ay:1,sx:IZQ[p]?-1:1,con:1.12,...o}]};const sal=[0,70,120,40][n4%4]+30*u;
   for(let j=3;j>=1;j--){const[T,o]=pz(n4-j,{x:20-j*170-60*u,y:-735+[0,70,120,40][(n4-j+16)%4],z:40-j*30,sol:[...C[2],1],op:.34-.08*j});q(T,o)}
   q(X.disco,{x:10,y:-745,z:20,w:900-sal*2,h:80,sol:[0,0,0,1],op:.55});const[Tx,o]=pz(n4,{y:-735+sal,rz:-3+5*Math.sin(n4*1.9),rim:[1,.95,.85,1],rdir:[.02,-.02]});som(Tx,o,60,-40,30,.4);q(Tx,o);plumas(t*2,9,{v:.3,z:300,s:.8})},
  p:t=>({vi:.12,ab:.005+.02*pulso(t),con:1.07,gr:.06,fl:[1,1,1,.4*gol(t,B(32),16)+.22*pulso(t)]})},
 // --- la cabeza se levanta / firme en la cima
 {a:B(36),b:B(38),mk:0,v:[['ra2',0,t=>(t-B(37))*24+4]],d(t){const h=t>=B(37),l=t-B(h?37:36),g=gp(t,[[36,34,90],[37,48,130]]);camara({x:g[0],y:g[1],rz:g[2],z:220-380*oq(l/1.2,2)-g[3],rx:h?-7:0,py:0});
   if(!h){pan([0,0,0],{col0:[.03,.02,.05],col1:[.28,.03,.04]});q(X.haz,{x:120,y:260,z:-300,w:1700,h:2600,rz:12,suma:1,sol:[1,.55,.25,1],op:.6});q(X.disco,{x:60,y:260,z:-260,w:2300,h:2300,suma:1,sol:[1,.35,.12,1],op:.5});const e=oq(l/.36,3);q(X.p53,{x:-110,y:-1230,z:40,w:1640,ay:1,rz:mix(-26,9,e),con:1.15,rim:[1,.5,.2,1.6],rdir:[-.01,-.035],pie:[.6,.35]});brasas(t,30,{v:.7});polvo(t,20,{op:.8})}
   else{pan([0,0,0],{col0:[.03,.03,.07],col1:[.45,.05,.04]});q(vid('ra2'),{x:-100,y:500,z:-900,h:2900,suma:1,tin:[1,.72,.72],op:1});niebla(t,-560,-500,{op:.6,c:[.5,.08,.07],v:320,s:1500});q(X.m336,{x:80,y:-3505,z:0,w:3000,ay:1,tin:[.55,.22,.2],pie:[.8,.8]});const e=oq(l/.3,3);q(X.g87,{x:-35,y:-660,z:0,h:mix(1440,1180,e),ay:1,con:1.18,rim:[1,.75,.55,1.5],rim2:[1,.2,.1,1],rdir:[-.02,-.02],ala:[0,0,0,1]});q(X.m336,{x:80,y:-3505,z:2,w:3000,ay:1,u:[.1,.045,.9,.4],tin:[.55,.22,.2]});brasas(t,34,{v:1.2})}},
  p:t=>({vi:.34,ab:.007+.03*gol(t,B(36),8)+.03*gol(t,B(37),8),zb:.10*gol(t,B(36),8)+.14*gol(t,B(37),8),blo:.34,ray:[.5,.75,.6,.9],rac:[1,.5,.3],con:1.08,fl:[1,.92,.85,cl(.5*gol(t,B(36),15)+.65*gol(t,B(37),14))]})},
 // --- el grito → frenada de cinta
 {a:B(38),b:B(40),mk:0,d(t0){const u=cl((t0-B(38))/1.254),t=B(38)+1.254*(1-Math.pow(1-u,2.15))/2.15,l=t-B(38),g=gp(t,[[38,50,130]]),ca=ei((u-.45)/.55,2);camara({x:g[0],y:g[1]+ca*300,rz:g[2]-ca*7,z:-g[3]-120*l+ca*500});pan([0,0,0],{col0:[.70,.05,.05],col1:[.20,.01,.02]});q(X.rayos,{x:-120,y:120,z:-500,w:4200,h:4200,rz:t*30,suma:1,sol:[1,.4,.15,1],op:.6});
   for(let i=0;i<7;i++){const r=((l*1.5+i*.19)%1.33);q(X.aro,{x:-510,y:390,z:-120+r*500,w:300+2600*r,h:300+2600*r,suma:1,sol:[1,.75,.4,1],op:.75*(1-r/1.33)})}
   q(X.c495,{x:150,y:-1210,z:80,w:1520,ay:1,ax:.5,rz:-4+6*re(l/.4,3,5)+1.5*Math.sin(l*70)*(1-u),con:1.15,rim:[1,.6,.3,.8],rdir:[-.009,-.012],pie:[.55,.35]});plumas(t*2,10,{v:.8,z:250})},
  p:t=>{const u=cl((t-B(38))/1.254);return{vi:.3+.4*u,ab:.008+.03*gol(t,B(38),8)+.03*u,zb:.14*gol(t,B(38),8),blo:.3,con:1.08,des:ss(.2,.8,u),fl:[1,.9,.8,.6*gol(t,B(38),14)],par:ei((u-.5)/.5,2)}}},
];
function pulso(t){return Math.exp(-((nB(t)%1)*.627)*14)}
