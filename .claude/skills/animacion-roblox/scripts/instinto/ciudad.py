import re
p='../ui3/lugar/Escenas.luau'; s=open(p).read()
def c(a,b,n=1):
    global s
    assert s.count(a)>=1,a[:80]; 
    if n: assert s.count(a)==n,(s.count(a),a[:80])
    s=s.replace(a,b)
c('''local ult
local function ambiente(n, extra)
	local a = AMB[n]
''','''-- En el juego la escena pasa en el lugar de la pelea: el fondo no se cambia, sólo la luz. n = cuánta noche (0 nada, 1 la del modo, 2 la más honda), igual para todos;
-- lo demás es la mirada de los que están en la escena. Los blancos y negros se dibujan sobre el lugar de verdad: «papel» lo deja como tinta sobre blanco.
local CIU = {
	dia = { n = 0, con = .06, sat = .04, bloom = .3, um = 1.5 }, canon = { n = 1, con = .12, sat = .06, bloom = .7, um = 1.05 }, poder = { n = 1.2, con = .16, sat = .10, bloom = .9, um = 1.05 }, modo = { n = 1, con = .10, sat = .04, bloom = .7, um = 1.08 },
	vacio = { n = 0, con = .80, sat = -1, bri = .40, bloom = .1, um = 3 }, niebla = { n = 0, con = .45, sat = -1, bri = .34, bloom = .2, um = 2.4 },
	tubo = { n = 1.25, con = .20, sat = -.66, bloom = 1.1, um = .98 }, lejos = { n = 1.35, con = .22, sat = -.34, bloom = 1.05, um = .98 }, instinto = { n = 1.45, con = .22, sat = 0, bloom = 1, um = 1.02 }, noche = { n = 1.5, con = .18, sat = .12, bloom = 1, um = 1.0 },
	negro = { n = 2, con = .20, sat = -.35, bloom = .9, um = 1.08 }, bn = { n = 1.6, con = .42, sat = -1, bloom = .9, um = 1.08 },
}
local ult
local function ambiente(n, extra)
	if S.ciudad then
		local a = CIU[n]
		if ult ~= n then ult = n S.noche = a.n S.cc.TintColor = P(255, 255, 255) S.cc.Contrast = a.con S.cc.Saturation = a.sat S.bloom.Intensity = a.bloom S.bloom.Threshold = a.um end
		S.cc.Brightness = (a.bri or 0) + (extra or 0)
		return
	end
	if n == "dia" then n = "canon" end
	local a = AMB[n]
''')
c('''M.ambiente = ambiente
''','''M.ambiente = ambiente
local function claro_() if not S.ciudad then Li.FogStart = 900 Li.FogEnd = 4000 end end
''')
s=re.sub(r'Li\.FogStart = 900 Li\.FogEnd = 4000(?! end end)','claro_()',s)
c('''	local dir = (pos - cam.Position)
	local p = cam.Position + dir.Unit * (dir.Magnitude + d)''','''	if S.ciudad then transp = 1 - (1 - (transp or 0)) * .26 negro = nil end -- se ve el lugar a través
	local dir = (pos - cam.Position)
	local p = cam.Position + dir.Unit * (dir.Magnitude + d)''')
c('local function telonP(t, transp, z, color, vel) F.','local function telonP(t, transp, z, color, vel) if S.ciudad then transp = 1 - (1 - transp) * .30 end F.')
c('local function telonP2(t, transp, z, color) F.','local function telonP2(t, transp, z, color) if S.ciudad then transp = 1 - (1 - transp) * .30 end F.')
c('''	local m = S.mCrater
''','''	g = g or S.ciudad and .62
	local m = S.mCrater
''')
c('local function frente(n, t, y, h_, transp, color) F.','local function frente(n, t, y, h_, transp, color) if S.ciudad then return end F.')
c('''		ambiente("canon")
		local k = ss(1.35, 1.77, t)''','''		ambiente("dia")
		local k = ss(1.35, 1.77, t)''')
c('ambiente(if u < 0 then "canon" elseif t < 4.75','ambiente(if u < 0 then "dia" elseif t < 4.75')
open(p,'w').write(s)
