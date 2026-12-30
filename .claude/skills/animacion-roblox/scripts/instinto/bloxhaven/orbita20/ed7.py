D='o20/juego/ReplicatedStorage__Movimiento__'; O='o18/juego/ReplicatedStorage__Movimiento__'
def ed(f,L,src=None):
    s=open(src or D+f).read()
    for a,b in L:
        if b in s: continue
        assert s.count(a)==1,(f,s.count(a),a[:90]); s=s.replace(a,b)
    open(D+f,'w').write(s)
# tinta blanca con cuerpo: arriba clara y adelante, abajo violeta y atrás; nada llega a blanco puro
ed('Gojo__Escenas.luau',[
 ('/ 1000 } end TIN[img] = L end','/ 1000 } end for i, b in L do local m, n = 0, 0 for _, c in L do local dx_, dy_ = c[1] - b[1], c[2] - b[2] if dx_ * dx_ + dy_ * dy_ < (b[3] * 1.7 + c[3]) ^ 2 then local w = c[3] * c[3] m += c[2] * w n += w end end b[4] = clamp(.62 + .85 * (b[2] - m / max(n, 1e-6)) / b[3], 0, 1) end TIN[img] = L end'),
 ('color = color or P(222, 220, 236) k = cubre','color = color or P(214, 211, 223) k = cubre'),
 ('local z = d * (1.16 - .30 * f) local a = 2 * z * tn','local z = d * (1.16 - .30 * (.75 * b[4] + .25 * f)) local a = 2 * z * tn'),
 ('color:Lerp(osc, .40 * (1 - f) ^ 1.6), 0, LISA)','color:Lerp(osc, .92 * (1 - b[4]) ^ 1.25), 0, NEON)'),
 ('local osc = color:Lerp(P(92, 78, 176), .62)','local osc = color:Lerp(P(84, 70, 168), .66)'),
 ('local bla = P(194, 184, 168)','local bla = P(180, 170, 154)')])
ed('Ippo__Aura.luau',[('P(152, 30, 34), P(172, 44, 44), P(84, 12, 18), P(214, 208, 200)','P(122, 26, 30), P(142, 38, 40), P(62, 10, 14), P(196, 190, 182)')])
s=open(D+'Ippo__Platos.luau').read()
if 'cuero3' not in s:
    s=s.replace('cuero2','cuero2 cuero3',1)
    for x,y in {'P(150, 34, 38)':'P(124, 30, 34)','P(158, 42, 44)':'P(132, 38, 40)','P(158, 34, 40)':'P(134, 32, 38)','P(152, 36, 40)':'P(130, 34, 38)','P(160, 42, 44)':'P(136, 38, 40)'}.items(): s=s.replace(x,y)
    open(D+'Ippo__Platos.luau','w').write(s)
# tope del blanco: una capa finita azul noche sobre la imagen (el negro queda negro, el blanco no pasa de 232)
FL='local function flash(z, op, color) if op > .003 then F.pantalla("", z or 20, color or BL, 1 - min(op, 1) ^ 1.6) end end'
ed('Instinto__Escenas.luau',[(FL,'local function flash(z, op, color) if op > .003 then color = color or BL if color.R + color.G + color.B > 2.4 then color = color:Lerp(P(190, 190, 214), .34) end F.pantalla("", z or 20, color, 1 - min(op, 1) ^ 1.6) end end\nlocal function tope() if not S.miron then F.pantalla("", 1, P(16, 14, 34), if ult == "vacio" or ult == "niebla" then .88 else .93) end end')],O+'Instinto__Escenas.luau')
s=open(D+'Instinto__Escenas.luau').read()
if 'tope() F.fin()' not in s: s=s.replace('\n	F.fin()\nend','\n	tope() F.fin()\nend'); print('topes',s.count('tope() F.fin()'))
open(D+'Instinto__Escenas.luau','w').write(s)
