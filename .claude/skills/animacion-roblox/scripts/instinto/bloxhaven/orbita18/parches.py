# Parches de la Órbita 18: nada quema (brillo parejo en todos los poderes) y el aura nueva
import re
T='o18/todo/'; O='o18/juego/'; RS='ReplicatedStorage__Movimiento__'
def lee(n): return open(T+n+'.luau').read()
def pon(n,s): open(O+n+'.luau','w').write(s)
def cam(s,a,b,n=1):
    assert s.count(a)>=1,(a[:90],s.count(a)); assert n==0 or s.count(a)==n,(a[:90],s.count(a)); return s.replace(a,b)
# --- el pincel de cada poder: un solo lugar pone el techo de luz
for k in ('Gojo__Fx','Ippo__Fx','Instinto__Fx','PoderOculto__Golpe__Fx'):
    n=RS+k; s=lee(n)
    s=s.replace('local b = brillo or 1','local b = TOPE(brillo or 1)'); assert s.count('TOPE(')==5 or s.count('TOPE(')==4,(k,s.count('TOPE('))
    s=cam(s,'o.g.Brightness = brillo or 1','o.g.Brightness = TOPE(brillo or 1)')
    s=cam(s,'h.Brightness = luz or 2','h.Brightness = TOPE(luz or 2)')
    s=cam(s,'local le = if luz == 0 then 0 else .85 ','local le = if luz == 0 then 0 else .4 ')
    s=cam(s,'o.l.Brightness = fuerza o.l.Range = alcance','o.l.Brightness = math.min(fuerza * .25, .65) o.l.Range = math.min(alcance, 24)')
    s=cam(s,'p.Color = color or W p.Transparency = transp or 0 p.Material = mat or Enum.Material.SmoothPlastic','local c = color or W if mat == Enum.Material.Neon then local e = if tam.X > 100 then .92 else .80 c = Color3.new(c.R * e, c.G * e, c.B * e) end p.Color = c p.Transparency = transp or 0 p.Material = mat or Enum.Material.SmoothPlastic')
    i=s.index('\nfunction M.'); s=s[:i]+'''
-- NADA QUEMA: con los gráficos al máximo todo lo que pasa de 1 se vuelve un manchón blanco. Se puede pedir el brillo que sea; acá se le pone techo.
local function TOPE(b) return if b > 1 then 1 + math.min(b - 1, 1.5) * .10 else b end
local Li_ = game:GetService("Lighting")
function M.tapa() Li_:SetAttribute("Tapa", os.clock()) end -- la escena pasa adentro de un lugar dibujado: ahí no llueve'''+s[i:]
    pon(n,s)
for k in ('Gojo','Ippo','Instinto'):
    # un solo brillo en todo el juego: el de cada poder se va (se sumaban)
    n=RS+k+'__Motor'; s=lee(n)
    s=re.sub(r'S\.bloom = nuevo\("BloomEffect", \{[^}]*\}, Li\)','S.bloom = { Enabled = false } -- ya no es un efecto: sólo dice si esta pantalla está mirando la escena',s); assert 'BloomEffect' not in s
    s=cam(s,'(if base then .35 else .8)','(if base then .18 else .38)')
    pon(n,s)
    n=RS+k+'__Escenas'; s=lee(n)
    s=cam(s,'S.cc.Brightness = (a.bri or 0) + (extra or 0)','S.cc.Brightness = (a.bri or 0) + min(extra or 0, .10) if TAPA[n] and S.bloom.Enabled then F.tapa() end')
    s=cam(s,'local ult\nlocal function ambiente(n, extra)','local TAPA = { ringo = true, oliva = true, cierra = true, dorado = true, negro = true, vacio = true, niebla = true, bn = true, claro = true }\nlocal ult\nlocal function ambiente(n, extra)')
    s=cam(s,'S.noche = a.n S.cc.TintColor = P(255, 255, 255)','S.noche = a.n S.cc.TintColor = if n == "vacio" or n == "niebla" then P(226, 229, 238) else P(255, 255, 255)') # blanco y negro sobre papel: un blanco suave, no una pantalla prendida
    s=cam(s,'l[2].Brightness = fuerza','l[2].Brightness = min(fuerza * .3, .9)')
    s=cam(s,'F.pantalla("", z or 20, color or BL, 1 - min(op, 1))','F.pantalla("", z or 20, color or BL, 1 - min(op, 1) ^ 1.6)') # el destello sigue, pero se va mucho antes
    if k=='Ippo':
        s=cam(s,'if k == 1 and i % 2 == 0 then CEL else BL, 1 - op, 2) F.mota(','if i % 3 == 0 then BL elseif i % 3 == 1 then CEL else AZI, 1 - .75 * op, 2) F.mota(') # la corona del puño era una pared blanca
        s=cam(s,'F.cartel("halo", pos, 30 * e, 26 * e, nil, DOR, 1 - .6 * op, 0, 1.5)','F.cartel("halo", pos, 30 * e, 26 * e, nil, DOR, 1 - .3 * op, 0, 1)')
        s=cam(s,'nubarron(cen, fin, 11, 14, 891, F.suelo(cen))','nubarron(cen, fin, 11, 14, 891, F.suelo(cen):Lerp(P(58, 54, 64), .4))')
    pon(n,s)
    n=RS+k+'__Aura'; s=lee(n)
    s=cam(s,'\tif not g then\n','\tif not g or not color then -- sin color propio no se dibuja: la copia blanca encendida quemaba la cabeza y los bordes del cuerpo\n')
    pon(n,s)
# --- Asgore
n=RS+'PoderOculto__Aura'; s=lee(n)
s=cam(s,'g.bloom.Intensity=.115 g.bloom.Size=18 g.bloom.Threshold=1.05','g.bloom.Intensity=0 g.bloom.Size=14 g.bloom.Threshold=2.2')
s=cam(s,'g.bloom.Threshold=if claro then 1.13 else .935','g.bloom.Threshold=2.2')
s=cam(s,'g.bloom.Intensity=(if claro then .106 else .304)+luz*.29','g.bloom.Intensity=.04+luz*.08')
s=cam(s,'g.tono.Brightness=luz*.446','g.tono.Brightness=luz*.16')
s=cam(s,'(if claro then 0 else .42)+luz*2','(if claro then 0 else .30)+luz*.7')
pon(n,s)
n=RS+'PoderOculto__Ritual'; s=lee(n)
s=cam(s,'b.bloom.Intensity+=.106*clima+.19*rojoOro','b.bloom.Intensity+=.03*clima+.05*rojoOro')
s=cam(s,'+=.62+' if '+=.62+' in s else '.Brightness=.62+sin(f*.165)^12*.777','.Brightness=.40+sin(f*.165)^12*.35'); pon(n,s)
n=RS+'PoderOculto__Laminas'; s=lee(n); s=cam(s,'t.s.Brightness=lum or 1','t.s.Brightness=if lum and lum>1 then 1+math.min(lum-1,1)*.12 else lum or 1'); pon(n,s)
n=RS+'PoderOculto__Alma'; s=lee(n); s=cam(s,'superficie.Brightness=1.54','superficie.Brightness=1.1'); pon(n,s)
# --- el brillo general del juego
n=RS+'Vfx'; s=lee(n); s=cam(s,'b.Intensity = .42; b.Size = 20; b.Threshold = 2 end','b.Intensity = .20; b.Size = 14; b.Threshold = 2.2 end'); pon(n,s)
# --- la lluvia no entra en los lugares dibujados
n=RS+'JuegoClima'; s=lee(n)
s=cam(s,'\tM.te = (M.te or 0) + (techo - (M.te or 0)) * min(1, 9 * dt);','\tlocal tap = Li:GetAttribute("Tapa"); tap = tap and os.clock() - tap < .2; if tap then techo = 1; tc = 0; M.te = 1 end\n\tM.te = (M.te or 0) + (techo - (M.te or 0)) * min(1, 9 * dt);')
s=cam(s,'for i, g in SA do g.t += dt; if g.t >= g.T then if X.ll > .05 and','for i, g in SA do g.t += dt; if tap then g.t = g.T end; if g.t >= g.T then if X.ll > .05 and not tap and')
pon(n,s)
# --- el pincel con volumen y las auras
for k in ('Volumen','Auras'): pon(RS+k,open('o18/fuente/'+k+'.luau').read())
# --- la fuerza base de cada poder sale de lo raro que es (pedido: «según su porcentaje de que te salga será su fuerza base»)
n=RS+'JuegoElenco'; s=lee(n)
s=cam(s,'local function miles(x)','''-- FUERZA BASE: cuanto más raro el poder, más pega. Sale sola de la probabilidad (Ippo, el más común, es la medida: 1), con techo en 6. Un poder nuevo no necesita nada más.
M.TOPE = 6; for _, q in M.L do q.f = math.min(M.TOPE, math.max(1, math.floor(math.log(q.en) / math.log(500) * 10 + .5) / 10)) end
function M.fuerza(id) local q = id and M.D[id]; return q and q.f or 1 end
function M.ftx(q, l) local s = string.gsub(string.format("%.1f", q.f), "%.0$", ""); if l ~= 2 then s = string.gsub(s, "%.", ",") end; return "x" .. s end
local function miles(x)'''); pon(n,s)
n=RS+'JuegoOculto'; s=lee(n)
s=cam(s,'M.mult = en and des and t < a.fin and B.mult or 1;','M.mult = en and des and t < a.fin and B.mult or 1; M.fz = a and Elen.fuerza(a.pod) or 1;')
s=cam(s,'local M = { mult = 1 };','local Elen = require(script.Parent:WaitForChild("JuegoElenco")); local M = { mult = 1, fz = 1 };'); pon(n,s)
n=RS+'JuegoProg'; s=lee(n)
s=cam(s,'function M.fuerza() return Eco.entrena(M.stat("f")) end','function M.fuerza() local Oc = D and D.X.JuegoOculto; return Eco.entrena(M.stat("f")) * (Oc and Oc.fz or 1) end -- Oc.fz: la fuerza base del poder que llevás puesto, según su probabilidad'); pon(n,s)
n=RS+'JuegoTienda'; s=lee(n)
s=cam(s,'lu_uno = {','lu_fz = { "FUERZA ", "POWER ", "FORÇA " }, lu_uno = {')
s=cam(s,'(El.porc(q) ~= "" and "  ·  " .. El.porc(q) or "") or ""; vi.br.TextColor3','(El.porc(q) ~= "" and "  ·  " .. El.porc(q) or "") .. "  ·  " .. Tx("lu_fz") .. El.ftx(q, idi()) or ""; vi.br.TextColor3'); pon(n,s)
