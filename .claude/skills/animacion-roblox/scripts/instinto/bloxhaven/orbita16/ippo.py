# IPPO: arma ReplicatedStorage.Movimiento.Ippo (motor, escenas, pelea, aura) y lo registra. Correr después de auras.py
import re,sys,os
sys.path.insert(0,'/tmp/claude-0/s/948791003206/scratchpad/o16'); import pelea_i
S='/tmp/claude-0/s/948791003206/scratchpad/o16/'; R='ReplicatedStorage__Movimiento__'
def lee(n,p=R):
    for d in ('juego/','src/'):
        f=S+d+p+n+'.luau'
        if os.path.exists(f): return open(f).read()
    raise SystemExit('falta '+n)
def limpio(n,p=R): return open(S+'src/'+p+n+'.luau').read() # del juego entregado, sin tocar
def nuevo(n,s): open(S+'nuevo/'+R+'Ippo__'+n+'.luau','w').write(s)
def pone(n,s,p=R): open(S+'juego/'+p+n+'.luau','w').write(s)
def r(s,a,b,n=1):
    assert s.count(a)==n,(s.count(a),a[:100]); return s.replace(a,b)
for i in ('','1','2','3','4','5'): nuevo('Datos'+i,open(S+f'ippo/Datos{i}.luau').read())
nuevo('Golpes',open(S+'ippo/Golpes.luau').read())
nuevo('Gente','-- la gente dibujada es la misma del Instinto\nreturn require(script.Parent.Parent:WaitForChild("Instinto"):WaitForChild("Gente"))\n')
nuevo('Sonidos','''-- LOS SONIDOS DE IPPO: pegá acá el número de cada audio cuando los tengas subidos (0 = todavía no está; mientras tanto suenan los efectos del juego).
return {
	despertar = 0, -- 9-ippo-despertar
	ulti = 0, -- 10-ippo-ulti
	aura = 78200059640756, -- el zumbido de aura que ya estaba subido
}
''')
s=lee('Gojo__Cuerpos'); s=r(s,'if t >= M.D.e.despertar.fin - 1e-3 or (h.solo and t >= h.t1 - 1e-3) then','if t >= h.t1 - 1e-3 then'); nuevo('Cuerpos',s)
# --- pinceles: los del infinito más el óvalo (guantes, casco, bolsa)
s=lee('Gojo__Fx')
s=r(s,'if n == "bloque" or n == "cilindro" or n == "bola" then','if n == "bloque" or n == "cilindro" or n == "bola" or n == "ovalo" then')
s=r(s,'p.Shape = if n == "bloque" then','p.Shape = if n == "bloque" or n == "ovalo" then')
s=r(s,'p.BottomSurface = Enum.SurfaceType.Smooth\n','p.BottomSurface = Enum.SurfaceType.Smooth\n\t\t\tif n == "ovalo" then local m = Instance.new("SpecialMesh") m.MeshType = Enum.MeshType.Sphere m.Parent = p end\n'); nuevo('Fx',s)
# --- dibujos: los de Gojo, con los golpes blancos y azules del Instinto
ids=lee('Gojo__Ids'); ins=lee('Instinto__Ids')
def cam(m):
    k=re.search(r'^\s*'+m.group(1)+r' *= *(\d+)',ins,re.M); return m.group(0) if not k else f'{m.group(1)} = {k.group(1)}'
ids=re.sub(r'\b(i_\w+) = (\d+)',cam,ids); nuevo('Ids',ids)
s=lee('Instinto__Impacto')
s=r(s,'P(222, 240, 255), P(150, 206, 255), P(80, 136, 255), P(126, 96, 246), P(10, 11, 32)','P(255, 244, 222), P(255, 220, 150), P(84, 146, 255), P(255, 96, 80), P(10, 11, 32)')
s=r(s,'{ P(28, 70, 255), P(110, 190, 255), P(232, 246, 255) }','{ P(38, 92, 255), P(255, 196, 96), P(255, 250, 236) }'); nuevo('Impacto',s)
# --- aura
s=lee('Gojo__Aura'); a=s.index('-- orbe de poder y chispazo'); cab=s[:a].replace('-- EL AURA DE GOJO','-- EL AURA DE IPPO')
q=open(S+'aura_i.luau').read(); q=q[:q.index('-- punto del ∞: de frente')]
nuevo('Aura',cab+q+'''-- el aura en capas que rodean el cuerpo (Movimiento/Auras): azul, blanco y rojo en ∞, llamas propias y vapor
local Ca = require(game:GetService("ReplicatedStorage"):WaitForChild("Movimiento"):WaitForChild("Auras"))
function M.cintas(g, x, y, z, t, k, w, n, sem, tapa) Ca.cintas(F, g, x, y, z, t, k, w, n, sem, tapa) end
function M.aura(q, cam, t, o)
	o = o or {} local d = (q.cf[1].Position - cam.Position).Magnitude if d < 1.7 then M.contorno(q.o or q, cam, nil) return end
	if o.g ~= false then M.contorno(q.o or q, cam, (o.g or clamp(.045 + .002 * d, .055, .12)) * min(1, (o.k or 1) * 1.2)) end
	Ca.ippo(F, q, cam, t, o)
end
return M
''')
# --- escenas
L=lee('Gojo__Escenas').split('\n'); s='\n'.join(L[:413])
s=r(s,'-- GOJO, las dos escenas: despertar (41,8 s) y ulti (52,4 s).','-- IPPO, las dos escenas: despertar (25,6 s) y ulti, el Dempsey Roll (35,4 s).')
s=r(s,'M.FIN = { despertar = 41.8, ulti = 52.4 }','M.FIN = { despertar = 25.6, ulti = 35.4 }')
s=r(s,'local ult\nlocal function ambiente','''CIU.junta = { n = 1.25, con = .16, sat = .10, bloom = .85, um = 1.06 } CIU.modoI = { n = .9, con = .10, sat = .08, bloom = .7, um = 1.08 }
CIU.ringo = { n = 1.6, con = .18, sat = .12, bri = -.03, bloom = .7, um = 1.10 } CIU.oliva = { n = 1.5, con = .16, sat = -.08, bri = -.03, bloom = .65, um = 1.10 } CIU.cierra = { n = 1.6, con = .20, sat = .06, bloom = .95, um = 1.03 }
local ult\nlocal function ambiente''')
pie=lee('Gojo__Escenas'); pie=pie[pie.index('function M.termina()'):]
s+='''
-- las tomas del entrenamiento se filman muy arriba de la ciudad; desde que junta fuerza (18,83 s) y toda la ulti pasan donde está parado
local ALTO = { despertar = { { 0, 18.83 } }, ulti = {} }
function M.alto(esc, t) for _, q in ALTO[esc] do if t >= q[1] and t < q[2] then return true end end return false end
local function sube(esc, t) if S.base then S.raiz = if M.alto(esc, t) then S.base + V(0, 340, 0) else S.base end end
'''+open(S+'esc_i.luau').read().rstrip()+'\n'+open(S+'esc_u.luau').read().rstrip()+'\n'+pie
s=r(s,'local chispazo = Au.chispazo\n','local chispazo = Au.chispazo\nrequire(script.Parent.Parent:WaitForChild("Auras")).pone(F) -- F.largo, F.corto y F.choque\n')
nuevo('Escenas',s)
# --- motor
s=lee('Gojo__Motor')
for a,b in (('-- GOJO, el motor','-- IPPO, el motor'),('M.CINE = 41.8','M.CINE = 25.6'),('M.PEGA = 2.93','M.PEGA = 22.68'),('M.CIELO = 17','M.CIELO = 1.2'),('M.DUR = { a = 52.4 }','M.DUR = { a = 35.4 }'),('M.col = P(132, 122, 255)','M.col = P(255, 190, 92)'),('P(150, 130, 255)','P(255, 214, 150)')): s=r(s,a,b)
s=re.sub(r'^M\.NOCHE = \{.*$','M.NOCHE = { col = M.col, cu = P(12, 22, 62), a = P(98, 100, 132), o = P(94, 98, 134), b = .55, s = P(10, 18, 66), e = 0, ac = P(24, 38, 84), ad = P(12, 24, 76), den = .15, haz = 1.2, sat = .05, con = .14, tin = P(255, 246, 232) }',s,flags=re.M)
s=re.sub(r'^M\.HONDA = \{.*$','M.HONDA = { col = M.col, cu = P(6, 10, 32), a = P(86, 88, 116), o = P(82, 84, 114), b = .34, s = P(6, 10, 44), e = 0, ac = P(12, 20, 48), ad = P(8, 14, 42), den = .17, haz = 1.3, sat = .03, con = .16, tin = P(255, 242, 224) }',s,flags=re.M)
s=s.replace('GOJO','IPPO').replace('"Gojo','"Ippo')
a=s.index('	despertar = { { .1, "viento"'); b=s.index('\n}\nlocal function suelto')
def L_(q): return '{ '+', '.join('{ %g, "%s", %g, %g }'%x for x in q)+' }'
de=[(.05,'viento',.6,1.1),(1.32,'bum',.7,1.2),(2.03,'seco',.4,1.4),(2.2,'seco',.4,1.5),(2.37,'seco',.4,1.4),(2.54,'seco',.4,1.5),(3.62,'obtura',.6,.7),(4,'obtura',.5,.9),(7.86,'seco',.9,.8),(8.18,'seco',.5,1),(8.54,'seco',.5,1),(10.36,'silbo',.5,1.3),(10.7,'silbo',.5,1.4),(11.04,'silbo',.6,1.2),(12.6,'silbo',.7,1),(13.28,'silbo',.6,1.2),(14,'viento',.5,.8),(18.3,'bum',1,.7),(18.3,'grave',.9,.8),(19.3,'carga',.7,.9),(20.8,'sube',.7,.9),(22.68,'bum',1,.6),(22.7,'rayo',.7,.9),(23.5,'seco',.8,1.1),(23.84,'bum',.9,.9)]
ul=[(.1,'bum',1,.8),(.12,'seco',1,.8),(.5,'viento',.6,.8),(6.5,'silbo',.5,1.2),(7.6,'sube',.6,.8),(9.8,'viento',.5,.7),(11.2,'carga',.7,.9),(14.9,'sube',.8,1.1)]+[(round(15.05+.341*k,3),'seco' if k%2 else 'bum',.8,.9+.02*k) for k in range(17)]+[(20.6,'viento',.8,.6),(21.24,'bum',1,.6),(24.5,'bum',1,.55),(26.6,'carga',.9,.8),(29.72,'bum',1,.5),(29.72,'grave',1,.6),(29.74,'rayo',.8,.8),(30.17,'seco',.9,.7),(32.98,'grave',.8,.8),(34.52,'sube',.7,1.1)]
s=s[:a]+'	despertar = '+L_(de)+',\n	ulti = '+L_(ul)+','+s[b:]
# los guantes van puestos en el modo, despierto o no
s=r(s,'	if propio and not va then S.luces[1][1].CFrame','	if d < 160 then Au.guantes(cf, 3, 4, q.p[3].Size.Y, q.p[4].Size.Y) end\n	if propio and not va then S.luces[1][1].CFrame')
nuevo('Motor',s)
nuevo('Pelea',pelea_i.hace(lee('Instinto__Pelea'),r))
print('ippo: piezas listas')
# ================= registro
OC='oc_vuelve_g = { "El dominio vuelve en ", "Domain back in ", "O domínio volta em " } }; local SUF = { instinto = "_i", gojo = "_g" }'
s=lee('JuegoOculto')
s=r(s,'gojo = require(script.Parent:WaitForChild("Gojo"):WaitForChild("Motor")) }','gojo = require(script.Parent:WaitForChild("Gojo"):WaitForChild("Motor")), ippo = require(script.Parent:WaitForChild("Ippo"):WaitForChild("Motor")) }')
s=r(s,'local D3 = { "instinto", "gojo" }; local ES3 = { instinto = true, gojo = true }','local D3 = { "instinto", "gojo", "ippo" }; local ES3 = { instinto = true, gojo = true, ippo = true }')
s=r(s,'gojo = require(script.Parent.Gojo:WaitForChild("Pelea")) }','gojo = require(script.Parent.Gojo:WaitForChild("Pelea")), ippo = require(script.Parent.Ippo:WaitForChild("Pelea")) }')
s=r(s,'gojo = MO.gojo.CIELO }','gojo = MO.gojo.CIELO, ippo = MO.ippo.CIELO }')
s=r(s,'gojo = "o_gojo" }; local ICU = { tridente = "corazon", instinto = "ulti", gojo = "ulti" }','gojo = "o_gojo", ippo = "o_ippo" }; local ICU = { tridente = "corazon", instinto = "ulti", gojo = "ulti", ippo = "ulti" }')
s=r(s,'gojo = require(script.Parent.Gojo:WaitForChild("Sonidos")).aura };','gojo = require(script.Parent.Gojo:WaitForChild("Sonidos")).aura, ippo = require(script.Parent.Ippo:WaitForChild("Sonidos")).aura };')
s=r(s,OC,'oc_vuelve_g = { "El dominio vuelve en ", "Domain back in ", "O domínio volta em " },\n	oc_cora_p = { "DEMPSEY ROLL LISTO", "DEMPSEY ROLL READY", "DEMPSEY ROLL PRONTO" }, oc_carga_p = { "El Dempsey Roll se carga pegando", "Land hits to charge the Dempsey Roll", "Acerte golpes para carregar o Dempsey Roll" }, oc_modo_p = { "Ippo  ·  puro boxeo", "Ippo  ·  pure boxing", "Ippo  ·  puro boxe" }, oc_vuelve_p = { "El Dempsey Roll vuelve en ", "Dempsey Roll back in ", "O Dempsey Roll volta em " } }; local SUF = { instinto = "_i", gojo = "_g", ippo = "_p" }')
s=r(s,'gojo = MO.gojo.NOCHE }','gojo = MO.gojo.NOCHE, ippo = MO.ippo.NOCHE }')
s=r(s,'or MO.gojo.capaPelea()','or MO.gojo.capaPelea() or MO.ippo.capaPelea()')
s=r(s,'gojo = { base = .05, des = .15 } }','gojo = { base = .05, des = .15 }, ippo = { base = .045, des = .12 } }')
pone('JuegoOculto',s)
Q='ServerScriptService__'
s=limpio('Oculto',Q)
s=r(s,'local PODERES = { tridente = true, instinto = true, gojo = true }','local PODERES = { tridente = true, instinto = true, gojo = true, ippo = true }')
s=r(s,'gojo = B.cineG }; local PEGA','gojo = B.cineG, ippo = B.cineP }; local PEGA'); s=r(s,'gojo = B.pegaG }','gojo = B.pegaG, ippo = B.pegaP }')
s=r(s,'gojo = { a = B.ultiG } }','gojo = { a = B.ultiG }, ippo = { a = B.ultiP } }'); pone('Oculto',s,Q)
s=limpio('JuegoBalance'); s=r(s,'B.OCULTO = { cineG','B.OCULTO = { cineP = 25.6, pegaP = 22.68, ultiP = 35.4, -- IPPO: lo mismo que Gojo\n	cineG'); pone('JuegoBalance',s)
s=limpio('JuegoElenco')
s=r(s,'M.L = { -- sólo los poderes que existen de verdad en el juego\n','''M.L = { -- sólo los poderes que existen de verdad en el juego
	{ id = "ippo", en = 500, r = 2, oc = "ippo", col = C3(255, 178, 84), n = { "Ippo", "Ippo", "Ippo" }, d = { "Puro boxeo y corazón. Ulti: Dempsey Roll", "Pure boxing and heart. Ultimate: Dempsey Roll", "Puro boxe e coração. Ulti: Dempsey Roll" } },
''')
s=r(s,'[3] = { col = C3(255, 84, 92)','[2] = { col = C3(255, 190, 96), n = { "Poder oculto", "Hidden power", "Poder oculto" } }, [3] = { col = C3(255, 84, 92)'); pone('JuegoElenco',s)
# --- guante 3D: sirve de ícono, emblema y miniatura (no hace falta subir dibujos)
s=limpio('Estilo','ReplicatedFirst__')
s=r(s,'function M.foto(o, k) local id = M.IM[k];','''-- el guante de Ippo: en vez de un dibujo, el modelo 3D adentro de la imagen. Toma el color y la transparencia de la imagen que lo contiene
local BOL = { { 0, .10, 0, 1.62, 1.60, 1.60, 1 }, { 0, .50, -.10, 1.54, 1.10, 1.40, 2 }, { 0, .14, -.46, 1.38, 1.20, .92, 1 }, { -.62, -.10, -.50, .56, 1.12, .66, 2, .16 }, { -.41, -.10, -.50, .10, 1.06, .74, 3, .16 }, { 0, -.62, 0, 1.44, .50, 1.44, 1 }, { 0, -.98, 0, 1.54, .40, 1.54, 4 }, { .30, .74, -.50, .46, .20, .16, 5, .3 }, { .34, .34, -.88, .34, .52, .12, 5, .1 } }
local CUE = { C3(214, 26, 34), C3(238, 52, 52), C3(120, 10, 20), C3(246, 244, 240), C3(255, 206, 198) }
function M.guante(o, si)
	local v = o:FindFirstChild("_guante") if not si then if v then v.Visible = false end return end
	pcall(function() o.ImageContent = Content.none end) o.Image = "" if v then v.Visible = true return end
	v = n("ViewportFrame", { Name = "_guante", BackgroundTransparency = 1, Size = U2(1, 0, 1, 0), ZIndex = o.ZIndex, Ambient = C3(150, 140, 160), LightColor = C3(255, 250, 240), LightDirection = Vector3.new(-.5, -1, .7) }, nil)
	local g = CFrame.Angles(.12, .42, -.30)
	for _, q in BOL do local p = n("Part", { Anchored = true, Color = CUE[q[7]], Material = Enum.Material.SmoothPlastic, Size = Vector3.new(q[4], q[5], q[6]), CFrame = g * CFrame.new(q[1], q[2], q[3]) * CFrame.Angles(0, 0, q[8] or 0) }, v) n("SpecialMesh", { MeshType = Enum.MeshType.Sphere }, p) end
	local c = n("Camera", { FieldOfView = 22, CFrame = CFrame.lookAt(Vector3.new(0, .15, -7.4), Vector3.new(0, -.06, 0)) }, v) v.CurrentCamera = c
	local function igual() v.ImageColor3 = o.ImageColor3 v.ImageTransparency = o.ImageTransparency v.ZIndex = o.ZIndex end igual() for _, k in { "ImageColor3", "ImageTransparency", "ZIndex" } do o:GetPropertyChangedSignal(k):Connect(igual) end
	v.Parent = o
end
function M.foto(o, k) if string.sub(k, -5) == "_ippo" then M.guante(o, true) return o end if o:FindFirstChild("_guante") then M.guante(o, false) end local id = M.IM[k];'''); pone('Estilo',s,'ReplicatedFirst__')
s=limpio('Iconos'); s=r(s,'local function pinta(o, k) local z = SUE[k]; if z then esp[o] = nil;','local function pinta(o, k) if k == "o_ippo" then esp[o] = nil; require(game:GetService("ReplicatedFirst"):WaitForChild("Estilo")).guante(o, true); return elseif o:FindFirstChild("_guante") then o._guante.Visible = false end; local z = SUE[k]; if z then esp[o] = nil;')
s=r(s,'return I[k] ~= nil or SUE[k] ~= nil end','return I[k] ~= nil or SUE[k] ~= nil or k == "o_ippo" end'); pone('Iconos',s)
s=limpio('JuegoTienda')
s=r(s,'local OC = { gojo =','local OC = { ippo = { tor = { 10, -26, 0 }, ca = { -12, 24 }, bi = { 96, -14, 0 }, bd = { 74, -16, 0 }, pi_ = { 18, 8 }, pd = { -18, 10 }, y = -.08 }, gojo =')
s=r(s,'	E.tri = {}; for _, q in','	E.gua = {}; for i = 1, 2 do local o = n("Part", { Size = V(1.62, 1.95, 1.66), Color = NEG, Material = Enum.Material.SmoothPlastic, Anchored = true, CFrame = CF(0, -90, 0) }, E.vp); n("SpecialMesh", { MeshType = Enum.MeshType.Sphere }, o); E.gua[i] = o end\n	E.tri = {}; for _, q in')
s=r(s,'local hay = q.oc == "tridente";','for i, o in E.gua do o.CFrame = if q.oc == "ippo" then c[i + 2] * CF(0, -1, 0) else CF(0, -90, 0) end; local hay = q.oc == "tridente";'); pone('JuegoTienda',s)
print('ippo: registrado')
