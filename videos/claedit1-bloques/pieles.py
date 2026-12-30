# Pinta las dos skins propias: PNG de 64×64, seis cajas (cabeza, torso, brazos, piernas), todo dibujado a píxeles.
import numpy as np,cv2,colorsys,os
CA={'cab':(0,0,8,8,8),'tor':(16,16,8,4,12),'bd':(40,16,4,4,12),'pd':(0,16,4,4,12),'pi':(16,48,4,4,12),'bi':(32,48,4,4,12)}  # u,v,ancho,fondo,alto
def zona(k,c):
    u,v,w,d,h=CA[k];return{'ar':(u+d,v,w,d),'ab':(u+d+w,v,w,d),'de':(u,v+d,d,h),'fr':(u+d,v+d,w,h),'iz':(u+d+w,v+d,d,h),'at':(u+2*d+w,v+d,w,h)}[c]
def rampa(c):  # cinco tonos: sombra fría → luz cálida
    r=[int(c[k:k+2],16)/255 for k in(1,3,5)];h,l,q=colorsys.rgb_to_hls(*r);o=[]
    for dl,dh,ds in((-.17,.022,-.03),(-.085,.011,0),(0,0,0),(.055,-.010,0),(.11,-.018,-.02)):
        s=q*(.55 if l>.8 else 1);L=min(.98,max(.03,l+dl*(.5+l*(.7 if l<.8 else .3))));o.append([int(255*min(1,max(0,v))+.5) for v in colorsys.hls_to_rgb((h+dh*(1 if .15<h<.7 else -1))%1,L,min(1,max(0,s+ds)))])
    return o
class Piel:
    def __init__(s,pal,sem=1):s.R=np.full((64,64),'.');s.T=np.full((64,64),2);s.pal={k:rampa(c) for k,c in pal.items()};s.r=np.random.RandomState(sem)
    def pon(s,k,c,filas,ton=None):  # filas: letras; ton: dígitos 0-4 (o espacio = 2). '.' no toca
        u,v,w,h=zona(k,c);f=filas.split('/') if isinstance(filas,str) else filas;t=ton.split('/') if isinstance(ton,str) else ton
        for j,l in enumerate(f):
            assert len(l)==w,(k,c,j,l)
            for i,q in enumerate(l):
                if q!='.':s.R[v+j,u+i]=q;s.T[v+j,u+i]=int(t[j][i]) if t and t[j][i]!=' ' else 2
    def tela(s,k,c,q,f0=0,f1=99,base=2.,pl=(),orilla=.8,gr=.9):  # paño: luz arriba, orillas oscuras, pliegues en diagonal
        u,v,w,h=zona(k,c);f1=min(f1,h)
        for j in range(f0,f1):
            for i in range(w):
                t=base+gr*(.5-(j-f0)/max(1,f1-f0-1))-orilla*(i in(0,w-1))*(s.r.rand()<.7)+(s.r.rand()-.5)*.8
                for a,b,m in pl:t+=m if i==(a+(j-b)//2)%w and b<=j<b+4 else 0
                s.R[v+j,u+i]=q;s.T[v+j,u+i]=int(np.clip(round(t),0,4))
    def pelo(s,k,c,q,largo,f0=0,br=1,fase=0):  # mechones: columnas claras y oscuras, banda de brillo, puntas oscuras
        u,v,w,h=zona(k,c);largo=[largo]*w if np.isscalar(largo) else largo
        for i in range(w):
            m=[2.2,3.2,1.3,2.7,.9,3.0,1.7,2.4][(i*3+fase)%8]
            for j in range(f0,min(h,largo[i])):
                t=m+(.9 if br<=j<=br+1 else 0)-(1. if j>=largo[i]-2 and largo[i]>3 else 0)-.08*j+(s.r.rand()-.5)*.9;s.R[v+j,u+i]=q;s.T[v+j,u+i]=int(np.clip(round(t),0,4))
    def fila(s,k,q,j,t='2222'):
        for c in('de','fr','iz','at'):u,v,w,h=zona(k,c);s.R[v+j,u:u+w]=q;s.T[v+j,u:u+w]=[int(t[i%len(t)]) for i in range(w)]
    def guarda(s,n):
        A=np.zeros((64,64,4),np.uint8)
        for (j,i),q in np.ndenumerate(s.R):
            if q!='.':A[j,i]=s.pal[q][s.T[j,i]]+[255]
        cv2.imwrite(n,A[:,:,[2,1,0,3]]);return A
def gira():  # futbolero: camiseta a rayas finas celeste y blanco con un sol propio, vincha amarilla, pelo con rulos, el 9 en la espalda
    P=Piel(dict(H='#4a2c1a',s='#e6ad7e',w='#ffffff',g='#8f5a1e',k='#3a2010',b='#e58d6c',m='#b5604a',y='#ffc21f',o='#ff9417',c='#58b7ee',W='#f8f8f4',a='#24407f',A='#182c5c',z='#ff7a1f',S='#ffe9b8',q='#ffd95a'),7)
    for c,l in(('fr',4),('at',[7,8,7,8,8,7,8,7]),('de',[7,8,6,6,5,5,4,5]),('iz',[5,4,5,5,6,6,8,7]),('ar',8)):P.pelo('cab',c,'H',l,fase=len(c)+ord(c[0]),br=0)
    for c in('fr','at','de','iz'):  # rulos: tablero irregular de claros y oscuros
        u,v,w,h=zona('cab',c)
        for j in range(8):
            for i in range(w):
                if P.R[v+j,u+i]=='H':P.T[v+j,u+i]=[1,3,2,0,3,1,2,3][(i*3+j*5+(j//2))%8]
    P.fila('cab','y',2,'23323223');P.pon('cab','fr','......../......../......../HHHHsHHH/skgssgks/swgssgws/sbsmmsbs/ssssssss'.replace('skgssgks','swgssgws'),'22222222/22222222/22222222/12312131/22122122/22322322/12322321/11222211')
    P.pon('cab','de','......../......../......../......../......../.....sss/.HHsssss/.Hssssss','22222222/22222222/22222222/22222222/22222222/22222122/21122222/21111111');P.pon('cab','iz','......../......../......../......../......../sss...../sssssHH./ssssssH.','22222222/22222222/22222222/22222222/22222222/22122222/22222112/11111112')
    P.pon('cab','ab','/'.join(['ssssssss']*8),'/'.join(['11111111']*8))
    for c in('fr','at','de','iz','ar'):  # franjas horizontales: celeste, blanco, celeste
        P.tela('tor',c,'c',base=2.4)
        if c!='ar':
            for j_ in(4,5,6,7):u,v,w,h=zona('tor',c);P.R[v+j_,u:u+w]='W';P.T[v+j_,u:u+w]=[3,2,1,2][j_-4]
    P.pon('tor','ab','/'.join(['aaaaaaaa']*4))
    for c in('de','iz'):P.pon('tor',c,'..../'*11+'aaaa')
    P.pon('tor','fr','.yssssy./..yssy../......../.o.yy.o./..yqqy../.yqqqqy./.yqqqqy./..yqqy../.o.yy.o./......../......../aaaaaaaa','22111122/22200222/22222222/22222222/22343322/22344322/22333222/21232122/22211222/22222222/22222222/22222222')
    P.pon('tor','at','.yyyyyy./......../..aaaa../..a..a../..a..a../..aaaa../.....a../..aaaa../......../......../......../aaaaaaaa','22222222/22222222/22222222/22222222/22222222/22222222/22222222/21111222/22222222/22222222/22222222/11111111')
    for b in('bd','bi'):
        for c in('fr','at','de','iz','ar'):P.tela(b,c,'c',0,4,2.3);P.tela(b,c,'s',4,12,2.1,orilla=.6)
        P.pon(b,'ar','cccc/'*3+'cccc','3333/3323/3333/2333');P.fila(b,'W',3,'2322');P.fila(b,'y',4,'2322');P.fila(b,'W',9,'2332');P.pon(b,'ab','ssss/'*3+'ssss','1111/'*3+'1111')
    for p,ex in(('pd','de'),('pi','iz')):
        for c in('fr','at','de','iz','ar'):P.tela(p,c,'a',0,5,2.1,((1,1,-1),));P.tela(p,c,'s',5,7,1.8,orilla=.5);P.tela(p,c,'c',7,10,2.1)
        P.pon(p,ex,'.yy./'*4+'.yy.'+'/....'*7,'2222/'*11+'2222');P.fila(p,'A',4,'2121') if 0 else None;P.fila(p,'W',7,'3223');P.fila(p,'z',10,'2322');P.fila(p,'S',11,'2222');P.pon(p,'fr','..../'*9+'.WW./zzzz/SSSS','2222/'*9+'2332/3223/2222');P.pon(p,'ab','AAAA/'*3+'AAAA')
    return P
def noa():  # pelo ciruela con mechón violeta, tapado rosa con capucha de gata, ribete crema, bufanda violeta y botones de luna
    P=Piel(dict(H='#35264f',h='#8f5cf0',s='#f7cfb8',w='#ffffff',v='#8f5cff',V='#4a2496',b='#ff9db4',m='#cf6f86',c='#f0809f',d='#c9587e',t='#fff0db',r='#ffc2cf',n='#8a63f2',N='#5f3fc4',L='#ffd24a',e='#3e2d5c',B='#fff0db',u='#b79af7'),9)
    for c in('fr','at','de','iz','ar'):P.tela('cab',c,'c',base=2.3,pl=((2,2,-1),) if c=='at' else ())
    P.pon('cab','ar','.cc..cc./.dc..cd./......../......../......../......../......../........','23322332/22222222/'+'22222222/'*5+'22222222')
    P.pon('cab','fr','crrccrrc/cttttttc/cHHhHHHc/HHHhHsHH/HwVssVwH/HwvssvwH/HbsmmsbH/HHssssHH','23211232/23333332/22322312/21221222/32222223/22222222/22322322/11222211')
    P.pon('cab','de','/'.join(['........']+['.......t']*7),'22222222/'*7+'22222221');P.pon('cab','iz','/'.join(['........']+['t.......']*7),'22222222/'*7+'12222222');P.pon('cab','ab','/'.join(['ssssssss']*8),'/'.join(['11111111']*8))
    P.pon('cab','at','.rr..rr./......../......../......../......../......../......../dddddddd','21122112/'+'22222222/'*6+'12121212')
    for c in('fr','at','de','iz','ar'):P.tela('tor',c,'c',pl=((1,5,-1),(6,7,-1)) if c!='fr' else ())
    P.pon('tor','fr','nnnnnnnn/NnnnnnnN/...ccNn./.L.dcnn./...d.nN./.L.d.nn./...d.tt./.L.d..../ddd.dddd/dcd.dccd/...d..../tttttttt','23322332/12222221/22222212/22222232/22222221/22222222/22222222/22222222/22222222/22222222/22222222/23232323')
    P.pon('tor','at','nnnnnnnn/NNNNNNNN/......../......../......../...tt.../..t..t../.....t../....t.../...d..../...d..../tttttttt','23322332/12122121/22222222/22222222/22222222/22222222/22222222/22222222/22222222/22222222/22222222/23232323')
    for c in('de','iz'):P.pon('tor',c,'nnnn/NNNN'+'/....'*9+'/tttt','2332/1221'+'/2222'*9+'/2323')
    P.pon('tor','ab','/'.join(['eeeeeeee']*4))
    for b in('bd','bi'):
        for c in('fr','at','de','iz','ar'):P.tela(b,c,'c',pl=((1,1,-1),(2,5,-1)))
        P.fila(b,'t',8,'2322');P.fila(b,'t',9,'1221');P.fila(b,'s',10,'2332');P.fila(b,'s',11,'1221');P.pon(b,'ab','ssss/'*3+'ssss','1111/'*3+'1111')
    for p in('pd','pi'):
        for c in('fr','at','de','iz','ar'):P.tela(p,c,'c',0,2,2.);P.tela(p,c,'e',2,7,2.2);P.tela(p,c,'n',7,11,2.2,gr=.5)
        P.fila(p,'d',1,'2121');P.fila(p,'t',7,'2323');P.fila(p,'t',11,'2121');P.pon(p,'fr','..../'*9+'.LL./..../....');P.pon(p,'ab','NNNN/'*3+'NNNN')
    return P
if __name__=='__main__':
    os.makedirs('tex',exist_ok=True);A=gira().guarda('tex/skin_gira.png');B=noa().guarda('tex/skin_noa.png')
    v=np.concatenate([np.where(X[:,:,3:]>0,X[:,:,:3],(np.indices((64,64)).sum(0)//4%2*20+210)[:,:,None]) for X in(A,B)],1).astype(np.uint8);cv2.imwrite('h/pieles.png',cv2.resize(v[:,:,::-1],None,fx=12,fy=12,interpolation=cv2.INTER_NEAREST))
