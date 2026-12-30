D='o20/juego/ReplicatedStorage__Movimiento__'
def ed(f,L):
    s=open(D+f).read()
    for a,b in L:
        if b in s and a not in s: continue
        assert s.count(a)>=1,(f,a[:80]); s=s.replace(a,b)
    open(D+f,'w').write(s)
ed('Gojo__Escenas.luau',[
 ('color:Lerp(osc, .40 * (1 - f) ^ 1.6), 0, LISO)','color:Lerp(osc, .40 * (1 - f) ^ 1.6), 0, LISA)'),
 ('local bla = P(232, 226, 214)','local bla = P(194, 184, 168)'),('liso(cam, 80, P(226, 219, 232))','liso(cam, 80, P(190, 182, 202))'),('nil, P(240, 234, 246), .25, 0, 1)','nil, P(222, 214, 232), .35, 0, 1)'),
 ('liso(cam, 100, P(226, 219, 232))','liso(cam, 100, P(190, 182, 202))'),('liso(cam, 110, P(228, 226, 238))','liso(cam, 110, P(194, 192, 208))'),('liso(cam, 110, P(228, 226, 240))','liso(cam, 110, P(194, 192, 210))')])
ed('Ippo__Escenas.luau',[('6, P(112, 120, 66), 1.7, .30)','6, P(86, 100, 150), 1.7, .30)'),('polvillo(cam, t, 44, P(246, 240, 180)','polvillo(cam, t, 44, P(226, 234, 255)')])
ed('Ippo__Platos.luau',[('o = C3(.27, .30, .46), b = .55, s = C3(.02, .02, .05), e = 0 }','o = C3(.27, .30, .46), b = .55, s = C3(.02, .02, .05), e = 0, ac = C3(.17, .23, .47), ad = C3(.09, .12, .30), den = .40, haz = 2.2 }')])
