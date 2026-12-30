# Parches de la Órbita 17 sobre los guiones de la 16: carga recortada + segunda pantalla (poderes)
import re,os,sys
T='o17/todo/'; O='o17/juego/'
RS='ReplicatedStorage__Movimiento__'
def lee(n): 
    return open(T+n+'.luau').read()
def pon(n,s): open(O+n+'.luau','w').write(s)
def cam(s,a,b,n=1):
    assert s.count(a)>=1,(a[:90],s.count(a)); assert n==0 or s.count(a)==n,(a[:90],s.count(a)); return s.replace(a,b)
# --- cada poder dice qué dibujos y qué sonidos usa
for k in ('Gojo','Ippo','Instinto'):
    n=RS+k+'__Motor'; s=lee(n)
    filtro='if not USA[n] and not USA[string.gsub(n, "_?%d$", "")] then continue end ' if k!='Instinto' else ''
    s=cam(s,'function M.prepara()\n','function M.imagenes() local r = {} for n, id in require(script.Parent:WaitForChild("Ids")) do '+filtro+'r[#r + 1] = id end return r end -- lo que hay que tener bajado antes de despertar\nfunction M.sonidos() local r = {} for _, id in SON do if type(id) == "number" and id > 0 then r[#r + 1] = id end end return r end\nfunction M.prepara()\n')
    pon(n,s)
n=RS+'PoderOculto__Motor'; s=lee(n)
s=cam(s,'function M.prepara()\n','''-- lo que hay que tener bajado antes de despertar: las láminas (RecImg, claves po:), los dibujos de los golpes y las dos pistas
function M.imagenes()
    local r={} for _,id in require(script.Parent:WaitForChild("Golpe"):WaitForChild("Ids")) do r[#r+1]=id end
    local Rec=require(game:GetService("ReplicatedFirst"):WaitForChild("Rec"))
    for _,n in {"Rayas","Nervio","Aguja","Sello","Falla","Picos0","Estela0","Rizo0","Filo0","Corona0","Corona1","Corona2","Rayado","Alma","Brillo","Resplandor","Onda","Hoguera","Tajo0","Tajo1","Polvo0","Cometa0"} do local c=Rec.uno("po:"..n) if c then r[#r+1]=c.Uri end end
    return r
end
function M.sonidos() return {M.AUDIO,M.AUDIO2} end
function M.prepara()
'''); pon(n,s)
n=RS+'JuegoOculto'; s=lee(n)
s=cam(s,'M.MO = MO; M.PE = PE','M.MO = MO; M.PE = PE; M.AURA_ = AURA\nfunction M.armaYa() M.arme = M.arme or {}; for n, m in MO do if not M.arme[n] and m.listo() then M.arme[n] = true; PE[n].armar(D, m); PE[n].empieza() end end end -- la pelea de cada poder, apenas su escena está lista')
s=cam(s,'M.arme = M.arme or {}; for n, m in MO do if not M.arme[n] and m.listo() then M.arme[n] = true; PE[n].armar(D, m); PE[n].empieza() end end\n\t-- la cinem','M.armaYa()\n\t-- la cinem'); pon(n,s)
# --- la portada: segunda pantalla
n='ReplicatedFirst__Portada'; s=lee(n)
s=cam(s,'"El personaje más raro sale 1 vez cada 1.000.000 de tiradas.", "The rarest character shows up once every 1,000,000 rolls.", "O personagem mais raro aparece 1 vez a cada 1.000.000 de rolagens."','"El personaje más raro sale 1 vez cada 10 cuatrillones de tiradas.", "The rarest character shows up once every 10 septillion rolls.", "O personagem mais raro aparece 1 vez a cada 10 septilhões de rolagens."')
s=cam(s,'function M.salida(t, f, desplaza)','function M.salida(t, f, desplaza, arriba)')
s=cam(s,'Position = U2(1, -34 - (desplaza or 0), 1, -34)','Position = U2(1, -34 - (desplaza or 0), 1, -34 - (arriba or 0))')
s=cam(s,'local abierta = false; local fin','local abierta = false; local fin; local alza = 0')
s=cam(s,'local cx, cy = BX + 158, A - 46 - 172 - 112','local cx, cy = BX + 158, A - 46 - 172 - 112 - alza')
s=cam(s,'function M.quita() for',open('o17/fuente/poderes.luau').read()+'function M.quita() for'); pon(n,s)
# --- el cliente
n='StarterPlayer__StarterPlayerScripts__Cliente'; s=lee(n)
s=cam(s,'"JuegoRed", "JuegoCarga" }','"JuegoRed", "JuegoCarga", "JuegoCargaPoder" }')
s=cam(s,'X.JuegoCarga.antes(Rec) end end','X.JuegoCarga.antes(Rec) end end; if X.JuegoCargaPoder and not (Auto and not Auto.inicio) then X.JuegoCargaPoder.baja() end')
s=cam(s,'puntos = { inicio, JI and JI.lugar or inicio }, mods = MODS,','puntos = { inicio, JI and JI.lugar or inicio }, mods = MODS, alPaso = X.JuegoCargaPoder and X.JuegoCargaPoder.prepara,')
s=cam(s,' if completo ~= true then return end\n',''' if completo ~= true then return end
 -- segunda pantalla: despertares, ultis, golpes y auras, completos antes de jugar
 if Po and X.JuegoCargaPoder then
  local bien, er = xpcall(X.JuegoCargaPoder.corre, debug.traceback, { Po = Po, Tx = Tx })
  if not bien then warn("MOV ERROR pantalla de poderes " .. tostring(er)) end
 end
'''); pon(n,s)
# --- los efectos: sólo las familias que se ven; las otras 33 las reemplazaron los dibujos (AuraFx) y se arman recién si alguien las pide
n=RS+'Fx'; s=lee(n)
s=cam(s,' local falta, inicial, resto = {}, {}, {}\n',''' local falta, inicial, resto = {}, {}, {}; local duermen = {}
''')
s=cam(s,'''  local q = FX_INICIAL[D.n[h.e][1]] and inicial or resto
  q[#q+1] = h
''','''  local nom = D.n[h.e][1]
  if D.id and not VIVAS[nom] then local g = duermen[nom]; if not g then g = {}; duermen[nom] = g end; g[#g+1] = h; continue end
  local q = FX_INICIAL[nom] and inicial or resto
  q[#q+1] = h
''')
s=cam(s,' M.total = #cola; M.inicialTotal = #inicial\n',''' if D.id then for _, h in resto do inicial[#inicial+1] = h end; resto = {} end -- las del cuadro de impacto también entran en la primera pantalla: después quedarían atrás de todo el mapa
 M.total = #inicial + #resto; M.inicialTotal = #inicial
''')
s=cam(s,' function M.continua()\n',' function M.despierta(nom) local g = duermen[nom]; if not g then return end; duermen[nom] = nil; M.total += #g; fase(g, false, 2) end\n function M.continua()\n')
s=cam(s,'function M.cargar(R, carpeta, aviso)','local VIVAS = { rajas = true, erizo = true, estrella = true, destello = true, nova = true, charco = true, esquirla = true, luz = true, pua = true, tinta = true } -- las mallas que se ven en los cuadros de impacto\nfunction M.cargar(R, carpeta, aviso)')
s=cam(s,'if not M.listo[n] then return nil end; o = o or {}; local ti = M.tier; local esP = false','if not M.listo[n] then if M.despierta then M.despierta(n) end; return nil end; o = o or {}; local ti = M.tier; local esP = false')
# las mallas del cuadro de impacto no esperan a que terminen los reintentos de una malla que no bajó
s=cam(s,'if fondo or not fondoPedido or not M.inicialFinalizado then return end','if fondo or not fondoPedido then return end')
s=cam(s,'if inicial_ then resto[#resto+1] = h end; continue end','if inicial_ then if fondo then task.delay(4, fase, { h }, false, 1) else resto[#resto+1] = h end end; continue end')
pon(n,s)
# --- la carga: listas recortadas
import json
J=open('o16/src/'+RS+'JuegoCarga.luau').read()
usa={}
for l in open('o17/mapa_usa.tsv'):
    p=l.rstrip('\n').split('\t'); usa[p[0]]=(p[1],p[2] if len(p)>2 else '')
fuera=set(open('o17/fuera_nombre.txt').read().split()) if os.path.exists('o17/fuera_nombre.txt') else set()
def bloque(n):
    i=J.index('local %s = {'%n); j=J.index('\n}',i); return i,j+2,re.findall(r'\d{8,16}',J[i:j])
img=set(open('o17/img_usa.txt').read().split()); fx=set(open('o17/fx_usa.txt').read().split())
quita=[]
for nom,ok in (('MAP',lambda x:x in usa and usa[x][1]!='reflejo' and x not in fuera),('FX',lambda x:x in fx),('IMG',lambda x:x in img)):
    i,j,L=bloque(nom); Q=[x for x in L if ok(x)]; print(nom,len(L),'→',len(Q))
    J=J[:i]+'local %s = {\n'%nom+''.join('  '+', '.join(Q[k:k+12])+',\n' for k in range(0,len(Q),12))+'}'+J[j:]
J=cam(J,'-- IDs publicados que ya pertenecían al juego. Manifiesto extraído de campos\n-- id/ide originales de Mapa/FxD y RecImg; no contiene nuevos recursos externos.','-- Sólo lo que el juego de hoy usa: las mallas puestas en el plano de la ciudad, los efectos que se tocan y las láminas que se piden.\n-- (Antes estaba todo lo de las islas, la playa, las ultis viejas y las auras de los trece poderes: 9.654 recursos.) Lo que no esté acá igual baja solo cuando se pide.')
J=cam(J,'No escanear 9.690 al entrar.','')
J=cam(J,' -- Completar el catálogo no depende de que flota/FX finalicen o la UI conteste.\n',''' -- Primero lo de los despertares y las ultis (JuegoCargaPoder); el resto de la ciudad espera a que termine.
 local Cp = script.Parent:FindFirstChild("JuegoCargaPoder"); Cp = Cp and require(Cp); local tp = os.clock()
 while Cp and Cp.va and not Cp.fin and not a.cancel and os.clock() - tp < 60 do task.wait(.2) end
 local Ef = script.Parent:FindFirstChild("Fx"); Ef = Ef and require(Ef) -- y las mallas de los golpes, que si no quedan atrás de toda la ciudad
 while Ef and Ef.inicialFinalizado == false and not a.cancel and os.clock() - tp < 90 do task.wait(.2) end
 -- Completar el catálogo no depende de que flota/FX finalicen o la UI conteste.
''')
J=cam(J,'  local now = os.clock()\n  if suma ~= ultimo','  if q.alPaso and q.mods.lista and q.mods.f == q.mods.n then pcall(q.alPaso) end -- mientras baja la ciudad se van armando las escenas de los poderes\n  local now = os.clock()\n  if suma ~= ultimo')
J=cam(J,'add(INICIAL, "img", esenciales)','add(INICIAL, "img", esenciales); M.INICIAL_ = INICIAL')
J=cam(J,'if E.assets.lista and not E.assets.running and E.assets.f<E.assets.n then nota','if not q.alPaso and E.assets.lista and not E.assets.running and E.assets.f<E.assets.n then nota') # lo que falte de los menús lo termina la segunda pantalla
J=cam(J,'cg_mapa = { "Ciudad y geometría de entrada", "City and entry geometry", "Cidade e geometria inicial" }','cg_mapa = { "Ciudad", "City", "Cidade" }')
J=cam(J,'cg_red = { "Preparando interfaz inicial", "Preparing entry interface", "Preparando interface inicial" }','cg_red = { "Menús", "Menus", "Menus" }')
pon(RS+'JuegoCarga',J)
open('o17/nuevo/'+RS+'JuegoCargaPoder.luau','w').write(open('o17/fuente/JuegoCargaPoder.luau').read())
# ─── calles: los autos sólo por asfalto y las 12 esquinas que estaban cortadas
CI='ReplicatedStorage__Ciudad__'
n=CI+'Relieve'; s=lee(n)
s=cam(s,'local function calle(c0, r0, c1, r1) if c0 == c1 then return AV[c0 * 100 + min(r0, r1)] == true end; return CA[min(c0, c1) * 100 + r0] == true end; M.calle = calle',
'''local function calle(c0, r0, c1, r1) if c0 == c1 then local r = min(r0, r1); if (c0 == 3 or c0 == 4) and r >= 5 and r <= 9 then return false end; return AV[c0 * 100 + r] == true end; return CA[min(c0, c1) * 100 + r0] == true end; M.calle = calle -- 3 y 4, de 5 a 9, es el parque: ahí no hay asfalto
function M.fija(c, r) return FIJAS[c * 100 + r] == true end -- al este y al norte de estas manzanas la calle es la ancha de antes
-- esquinas en L: a la cuadra de afuera le faltaba su cuarto de asfalto. Se completa con una loza al ras del pasto y una rampa corta hasta la calle
local ESQ, RA, AZ = {}, 1.8, .66; for c = 0, 7 do for r = 0, 14 do local s, n, o, e = calle(c, r - 1, c, r), calle(c, r, c, r + 1), calle(c - 1, r, c, r), calle(c, r, c + 1, r); if s ~= n and o ~= e then ESQ[c * 100 + r] = { c * PX, r * PY, o and 1 or -1, s and 1 or -1 } end end end; M.ESQ = ESQ
function M.alza(X, Z) -- cuánto sube el asfalto (studs) en ese punto por la loza de la esquina
	local x, y = X / S, -Z / S; local q = ESQ[floor(x / PX + .5) * 100 + floor(y / PY + .5)]; if not q then return 0 end; local a, b = (x - q[1]) * q[3], (y - q[2]) * q[4]; if a > 9 or b > 4.5 then return 0 end
	return max(0, 1 - max(-a, 0) / RA - max(-b, 0) / RA) * AZ end
function M.esquinas(raiz) -- arma las lozas una sola vez
	local f = Instance.new("Folder"); f.Name = "Esquinas"; local C3 = Color3.new; local ASF, COR = C3(.505, .525, .56), C3(.75, .735, .70); local BA = -.6; local AL = BA + AZ
	local function pinta(p, col, mat) p.Anchored = true; p.CanCollide = false; p.CanTouch = false; p.CanQuery = false; p.CastShadow = false; p.Material = mat; p.Color = col; p.TopSurface = Enum.SurfaceType.Smooth; p.BottomSurface = Enum.SurfaceType.Smooth; p.Parent = f; return p end
	local function caja(x0, y0, x1, y1, z, g, col, mat) local p = Instance.new("Part"); p.Size = V(abs(x1 - x0) * S, g, abs(y1 - y0) * S); p.CFrame = CFrame.new((x0 + x1) / 2 * S, z - g / 2, -(y0 + y1) / 2 * S); return pinta(p, col, mat) end
	local function rampa(a, b, w) local p = Instance.new("Part"); local d = b - a; local l = V(-d.Z, 0, d.X).Unit; local u = l:Cross(d.Unit); if u.Y < 0 then u = -u; l = -l end; p.Size = V(d.Magnitude + .06, .3, w); p.CFrame = CFrame.fromMatrix((a + b) / 2 - u * .15, d.Unit, u, d.Unit:Cross(u)); return pinta(p, ASF, Enum.Material.Asphalt) end
	local function triang(a, b, c) local ab, ac, bc = b - a, c - a, c - b; local p, q, r = ab:Dot(ab), ac:Dot(ac), bc:Dot(bc); if p > q and p > r then c, a = a, c elseif q > r and q > p then a, b = b, a end; ab, ac, bc = b - a, c - a, c - b; local de = ac:Cross(ab).Unit; local up = bc:Cross(de).Unit; local at = bc.Unit; local h = abs(ab:Dot(up))
		local w1 = Instance.new("WedgePart"); w1.Size = V(.1, h, abs(ab:Dot(at))); w1.CFrame = CFrame.fromMatrix((a + b) / 2, de, up, at); pinta(w1, ASF, Enum.Material.Asphalt); local w2 = Instance.new("WedgePart"); w2.Size = V(.1, h, abs(ac:Dot(at))); w2.CFrame = CFrame.fromMatrix((a + c) / 2, -de, up, -at); pinta(w2, ASF, Enum.Material.Asphalt) end
	for _, q in ESQ do local x, y, i, j = q[1], q[2], q[3], q[4]; local A = Enum.Material.Asphalt; local function m(a, b, z) return V((x + a * i) * S, z, -(y + b * j) * S) end
		caja(x, y, x + 9 * i, y + 4.5 * j, AL, .5, ASF, A)
		rampa(m(-RA, 2.25, BA + .02), m(0, 2.25, AL), 4.5 * S); rampa(m(4.5, -RA, BA + .02), m(4.5, 0, AL), 9 * S); triang(m(0, 0, AL - .05), m(-RA, 0, BA - .03), m(0, -RA, BA - .03))
		caja(x + 9 * i, y - .02 * j, x + 9.3 * i, y + 4.8 * j, .16, .8, COR, Enum.Material.Concrete); caja(x - .02 * i, y + 4.5 * j, x + 9 * i, y + 4.8 * j, .16, .8, COR, Enum.Material.Concrete) end
	f.Parent = raiz; return f end''')
s=cam(s,'if x < g.x0 or x > g.x1 or y < g.y0 or y > g.y1 then return ZC end','if x < g.x0 or x > g.x1 or y < g.y0 or y > g.y1 then return ZC + M.alza(x * S, -y * S) / S end')
pon(n,s)
n=CI+'Ciudad'; s=lee(n)
s=cam(s,'M.calle = M.Re.calle; local I = require(Mp:WaitForChild("Indice"))','M.calle = M.Re.calle; M.Re.esquinas(raiz); local I = require(Mp:WaitForChild("Indice"))')
pon(n,s)
n=RS+'JuegoAutos'; s=lee(n)
a=s.index('local function esq(c, r) return V(c * Ci.PX - 6'); b=s.index('local function sigue(q) -- qué calle toma'); 
s=s[:a]+'''local function mundo(x, y) local X, Z = x * S, -y * S; return V(X, ZR, Z) end
-- Hay dos anchos: junto a las manzanas de antes la avenida va de -21 a 9 m (con cantero al medio) y la calle de -10,5 a 4,5; en el campo abierto la avenida va de -9 a 9 y la calle de -4,5 a 4,5. El carril sale siempre del ancho verdadero de esa cuadra
local function vA(c, r) return Ci.Re.fija(c - 1, r) end; local function vC(c, r) return Ci.Re.fija(c, r - 1) end
local function oeste(c, r) return (tramo(c, r - 1, c, r) and vA(c, r - 1) or tramo(c, r, c, r + 1) and vA(c, r)) and 21 or 9 end -- hasta dónde llega el cruce hacia el oeste y hacia el sur
local function sur(c, r) return (tramo(c - 1, r, c, r) and vC(c - 1, r) or tramo(c, r, c + 1, r) and vC(c, r)) and 10.5 or 4.5 end
local function recta(c0, r0, c1, r1)
	local PX, PY = Ci.PX, Ci.PY; local av = c0 == c1; local A, B; if av then
		local r = min(r0, r1); local vi = vA(c0, r); local X = c0 * PX; local y0, y1 = r * PY + 7.5, (r + 1) * PY - sur(c0, r + 1) - 3; local function sale(k) return tramo(c0, k, c0, k + 1) and vA(c0, k) ~= vi end -- en el cruce que sigue cambia el ancho: se va corriendo de carril desde antes
		if r1 > r0 then local x = X + (vi and 1.9 or 2.3); A, B = V(x, y0, 0), V(x, y1, 0) else local x = X - (vi and 15.6 or 6.7); local z = X - (vi and 12.7 or 7.1); A, B = V(sale(r + 1) and z or x, y1, 0), V(sale(r - 1) and z or x, y0, 0) end
	else local c = min(c0, c1); local vi = vC(c, r0); local Y = r0 * PY; local x0, x1 = c * PX + 12, (c + 1) * PX - oeste(c + 1, r0) - 3; if c1 > c0 then local y = Y - (vi and 6.6 or 2.25); A, B = V(x0, y, 0), V(x1, y, 0) else local y = Y + (vi and 1.25 or 2.25); A, B = V(x1, y, 0), V(x0, y, 0) end end
	return { a = mundo(A.X, A.Y), b = mundo(B.X, B.Y), len = (B - A).Magnitude * S, c0 = c0, r0 = r0, c1 = c1, r1 = r1, av = av } end
'''+s[b:]
s=cam(s,'local c; local cr = da.X * db.Z - da.Z * db.X; if abs(cr) < .1 then','local c; local cr = da.X * db.Z - da.Z * db.X; local w0 = n.a - q.b; local lat = w0 - da * w0:Dot(da); if da:Dot(db) > .9 and lat.Magnitude > 1 then return { cu = true, ese = lat, a = q.b, b = n.a, c = (q.b + n.a) / 2, len = w0.Magnitude * 1.04, sig = n, gira = lat.Magnitude > 12, k = q.c1 * 100 + q.r1, eje = q.av } end; if abs(cr) < .1 then')
s=cam(s,'local t = clamp(u / q.len, 0, 1); if q.cu then','local t = clamp(u / q.len, 0, 1); if q.ese then local w = (q.b - q.a) - q.ese; local k = min(1, t * 1.25); return q.a + w * t + q.ese * (k * k * (3 - 2 * k)), (w + q.ese * (7.5 * k * (1 - k))).Unit end; if q.cu then')
s=cam(s,'local len = 0; local p0 = q.b; for i = 1, 8 do','local la, lb = (c - q.b).Magnitude, (n.a - c).Magnitude; if abs(cr) >= .1 and la > 1 and lb > 1 then local R = min(la, lb, 30); local a0, b0 = c - da * R, c + db * R; local al, z = 0, a0; for i = 1, 8 do local t = i / 8; local w = a0:Lerp(c, t):Lerp(c:Lerp(b0, t), t); al += (w - z).Magnitude; z = w end; return { cu = true, a = q.b, c = c, b = n.a, a0 = a0, b0 = b0, s1 = la - R, al = al, da = da, db = db, len = la - R + al + lb - R, sig = n, gira = true, k = q.c1 * 100 + q.r1, eje = q.av } end; local len = 0; local p0 = q.b; for i = 1, 8 do')
s=cam(s,'if q.ese then local w =','if q.a0 then u = clamp(u, 0, q.len); if u <= q.s1 then return q.a + q.da * u, q.da elseif u >= q.s1 + q.al then return q.b0 + q.db * (u - q.s1 - q.al), q.db end; t = (u - q.s1) / q.al; local x, y = q.a0:Lerp(q.c, t), q.c:Lerp(q.b0, t); local d = y - x; return x:Lerp(y, t), d.Magnitude > .01 and d.Unit or q.da end; if q.ese then local w =')
s=cam(s,'a.yaw = y; a.p = p; a.pit = 0;','a.yaw = y; local sb = Ci.Re.alza(p.X, p.Z); a.p = sb > 0 and p + V(0, sb, 0) or p; a.pit = 0;')
pon(n,s)
n=RS+'JuegoGente'; s=lee(n)
s=cam(s,'return x < 0 and calleD(c - 1, r) or x > 182 and calleD(c, r) or y < 0 and calleA(c, r - 1) or y > 71 and calleA(c, r) or false end','local vi = Ci.Re.fija(c, r); return x < 0 and calleD(c - 1, r) or x > (vi and 182 or 194) and calleD(c, r) or y < 0 and calleA(c, r - 1) or y > (vi and 71 or 77) and calleA(c, r) or false end')
pon(n,s)
# ─── romper con peso: qué es cada cosa, y los choques que quedaban invisibles en el lugar
n=CI+'Ciudad'; s=open('o17/juego/'+n+'.luau').read()
s=cam(s,'"^u_dr_bandera", "^u_dr_flecha", "^u_au_", "^u_co_", "^u_er_", "^u_bo_helecho" }','"^u_dr_bandera", "^u_dr_flecha" }')
s=cam(s,'q.CastShadow = h.p.CastShadow; q.Parent = c.f;','q.CastShadow = cu ~= false and h.p.CastShadow; q.Parent = c.f;')
s=cam(s,'if N[j] == false then if v then v.Transparency = 1 end','if N[j] == false then if v then v.Transparency = 1; v.CastShadow = false end')
s=cam(s,'function M.clase(n) for _, q in CHICO','''-- las familias del parque y del campo (au, co, er, ce, ec, bo) contaban enteras como bicicletas: un árbol o una pérgola salían volando y su choque quedaba invisible en el lugar
local PLANTA = { "_flor", "_mata", "_helecho", "_hongos", "_arbusto", "_rosal", "_cultivo" }; local ARBOL = { "_arbol", "_abedul", "_cipres", "_naranjo", "_olivo", "_acacia", "_palmera", "_palma", "_glicina", "_monte", "_joven", "_gigante" }; local MEDIO = { "_banco", "_anfora", "_maceton", "_barril", "_cargas", "_mesa", "_brasero", "_asiento" }
local function esde(n, L) for _, q in L do if string.find(n, q, 1, true) then return true end end; return false end
function M.esArbol(n) return string.sub(n, 1, 2) == "u_" and esde(n, ARBOL) end
function M.clase(n) if string.sub(n, 1, 2) == "u_" then if esde(n, PLANTA) then return "planta" elseif esde(n, ARBOL) then return "pesado" elseif esde(n, MEDIO) then return "medio" elseif string.find(n, "_farol$") then return "poste" end end; for _, q in CHICO''')
s=cam(s,'	local L = {}; local x, y, T = it.x, it.y, cl == "silla" and .3 or .75; if u and','''	local L = {}; local bb = not u and cl ~= "auto" and M.cajaObj(it.n); if bb then -- sin ficha: todas las cajas que caen adentro de su medida verdadera, con el giro que tenga
		local a = rad(it.r); local ca, sa = math.cos(a), math.sin(a); local mx = sqrt((bb[2].X - bb[1].X) ^ 2 + (bb[2].Y - bb[1].Y) ^ 2) + .3; for j, b in c.t.cho do local dx, dy = (b[1] + b[4]) / 2 - it.x, (b[2] + b[5]) / 2 - it.y; if abs(dx) < mx and abs(dy) < mx and b[4] - b[1] < mx and b[5] - b[2] < mx then local X, Y = dx * ca + dy * sa, -dx * sa + dy * ca; if X > bb[1].X - .15 and X < bb[2].X + .15 and Y > bb[1].Y - .15 and Y < bb[2].Y + .15 and b[3] > it.z + bb[1].Z - .9 and b[6] < it.z + bb[2].Z + .9 and b[6] - it.z > .1 then L[#L + 1] = j end end end; return L end
	local x, y, T = it.x, it.y, cl == "silla" and .3 or .75; if u and''')
open('o17/juego/'+n+'.luau','w').write(s)
n=RS+'JuegoRompe'; s=lee(n)
# el cuerpo que gira sobre su pie: bisagra con peso
s=cam(s,'local function simula(b, dt) local ve = b.v.Magnitude;','''-- lo alto no sale volando: se quiebra abajo y cae girando sobre el corte, despacio al principio y cada vez más rápido, pega contra el piso, rebota apenas y queda
local function cuelga(b, piv, dir, w0, alTocar) local eje = UP:Cross(dir).Unit; local r0, R0 = b.p - piv, b.R; local L = max(r0.Magnitude, 3); local th, om, nb = .02, w0, 0; b.v = CERO; b.w = CERO
	b.bis = function(dt) local N = clamp(ceil(dt * 60), 1, 4); local h = dt / N; if not b.L then b.L = Ch.cerca(D.w, piv + UP * 2, min(b.h + L + 3, 60)) end; for _ = 1, N do om += 36 / L * sin(th) * h; om *= exp(-.12 * h); th += om * h end
		local g = CFrame.fromAxisAngle(eje, th); local hondo, br, wp = 0, 1, nil; local function pone() b.p = piv + g * r0; b.R = g.Rotation * R0 end; pone()
		if th > .5 then for _, q in b.pts do local w = b.p + b.R * q; local e = w - piv; local pl = V(e.X, 0, e.Z).Magnitude; if pl > 2.4 then local y = Ch.Re and Ch.Re.y(w.X, w.Z) or -1e9; y = max(y or -1e9, alto(b.L, w, w.Y + 1.6)); if y < -1e8 then y = piv.Y - 60 end; local d = y - w.Y; for _, c in b.L do if c.hx > 4 and c.hz > 4 and c.hy > 3 and not c.n then local z = w - c.p; if abs(z:Dot(c.x)) < c.hx and abs(z:Dot(c.y)) < c.hy and abs(z:Dot(c.z)) < c.hz then d = max(d, .3) end end end; if d > hondo then hondo = d; br = pl; wp = w end end end end
		if wp then local v = om * br; th -= min(hondo / br, .05); g = CFrame.fromAxisAngle(eje, th); pone(); if om > 0 then nb += 1; if v > 8 then b.gol = v; b.gp = wp end; if nb == 1 and alTocar then alTocar(b, v, wp) end; om = (nb < 4 and om > .3) and -om * .16 or 0; if om == 0 then b.duerme = true end end
		elseif th > 2.3 then b.bis = nil; b.v = (eje * om):Cross(b.p - piv) * .6; b.w = eje * om * .6 end end; return b end; M.cuelga = cuelga
local function simula(b, dt) if b.bis then b.bis(dt); return end; local ve = b.v.Magnitude;''')
# muebles: cada uno sale según lo que pesa
s=cam(s,'local PES = { poste = .80,','local MAS = { banco = .46, mesa = .46, caja = .40, buzon = .48, cantero = .32, carrito = .42, parq = .55, medio = .42 } -- cuánto del golpe se llevan las cosas pesadas\nlocal PES = { medio = .84, poste = .80,')
s=cam(s,'	if protegido(q) or q.m.sin and q.m.sin[q.i] then return end; local cl = q.cl; local F = marcoQ(q); local rest = {};','''	if protegido(q) or q.m.sin and q.m.sin[q.i] then return end; local cl = q.cl; if cl == "pesado" or cl == "fijo" then M.tiembla_(q, .6); return elseif cl == "arbol" then return M.arbol(q, dir, clamp(f / 70, .2, .9)) elseif cl == "planta" then return M.planta(q, dir, clamp(f / 50, .2, 1)) end
	local bb = not q.mu and Ci.cajaObj(q.n); local F = marcoQ(q); local rest = {};''')
s=cam(s,'or V(1.8, 1, .5) * S; local mid','or bb and V(bb[2].X - bb[1].X, bb[2].Z - bb[1].Z, bb[2].Y - bb[1].Y) * S or V(1.8, 1, .5) * S; local mid')
s=cam(s,'if Ci.quita(D.w, Ch, q) == false then return end\n	local ll = LIV[cl] and 1.25 or 1; local function vel(c, m) local r = plana(c - base) or dir; return (dir * az(.55, 1.05) + r * .22) * (f * ll * (m or 1)) + UP * (f * ll * (m or 1) * az(.34, .72) + 6), azar() * az(1, 3.2) * (1 + f * .08) + UP:Cross(dir) * (f * .06) end',
'''if Ci.quita(D.w, Ch, q) == false then return end
	if string.find(q.n, "anfora", 1, true) then for i = 1, 3 do bits("piedra", mid, 7, dir + UP * .4, 16 + 5 * i, { col = RGB(172 - 14 * i, 102 - 10 * i, 68 - 6 * i), r = 1.2 }) end; suena("e_vidrio", base, .6, .7); suena("e_tierra", base, .8); falta(q, {}, 95); return end -- la vasija se hace pedazos en el lugar
	local ma = MAS[cl] or 1; local ll = (LIV[cl] and 1.1 or 1) * ma; local function vel(c, m) local r = plana(c - base) or dir; return (dir * az(.55, 1.05) + r * .22) * min(f * ll * (m or 1), 58) + UP * min(f * ll * (m or 1) * az(.20, .42) + 3 + 3 * ma, 30), (azar() * az(1, 3.2) * (1 + f * .05) + UP:Cross(dir) * (f * .06)) * (.3 + .7 * ma) end''')
s=cam(s,'local b = pedazo(q, H[j], da, dir * (om * al * .55) + UP * (f * .20), UP:Cross(dir) * om + azar() * .25, {','local b = pedazo(q, H[j], da, CERO, CERO, {')
s=cam(s,'		suena("e_poste", base, .6 + .5 * k); chispas(base + V(0, 1.6, 0), .8 + .4 * k);','		cuelga(b, base + dir * .3, dir, om * .45); suena("e_poste", base, .6 + .5 * k); chispas(base + V(0, 1.6, 0), .8 + .4 * k);')
s=cam(s,'	elseif ent then local pts, I = caja(med.X, med.Y, med.Z); local v, w = vel(mid); local c = q.mu and V(q.mu.cx * S, q.mu.cz * S, -q.mu.cy * S) or V(0, 1.5, 0); pedazo(q, ent, { c = c, p = pts, I = I }, v, w, {}) end',
'''	elseif ent then local es = Ci.infoObj(q.n); es = es and es.esc or 1; local pts, I = caja(med.X, med.Y, med.Z); local v, w = vel(mid); local c = q.mu and V(q.mu.cx * S, q.mu.cz * S, -q.mu.cy * S) or bb and V((bb[1].X + bb[2].X) * .5 * S, (bb[1].Z + bb[2].Z) * .5 * S, -(bb[1].Y + bb[2].Y) * .5 * S) or V(0, 1.5, 0); local ya; local b = pedazo(q, ent, { c = c, p = pts, I = I, esc = es }, v, w, { mu = .7, e = .18, toca = function(_, g, p) if g > 16 and not ya then ya = true; suena(cl == "poste" and "e_metal" or "e_madera", p, clamp(g / 60, .3, 1)); polvo(p, .12, 1) end end }); if cl == "poste" then cuelga(b, base + dir * .3, dir, .3 + f * .014); suena("e_poste", base, .8); chispas(base + V(0, 1.6, 0), .9) end end''')
s=cam(s,'elseif cl == "cantero" then suena("e_tierra", base, 1);','elseif cl == "medio" then suena("e_madera", base, .9); bits("madera", mid, 8, dir + UP * .5, 22); if string.find(q.n, "maceton", 1, true) then suena("e_tierra", base, 1); bits("tierra", mid, 12, dir + UP * .6, 20); bits("hoja", mid + UP, 10, dir + UP, 14) end elseif cl == "cantero" then suena("e_tierra", base, 1);')
s=cam(s,'local function pedazo(q, H, da, v, w, o) local F = marcoQ(q); local parts = {}; for _, h in H do parts[#parts + 1] = { copia(h, q.c), Ci.orienta(h.p, CF(V(h.c.X * S, h.c.Z * S, -h.c.Y * S) - da.c)), h.g } end;','local function pedazo(q, H, da, v, w, o) local F = marcoQ(q); local parts = {}; local es = da.esc or 1; local ek = S * es; for _, h in H do local z = copia(h, q.c); if es ~= 1 then z.Size *= es end; parts[#parts + 1] = { z, Ci.orienta(h.p, CF(V(h.c.X * ek, h.c.Z * ek, -h.c.Y * ek) - da.c)), h.g } end;')
# plantas: se deshacen en hojas, no vuelan enteras
s=cam(s,'local ARD = {}; M.arden = ARD;','''local uPl = 0; function M.planta(q, dir, k) if protegido(q) or q.m.sin and q.m.sin[q.i] then return end; if k < .22 then M.tiembla_(q, k * 1.6); return end; local bb = Ci.cajaObj(q.n); local al = bb and (bb[2].Z - bb[1].Z) * S or 2; if Ci.quita(D.w, Ch, q) == false then return end; bits("hoja", q.p + UP * al * .5, clamp(floor(3 + al * 1.4), 4, 14), (dir or UP) + UP * .5, 12 + 10 * k, { r = max(.8, al * .4) }); if os.clock() - uPl > .1 then uPl = os.clock(); suena("e_ramas", q.p, .45) end; falta(q, {}, 95) end
-- un árbol de una sola pieza (parque y campo): cae entero sobre su pie, con la tierra levantada donde estaban las raíces
local function tumba(q, T, bb, p0, gi, dir, w0, es, tinte) local h = (bb[2].Z - max(bb[1].Z, 0)) * S * es; local ra = clamp(min(bb[2].X - bb[1].X, bb[2].Y - bb[1].Y) * .5 * S * es * .5, 1, 9); local c = V(0, h * .5, 0); local pt = { V(0, h * .97, 0) - c, V(0, h * .5, 0) - c }; for i = 0, 7 do local a = i * pi / 4; pt[#pt + 1] = V(cos(a) * ra, h * (i % 2 == 0 and .78 or .62), sin(a) * ra) - c end
	local z = { p = p0, a = gi, c = q.c }; local b = pedazo(z, T, { c = c, p = pt, I = V(h * h * .3, ra * ra * .5, h * h * .3), esc = es }, CERO, CERO, { e = .12, mu = .8, T = az(12, 16), r = 1, solo = nil, toca = function(b, g, w) if g > 10 and not b.ya then b.ya = true; suena("e_arbolcae", w, clamp(h / 24, .6, 1.2)); polvo(w, clamp(h / 90, .16, .42), 2); sacude(w, clamp(h / 90, .12, .36)); bits("hoja", w + UP * ra * .4, 34, UP, 16, { r = ra * 1.1, libre = true, y = w.Y }); bits("madera", w, 8, UP, 18) end end })
	if tinte then for _, x in b.parts do local k = x[1].Color; x[1].Color = Color3.new(k.R * tinte, k.G * tinte, k.B * tinte) end end; cuelga(b, p0 + dir * .5, dir, w0); suena("e_arbol", p0, 1, az(.8, 1)); bits("tierra", p0 + UP * .6, 14, UP, 18, { r = 1.8 }); bits("madera", p0 + UP, 8, dir + UP * .5, 20, { r = .7 }); bits("hoja", p0 + UP * h * .7, 14, nil, 8, { r = ra, libre = true, y = p0.Y + .2 }); return b end
local ARD = {}; M.arden = ARD;''')
# el árbol de la calle y del parque viejo, que sí viene partido
s=cam(s,'if q.in_ < 5 then luego(.05,','if q.in_ < 24 then luego(.05,')
s=cam(s,'dir * (om * c.Y * .8 + 8 * k) + UP * (4 + 16 * k), UP:Cross(dir) * om, { e = .12','CERO, CERO, { e = .12')
s=cam(s,'sacude(p, .28) end end }); suena("e_arbol", q.p, .9);','sacude(p, .28) end end }); cuelga(q.b, q.p + dir * .5, dir, .25 + 1.1 * min(k, 1)); suena("e_arbol", q.p, .9);')
s=cam(s,'	local vu = k > .75; local b = pedazo(q, todo, da, vu and dir * (12 + 30 * k) + UP * (10 + 24 * k) or dir * (om * (al - u.zc * S) * .9) + UP * 2, UP:Cross(dir) * om + UP * az(-.5, .5), {','	local b = pedazo(q, todo, da, CERO, CERO, {')
s=cam(s,'if quem then for i, x in b.parts do x[1].Color = i > #H[2] and RGB(40, 34, 32) or neg end end; q.b = b;','''if quem then for i, x in b.parts do x[1].Color = i > #H[2] and RGB(40, 34, 32) or neg end end; q.b = b
	cuelga(b, corte + dir * .4, dir, .22 + 1.2 * min(k, 1), k > .5 and u.hx and function(b, v, w) -- golpe fuerte: al pegar contra el piso la copa se separa del tronco y rueda un poco
		local cc = V(u.hx * S, u.hz * S, -u.hy * S) - da.c; local C = b.p + b.R * cc; local ra = max(u.hr * S * .62, 1); local P2, Q2 = {}, {}; for i, x in b.parts do if i > #H[2] then Q2[#Q2 + 1] = { x[1], CF(-cc) * x[2], x[3] } else P2[#P2 + 1] = x end end; if #P2 == 0 or #Q2 == 0 then return end
		b.parts = P2; b.tr = nil; local pt = {}; for i = 0, 7 do local a = i * pi / 4; pt[#pt + 1] = V(cos(a) * ra, (i % 2 == 0 and .55 or -.55) * ra, sin(a) * ra) end; pt[9] = V(0, ra, 0); pt[10] = V(0, -ra, 0); cuerpo(C, b.R, dir * min(v * .22, 9) + UP * 2, UP:Cross(dir) * min(v * .05, 1.6), pt, V(1, 1, 1) * (ra * ra * .4), Q2, { e = .06, mu = .9, T = b.T, arr = .5, r = 1 }); bits("madera", b.p + b.R * V(0, da.p[1] and 2 or 2, 0), 12, UP + dir * .4, 24, { r = 1 }); suena("e_madera", w, 1, .8) end)''')
s=cam(s,'local function tiembla(q, k) if protegido(q) then return end;','local TB = {}; local function tiembla(q, k) if protegido(q) then return end;')
s=cam(s,'local b = {}; for i, o in L do b[i] = o.CFrame end; local a = rnd() * 6; local e = CF(q.p); acto(.7, function(u) local z =','local kk = clave(q); local an = TB[kk]; local b; if an and an.L == L then an.fin = true; b = an.b else b = {}; for i, o in L do b[i] = o.CFrame end end; local yo = { L = L, b = b }; TB[kk] = yo; local a = rnd() * 6; local e = CF(q.p); acto(.7, function(u) if yo.fin then return true end; if u >= 1 then TB[kk] = nil end; local z =')
s=cam(s,'* e:Inverse() * b[i]) end end end) end\n','* e:Inverse() * b[i]) end end end) end; M.tiembla_ = tiembla -- siempre desde donde estaba al principio: con muchos golpes seguidos la forma se iba corriendo de su lugar\n')
# los árboles de una pieza y las construcciones livianas del parque
s=cam(s,'local ARBOLES = { "u_bo_monte", "u_bo_joven", "u_bo_gigante", "u_mar_arbol", "u_mar_palma" }; local function esArbol(n) for _, x in ARBOLES do if string.find(n, x, 1, true) then return true end end; return false end','local function esArbol(n) return Ci.esArbol(n) end')
i=s.index('if arb then local T = Ci.modelo(q.n, 1) or Ci.modelo(q.n, 2); if T then'); j=s.index('falta(q, {}, 95); return true end end',i)+len('falta(q, {}, 95); return true end end')
s=s[:i]+'''if arb then local T = Ci.modelo(q.n, 1) or Ci.modelo(q.n, 2); if T then if Ci.quita(D.w, Ch, q) == false then return false end; local es = Ci.infoObj(q.n); es = es and es.esc or 1; local w0 = clamp(.18 + dano * .09, .25, 1.3); local bb = { q.bb[1] / es, q.bb[2] / es }
		local Tr = {}; if string.find(q.n, "u_bo_monte", 1, true) or string.find(q.n, "u_bo_joven", 1, true) then for _, j in q.js or {} do local b = q.m.t.cho[j]; if b and b[6] - b[3] > 1.5 and b[4] - b[1] < 1.6 and #Tr < 5 then Tr[#Tr + 1] = V((q.m.x0 + (b[1] + b[4]) / 2) * S, q.p.Y, -(q.m.y0 + (b[2] + b[5]) / 2) * S) end end end
		local T1 = #Tr > 1 and (Ci.modelo("u_mar_arbola", 1) or Ci.modelo("u_mar_arbola", 2)); local b1 = T1 and Ci.cajaObj("u_mar_arbola") -- un montecito son varios árboles juntos: cae cada uno por su lado
		if T1 and b1 then local e1 = clamp((q.bb[2].Z / b1[2].Z) * .9, .5, 1.7); for i, z in Tr do local y = Ch.Re and Ch.Re.y(z.X, z.Z) or z.Y; local g = az(-.5, .5); local d = V(dir.X * cos(g) - dir.Z * sin(g), 0, dir.X * sin(g) + dir.Z * cos(g)); luego((i - 1) * .11 + rnd() * .06, function() tumba(q, T1, b1, V(z.X, y, z.Z), rnd() * 6, d, w0 * az(.7, 1.1), e1 * az(.85, 1.08), .80) end) end else q.b = tumba(q, T, bb, q.p, q.a, dir, w0, es) end; falta(q, {}, 95); return true end end
	local liv = string.sub(q.n, 1, 2) == "u_" and Ci.toca(q.m, q.m.t.inst[q.i], q.cl, q.mu); if liv and #liv > 1 then local Ru = D.X.JuegoRuinas; local Fi = Ru and Ru.Fi; local col, mat = Ci.colorObj(q.m, q.i); if Fi and Fi.listo_ then col = col or RGB(150, 116, 78); local cl = claseG(q.n, mat or Enum.Material.Wood, col); for i = 1, min(#liv, 9) do local b = q.m.t.cho[liv[i]]; local a, c = V((q.m.x0 + b[1]) * S, b[3] * S, -(q.m.y0 + b[5]) * S), V((q.m.x0 + b[4]) * S, b[6] * S, -(q.m.y0 + b[2]) * S); Fi.rompe({ cf = CF((a + c) / 2), s = V(max(c.X - a.X, .4), max(c.Y - a.Y, .4), max(c.Z - a.Z, .4)), cl = cl, col = col, v = dir * 7 + UP * 3, p = p, n = 2, f = .7 }) end; bits("madera", q.p + UP * 3, 16, dir + UP * .5, 24, { r = max(s.X, s.Y) * S * .3 }); if Ci.quita(D.w, Ch, q) == false then return false end; polvo(q.p, .4, 1); suena("e_madera", q.p, 1.1, .8); suena("ru_panel", q.p, .7); sacude(q.p, .2); falta(q, {}, 95); encima(q); return true end end'''+s[j:]
# los pedazos: con el color del material (las mallas pintadas con textura dan blanco) y los postes caen, no quedan parados
s=cam(s,'local DEG = { { "u_dr_cont", "metal" },','local DEG = { { "obelisco", "piedra" }, { "gargola", "piedra" }, { "estatua", "piedra" }, { "_piedra", "piedra" }, { "u_ec_torre", "piedra" }, { "u_au_baranda", "piedra" }, { "cristales", "vidrio" }, { "verja", "metal" }, { "cupula", "metal" }, { "solar", "metal" }, { "u_au_reloj", "metal" }, { "holo", "vidrio" }, { "tapete", "tela" }, { "carpa", "tela" }, { "u_co_", "madera" }, { "u_au_", "madera" }, { "u_er_", "madera" }, { "u_dr_cont", "metal" },')
s=cam(s,'M.claseG = claseG; local encima_','M.claseG = claseG; local encima_\nlocal function colG(q, cl) local col, mat = Ci.colorObj(q.m, q.i); if string.sub(q.n, 1, 2) == "u_" and (not col or min(col.R, col.G, col.B) > .8) then local Fi = D.X.JuegoRuinas and D.X.JuegoRuinas.Fi; local c = Fi and Fi.CL and Fi.CL[claseG(q.n, mat, col)]; col = c and c.c or RGB(150, 116, 78) end; return col, mat end')
s=cam(s,'local col, mat = Ci.colorObj(q.m, q.i); col = col or RGB(140, 134, 126);','local col, mat = colG(q); col = col or RGB(140, 134, 126);')
s=cam(s,'local col, mat = Ci.colorObj(q.m, q.i); if Fi and Fi.listo_ then col = col or RGB(150, 116, 78); local cl','local col, mat = colG(q); if Fi and Fi.listo_ then local eje = UP:Cross(dir).Unit; local cl')
s=cam(s,'Fi.rompe({ cf = CF((a + c) / 2), s','Fi.rompe({ cf = CFrame.fromAxisAngle(eje, az(.2, .5)) * CF() + (a + c) / 2, s')
s=cam(s,'local eje = UP:Cross(dir).Unit; local cl = claseG(q.n, mat or Enum.Material.Wood, col);','local eje = UP:Cross(dir).Unit; local cl = claseG(q.n, mat or Enum.Material.Wood, col); if string.find(q.n, "pergola", 1, true) then cl = "piedra"; col = RGB(206, 198, 182); Fi.rompe({ cf = CF(q.p + UP * ((q.bb[2].Z - .3) * S)) * ANG(0, q.a, 0), s = V(s.X * S * .9, .5, s.Y * S * .9), cl = "madera", col = RGB(150, 98, 62), v = dir * 5, p = p, n = 9, f = .5 }) end;') # columnas de piedra y techo de tirantes
# la onda, la piña, el auto y el roce
s=cam(s,'		elseif k > (LIV[c.cl] and .07 or .12) and nP < P.props then','		elseif c.cl == "planta" then if k > .10 and (nPl or 0) < 14 then nPl = (nPl or 0) + 1; luego(ret, function() M.planta(c, dir, k) end) end\n		elseif k > (LIV[c.cl] and .07 or .12) and nP < P.props then')
s=cam(s,'local nP, nA = 0, 0; if o.suelo','local nP, nA = 0, 0; local nPl = 0; if o.suelo')
s=cam(s,'elseif k >= 2 or LIV[c.cl] then dio = true; M.mueble(c, dir, 18 + 14 * k) end','elseif c.cl == "planta" then if c.d < 3.4 then M.planta(c, dir, .2 + .2 * k) end elseif k >= 2 or LIV[c.cl] then dio = true; M.mueble(c, dir, 18 + 14 * k) end')
s=cam(s,'elseif c.cl ~= "pesado" and v > 16 then M.mueble','elseif c.cl == "planta" then if v > 12 then M.planta(c, d, .5) end elseif c.cl ~= "pesado" and v > 16 then M.mueble')
s=cam(s,'elseif c.cl ~= "auto" and n < 2 then n += 1;','elseif c.cl == "planta" then if n < 4 and rnd() < .5 then M.planta(c, dir, .4) end elseif c.cl ~= "auto" and c.cl ~= "pesado" and n < 2 then n += 1;')
pon(n,s)
# ─── el piso de los escombros: con cajas largas y finas los límites quedaban al revés y se cortaba el paso de las ruinas
n=RS+'JuegoFisica'; s=lee(n)
s=cam(s,'V(clamp(c.X, b.p.X - b.rx + 800, b.p.X + b.rx - 800), b.p.Y, clamp(c.Z, b.p.Z - b.rz + 800, b.p.Z + b.rz - 800))','V(clamp(c.X, min(b.p.X, b.p.X - b.rx + 800), max(b.p.X, b.p.X + b.rx - 800)), b.p.Y, clamp(c.Z, min(b.p.Z, b.p.Z - b.rz + 800), max(b.p.Z, b.p.Z + b.rz - 800)))')
pon(n,s)
