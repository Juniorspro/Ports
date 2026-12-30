// 0 a 6,26 s: blanco y negro
import*as Z from'./motor.js';import{abeja,flor,estudio,AM,BL,NE}from'./base.js';const{X,q,som,pan,camara,B,BP,cl,mix,ss,li,oq,bk,re,ei,eo,io,gol,pul,az,TAU,W0,H0,franja}=Z;
const cam=Z.camara;
export const cara=(o,k)=>{const p=Z.INF.busto.p[k],h=o.h,w=h*X.busto.w/X.busto.h;return[(o.x||0)+(p[0]-.5)*w,(o.y||0)+(.5-p[1])*h]};
/** estatua con girasoles en los ojos */
export function ojos(t,o,a,b,g={}){const{es=1,rot=22,f={}}=g;q(X.busto,o);const s=o.h/1500;const e1=cara(o,'oi'),e2=cara(o,'od');flor(e1[0]-14*s,e1[1],(o.z||0)+30,300*s*a*es,-130*(1-cl(a))+t*rot,f);flor(e2[0]+4*s,e2[1]+2,(o.z||0)+36,345*s*b*es,150*(1-cl(b))-t*rot*.8,f)}
export const A1=[
// título: tres palabras gigantes, dos cuadros por lado
{a:0,b:.17,d:t=>{const i=Z.TC>=.083;pan(i?BL:NE);const s=1.08-t*.5,c=[...(i?NE:BL),1];[['see',1],['you',0],['again',-1]].forEach(([n,k])=>q(X[n],{pant:1,x:0,y:k*622*s,w:1010*s,h:600*s,sol:c}))},p:()=>({vi:0,ab:.006})},
// veo tu cara
{a:.17,b:2.86,v:[['bar',30]],d:t=>{const u=t-.17,z=oq(u/2.4,2.2);cam({ry:mix(-7,4,u/2.6),rx:mix(2,-1,u/2.6),z:mix(-420,40,oq(u/.9,4))-u*36,x:mix(60,0,z)});
 q(Z.vid('bar'),{x:-160,y:140,z:-900,h:3300,gris:1,con:1.55,bri:-.27});q(X.n1,{x:-420+u*34,y:900,z:-760,w:2600,gris:1,op:.34,suma:1,bri:-.2});
 const L=[['veo',.70],['tu',1.12],['cara',1.48]],al=300;let sub=0;L.forEach(([,t0])=>sub+=al*re(t-t0+.03,1.9,8));const tx=(n,t0,i,w)=>{if(t<t0-.02)return;const k=re(t-t0,2.2,7),y=-480-i*al+sub;q(X[n],{x:-486,y,z:-40+i*70,ax:0,w,ry:20,rx:-3,op:cl((t-t0)*14),skew:.05*(1-k),sx:.55+.45*k,sol:[...BL,1],sy:1.12})};
 tx('veo',.70,0,900);
 q(X.busto2,{x:330,y:-330+Math.sin(u*.9)*6,z:120,h:1560,sx:-1,gris:1,con:1.5,bri:-.16,rz:mix(2.5,0,z)});
 tx('tu',1.12,1,560);tx('cara',1.48,2,930);
 // la abeja entra y rodea la cabeza
 const v=cl((t-.55)/2.2),an=v*TAU*1.05-2.6;abeja(t,{x:300+Math.cos(an)*620,y:180+Math.sin(an*1.3)*250+v*180,z:260+Math.sin(an)*300,s:210,d:Math.sin(an)<0?1:-1,rz:Math.cos(an*1.3)*14,gris:1,con:1.3,op:ss(.5,.62,t)});
 for(let i=0;i<22;i++){const x=(az(i)*2-1)*760+Math.sin(t+i)*30,y=(az(i,1)*2-1)*1050+t*40*(az(i,2)+.3);q(X.disco,{x,y,z:200+az(i,3)*500,w:8+az(i,4)*16,op:.5,suma:1})}
 if(t>=2.56){}},p:t=>({des:1,gr:.12,vi:.62,par:io((t-2.55)/.27,2.6),fl:[1,1,1,gol(t,.17,16)*.9],zb:.10*gol(t,.17,12)+.05*ei((t-2.4)/.4),con:1.06,blo:.3})},
// cierro: una línea que se abre
{a:2.86,b:3.26,d:t=>{pan([0,0,0]);const u=t-2.86,k=re(u,3.6,11),f=ei((t-3.14)/.12,2);q(X.cierro,{pant:1,x:0,y:0,w:mix(2300,980,k)*(1+f*1.6),h:mix(6,430,k)*(1-f*.985),sol:[...BL,1]})},p:t=>({vi:0,ab:.006,gr:.08})},
// ojos: florecen girasoles
{a:3.26,b:4.39,d:t=>ojosE(t,0),p:t=>({par:1-oq((t-3.24)/.3,3),vi:.3,ab:.003,blo:.06,zb:.03*gol(t,3.26,8)})},
{a:4.39,b:B(12),d:t=>ojosE(t,Z.TC<4.58?1:0,Z.TC<4.58?1.22:1.5),p:t=>({vi:.2,ab:.007,blo:.1,zb:.05*gol(t,4.39,16)+.06*gol(t,4.58,16)})},
// can · i · get
{a:B(12),b:B(13),d:t=>{const u=t-B(12),k=re(u,3,9);pan(NE);q(X.can,{pant:1,x:0,y:0,w:mix(420,1000,k),h:mix(140,1840,k),sol:[...BL,1]})},p:t=>({vi:0,ab:.008,gr:.06})},
{a:B(13),b:B(14),mk:1,d:t=>{const u=t-B(13),k=re(u,3,9);pan(BL);const a=mix(1500,0,k);q(X.manoI,{pant:1,x:-95-a*.5+u*70,y:-150,ax:.99,ay:.62,w:1100,rz:24,gris:1,con:1.7,bri:-.05,ht:1});q(X.manoD,{pant:1,x:95+a*.5-u*70,y:150,ax:.01,ay:.53,w:1100,rz:24,gris:1,con:1.7,bri:-.05,ht:1});abeja(t,{pant:1,x:0,y:10+Math.sin(t*24)*10,s:250*bk((u-.06)/.14),gris:1,con:1.3})},p:t=>({vi:0,ab:.006,gr:.06})},
{a:B(14),b:5.86,d:t=>{const u=t-B(14),k=eo(u,16);pan(NE);q(X.ii,{pant:1,x:0,y:0,w:mix(20,190,k)*(1+7*ei((t-5.76)/.11,2)),h:mix(300,1980,k),sol:[...BL,1]})},p:t=>({vi:0,ab:.008,gr:.06})},
{a:5.86,b:6.26,mk:1,d:t=>{const u=t-5.86,k=oq(u/.34,4);pan(BL);cam({z:0,rz:mix(-10,0,k)});q(X.busto,{x:0,y:-330-u*160,z:-500,h:2300,gris:1,con:1.6,ht:1,op:1});const w=mix(2600,900,k)*(1+u*.14);
 som(X.get,{x:0,y:60,z:60,w,rz:-8,ry:mix(40,0,k)},26,-40,30,.4);Z.neon(X.get,{x:0,y:60,z:60,w,rz:-8,ry:mix(40,0,k)},AM,.5);
 const s=io((t-6.03)/.22,2.4);if(s>0)pan(AM,{h:H0*s+4,y:-H0/2+H0*s/2})},p:t=>({vi:.1,ab:.012*(1-oq((t-5.86)/.3))+.003,zb:.12*gol(t,5.86,14)})},
];
function ojosE(t,inv,zo=1){const u=t-3.26;const a=re(t-3.30,2.3,6.5),b=re(t-3.42,2.3,6.5);inv?pan([.02,.02,.025]):estudio();
 cam({ry:mix(-13,9,oq(u/1.5,1.6)),rx:-3,z:mix(-260,-40,oq(u/.8,3))-(zo-1)*900,py:120,y:(zo-1)*-40});
 q(X.puntos,{x:470,y:-880,z:-500,w:980,op:inv?.12:.16,sol:inv?[1,1,1,1]:[0,0,0,1]});
 // girasoles que giran como fichas y flotan contra la pared
 [[-430,760,150,0],[455,640,120,1],[-470,-560,170,2],[430,-790,210,3],[60,900,95,4],[-250,-900,120,5]].forEach(([x,y,s,i])=>{const k=re(t-3.34-i*.055,1.8,5);flor(x,y+Math.sin(t*1.6+i*2)*16,-160+i*50,s*k,t*26*(i%2?1:-1)+i*50,{ry:(1-cl(k))*-160,som:inv?0:44,n:i%2?'girF':'girA'})});
 const R=690,an=-37-u*13,le=cl((t-3.24)/1.15)**.8,an2={x:0,y:-250,z:0,cil:R,w:3500,h:185,ax:0,ry:an,u:[0,0,.06+.94*le,1],sol:[...(inv?[.95,.95,.95]:[.16,.16,.18]),1]};const P=Z.M({rz:-9,rx:9});
 q(X.eyes,{...an2,P,mitad:-1,op:.30});
 const o={x:0,y:-210,z:0,h:1620,gris:1,con:inv?1.1:1.22,bri:inv?0:.02,inv};if(!inv)som(X.busto,o,70,-60,80,.22);ojos(t,o,a,b,{es:1+.05*pul(t)});
 q(X.eyes,{...an2,P,mitad:1});
 const v=(t-3.35)/1.1;abeja(t,{x:mix(-900,330,oq(v,2.4)),y:mix(500,-20,oq(v,2))+Math.sin(t*9)*14,z:420,s:190,rz:mix(-24,6,oq(v)),op:ss(3.3,3.4,t),gris:inv})}
