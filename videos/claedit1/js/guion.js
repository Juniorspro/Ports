import*as Z from'./motor.js';import{fuentes,letras}from'./base.js';import{A1}from'./acto1.js';
export const DUR=34;window.DUR=DUR;let ES=[...A1];for(const m of['./acto2.js','./acto3.js'])try{ES=ES.concat((await import(m)).default)}catch(e){console.log('falta',m,e.message)}
window.Z=Z;Object.assign(Z.VN,{abj:120,bar:106,pan:106,cam:105,nub:106,mar:150,bee:90});
await fuentes();await Z.cargaNivel();await Z.carga(['busto','busto2','beso','manoI','manoD','mano','girA','girB','girD','girE','girF','petalos','ab_c','ab_1','ab_2','col','hie3','hie4','hie6','hoja0','hoja1','ojo','n1','n2','n3','n4','n5','n6','n7','ata','cen','cam1','cam3','ros1']);letras();
const marca=(t,e)=>{if(t<.17||t>30.7)return;const T=Z.X.marca,m=typeof e.mk=='function'?e.mk(t):e.mk||0,h=42,w=h*T.w/T.h,o={pant:1,x:0,y:-735,w,h,op:Math.min(1,(t-.17)*5)},c=m==1?[.03,.03,.04]:m==2?[.93,1,.02]:[1,1,1];if(m==2)Z.q(null,{...o,w:w+56,h:66,red:33,col:[.02,.02,.025]});else Z.q(T.g,{...o,w:w*T.gk,h:h*T.gh,sol:m==1?[1,1,1,1]:[0,0,0,1],op:o.op*.62});Z.q(T,{...o,sol:[...c,1],op:o.op*.94})};
window.cuadro=async t=>{const e=ES.find(e=>t>=e.a-1e-6&&t<e.b-1e-6)||ES[ES.length-1];for(const[n,f,v]of e.v||[])await Z.vprep(n,Math.max(0,Math.floor((t-e.a)*30*(v||1))+f));const NS=e.n||10;Z.pinta(t,x=>e.d(Math.min(Math.max(x,e.a),e.b-1e-5)),e.p?e.p(t):{},x=>marca(x,e),NS,e.o)};
window.listo=1;
