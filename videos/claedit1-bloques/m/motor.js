// Motor de collage 3D. Todo sale de cuadro(t): mismo t, misma imagen. Unidades: píxeles de 1080×1920 en z=0, y hacia arriba.
export const W0=1080,H0=1920,D=1900;const Q=new URLSearchParams(location.search);export const K=+(Q.get('k')||1),W=Math.round(W0*K/2)*2,H=Math.round(H0*K/2)*2;export const NSf=+(Q.get('n')||0);
export const cv=document.getElementById('c');cv.width=W;cv.height=H;export const gl=cv.getContext('webgl2',{antialias:false,preserveDrawingBuffer:true,alpha:false});gl.getExtension('EXT_color_buffer_float');gl.getExtension('EXT_color_buffer_half_float');const AF=gl.getExtension('EXT_texture_filter_anisotropic');
export const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,k)=>a+(b-a)*k,ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},li=(a,b,x)=>cl((x-a)/(b-a)),TAU=6.2831853;
export const eo=(x,k=5)=>x<=0?0:1-Math.exp(-x*k),bk=(x,s=1.7)=>{x=cl(x);return 1+(s+1)*(x-1)**3+s*(x-1)**2},ei=(x,p=3)=>cl(x)**p,oq=(x,p=5)=>1-(1-cl(x))**p,io=(x,p=3)=>{x=cl(x);return x<.5?.5*(2*x)**p:1-.5*(2-2*x)**p};
/** resorte: 0→1 con rebote; f en Hz, a amortiguación */
export const re=(x,f=2.6,a=5.5)=>x<=0?0:1-Math.exp(-a*x)*(Math.cos(TAU*f*x)+a/(TAU*f)*Math.sin(TAU*f*x));
export const gol=(t,t0,k=9)=>t<t0?0:Math.exp(-(t-t0)*k);
export const rnd=s=>{let a=(s*2654435761)>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};export const az=(i,s=0)=>rnd(i*7919+s*104729+13)();
export const B0=0,BP=60/65,B=k=>B0+k*BP,nB=t=>(t-B0)/BP,pul=(t,k=8,cada=1)=>{const n=nB(t)/cada;return n<0?0:Math.exp(-(n-Math.floor(n))*cada*BP*k)};
// ---------- matrices (columna)
const I4=()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);export const mul=(a,b)=>{const o=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++)o[j*4+i]=a[i]*b[j*4]+a[4+i]*b[j*4+1]+a[8+i]*b[j*4+2]+a[12+i]*b[j*4+3];return o};
const G=.0174532925;export function M(o){const{x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,s=1}=o;const a=Math.cos(rx*G),b=Math.sin(rx*G),c=Math.cos(ry*G),d=Math.sin(ry*G),e=Math.cos(rz*G),f=Math.sin(rz*G);const X=sx*s,Y=sy*s;
 // R = Ry·Rx·Rz
 return new Float32Array([(c*e+d*b*f)*X,a*f*X,(-d*e+c*b*f)*X,0,(-c*f+d*b*e)*Y,a*e*Y,(d*f+c*b*e)*Y,0,d*a,-b,c*a,0,x,y,z,1])}
let VP=I4(),OR=I4();export let cam={};
export function camara(o={}){cam={x:0,y:0,z:0,rx:0,ry:0,rz:0,px:0,py:0,pz:0,zoom:1,...o};const n=20,f=30000,t=D/(H0/2)*cam.zoom;const P=new Float32Array([t*H0/W0,0,0,0,0,t,0,0,jx,jy,-(f+n)/(f-n),-1,0,0,-2*f*n/(f-n),0]);
 // la cámara gira alrededor de (px,py,pz) y mira desde D+z
 const R=M({rx:cam.rx,ry:cam.ry,rz:cam.rz}),T=(x,y,z)=>{const m=I4();m[12]=x;m[13]=y;m[14]=z;return m};VP=mul(P,mul(T(-cam.x,-cam.y,-(D+cam.z)),mul(R,T(-cam.px,-cam.py,-cam.pz))))}
let jx=0,jy=0;export function jitter(a,b){jx=a*2/W;jy=b*2/H;OR=new Float32Array([2/W0,0,0,0,0,2/H0,0,0,0,0,-.0001,0,-jx,-jy,0,1])}
/** punto del mundo → pantalla (px, centro 0,0) */
export const proy=(x,y,z)=>{const v=[0,1,3].map(i=>VP[i]*x+VP[4+i]*y+VP[8+i]*z+VP[12+i]);return[v[0]/v[2]*W0/2,v[1]/v[2]*H0/2]};
// ---------- programas
const cab='#version 300 es\nprecision highp float;precision highp int;\n';export function prog(v,f){const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,cab+s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i);u[a.name]={l:gl.getUniformLocation(p,a.name),t:a.type}}return{p,u}}
let NIV=[];export const cargaNivel=async()=>{NIV=await(await fetch('aud2/niv.json')).json()};export const OFF={v:0};export const nivel=t=>{const f=(t-OFF.v)*60,i=Math.floor(f);return mix(NIV[i]||0,NIV[i+1]||0,f-i)};
let act;export function usa(P,o){if(act!==P){gl.useProgram(P.p);act=P}let tu=0;for(const k in P.u){const d=P.u[k],v=o[k];if(v===undefined)continue;switch(d.t){case gl.SAMPLER_2D:gl.activeTexture(gl.TEXTURE0+tu);gl.bindTexture(gl.TEXTURE_2D,v);gl.uniform1i(d.l,tu++);break;case gl.FLOAT:gl.uniform1f(d.l,v);break;case gl.INT:gl.uniform1i(d.l,v);break;case gl.FLOAT_VEC2:gl.uniform2fv(d.l,v);break;case gl.FLOAT_VEC3:gl.uniform3fv(d.l,v);break;case gl.FLOAT_VEC4:gl.uniform4fv(d.l,v);break;case gl.FLOAT_MAT4:gl.uniformMatrix4fv(d.l,false,v);break}}}
const NX=44,NY=8,vg=[],ig=[];for(let j=0;j<=NY;j++)for(let i=0;i<=NX;i++)vg.push(i/NX,j/NY);for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const o=j*(NX+1)+i;ig.push(o,o+1,o+NX+1,o+1,o+NX+2,o+NX+1)}
const vao=gl.createVertexArray();gl.bindVertexArray(vao);const bf=(t,d)=>{const b=gl.createBuffer();gl.bindBuffer(t,b);gl.bufferData(t,d,gl.STATIC_DRAW)};bf(gl.ARRAY_BUFFER,new Float32Array(vg));gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);bf(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(ig));
const vsol=gl.createVertexArray();
const RU=`float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
`;
const PQ=prog(`layout(location=0) in vec2 g;uniform mat4 VPM,MM;uniform vec4 caja,uvr,onda,ala;uniform float cil,skew,eje;uniform vec3 ojo;out vec2 uv,lo;out float cara;
void main(){vec2 p=mix(caja.xy,caja.zw,g);uv=mix(uvr.xy,uvr.zw,vec2(g.x,1.-g.y));lo=p-caja.xy;float h=(p.y-caja.y)/(caja.w-caja.y);
 if(onda.x!=0.){if(eje<.5)p.y+=onda.x*sin(p.x*onda.y+onda.z);else p.x+=onda.x*pow(h,1.6)*(sin(onda.z+h*onda.y)+.35*sin(onda.z*1.9+h*onda.y*2.));}
 if(ala.x!=0.){float d=max(0.,abs(p.x-ala.y)-ala.z);float e=pow(d/ala.w,1.35);p.y+=ala.x*e;p.x-=sign(p.x-ala.y)*abs(ala.x)*e*.32;}
 p.x+=skew*p.y;vec3 P=vec3(p,0.),n=vec3(0,0,1);if(cil>0.){float a=p.x/cil;P=vec3(cil*sin(a),p.y,cil*cos(a));n=vec3(sin(a),0.,cos(a));}
 vec4 w=MM*vec4(P,1.);cara=dot(mat3(MM)*n,ojo-w.xyz);gl_Position=VPM*w;}`,
RU+`in vec2 uv,lo;in float cara;out vec4 o;uniform sampler2D T;uniform vec2 tpx,dim;uniform vec4 sol,circ,grad0,grad1,rim,rim2,esf,esf2;uniform vec2 rdir,pie;uniform vec3 tin;uniform float op,bl,gris,con,bri,ht,inv,red,suma,mitad,plano,Kk,lod,gam,filo;
void main(){if(mitad!=0.&&cara*mitad<0.)discard;vec4 t;
 if(plano>.5){t=vec4(1.);}
 else if(bl>0.){float l=max(0.,log2(bl*max(tpx.x,1e-6)/1.0)-1.2);t=textureLod(T,uv,l)*.16;for(int i=0;i<12;i++){float f=float(i),r=sqrt((f+.7)/12.),a=f*2.39996;vec2 d=vec2(cos(a),sin(a))*r*bl*tpx.y;t+=textureLod(T,uv+d*vec2(tpx.x/tpx.x,1.)*vec2(1.,dim.x/dim.y),l)*.07;}}
 else t=texture(T,uv,lod);
 float a=t.a;if(a<.002)discard;vec3 c=t.rgb/a;
 if(plano>.5)c=mix(grad1.rgb,grad0.rgb,clamp(lo.y/dim.y,0.,1.));
 float L=dot(c,vec3(.3,.56,.14));c=mix(c,vec3(L),gris);if(gam!=1.)c=pow(max(c,0.),vec3(gam));c=(c-.5)*con+.5+bri;
 if(ht>0.){float l=clamp(dot(c,vec3(.33)),0.,1.);vec2 q=gl_FragCoord.xy/Kk;q=mat2(.7071,.7071,-.7071,.7071)*q/9.;q=fract(q)-.5;float d=length(q)*1.42,r=sqrt(1.-l);c=mix(c,vec3(smoothstep(r-.13,r+.13,d))*mix(.75,1.,l)+.02,ht);}
 c=mix(c,1.-c,inv);c*=tin;if(pie.x>0.)c*=mix(1.,smoothstep(pie.y,0.,uv.y-(1.-pie.y)),pie.x);c=mix(c,sol.rgb,sol.a);
 if(esf.a>0.){vec2 e=uv*2.-1.;float r=clamp(dot(e,e),0.,1.),f=pow(r,3.2);vec2 n=e/max(length(e),1e-3),l=normalize(rdir);c*=mix(1.,.62+.38*sqrt(1.-r*.96),.7);c+=esf.rgb*esf.a*(f*pow(clamp(dot(n,l)*.6+.4,0.,1.),1.6)+.10*pow(clamp(dot(e,l)+.35,0.,1.),2.))*(.5+L)+esf2.rgb*esf2.a*f*pow(clamp(dot(n,-l)*.6+.4,0.,1.),2.)*(.5+L);}
 if(rim.a>0.||rim2.a>0.){vec2 e=1./vec2(textureSize(T,0));vec2 r=rdir;float b=texture(T,uv+r*.35,.5).a*.5+texture(T,uv+r,1.2).a*.5;float f=smoothstep(.1,.95,a-b);c+=rim.rgb*rim.a*f*(.55+.9*L);if(rim2.a>0.){float b2=texture(T,uv-r*.35,.5).a*.5+texture(T,uv-r,1.2).a*.5;c+=rim2.rgb*rim2.a*smoothstep(.1,.95,a-b2)*(.55+.9*L);}}
 if(red>0.){vec2 q=abs(lo-dim*.5)-dim*.5+red;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-red;a*=1.-smoothstep(-1.2,1.2,d);c+=filo*smoothstep(-7.,-1.,d);}
 if(circ.z!=0.){float d=length(gl_FragCoord.xy/Kk-circ.xy)-abs(circ.z);a*=circ.z>0.?1.-smoothstep(-circ.w,circ.w,d):smoothstep(-circ.w,circ.w,d);}
 a*=op;o=vec4(max(c,0.)*a,a*(1.-suma));}`);
const B0m=I4();const nul={VPM:VP,MM:B0m,caja:[0,0,1,1],uvr:[0,0,1,1],onda:[0,0,0,0],ala:[0,0,0,1],rim:[0,0,0,0],rim2:[0,0,0,0],esf:[0,0,0,0],esf2:[0,0,0,0],rdir:[.02,-.02],pie:[0,.5],cil:0,skew:0,eje:0,ojo:[0,0,0],tpx:[1,1],dim:[1,1],sol:[0,0,0,0],circ:[0,0,0,1],grad0:[1,1,1,1],grad1:[1,1,1,1],tin:[1,1,1],op:1,bl:0,gris:0,con:1,bri:0,ht:0,inv:0,red:0,suma:0,mitad:0,plano:0,Kk:K,lod:-.35,gam:1,filo:0};
let circG=null;export const recCirc=c=>{circG=c};// recorte circular global [x,y,r,suave] en pantalla (centro 0,0)
/** dibuja una capa. tx: textura {t,w,h} o null (color liso). w|h: tamaño en mundo */
export function q(tx,o={}){if(tx&&o.bl>0){const w=o.w??o.h*tx.w/tx.h,h=o.h??w*tx.h/tx.w,F=1+2*SM,r=Math.max(1,Math.round(o.bl/w*1800)),S=(tx.b||={})[r]||=sombra(tx,r/1800,1);const{bl,ax=.5,ay=.5,...z}=o;return q(S,{...z,w:w*F,h:h*F,ax:(ax+SM)/F,ay:(ay+SM)/F})}let w=o.w,h=o.h;if(tx){const r=tx.w/tx.h;if(w==null&&h==null){w=tx.w;h=tx.h}else if(w==null)w=h*r;else if(h==null)h=w/r}
 if((o.op??1)<=.003)return;const ax=o.ax??.5,ay=o.ay??.5,ex=o.bl>0&&!o.u?o.bl*1.25:0,u=o.u||[-ex/w,-ex/h,1+ex/w,1+ex/h];let m=M(o);if(o.P)m=mul(o.P,m);const x0=-ax*w,y0=-(1-ay)*h,Wc=w*(u[2]-u[0]),Hc=h*(u[3]-u[1]);const X0=x0+w*u[0],Y1=y0+h*(1-u[1]);
 const c=o.circ||circG;const U={...nul,VPM:o.pant?OR:VP,MM:m,caja:[X0,Y1-Hc,X0+Wc,Y1],uvr:u,T:tx?tx.t:bl1.t,plano:tx?0:1,dim:[Wc,Hc],op:o.op??1};
 if(!tx){const g=o.col||[1,1,1];U.grad0=[...(o.col0||g),1];U.grad1=[...(o.col1||g),1]}
 for(const k of['cil','skew','eje','onda','gris','con','bri','ht','inv','red','suma','mitad','tin','sol','gam','filo','lod','ala','rim','rim2','esf','esf2','rdir','pie'])if(o[k]!==undefined)U[k]=o[k];
 if(o.bl>0&&tx){U.bl=o.bl;U.tpx=[tx.w/w,1/w]}if(U.cil||U.mitad){const R=M({rx:cam.rx,ry:cam.ry,rz:cam.rz}),v=[cam.x,cam.y,D+cam.z];U.ojo=[R[0]*v[0]+R[1]*v[1]+R[2]*v[2]+cam.px,R[4]*v[0]+R[5]*v[1]+R[6]*v[2]+cam.py,R[8]*v[0]+R[9]*v[1]+R[10]*v[2]+cam.pz]}
 if(c)U.circ=[c[0]+W0/2,c[1]+H0/2,c[2],c[3]||1];usa(PQ,U);gl.bindVertexArray(vao);gl.drawElements(gl.TRIANGLES,ig.length,gl.UNSIGNED_SHORT,0)}
/** sombra suave de una capa */
export const som=(tx,o,dx=30,dy=-40,bl=40,op=.3)=>{const S=tx.s||=sombra(tx),w=o.w??o.h*tx.w/tx.h,h=o.h??w*tx.h/tx.w,F=1+2*SM;const{ht,filo,u,ax=.5,ay=.5,...r}=o;q(S,{...r,x:(o.x||0)+dx,y:(o.y||0)+dy,z:(o.z||0)-20,w:w*F,h:h*F,ax:(ax+SM)/F,ay:(ay+SM)/F,u:u?[(u[0]+SM)/F,0,(u[2]+SM)/F,1]:undefined,op:op*(o.op??1),sol:[.02,.02,.05,1],inv:0,gris:0,con:1,bri:0,gam:1})};
const SM=.12;function sombra(tx,r=0,col=0){const w=col?640:192,h=Math.max(8,Math.min(col?1300:400,Math.round(w*tx.h/tx.w))),mk=()=>{const o=bla(w,h);return o};const A=mk(),B2=mk();gl.disable(gl.BLEND);const sc=gl.isEnabled(gl.SCISSOR_TEST);if(sc)gl.disable(gl.SCISSOR_TEST);
 a(A);usa(PS,{T:tx.t,m:SM,col});fl();const e=col?Math.max(.12,r*w/3.2/1.24):1;for(let i=0;i<2;i++){a(B2);usa(PB4,{T:A.t,d:[e/w,0]});fl();a(A);usa(PB4,{T:B2.t,d:[0,e/h]});fl()}
 a(FA);gl.enable(gl.BLEND);if(sc)gl.enable(gl.SCISSOR_TEST);return{t:A.t,w,h}}
export const pan=(c,o={})=>q(null,{pant:1,w:W0+8,h:H0+8,col:c,...o});
export function franja(x,y,w,h,f){gl.enable(gl.SCISSOR_TEST);gl.scissor(Math.round((x+W0/2)*K),Math.round((y+H0/2)*K),Math.max(0,Math.round(w*K)),Math.max(0,Math.round(h*K)));f();gl.disable(gl.SCISSOR_TEST)}
// ---------- texturas
export function deImg(b,pre=true,esp=false){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,pre);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,b);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.generateMipmap(gl.TEXTURE_2D);for(const[a,c]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,esp?gl.MIRRORED_REPEAT:gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,esp?gl.MIRRORED_REPEAT:gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,c);if(AF)gl.texParameterf(gl.TEXTURE_2D,AF.TEXTURE_MAX_ANISOTROPY_EXT,4);return{t,w:b.width,h:b.height}}
const bl1=(()=>{const c=new OffscreenCanvas(2,2),x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,2,2);return deImg(c)})();
export const X={};export async function img(n,u){const b=await createImageBitmap(await(await fetch(u)).blob(),{premultiplyAlpha:'premultiply',colorSpaceConversion:'none'});const p=X[n];X[n]={...deImg(b,/png$/.test(u)),...(INF[n]?{i:INF[n]}:{})};b.close();return X[n]}
export let INF={};export async function carga(L){INF=await(await fetch('tex/info.json')).json();await Promise.all(L.map(n=>img(n,`tex/${n}.${INF[n].jpg?'jpg':'png'}`)))}
/** lienzo propio → textura */
export function lien(n,w,h,f){const c=new OffscreenCanvas(w,h),x=c.getContext('2d');f(x,w,h);return X[n]=deImg(c)}
/** texto blanco sobre transparente. w,h incluyen margen; m = margen. g: halo aparte en n+'_g' */
export function txt(n,s,{f='900 200px Archivo',px=200,esp=0,lw=0,rel=1,g=0,var:va,gr:dg,abre=0}={}){const c0=new OffscreenCanvas(8,8).getContext('2d'),fu=f.replace(/\d+px/,px+'px');const pon=x=>{x.font=fu;x.letterSpacing=esp+'px';if(va)x.fontStretch=va;x.textBaseline='alphabetic'};pon(c0);const m=c0.measureText(s),mg=Math.ceil(px*.06+lw+4),w=Math.ceil(m.actualBoundingBoxLeft+m.actualBoundingBoxRight+2*mg),h=Math.ceil(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent+2*mg);
 const dib=x=>{pon(x);x.lineJoin='round';const X0=mg+m.actualBoundingBoxLeft,Y0=mg+m.actualBoundingBoxAscent;if(rel){x.fillStyle='#fff';if(dg){const G=x.createLinearGradient(0,mg,0,h-mg);dg.forEach((c,i)=>G.addColorStop(i/(dg.length-1),c));x.fillStyle=G}x.fillText(s,X0,Y0)}if(lw){x.lineWidth=lw;x.strokeStyle='#fff';x.strokeText(s,X0,Y0)}if(abre)[...s].forEach((c,i)=>{if(c!='C')return;const a=x.measureText(s.slice(0,i)).width,b=x.measureText(s.slice(0,i+1)).width-esp,H=x.measureText('C').actualBoundingBoxAscent;x.clearRect(X0+a+(b-a)*.52,Y0-H*.70,(b-a)*.48,H*.40)})};
 lien(n,w,h,dib);if(g){const p=g*3,k=.5;const T=lien(n+'_g',Math.ceil((w+2*p)*k),Math.ceil((h+2*p)*k),x=>{x.scale(k,k);x.translate(p,p);x.filter=`blur(${g*k}px)`;dib(x);x.filter=`blur(${g*.35*k}px)`;x.globalAlpha=.8;dib(x)});X[n].g=T;X[n].gk=(w+2*p)/w;X[n].gh=(h+2*p)/h}Object.assign(X[n],{mg,asc:m.actualBoundingBoxAscent,iz:m.actualBoundingBoxLeft,av:m.width});return X[n]}
/** texto con neón: halo sumado + letra */
export function neon(tx,o,c,f=1){const w=o.w??(o.h*tx.w/tx.h);q(tx.g,{...o,w:w*tx.gk,h:(o.h??w*tx.h/tx.w)*tx.gh,suma:1,sol:[...c,1],op:(o.op??1)*.85*f});q(tx,{...o,sol:[...c.map(v=>mix(v,1,.12)*1.06),1]})}
// ---------- video en cuadros
const VC={};export const VN={},VX={};export async function vprep(n,i){const T=VN[n];i=((i%(2*T-2))+(2*T-2))%(2*T-2);if(i>=T)i=2*T-2-i;const e=VC[n];if(e&&e.i===i)return;if(e)gl.deleteTexture(e.x.t);const b=await createImageBitmap(await(await fetch(VX[n]?`mat/${n}/${String(i).padStart(3,'0')}.webp`:`vf/${n}/${String(i+1).padStart(3,'0')}.jpg`)).blob(),{premultiplyAlpha:VX[n]?'premultiply':'none',colorSpaceConversion:'none'});VC[n]={i,x:deImg(b,!!VX[n])};b.close()}export const vid=n=>VC[n].x;
// ---------- blancos y posproceso
const bla=(w,h)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA16F,w,h);for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return{t,f,w,h}};
const FA=bla(W,H),FB=bla(W,H),G1=bla(Math.ceil(W/4),Math.ceil(H/4)),G2=bla(G1.w,G1.h);const a=o=>{gl.bindFramebuffer(gl.FRAMEBUFFER,o?o.f:null);gl.viewport(0,0,o?o.w:W,o?o.h:H)};
const VF=`out vec2 uv;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);uv=p*.5+.5;gl_Position=vec4(p,0,1);}`;
const PC=prog(VF,`in vec2 uv;out vec4 o;uniform sampler2D T;uniform float k;void main(){o=vec4(texture(T,uv).rgb*k,1.);}`),
PB=prog(VF,`in vec2 uv;out vec4 o;uniform sampler2D T;uniform vec2 d;uniform float um;void main(){vec3 s=vec3(0);float w=0.;for(int i=-8;i<=8;i++){float g=exp(-float(i*i)/26.);vec3 c=texture(T,uv+d*float(i)).rgb;if(um>0.)c=max(c-um,0.)*1.25;s+=min(c,vec3(3.))*g;w+=g;}o=vec4(s/w,1.);}`),
PS=prog(VF,`in vec2 uv;out vec4 o;uniform sampler2D T;uniform float m,col;void main(){vec2 p=(uv*(1.+2.*m)-m);float i=step(0.,p.x)*step(p.x,1.)*step(0.,p.y)*step(p.y,1.);o=col>.5?texture(T,p,.5)*i:vec4(texture(T,p,1.5).a*i);}`),
PB4=prog(VF,`in vec2 uv;out vec4 o;uniform sampler2D T;uniform vec2 d;void main(){vec4 s=vec4(0);float w=0.;for(int i=-7;i<=7;i++){float g=exp(-float(i*i)/18.);s+=texture(T,uv+d*float(i))*g;w+=g;}o=s/w;}`),
PP=prog(VF,RU+`in vec2 uv;out vec4 o;uniform sampler2D T,G;uniform vec4 ray;uniform vec3 som,luz,rac;uniform float ab,zb,gr,vi,crt,blo,par,inv,des,ti,con,Kk,tem;uniform vec4 fl;uniform vec3 tn;uniform vec2 zc,res;
vec3 tom(vec2 p){if(zb>0.){vec3 s=vec3(0);float j=h2(gl_FragCoord.xy+ti);for(int i=0;i<12;i++){float f=(float(i)+j)/12.;s+=texture(T,mix(p,zc,zb*f)).rgb;}return s/12.;}return texture(T,p).rgb;}
void main(){vec2 p=uv;float bo=1.;if(crt>0.){vec2 c=p*2.-1.;c*=1.+crt*vec2(.055,.03)*dot(c,c)*vec2(1.,1.);c*=1.+crt*.012;p=c*.5+.5;vec2 e=abs(c);vec2 q=e-vec2(.925,.922);float d=length(max(q,0.))-.07;bo=1.-smoothstep(-.004,.006,d*crt+(crt-1.)*.1);}
 vec3 c;vec2 r=(p-.5);float k=ab*dot(r,r)*4.+ab*.25;if(ab>0.){c=vec3(tom(p+r*k).r,tom(p).g,tom(p-r*k).b);}else c=tom(p);
 c+=texture(G,p).rgb*blo;if(ray.z>0.){vec3 s=vec3(0);float j=h2(gl_FragCoord.xy+ti),w=1.;for(int i=0;i<22;i++){vec2 u=mix(p,ray.xy,(float(i)+j)/22.*ray.w);s+=texture(G,u).rgb*w;w*=.955;}c+=s/14.*ray.z*rac;}if(crt>0.){c*=1.+crt*.09*sin(gl_FragCoord.y/Kk*2.1);}c*=bo;
 c=mix(vec3(dot(c,vec3(.3,.56,.14))),c,1.-des);c=(c-.5)*con+.5;c*=tn;{float l=clamp(dot(c,vec3(.3,.56,.14)),0.,1.);c+=som*(1.-l)*(1.-l)*(1.-l)+luz*l*l;}
 c=mix(c,1.-c,inv);c*=1.-vi*smoothstep(.35,1.05,length(r*vec2(1.,1.25))*1.25);c=c*(1.+fl.a*fl.a*3.2+fl.a*.6)+fl.rgb*(fl.a*.10+fl.a*fl.a*.62);
 if(par>0.){float x=uv.x*2.-1.;float ab1=1.-par;float m=ab1*(.62-.30*x*x)+.9*pow(ab1,7.)-.02*step(.999,par);float y=abs(uv.y-.5-.04*(1.-par));float s=.004+.03*(1.-par);c*=1.-smoothstep(m-s,m+s,y);}
 c+=(h2(gl_FragCoord.xy+fract(ti)*917.)-.5)*gr*(.6+.8*(1.-abs(dot(c,vec3(.33))*2.-1.)));o=vec4(c,1.);}`);
export const fl=()=>{gl.bindVertexArray(vsol);gl.drawArrays(gl.TRIANGLES,0,3)};
export let P0={};export const post={ab:.004,zb:0,gr:.055,vi:.22,crt:0,blo:.18,par:0,inv:0,des:0,con:1,fl:[0,0,0,0],tn:[1,1,1],zc:[.5,.5],ray:[.5,.5,0,.9],rac:[1,.72,.4],som:[0,0,0],luz:[0,0,0]};
/** un cuadro: esc(t) dibuja; pp(t) devuelve ajustes finales; encima() dibuja la marca */
export let TC=0;export function pinta(t,esc,pp,encima,NS,obt=.55){TC=t+1e-4;NS=NSf||NS;const R=rnd(Math.round(t*600)+7);a(FB);gl.clearColor(0,0,0,1);gl.disable(gl.BLEND);gl.clear(gl.COLOR_BUFFER_BIT);
 for(let i=0;i<NS;i++){const ts=t+((i+.5)/NS-.5)*obt/60;a(FA);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);jitter(((i*.618034)%1)-.5,((i+.5)/NS)-.5);camara();recCirc(null);esc(ts,i);a(FB);gl.blendFunc(gl.ONE,gl.ONE);usa(PC,{T:FA.t,k:1/NS});fl()}
 gl.disable(gl.BLEND);const o={...post,...pp};a(G2);usa(PB,{T:FB.t,d:[1/G1.w,0],um:.62});fl();a(G1);usa(PB,{T:G2.t,d:[0,1/G1.h],um:0});fl();a(G2);usa(PB,{T:G1.t,d:[2.2/G1.w,0],um:0});fl();a(G1);usa(PB,{T:G2.t,d:[0,2.2/G1.h],um:0});fl();
 a(null);usa(PP,{...o,T:FB.t,G:G1.t,ti:(t*61.7)%91,tem:t,Kk:K,res:[W,H]});fl();
 if(encima){gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);jitter(0,0);encima(t);gl.disable(gl.BLEND)}gl.finish()}
