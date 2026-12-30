// 25,2–30,2 s: respiro. Caer, que te miren, y el canto que trae el segundo drop
import*as Z from'./motor.js';import{sol,polvo,brasas,plumas,niebla,T3,frase,tem,CR,RJ,RO,OR,NG}from'./base.js';
const{X,q,som,pan,B,nB,cl,mix,ss,oq,bk,re,ei,eo,io,gol,li,az,TAU,camara,franja,nivel}=Z;
const T0=B(48)-1.78;
export default[
 {a:B(40),b:B(42),mk:0,d(t){const l=t-B(40),u=l/1.254;pan([0,0,0],{col0:[.20,.25,.33],col1:[.018,.022,.04]});camara({z:mix(-60,260,io(u,2)),rz:mix(-3,5,u),y:mix(120,-60,u)});
   q(X.haz,{x:-120,y:420,z:-500,w:1900,h:2700,rz:-8,suma:1,sol:[.55,.68,.9,1],op:.5});niebla(t,-760,-400,{op:.5,c:[.22,.27,.36],v:40,s:1500});plumas(t,14,{v:.55,z:-250,tin:[.75,.82,.95],op:.9});
   const y=mix(430,-520,ei(u,1.5));q(X.v19,{x:mix(30,-20,u),y,z:0,w:760,rz:mix(150,232,u),con:1.1,des:1,gris:.55,tin:[.72,.80,.95],rim:[.75,.88,1,1.4],rdir:[.0,.03],ala:[-90+60*Math.sin(t*9),0,60,340]});
   plumas(t*1.1,7,{v:.8,z:420,s:1.5,semi:51,tin:[.8,.86,1]});frase(t,[[['Some',B(40)+.12],['days',B(40)+.34]],[['you’ll',B(41)+.02],['fall.',B(41)+.26]]],{y:600,h:130,c:[.92,.95,1]})},
  p:t=>({vi:.45,gr:.085,blo:.22,des:.25,som:[.0,.006,.03],par:(v=>v<.01?0:v)(1-oq((t-B(40))/.7,3))})},
 {a:B(42),b:B(44),mk:0,my:-905,d(t){const l=t-B(42),u=l/1.254;pan([0,0,0],{col0:[.055,.065,.10],col1:[.13,.15,.21]});camara({z:mix(120,-150,u),x:mix(20,-20,u)});q(X.haz,{x:0,y:420,z:-600,w:2600,h:2700,suma:1,sol:[.5,.62,.85,1],op:.35});
   const L=[[-330,-70,-560,560,.42],[300,-20,-520,580,.52],[-20,40,-640,520,.34],[-420,-420,-220,760,.72],[410,-440,-180,780,.82],[0,-640,60,980,1.08]];const O=[2,0,1,3,4,5];O.forEach((k,i)=>{if(i==3)q(X.piso,{x:0,y:-560,z:-480,w:2600,h:760,sol:[.075,.088,.13,1]});if(i==5)q(X.piso,{x:0,y:-1010,z:-150,w:2600,h:560,sol:[.075,.088,.13,1]});const[x,y,z,w,b]=L[k],e=re((l-.05-i*.085)/.55,2.1,8);if(e<=0)return;const P={x,y:y-560+mix(-900,0,e),z,w,ay:1,rz:(i%2?1:-1)*3+(l>.75?(i%2?5:-5)*re((l-.75-i*.03)/.4,2.2,7):0),gris:.45,tin:[b*.82,b*.9,b*1.05],pie:[.5,.4],rim:[.6,.78,1,.7],rdir:[.0,-.02]};q(X.f518,P)});
   polvo(t,20,{op:.4,c:[.7,.82,1]});frase(t,[[['Some',B(42)+.06],['days',B(42)+.26]],[['they',B(43)-.06],['stare.',B(43)+.2]]],{y:640,h:130,c:[.92,.95,1]})},
  p:t=>({vi:.45,gr:.085,blo:.2,des:.25,som:[0,.006,.03]})},
 // --- antes del canto: todo azul, el horizonte apenas
 {a:B(44),b:T0,mk:0,d(t){const l=t-B(44),u=l/(T0-B(44));pan([0,0,0],{col0:[.018,.026,.075],col1:[.17,.13,.22]});camara({z:mix(140,-60,u),x:mix(-40,40,u)});
   for(let i=0;i<70;i++)q(X.disco,{x:(az(i,61)-.5)*2600,y:-100+az(i,62)*1700,z:-1500,w:9+9*az(i,63),h:9+9*az(i,63),suma:1,sol:[.8,.88,1,1],op:.35+.6*Math.abs(Math.sin(t*2+i))});
   q(X.disco,{x:200,y:-640,z:-1400,w:4000,h:1000,suma:1,sol:[1,.40,.14,1],op:mix(.35,.7,u)});niebla(t,-420,-1200,{op:.4,c:[.22,.15,.26],v:50,s:1500});q(X.m382,{x:300,y:-1040,z:-1000,w:3000,ay:1,sol:[.06,.05,.11,.96]});niebla(t,-680,-700,{op:.42,c:[.30,.17,.24],v:-60,s:1300,semi:34});
   q(X.m301,{x:-250,y:-230,z:-100,w:1050,ay:0,sol:[.014,.012,.026,1]});q(X.g107,{x:-10,y:-272,z:-100,h:500,ay:1,sol:[.014,.012,.026,1],rim:[.55,.62,.95,1.1],rdir:[.012,-.014]});q(X.m301,{x:-250,y:-230,z:-98,w:1050,ay:0,u:[0,0,1,.12],sol:[.014,.012,.026,1]});niebla(t,-960,150,{op:.5,c:[.10,.08,.15],v:90,s:1500,semi:36});
   frase(t,[[['But',B(44)+.02],['the',B(44)+.16],['sun',B(44)+.30]]],{y:640,h:140,c:[.95,.95,1]})},
  p:t=>({vi:.4,gr:.08,blo:.28,som:[.004,.006,.035],ray:[.6,.2,.3,.8]})},
 // --- el canto: a contraluz, el cielo se prende con cada sílaba
 {a:T0,b:B(48),mk:0,d(t){const l=t-T0,u=l/1.78,a=nivel(t),k=ei(u,2.2),sc=ss(0,.12,l);camara({x:7*k*Math.sin(t*83),y:7*k*Math.cos(t*71),rz:mix(1.5,-1.5,u)+.6*k*Math.sin(t*64),z:mix(60,-320,io(u,2))});
   pan([0,0,0],{col0:[mix(.03,.62,k),mix(.03,.10,k),mix(.09,.06,k)],col1:[mix(.50,1,k),mix(.17,.62,k),mix(.10,.18,k)]});sol(t,-330,mix(-900,-420,io(u,2)),-900,mix(420,560,u),{lr:10,ray:.4+1.8*k});niebla(t,-640,-700,{op:.55,c:[mix(.4,1,k),mix(.12,.5,k),mix(.14,.25,k)],v:120+200*k,s:1500});
   for(let i=0;i<8;i++){const r=((l*1.25+i*.166)%1.33);if(l*1.25<r-.0||l<.1)continue;q(X.aro,{x:-400,y:140,z:-60+r*700,w:200+2700*r,h:200+2700*r,suma:1,sol:[1,.72,.36,1],op:(.35+.6*a)*(1-r/1.33)})}
   const O={x:130+3*Math.sin(l*90)*a,y:-1130+14*a,z:90,w:1180,ay:1,rz:mix(6,-9,oq(l/.4,3))+a*2.2*Math.sin(l*38),con:1.1,tin:[mix(.10,.62,k),mix(.05,.38,k),mix(.07,.30,k)],rim:[1,.56,.2,2.2],rdir:[-.013,-.006]};q(X.c495,O);brasas(t,40,{v:.6+1.2*k,op:.4+.6*k});
   frase(t,[[['doesn’t',T0+.02],['wake',T0+.24]],[['the',T0+.52],['rooster.',T0+.66]]],{y:700,h:138,sal:B(48)-.3})},
  p:t=>{const k=cl((t-T0)/1.78);return{vi:.4*(1-k),gr:.08,blo:.28+.3*k,ab:.004+.016*k*k,ray:[.32,.32,.5+1.1*k,.95],fl:[1,.85,.5,.75*ei((t-B(47.35))/(.65*.627),2.4)]}}},
];
