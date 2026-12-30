f='o20/juego/ReplicatedStorage__Movimiento__Ippo__Platos.luau'; s=open(f).read()
def r(a,b,n=1):
    global s
    assert s.count(a)>=1,a[:80]
    s=s.replace(a,b) if n==0 else s.replace(a,b,n)
# rojos con cuero, no de juguete
r("local CU, CUO, CR = P(190, 26, 32), P(122, 14, 20), P(238, 230, 214)","local CU, CUO, CR = P(152, 34, 36), P(104, 20, 24), P(226, 216, 196)")
r("local R1, R2 = P(196, 28, 34), P(150, 16, 24)","local R1, R2 = P(158, 36, 38), P(116, 22, 26)")
r("ovalo(CF(0, 0, .15), V(2.0, 2.0, 2.0), P(36, 16, 18), TEL)","ovalo(CF(0, -.16, -.34), V(1.60, 1.76, 1.78), P(26, 14, 16), TEL)")
r("CF(0, .56, -.98), V(.50, .62, .44)","CF(0, .60, -.98), V(.86, .60, .46)"); r("CF(0, .56, -1.17), V(.34, .05, .07), P(255, 176, 168), CUE, .25)","CF(0, .72, -1.18), V(.30, .04, .05), P(236, 150, 140), CUE, .35)")
r("V(.10, .80, .16), P(255, 170, 160), CUE, .45)","V(.07, .62, .12), P(230, 140, 130), CUE, .5)")
r("P(196, 34, 40) }, { -6.7","P(164, 38, 42) }, { -6.7"); r("P(170, 40, 34)","P(146, 44, 38)",0)
# vidrio: la calle a contraluz sin quemar
r("Z + 9, Z + 9.4, P(246, 206, 142), NEO","Z + 9, Z + 9.4, P(172, 146, 112), NEO"); r("P(214, 160, 104), NEO, 0, 0, false) end -- la calle","P(138, 108, 80), NEO, 0, 0, false) end -- la calle")
r("P(255, 226, 168):Lerp(P(226, 178, 116), h(n, 21)), VID, .30 + .45 * h(n, 22)","P(232, 216, 184):Lerp(P(196, 168, 128), h(n, 21)), VID, .35 + .40 * h(n, 22)")
# estrella de verdad
r("local function vario(","""local function estrella(cf, R, g, c, m) -- cinco puntas, en el plano XY de cf
	local ri = R * .40 local d, b = ri * cos(pi / 5), ri * sin(pi / 5) local H = R - d
	for i = 0, 4 do local q = cf * A(0, 0, i * 2 * pi / 5) for s = -1, 1, 2 do cuna(q * CF(s * b / 2, d + H / 2, 0) * A(0, s * -pi / 2, 0), V(g, H, b), c, m).CastShadow = false end end
	cil(cf * A(pi / 2, 0, 0), g * .98, d * 2.06, c, m, 0, 0, false)
end
local function vario(""")
i=s.index("	for i = 0, 4 do local a = i / 5 * 2 * pi for s = -1, 1, 2 do cuna(CF(0, .026, RZ)"); j=s.index("\n",i)
s=s[:i]+"	estrella(CF(0, .022, RZ) * A(-pi / 2, 0, 0), 2.45, .03, P(240, 232, 210), TEL)"+s[j:]
r("for i = 0, 4 do pieza(CF(x, -1.30, K + .21) * A(0, 0, i * 2 * pi / 5) * CF(0, .22, 0), V(.16, .46, .03), CR, TEL) end","estrella(CF(x, -1.30, K + .21), .50, .05, CR, TEL)")
r("for i = 0, 4 do pieza(CF(0, 0, .2) * A(0, 0, i * 2 * pi / 5) * CF(0, .92, 0), V(.6, 1.9, .05), P(232, 240, 255), NEO, .1, 0, false) end","estrella(CF(0, 0, .2), 1.95, .06, P(206, 220, 246), NEO)")
r("P(22, 52, 128), NEO, 0, 0, false) for i = 0, 6","P(20, 38, 84), NEO, 0, 0, false) for i = 0, 6"); r("P(24, 56, 136), NEO, 0, 0, false) estrella","P(20, 38, 84), NEO, 0, 0, false) estrella"); r("P(60, 120, 230), NEO, .4, 0, false) end cil","P(48, 84, 160), NEO, .5, 0, false) end cil"); r(".06, 5.4, P(232, 240, 255), NEO, .1",".06, 5.4, P(206, 220, 246), NEO, .1")
# estadio: la gente se lee
r("P(96, 130, 214), 56, .85, 74, false)","P(126, 156, 226), 60, 2.6, 80, false)")
r("local ROP = { P(34, 44, 78), P(62, 40, 58), P(28, 58, 78), P(70, 62, 60), P(44, 50, 66), P(80, 36, 44) }","local ROP = { P(58, 74, 124), P(104, 70, 96), P(50, 98, 124), P(126, 112, 104), P(80, 90, 116), P(136, 66, 72) }")
r("P(120, 92, 84):Lerp(P(60, 46, 50), h(k, 77))","P(196, 152, 132):Lerp(P(104, 78, 74), h(k, 77))"); r("P(34, 40, 58) else P(28, 34, 50), HOR)","P(52, 60, 84) else P(42, 50, 72), HOR)")
r("estadio = { a = C3(.13, .16, .27), o = C3(.13, .16, .27)","estadio = { a = C3(.17, .20, .32), o = C3(.17, .20, .32)")
r("P(196, 40, 44) else NG) end end for _, x in { 3.2","P(150, 44, 46) else NG) end end for _, x in { 3.2")
# muelle
r("cuna(CF(-3.10, 2.24, z - .15) * A(0, pi, 0),","cuna(CF(-3.10, 2.24, z - .15),"); r("cuna(CF(-3.10, 2.24, z + .15), V(","cuna(CF(-3.10, 2.24, z + .15) * A(0, pi, 0), V(")
r("bola(CF(0, 2.04, -5.12), .34, P(214, 176, 92)","bola(CF(0, 2.04, -5.12), .22, P(190, 156, 84)")
# sin sombra donde no se nota: menos trabajo
r("M.HE = HE","M.HE = HE\nlocal SINS = { estadio = true, costa = true }")
r("HE[q[1]] = L L = nil end end\nend","if SINS[q[1]] then for _, o in L.p do o.CastShadow = false end end HE[q[1]] = L L = nil end end\nend")
r("q[2]() HE[cual] = L L = nil","q[2]() if SINS[cual] then for _, o in L.p do o.CastShadow = false end end HE[cual] = L L = nil")
open(f,'w').write(s)
