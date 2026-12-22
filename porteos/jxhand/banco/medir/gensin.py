import os,sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from gen import *
# partes de las fotos SIN manos: caras, pelo, ropa, pared; se mueven un poco. El motor no tiene que ver ninguna mano
P=[('mediapipe-tasks_gesture_recognizer_pointing_up',(200,20,430,420)),('mediapipe-tasks_gesture_recognizer_thumbs_up',(20,40,280,360)),('mediapipe-tasks_gesture_recognizer_victory',(300,60,640,640)),('mediapipe-assets_fist',(0,0,150,600)),('mediapipe-tasks_gesture_recognizer_pointing_up',(0,250,420,640)),('mediapipe-tasks_hand_landmarker_woman_hands',(140,230,230,330)),('mediapipe-tasks_gesture_recognizer_thumbs_down',(60,60,240,160))]
cs=[]
for n,(a,b,c,d) in P:
    im=foto(n)[b:d,a:c]
    for k in range(40): q,_=aff(im,(im.shape[1]/2,im.shape[0]/2),(240+20*np.sin(k/9),320+15*np.cos(k/7)),.05*np.sin(k/6),max(480/im.shape[1],640/im.shape[0])*.7); cs.append(ruido(q))
guarda('sin_manos',cs,{})
