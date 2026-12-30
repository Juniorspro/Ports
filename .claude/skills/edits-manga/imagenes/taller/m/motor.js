// Motor 2.5D para edits de manga. Todo sale de cuadro(t): mismo t, misma imagen.
export const W0=720,H0=900;
const q=new URLSearchParams(typeof location!=='undefined'?location.search:'');export const K=+(q.get('k')||1),W=Math.round(W0*K),H=Math.round(H0*K);export let NS=+(q.get('n')||0)||14;
export const cv=document.getElementById('c');cv.width=W;cv.height=H;
export const gl=cv.getContext('webgl2',{antialias:false,preserveDrawingBuffer:true,premultipliedAlpha:false});gl.getExtension('EXT_color_buffer_float');gl.getExtension('OES_texture_float_linear');
export const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,k)=>a+(b-a)*k,ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},eo=(x,k=5)=>1-Math.exp(-Math.max(0,x)*k);
export const rnd=s=>{let a=s>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
// ---------- matrices
const mul=(a,b)=>{const o=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let k=0;k<4;k++)o[j*4+i]+=a[k*4+i]*b[j*4+k];return o};
const nor=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)},cru=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],res=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
export function camara(p,m,rol,fov,jx=0,jy=0,lx=0,ly=0){const n=.05,f=400,t=1/Math.tan(fov*Math.PI/360),a=W/H;let z=nor(res(p,m)),x=nor(cru([0,1,0],z)),y=cru(z,x);const e=p.map((v,i)=>v+x[i]*lx+y[i]*ly);z=nor(res(e,m));x=nor(cru([0,1,0],z));y=cru(z,x);const c=Math.cos(rol),s=Math.sin(rol),X=x.map((v,i)=>v*c+y[i]*s),Y=y.map((v,i)=>v*c-x[i]*s);
 const V=new Float32Array([X[0],Y[0],z[0],0,X[1],Y[1],z[1],0,X[2],Y[2],z[2],0,-dot(X,e),-dot(Y,e),-dot(z,e),1]),P=new Float32Array([t/a,0,0,0,0,t,0,0,jx,jy,-(f+n)/(f-n),-1,0,0,-2*f*n/(f-n),0]);return{VP:mul(P,V),e,X,Y,Z:z}}
// ---------- programas
const cab='#version 300 es\nprecision highp float;precision highp int;\n';
export const RUI=`float h1(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}
`;
export function prog(v,f){const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,cab+s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(h)+'\n'+s.split('\n').slice(0,60).join('\n'));gl.attachShader(p,h)}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
 const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i),k=a.name.replace('[0]','');u[k]={l:gl.getUniformLocation(p,a.name),t:a.type}}return{p,u}}
let act;export function usa(P,o={}){if(act!==P){gl.useProgram(P.p);act=P}let tu=0;for(const k in o){const d=P.u[k];if(!d)continue;const v=o[k];if(d.t===gl.SAMPLER_2D){P.tu??={};const s=P.tu[k]??=Object.keys(P.tu).length;gl.activeTexture(gl.TEXTURE0+s);gl.bindTexture(gl.TEXTURE_2D,v);gl.uniform1i(d.l,s)}else if(d.t===gl.FLOAT)gl.uniform1f(d.l,v);else if(d.t===gl.FLOAT_VEC2)gl.uniform2fv(d.l,v);else if(d.t===gl.FLOAT_VEC3)gl.uniform3fv(d.l,v);else if(d.t===gl.FLOAT_VEC4)gl.uniform4fv(d.l,v);else if(d.t===gl.FLOAT_MAT4)gl.uniformMatrix4fv(d.l,false,v);else gl.uniform1i(d.l,v)}}
export function blanco(w,h,fmt=gl.RGBA16F){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,fmt,w,h);for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return{t,f,w,h}}
export const a=o=>{gl.bindFramebuffer(gl.FRAMEBUFFER,o?o.f:null);gl.viewport(0,0,o?o.w:W,o?o.h:H)};
export async function textura(url,rep){const b=await createImageBitmap(await(await fetch(url)).blob(),{premultiplyAlpha:'none',colorSpaceConversion:'none'});return deImagen(b,rep)}
export function deImagen(b,rep){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,b);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);const w=rep?gl.MIRRORED_REPEAT:gl.CLAMP_TO_EDGE;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,w);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,w);t.w=b.width;t.h=b.height;return t}
// ---------- geometría
const GN=26,vg=[],ig=[];for(let j=0;j<=GN;j++)for(let i=0;i<=GN;i++)vg.push(i/GN,j/GN);for(let j=0;j<GN;j++)for(let i=0;i<GN;i++){const o=j*(GN+1)+i;ig.push(o,o+1,o+GN+1,o+1,o+GN+2,o+GN+1)}
const buf=(t,d)=>{const b=gl.createBuffer();gl.bindBuffer(t,b);gl.bufferData(t,d,gl.STATIC_DRAW);return b};
export const vaoG=gl.createVertexArray();gl.bindVertexArray(vaoG);buf(gl.ARRAY_BUFFER,new Float32Array(vg));gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);buf(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(ig));const NI=ig.length;
export const vaoV=gl.createVertexArray();
const vC=`layout(location=0) in vec2 g;`;
// ---- figura: malla por capa, con pivote, onda (pelo), inclinación y profundidad
const pF=prog(vC+`uniform mat4 VP;uniform vec4 caja;uniform vec2 dim,piv;uniform vec3 pos;uniform float alto,vol,giro,rot,esc,zp,onda,fo,to,lado,incl,resp,zc,sep;out vec2 uv;out vec2 fu;out float vy;
void main(){vec2 p=caja.xy+g*caja.zw;float L=max(dim.x,dim.y);vec2 d=p-piv;float r=length(d)/L,w=smoothstep(.02,.24,r);
 float an=atan(d.y,d.x);float o=onda*(sin(to*6.283*fo-r*11.+an*1.7)+.45*sin(to*6.283*fo*1.73-r*19.+an*4.1))*smoothstep(.05,.34,r);
 float A=(rot*w+o)*.0174533;float c=cos(A),s=sin(A);d=mat2(c,s,-s,c)*d*mix(1.,esc,w);d.y-=onda*.0016*L*sin(to*6.283*fo*.8+an*3.)*w;p=piv+d;
 float k=1.-p.y/dim.y;p.x+=incl*k*k*dim.x*.5+sin(to*2.1)*.004*L*k*k;p.y-=resp*L*k*k;
 vec2 m=vec2((p.x-dim.x*.5)*vol,dim.y*.5-p.y)/dim.y*alto;float cg=cos(giro),sg=sin(giro);m=mat2(cg,sg,-sg,cg)*m;
 vec3 P=pos+vec3(m.x,m.y,zc*sep+w*zp);uv=g;fu=(caja.xy+g*caja.zw)/dim;vy=m.y/alto+.5;gl_Position=VP*vec4(P,1.);}`,
RUI+`in vec2 uv;in vec2 fu;in float vy;out vec4 o;uniform sampler2D T;uniform vec2 px;uniform vec3 borde,borde2,sombra,luz,peloC,bajoC;uniform vec2 dirL,dirL2;uniform float neg,fuerza,al,ancho,brillo,fondo,pieY,pelN,tn,ropaK,pielK;
void main(){vec4 t=texture(T,uv);if(t.a<.004)discard;float T0=t.r,cla=t.b;float w=ancho*(.55+.9*vn(fu*vec2(9.,13.)+3.));
 float s1=texture(T,uv+dirL*px*w).g,s2=texture(T,uv+dirL2*px*w*.8).g,s3=texture(T,uv+dirL*px*w*.33).g;
 float e=(1.-s1),e2=(1.-s2),fi=(1.-s3);float ge=1.-.25*(texture(T,uv+vec2(px.x,0)*w*.4).g+texture(T,uv-vec2(px.x,0)*w*.4).g+texture(T,uv+vec2(0,px.y)*w*.4).g+texture(T,uv-vec2(0,px.y)*w*.4).g);
 float ropa=1.-smoothstep(.0,.35,cla),pel=smoothstep(.7,.95,cla);T0*=mix(1.,ropaK,ropa)*mix(1.,pielK,smoothstep(.3,.5,cla)*(1.-pel));
 float N=mix(T0,1.-smoothstep(.05,1.,T0)*.93,neg);N=mix(N,pow(N,1.25)*1.02,.6);vec3 col=mix(sombra,luz,smoothstep(0.,1.,N))*mix(1.,.0,0.);col=mix(sombra*.8,luz,N);
 col+=peloC*pel*mix(N*N,1.,.12)*(1.-neg*.6);
 float ab=smoothstep(.62,.05,vy);col=mix(col,col*bajoC,ab*.75*(1.-neg*.5));
 col*=mix(1.,smoothstep(pieY-.02,pieY+.42,vy)*.9+.1,1.-neg*.7);
 col*=brillo;
 vec3 R=borde*(smoothstep(.12,.8,e)*.75+smoothstep(.1,.7,fi)*1.5)+borde2*smoothstep(.15,.85,e2)+mix(borde,vec3(1.),.35)*smoothstep(.12,.7,ge)*.5;
 R*=fuerza*(.55+.7*vn(fu*vec2(21.,17.)+9.))*mix(1.,.12,neg);R*=smoothstep(pieY-.1,pieY+.25,vy)*.85+.15;
 col=col*(1.-.6*clamp(max(max(R.r,R.g),R.b),0.,1.))+R;col=mix(col,vec3(.004,.012,.017),fondo);
 o=vec4(col*t.a*al,t.a*al);}`);
export const FIG={};export async function figura(n,b='capas'){if(FIG[n])return;const I=await(await fetch(`${b}/${n}/info.json`)).json();I.t={};await Promise.all(I.capas.map(async c=>{I.t[c.n]=await textura(`${b}/${n}/${c.n}.png`)}));FIG[n]=I}
/** dibuja una figura. o:{x,y,z,alto,giro,vol,incl,resp,onda,fo,an:{capa:{r,s,z,o}},rim,...} */
export function pintaF(VP,n,o,t){const I=FIG[n];gl.bindVertexArray(vaoG);const k=o.alto/I.h,neg=o.neg||0;
 const com={VP,dim:[I.w,I.h],pos:[o.x,o.y+o.alto/2,o.z],alto:o.alto,vol:o.vol||1,giro:(o.giro||0)*.0174533,incl:(o.incl||0)*(o.vol||1),resp:o.resp||0,to:t+(o.fase||0),neg,fuerza:o.fuerza??1,al:o.al??1,ancho:o.ancho||9,brillo:o.brillo??1,fondo:o.fondo||0,pieY:o.pieY??.0,sep:o.sep??.05,
  borde:o.rim||[.6,1.1,1.4],borde2:o.rim2||[.18,.35,.45],sombra:neg?[.05,.075,.17]:(o.sombra||[.004,.012,.018]),luz:neg?(o.luzN||[1.02,1.22,1.42]):(o.luz||[.62,.72,.78]),peloC:o.pelo||[.10,.16,.2],bajoC:o.bajo||[.78,.66,.86],ropaK:o.ropa??.8,pielK:o.piel??1};
 const dl=o.luzD||[.5,-.86],d2=o.luzD2||[-.9,.1];let zc=0;
 for(const c of I.capas){const A=(o.an||{})[c.n]||{},ti=I.t[c.n],vol=o.vol||1;const osc=(A.o||0)*Math.sin((t+(A.f||0))*6.283*(A.h||1.6))+(A.o||0)*.35*Math.sin((t+1.7)*6.283*(A.h||1.6)*2.3);const atras=/atras|cola/.test(c.n);
  usa(pF,{...com,T:ti,caja:[c.x,c.y,c.w,c.h],piv:c.piv,px:[1/c.w*(I.w>I.h?1:1),1/c.h],dirL:[dl[0]*vol,dl[1]],dirL2:[d2[0]*vol,d2[1]],rot:(A.r||0)+osc,esc:A.s??1,zp:A.z||0,onda:(A.w??(c.n==='pelo'?(o.onda??2.6):c.n==='cinta'?6:c.n==='cola'?5:0)),fo:A.h2||o.fo||1.5,zc:atras?-1:zc});gl.drawElements(gl.TRIANGLES,NI,gl.UNSIGNED_SHORT,0);if(!atras)zc++}}
// ---- tarjetas (nubes, cielo) con corriente
const pC=prog(vC+`uniform mat4 VP;uniform vec3 pos;uniform vec2 tam;uniform float giro,vol,comba;out vec2 uv;void main(){vec2 m=(g-.5)*tam*vec2(1.,-1.);float c=cos(giro),s=sin(giro);m=mat2(c,s,-s,c)*m;uv=vec2(vol<0.?1.-g.x:g.x,g.y);gl_Position=VP*vec4(pos+vec3(m,comba*pow(abs(g.x-.5)*2.,2.)),1.);}`,
RUI+`in vec2 uv;out vec4 o;uniform sampler2D T;uniform vec3 osc,clar,acento;uniform float t,flujo,al,gam,tope,esca,semi,acY,det;uniform vec2 vel,uvS,uvO;
void main(){vec2 p=uv*uvS+uvO;vec2 q=uv*esca+semi;vec2 n=vec2(fbm(q+vec2(t*.31,-t*.22)),fbm(q*1.13+vec2(7.3-t*.27,t*.35)))-.5;vec2 n2=vec2(vn(q*4.+t*.9),vn(q*4.+31.-t*.8))-.5;
 vec4 a=texture(T,p+n*flujo+n2*flujo*det+vel*t);float v=pow(a.r,gam);vec3 c=mix(osc,clar,v);float f=smoothstep(.35,.9,fbm(uv*vec2(3.,2.)+semi*3.));c=mix(c,c*acento+acento*.03,f*smoothstep(acY-.3,acY+.3,uv.y));
 float A=a.a*al;if(tope>0.)A*=1.-smoothstep(1.-tope,1.,uv.y);o=vec4(c*A,A);}`);
export function tarjeta(VP,tx,o,t){gl.bindVertexArray(vaoG);usa(pC,{VP,T:tx,pos:o.p,tam:o.t,giro:o.g||0,vol:o.v||1,comba:o.c||0,osc:o.osc||[.01,.02,.03],clar:o.cl||[.8,.9,1],acento:o.ac||[1,1,1],acY:o.acY??2,t,flujo:o.f??.02,al:o.a??1,gam:o.gam||1,tope:o.tope||0,esca:o.e||3,semi:o.s||0,vel:o.vel||[0,0],uvS:o.uvS||[1,1],uvO:o.uvO||[0,0],det:o.det??.35});gl.drawElements(gl.TRIANGLES,NI,gl.UNSIGNED_SHORT,0)}
// ---- pasto: hojas instanciadas, de lejos a cerca
const SG=6,vh=[];for(let i=0;i<=SG;i++){const y=i/SG;vh.push(-1,y,1,y)}
const pP=prog(`layout(location=0) in vec2 g;layout(location=1) in vec4 A;layout(location=2) in vec4 B;uniform mat4 VP;uniform float t,viento,alt;uniform vec3 rafaga;out float v,cx,lu,z;out vec3 wp;
void main(){float y=g.y,an=B.y*pow(1.-y,.75)*(1.-.15*y);float w=sin(t*2.3+A.x*1.3+A.y*.9+B.z)*.5+sin(t*4.1+A.x*2.7+B.z*2.)*.22;float d=(B.x+w*viento+rafaga.x*exp(-pow((A.x-rafaga.y)/rafaga.z,2.)))*y*y;float h=A.z*alt;
 vec3 p=vec3(A.x+d*h+g.x*an,h*(y-.16*d*d*y),A.y+B.w*y*y*.25);v=y;cx=g.x;lu=A.w;z=A.y;wp=p;gl_Position=VP*vec4(p,1.);}`,
`in float v,cx,lu,z;in vec3 wp;out vec4 o;uniform vec3 oscP,claP,brP;uniform vec3 foco;uniform float niebla,al,gris;
void main(){float n=smoothstep(.0,1.,v);vec3 c=mix(oscP,claP,n*n*(.12+1.1*lu*lu));c+=brP*pow(n,4.)*step(.80,lu)*(.4+3.*(lu-.8));float ne=1.-.4*smoothstep(.15,.9,abs(cx));c*=ne;float f=exp(-dot((wp.xz-foco.xy)*vec2(1.,.55),(wp.xz-foco.xy)*vec2(1.,.55))/(foco.z*foco.z));c*=.22+1.5*f;c=mix(c,vec3(.006,.018,.022),smoothstep(-4.5,-14.,z)*niebla);c*=smoothstep(-.05,.45,v)*.9+.1;c=mix(c,vec3(dot(c,vec3(.3,.6,.1))),gris);o=vec4(c*al,al);}`);
let hz=[],vaoP=gl.createVertexArray(),bi;const NH=9500;
export function siembra(sem=5){const r=rnd(sem),L=[];for(let i=0;i<NH;i++){const u=r(),z=-1.15/(1-u*.93)-.1*r();const an=Math.abs(z)*.95+1.1;const cerca=ss(-3.2,-1.3,z);L.push([ (r()*2-1)*an,z,mix(.62,1.12,r()**1.4)*(1+cerca*.05),r(), (r()*2-1)*.40,mix(.006,.0145,r())*(1+.9*cerca),r()*6.28,(r()*2-1)])}L.sort((a,b)=>a[1]-b[1]);hz=L.map(l=>l[1]);gl.bindVertexArray(vaoP);buf(gl.ARRAY_BUFFER,new Float32Array(vh));gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);bi=buf(gl.ARRAY_BUFFER,new Float32Array(L.flat()));for(const l of[1,2]){gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,4,gl.FLOAT,false,32,(l-1)*16);gl.vertexAttribDivisor(l,1)}gl.bindVertexArray(null)}
const idx=z=>{let a=0,b=hz.length;while(a<b){const m=(a+b)>>1;hz[m]<z?a=m+1:b=m}return a};
export function pasto(VP,z0,z1,o,t){const i=idx(z0),j=idx(z1);if(j<=i)return;gl.bindVertexArray(vaoP);gl.bindBuffer(gl.ARRAY_BUFFER,bi);for(const l of[1,2])gl.vertexAttribPointer(l,4,gl.FLOAT,false,32,i*32+(l-1)*16);usa(pP,{VP,t,viento:o.viento??.16,alt:o.alt||1,rafaga:o.raf||[0,0,1],oscP:o.osc||[.002,.006,.005],claP:o.cla||[.075,.13,.05],brP:o.br||[.10,.12,.05],foco:o.foco||[0,-3.2,2.6],niebla:1,al:1,gris:o.gris||0});gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,vh.length/2,j-i)}
// ---- luces sueltas: puntos, bokeh, estrellas, polvo
const pL=prog(`layout(location=0) in vec4 P;layout(location=1) in vec4 C;uniform mat4 VP;uniform float esc;out vec4 c;void main(){gl_Position=VP*vec4(P.xyz,1.);gl_PointSize=min(P.w*esc/gl_Position.w,300.);c=C;}`,
`in vec4 c;out vec4 o;void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p);if(r>1.)discard;float s=c.a<0.?smoothstep(1.,.75,r)*(.55+.6*smoothstep(.3,.95,r)):exp(-r*r*5.)*(1.-r);o=vec4(c.rgb*s*abs(c.a),0.);}`);
const vaoL=gl.createVertexArray(),bL=gl.createBuffer();gl.bindVertexArray(vaoL);gl.bindBuffer(gl.ARRAY_BUFFER,bL);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,32,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.FLOAT,false,32,16);
export function luces(VP,L){if(!L.length)return;gl.bindVertexArray(vaoL);gl.bindBuffer(gl.ARRAY_BUFFER,bL);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(L.flat()),gl.DYNAMIC_DRAW);usa(pL,{VP,esc:H*.9});gl.drawArrays(gl.POINTS,0,L.length)}
// ---- rayos de luz y resplandores en pantalla
const vQ=`out vec2 uv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;gl_Position=vec4(p*2.-1.,0.,1.);}`;
const pR=prog(vQ,RUI+`in vec2 uv;out vec4 o;uniform vec2 org;uniform vec3 col;uniform float t,ang,ap,den,al,largo;void main(){vec2 d=(uv-org)*vec2(.8,1.);float r=length(d),a=atan(d.x,-d.y)-ang;float m=smoothstep(ap,ap*.25,abs(a));float s=.45+.55*vn(vec2(a*den,t*.35))*vn(vec2(a*den*2.7+9.,-t*.23))*2.2;o=vec4(col*m*s*al*exp(-r*largo),0.);}`);
export function rayos(o,t){gl.bindVertexArray(vaoV);usa(pR,{org:o.o,col:o.c,t:t+(o.s||0),ang:o.g||0,ap:o.ap||.6,den:o.den||9,al:o.a??1,largo:o.l??1.1});gl.drawArrays(gl.TRIANGLES,0,3)}
const pH=prog(vQ,RUI+`in vec2 uv;out vec4 o;uniform float t,cx,al,s,an;uniform vec3 col;void main(){float y=uv.y;vec2 q=vec2((uv.x-cx)*5.5,y*2.6-t*.55)+s;float w=fbm(q*1.3+vec2(0.,-t*.3))-.5;float x=(uv.x-cx+w*.16*(.3+y))/(an*(.45+.75*y));float n=fbm(vec2(x*2.2+w*2.,y*3.2-t*.7+s));n=pow(smoothstep(.30,.95,n+.12),1.6);float m=exp(-x*x*1.7)*smoothstep(.36,.62,y)*(1.-.35*smoothstep(.85,1.05,y));o=vec4(col*n*m*al,0.);}`);
export function humo(o,t){gl.bindVertexArray(vaoV);usa(pH,{t,cx:o.x,al:o.a??1,s:o.s||0,an:o.w||.2,col:o.c});gl.drawArrays(gl.TRIANGLES,0,3)}
const pD=prog(vQ,`in vec2 uv;out vec4 o;uniform vec3 a,b,c;uniform float h,s;void main(){float k=smoothstep(h-s,h+s,uv.y);o=vec4(mix(b,a,k)+c*exp(-pow((uv.y-h)/.12,2.)),1.);}`);
export function degrade(o){gl.bindVertexArray(vaoV);gl.disable(gl.BLEND);usa(pD,{a:o.a,b:o.b,c:o.c||[0,0,0],h:o.h??.4,s:o.s??.3});gl.drawArrays(gl.TRIANGLES,0,3);gl.enable(gl.BLEND)}
// ---------- post
const pS=prog(vQ,`in vec2 uv;out vec4 o;uniform sampler2D T;uniform float k;void main(){o=vec4(texture(T,uv).rgb*k,1.);}`);
const pG=prog(vQ,RUI+`in vec2 uv;out vec4 o;uniform sampler2D A,B;uniform vec2 c;uniform float zoom,desZ,onda,onF,t,panel,alarga,suba,ca,barr,rota,ast,pB,semi,espejo;uniform vec2 dir;
vec2 ola(vec2 p){float e=exp(-pow((p.x-c.x)/.27,2.));float am=.55+.9*vn(vec2(p.y*7.,t*9.));float zz=abs(fract(p.y*onF/6.283+t*2.)*2.-1.)*2.-1.;p.x+=onda*(mix(zz,sin(p.y*onF*1.31+t*31.),.78)+.35*sin(p.y*onF*2.3-t*47.))*(.12+e)*am;p.y+=onda*.35*sin(p.x*onF*.4+t*23.);return p;}
vec2 geo(vec2 p){vec2 d=p-c;d*=1.+barr*dot(d,d);float q=rota;d=mat2(cos(q),sin(q)*.8,-sin(q)/.8,cos(q))*d;d/=zoom;p=c+d;
 return p;}
vec3 lee(vec2 p){if(panel<.999){float x=(p.x-.5);float h=panel*.5;if(abs(x)<h){vec2 q=vec2(.5+x/mix(panel,1.,.55),p.y);vec3 k=texture(A,q).rgb;float b=smoothstep(.018,0.,h-abs(x));return k+vec3(.10,.22,.32)*b;}
  float m=abs(x)-h;vec2 q=vec2(.31+m*.86,p.y);return texture(B,q).rgb*pB;}
 vec2 r=p;r=abs(mod(r+1.,2.)-1.);if(espejo<.5)r=clamp(p,.001,.999);return texture(A,r).rgb;}
void main(){float j=h2(gl_FragCoord.xy+semi*37.);vec3 s=vec3(0);float n=0.;const int N=26;
 if(alarga>.001){for(int i=0;i<N;i++){float k=(float(i)+j)/float(N)-.5;vec2 p=uv;p.y=.5+(p.y-.5)*mix(1.,.40,alarga)+suba+k*alarga*.30;p.x+=k*.012*alarga+sin(p.x*140.)*.0015*alarga;vec2 g=geo(p);float w=1.-abs(k)*1.3;s+=vec3(lee(g+vec2(ca,0)).r,lee(g).g,lee(g-vec2(ca,0)).b)*w;n+=w;}o=vec4(s/n,1.);return;}
 vec2 b0=ola(uv);int M=desZ>.004||length(dir)>.001?N:1;
 for(int i=0;i<M;i++){float k=M==1?0.:(float(i)+j)/float(N);vec2 p=b0-(b0-c)*k*desZ+dir*(k-.5);p=geo(p);vec2 d=(p-c)*ca;float w=1.-k*.55;s+=vec3(lee(p+d).r,lee(p).g,lee(p-d).b)*w;n+=w;}
 o=vec4(s/n,1.);}`);
const pB1=prog(vQ,`in vec2 uv;out vec4 o;uniform sampler2D T;uniform float um;void main(){vec3 c=texture(T,uv).rgb;c=min(c,vec3(8.));float l=max(max(c.r,c.g),c.b);o=vec4(c*smoothstep(um,um+.7,l),1.);}`);
const pB2=prog(vQ,`in vec2 uv;out vec4 o;uniform sampler2D T;uniform vec2 d;void main(){vec3 s=vec3(0);float n=0.;for(int i=-6;i<=6;i++){float w=exp(-float(i*i)/14.);s+=texture(T,uv+d*float(i)).rgb*w;n+=w;}o=vec4(s/n,1.);}`);
const pZ=prog(vQ,RUI+`in vec2 uv;out vec4 o;uniform sampler2D T,B1,B2,B3,S,X;uniform vec2 res,c;uniform float exp_,umb,trama,tramaT,destello,bruma,rayas,rs,vin,grano,t,glow,ana,red,txt,sat,neg,fin,barra;uniform vec3 tinte;
float raya(vec2 p,float i){float a=h1(i*7.13+rs),b=h1(i*3.71+rs*1.7),e=h1(i*11.9+rs*2.3),y=mix(-.06,1.06,a);y+=(p.x-.5)*(b-.5)*.22+(a>.5?1.:-1.)*(p.x-.5)*(p.x-.5)*mix(.10,.42,e);float x0=mix(-.4,.6,b),L=mix(.35,1.3,e);float k=(p.x-x0)/L;float an=mix(.0014,.017,pow(e,2.4))*smoothstep(0.,.5,k)*smoothstep(1.,.55,k)+.0002;return smoothstep(an*1.6,an*.25,abs(p.y-y))*step(0.,k)*step(k,1.)*mix(.35,1.,b);}
float punto(vec2 p,float l){vec2 q=abs(fract(p)-.5);float d=pow(pow(q.x,3.2)+pow(q.y,3.2),1./3.2);float r=.06+.50*pow(clamp(l,0.,1.),.55);return smoothstep(r+.09,r-.09,d);}
float franja(float y){float m=0.;for(int i=0;i<4;i++){float f=float(i),yc=h1(f*5.3+rs*.9+2.),hh=mix(.02,.12,h1(f*2.9+rs*1.3));m=max(m,smoothstep(hh,hh-.004,abs(y-yc))*mix(.45,1.,h1(f*9.1+rs)));}return m;}
void main(){vec2 p=uv;if(barra>0.){float f=floor(p.y*24.);float h=h2(vec2(f,floor(t*30.)));p.x+=(h-.5)*barra*step(.55,h2(vec2(f*1.7,floor(t*30.)+3.)));}
 vec3 b=texture(T,p).rgb;vec3 g=texture(B1,p).rgb*.5+texture(B2,p).rgb*.38+texture(B3,p).rgb*.34;vec3 c=b+g*glow+texture(S,p).rgb*ana*vec3(.35,.85,1.);
 c*=exp_;float l=dot(c,vec3(.25,.6,.15));
 if(umb>0.){vec3 k=smoothstep(vec3(.10),vec3(.62),c);c=mix(c,k*2.1,umb);}
 vec2 e=p-.5;float r2=dot(e*vec2(.8,1.),e*vec2(.8,1.));
 if(trama>0.||red>0.){vec2 q=(p-.5)*(1.-r2*.55)*res/tramaT;vec2 o1=normalize(e+1e-4)*.16*(1.+4.*r2)+vec2(.10,.0);float m1=punto(q+o1,c.r*.9),m2=punto(q,c.g*.9),m3=punto(q-o1,c.b*.9);vec3 m=vec3(m1,m2,m3);vec3 h=m*max(c,vec3(.85)*smoothstep(.004,.16,c))*1.25;c=mix(c,h,trama);
  float hl=smoothstep(.10,.6,dot(c,vec3(.33)));vec2 q2=(p-.5)*(1.-r2*.35)*res/(tramaT*.82);vec2 a=abs(fract(q2)-.5);float ma=smoothstep(.5,.34,max(a.x,a.y));c*=mix(1.,.30+.95*ma,red*(.25+.75*hl));}
 if(rayas>0.){float s=0.;for(int i=0;i<13;i++)s+=raya(p,float(i));c+=vec3(.92,.98,1.)*min(s,1.4)*rayas;}
 c=mix(c,vec3(.30,.315,.33)*mix(1.,1.7,uv.y),bruma*(.05+.93*franja(p.y)));c=mix(c,vec3(1.6),destello*(1.-.35*bruma*franja(p.y)));
 c*=tinte;float R=length(e*vec2(.86,1.));float vg=1.-vin*smoothstep(.34,.80,R);c*=mix(vec3(1.),vec3(.78,.98,1.03),(1.-vg)*.5)*vg*mix(1.,vg*vg,clamp(destello+bruma*.5,0.,1.));
 float L=dot(c,vec3(.25,.6,.15));c=mix(vec3(L),c,sat);
 c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./1.9));c=mix(c,c*c*(3.-2.*c),.42);c+=vec3(-.004,.006,.010)*(1.-c);
 vec4 x=texture(X,vec2(uv.x,1.-uv.y));c+=x.rgb*x.a*txt;
 if(neg>0.)c=mix(c,1.-c,neg);c*=1.-fin;c+=(h2(gl_FragCoord.xy+fract(t)*913.)-.5)*grano;o=vec4(c,1.);}`);
const A0=blanco(W,H),AC=blanco(W,H),BC=blanco(W,H),G1=blanco(W,H);const nv=[2,4,10].map(k=>{const w=Math.max(8,W/k|0),h=Math.max(8,H/k|0);return[blanco(w,h),blanco(w,h)]}),SA=blanco(W/6|0,H/3|0),SB=blanco(W/6|0,H/3|0);
let nada;{const c=document.createElement('canvas');c.width=c.height=4;nada=deImagen(c)}
const tri=()=>{gl.bindVertexArray(vaoV);gl.drawArrays(gl.TRIANGLES,0,3)};
/** acumula NS submuestras de la escena (desenfoque de movimiento + profundidad de campo + suavizado) */
function acumula(dst,esc,t,ob,dof){a(dst);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);const N=NS;for(let i=0;i<N;i++){const u=(i+.5)/N,h2=((i*0.7548776662)%1),h3=((i*0.5698402910)%1);a(A0);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.clear(gl.COLOR_BUFFER_BIT);const an=i*2.399963,rr=Math.sqrt(u);esc(t+(u-.5)*ob,{jx:(h2-.5)*2/W,jy:(h3-.5)*2/H,lx:Math.cos(an)*rr*dof,ly:Math.sin(an)*rr*dof});a(dst);gl.blendFunc(gl.ONE,gl.ONE);usa(pS,{T:A0.t,k:1/N});tri()}gl.disable(gl.BLEND)}
/** saca un cuadro: escena A (y B para el panel), más todos los efectos en fx */
export function saca(t,fx,escA,escB,texto){acumula(AC,escA,t,fx.obt??(.75/60),fx.dof??.02);const hayB=fx.panel<.999&&escB;if(hayB)acumula(BC,escB,t,.75/60,.015);gl.disable(gl.BLEND);
 a(G1);usa(pG,{A:AC.t,B:hayB?BC.t:AC.t,c:fx.c||[.5,.5],zoom:fx.zoom??1,desZ:fx.desZ||0,onda:fx.onda||0,onF:fx.onF||85,t,panel:fx.panel??1,alarga:fx.alarga||0,suba:fx.suba||0,ca:fx.ca||0,barr:fx.barr||0,rota:fx.rota||0,ast:0,pB:1,semi:Math.floor(t*60),espejo:1,dir:fx.dir||[0,0]});tri();
 a(nv[0][0]);usa(pB1,{T:G1.t,um:fx.umB??.75});tri();for(let i=0;i<3;i++){const[x,y]=nv[i];if(i){a(x);usa(pS,{T:nv[i-1][0].t,k:1});tri()}for(let r=0;r<(i?2:1);r++){a(y);usa(pB2,{T:x.t,d:[1.2/x.w,0]});tri();a(x);usa(pB2,{T:y.t,d:[0,1.2/x.h]});tri()}}
 a(SA);usa(pB1,{T:G1.t,um:1.15});tri();for(const k of[1.5,4,9]){a(SB);usa(pB2,{T:SA.t,d:[k/SA.w,0]});tri();a(SA);usa(pS,{T:SB.t,k:1});tri()}
 a(null);usa(pZ,{T:G1.t,B1:nv[0][0].t,B2:nv[1][0].t,B3:nv[2][0].t,S:SA.t,X:texto||nada,res:[W,H],exp_:fx.exp??1,umb:fx.umb||0,trama:fx.trama||0,tramaT:(fx.tramaT||9)*K,destello:fx.destello||0,bruma:fx.bruma||0,rayas:fx.rayas||0,rs:fx.rs||0,vin:fx.vin??.85,grano:fx.grano??.035,t,glow:fx.glow??.55,ana:fx.ana??.18,red:fx.red||0,txt:fx.txt||0,sat:fx.sat??1,neg:fx.neg||0,fin:fx.fin||0,barra:fx.barra||0,tinte:fx.tinte||[1,1,1]});tri();}
