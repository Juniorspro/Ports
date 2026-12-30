import re
S='/tmp/claude-0/s/948791003206/scratchpad/o19/'
f=S+'fuente/Auras.luau'; s=open(f).read()
def c(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:90]); s=s.replace(a,b)
K=lambda *z: "NumberSequence.new({ "+", ".join("NumberSequenceKeypoint.new(%s, %s)"%(a,b) for a,b in z)+" })"
# 1 · puntas que se deshacen en el aire
i=s.index("	local PIEL = "); j=s.index("\n",i); s=s[:i]+"	local PIEL = "+K((0,.72),(.14,.34),(.34,.05),(.72,0),(.92,.85),(1,1))+" -- la punta se deshace en el aire y el pie nace de la luz: nada queda recortado"+s[j:]
i=s.index("	local NUCLEO = "); j=s.index("\n",i); s=s[:i]+"	local NUCLEO = "+K((0,.70),(.16,.30),(.40,.04),(.50,0),(.72,.42),(.86,.96),(1,1))+s[j:]
# 2 · sombra de color que sigue el contorno (borde blando) y luz según la profundidad
c("for z = 1, 3 do local i = Instance.new(\"ImageLabel\")","for z = 1, 4 do local i = Instance.new(\"ImageLabel\")")
c("i.ZIndex = z if z == 1 then","i.ZIndex = if z == 4 then 1 else z if z == 1 then")
c("else i.Size = U2(.5, .8333) local d","else i.Size = if z == 4 then U2(.60, .95) else U2(.5, .8333) if z == 4 then i.Position = U2(.5, .455) end local d")
c("function F.llama(art, f, base, an, y, l, op, da, cam, tin, glo, gop, wm)","function F.llama(art, f, base, an, y, l, op, da, cam, tin, glo, gop, wm, som, luz)")
c("if o.gc ~= glo then o.gc = glo o.i[1].ImageColor3 = glo end","if o.gc ~= glo then o.gc = glo o.i[1].ImageColor3 = glo o.i[4].ImageColor3 = glo:Lerp(BL, .25) end local lu = floor((luz or 1) * 12 + .5) if o.lu ~= lu then o.lu = lu local g = Color3.new(lu / 12, lu / 12, lu / 12) o.i[2].ImageColor3 = g o.i[3].ImageColor3 = g end")
c("for z = 2, 3 do local kk = k + z - 2 kk =","for z = 2, if som then 4 else 3 do local kk = if z == 4 then k + 2 else k + z - 2 kk =")
c("i3.ImageTransparency = 1 - op * min(1, u * 2)","i3.ImageTransparency = 1 - op * min(1, u * 2) o.i[4].ImageTransparency = if som then 1 - op * som else 1")
# 3 · corrientes: energía con volumen que sube y se dobla (cintas 3D con el dibujo corriendo adentro)
c("	-- tela de fuego que sube sola","""	-- CORRIENTE: energía que sube y se dobla en 3D. La onda viaja del pie a la punta y el dibujo corre por adentro: no hay cuadros ni bordes, se ve llena desde cualquier lado.
	local vz, uv = {}, 0 local ini5, fin5 = F.ini, F.fin
	function F.ini() ini5() uv = 0 end
	function F.fin() fin5() for i = uv + 1, #vz do local o = vz[i] if o.on then o.on = false o.h.Enabled = false end end end
	local OPA = {} for k = 0, 20 do local v = 1 - k / 20 local function m(q) return v + (1 - v) * q end OPA[k] = { NumberSequence.new({ NumberSequenceKeypoint.new(0, 1), NumberSequenceKeypoint.new(.35, m(.25)), NumberSequenceKeypoint.new(1, v) }), NumberSequence.new({ NumberSequenceKeypoint.new(0, v), NumberSequenceKeypoint.new(.45, m(.35)), NumberSequenceKeypoint.new(1, 1) }) } end
	local function hilo(a, da, b, db, w0, w1, col, op, forma, luz, tex, vel, z)
		local k = floor(clamp(op, 0, 1) * 20 + .5) if k < 1 then return end uv += 1 local o = vz[uv]
		if not o then
			local p = Instance.new("Part") p.Name = "v" p.Size = V(.1, .1, .1) p.Transparency = 1 p.Anchored = true p.CanCollide = false p.CanTouch = false p.CanQuery = false p.CastShadow = false p.Parent = F.raiz
			local x, y = Instance.new("Attachment"), Instance.new("Attachment") x.Parent = p y.Parent = p local q = Instance.new("Beam") q.Attachment0 = x q.Attachment1 = y q.FaceCamera = true q.Segments = 10 q.LightInfluence = 0 q.Brightness = 1 q.TextureMode = Enum.TextureMode.Stretch q.TextureLength = 1 q.Parent = p
			o = { p = p, a = x, b = y, h = q } vz[uv] = o
		end
		local q = o.h if not o.on then o.on = true q.Enabled = true end
		local function eje(d) local x = d.Unit local r = if abs(x.Y) > .98 then Vector3.xAxis else Vector3.yAxis local zz = x:Cross(r).Unit return x, zz:Cross(x), zz end
		o.p.CFrame = CF(a) local x, y, zz = eje(da) o.a.CFrame = CFrame.fromMatrix(V(), x, y, zz) x, y, zz = eje(db) o.b.CFrame = CFrame.fromMatrix(b - a, x, y, zz)
		q.CurveSize0 = da.Magnitude q.CurveSize1 = db.Magnitude q.Width0 = w0 q.Width1 = w1
		if o.tx ~= tex then o.tx = tex q.Texture = tex end if o.c ~= col then o.c = col q.Color = col end if o.le ~= luz then o.le = luz q.LightEmission = luz end if o.v ~= vel then o.v = vel q.TextureSpeed = vel end if o.z ~= z then o.z = z q.ZOffset = z end
		local kk = k * 10 + forma if o.k ~= kk then o.k = kk q.Transparency = OPA[k][forma] end
	end
	function F.corriente(p, dir, lado, fue, l, w, fas, am, op, c0, c1, luz, tex, vel) -- c0: del pie a la mitad · c1: de la mitad a la punta
		if op < .04 or l < .3 then return end dir = dir.Unit
		local s1, s2, s3 = am * sin(fas), am * 1.5 * sin(fas - 1.4), am * 2.2 * sin(fas - 2.8)
		local m, e = p + dir * (l * .45) + lado * s2 * .7 + fue * (l * .05), p + dir * l + lado * s3 - fue * (l * .10) local d0 = dir * (l * .15) + lado * (s1 * .3) + fue * (l * .04) local dm = dir * (l * .15) + lado * ((s3 - s1) * .16)
		hilo(p, d0, m, dm, w * .75, w, c0, op, 1, luz, tex, vel, 0) hilo(m, dm * 1.2, e, dir * (l * .16) + lado * ((s3 - s2) * .4) - fue * (l * .06), w, w * .35, c1, op, 2, luz, tex, vel, 0)
	end
	-- tela de fuego que sube sola""")
# 4 · dibujo «H»: resplandor blando (luz de adentro y bruma)
c('elseif p[1] == "E" then if o.h[z] ~= 0','elseif p[1] == "H" then if o.h[z] ~= 0 then o.h[z] = 0 i.Image = "rbxassetid://118593821617495" i.ImageRectOffset = V2(0, 0) i.ImageRectSize = V2(0, 0) end\n			elseif p[1] == "E" then if o.h[z] ~= 0')
c('elseif p[1] == "E" then NADA','elseif p[1] == "E" or p[1] == "H" then NADA')
open(f,'w').write(s)
# --- la gota
s=open(f).read()
c("	for w, m in Z.muro do\n","""	local ab = 0 -- la propia se abre en el medio cuando te movés o pegás (se juega con la cámara atrás: no puede tapar lo de adelante); quieto, arde entera
	if o.clave and o.clave == YO then
		local mv = vel.Magnitude / 7 for i = 3, 6 do local b = q.cf[i] if b then local r = q.cf[1]:PointToObjectSpace(b.Position) local r0 = MIO[i] if r0 then mv = max(mv, (r - r0).Magnitude / max(1 / 240, t - (MIO.t or t)) / 9) end MIO[i] = r end end
		local dt = clamp(t - (MIO.t or t), 0, .1) MIO.t = t if mv > 1 then MIO.q = 1.3 else MIO.q = max(0, (MIO.q or 0) - dt) end MIO.a = (MIO.a or 0) + ((if MIO.q > 0 then 1 else 0) - (MIO.a or 0)) * min(1, dt * (if MIO.q > 0 then 7 else 2)) ab = MIO.a * fr2
	end
	local der = V(-mh.Z, 0, mh.X) local function ventana(s, r, ade) return 1 - .78 * ab * clamp(-ade * 2.5, 0, 1) * clamp((3.0 - abs(s:Dot(der)) * r) / 1.4, 0, 1) end
	-- luz de adentro: el cuerpo está parado en el corazón del fuego
	F.petalo(Z.luzin, c + V(0, -1.2 * e, 0) + mh * 1.5 * e, der, ARR, 11 * e, 12.5 * alto * (1 + .06 * pu), 0, k * .62 * (1 - .5 * ab) * fr2, false, cam)
	for w, m in Z.muro do
""")
c("* (if ade > .2 then cerca else 1) if op < .03 then continue end\n			local l","* (if ade > .2 then cerca else 1) * ventana(s, m.r, ade) if op < .03 then continue end\n			local l")
c("m.asp / LLA[m.art].asp) end","m.asp / LLA[m.art].asp, if rico and not m.suelo then .34 else nil, .80 + .20 * clamp(.5 + .7 * ade, 0, 1)) end")
c("	-- 2 · las llamas: cada una","""	-- 1b · corrientes: la energía que corre entre los dibujos, con curva y profundidad de verdad
	local ncr = if rico then Z.nc or 8 elseif full then 5 else 3 for i = 1, ncr do
		local a = (i + .3 * h(i, 351)) / ncr * 6.283 - t * .35 local s = V(cos(a), 0, sin(a)) local ade = -s:Dot(mh) * fr2 local b = .5 - .5 * ade local alz = if b < .5 then .875 * (b * 2) ^ 1.7 else 1 - (1 - b) ^ 3
		local r = 2.0 + 1.1 * h(i, 352) local l = Z.cl * alto * cor * (.22 + .78 * alz) * (.8 + .35 * h(i, 353)) * (1 + .10 * pu) local op = k * Z.co * (1 - .35 * clamp(ade * 2, 0, 1)) * (if ade > .2 then cerca else 1) * ventana(s, r, ade)
		F.corriente(c + s * r * e, ARR + s * (.10 + .5 * arr ^ 2) - va, V(-s.Z, 0, s.X), s, l, (2.0 + 1.3 * h(i, 354)) * e * (.5 + .5 * alz), t * (3.2 + 1.2 * h(i, 355)) + i * 1.9, l * .045, op, Z.c0, Z.c1, .30, VELO, 1.1 + .5 * h(i, 356))
	end
	-- 1c · llamitas que se sueltan de la punta y se deshacen subiendo, por todos lados
	if full and Z.fue then for i = 1, if rico then 9 else 4 do local L = .7 + .5 * h(i, 361) local x = t / L + h(i, 362) local cu = floor(x) local u = x - cu local j = i + cu * 31 % 853 local a = h(j, 363) * 6.283 local s = V(cos(a), 0, sin(a)) local ade = -s:Dot(mh) * fr2
		local l = (1.3 + 1.5 * h(j, 364)) * e * (1 - .55 * u) local p = c + s * (2.4 + 1.3 * h(j, 365)) * e + V(0, Z.cl * alto * (if ade > .1 then .10 else .42) * (.6 + .8 * h(j, 366)) + 4.2 * e * u, 0) - va * 3 * u local y = (ARR + s * .35 + V(-s.Z, 0, s.X) * .5 * sin(t * 4 + i)).Unit
		F.petalo(Z.fue, p, y:Cross(cam.Position - p).Unit, y, l * .62, l, t * 1.4 + i * .3, k * min(1, u * 6) * (1 - u) ^ .8 * ventana(s, 2.6, ade), i % 2 == 0, cam) end end
	-- 2 · las llamas: cada una""")
c("	F.fogonazo(pos + V(0, .6, 0)","	-- bruma encendida al ras del piso, por delante: junta todas las capas\n	if suelo and fr2 > .3 then F.petalo(Z.luzba, c + V(0, -1.5 * e, 0) - mh * 3.6 * e, der, ARR, 12 * e, 4.6 * e, 0, k * .50 * fr2 * cerca, false, cam) end\n	F.fogonazo(pos + V(0, .6, 0)")
c("local function gota(F, q, cam, t, o, Z)","local VELO = \"rbxassetid://90046104051586\" local MIO = {} local lp = game:GetService(\"Players\").LocalPlayer local YO = lp and tostring(lp.UserId) or \"-\"\nlocal function gota(F, q, cam, t, o, Z)")
def ck(*k): return "ck("+", ".join("P(%d, %d, %d)"%x for x in k)+")"
def H(a): return '{ { "H", %s, 1, 1, 1 } }'%ck(a,a)
D={"ZA":("cl = 10.5, co = .62, c0 = %s, c1 = %s, luzin = %s, luzba = %s,"%(ck((255,196,90),(255,110,34)),ck((255,110,34),(220,20,16)),H((255,92,26)),H((255,120,40))),None),
"ZI":("nc = 6, cl = 7.6, co = .58, c0 = %s, c1 = %s, luzin = %s, luzba = %s,"%(ck((255,226,130),(255,160,50)),ck((255,160,50),(250,84,20)),H((255,140,40)),H((255,170,70))),None),
"ZG":("nc = 9, cl = 12.0, co = .66, c0 = %s, c1 = %s, luzin = %s, luzba = %s,"%(ck((214,236,255),(120,180,255)),ck((150,190,255),(90,90,255)),H((70,110,255)),H((120,170,255))),1),
"ZJ":("nc = 9, cl = 11.4, co = .66, c0 = %s, c1 = %s, luzin = %s, luzba = %s,"%(ck((255,170,255),(190,90,255)),ck((190,90,255),(80,40,255)),H((120,50,255)),H((190,90,255))),1)}
for n,(t,fue) in D.items():
    if fue:
        i=s.index("local %s = {"%n); m=re.search(r"\{ capas = (\{.*?\} \}), n = 8, r = 3\.3",s[i:]); t+=" fue = "+m.group(1)+","
    c("local %s = { muro"%n,"local %s = { %s muro"%(n,t))
c("local L = { ARO,","local L = { ARO, 90046104051586,")
open(f,'w').write(s)
