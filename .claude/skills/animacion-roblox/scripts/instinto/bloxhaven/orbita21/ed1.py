# ÓRBITA 21 · auras: (1) las de fuego dejan ver (más transparentes y más bajas adelante) (2) la del Instinto es tinta blanca, negra y azul pegada al cuerpo
S='/tmp/claude-0/s/948791003206/scratchpad/'
s=open(S+'o19/fuente/Auras.luau').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:70],s.count(a)); s=s.replace(a,b)
# 1 · velo: cuánto se ve cada aura jugando (la propia menos que las ajenas) y cuánto pierde lo que queda por delante del cuerpo
r('function Au.riqueza()','Au.VELO = { mia = .46, otra = .56, cine = .80 }; Au.FRENTE = .62 -- jugando se ve a través; en las cinemáticas, casi entera\nfunction Au.riqueza()')
r('local e, k = o.e or 1, o.k or 1 local pos = q.cf[1].Position local dm','local e, k = o.e or 1, (o.k or 1) * (if not o.clave then Au.VELO.cine elseif o.clave == YO then Au.VELO.mia else Au.VELO.otra) local pos = q.cf[1].Position local dm')
r('return 1 - .80 * ab * clamp(.2 - ade * 2.5, 0, 1) * clamp((4.6 - abs(s:Dot(der)) * r) / 1.6, 0, 1) end','return (1 - .80 * ab * clamp(.2 - ade * 2.5, 0, 1) * clamp((4.6 - abs(s:Dot(der)) * r) / 1.6, 0, 1)) * (1 - Au.FRENTE * clamp(ade * 1.8, 0, 1)) end')
i=s.index('function Au.goku(F, q, cam, t, o)'); j=s.index('function Au.gojo('); k=s.index('function Au.ippo(')
GO='''-- EL AURA DIVINA (Órbita 21): nada de fogata alrededor. Es tinta viva pegada al cuerpo: manchas negras que asoman por el borde, azul encendido encima y puntos blancos,
--   venas que caminan por la ropa, latigazos cortos que se sueltan y gotas. Sólo blanco, negro y azul. Cada mancha nace en un punto de la piel, así que sirve desde cualquier lado.
local TAM = { V(2, 2, 1), V(1.2, 1.2, 1.2), V(1, 2, 1), V(1, 2, 1), V(1, 2, 1), V(1, 2, 1) }
local NG, AZ1, AZ2, CE, BL_ = P(4, 6, 14), P(18, 74, 255), P(8, 34, 196), P(120, 196, 255), P(250, 252, 255)
local MAN = {
	{ { "s", ck(NG, NG, P(6, 10, 30)), 1, 1, 1 }, { "s", ck(AZ2, AZ1), .56, .60, .95, 3 } }, -- negra con el corazón azul
	{ { "s", ck(NG, NG), 1, 1, .96 } }, -- negra entera
	{ { "s", ck(AZ1, AZ2), 1, 1, .96 }, { "s", ck(CE, AZ1), .70, .74, .95, 2 }, { "s", ck(BL_, BL_), .36, .44, 1, 4 } }, -- azul con el centro blanco
	{ { "s", ck(CE, AZ1), 1, 1, .95 }, { "s", ck(BL_, P(226, 240, 255)), .68, .72, 1, 2 } }, -- blanca con el borde celeste
}
local LUZA = { { "H", ck(AZ1, AZ1), 1, 1, 1 } } local LUZB = { { "H", ck(P(214, 236, 255), P(150, 206, 255)), 1, 1, 1 } } local ESTR = { { "E", ck(BL_, P(190, 224, 255)), 1, 1, 1 } }
local NUM = { 11, 7, 7, 7, 6, 6 }
function Au.goku(F, q, cam, t, o)
	if (o.k or 1) < .02 then return end Au.pone(F) Au.monta(F)
	local e, k = o.e or 1, o.k or 1 local pos = q.cf[1].Position local dm = pos - cam.Position local d = dm.Magnitude local mira = if d > .01 then dm / d else V(0, 0, -1) local piso = o.piso or pos.Y - 3 local vel = o.vel or V()
	local suelo, full, ce = pos.Y - piso < 5.5, (o.n or 60) > 24, "x" .. (o.clave or "") local rico = full and Au.riqueza() > 1 local der = mira:Cross(ARR) der = if der.Magnitude > .05 then der.Unit else V(1, 0, 0) local arr2 = der:Cross(mira)
	do local y = os.clock() CERCA[ce] = y local nv = 0 for q, x in CERCA do if y - x < .3 then nv += 1 elseif y - x > 5 then CERCA[q] = nil end end if nv > 2 and o.clave ~= YO then rico = false end end
	local pu = exp(-3.4 * (t / 1.45 % 1)) local fu = if o.furia then 1.35 else 1 local va = vel * .022
	-- luz de atrás: poca, para que la silueta se recorte
	F.petalo(LUZA, pos - arr2 * 4.6 * e + mira * 1.1 * e, der, arr2, 7.6 * e * fu, 9.2 * e * (1 + .05 * pu), 0, k * (.34 + .10 * pu), false, cam)
	F.petalo(LUZB, pos + V(0, .2 * e, 0) - arr2 * 1.6 * e + mira * .9 * e, der, arr2, 5.0 * e, 5.6 * e, 0, k * (.30 + .16 * pu), false, cam)
	-- 1 · manchas: nacen en la piel, crecen para afuera y se deshacen en un tercio de segundo
	for b = 1, 6 do local cf = q.cf[b] if not cf then continue end local tm = TAM[b] * e
		for i = 1, if rico then NUM[b] elseif full then math.ceil(NUM[b] * .6) else 2 do
			local se = b * 37 + i local L = .34 + .30 * h(se, 501) local x = t / L + h(se, 502) local cu = floor(x) local u = x - cu local j = se + cu * 53 % 991
			local a = h(j, 503) * 6.283 local di = V(cos(a), 0, sin(a)) local n = cf:VectorToWorldSpace(di) local fr = -n:Dot(mira) local p = cf * V(di.X * tm.X * .52, (h(j, 504) - .46) * tm.Y, di.Z * tm.Z * .52)
			local z = h(j, 505) local ti = if z < .26 then 1 elseif z < .44 then 2 elseif z < .80 then 3 else 4 local ne = ti < 3
			local op = k * min(1, u * 7) * min(1, (1 - u) * 2.8) * (if fr > .35 then (if ne then .16 else .34) else 1)
			local y = (n - mira * n:Dot(mira)) * .85 + arr2 * (.50 + .65 * h(j, 506)) - va if y.Magnitude < .1 then y = arr2 end y = y.Unit
			local l = ((if ne then 2.35 else 1.75) + 1.35 * h(j, 507)) * e * fu * (.62 + .48 * fre(u)) * (1 + .16 * pu) * (if ti == 4 then .72 else 1)
			F.petalo(MAN[ti], p + mira * (if ne then .55 elseif ti == 3 then .30 else .12) * e - y * (.36 * l), y:Cross(cam.Position - p).Unit, y, l * (1.0 + .4 * h(j, 508)), l, j * .37 + t * .5, op, j % 2 == 0, cam)
		end
	end
	-- 2 · venas: rayitas que caminan por la ropa, del lado que se ve
	local function vena(p, dir, nor, l, w, col, op, j, negra)
		local s = dir:Cross(nor).Unit local a = p for z = 1, 4 do local b = p + dir * (l * z / 4) + s * ((h(j + z, 511) - .5) * .62 * e) * (if z == 4 then .4 else 1) local m = (b - a) * .33 local w0, w1 = w * (1.1 - .22 * z), if z == 4 then .01 else w * (.9 - .20 * z)
			if negra then F.tramo(a, m, b, m, w0 * 2.0, w1 * 2.0, NG, 1 - op, 0, 0, true) else F.tramo(a, m, b, m, w0 * 2.6, w1 * 2.6, col, 1 - .62 * op, 1, 0) F.tramo(a, m, b, m, w0, w1, BL_, 1 - op, 1.05, 0, true) end a = b end
	end
	for i = 1, if rico then 8 elseif full then 4 else 0 do local x = t * (2.6 + .8 * h(i, 521)) + i * .37 local cu = floor(x) local u = x - cu local j = i + cu * 61 % 953 local b = 1 + floor(h(j, 522) * 5.99) if b == 2 then b = 1 end local cf = q.cf[b] if not cf then continue end
		local tm = TAM[b] * e local lo = cf:VectorToObjectSpace(-mira) local fz = abs(lo.Z) * tm.X > abs(lo.X) * tm.Z local nl = if fz then V(0, 0, if lo.Z > 0 then 1 else -1) else V(if lo.X > 0 then 1 else -1, 0, 0) local wi = if fz then tm.X else tm.Z
		local pl = nl * ((if fz then tm.Z else tm.X) * .5 + .05) + (if fz then V((h(j, 523) - .5) * wi * .8, 0, 0) else V(0, 0, (h(j, 523) - .5) * wi * .8)) + V(0, (h(j, 524) - .5) * tm.Y * .7, 0) local an = h(j, 525) * 6.283 local la = if fz then V(cos(an), sin(an), 0) else V(0, sin(an), cos(an))
		vena(cf * pl, cf:VectorToWorldSpace(la), cf:VectorToWorldSpace(nl), (.7 + .8 * h(j, 526)) * e, .065 * e, AZ1, k * (1 - u) ^ .6, j, h(j, 527) < .36) end
	-- 3 · latigazos: se despegan de la silueta, se enroscan y desaparecen
	for i = 1, if rico then 4 elseif full then 2 else 1 do local x = t * (1.35 + .5 * h(i, 531)) + i * .29 local cu = floor(x) local u = x - cu local j = i + cu * 67 % 929 if u > .62 then continue end u /= .62
		local lado = if h(j, 532) < .5 then -1 else 1 local p = pos + der * lado * (1.5 + .4 * h(j, 533)) * e + arr2 * (3.2 * h(j, 534) - 1.5) * e + mira * (h(j, 535) - .6) * e local an, gi = (if lado > 0 then 0 else pi) + (h(j, 536) - .3) * 1.4 * lado, (if h(j, 537) < .5 then 1 else -1) * (1.0 + 1.0 * h(j, 538))
		local ne = h(j, 539) < .42 local lt = (1.5 + 1.1 * h(j, 540)) * e * fre(u * 2.4) / 6 local a = p for z = 1, 6 do local di = der * cos(an) + arr2 * sin(an) local b = a + di * lt + arr2 * (h(j + z, 541) - .5) * .30 * e local m = (b - a) * .33 local g0, g1 = (1 - (z - 1) / 6) * .13 * e, (1 - z / 6) * .13 * e + .005 local op = k * (1 - u) ^ .7
			if ne then F.tramo(a, m, b, m, g0 * 1.5, g1 * 1.5, NG, 1 - op, 0, 0, true) else F.tramo(a, m, b, m, g0 * 2.6, g1 * 2.6, AZ1, 1 - .6 * op, 1, 0) F.tramo(a, m, b, m, g0, g1, BL_, 1 - op, 1.05, 0, true) end a = b an += gi * .62 end end
	-- 4 · gotas de tinta y chispitas blancas que suben
	for i = 1, if rico then 14 elseif full then 7 else 3 do local L = .7 + .6 * h(i, 551) local x = t / L + h(i, 552) local cu = floor(x) local u = x - cu local j = i + cu * 71 % 907 local a = h(j, 553) * 6.283 local r = (1.1 + 1.5 * fre(u) * (.5 + .7 * h(j, 554))) * e local p = pos + V(cos(a) * r, (4.6 * h(j, 555) - 2.6 + 1.5 * u * u) * e, sin(a) * r) - va * 2 * u
		local z = h(j, 556) local w = (.045 + .075 * h(j, 557)) * e * min(1, u * 8) * (1 - u) ^ .5 if w > .02 then F.esf(p, w, if z < .45 then NG elseif z < .78 then AZ1 else P(206, 226, 246), 0, if z < .45 then Enum.Material.SmoothPlastic else nil) end end
	if rico then for i = 1, 5 do local L = .9 + .6 * h(i, 561) local x = t / L + h(i, 562) local cu = floor(x) local u = x - cu local j = i + cu * 43 % 887 local a = h(j, 563) * 6.283 local w = (.7 + .7 * h(j, 564)) * e * sin(pi * u) local p = pos + V(cos(a) * 2.1 * e, (5 * h(j, 565) - 2.2 + u) * e, sin(a) * 2.1 * e) if w > .12 then F.petalo(ESTR, p - arr2 * w * .5, der, arr2, w, w, 0, k * .9, false, cam) end end end
	if suelo then local c = V(pos.X, piso, pos.Z) F.piso("halo", CF(c + V(0, .06, 0)), 7.5 * e, AZ1, 1 - (.36 + .12 * pu) * k) if full then local u = t / 1.45 % 1 if u < .6 then u /= .6 F.pisodib(ARO, CF(c + V(0, .12, 0)) * A(pi / 2, 0, 0), (3 + 5 * fre(u)) * e, CE, 1 - .30 * k * (1 - u) ^ 1.4) end end end
	F.fogonazo(pos + V(0, .6, 0) - mira * .6, P(120, 180, 255), (.34 + .16 * pu) * k, 10 * e)
end
'''
s=s[:i]+GO+s[k:]
# el poder borrado ya no lleva aura propia
a=s.index('local ZJ = {'); b=s.index('local ZI = {'); s=s[:a]+s[b:]
b=s.index('local ZG = {'); c=s.index('local ZI = {'); s=s[:b]+s[c:]
s=s.replace('Ippo es fuego de la tierra; Asgore, fuego de rey; Gojo, fuego de las estrellas; Goku UI, fuego divino.','Ippo es fuego de la tierra; Asgore, fuego de rey; Goku UI, tinta divina pegada al cuerpo.')
for d in ('o21/juego/ReplicatedStorage__Movimiento__Auras.luau','o19/fuente/../../o21/Auras.luau'): open(S+d,'w').write(s)
print('auras',len(s))
