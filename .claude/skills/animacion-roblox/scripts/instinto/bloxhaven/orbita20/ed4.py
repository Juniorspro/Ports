# correcciones después de ver el juego: cuero, pierna del bote, luz del ring
import re
D='o20/juego/ReplicatedStorage__Movimiento__'
# 1 · cuero: menos saturado, así la luz dibuja el volumen
f=D+'Ippo__Aura.luau'; s=open('o18/juego/ReplicatedStorage__Movimiento__Ippo__Aura.luau').read()
a='CUERO, CLA, OSC, PUN = P(204, 22, 30), P(232, 44, 46), P(120, 10, 20), P(246, 244, 240)'
assert s.count(a)==1; s=s.replace(a,'CUERO, CLA, OSC, PUN = P(152, 30, 34), P(172, 44, 44), P(84, 12, 18), P(214, 208, 200)')
open(f,'w').write(s)
f=D+'Ippo__Platos.luau'; s=open(f).read()
if '-- cuero2' not in s:
    n=0
    for x,y in {'P(186, 32, 40)':'P(150, 34, 38)','P(196, 40, 44)':'P(158, 42, 44)','P(190, 30, 36)':'P(150, 34, 38)','P(196, 30, 38)':'P(158, 34, 40)','P(190, 34, 40)':'P(152, 36, 40)','P(204, 42, 46)':'P(160, 42, 44)'}.items(): n+=s.count(x); s=s.replace(x,y)
    for m in ['ring = { a = C3(.36, .38, .47), o = C3(.38, .40, .52), b = .7']: assert s.count(m)==1; s=s.replace(m,'ring = { a = C3(.34, .36, .48), o = C3(.27, .30, .46), b = .55')
    s=s.replace('--!optimize 2','--!optimize 2\n-- cuero2',1) if '--!optimize 2' in s else '-- cuero2\n'+s
    open(f,'w').write(s); print('platos',n)
f=D+'Ippo__Escenas.luau'; s=open(f).read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:80]); s=s.replace(a,b)
if '-- piernas adentro' not in s:
    r('	Pl.usa("bote", g)\n','''	Pl.usa("bote", g)
	for i = 5, 6 do if o.cf[i] and o.p[i] then -- piernas adentro: el pie apoya en el piso del bote y no atraviesa el casco
		local c, L = g:ToObjectSpace(o.cf[i]), o.p[i].Size.Y local top, pie = c * V(0, L / 2, 0), c * V(0, -L / 2, 0)
		if pie.Y < .5 then local d = (pie - top) * V(1, 0, 1) d = if d.Magnitude < .1 then V(0, 0, -1) else d.Unit local y = clamp((.5 - top.Y) / L, -.96, .96) local dir = (d * math.sqrt(1 - y * y) + ARR * y).Unit local fin = top + dir * L local z = max(0, -2.35 - fin.Z) local x = (c.RightVector - dir * c.RightVector:Dot(dir)).Unit
			local n = g * CFrame.fromMatrix(top + dir * L / 2 + V(0, 0, z), x, -dir) o.cf[i] = n o.p[i].CFrame = n end end end
''')
    r('CIU.oliva = { n = 1.5, con = .16, sat = -.08, bri = -.03, bloom = .65, um = 1.10 }','CIU.oliva = { n = 1.7, con = .16, sat = .04, bri = -.02, bloom = .65, um = 1.10 }')
    r('ambiente("oliva") tin = P(238, 244, 200)','ambiente("oliva") tin = P(238, 243, 255)'); r('ambiente("oliva") tin = P(242, 246, 208)','ambiente("oliva") tin = P(242, 245, 255)'); r('tin = P(244, 246, 212)','tin = P(246, 246, 255)')
    r('if t < 9.8 then P(246, 250, 196) else nil)','if t < 9.8 then P(206, 224, 255) else P(232, 236, 255))')
    r('S.enRing = true ring(t, 1, cam, .8) focos(t, .7, cam, 6)','S.enRing = true ring(t, 1, cam, .8) focos(t, .7, cam, 6, P(232, 236, 255))')
    open(f,'w').write(s)
