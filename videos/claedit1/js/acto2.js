// 6,26 a 18,25 s: color
import*as Z from'./motor.js';import{abeja,flor,estudio,nube,AM,CI,RO,NA,VE,BL,NE}from'./base.js';import{cara,ojos}from'./acto1.js';const{X,q,som,pan,camara:cam,B,BP,cl,mix,ss,li,oq,bk,re,ei,eo,io,gol,pul,az,TAU,W0,H0,franja,neon,vid,M}=Z;
const PAL=[VE,CI,RO,NA,AM,BL];
export const manos=(t,o)=>{const{x=0,y=0,z=0,g=95,w=1100,rz=24,s=1,a=1,...r}=o,c=Math.cos(rz/57.3),n=Math.sin(rz/57.3),d=g*s+(1-a)*900;q(X.manoI,{x:x-d*c,y:y-d*n-Math.sin(t*1.7)*8,z,ax:.99,ay:.62,w:w*s,rz:rz+Math.sin(t*1.3)*1.2,...r});q(X.manoD,{x:x+d*c,y:y+d*n+Math.sin(t*1.5)*8,z:z+20,ax:.01,ay:.53,w:w*s,rz:rz+Math.cos(t*1.2)*1.2,...r})};
/** onda de sonido de la canción, centrada en t */
export function onda(t,o={}){const{x=0,y=0,z=0,w=2600,h=260,n=104,vis=1.5,col=AM}=o;for(let i=0;i<n;i++){const f=i/(n-1)-.5,e=Z.nivel(t+f*vis)**1.7,k=Math.max(5,h*e*(1-Math.abs(f)*.9));q(null,{x:x+f*w,y,z,w:w/n*.42,h:k,col,red:w/n*.25})}q(X.disco,{x,y,z:z-5,w:w*1.1,h:h*1.5,sol:[...col,1],suma:1,op:.10})}
const SG=[[-255,655,1.12,-9],[165,640,1.12,5],[-215,-560,1.18,-6],[215,-640,1.18,8]];
function beso(t){const u=t-6.26,n=Math.floor(Z.nB(Z.TC)*2);cam({z:mix(-560,0,oq(u/.42,4))-u*60,rz:mix(9,0,oq(u/.4,3))+Math.sin(t*31)*gol(t,6.302,9)*1.6,x:Math.sin(t*47)*gol(t,B(17),14)*22,y:Math.cos(t*41)*gol(t,B(17),14)*22});
 q(X.ros1,{x:0,y:-40,z:-700,h:3300,con:1.35,bri:-.06,tin:[.92,1.12,.86],sx:u%.76>.38?-1:1});
 const f=k=>(k*7+n*(k%2?3:5))%PAL.length;const L=(i,z)=>{const[x,y,e,r]=SG[i],T=X['K'+'kiss'[i]],h=T.h*e,k=re(t-6.26-i*.045,2.6,8),c=PAL[f(i)],a=Math.sin(t*5+i*1.7)*10;neon(T,{x:x*1.05,y:y+a,z,h:h*k*(1+.05*pul(t,9)),rz:r+Math.sin(t*3+i)*3},c,c===BL?.5:.85)};
 const o={x:-30,y:-300,z:0,h:1900,gris:1,con:1.75,bri:-.30,gam:1.25,ht:.8};som(X.beso,o,46,-30,70,.5);q(X.beso,o);
 L(0,150);L(1,200);L(2,220);L(3,250);
 for(let i=0;i<9;i++){const p=(az(i)+t*.22*(1+az(i,1)))%1;q(X['hoja'+i%2],{x:(az(i,2)*2-1)*700,y:1150-p*2300,z:300+az(i,3)*300,w:90+az(i,4)*90,rz:t*120*(az(i,5)-.5)+i*50,rx:t*200+i*40,bl:4,tin:[.8,1,.7]})}
 const vv=cl((t-6.3)/.9);abeja(t,{x:mix(700,-720,vv),y:-40+Math.sin(vv*7)*220,z:420,s:330,d:-1,rz:-10})}
function tiras(t){const u=t-B(18),k=oq(u/.22,3),n=4,h=H0/n;for(let i=0;i<n;i++){const s=i%2?1:-1;franja(-540,960-h*(i+1),W0,h+1,()=>{cam({z:0});const dx=s*(mix(900,0,k)-u*190);estudio([1,.93,.12],[1,.80,.02]);
  if(i%2){q(X.busto,{x:dx-120,y:960-h*(i+.5)-430+90,z:0,h:2300,gris:1,con:1.5,ht:.8});const e=960-h*(i+.5);flor(dx-355,e-10,20,470,t*70);flor(dx+80,e+34,24,540,-t*60);som(X.kiss,{x:dx+560,y:e,z:30,w:560,rz:-6},18,-24,16,.4);q(X.kiss,{x:dx+560,y:e,z:30,w:560,rz:-6,sol:[1,1,1,1]})}
  else{q(X.beso,{x:dx+120,y:960-h*(i+.5)-420,z:0,h:2100,gris:1,con:1.5,ht:.8});const e=960-h*(i+.5);som(X.kiss,{x:dx-420,y:e,z:30,w:640,rz:-6},18,-24,16,.4);q(X.kiss,{x:dx-420,y:e,z:30,w:640,rz:-6,sol:[.03,.03,.03,1]});q(X.kiss,{x:dx+720,y:e,z:30,w:640,rz:-6,lod:0,sol:[1,1,1,1]})}})}
 cam({z:0});for(let i=1;i<n;i++)q(null,{pant:1,x:0,y:960-h*i,w:W0+10,h:7,col:[0,0,0]});
 const g=ei((t-B(18.55))/(B(20)-B(18.55)),2.6),a=re(u-.02,2.4,7);const s=560*a+g*9000;som(X.girA,{x:0,y:0,z:60,w:s,rz:t*150},20,-30,50,.45);if(g<.25)flor(0,0,60,s,t*150);else q(X.cen,{x:0,y:0,z:60,w:s*.72,rz:t*150,circ:[0,0,s*.36,30]}),q(X.girA,{x:0,y:0,z:62,w:s,rz:t*150,circ:[0,0,-s*.235,s*.02]});
 const b=ss(.45,1,g);q(X.disco,{pant:1,x:0,y:0,w:4200*b+10,h:4200*b+10,op:b});if(b>.75)pan([1,1,1],{op:(b-.75)*4})}
// ---------- tarjetas
const TJ=[[0,40,0,'abj',0],[1500,-420,-500,'bar',9],[2900,260,-300,'pan',-8],[4300,-60,-700,'tapa',7]],TT=[7.83,B(22),B(24),B(26)];
const cx=(t,i)=>{let v=TJ[0][i];for(let k=1;k<4;k++)v+=(TJ[k][i]-TJ[k-1][i])*io((t-TT[k]+.17)/.34,4);return v};
function tarjetas(t){const u=t-7.83;const X0=cx(t,0),Y0=cx(t,1),Z0=cx(t,2);let kt=0;for(let k=1;k<4;k++)kt+=Math.exp(-(((t-TT[k])/.13)**2));
 estudio([.985,.985,.99],[.80,.80,.83]);cam({x:X0*.0,px:X0,py:Y0*.8,pz:Z0,z:mix(1500,40,oq(u/.45,4))-u*20+kt*560,ry:Math.sin(t*.9)*7+kt*16,rx:Math.cos(t*.8)*3,rz:Math.sin(t*.7)*1.6-kt*5});
 onda(t,{x:X0,y:Y0*.8-590,z:Z0-260,w:3000,h:420});
 for(let i=0;i<30;i++){const x=-900+i*215,y=(az(i,31)*2-1)*980,z=-500+az(i,32)*560,s=110+az(i,33)*170,k=re(t-7.7-Math.max(0,(x-X0)/6000),1.8,6);if(Math.abs(x-X0)>1500)continue;flor(x,y+Math.sin(t*1.5+i)*18,z,s*k,t*30*(i%2?1:-1)+i*60,{n:i%3==1?'girF':'girA',som:60})}
 TJ.forEach(([x,y,z,n,r],i)=>{if(Math.abs(x-X0)>2300)return;const f=Math.sin(t*1.3+i*2),lle=re(t-TT[i]+.1,1.9,6),w=700,h=900;const P=M({x,y:y+f*14,z,rz:r*.35+f*1.2,ry:mix(38,-r*1.2+f*5,cl(lle)),rx:f*2});
  q(X.disco,{P,x:70,y:-110,z:-120,w:w*1.7,h:h*1.6,sol:[0,0,0,1],op:.42});for(let j=5;j>0;j--)q(null,{P,z:-j*5,w,h,red:92,col:[.72,.72,.74]});
  if(n!=='tapa'){const T=vid(n),a=w/h/(T.w/T.h),c=n=='bar'?.49:n=='pan'?.36:.60;q(T,{P,w:w/a,h,ax:c,u:[c-a/2,0,c+a/2,1],red:92,con:1.12,filo:.25});}
  else{q(X.ata,{P,w:1200,h,u:[.2083,0,.7917,1],red:92,con:1.15});q(X.cam1,{P,z:2,w:1500,h:760,y:-(900-760)/2+0,u:[.26,0,.7267,1],red:0});q(null,{P,z:3,w,h,red:92,op:0});const o={P,x:20,y:-90,z:70,h:900,con:1.08};q(X.busto,o);const e1=cara({x:20,y:-90,h:900},'oi'),e2=cara({x:20,y:-90,h:900},'od');flor(e1[0]-8,e1[1],86,182,t*22,{P});flor(e2[0]+3,e2[1],90,208,-t*18,{P});flor(-330,-410,110,300,t*20,{P});flor(330,-430,120,350,-t*16,{P,n:'girF'})}});
 // palabras
 const pal=(T,x,y,z,w,t0,c)=>{if(t<t0||Math.abs(x-X0)>1600)return;const k=re(t-t0,2.3,7);som(X[T],{x,y,z,w,rz:-7,ry:(1-k)*60,op:cl((t-t0)*16)},22,-30,20,.42);neon(X[T],{x,y,z,w,rz:-7,ry:(1-k)*60,op:cl((t-t0)*16)},c,.55)};
 pal('last',TJ[1][0]-60,TJ[1][1]-330,TJ[1][2]+190,760,B(22)+.02,CI);
 pal('for',TJ[2][0]+30,TJ[2][1]+370,TJ[2][2]+190,640,B(24)+.02,RO);
 if(t>9.0){const x=TJ[3][0]-40,y=TJ[3][1]-250,z=TJ[3][2]+210,l=cl((t-B(26)+.02)/.55);if(l>0){const T=X.ever,w=880,o={x,y,z,w,rz:-6,u:[0,0,.12+.88*l,1]};som(T,o,20,-28,1,.35);neon(T,{...o,u:undefined,op:l},AM,.0001);q(T.g,{...o,u:undefined,w:w*T.gk,h:w*T.h/T.w*T.gh,suma:1,sol:[...AM,1],op:.6*l});q(T,{...o,sol:[...AM,1]})}}
 abeja(t,{x:X0+mix(-420,360,.5+.5*Math.sin(t*2.1)),y:Y0+470+Math.sin(t*5.3)*36,z:Z0+330,s:250,d:Math.cos(t*2.1)>0?1:-1,rz:8-kt*30});
 // paneles de color a media pantalla en cada salto
 [[B(22),CI,1],[B(24),RO,-1],[B(26),AM,1]].forEach(([a,c,s])=>{const v=(t-a+.10)/.26;if(v<0||v>1)return;const p=v<.45?oq(v/.45,3):1-ei((v-.45)/.55,2.2);pan(c,{h:H0*.62*p,y:s*(H0/2-H0*.31*p)})});
 const w=oq((t-B(27.35))/(B(28)-B(27.35)),3);if(w>0)pan(NE,{w:W0*w+4,x:-540+540*w})}
// ---------- columnas
function columnas(t){const u=t-B(28),D=12.2-B(28),z=mix(300,-2500,cl(u/D)**1.15);pan(BL,{col0:[.86,.88,.90],col1:[.55,.58,.63]});cam({z,x:Math.sin(u*2.2)*70,y:mix(-60,60,u/D),rz:mix(7,-5,u/D),rx:-2});
 q(X.sol,{x:150,y:900,z:-4200,w:3600,op:.45,suma:1});const o={x:-40,y:-260,z:-3300,h:1750,gris:.75,con:1.3,bri:-.12};q(X.busto2,o);flor(-50,-1090,-3200,700,t*20);flor(560,-1000,-3150,560,-t*26,{n:'girF'});flor(-640,-1000,-3180,520,t*24);
 for(let i=5;i>=0;i--){const s=i%2?1:-1,zz=-500*i-150,x=s*(430+az(i,3)*110),r=s*(i%3?-9:14)+(az(i,4)-.5)*8,wv=[7,2.2,t*1.8+i,0];
  if(i==4)nube('n1',-300-u*60,-900,zz-120,2600,{op:.95});if(i==2)nube('n4',420+u*80,-980,zz-80,2300,{op:.95});if(i==0)nube('n6',-300,-1250,zz-60,2300,{op:.9});
  if(z+1900-zz<260)continue;q(X.disco,{x:x+60,y:-700,z:zz-60,w:900,h:500,sol:[0,0,0,1],op:.18});q(X.col,{x,y:-40,z:zz,h:2300,rz:r,gris:1,con:1.35,bri:-.08,tin:[.93,.96,1]});
  q(X.hie6,{x:x+s*10,y:760,z:zz+30,w:820,sx:s,rz:r*.6,onda:[14,2.4,t*1.6+i,0],eje:0,con:1.12});q(X.hie3,{x:x-s*40,y:-120+i*60,z:zz+40,w:760,rz:r+s*62,onda:wv,con:1.1})}
 q(X.hie4,{x:0,y:1010,z:-900,w:2500,onda:[8,.006,t*2,0]});
 const N=(T,x,y,zz,h,t0,c,r)=>{if(t<t0||z+1900-zz<200)return;const k=re(t-t0,2.4,7);som(X[T],{x,y,z:zz,h:h*k,rz:r,ry:-18},26,-34,24,.3);neon(X[T],{x,y,z:zz,h:h*k,rz:r,ry:-18},c,.6)};
 N('go',-120,300,-1500,560,11.42,AM,-12);N('to',60,-360,-2050,600,11.74,CI,9);
 for(let i=0;i<16;i++){const p=(az(i,7)+t*.16*(1+az(i,8)))%1;q(X['hoja'+i%2],{x:(az(i,9)*2-1)*900,y:1300-p*2600,z:z+300+az(i,10)*1200,w:70+az(i,11)*80,rz:t*90*(az(i,12)-.5)*3+i*40,rx:t*160+i*30,ry:i*40})}
 abeja(t,{x:80+Math.sin(t*3)*180,y:120+Math.cos(t*4.1)*130,z:z+720,s:230,rz:-6+Math.sin(t*4)*12});
 const w=1-oq(u/.16,3);if(w>0)pan(NE,{w:W0*w+4,x:540-540*w})}
// ---------- las manos
function guerra(t){const u=t-12.2,k=re(t-12.2,1.7,6.5),k2=gol(t,12.92,7);cam({z:mix(-700,0,oq(u/.6,4))-u*42,rz:mix(-6,2,u/1.7),x:Math.sin(t*53)*k2*26,y:Math.cos(t*47)*k2*26,ry:Math.sin(u*1.6)*5});
 pan(BL,{col0:[.36,.31,.31],col1:[.13,.11,.13]});nube('n4',300-u*36,980,-1100,3300,{gris:1,tin:[.40,.34,.33],op:.9});nube('n1',-200+u*30,560,-900,2900,{gris:1,tin:[.50,.43,.41]});nube('n5',240-u*30,-60,-820,2700,{gris:1,tin:[.42,.36,.36],op:.8});nube('n4',-240+u*24,-620,-760,2700,{gris:1,tin:[.52,.45,.43]});nube('n6',160-u*44,-1080,-420,2500,{gris:1,tin:[.68,.59,.55]});
 const pa=(Z.TC>13.5&&Z.TC<13.72&&Math.floor(Z.TC*30)%2)?.25:1;const o={x:0,y:215,z:-120,w:960*mix(.6,1,k)*(1+.10*k2),rz:-4,op:cl(u*12)*pa};q(X.disco,{x:0,y:0,z:-200,w:2300,h:1600,sol:[...AM,1],suma:1,op:.13*pa*(1+k2)});som(X.war,{...o,op:o.op*.9},0,-14,30,.7);q(X.war.g,{...o,w:o.w*X.war.gk,h:o.w*X.war.h/X.war.w*X.war.gh,suma:1,sol:[...AM,1],op:o.op*(.30+.35*k2)});q(X.war,{...o,sol:[1,1,.55,1]});q(X.war,{...o,z:o.z+1,sol:[...AM,1],op:o.op*.8});
 const h={x:0,y:-10,z:60,g:92,w:1180,rz:27,a:k,con:1.3,bri:.05};som(X.manoI,{x:-h.g*.89-(1-k)*800,y:-50-(1-k)*400,z:0,ax:.99,ay:.62,w:h.w,rz:27},30,-46,50,.38);som(X.manoD,{x:h.g*.89+(1-k)*800,y:34+(1-k)*400,z:0,ax:.01,ay:.53,w:h.w,rz:27},30,-46,50,.38);manos(t,h);
 q(X.disco,{x:0,y:0,z:130,w:900*k2+60,h:900*k2+60,suma:1,op:k2*.9});abeja(t,{x:Math.sin(t*7)*9,y:14+Math.sin(t*9.3)*12,z:180,s:210*bk((u-.12)/.3),rz:Math.sin(t*5)*8});
 for(let i=0;i<20;i++){const p=(az(i,17)+t*.15*(1+az(i,18)))%1,a=az(i,19)*2-1;q(X['hoja'+i%2],{x:a*820+Math.sin(t*1.5+i)*60,y:1250-p*2500,z:-100+az(i,20)*620,w:60+az(i,21)*90,rz:t*160*(az(i,22)-.5)*2+i*40,rx:t*170+i*30,ry:i*40})}
 const e=io((t-13.68)/.24,2.6);if(e>0)pan(AM,{h:H0*e+4,y:H0/2-H0*e/2})}
export default[
{a:6.26,b:B(18),n:9,d:beso,p:t=>({crt:1,ab:.008+.02*gol(t,6.302,9)+.012*gol(t,B(17),12),zb:.16*gol(t,6.302,11)+.07*gol(t,B(17),14),fl:[...AM,gol(t,6.26,13)],blo:.24,vi:.35,con:1.06})},
{a:B(18),b:B(20),n:9,d:tiras,p:t=>({ab:.005,zb:.10*gol(t,B(18),14)+.28*ei((t-B(19))/(B(20)-B(19)),2),blo:.12,vi:.1})},
{a:B(20),b:B(28),mk:t=>t<10.74?1:0,n:9,v:[['abj',0],['bar',0],['pan',0]],d:tarjetas,p:t=>({fl:[1,1,1,gol(t,B(20),7)],ab:.004,vi:.16,blo:.10})},
{a:B(28),b:12.2,mk:t=>t>B(28)+.06?1:0,n:9,d:columnas,p:t=>({ab:.004,vi:.3,blo:.14,zb:.03+.16*ei((t-12.0)/.2,2)})},
{a:12.2,b:13.95,n:9,d:guerra,p:t=>({ab:.005+.014*gol(t,12.92,8),zb:.14*gol(t,12.2,10)+.09*gol(t,12.92,10),blo:.5,vi:.4*(1-ss(13.68,13.86,t)),fl:[1,1,.8,gol(t,12.2,14)*.8]})},
];
