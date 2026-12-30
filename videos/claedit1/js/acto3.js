// 13,95 a 34 s: inversiones, ojo de buey, cielo, atardecer, marca
import*as Z from'./motor.js';import{abeja,flor,estudio,nube,pared,cielo,renglon,AM,CI,RO,NA,VE,BL,NE}from'./base.js';import{cara,ojos}from'./acto1.js';import{manos}from'./acto2.js';const{X,q,som,pan,camara:cam,B,BP,cl,mix,ss,li,oq,bk,re,ei,eo,io,gol,pul,az,TAU,W0,H0,franja,neon,vid,M,nB}=Z;
const N1=[...BL,1],N0=[...NE,1];const G={vi:0,ab:.007,gr:.07};
const zp=(a,k=14)=>t=>({...G,zb:.09*gol(t,a,k),ab:.006+.014*gol(t,a,12)});
// ---------- cielo compartido: nubes en capas
function cieloN(t,vz=0,o={}){cielo(t,o);q(X.sol,{x:o.sx??250,y:o.sy??820,z:-2400,w:o.sw??2700,suma:1,op:.95});
 [['n4',-900,-200,-2100,3600],['n1',900,260,-1900,3300],['n5',-700,-900,-1500,3000],['n2',860,-820,-1250,2900],['n6',-560,-1250,-700,2700],['n7',640,-1180,-420,2100]].forEach(([n,x,y,z,w],i)=>nube(n,x+Math.sin(t*.25+i)*60+(i%2?-1:1)*(t-18)*14,y+vz*(i+1)*.06,z,w,{con:1.1,bri:.02,tin:o.nt||[1,1,1]}))}
const aros=(t,x,y)=>{q(X.aro,{x,y,z:-900,w:2500+Math.sin(t)*60,suma:1,op:.42});for(const[k,s,c]of[[.35,190,[.4,1,.8]],[.62,330,[1,.7,.9]],[1.15,460,[.5,.85,1]],[1.4,130,[1,.95,.5]]])q(X.disco,{x:x-x*k*2,y:y-y*k*1.7,z:-100,w:s,sol:[...c,1],suma:1,op:.22})};
function ojoB(t){const u=t-B(45),g=re(u,2.1,8)*250+ei((t-17.45)/.85,3.2)*2300;const v=cl((t-16.2)/.9);pan(mix3(BL,NE,v));
 if(u<0)return pagina(t,v);const c=mix(1,0,cl(u/.3));if(c>0)pagina(t,1,c);const r=Math.max(1,g),wb=X.ojo.i&&X.ojo.i.hr||.355;
 const gi=mix(-24,0,oq(u/1.1));cam({z:-300+ei(u/1.1,2)*300});Z.recCirc([0,0,r,2]);cieloN(t,0,{nt:mix3([1,1,1],[.50,.72,1],ss(17.75,18.28,t))});const bq=cl((t-17.35)/.7);abeja(t,{x:mix(-560,40,oq(bq,2)),y:mix(-260,60,oq(bq,2))+Math.sin(t*8)*20,z:mix(-900,900,ei(bq,2.2)),s:240,rz:mix(18,-4,bq)});Z.recCirc(null);cam({});if(r<1500){const w=r/wb;q(X.disco,{x:0,y:-r*.1,w:w*1.5,h:w*1.5,sol:[0,0,0,1],op:.0});q(X.ojo,{x:0,y:0,z:0,h:w,rz:gi,gris:1,con:1.25})}}
const mix3=(a,b,k)=>a.map((v,i)=>mix(v,b[i],k));
function pagina(t,v,op=1){const c=[...mix3(NE,BL,v),1];cam({z:-(t-15.98)*60});[['p_see',-250,330,15.99,360],['p_you',30,60,16.16,330],['p_again',170,-230,16.34,600]].forEach(([n,x,y,t0,w],i)=>{const k=oq((t-t0)/.35,3);if(k<=0)return;const f=1-.45*v;q(X[n],{x:x+(1-k)*60,y,w,op:k*op*f,sol:c,skew:.0});if(i==2)for(let j=1;j<5;j++){const e=cl((t-16.5-j*.13)/.12)*(1-j*.2)*(1-cl((t-17.0-j*.05)/.3));q(X[n],{x:x+j*26,y:y-j*112,w:w*(1-j*.03),op:e*op,sol:c})}});
 const b=cl((t-16.0)/1.25);abeja(t,{x:mix(620,-660,b),y:-560+Math.sin(b*9)*110,z:60,s:150,d:-1,gris:1,con:1.3,op,inv:0,bri:v*.2})}
// ---------- hits
const sil=B(48);// 18,53
export const wall=(t,a,b,o)=>pared(a,b,{x:-575,y0:900,n:16,alto:122,w:1190,t,...o});
function d1(t){const u=t-18.30,k=re(u,1.5,5);cam({z:mix(-380,30,oq(u/1.1,3))-u*22,ry:Math.sin(u*.9)*7,rx:mix(-7,2,oq(u/1.4,2)),rz:Math.sin(u*.8)*2.2});cieloN(t,0,{nt:[.50,.72,1]});aros(t,250,820);
 const n=Math.floor(nB(t)+1e-3)-47;wall(t,'laR','laI',{ver:cl(n/6+.14*eo((nB(t)%1),6)),z:-260,x:-690,w:1440,alto:138,y0:1010,n:16,amp:13,op:.97});
 const s=1+.03*pul(t,7);const o={x:-30+Math.sin(t*1.4)*16,y:-1080+(1-k)*-1300,z:80,ax:.5,ay:1,h:1900*s,rz:mix(16,Math.sin(t*1.25)*3.2,cl(k)),con:1.2,bri:.03,tin:[1.1,1.04,.84]};som(X.mano,o,40,-20,50,.22);q(X.mano,o);
 const a=t*2.1,zz=Math.cos(a);abeja(t,{x:Math.sin(a)*430,y:420+Math.sin(a*2)*120,z:zz*260+260,s:250,d:zz>0?1:-1,rz:Math.cos(a*2)*12});
 for(let i=0;i<14;i++){const p=(az(i,40)+t*.13*(1+az(i,41)))%1;flor((az(i,42)*2-1)*800+Math.sin(t+i)*40,1200-p*2400,-150+az(i,43)*700,50+az(i,44)*110,t*70*(i%2?1:-1)+i*40,{rx:t*90+i*30,n:i%2?'girF':'girA'})}
 }
function d2(t){const u=t-B(55.5);const P=M({});cam({z:mix(420,0,oq(u/.6,4))-u*85,x:u*26,rz:mix(-8,4,u/1.6),ry:mix(10,-6,u/1.6)});pan(BL,{col0:[1,.80,.05],col1:[1,.45,.02]});q(X.cen,{x:0,y:120,z:-1500,h:4300,rz:t*7,con:1.1,bri:.05,tin:[1.35,1.08,.7]});q(X.disco,{x:0,y:100,z:-1400,w:3800,h:3800,sol:[1,.75,.05,1],op:.25});
 const n=Math.floor(nB(t)+1e-3)-55;wall(t+3,'okR','okI',{ver:cl(n/4+.3),z:-300,x:-700,w:1460,alto:140,y0:1010,n:16,amp:13});
 q(X.girE,{x:120+Math.sin(t*1.3)*18,y:-1090+(1-re(u,1.6,5))*-900,z:60,ax:.5,ay:1,h:1780,rz:4+Math.sin(t*1.6)*3,con:1.05});
 const v=cl(u/1.35);abeja(t,{x:mix(-760,470,oq(v,1.8)),y:mix(-260,420,oq(v,1.6))+Math.sin(t*8)*18,z:300,s:330,rz:mix(28,-6,v)});
 q(X.petalos,{x:-160+Math.sin(t*1.1)*30,y:-760,z:560,w:1900,rz:-6+Math.sin(t*1.7)*2,bl:12,bri:.06,con:1.15});q(X.petalos,{x:260+Math.sin(t*1.3)*24,y:940,z:620,w:1700,rz:176+Math.sin(t*1.4)*2,bl:14,bri:.06,con:1.15})}
const T3=B(59.5);function d3(t){const u=t-T3,n=Math.floor(nB(Z.TC)+1e-3),sw=(n%4<2)?1:-1,p=pul(t,9);cam({});
 for(const[l,T,d]of[[-1,'LAS',1],[1,'OKS',-1]]){const ne=l*sw<0;franja(l<0?-540:0,-960,540,1920,()=>{pan(ne?NE:BL);const al=196,off=(t*640*d)%(al*2);for(let i=-3;i<14;i++)q(X[T],{pant:1,x:l*270+((i&1)?46:-46),y:1150-i*al+off,h:182,w:1500,sol:ne?N1:N0,op:1,onda:[10,TAU/700,t*4+i,0]})})}
 const s=900*re(u+.05,2.4,7)*(1+.10*p);som(X.girA,{pant:1,x:0,y:40,w:s,rz:t*110},0,-26,50,.5);q(X.girA,{pant:1,x:0,y:40,w:s,rz:t*110});
 const a=t*4.4;abeja(t,{pant:1,x:Math.cos(a)*430,y:40+Math.sin(a)*560,s:230,rz:Math.cos(a)*18,d:Math.sin(a)>0?-1:1})}
const T4=24.54;function d4(t){const u=t-T4,k=oq(u/1.0,3.2);cam({z:mix(1700,-60,k)-u*30,ry:mix(-46,16,oq(u/2.8,1.5)),rx:mix(-10,-1,k),y:mix(300,-30,k),rz:Math.sin(u*1.1)*2.4,py:80});
 q(X.ata,{pant:1,x:0,y:260,h:2100,con:1.15,rz:0});q(X.disco,{x:120,y:-60,z:-2500,w:3600,h:2600,sol:[1,.55,.12,1],suma:1,op:.55});nube('n1',-700+u*40,560,-1900,2600,{gris:1,tin:[1,.42,.30],op:.55,suma:1});
 q(X.cam1,{x:0,y:-700,z:-1700,w:5600,con:1.1,tin:[1,.86,.78]});
 for(const[x,z,r,i]of[[-900,-900,5,0],[980,-700,-7,1],[-1300,-200,-4,2],[1500,100,6,3]]){q(X.col,{x,y:-60,z,h:2500,rz:r,gris:1,con:1.25,tin:[1,.66,.52]});q(X.hie3,{x,y:300-i*160,z:z+30,w:800,rz:r+(i%2?-58:58),onda:[8,2.2,t*1.8+i,0],con:1.1,tin:[1,.88,.66]})}
 const R=760,te=['laI','okI'],P=M({rz:-9+Math.sin(u)*3,rx:10});const ani=(m,op)=>[[0,455,'laR',1,AM],[1,-205,'okR',-1,BL]].forEach(([i,y,T,d,c])=>{const w=TAU*(R+i*60)*.485,o={P,x:0,y,z:0,cil:R+i*60,w,h:w*X[T].h/X[T].w*1.12,ax:0,mitad:m,sol:[...c,1],op};q(X[T],{...o,ry:t*62*d+i*60});q(X[T],{...o,ry:t*62*d+i*60+180})});ani(-1,.42);
 const o={x:0,y:-420,z:0,h:1750,con:1.14,tin:[1,.90,.82]};q(X.busto,o);q(X.busto,{...o,z:2,suma:1,sol:[1,.45,.12,1],op:.10});ojos(t,o,1+.10*pul(t),1+.10*pul(t,8));
 q(X.cam3,{x:0,y:-1010,z:330,w:3300,con:1.12,tin:[1,.92,.80]});ani(1,1);
 const a=t*3.0,zz=Math.cos(a);abeja(t,{x:Math.sin(a)*700,y:150+Math.sin(a*1.5)*220,z:zz*620,s:250,d:zz>0?1:-1,rz:Math.cos(a*1.5)*14,tin:[1,.92,.85]});
 q(X.petalos,{x:-420,y:-1010,z:820,w:1700,rz:10+Math.sin(t*1.5)*3,bl:18,tin:[1,.88,.75]});
 for(let i=0;i<26;i++){const p=(az(i,50)+t*.10*(1+az(i,51)))%1;q(X.disco,{x:(az(i,52)*2-1)*1100+Math.sin(t*1.4+i)*50,y:-900+p*2200,z:-600+az(i,53)*1300,w:10+az(i,54)*22,sol:[1,.75,.25,1],suma:1,op:.8*Math.sin(p*3.14)})}}
const T5=B(71);function d5(t){const u=t-T5,n=Math.floor(nB(t)+1e-3)-71,v=u*1500;cam({rz:Math.sin(u*1.7)*5,ry:Math.sin(u*1.2)*9,x:Math.sin(u*2.1)*22,y:Math.cos(u*1.6)*40,z:0});cielo(t);q(X.sol,{x:-240,y:900,z:-4200,w:5200,suma:1,op:.95});
 const L=[];for(let i=0;i<18;i++){let z=-5200+((az(i,60)*6400+v)%6400);const s=i%2?1:-1;L.push([z,()=>nube('n'+(1+i%7),s*(560+az(i,61)*900),-700-az(i,62)*700+(i%5==4?1900:0),z,2100+az(i,63)*900,{op:ss(-5200,-3900,z)*(1-ss(120,620,z)),con:1.18,tin:[.70,.86,1]})])}
 for(let i=0;i<20;i++){let z=-5000+((az(i,64)*6100+v*1.25)%6100);const a=i*2.4;L.push([z,()=>flor(Math.cos(a)*(620+az(i,65)*420),Math.sin(a)*(820+az(i,66)*400),z,230+az(i,67)*160,t*80*(i%2?1:-1)+i*50,{n:i%3?'girA':'girF',op:ss(-5000,-4200,z)*(1-ss(800,1050,z))})])}
 L.sort((a,b)=>a[0]-b[0]);const pone=c=>L.forEach(([z,f])=>c(z)&&f());pone(z=>z<=150);
 aros(t,-240,900);const F=[['laR1','laI1','laR1'],['okI1','okR1','okI1']];
 for(let i=0;i<9;i++){const g=Math.floor(i/3)%2,j=i%3;if(n<i||n>=Math.floor(i/3)*3+(i<6?5:6))continue;const t0=B(71+i),k=re(t-t0,2.6,7.5),sa=B(71+Math.floor(i/3)*3+5),e=i<6?ei((t-sa+.16)/.16):0;const x=(j-1)*292,y=g?-560:620,ro=[-9,4,10][j];const T=X[F[g][j]],w=276*k*(1+.05*pul(t,9)),o={x,y:y+Math.sin(t*5+i)*12+e*(g?-700:700),z:120,w,h:w*T.h/T.w,rz:ro+(1-k)*30};som(T,o,14,-20,20,.6);q(T,{...o,sol:N1})}
 const b=re(u+.05,1.5,5),sa=ei((t-30.42)/.34,2.4);abeja(t,{x:Math.sin(u*2.3)*60,y:20+Math.sin(u*3.4)*46,z:60+sa*1500,s:760*b,rz:-6+Math.sin(u*2.6)*7,ry:Math.sin(u*1.4)*18});pone(z=>z>150)}
// ---------- marca
const T6=B(80);function d6(t){const u=t-T6;pan(AM,{col0:[.96,1,.10],col1:[.98,.86,.0]});cam({z:mix(420,0,oq(u/.7,4))-u*14,rz:mix(-5,0,oq(u/.6,3))});
 q(X.puntos,{x:380,y:780,z:-300,w:900,rz:90,sol:N0,op:.10});q(X.puntos,{x:-420,y:-760,z:-300,w:900,rz:-90,sol:N0,op:.10});
 for(let i=0;i<14;i++){const p=(az(i,70)+t*.09*(1+az(i,71)))%1;flor((az(i,72)*2-1)*760,1250-p*2500,-260+az(i,73)*150,90+az(i,74)*120,t*50*(i%2?1:-1)+i*40,{n:i%2?'girF':'girA',som:40,op:.95})}
 const k=re(u-.02,1.5,6),o={x:10,y:-760-(1-k)*1500,z:-60,h:1560,gris:1,con:1.45,ht:.72};som(X.busto,o,50,-30,70,.4);ojos(t,o,re(u-.35,2.2,6),re(u-.45,2.2,6));
 const f=(i0)=>i=>{const j=i0+i,t0=T6+.03+j*.062,k=re(t-t0,2.7,7.5);return{dy:(1-k)*-260,s:Math.max(.02,cl(k*1.0,0,1.3)),rz:(1-k)*-26,op:cl((t-t0)*20)}};
 const b1=520,b2=130;renglon(['L0','L1','L2'],{x:-10,y:b1-62,z:90,s:.95,f:f(0),col:NE,op:1});const ps=renglon(['L3','L4','L5','L6','L7'],{x:16,y:b2-14,z:90,s:.665,f:f(3),col:NE});
 const pi=ps[2],t0=T6+.62,c=re(t-t0,2.4,6.5);const fx=pi[0]+34,fy=b2+pi[2]+62;flor(fx,fy+(1-c)*900,140,(190+16*pul(t,7))*cl(c*1.2,0,1.2),t*46,{som:16});
 const v=cl((t-T6-.25)/1.15),io2=oq(v,2.6);abeja(t,{x:mix(-820,fx-6,io2),y:mix(980,fy+118,io2)+Math.sin(t*7)*16*(1-v*.8),z:170,s:mix(330,200,io2),rz:mix(-30,-4,io2),vel:v>=1?.45:1,op:1});
 const m=oq((t-T6-.9)/.4,3);if(m>0){const w=470;q(null,{x:0,y:-60,z:150,w:(w+110)*m,h:104,red:52,col:NE});q(X.marca,{x:0,y:-62,z:154,w,sol:[...AM,1],op:cl(m*2-1)})}}
export default[
{a:13.95,b:14.20,d:t=>{const u=t-13.95,k=re(u,3.2,9);pan(NE);q(X.no,{pant:1,x:0,y:0,w:mix(1900,1010,k),h:mix(260,1850,k),sol:N1})},p:zp(13.95)},
{a:14.20,b:14.44,mk:1,d:t=>{const u=t-14.2,k=oq(u/.2,3.4);pan(BL);q(X.busto2,{pant:1,x:-60,y:-260,h:1900,gris:1,con:1.7,bri:-.05,ht:1});q(X.no,{pant:1,x:0,y:mix(0,560,k),w:mix(1010,1500,k),h:mix(1850,210,k),sol:N0});q(X.no,{pant:1,x:0,y:mix(0,-560,k),w:mix(1010,1500,k),h:mix(1850,210,k),sol:N0})},p:zp(14.2)},
{a:14.44,b:14.64,d:t=>{const u=t-14.44,k=re(u,3.4,9);pan(NE);q(X.beso,{pant:1,x:0,y:-420+u*140,h:2300,gris:1,con:1.5,bri:-.1,ht:1,inv:1,op:.9});q(X.se,{pant:1,x:mix(700,0,k),y:0,w:1000,h:mix(700,1250,k),skew:mix(.7,.10,k),sol:N1})},p:zp(14.44)},
{a:14.64,b:14.86,mk:1,d:t=>{const u=t-14.64,k=re(u,3.4,9);pan(BL);q(X.si,{pant:1,x:0,y:0,w:mix(60,980,k),h:mix(1900,1820,k),sol:N0})},p:zp(14.64)},
{a:14.86,b:15.0,d:t=>{const u=t-14.86,k=oq(u/.13,3);pan(NE);q(X.te,{pant:1,x:0,y:0,w:mix(2200,960,k),h:mix(120,520,k),sol:N1})},p:zp(14.86)},
{a:15.0,b:15.38,mk:t=>t<15.22?1:0,d:t=>{const u=t-15,n=7;pan(Z.TC<15.22?BL:NE);for(let i=0;i<n;i++){const s=i%2?1:-1,k=re(u-i*.012,3,8),x=s*mix(1500,0,k)+s*(Math.max(0,t-15.22)*520);q(X.vuelvo,{pant:1,x,y:825-i*275,w:1060*(i%2?1.12:1),h:mix(40,250,k),sol:(Z.TC<15.22)?N0:N1,op:1,skew:-.12*s*(1-k)})}},p:t=>({...zp(15)(t),zb:.08*gol(t,15,14)+.08*gol(t,15.22,14)})},
{a:15.38,b:15.98,mk:t=>t<15.64?1:0,d:t=>{const u=t-15.38,i=Z.TC<15.64?0:1,k=re(u,2.8,8),z=1+u*.22+(i?.5:0);pan(i?NE:BL);const h=1750*z,o={pant:1,x:i?10:0,y:i?-640:-330,h,gris:1,con:i?1.25:1.6,ht:i?0:1,inv:i};q(X.busto,o);const e1=cara(o,'oi'),e2=cara(o,'od');if(i){const s=h/1500;flor(e1[0]-12*s,e1[1],1,290*s*re(t-15.64,2.8,8),t*60,{pant:1});flor(e2[0]+4*s,e2[1],2,335*s*re(t-15.70,2.8,8),-t*50,{pant:1})}q(X.aver,{pant:1,x:0,y:i?690:mix(1400,640,k),w:1000,h:i?330:mix(900,430,k),sol:i?N1:N0});if(i)q(X.aver,{pant:1,x:0,y:-690,w:1000,h:330,sol:N1})},p:t=>({...zp(15.38)(t),zb:.09*gol(t,15.38,14)+.10*gol(t,15.64,14)})},
{a:15.98,b:18.30,mk:t=>t<16.62?1:0,n:8,d:ojoB,p:t=>({vi:.12,ab:.003+.01*gol(t,B(45),9),zb:.08*gol(t,B(45),12)+.12*ss(17.9,18.25,t),blo:.12,gr:.05})},
{a:18.30,b:B(55.5),n:8,d:d1,p:t=>({vi:.16,ab:.004,blo:.16,zb:.12*gol(t,18.3,9),fl:[1,1,1,gol(t,18.3,9)*.7],con:1.04})},
{a:B(55.5),b:T3,n:8,d:d2,p:t=>({vi:.25,ab:.004,blo:.14,zb:.16*gol(t,B(55.5),10),fl:[1,.95,.4,gol(t,B(55.5),12)*.8]})},
{a:T3,b:T4,mk:2,n:8,d:d3,p:t=>({vi:0,ab:.005+.006*pul(t,10),blo:.05,zb:.05*pul(t,12)+.25*ei((t-T4+.22)/.22,2)})},
{a:T4,b:T5,n:9,d:d4,p:t=>({vi:.42,ab:.004,blo:.32,zb:.14*gol(t,T4,9),fl:[1,.6,.2,gol(t,T4,9)*.8],con:1.06})},
{a:T5,b:T6,n:9,d:d5,p:t=>({vi:.12,ab:.004+.004*pul(t,9),blo:.14,zb:.03+.12*gol(t,T5,9)+.2*ei((t-30.5)/.26,2),fl:[1,1,1,Math.max(gol(t,T5,10)*.9,ei((t-30.58)/.18,2))]})},
{a:T6,b:34,n:8,d:d6,p:t=>({vi:.16,ab:.003,blo:.05,zb:.10*gol(t,T6,9),fl:[1,1,1,gol(t,T6,9)],par:io((t-33.42)/.42,2.6)})},
];
