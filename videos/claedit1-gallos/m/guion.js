import*as Z from'./motor.js';import{fuentes,letras}from'./base.js';
// línea de tiempo nueva: cada tramo usa sus escenas con el tiempo original de la canción (off, en pulsos)
const{B,BP}={B:Z.B,BP:Z.B(1)-Z.B(0)},pide=async m=>(await import(m)).default;
export const DUR=B(52)+3.73;window.DUR=DUR;
const D2=[...await pide('./respiro.js'),...await pide('./drop2.js')],TR=[[0,8,0,await pide('./intro.js')],[8,24,16,await pide('./drop1.js')],[24,32,-12,await pide('./calma.js')],[32,999,12,D2]];
window.Z=Z;Object.assign(Z.VN,{gal:72,hen:56,arm:77,ray:62,ra2:72,nub:120,can:112});Z.VX.can=1;
await fuentes();await Z.cargaNivel();const J=await(await fetch('tex/info.json')).json();await Z.carga(Object.keys(J));letras();
const marca=(t,e)=>{if(t<.17||t>40.6)return;const T=Z.X.marca,m=typeof e.mk=='function'?e.mk(t):e.mk||0,h=38,w=h*T.w/T.h,o={pant:1,x:0,y:e.my??-742,w,h,op:Math.min(1,(t-.17)*5)},c=m==1?[.22,.03,.05]:[1,.97,.9];Z.q(T.g,{...o,w:w*T.gk,h:h*T.gh,sol:m==1?[1,1,1,1]:[0,0,0,1],op:o.op*(m==1?.3:.6)});Z.q(T,{...o,sol:[...c,1],op:o.op*.9});if(e.cr){const C=Z.X.cred,h1=32;Z.q(C,{pant:1,x:0,y:-908,w:h1*C.w/C.h,h:h1,sol:[1,.95,.9,1],op:.8*o.op})}};
window.cuadro=async t0=>{const[,,of,ES]=TR.find(([a,b])=>t0>=(a?B(a):-1)-1e-6&&t0<B(b)-1e-6),t=t0+of*BP;Z.OFF.v=of*BP;const e=ES.find(e=>t>=e.a-1e-6&&t<e.b-1e-6)||ES[ES.length-1];for(const[n,f,v]of e.v||[])await Z.vprep(n,Math.max(0,Math.floor((typeof v=='function'?v(t):(t-e.a)*24*(v||1))+f)));const NS=e.n||8;Z.pinta(t,x=>e.d(Math.min(Math.max(x,e.a),e.b-1e-5)),e.p?e.p(t):{},x=>marca(x,e),NS,e.o||.85)};
window.listo=1;
