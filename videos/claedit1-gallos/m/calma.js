// 0–15,2 s: «They called you chicken» → huevo en la oscuridad → el pollito con sombra de gallo → despertar
import*as Z from'./motor.js';import{sol,polvo,brasas,plumas,niebla,T3,frase,tem,CR,RJ,OR,NG,RIM}from'./base.js';
const{X,q,som,pan,B,cl,mix,ss,oq,bk,re,ei,eo,io,gol,li,az,TAU,camara,franja,W0,H0,D}=Z;
const ojos=(t,ap,s,o={})=>{const w=1180*s,h=w*.707;franja(-540,o.y0+ -ap*250,1080,ap*500,()=>{q(X.f471,{x:o.dx||0,y:(o.y0||0)-172*s,w,con:1.18,bri:-.05,tin:o.tin||[1,.86,.72],...o.q})})};
export default[
 // --- ojos en una franja: el primer cuadro ya mira
 {a:0,b:B(4),mk:0,d(t){const u=t/B(4);pan([.012,.01,.012]);const ap=mix(.40,.86,oq(t/2.2,3))*(1-.94*gol(t,1.06,1)*(t>1.06&&t<1.2?1:0));const s=mix(1.02,1.16,u);
   ojos(t,ap,s,{y0:120,dx:-10*Math.sin(t*.8)});
   q(null,{x:0,y:120+ap*250,w:1080,h:3,col:[1,.6,.25],op:.55});q(null,{x:0,y:120-ap*250,w:1080,h:3,col:[1,.6,.25],op:.35});
   q(X.disco,{x:mix(-900,900,u),y:140,w:900,h:900*ap,suma:1,sol:[1,.62,.25,1],op:.22});
   polvo(t,26,{op:.45,z:200});frase(t,[[['They',.12],['called',.58],['you',1.16]]],{y:-400,h:122})},
  p:t=>({vi:.4,gr:.075,blo:.3,ab:.006,som:[.02,.0,.02],des:.1})},
 // --- meme: pared rosa, mirada fija
 {a:B(4),b:B(8),mk:1,my:395,d(t){const l=t-B(4),z=mix(0,190,oq(l/2.6,2))+90*gol(t,B(6),6);camara({z:-z,rz:.6*Math.sin(l*1.1),y:20});q(X.bloques,{x:0,y:0,z:-500,w:1720,h:2900,tin:[1,.98,.96]});
   const e=re(l/.9,1.9,8.5),ladeo=l>1.254?9*re((l-1.254)*1.1,2.2,6):0;const O={x:0,y:mix(-1900,-1075,e),z:0,w:1130,ay:1,rz:-ladeo,con:1.06,pie:[.35,.3]};
   q(X.disco,{x:30,y:-600,z:-480,w:1900,h:1700,sol:[.35,.05,.09,1],op:.30});som(X.f518,O,46,-30,40,.42);q(X.f518,O);
   frase(t,[[['chicken.',B(4)+.30]]],{y:560,h:216,c:[.30,.03,.06],som:0})},
  p:t=>({vi:.16,gr:.05,blo:.1,ab:.003,con:1.04,fl:[1,.93,.88,.9*gol(t,B(4),16)]})},
 // --- el huevo, un solo haz de luz
 {a:B(8),b:B(12),mk:0,d(t){const l=t-B(8),u=l/2.508;pan([0,0,0],{col0:[.02,.018,.03],col1:[.085,.05,.035]});camara({ry:mix(-9,8,u),rx:-4,z:mix(260,-120,io(u,2)),py:-300});
   q(X.haz,{x:0,y:330,z:-260,w:1150,h:2000,suma:1,sol:[1,.74,.40,1],op:.44+.03*Math.sin(t*5)});
   q(X.disco,{x:0,y:-690,z:-20,w:1500,h:330,suma:1,sol:[1,.62,.28,1],op:.34});q(X.disco,{x:0,y:-665,z:-10,w:900,h:120,sol:[0,0,0,1],op:.7});
   const la=1+.012*(gol(t,B(8),5)+gol(t,B(10),5));q(X.n24,{x:0,y:-690,z:0,w:760*la,ay:1,con:1.12,bri:-.03,tin:[1,.88,.72],rim:[1,.78,.45,.8],rdir:[0,-.03],pie:[.55,.5]});
   q(X.haz,{x:30,y:330,z:120,w:700,h:2000,suma:1,sol:[1,.8,.5,1],op:.13});polvo(t,44,{y:-100,w:760,op:.75,z:60});
   frase(t,[[['You',B(8)+.10],['started',B(8)+.45]],[['in',B(8)+1.15],['the',B(8)+1.3],['dark.',B(8)+1.5]]],{y:560,h:118})},
  p:t=>({vi:.45,gr:.08,blo:.32,ray:[.5,.86,.35,.8],som:[.012,.006,.03]})},
 // --- se rompe: luz por las grietas
 {a:B(12),b:B(16),mk:0,d(t){const l=t-B(12),c1=t>B(14)?1:0,c2=t>B(14.5)?1:0,ab=t-B(15),br=cl((t-B(14))/.95);const q1=tem(t,B(14),20,9),q2=tem(t,B(14.5),26,9,1),q3=tem(t,B(15),46,6,2),v=t>B(14.6)&&ab<0?7*Math.sin(t*95):0;
   pan([0,0,0],{col0:[.02,.015,.02],col1:[.07,.03,.02]});camara({x:q1[0]+q2[0]+q3[0],y:q1[1]+q2[1]+q3[1],rz:q3[2],z:mix(140,-90,l/2.5)-60*c1-90*c2,ry:mix(8,-3,l/2.5)});
   q(X.disco,{x:0,y:-40,z:-300,w:2100,h:2100,suma:1,sol:[1,.45,.12,1],op:.16+.5*br*c1});
   if(ab<0){const r=c1*(3*Math.sin(l*40)*gol(t,B(14),5)+3*Math.sin(l*44)*gol(t,B(14.5),5))+v*.25,E={x:v,y:-80,z:0,h:1080,rz:r,pie:[.75,.62],tin:[1,.86,.74],esf:[1,.52,.20,1.5],esf2:[.34,.42,.85,.7],rdir:[-.05,-.03]};
     if(!c1)q(X.e10,{...E,h:1080});else{q(X.e109,E);const f=c2?1:.55;q(X.griet,{...E,pie:[0,.5],rim:[0,0,0,0],suma:1,sol:[1,.72,.28,1],op:.9*f});q(X.griet,{...E,pie:[0,.5],rim:[0,0,0,0],suma:1,sol:[1,.5,.12,1],bl:26,op:1*f});q(X.griet,{...E,pie:[0,.5],rim:[0,0,0,0],suma:1,sol:[1,.45,.1,1],bl:70,op:.9*br});if(c2)q(X.rayos,{x:0,y:-60,z:30,w:2300,h:2300,rz:t*20,suma:1,sol:[1,.68,.3,1],op:.5*br})}}
   else{const e=oq(ab/.62,2.6);sol(t,0,-60,-120,mix(120,460,e),{lr:12,ray:1.6});for(const[s,u]of[[-1,[0,0,.485,1]],[1,[.49,0,1,1]]])q(X.e167,{x:s*mix(60,820,e),y:-80+mix(0,260,e)-900*ab*ab,z:mix(0,700,e),w:1500,rz:-s*95*e,ry:s*60*e,u,rim:[1,.7,.35,1.2],rdir:[-s*.05,0],tin:[1,.84,.7]});for(let i=0;i<16;i++){const a=az(i,3)*TAU,r=mix(100,1300,oq(ab/.7,3))*(.5+az(i,4));q(X.e167,{x:Math.cos(a)*r,y:-60+Math.sin(a)*r-700*ab*ab,z:az(i,5)*600,w:300,u:[.1+.3*az(i,6),.4,.16+.3*az(i,6),.52],rz:ab*900*(az(i,7)-.5),tin:[1,.8,.62]})}}
   polvo(t,30,{op:.7,z:100});frase(t,[[['So',B(12)+.1],['you',B(12)+.32]],[['broke',B(13)+.3],['out.',B(14)+.05]]],{y:680,h:126,sal:B(15)-.05})},
  p:t=>{const ab=t-B(15);return{vi:.36,gr:.07,blo:.3+.4*cl((t-B(14))/.9),ray:[.5,.47,t>B(14)?.7+.9*li(B(14),B(15),t):0,.9],ab:.004+.02*gol(t,B(15),5),fl:[1,.86,.56,cl(.7*gol(t,B(15),8)+ei((t-B(15.55))/.27,3))]}}},
 // --- pollito chico, sombra de gallo
 {a:B(16),b:B(20),mk:0,my:-850,d(t){const l=t-B(16),s=oq((t-B(18)+.05)/1.05,3.2),g=mix(.42,1,s);camara({z:mix(120,-170,io(l/2.5,2)),x:mix(-40,30,l/2.5),y:mix(-60,10,l/2.5),py:0});
   pan([0,0,0],{col0:[.42,.20,.075],col1:[.90,.50,.20]});q(X.disco,{x:-60,y:80,z:-460,w:2700,h:2700,suma:1,sol:[1,.66,.30,1],op:.55});
   const cz=ss(B(18)-.10,B(18)+.16,t),S={x:mix(130,-60,s),y:-640,z:-420,h:mix(620,1470,s),ay:1,sol:[.13,.035,.02,1],bl:mix(24,7,s),skew:.03*Math.sin(t*2)};q(X.k107,{...S,op:.86*(1-cz)});q(X.g107,{...S,h:S.h*1.02,op:.94*cz});
   q(null,{x:0,y:-640,z:-420,w:3000,h:1100,ay:0,col0:[.60,.29,.11],col1:[.12,.045,.02]});q(X.disco,{x:0,y:-640,z:-419,w:2600,h:120,suma:1,sol:[1,.6,.26,1],op:.22});
   const pi=l*TAU*1.6,br=Math.abs(Math.sin(pi))*7*(l<1.3?1:0),K={x:-10,y:-745+br,z:20,h:400,ay:1,rz:l<1.3?3*Math.sin(pi):-2,rim:[1,.85,.5,.7],rdir:[-.04,-.02],pie:[.4,.35]};
   q(X.disco,{x:60,y:-745,z:10,w:640,h:90,sol:[.10,.02,.0,1],op:.75});q(X.k107,K);polvo(t,34,{op:.6,z:80,c:[1,.9,.7]});
   frase(t,[[['Small',B(16)+.12],['was',B(17)-.05]],[['never',B(17)+.42],['weak.',B(18)+.02]]],{y:700,h:136,c:[1,.96,.86],som:.8})},
  p:t=>({vi:.42,gr:.065,blo:.25,fl:[1,.84,.52,gol(t,B(16),10)],som:[.02,0,.015],con:1.05})},
 // --- antes del amanecer: silueta, y los ojos que se encienden
 {a:B(20),b:B(24),mk:0,d(t){const l=t-B(20),u=l/2.508,k=io(cl(l/1.9),3);if(t<B(22.92)){pan([0,0,0],{col0:[.03,.035,.11],col1:[.62,.16,.07]});camara({z:mix(260,-420,k),y:mix(-120,-60,k),rz:mix(-1.2,.6,u)});
    for(let i=0;i<60;i++)q(X.disco,{x:(az(i,41)-.5)*2600,y:200+az(i,42)*1500,z:-1500,w:9+9*az(i,43),h:9+9*az(i,43),suma:1,op:(.3+.6*Math.abs(Math.sin(t*2+i)))*(1-u*.6)});
    q(X.disco,{x:0,y:-560,z:-1500,w:4200,h:1900*(1+u*.6),suma:1,sol:[1,.36,.10,1],op:.75+.3*u});niebla(t,-300,-1300,{op:.35,c:[.55,.16,.14],v:50,s:1500});
    q(X.m382,{x:0,y:-1000,z:-1100,w:3300,ay:1,sol:[.13,.045,.09,.9]});niebla(t,-560,-800,{op:.38,c:[.75,.22,.12],v:-70,s:1300,semi:33});
    q(X.m336,{x:0,y:-1680,z:-200,w:1700,ay:1,sol:[.022,.012,.022,1]});const h=12*ss(.9,1.8,l);q(X.g107,{x:-30,y:-118,z:-200,h:520,ay:1,rz:h*.35,sol:[.018,.01,.018,1],rim:[1,.40,.12,2.2],rim2:[1,.40,.12,2.2],rdir:[.014,-.004]});q(X.m336,{x:0,y:-1680,z:-198,w:1700,ay:1,u:[.2,.055,.8,.3],sol:[.022,.012,.022,1]});
    niebla(t,-900,150,{op:.45,c:[.28,.07,.08],v:110,s:1500,semi:36});brasas(t,16,{op:.5,v:.35,z:100});
    frase(t,[[['While',B(20)+.1],['they',B(20)+.4]],[['sleep,',B(21)+.15]]],{y:740,h:126})}
   else{const e=t-B(22.92);pan([.01,.005,.006]);const ap=mix(.05,.62,oq(e/.42,3)),v=9*e*8;ojos(t,ap,mix(1.12,1.42,oq(e/.68,2)),{y0:60,dx:Math.sin(t*90)*v*.12,tin:[1.15,.62,.45],q:{con:1.45,bri:-.10}});q(X.disco,{x:0,y:60,w:1900,h:900*ap,suma:1,sol:[1,.22,.05,1],op:.35+.4*e});for(const s of[-1,1])q(null,{x:0,y:60+s*ap*250,w:1080,h:5,col:[1,.4,.12]});
    frase(t,[[['wake',B(22.92)+.02],['up.',B(22.92)+.30]]],{y:-420,h:170,c:[1,.86,.7]})}},
  p:t=>{const e=t-B(22.92);return e<0?{vi:.42,gr:.08,blo:.34,ray:[.5,.24,.45,.8],som:[.012,.004,.035],fl:[0,0,0,1-li(B(20),B(20)+.25,t)]}:{vi:.5,gr:.12,blo:.5,ab:.012+.02*e,des:0,con:1.12,fl:[1,.96,.9,ei((e-.55)/.12,2)*.0]}}},
];
