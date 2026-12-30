// Plano de escena: cuadros de Blender → pantalla, con barrido (desenfoque real entre apertura y cierre), mosaico de bloques, flor y tajos.
import {gl,prog,usa,fl,deImg,W,H,K,rnd} from './motor.js';
const Q=new URLSearchParams(location.search),DIR=Q.get('d')||'r';export const NF=900,C={},PEN={};
export async function trae(f){f=Math.max(0,Math.min(NF-1,f));if(C[f])return C[f];for(const k of Object.keys(C))if(Math.abs(k-f)>14){gl.deleteTexture(C[k].t);delete C[k]}
 const r=await fetch(`${DIR}/${String(f).padStart(5,'0')}.jpg`);if(!r.ok)throw new Error('falta cuadro '+f);const b=await createImageBitmap(await r.blob(),{premultiplyAlpha:'none',colorSpaceConversion:'none'});C[f]=deImg(b,false,true);b.close();return C[f]}
const VF=`out vec2 uv;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);uv=p*.5+.5;gl_Position=vec4(p,0,1);}`;
const P=prog(VF,`in vec2 uv;out vec4 o;uniform sampler2D A,B,E1,E2;uniform vec4 a0,a1,b0,b1;uniform vec2 cen,sun;uniform float modo,k,nit,duo,inv,pix,eco,sem,sat,gan,ond;uniform int n;uniform vec3 d0,d1,bor1,bor2;
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
const float AS=.5625;
vec2 tr(vec2 p,vec4 x){p-=.5;p.x*=AS;float c=cos(x.w),s=sin(x.w);p=mat2(c,s,-s,c)*p/x.z;p.x/=AS;return p+.5-x.xy;}
vec3 L(sampler2D T,vec2 p){p.y=1.-p.y;if(pix>1.){vec2 g=vec2(1080.,1920.)/pix;p=(floor(p*g)+.5)/g;return textureLod(T,p,log2(pix*.75)-1.).rgb;}vec3 c=texture(T,p).rgb;if(nit>0.){c+=clamp(c-textureLod(T,p,1.3).rgb,-.12,.12)*nit;}return c;}
void main(){vec3 s=vec3(0);vec4 ex=vec4(0);vec2 p=uv;if(ond>0.){vec2 q=(p-cen)*vec2(AS,1.);float d=length(q),w=exp(-pow((d-k*1.3)*9.,2.));p-=normalize(q+1e-5)/vec2(AS,1.)*w*ond;}
 float m=0.;vec2 pa=p,pb=p;float som=1.;
 if(modo>.5&&modo<1.5){vec2 g=vec2(9.,16.),c=floor(p*g),l=fract(p*g)-.5;float d=.62*(c.x/9.+1.-c.y/16.)*.5+.30*h2(c+sem);float e=clamp((k*1.42-d)*2.6,0.,1.);e=e*e*(3.-2.*e);float w=abs(cos(3.14159*e));float lx=l.x/max(w,.02);if(abs(lx)>.5){o=vec4(bor1*.35,1.);return;}vec2 q=(c+.5+vec2(lx,l.y))/g;pa=q;pb=q;m=step(.5,e);som=mix(.45,1.,w)+.35*smoothstep(.75,1.,w)*step(.02,e)*step(e,.98);if(e>.02&&e<.98){vec2 u=abs(vec2(lx,l.y));if(max(u.x,u.y)>.455)som*=1.5;}}
 else if(modo>1.5&&modo<2.5){vec2 g=vec2(54.,96.),q=(floor(p*g)+.5)/g;vec2 r=(q-cen)*vec2(AS,1.);float a=atan(r.y,r.x),R=k*1.75*(.70+.30*abs(cos(a*4.+k*3.5))),d=length(r);m=step(d,R);ex=vec4(bor1,step(R,d)*step(d,R+.035));if(d>R+.035)ex=vec4(bor2,step(d,R+.06));}
 else if(modo>2.5&&modo<3.5){float j=floor(p.y*16.),h=h2(vec2(j,sem));float e=clamp(k*2.2-h*1.2,0.,1.);e=1.-pow(1.-e,3.);float sg=h2(vec2(j,sem+3.))<.5?-1.:1.;pa.x+=sg*e;pb.x+=sg*(e-1.);vec2 z=p;z.x+=sg*e;m=step(1.,z.x)+step(z.x,0.);}
 float j=h2(gl_FragCoord.xy+sem);
 for(int i=0;i<n;i++){float f=n==1?.5:(float(i)+j)/float(n);if(m<.5)s+=L(A,tr(pa,mix(a0,a1,f)));else s+=L(B,tr(pb,mix(b0,b1,f)));}s/=float(n);s*=som;
 if(eco>0.){vec4 x=mix(a0,a1,.5);vec3 e1=L(E1,tr(pa,x)),e2=L(E2,tr(pa,x));s=mix(s,vec3(s.r,e1.g,e2.b),eco);}
 float l=dot(s,vec3(.3,.56,.14));s=mix(vec3(l),s,sat)*gan;if(duo>0.){float q=smoothstep(.34,.46,l+(h2(floor(gl_FragCoord.xy/6.))-.5)*.10);q=mix(q,1.-q,inv);s=mix(s,mix(d0,d1,q),duo);}
 s=mix(s,ex.rgb,ex.a);o=vec4(s,1.);}`);
const I=[0,0,1,0];export function plano(A,o={}){gl.disable(gl.BLEND);const d=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])+Math.abs(a[2]-b[2])*.5+Math.abs(a[3]-b[3])*.5,a0=o.a0||I,a1=o.a1||a0,b0=o.b0||I,b1=o.b1||b0,v=Math.max(d(a0,a1),d(b0,b1));
 usa(P,{A:A.t,B:(o.B||A).t,E1:(o.E1||A).t,E2:(o.E2||A).t,a0,a1,b0,b1,cen:o.cen||[.5,.5],modo:o.modo||0,k:o.k||0,nit:v>.03?0:(o.nit??.55),duo:o.duo||0,inv:o.inv||0,pix:o.pix||0,eco:o.eco||0,sem:o.sem||1,sat:o.sat??1,gan:o.gan??1,ond:o.ond||0,n:v<.0012?1:Math.max(4,Math.min(22,Math.round(v*110))),d0:o.d0||[.06,.05,.18],d1:o.d1||[1,.80,.22],bor1:o.bor1||[1,.72,.12],bor2:o.bor2||[.93,.42,.13]});fl();gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)}
