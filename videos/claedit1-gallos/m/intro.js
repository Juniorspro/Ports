// 0–5,16 s: el gallo gigante canta en el cielo y un pollito lo mira; se cierra en la pupila y explota
import*as Z from'./motor.js';import{sol,polvo,brasas,plumas,niebla,T3,frase,tem,CR}from'./base.js';
const{X,q,som,pan,B,cl,mix,ss,oq,re,ei,io,gol,li,az,TAU,camara,vid}=Z;
export default[
 {a:0,b:B(7),mk:0,my:-850,cr:1,v:[['can',0,t=>Math.min(108,t*24)]],d(t){const u=t/B(7),k=ei(cl((t-B(5))/(B(7)-B(5))),2.2),lat=gol(t,B(2),5)+gol(t,B(4),5)+gol(t,B(6),5);
   camara({z:mix(130,-120,oq(cl(t/3.4),1.5))-780*k-22*lat,y:mix(-40,10,u)-250*k,x:-60*k,rz:mix(-1.2,1,u)+2.5*k});
   pan([0,0,0],{col0:[.025,.035,.13],col1:[1,.50,.30]});
   for(let i=0;i<110;i++){const y=-150+az(i,82)*1500;q(X.disco,{x:(az(i,81)-.5)*2600,y,z:-1500,w:10+20*az(i,83)**3,h:10+20*az(i,83)**3,suma:1,sol:[.85,.92,1,1],op:cl((y+150)/600)*(.5+.65*Math.abs(Math.sin(t*(1.2+az(i,84)*2)+i)))})}
   q(X.disco,{x:0,y:160,z:-1300,w:3600,h:3600,suma:1,sol:[1,.42,.30,1],op:.55+.25*k});sol(t*.7,60,240,-1250,560,{lr:9,ray:.8+1.4*k,c:[1,.45,.22],tin:[1,.80,.66]});
   niebla(t,-260,-1150,{op:.75,c:[.80,.42,.44],v:36,s:1700,semi:71});niebla(t,-420,-950,{op:.8,c:[1,.60,.50],v:-44,s:1700,semi:72});
   // el gallo que canta, asomado entre las nubes
   const T=vid('can'),br=8*Math.sin(t*1.7),O={x:10,y:-660+br,z:-420,h:1700*(1+.012*lat),ay:1,rz:1.2*Math.sin(t*1.1),con:1.12,tin:[1,.90,.88],rim:[1,.74,.46,1.1],rdir:[.012,-.012],pie:[.42,.32]};
   q(X.disco,{x:0,y:200,z:-430,w:2000,h:2300,sol:[.30,.05,.12,1],op:.30});q(T,O);
   niebla(t,-850,-380,{op:.95,c:[1,.66,.55],v:58,s:1500,semi:73});niebla(t,-930,-260,{op:.95,c:[.86,.46,.46],v:-66,s:1600,semi:74});
   // el pollito, chiquito, en la roca
   q(X.m301,{x:-330,y:-770,z:-20,w:900,ay:0,sol:[.035,.018,.05,1]});q(X.k107,{x:-150,y:-792+Math.abs(Math.sin(t*TAU*.8))*5*(t<3?1:0),z:-20,h:215,ay:1,rz:-7,sx:1,sol:[.045,.022,.055,1],rim:[1,.66,.42,2.2],rdir:[.022,-.016]});q(X.m301,{x:-330,y:-770,z:-18,w:900,ay:0,u:[0,0,1,.10],sol:[.035,.018,.05,1]});
   niebla(t,-1000,120,{op:.7,c:[.36,.16,.26],v:80,s:1500,semi:75});plumas(t*.8,5,{v:.4,z:220,s:.7,tin:[1,.8,.75]});polvo(t,30,{op:.7,z:150});
   frase(t,[[['dreams',1.20],['come',1.90],['true.',2.16]]],{y:-478,h:114,sal:B(6)-.1,som:1.1,c:[1,.985,.95]});
   },
  p:t=>{const k=ei(cl((t-B(5))/(B(7)-B(5))),2.2);return{vi:.36,gr:.06,blo:.30,ab:.004+.012*k,zb:.10*k*k,ray:[.52,.62,.35+.7*k,.9],rac:[1,.62,.45],som:[.012,.004,.03],fl:[1,.86,.7,cl(.0+.55*ei((t-B(6.7))/(.3*.627),2.5))]}}},
 // --- adentro de la pupila, hasta el golpe
 {a:B(7),b:B(8),mk:0,d(t){const l=t-B(7),u=l/.627,s=mix(3000,8200,ei(u,2.6)),v=6*u*Math.sin(t*90),ex=v,ey=mix(0,0,u);pan([.01,.006,.01]);camara({rz:mix(-4,7,ei(u,1.6))});
   q(X.f549,{x:ex+.026*s,y:ey-.034*s,w:s,con:1.35,bri:-.05,tin:[mix(.75,1.15,u),mix(.50,.62,u),mix(.42,.36,u)]});q(X.disco,{x:ex,y:ey,w:s*.22,h:s*.22,suma:1,sol:[1,.45,.12,1],op:.3+.5*u});q(X.rayos,{x:ex,y:ey,w:s*.30,h:s*.30,rz:t*40,suma:1,sol:[1,.7,.35,1],op:.8*u});q(X.sol,{x:ex,y:ey,w:s*.040,h:s*.040,op:.4+.6*u})},
  p:t=>{const u=(t-B(7))/.627;return{vi:.6,gr:.08,blo:.4,ab:.006+.03*u*u,zb:.05+.22*u*u,ray:[.5,.5,.5+1.2*u,.9],som:[.02,0,.02],fl:[1,.86,.6,cl(.45*gol(t,B(7),12)+.8*ei((u-.7)/.3,2.2))]}}},
];
