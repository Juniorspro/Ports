"""lamina_relojes.py salida.jpg : las mismas poses con dos relojes, en los mismos instantes. Arriba el golpe pesado y rápido; abajo, el mismo golpe repartido parejo."""
import sys,os,numpy as np,cv2
A=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[A,os.path.join(A,'..','scripts','actuacion')]
import pesado_no_lento as G, horno
CUA=[0,14,26,31,32,33,42,49,53,55,62,72,84]; W,H=250,235; F=[]
for t,n,o,c in(('PESADO Y RAPIDO: carga larga, descarga de 5 cuadros, sigue de largo y ese envion es la carga del segundo','pesado','recibe_p',(110,220,130)),('LENTO: las mismas poses repartidas parejo. En el mismo cuadro 55 recien termina el primer golpe','lento','recibe_l',(90,130,250))):
    q=[horno.uno((x,G.CU[x],G.GOLPES.get(x,[])))[1:] for x in(n,o)]; s=os.path.join(A,'_t.jpg'); horno.tira(s,q,1,98,W=W,H=H,col=len(CUA),cua=CUA); b=np.full((40,W*len(CUA),3),(28,24,22),np.uint8); cv2.putText(b,t,(12,27),0,.72,c,2,cv2.LINE_AA); F+=[b,cv2.imread(s)]; os.remove(s)
cv2.imwrite(sys.argv[1],np.vstack(F),[cv2.IMWRITE_JPEG_QUALITY,90])
