import*as M from'./motor.js';const{cl,mix,ss,eo,rnd}=M;
// ---------------- texturas
export const X={};
export async function carga(figs){await Promise.all([...['cielo1','cielo2','cielo3'].map(async n=>{X[n]=await M.textura(`tex/${n}.png`,true)}),...['cum1','cum2','cum3','cum4','mar1','mar2'].map(async n=>{X[n]=await M.textura(`tex/${n}.png`)}),...[...new Set(figs)].map(n=>M.figura(n))]);M.siembra(5);for(let i=0;i<9;i++)X['ed'+i]=edificio(i)}
/** torre de noche con ventanas prendidas, dibujada una sola vez */
function edificio(s){const r=rnd(77+s*13),c=document.createElement('canvas'),w=256,h=1024;c.width=w;c.height=h;const x=c.getContext('2d');const tipo=s%3,m=14+r()*10,top=40+r()*160;const gr=x.createLinearGradient(0,0,w,0);gr.addColorStop(0,'rgb(58,66,74)');gr.addColorStop(.12,'rgb(26,31,37)');gr.addColorStop(.8,'rgb(16,19,23)');gr.addColorStop(1,'rgb(44,50,58)');x.fillStyle=gr;x.beginPath();if(tipo===0)x.rect(8,top,w-16,h);else if(tipo===1){x.moveTo(8,top+90);x.lineTo(w*.62,top);x.lineTo(w-8,top+50);x.lineTo(w-8,h);x.lineTo(8,h)}else{x.rect(8,top+120,w-16,h);x.rect(50,top,w-100,140)}x.fill();x.save();x.clip();const cx=6+(r()*5|0),pw=(w-16)/cx,ph=9+r()*7,franja=r()<.4;for(let y=top+18;y<h;y+=ph){const pr=r()<.14?.9:.10+.42*Math.pow(r(),2.4);for(let i=0;i<cx*(franja?1:2);i++){if(r()>pr)continue;const v=90+165*Math.pow(r(),1.6),az=r()<.8;x.fillStyle=`rgb(${v*(az?.72:1)|0},${v*.92|0},${v|0})`;const an=franja?pw*.86:pw*.5*.7;x.fillRect(8+i*(franja?pw:pw/2)+pw*.07,y,an,ph*.45)}}if(r()<.75){x.fillStyle='rgba(235,245,255,.95)';if(tipo===2){x.fillRect(50,top,w-100,5);x.fillRect(8,top+120,w-16,4)}else for(let i=0;i<3;i++)x.fillRect(8+i*(w-16)/3,top+60+r()*30,7,260+r()*420)}x.restore();const im=x.getImageData(0,0,w,h),d=im.data;for(let y=0;y<h;y++){const f=ss(h,h*.72,y);for(let i=0;i<w;i++)d[(y*w+i)*4+3]*=f}x.putImageData(im,0,0);return M.deImagen(c)}
// ---------------- polvo flotante común (azul y rojo) y puntos cian
function polvo(t,z,sem,n=34,k=1){const r=rnd(sem),L=[];for(let i=0;i<n;i++){const zz=z+(r()*2-1)*2.4,x=(r()*2-1)*Math.abs(zz)*.75,y0=r()*4,v=.15+r()*.35,y=.3+((y0+t*v)%4),ro=r()<.28,b=(.35+.65*Math.sin(t*(3+r()*5)+r()*9)**2)*k;L.push([x+Math.sin(t*1.7+i)*.09,y,zz,.03+r()*.05,...(ro?[3.2,.5,.25]:[.6,1.9,2.6]),b])}return L}
// ---------------- escena 1: campo de pasto
export function pasto(c,j,t,g){const{VP,e}=M.camara(c.p,c.m,c.r,c.f,j.jx,j.jy,j.lx,j.ly);const s=g.sem;
 M.degrade({a:[.004,.012,.018],b:[.03,.06,.075],h:.35,s:.4});
 M.tarjeta(VP,X.cielo1,{p:[-1,15,-46],t:[46,56],osc:[.001,.006,.010],cl:[.42,.52,.58],f:.05,e:4,s:s,gam:2.3,v:g.v,vel:[.006,-.012]},t);
 M.tarjeta(VP,X.cielo2,{p:[3,19,-40],t:[44,30],osc:[.0,.0,.0],cl:[.55,.70,.80],f:.07,e:3.4,s:s+4,gam:3.0,a:.6,v:-g.v,vel:[-.01,-.02]},t);
 // columna de luz que sube detrás de la figura
 M.tarjeta(VP,X.cum3,{p:[-11,6.4,-30],t:[17,20],osc:[.004,.016,.022],cl:[.9,1.1,1.2],f:.035,e:5,s:s+1,gam:2.4,v:g.v,a:.95},t);
 M.tarjeta(VP,X.cum1,{p:[9.5,5.8,-26],t:[24,16],osc:[.01,.035,.045],cl:[1.7,2.0,2.1],f:.028,e:5,s:s+2,gam:2.4,v:-g.v,ac:[.95,.88,1.1],acY:.8},t);
 M.tarjeta(VP,X.cum2,{p:[-6.5,3.6,-22],t:[16,10],osc:[.012,.04,.05],cl:[1.6,1.9,2.0],f:.03,e:5,s:s+3,gam:2.3,v:g.v},t);
 M.humo({x:.46+(g.colx||0),c:[.75,1.55,1.9],a:1.25*(g.col??1),s:s*3.1,w:.19},t);M.humo({x:.52+(g.colx||0),c:[1.2,1.5,1.6],a:.8*(g.col??1),s:s*5.7+4,w:.10},t*1.3);
 const F=[...g.figs].sort((a,b)=>a.z-b.z);let z0=-40;const o={foco:[g.fx??0,-3.4,g.fr??1.6],viento:.20,alt:.68,osc:[.001,.004,.003],cla:g.cla||[.085,.165,.055],br:[.30,.38,.13],raf:g.raf,gris:g.gris||0};
 for(const f of F){M.pasto(VP,z0,f.z+.02,o,t);M.pintaF(VP,f.n,f,t);z0=f.z+.02}M.pasto(VP,z0,c.p[2]-.55,o,t);M.luces(VP,polvo(t,-3,s*7+1));if(g.extra)g.extra(VP,t)}
// ---------------- escena 2: ciudad de noche
export function ciudad(c,j,t,g){const{VP}=M.camara(c.p,c.m,c.r,c.f,j.jx,j.jy,j.lx,j.ly);const s=g.sem,r=rnd(31+(s|0));
 M.degrade({a:[.010,.018,.030],b:[.004,.014,.022],c:[.02,.06,.085],h:.36,s:.35});
 M.tarjeta(VP,X.cielo1,{p:[0,20,-60],t:[60,52],osc:[0,0,0],cl:[.16,.23,.31],f:.05,e:4,s,gam:1.7,a:.7,vel:[.008,-.01]},t);
 M.rayos({o:[.62,1.12],c:[.12,.19,.28],g:.05,ap:.55,den:10,a:1.1,l:1.0,s},t);M.rayos({o:[.25,1.2],c:[.10,.16,.24],g:.12,ap:.30,den:16,a:.9,l:1.1,s:s+3},t);
 for(let k=0;k<3;k++){const z=[-44,-31,-20][k],n=[13,9,6][k];for(let i=0;i<n;i++){const w=mix(3,5,r()),x=((i+.5)/n*2-1)*[29,20,15][k]+(r()-.5)*2;if(k===2&&Math.abs(x)<2.6)continue;const h=mix(11,27,Math.pow(r(),1.2))*[1,.86,.74][k],v=[1.0,1.9,3.0][k];M.tarjeta(VP,X['ed'+((i*5+k*3+(s|0))%9)],{p:[x,h/2-4.2-(k*.6),z-r()*3],t:[w,h],osc:[.003,.006,.010],cl:[1.2*v,1.6*v,1.9*v],f:.0,e:1,s:i,gam:1.5,v:r()<.5?-1:1},t)}M.tarjeta(VP,X.cum4,{p:[0,-1.2,z+2],t:[50,7],osc:[.002,.01,.016],cl:[.05,.11,.15],f:.05,e:4,s:k+s,a:.35,vel:[.01,0]},t)}
 // luces rojas y celestes fuera de foco
 const L=[];for(let i=0;i<30;i++){const x=(r()*2-1)*17,y=-1+r()*11,z=-24+r()*10,ro=r()<.42,p=.6+.4*Math.sin(t*(2+r()*3)+i);L.push([x,y,z,mix(.18,.75,Math.pow(r(),2)),...(ro?[1.5,.10,.13]:[.35,.75,1.05]),-p*.62])}M.luces(VP,L);
 const F=[...g.figs].sort((a,b)=>a.z-b.z);for(const f of F)M.pintaF(VP,f.n,f,t);M.luces(VP,polvo(t,-3,s*7+2,30));if(g.extra)g.extra(VP,t)}
// ---------------- escena 3: mar de nubes
export function nubes(c,j,t,g){const{VP}=M.camara(c.p,c.m,c.r,c.f,j.jx,j.jy,j.lx,j.ly);const s=g.sem,r=rnd(91+(s|0)),y=g.nivel||0;
 M.degrade({a:[.003,.008,.012],b:[.012,.045,.055],h:.32,s:.45});
 M.rayos({o:[.5,1.15],c:[.10,.17,.20],g:0,ap:.5,den:8,a:1.0,l:1.3,s},t);M.rayos({o:[.12,1.1],c:[.08,.15,.18],g:-.35,ap:.25,den:14,a:.9,l:1.2,s:s+5},t);
 const L=[];for(let i=0;i<120;i++){const z=-34+r()*10;L.push([(r()*2-1)*20,-2+r()*26,z,mix(.05,.20,Math.pow(r(),4)),.75,.95,1.05,(.35+.65*Math.sin(t*(1+r()*4)+i)**2)*1.1])}M.luces(VP,L);
 const ro=[1.22,.72,.86];
 M.tarjeta(VP,X.cum1,{p:[-10,-1.6+y,-20],t:[20,9],osc:[.01,.025,.032],cl:[.8,.95,1.02],f:.03,e:4,s:s+1,a:.9,gam:2.1,vel:[.004,0]},t);M.tarjeta(VP,X.cum2,{p:[10,-1.7+y,-18],t:[18,9],osc:[.01,.025,.032],cl:[.85,1.0,1.08],f:.03,e:4,s:s+2,v:-1,a:.9,gam:2.1},t);
 const capa=(z,k,i,v=1)=>M.tarjeta(VP,X[i%2?'mar1':'mar2'],{p:[((i*1.7+s)%3-1.5)*.5+t*.12*(i%2?1:-1),k+y,z],t:[-z*1.7+3.4,(-z*1.7+3.4)*.44],osc:[.012,.026,.034],cl:[1.35*v,1.5*v,1.56*v],f:.033,e:5,s:i*2.3+s,v:i%3?1:-1,gam:2.0,ac:ro,acY:.45,vel:[.006*(i%2?1:-1),-.012]},t);
 const F=[...g.figs].sort((a,b)=>a.z-b.z),zs=[[-13,-1.5],[-9.5,-1.15],[-7.2,-.95],[-5.6,-.80],[-4.4,-.66],[-3.35,-.52],[-2.6,-.36],[-1.9,-.20]];let i=0;
 for(const f of F){while(i<zs.length&&zs[i][0]<f.z){capa(...zs[i],i);i++}M.pintaF(VP,f.n,f,t)}for(;i<zs.length;i++)capa(...zs[i],i,1.08);M.luces(VP,polvo(t,-3,s*7+3,30,.9));if(g.extra)g.extra(VP,t)}
