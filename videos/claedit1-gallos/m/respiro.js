// 25,2–30,2 s: respiro. Caer, que te miren, y el canto que trae el segundo drop
import*as Z from'./motor.js';import{sol,polvo,brasas,plumas,niebla,T3,frase,tem,CR,RJ,RO,OR,NG}from'./base.js';
const{X,q,som,pan,B,nB,cl,mix,ss,oq,bk,re,ei,eo,io,gol,li,az,TAU,camara,franja,nivel}=Z;
const T0=B(48)-1.78;
export default[
 // --- el ojo se abre en frío: se levanta
 {a:B(44),b:T0,mk:0,d(t){const l=t-B(44),u=l/.73,s=mix(3500,4000,u),px=mix(-20,20,u),ex=px-.014*s,ey=.064*s-200,k=ei(cl((u-.30)/.70),1.4);pan([.004,.006,.012]);camara({rz:mix(2.5,-1.5,u)});q(X.f549,{x:px+.012*s,y:.030*s-200,w:s,con:1.35,bri:-.05,gris:mix(.75,.35,k),tin:[mix(.34,.62,k),mix(.44,.60,k),mix(.70,.80,k)]});q(X.disco,{x:ex,y:ey,w:s*.2,h:s*.2,suma:1,sol:[mix(.4,1,k),.55,mix(1,.25,k),1],op:.15+.4*k});q(X.sol,{x:ex,y:ey-s*.004,w:s*.034,h:s*.034,op:k});q(X.rayos,{x:ex,y:ey,w:s*.26,h:s*.26,rz:t*16,suma:1,sol:[1,.7,.35,1],op:.7*k});polvo(t,24,{op:.5,c:[.7,.82,1],z:200});frase(t,[[['dreams',28.2]]],{y:640,h:236})},
  p:t=>{const l=t-B(44);return{vi:.62,gr:.085,blo:.3,som:[0,.006,.03],par:cl(1-oq((l-.04)/.42,2.4)*(l>.04?1:0))*.999}}},
 // --- el canto: a contraluz, el cielo se prende con cada sílaba
 {a:T0,b:B(48),mk:0,d(t){const l=t-T0,u=l/1.78,a=nivel(t),k=ei(u,2.2),sc=ss(0,.12,l);camara({x:7*k*Math.sin(t*83),y:7*k*Math.cos(t*71),rz:mix(1.5,-1.5,u)+.6*k*Math.sin(t*64),z:mix(60,-320,io(u,2))});
   pan([0,0,0],{col0:[mix(.03,.62,k),mix(.03,.10,k),mix(.09,.06,k)],col1:[mix(.50,1,k),mix(.17,.62,k),mix(.10,.18,k)]});sol(t,-330,mix(-900,-420,io(u,2)),-900,mix(420,560,u),{lr:10,ray:.4+1.8*k});niebla(t,-640,-700,{op:.55,c:[mix(.4,1,k),mix(.12,.5,k),mix(.14,.25,k)],v:120+200*k,s:1500});
   for(let i=0;i<8;i++){const r=((l*1.25+i*.166)%1.33);if(l*1.25<r-.0||l<.1)continue;q(X.aro,{x:-400,y:140,z:-60+r*700,w:200+2700*r,h:200+2700*r,suma:1,sol:[1,.72,.36,1],op:(.35+.6*a)*(1-r/1.33)})}
   const O={x:130+3*Math.sin(l*90)*a,y:-1130+14*a,z:90,w:1180,ay:1,rz:mix(6,-9,oq(l/.4,3))+a*2.2*Math.sin(l*38),con:1.1,tin:[mix(.10,.62,k),mix(.05,.38,k),mix(.07,.30,k)],rim:[1,.56,.2,2.2],rdir:[-.013,-.006]};q(X.c495,O);brasas(t,40,{v:.6+1.2*k,op:.4+.6*k});
   frase(t,[[['dreams',28.2]]],{y:640,h:236,sal:B(48)-.3})},
  p:t=>{const k=cl((t-T0)/1.78);return{vi:.4*(1-k),gr:.08,blo:.28+.3*k,ab:.004+.016*k*k,ray:[.32,.32,.5+1.1*k,.95],fl:[1,.85,.5,.75*ei((t-B(47.35))/(.65*.627),2.4)]}}},
];
