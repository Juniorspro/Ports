"""sonido.py salida.wav : sonido sintetizado (no grabado), clavado a los mismos cuadros que la imagen. Cada golpe = aire antes + chasquido + cuerpo grave + cola."""
import sys,os,numpy as np
AQ=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[AQ,os.path.join(AQ,'motor')]
import toma
from scipy.signal import butter,sosfilt
from scipy.io import wavfile
SR=48000; NV=len(toma.T); DUR=NV/60; M=int(SR*DUR); G=np.random.default_rng(7); BUS={k:np.zeros((M+SR*3,2)) for k in('golpes','aire','suelo','fondo')}
def t_(d): return np.arange(int(SR*d))/SR
def ruido(d): return G.standard_normal(int(SR*d))
def fil(x,a,b,o=2): return sosfilt(butter(o,[a,b],'bandpass',fs=SR,output='sos'),x)
def bajo(x,a,o=2): return sosfilt(butter(o,a,'lowpass',fs=SR,output='sos'),x)
def alto(x,a,o=2): return sosfilt(butter(o,a,'highpass',fs=SR,output='sos'),x)
def pon(bus,f,x,g=1.,pan=0.,antes=0.): # f = cuadro de la coreografia
    i=int((toma.video(f)/60-antes)*SR); j=max(0,-i); i=max(0,i); x=x[j:]; a=(pan+1)*np.pi/4; n=min(len(x),len(BUS[bus])-i); BUS[bus][i:i+n]+=np.outer(x[:n],[np.cos(a),np.sin(a)])*g*1.2
def barrido(d,f0,f1,tau): t=t_(d); f=f1+(f0-f1)*np.exp(-t/tau); return np.sin(2*np.pi*np.cumsum(f)/SR)
def whoosh(d,c=900.,pico=.75): # aire: banda que sube y baja con el paso del brazo
    n=int(SR*d); u=np.linspace(0,1,n); e=np.where(u<pico,(u/pico)**2.4,((1-u)/(1-pico))**1.4); x=ruido(d); lo,mi,hi=fil(x,c*.35,c*.8),fil(x,c*.8,c*1.8),fil(x,c*1.8,min(c*4,14000)); return (lo*.8+mi*e+hi*.55*e**2)*e
def golpe(f,p,pan=0.,duro=.5,semi=1.): # p = fuerza 0..1
    pon('aire',f,whoosh(.10+.10*p,700+300*semi),.34+.3*p,pan*1.4,antes=.085+.075*p)
    t=t_(.05); pon('golpes',f,alto(ruido(.05),1800+900*duro)*np.exp(-t/(.004+.004*p)),.42+.38*p,pan)                                         # chasquido
    t=t_(.12); pon('golpes',f,fil(ruido(.12),260*semi,1500*semi)*np.exp(-t/(.018+.016*p)),1.1+.8*p,pan)                                       # carne y tela
    d=.28+.45*p; t=t_(d); pon('golpes',f,np.tanh(1.7*barrido(d,(190+60*duro)*semi,(62-14*p)*semi,.028+.02*p)*np.exp(-t/(.055+.13*p))),.62+.5*p,pan*.4)   # cuerpo
    if p>.6: d=.9+.5*p; t=t_(d); pon('golpes',f,bajo(ruido(d),240+160*p)*np.exp(-t/(.16+.14*p))*(1-np.exp(-t/.006)),1.5*p,-pan*.5); pon('golpes',f,np.sin(2*np.pi*(41-5*p)*t)*np.exp(-t/(.22+.15*p)),.42*p)   # cola
def paso(f,p=.4,pan=0.): t=t_(.16); pon('suelo',f,barrido(.16,130,58,.02)*np.exp(-t/.035)*.75+fil(ruido(.16),300,2400)*np.exp(-t/.022)*.5,p,pan)
def roce(f0,f1,p,pan=0.): # suela contra piedra
    d=(toma.video(f1)-toma.video(f0))/60; n=int(SR*d); u=np.linspace(0,1,n); g=np.interp(np.arange(n),np.arange(0,n+400,400),.55+.45*G.random(len(np.arange(0,n+400,400)))); x=(fil(ruido(d),500,2600)*.8+fil(ruido(d),2600,7000)*.32)[:n]; m=min(n,len(x)); pon('suelo',f0,x[:m]*g[:m]*((1-u)**1.5*np.minimum(1,u*30))[:m],p,pan)
def piedra(f,p,pan,s=1.): d=.13; t=t_(d); k=G.uniform(700,2100)*s; pon('suelo',f,(np.sin(2*np.pi*k*t)*.4+np.sin(2*np.pi*k*1.62*t)*.25+fil(ruido(d),900,5000)*.6)*np.exp(-t/G.uniform(.008,.024)),p,pan)
def tela(f,p,pan=0.): d=.16; u=np.linspace(0,1,int(SR*d)); pon('aire',f,fil(ruido(d),1400,6500)*np.sin(np.pi*u)**2,p,pan)
# ambiente: viento suave que respira
u=np.arange(M+SR*3)/SR
for c in(0,1): x=G.standard_normal(len(u)); BUS['fondo'][:,c]=fil(x,140,620)*(.10+.05*np.sin(2*np.pi*.17*u+c))+fil(x,900,2600)*(.018+.012*np.sin(2*np.pi*.23*u+1+c))
# la pelea
tela(14,.10,-.4); tela(28,.16,-.5); roce(28,38,.10,-.5); paso(43.5,.35,-.35); pon('aire',50,whoosh(.36,520,.6),.38,-.2,antes=.2); paso(51.5,.5,-.1); paso(56,.42,0)
golpe(58,.32,.12,.3,1.12); roce(58.5,65,.16,.25); golpe(67,.42,.15,.2,.94); golpe(73,.55,.2,.8,1.06); paso(80,.32,.35); paso(84,.28,.3)
pon('aire',93,whoosh(.30,620,.62),.75,.05,antes=.19); tela(95,.22,.2); paso(92,.35,-.05); golpe(104,.62,-.05,.15,.86); golpe(112,.66,-.1,.9,1.0); paso(121,.26,.1); paso(131,.2,-.2); tela(133,.14,.1)
golpe(142,.86,-.05,.45,.84); roce(144,176,.62,-.35); paso(156,.55,.1)
for f in(147,150,153,157,161,166): piedra(f,.13,-.4)
paso(156.5,.3,-.5); paso(190,.42,.15); paso(197.5,.5,.1); paso(204,.55,.05); paso(211.5,.7,0); roce(209.5,212,.25,0)
pon('aire',218,whoosh(.5,380,.4),.34,.1,antes=.1); pon('aire',227.5,whoosh(.62,560,.66),1.0,-.05,antes=.42); tela(229,.25,0); paso(234.5,.6,0); paso(236,.42,.1); paso(237.5,.38,-.1); pon('aire',239.6,whoosh(.24,760,.85),.75,0,antes=.21)
golpe(240,1.0,0,.7,.92); pon('aire',252,whoosh(.8,340,.35),.42,.1,antes=.1); roce(258,263,.12,-.1); paso(264.5,.8,-.1); pon('aire',270,whoosh(.55,480,.4),.5,-.1,antes=.12)
pon('aire',280,whoosh(.42,620,.5),.42,-.1,antes=.2); pon('aire',292.6,whoosh(.55,820,.8),1.0,0,antes=.45); golpe(293,1.0,0,.85,.80); pon('aire',300.5,whoosh(.26,420,.9),.95,0,antes=.235)
d=2.2; t=t_(d); golpe(301,1.0,.05,.3,.70); pon('golpes',301,bajo(ruido(d),170)*np.exp(-t/.42)*(1-np.exp(-t/.008)),2.6); pon('golpes',301,barrido(d,92,29,.07)*np.exp(-t/.45),.85); pon('golpes',301,fil(ruido(d),350,3800)*np.exp(-t/.10),.9)
for i in range(46): f=301+4+abs(G.normal(0,1))*26+i*.35; piedra(min(f,372),.32*np.exp(-(f-301)/38)*G.uniform(.4,1),G.uniform(-.7,.7),G.uniform(.6,1.3))
paso(315,.85,.15); roce(315,319,.2,.2); paso(320.5,.6,.22); roce(320.5,328,.18,.28); paso(326,.35,.3); paso(321.5,1.0,-.3); piedra(322,.3,-.3); tela(366,.12,-.25); paso(367,.4,-.3); roce(364,367,.1,-.3); tela(424,.08,-.3)
# espacio: ecos cortos del patio
def eco(x,g):
    y=x.copy()
    for ms,k,cr in((37,.22,1),(61,.16,0),(97,.12,1),(149,.085,0),(223,.055,1),(331,.03,0)):
        n=int(SR*ms/1000); z=np.zeros_like(x); z[n:]=x[:-n]; y+=g*k*(z[:,::-1] if cr else z)
    return y
mez=eco(BUS['golpes'],1.1)+eco(BUS['aire'],.6)*.8+eco(BUS['suelo'],.9)*.9
duck=np.ones(len(mez))
for f,h in((240,.42),(293,.5),(301,.6)): # despues de lo mas fuerte el ambiente se calla un instante
    i=int(toma.video(f)/60*SR); n=int(h*SR); duck[i:i+n]=np.minimum(duck[i:i+n],np.linspace(.05,1,n)**1.5)
mez=(mez+BUS['fondo']*duck[:,None])[:M]; mez=np.tanh(mez*.62)/np.tanh(1.3); fi=int(.25*SR); mez[-fi:]*=np.linspace(1,0,fi)[:,None]; mez[:960]*=np.linspace(0,1,960)[:,None]; mez/=np.abs(mez).max()/.93
wavfile.write(sys.argv[1],SR,(mez*32767).astype(np.int16)); print('sonido',round(DUR,2),'s')
