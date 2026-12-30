// piezas comunes: letras, abeja, girasoles, estudio, sol
import*as Z from'./motor.js';const{X,q,som,txt,M,mul,cl,mix,ss,oq,bk,re,gol,az,TAU,lien,pan,INF:_i}=Z;
export const AM=[.93,1,.02],CI=[.12,.93,1],RO=[1,.16,.55],NA=[1,.42,.04],VE=[.18,1,.22],BL=[1,1,1],NE=[.02,.02,.025];
export async function fuentes(){const F=[['Anton','f/anton.woff2',{}],['Archivo','f/archivo.woff2',{weight:'100 900',stretch:'62% 125%'}],['ArchivoI','f/archivoi.woff2',{weight:'100 900',stretch:'62% 125%'}],['Gloock','f/gloock.woff2',{}],['BodoniI','f/bodonii.woff2',{weight:'400 900'}],['Bodoni','f/bodoni.woff2',{weight:'400 900'}],['Abril','f/abril.woff2',{}],['Rozha','f/rozha.woff2',{}]];
 for(const[n,u,d]of F){const f=new FontFace(n,`url(${u})`,d);await f.load();document.fonts.add(f)}}
export function letras(){
 const A={f:'400 10px Anton',px:360},E={f:'900 10px Archivo',px:300,var:'expanded'},I={f:'900 10px ArchivoI',px:420,var:'expanded'};
 for(const[n,s]of Object.entries({see:'SEE',you:'YOU',again:'AGAIN',can:'CAN',ii:'I',no:'NO',se:'SÉ',si:'SI',te:'TE',vuelvo:'VUELVO',aver:'A VER',cierro:'CIERRO'}))txt(n,s,A);
 txt('veo','VEO',E);txt('tu','TU',{...E,rel:0,lw:5});txt('cara','CARA',E);
 txt('eyes','ey'+'e'.repeat(25),{f:'600 10px ArchivoI',px:190,var:'normal'});
 txt('get','get',{...I,g:60});for(const c of['k','i','s'])txt('K'+c,c,{...I,px:560,g:70});txt('kiss','kiss',{...I,px:300});
 txt('last','last',{...I,px:300,g:40});txt('for','for',{...I,px:300,g:40});txt('ever','eeeever',{...I,px:260,g:46,var:'normal'});
 txt('go','go',{...I,px:420,g:50});txt('to','to',{...I,px:420,g:50});txt('war','war',{f:'400 10px Abril',px:520,g:80});
 for(const[n,s,f]of[['laR','la ','900 10px Bodoni'],['laI','la ','900 10px BodoniI'],['okR','ok ','900 10px Bodoni'],['okI','ok ','900 10px BodoniI']]){txt(n,s.repeat(9).trim(),{f,px:170,esp:4});txt(n+'1',s.trim(),{f,px:300})}
 txt('LAS','LA'.repeat(9),{f:'900 10px Archivo',px:190,esp:-4,var:'normal'});txt('OKS','OK'.repeat(9),{f:'900 10px Archivo',px:190,esp:-4,var:'normal'});
 for(const s of['see','you','again'])txt('p_'+s,(s=='see'?'( ':'')+s+(s=='again'?' )':''),{f:'400 10px ArchivoI',px:110,var:'normal'});
 txt('marca','@ClaEdit1',{f:'800 10px ArchivoI',px:60,var:'normal',esp:1,g:12});
 [...'ClaEdıt1'].forEach((c,i)=>txt('L'+i,c,{f:'900 10px ArchivoI',px:420,var:'expanded'}));
 // sol con estrella y aro
 lien('sol',1024,1024,(x,w)=>{const c=w/2;let g=x.createRadialGradient(c,c,0,c,c,c);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.16,'rgba(255,255,255,.96)');g.addColorStop(.3,'rgba(235,250,255,.42)');g.addColorStop(.6,'rgba(190,235,255,.10)');g.addColorStop(1,'rgba(190,235,255,0)');x.fillStyle=g;x.fillRect(0,0,w,w);x.globalCompositeOperation='lighter';for(let i=0;i<8;i++){x.save();x.translate(c,c);x.rotate(i*TAU/8+.2);const l=i%2?c*.62:c*.95;g=x.createLinearGradient(0,0,l,0);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(1,'rgba(220,245,255,0)');x.fillStyle=g;x.beginPath();x.moveTo(0,-w*.055);x.quadraticCurveTo(l*.35,-w*.008,l,0);x.quadraticCurveTo(l*.35,w*.008,0,w*.055);x.fill();x.restore()}});
 lien('aro',1024,1024,(x,w)=>{const c=w/2;x.filter='blur(5px)';for(const[r,l,s]of[[.86,16,'rgba(190,240,255,.55)'],[.89,7,'rgba(255,190,235,.4)'],[.82,8,'rgba(170,255,225,.35)']]){x.strokeStyle=s;x.lineWidth=l;x.beginPath();x.arc(c,c,c*r,0,TAU);x.stroke()}});
 lien('disco',256,256,(x,w)=>{const c=w/2,g=x.createRadialGradient(c,c,0,c,c,c);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,w,w)});
 lien('puntos',720,720,(x,w)=>{x.fillStyle='#fff';for(let j=0;j<24;j++)for(let i=0;i<24;i++){const r=13*Math.pow((i+j)/46,1.3);x.beginPath();x.arc(i*30+15,j*30+15,r,0,TAU);x.fill()}});
}
/** abeja: s = largo del cuerpo; d = 1 mira a la derecha */
export function abeja(t,{x=0,y=0,z=0,s=300,rz=0,ry=0,d=1,op=1,vel=1,P,sombra=0,...o}={}){const I=Z.INF.abeja,Hh=s*I.h/I.w,B=M({x,y,z,rz,ry,sx:d}),N=P?mul(P,B):B;const pz=(n,r,ang,k=1)=>{const c=Z.INF[n],w=c.fw*s,h=c.fh*Hh;if(!r)return q(X[n],{P:N,x:(c.x+c.fw/2-.5)*s,y:(.5-c.y-c.fh/2)*Hh,w,h,op,...o});q(X[n],{P:N,x:(r[0]-.5)*s,y:(.5-r[1])*Hh,w,h,ax:(r[0]-c.x)/c.fw,ay:(r[1]-c.y)/c.fh,rz:ang,sy:k,op:op*.86,...o})};
 const f=TAU*31.7*t*vel,a=Math.sin(f),b=Math.sin(f+.5);if(sombra)q(X.disco,{x:x+sombra*.7,y:y-sombra,z:z-30,w:s*1.1,h:s*.7,sol:[0,0,0,1],op:.22*op});
 pz('ab_2',I.r2,-14+b*34,.86+.14*b);pz('ab_c');pz('ab_1',I.r1,-10+a*36,.86+.14*a)}
export const flor=(x,y,z,s,rz,o={})=>{if(s<2)return;const n=o.n||'girA',T=X[n];const k={x,y,z,w:s*T.w/1000,rz,...o};if(o.som)som(T,k,o.som,-o.som*1.3,o.som*1.1,.26);q(T,k)};
/** estudio blanco */
export function estudio(a=[.97,.97,.975],b=[.70,.70,.735]){pan(a,{col0:a,col1:b})}
export const cielo=(t,o={})=>{pan(null||[1,1,1],{col0:o.a||[.02,.36,.86],col1:o.b||[.50,.86,.99]})};
/** palabra armada letra por letra sobre una misma línea de base; f(i) → {dx,dy,s,rz,op} */
export function renglon(L,{x=0,y=0,z=0,s=1,aju=-6,f=()=>({}),col=NE,...o}){let W=0;L.forEach(n=>W+=X[n].av+aju);let c=-W/2;const pos=[];L.forEach((n,i)=>{const T=X[n],k={dx:0,dy:0,s:1,rz:0,op:1,...f(i)};const lx=x+(c-T.iz-T.mg+T.w/2)*s,ly=y+(T.asc+T.mg-T.h/2)*s;pos.push([x+(c+T.av/2)*s,y,T.asc*s]);if(k.op>0&&k.s>.01)q(T,{x:lx+k.dx,y:ly+k.dy,z,w:T.w*s*k.s,h:T.h*s*k.s*(k.sy||1),rz:k.rz,op:k.op,sol:[...(k.col||col),1],...o});c+=T.av+aju});return pos}
export const nube=(n,x,y,z,w,o={})=>q(X[n],{x,y,z,w,...o});
/** pared de texto con olas. filas alternas redonda/cursiva */
export function pared(a,b,{x=0,y0=900,n=17,alto=118,w=1180,t=0,op=1,col=BL,ver=1,amp=9,ax=0,sesgo=0,lat=0,esc=1,z=0,ry=0,P,...o}={}){for(let i=0;i<n;i++){const T=X[i%2?b:a],r=cl(ver*(1+.05*n)-i*.05);if(r<=0)continue;const p=lat*Math.exp(-(((i/n)-(1-lat))**2)*0);q(T,{x:x+(i%2?14:0)+Math.sin(t*1.7+i*.55)*8,y:y0-i*alto,z,w,h:alto*1.02,ax,op,sol:[...col,1],u:[0,0,r,1],onda:[amp,TAU/620,t*3.1+i*.6,0],skew:sesgo,ry,P,...o})}}
