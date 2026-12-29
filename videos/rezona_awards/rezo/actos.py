import math
sin,cos,pi,exp=math.sin,math.cos,math.pi,math.exp
cl=lambda x,a=0.,b=1.:min(b,max(a,x)); ss=lambda x:(lambda y:y*y*(3-2*y))(cl(x)); tr=lambda t,a,b:cl((t-a)/(b-a)); lerp=lambda a,b,x:a+(b-a)*x
def k(t,*c):                       # claves (tiempo, valor) con suavizado
    if t<=c[0][0]: return c[0][1]
    for (a,x),(b,y) in zip(c,c[1:]):
        if t<b:
            e=ss((t-a)/(b-a)); return tuple(lerp(p,q,e) for p,q in zip(x,y)) if isinstance(x,tuple) else lerp(x,y,e)
    return c[-1][1]
def res(t,f=3.,z=.35): return 0 if t<=0 else 1-exp(-z*2*pi*f*t)*cos(2*pi*f*math.sqrt(1-z*z)*t)
guino=lambda t,*c:1-max([max(0,1-abs(t-x)/.075) for x in c]+[0])
def agarra(mano,s,z=.66,ab=.385,y=-.52): return mano(s,(ab*s,y,z),(-.42*s,-.88,.12),(-.9*s,.40,0),(1*s,.3,-.7))
def reposo(P,t,m): P(t=0)
def estatua(P,t,m): P(cab=(-4,0,14),sonrisa=.9,t=.3,mira=.1,D=m(-1,(-.44,-.36,.98),(-.12,-.12,1),(0,-1,-.1),(-1,.4,-.6)),cD=10,I=m(1,(.36,-.42,.60),(.1,-.7,-.5),(-.9,.1,-.1),(1,.6,-.2)))
def sobre(P,t,m):                  # 3,8 s: orgulloso, huele el sobre, mira a los costados
    sal=.10*max(0,sin(pi*tr(t,.0,.30))); ap=1-.10*exp(-((t-.36)/.06)**2)+.05*sin(pi*tr(t,.0,.30))
    h=k(t,(1.25,0.),(1.55,1.),(2.25,1.),(2.45,0.)); sn=h*max(0,sin((t-1.62)*2*pi*3.4))*.5*(1.6<t<2.25)
    cz=k(t,(2.5,0.),(2.66,34.),(3.0,34.),(3.12,-34.),(3.5,-34.),(3.66,0.))
    cab=(-6+26*h-9*sn+1.2*sin(t*2.2),-7*h+.12*cz,cz+3*sin(t*1.7)); z=.60+.012*sin(t*3)+.05*h
    P(cab=cab,torso=(6*h-3*sn,0,.25*cz),t=t,sonrisa=k(t,(0,.9),(1.3,.9),(1.6,.15),(2.3,.15),(2.6,.35),(3.5,.35),(3.7,1.)),ojos=(1-.55*h)*guino(t,.75,2.42)*k(t,(2.4,1.),(2.6,.72),(3.55,.72),(3.7,1.)),mira=.35,ceja=k(t,(0,.3),(2.4,.2),(3.6,.0),(3.7,1.)),torcida=k(t,(3.5,0.),(3.7,.7)),
      I=agarra(m,1,z),D=agarra(m,-1,z),cI=48,cD=48,salto=sal,aplasta=ap,estira=.02*sn)
def come(P,t,m):                   # 6,6 s: con el sobre en la boca. mastica 0-2.0; traga 2.35; silencio; eructo 3.75; sonrisa culpable
    ma=(t<1.95); c=.5+.5*sin(t*2*pi*3.1) if ma else 0.; tg=exp(-((t-2.42)/.13)**2); er=exp(-((t-3.78)/.10)**2)*(1 if t<3.78 else 1)+.7*(3.78<=t<4.02); er=cl(er)
    p=k(t,(1.95,0.),(2.2,1.),(2.42,-1.),(2.65,0.)); cul=ss(tr(t,4.4,4.7)); mir=k(t,(2.75,0.),(2.88,24.),(3.12,24.),(3.22,-24.),(3.45,-24.),(3.55,0.))
    P(cab=(-4+5*c-16*max(0,p)+15*max(0,-p)-12*er+3*cul,4*sin(t*2*pi*1.55)*ma+8*cul,mir),torso=(-5*er,0,.2*mir),t=t,boca=max(.16+.20*c if ma else 0,.95*er,.0),sonrisa=lerp(.12,1.,cul),torcida=.35*sin(t*2*pi*1.55)*ma,ojos=guino(t,.55,1.4,2.42,3.3,4.45,5.3)*(1-.25*tg)*(1.05 if er<.3 else .35),ceja=max(.5*(2.6<t<3.6),cul),mira=.45,
      baja=-.03*er,aplasta=1+.05*p+.03*c*ma-.07*er,I=m(1,k(t,(4.3,(.30,-.46,.56)),(4.6,(.36,-.40,.90))),k(t,(4.3,(-.2,-.8,-.4)),(4.6,(.25,-.25,.95))),(-.4,-.9,-.1),(1,.4,-.6)),D=m(-1,(-.30,-.46,.56),(.2,-.8,-.4),(.4,-.9,-.1),(-1,.4,-.6)),cI=30,cD=36)
def yapper(P,t,m):                 # no para de hablar
    b=abs(sin(t*2*pi*3.6))**.7*(.55+.45*abs(sin(t*2*pi*1.3))); g=sin(t*2*pi*1.8)
    P(cab=(-4+5*g,6*sin(t*2*pi*1.1),14*sin(t*2*pi*.9)),torso=(3*g,0,6*sin(t*2*pi*.9)),t=t*1.6,boca=.25+.7*b,sonrisa=.55,ojos=1.*guino(t,.62,1.5),ceja=.5+.4*g,mira=.5,salto=.02*abs(g),
      I=m(1,(.42,-.44+.03*g,.86+.10*g),(.35,-.55,.7),(-.5,-.6,.5),(1,.4,-.6)),D=m(-1,(-.42,-.44-.03*g,.86-.10*g),(-.35,-.55,.7),(.5,-.6,.5),(-1,.4,-.6)),cI=15,cD=15)
def meme(P,t,m):                   # rey del meme: asiente
    n=max(0,sin(max(0,t-.45)*2*pi*2.15)); P(cab=(-9+12*n,7,-10),torso=(2*n,0,-4),t=t,sonrisa=.55,torcida=.9,ojos=.8,ceja=0,mira=.1,aplasta=1-.03*n,
      I=m(1,(.40,-.45,.66),(-.5,-.5,.6),(-.7,.3,.5),(1,.4,-.6)),D=m(-1,(-.40,-.45,.66),(.5,-.5,.6),(.7,.3,.5),(-1,.4,-.6)),cI=70,cD=70)
def hype(P,t,m):                   # salta con los brazos arriba, un salto por pulso (0,4644 s)
    B=.4644; f=(t%B)/B; h=max(0,sin(pi*cl(f/.72))); i=int(t/B)%2*2-1; q=exp(-((f-.86)/.09)**2)
    P(cab=(-12+8*h,9*i*h,8*i),t=t*2,boca=.35+.6*h,sonrisa=1.,ojos=1.,ceja=1.,mira=.5,salto=.20*h,aplasta=1+.07*h-.13*q,
      I=m(1,(.44,-.36,1.02+.05*h),(.30,-.12,1),(0,-1,-.1),(1,.4,-.6)),D=m(-1,(-.44,-.36,1.02+.05*h),(-.30,-.12,1),(0,-1,-.1),(-1,.4,-.6)),cI=10,cD=10)
def viejo(P,t,m):                  # encorvado, tiembla, parpadea lento
    v=sin(t*2*pi*8)*.6; P(cab=(-9+v,5+1.5*sin(t*3),4+1.2*v),torso=(20,0,0),t=t*.35,ojos=k(t,(0,.42),(.9,.42),(1.1,.0),(1.35,.0),(1.6,.62)),sonrisa=k(t,(1.3,.1),(1.8,.8)),ceja=k(t,(1.3,0.),(1.6,.5)),mira=.1,baja=-.03,
      I=m(1,(.36,-.55,.50+.004*v),(-.1,-.9,-.35),(-.1,.3,-1),(1,.4,-.4)),cI=70,D=m(-1,(-.30,-.44,.46),(.1,-.7,-.6),(.8,.3,-.3),(-1,.4,-.4)),cD=30)
def explora(P,t,m):                # lupa delante de un ojo
    s=ss(tr(t,.10,.42)); y=.6*sin(t*2*pi*1.1); P(cab=(2+3*y,-9*s,-16+26*s+6*y),torso=(10*s,0,6*y),t=t,ojos=1.,ojo2=1.,mira=.55,ceja=.8,sonrisa=.4,boca=.22*s,
      I=m(1,(.36,-.50,.86),(-.25,-.55,.8),(-.8,-.3,-.3),(1,.4,-.6)),cI=62,D=m(-1,(-.38,-.40,.60),(-.1,-.7,-.4),(.9,.1,-.1),(-1,.4,-.6)),cD=30)
def saluda(P,t,m):                 # cierre: cae, rebota y saluda
    h=max(0,sin(pi*tr(t,.0,.36))); w=ss(tr(t,.45,.65)); a=sin((t-.5)*2*pi*2.1)*w
    P(cab=(-4,8*a,-8+3*a),torso=(0,2*a,0),t=t,sonrisa=1.,boca=.5*exp(-((t-.75)/.25)**2)+.15*w,ojos=guino(t,1.35,2.9),ceja=.6,mira=.5,salto=.22*h,aplasta=1+.05*h-.13*exp(-((t-.42)/.07)**2),
      I=m(1,(.40+.03*w,-.42,.62+.38*w),(.05+.45*a,-.2,-.6+1.6*w),(0,-1,-.15),(1,.4,-.6)),cI=12,D=m(-1,(-.40,-.44,.68),(.1,-.75,.3),(.9,.3,0),(-1,.4,-.6)),cD=44)
def espalda(P,t,m):                # de espaldas, los hombros se mueven: esta comiendo
    c=sin(t*2*pi*3.1); P(cab=(14+5*c,3*sin(t*2*pi*1.55),4*c),torso=(8+2*c,0,3*c),t=t*1.4,ojos=1.,boca=.3,salto=.008*abs(c),I=m(1,(.22,-.52,.84),(-.3,-.4,.8),(-.6,.6,0),(1,.4,-.6)),D=m(-1,(-.22,-.52,.84),(.3,-.4,.8),(.6,.6,0),(-1,.4,-.6)),cI=60,cD=60)
A={'reposo':(reposo,.034),'estatua':(estatua,.034),'sobre':(sobre,3.9),'come':(come,6.4),'yapper':(yapper,2.0),'meme':(meme,1.8),'hype':(hype,1.9),'viejo':(viejo,2.6),'explora':(explora,1.8),'saluda':(saluda,4.5),'espalda':(espalda,2.2)}
