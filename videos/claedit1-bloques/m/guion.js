// Guion: 65 pulsos por minuto exactos, 24 cuadros por segundo. Cada corte cae en un golpe.
import {pinta,cargaNivel,nivel,camara,cl,mix,ss,li,eo,ei,oq,io,re,gol,az,q,X,pan,W0,H0} from './motor.js';
import {trae,plano,NF} from './plano.js';import * as Z from './piezas.js';
const P=60/65,FPS=24,B=k=>k*P,F=k=>k>=39?NF:Math.round(k*P*FPS);window.DUR=NF/FPS;const T0=45.99;
// [pulso, transición de entrada/salida]
const CO=[[0,'ini'],[5,'golpe'],[7,'zi'],[11,'wu'],[13,'zf'],[15,'sp'],[17,'mos'],[19,'flor'],[21,'zi'],[23,'golpe2'],[25,'spz'],[27,'corte'],[27.5,'tajo'],[28,'corte'],[29,'wd'],[31,'mos'],[33,'zi'],[33.5,'wr'],[34,'wl'],[34.5,'zi2'],[35,'zf'],[37,'zo'],[99,'']];
const DOS={mos:1,flor:2,tajo:3},NO={x:0,y:0,z:1,r:0};
const SAL={zi:u=>({z:1+1.5*ei(u,3)}),zi2:u=>({z:1+.7*ei(u,3)}),zf:u=>({z:1+.8*ei(u,2.6)}),zo:u=>({z:1-.42*ei(u,3)}),wu:u=>({y:-1.15*ei(u,3)}),wd:u=>({y:1.15*ei(u,3)}),wr:u=>({x:-1.1*ei(u,3)}),wl:u=>({x:1.1*ei(u,3)}),sp:u=>({r:1.75*ei(u,3),z:1+.45*ei(u,2)}),spz:u=>({r:-1.9*ei(u,3),z:1+1.3*ei(u,3)}),golpe:u=>({z:1+.10*ei(u,2)}),golpe2:u=>({z:1+.10*ei(u,2)})};
const ENT={ini:v=>({z:1.22-.22*oq(v/2.2,3)}),zi:v=>({z:1-.50*(1-oq(v,4))}),zi2:v=>({z:1-.35*(1-oq(v,4))}),zf:v=>({z:1-.28*(1-oq(v,4))}),zo:v=>({z:1+1.0*(1-oq(v,4))}),wu:v=>({y:1.1*(1-oq(v,4))}),wd:v=>({y:-1.1*(1-oq(v,4))}),wr:v=>({x:1.05*(1-oq(v,4))}),wl:v=>({x:-1.05*(1-oq(v,4))}),sp:v=>({r:-1.6*(1-oq(v,4)),z:1+.35*(1-oq(v,4))}),spz:v=>({r:1.7*(1-oq(v,4)),z:1-.45*(1-oq(v,4))}),golpe:v=>({z:1+.34*(1-oq(v,3))}),golpe2:v=>({z:1+.40*(1-oq(v,3))}),corte:v=>({z:1+.12*(1-oq(v,4))})};
// golpes de cámara: pulso → fuerza
const HI={5:1.5,6:.5,7:.6,8:.5,9:.5,10:.5,11:.6,12:.35,13:.6,14:.4,15:.5,17:.3,19:.3,21:.5,22:.4,23:1.8,24:.7,25:.8,26:.6,27:.9,27.5:.9,28:1.2,29:.7,29.5:.45,30:.45,30.5:.45,31:.6,32:.45,33:.7,33.5:.7,34:.7,34.5:.7,35:.5,37:.7,38:.35};const HK=Object.keys(HI).map(Number).sort((a,b)=>a-b);
function trans(i,t){const a=B(CO[i][0]),b=B(CO[i+1][0]),s=SAL[CO[i+1][1]],e=ENT[CO[i][1]],o={...NO};const su=d=>{o.x+=d.x||0;o.y+=d.y||0;o.z*=d.z||1;o.r+=d.r||0};if(e)su(e(Math.max(0,t-a)/.34));if(s&&t>b-.19)su(s(cl((t-b+.19)/.19)));
 for(const k of HK){const l=t-B(k);if(l<0||l>.8)continue;const g=HI[k],w=Math.exp(-l*8.5);o.z*=1+.045*g*w;o.x+=.011*g*w*Math.sin(l*62+k);o.y+=.008*g*w*Math.sin(l*74+k*2);o.r+=.012*g*w*Math.sin(l*47+k*3)}
 o.z*=1.012;o.r+=.004*Math.sin(t*1.3);o.x+=.0025*Math.sin(t*1.9);return[o.x,o.y,o.z,o.r]}
const DU=[[5,0,[.07,.05,.22],[1,.80,.20],0],[5,1,[.07,.05,.22],[1,.80,.20],1],[23,0,[.09,.05,.28],[1,.86,.42],1],[23,1,[.09,.05,.28],[1,.86,.42],0],[23,2,[.98,.96,.90],[.36,.22,.82],1],[28,0,[.09,.05,.2],[1,.42,.22],0],[34.5,4,[.05,.20,.24],[1,.95,.80],0],[34.5,5,[.05,.20,.24],[1,.95,.80],1],[37,0,[.45,.16,.30],[1,.88,.55],0]];
const FL=[[5,2,.44,[1,.92,.66],12],[11,0,.18,[1,1,1],9],[13,-1,.42,[1,1,1],7],[23,3,.40,[1,.92,.74],13],[25,0,.25,[1,.9,.7],9],[28,1,.34,[1,.7,.5],10],[31,0,.3,[.8,.8,1],8],[34.5,6,.30,[.8,1,.95],10],[35,-1,.36,[1,.93,.80],5],[37,1,.38,[1,.92,.78],5]];
const BIO=[[7,'#ffd23a'],[8,'#ff8a4a'],[9,'#9fdcff'],[10,'#ff8fc0']];
window.cuadro=async t=>{const f=Math.max(0,Math.min(NF-1,Math.round(t*FPS)));t=f/FPS;const tk=t/P;let i=0;while(F(CO[i+1][0])<=f)i++;const ka=CO[i][0],kb=CO[i+1][0],fa=F(ka),fb=F(kb),l=(f-fa)/FPS,en=(a,b)=>f>=F(a)&&f<F(b),pu=k=>(f-F(k))/FPS;
 let A=await trae(f),Bx=null,modo=0,k=0,sw=false;const me=DOS[CO[i][1]],ms=DOS[CO[i+1][1]];
 if(me&&f-fa<9){modo=me;k=(f-fa+3)/12;Bx=A;A=await trae(fa-1);sw=true}else if(ms&&fb-f<=3){modo=ms;k=(3-(fb-f))/12+.02;Bx=await trae(fb)}
 let eco=0,E1,E2;const ecos=en(23,23.7)?1-(f-F(23))/16:en(5,5.5)?.7*(1-(f-F(5))/11):en(33,35)?.55*Math.max(0,1-(f-fa)/7):0;if(ecos>0){eco=ecos;E1=await trae(Math.max(fa,f-1));E2=await trae(Math.max(fa,f-3))}
 const sh=.44/FPS,x0=trans(i,t-sh),x1=trans(i,t+sh);const o={modo,k,sem:i+1,eco,E1,E2};if(!modo){o.a0=x0;o.a1=x1}else if(sw){o.b0=x0;o.b1=x1;o.a0=o.a1=[0,0,1.012,0]}else{o.a0=x0;o.a1=x1;o.b0=o.b1=[0,0,1.012,0]}o.B=Bx;
 if(modo===1&&ka>=29){o.bor1=[.42,.32,.85]}if(modo===1&&kb<=17||ka===17){o.bor1=[.30,.20,.62]}
 for(const[kk,d,d0,d1,v]of DU)if(f===F(kk)+d){o.duo=1;o.d0=d0;o.d1=d1;o.inv=v}
 let su=1,gan=1;if(en(4,5)){const u=(f-F(4))/(F(5)-F(4));su=1-.45*ei(u,1.5);gan=1-.22*ei(u,2)}if(en(22,23)){const u=(f-F(22))/(F(23)-F(22));su=1-.35*ei(u,2);gan=1-.15*ei(u,2)}o.sat=su*1.04;o.gan=gan;
 for(const kk of[5,23])if(f>=F(kk)+1&&f<F(kk)+13){o.ond=.075;o.k=modo?o.k:pu(kk)*1.5;o.cen=[.5,.46]}
 const esc=ts=>{plano(A,o);
  if(en(0,5)){Z.fuga(-420,60,900,[1,.55,.25],.16+.05*Math.sin(ts*1.4));Z.lluvia(ts,-6,9,5,{T:['es1'],vx:26,vy:34,tam:.34,op:.75,z0:-300,z1:900,bl:.8});Z.tarjeta(ts,.04,B(5),T0+ts)}
  if(en(5,7)){Z.rafaga(ts,B(5)+.04,64,11,{v:3000});Z.lluvia(ts,0,14,12,{vx:80,vy:-210,op:ss(B(5.4),B(6),ts)})}
  if(en(7,11)){for(const[kk,c]of BIO){const u=ts-B(kk);if(u>=0&&u<P)Z.fuga(520,700-u*300,900,Z.hex(c),.42*Math.exp(-u*3.4))}if(en(9,10))Z.lluvia(ts,0,26,21,{T:['co_n','es1'].slice(1),vx:-420,vy:-520,tam:.42,bl:1.2});else Z.lluvia(ts,0,9,20,{vx:-900,vy:-120,tam:.9})}
  if(en(11,13))Z.lluvia(ts,0,18,31,{vx:20,vy:-1500*Math.exp(-pu(11)*1.4)-240});
  if(en(13,17))Z.lluvia(ts,0,9,33,{vx:-520,vy:-160,tam:.85});if(en(15,17))Z.fuga(180,80,760,[1,.62,.3],.26);
  if(en(17,23)){Z.brillos(ts,18,40,{y0:-100,y1:940,tam:.62,op:.8});Z.lluvia(ts,0,8,41,{T:['es1','es0'],vx:34,vy:46,tam:.42,op:.9})}
  if(en(23,25)){Z.rafaga(ts,B(23)+.09,80,51,{T:['pe0','es0','pe1','es1'],v:3300,dur:1.7});Z.lluvia(ts,0,12,52,{T:['pe0','es1'],vx:300,vy:-140,op:ss(B(23.6),B(24.2),ts)});Z.fuga(-560,200,900,[1,.62,.2],.30);Z.fuga(560,200,900,[.45,.35,1],.34)}
  if(en(27,28)&&!modo)Z.marco(en(27,27.5)?[.10,.07,.18]:[1,.97,.9],24,26,.95);
  if(en(28,29))Z.lluvia(ts,0,10,57,{vx:0,vy:1500,tam:.9});
  if(en(29,31))Z.lluvia(ts,0,7,58,{vx:40,vy:-150,tam:.7});
  if(en(31,33))Z.brillos(ts,16,60,{y0:-700,y1:940,tam:.55,op:.8});
  if(en(33,33.5)){Z.cartel('GIRA',ts,B(33)+.02,[1,.97,.9],[.90,.42,.10],1);Z.marco([1,.97,.9],24,26)}
  if(en(33.5,34)){Z.cartel('NOA',ts,B(33.5)+.02,[1,.97,.9],[.20,.13,.48],-1);Z.marco([1,.97,.9],24,26)}
  if(en(34,34.5)){Z.lluvia(ts,0,16,61,{vx:-2200,vy:-60,tam:.9});Z.marco([1,.97,.9],24,26)}
  if(en(34.5,35)){Z.rafaga(ts,B(34.5)+.17,46,62,{T:['pe0','es0','pe1','es1'],v:2700,y0:40});Z.marco([1,.97,.9],24,26)}
  if(en(35,37)){Z.fuga(160,-60,1000,[1,.66,.3],.26);Z.lluvia(ts*.42,0,15,63,{T:['pe0','es1','pe1'],vx:-160,vy:-90})}
  if(en(37,39)){Z.rafaga(ts,B(37)+.05,34,71,{T:['pe0','co','pe1'],v:2100,dur:1.6,tam:.9});Z.lluvia(ts,0,14,72,{vx:70,vy:-170});if(ts>B(38.35)){Z.firma(ts,B(38.35),395,900);const e=oq((ts-B(39.15))/.4,4);if(e>0)q(X.cr,{pant:1,y:248-26*(1-e),h:44,sol:[.22,.10,.26,1],op:e})}}};
 let fl=[0,0,0,0];for(const[kk,d,a,c,v]of FL){const u=(f-F(kk)-d)/FPS;if(u>=0&&u<.6){const g=a*Math.exp(-u*v);if(g>fl[3])fl=[...c,g]}}
 let h=0;for(const kk of HK){const u=t-B(kk);if(u>=-.02&&u<.7)h=Math.max(h,HI[kk]*Math.exp(-Math.max(0,u)*7))}
 const sol=en(0,5)?[.50,.52,.55]:en(5,7)?[.5,.45,.25]:en(15,17)?[.64,.56,.60]:en(35,37)?[.60,.47,.62]:en(37,39)?[.22,.88,.35]:en(23,25)?[.5,.5,.30]:null,noc=en(17,23)||en(31,33),bri=en(27,27.5)||en(27.5,28);
 const pp={ab:.0016+.011*h,zb:.055*Math.max(0,h-.35),gr:.030,vi:en(4,5)?.42:.20,blo:noc?.40:bri?.05:en(15,17)||en(35,37)?.26:.15,ray:sol?[sol[0],sol[1],sol[2],.92]:[.5,.5,0,.9],rac:en(23,25)?[1,.8,.62]:[1,.74,.42],fl,con:1.04};
 pinta(t,esc,pp,()=>{if(tk<38.3)Z.sello(.6*ss(.1,.5,t))},4,1.2)};
await cargaNivel();await Z.arma();window.listo=true;
