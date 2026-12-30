"""Mochila: arrastre con el dedo que funciona de verdad + probabilidades nuevas y Gojo en el elenco"""
import re
J='o13/juego/'
def cam(s,a,b,n=1): assert s.count(a)==n,(s.count(a),a[:80]); return s.replace(a,b)
import shutil
for m in('ReplicatedStorage__Movimiento__JuegoTienda','ReplicatedStorage__Movimiento__JuegoElenco','ServerScriptService__Personajes'): shutil.copy(f'o12/nuevo/{m}.luau',J+m+'.luau')
f=J+'ReplicatedStorage__Movimiento__JuegoTienda.luau'; s=open(f).read()
# ── arrastre
i=s.index('local function lugarEn(p)'); j=s.index('local function armaBolsa(p)')
s=s[:i]+'''-- ARRASTRE CON EL DEDO. En el celular, InputBegan de un botón salta también cuando un dedo que ya estaba apoyado ENTRA en ese botón: por eso sólo vale el primer toque
-- (UserInputState.Begin y nada arrastrándose) y el origen no se vuelve a escribir. El destino es el casillero más cercano al dedo, sin depender del recorte de la pantalla.
local function caja(i) local c = vi.lug[i].c; return c.AbsolutePosition, c.AbsoluteSize end
local function agarra(i, o) if vi.dr and vi.dr.o ~= o and os.clock() - vi.dr.t < 8 and vi.dr.o.UserInputState ~= Enum.UserInputState.End and vi.dr.o.UserInputState ~= Enum.UserInputState.Cancel then return end; if vi.dr and vi.dr.o == o then return end; if o.UserInputState ~= Enum.UserInputState.Begin then return end
	local p = V2(o.Position.X, o.Position.Y); local a, z = caja(i); local co = V2(clamp(p.X, a.X + 2, a.X + z.X - 2), clamp(p.Y, a.Y + 2, a.Y + z.Y - 2)) - p; if vi.fan then vi.fan:Destroy(); vi.fan = nil end; vi.dr = { i = i, o = o, p = p, u = p, co = co, t = os.clock() } end -- co: si el toque viene corrido por el borde de la pantalla, se corrige igual para todo el arrastre
local function lugarEn(d) local p = d.u + d.co; local m, mi = 1e9, nil; for i in vi.lug do local a, z = caja(i); local e = math.max(math.abs(p.X - a.X - z.X / 2) / z.X, math.abs(p.Y - a.Y - z.Y / 2) / z.Y); if e < m then m = e; mi = i end end; return m < .85 and mi or nil end
local function sigueDedo(o) local d = vi.dr; if not d or not (o == d.o or d.o.UserInputType == Enum.UserInputType.MouseButton1 and o.UserInputType == Enum.UserInputType.MouseMovement) then return nil end; d.u = V2(o.Position.X, o.Position.Y); return d end
local function sueltaDedo(d) vi.dr = nil; local q = lugarEn(d); if vi.fan then vi.fan:Destroy(); vi.fan = nil; if vi.lug[d.i] then vi.lug[d.i].im.ImageTransparency = 0 end; if q and q ~= d.i then M.mueve(d.i, q) else pinta() end elseif (d.u - d.p).Magnitude < 24 then
		-- también con dos toques: primero el poder y después un lugar vacío
		if vi.tom and vi.tom ~= d.i and en(vi.tom) and not en(d.i) and abiertoL(d.i) and os.clock() - vi.tomT < 6 then local a = vi.tom; vi.tom = nil; M.mueve(a, d.i) else M.elige(d.i); vi.tom = en(d.i) and d.i or nil; vi.tomT = os.clock() end end end; M.prueba_ = function() return vi, agarra, sigueDedo, sueltaDedo end
'''+s[j:]
i=s.index('b.InputBegan:Connect(function(o) if o.UserInputType == Enum.UserInputType.Touch'); j=s.index('vi.lug[i] = k end',i)
s=s[:i]+'b.InputBegan:Connect(function(o) if o.UserInputType == Enum.UserInputType.Touch or o.UserInputType == Enum.UserInputType.MouseButton1 then agarra(i, o) end end); '+s[j:]
i=s.index('	UIS.InputChanged:Connect(function(o) local d = vi.dr;'); j=s.index('	som(lbl(f, { AnchorPoint = V2(.5, .5), Position = OF(320, 388)',i)
s=s[:i]+'''	UIS.InputChanged:Connect(function(o) local d = M.abierto and sigueDedo(o); if not d then return end; local q = en(d.i); if not vi.fan and q and (d.u - d.p).Magnitude > 8 then vi.fan = Es.foto(n("ImageLabel", { AnchorPoint = V2(.5, .5), Size = OF(124 * vi.K, 124 * vi.K), BackgroundTransparency = 1, ImageTransparency = .1, ZIndex = 50 }, g), "s_" .. q.id); vi.lug[d.i].im.ImageTransparency = .7; vi.tom = nil; D.So.evento("ti_tic") end
		if vi.fan then local a = g.AbsolutePosition; local pp = d.u + d.co; vi.fan.Position = OF(pp.X - a.X, pp.Y - a.Y); local z = lugarEn(d); for i, k in vi.lug do local es = i == z and i ~= d.i; k.pl.cara.ImageColor3 = es and Es.NO3 or Es.NOC; k.pl.filo.ImageColor3 = es and Es.TUR or Es.NO3; k.pl.filo.ImageTransparency = es and 0 or .25 end end end)
	UIS.InputEnded:Connect(function(o) local d = vi.dr; if not d or not (o == d.o or o.UserInputType == d.o.UserInputType and o.UserInputType == Enum.UserInputType.MouseButton1) then return end; if o.UserInputState ~= Enum.UserInputState.Cancel and o == d.o then local p = V2(o.Position.X, o.Position.Y); if p.Magnitude > 1 then d.u = p end end; sueltaDedo(d) end)
'''+s[j:]
i=s.index('lu_arr = {'); j=s.index('}',i)+1
s=s[:i]+'lu_arr = { "Lo nuevo cae siempre en el 1. Arrastralo, o tocalo y tocá un lugar vacío", "New powers land in slot 1. Drag them, or tap one and then an empty slot", "O novo cai no 1. Arraste, ou toque nele e num lugar vazio" }'+s[j:]
# ── probabilidades: N grande se escribe en palabras y el porcentaje sólo cuando se puede leer
s=cam(s,'string.format(Tx("lu_uno"), El.uno(q)) .. "  ·  " .. El.porc(q) or ""','string.format(Tx("lu_uno"), El.uno(q)) .. (El.porc(q) ~= "" and "  ·  " .. El.porc(q) or "") or ""')
s=s.replace('El.uno(q)','El.uno(q, idi())').replace('El.uno(e)','El.uno(e, idi())')
s=s.replace('r >= 6','r >= 5')
s=cam(s,'.. "   ·   " .. El.porc(q); vi.o4','.. (El.porc(q) ~= "" and "   ·   " .. El.porc(q) or ""); vi.o4')
s=cam(s,'local a = q.r >= 5; vi.og','local a = q.r >= 6; vi.og')
s=cam(s,'local OC = { ','local OC = { gojo = { tor = { 4, -20, 0 }, ca = { -8, 20 }, bi = { -14, 16, 0 }, bd = { 125, -12, 0 }, pi_ = { 12, 6 }, pd = { -12, 8 }, y = 0 }, ')
open(f,'w').write(s)
print([l[:0] or l[max(0,l.find('El.porc')-160):l.find('El.porc')+90] for l in s.split('\n') if 'El.porc' in l][:1])
f=J+'ServerScriptService__Personajes.luau'; s=open(f).read(); s=cam(s,'q.r >= 6','q.r >= 5'); open(f,'w').write(s)
# ── elenco
f=J+'ReplicatedStorage__Movimiento__JuegoElenco.luau'; s=open(f).read()
s=cam(s,'en = 3.5,','en = 20000,')
s=cam(s,'	{ id = "instinto", en = 1000000,','	{ id = "gojo", en = 5000000, r = 5, oc = "gojo", col = C3(122, 132, 255), n = { "Gojo", "Gojo", "Gojo" }, d = { "El infinito: nadie lo toca. Ulti: expansión de dominio", "Infinity: no one can touch him. Ultimate: domain expansion", "O infinito: ninguém o toca. Ulti: expansão de domínio" } },\n	{ id = "instinto", en = 1e25, tx = { "10 cuatrillones", "10 septillion", "10 septilhões" },')
s=cam(s,'	[3] = ' if '	[3] = ' in s else '[6] = { col','	[3] = ' if '	[3] = ' in s else '[5] = { col = C3(150, 140, 255), n = { "Poder oculto legendario", "Legendary hidden power", "Poder oculto lendário" } }, [6] = { col')
i=s.index('-- la probabilidad de cada uno;'); j=s.index('local function miles(x)')
s=s[:i]+'''-- la probabilidad de cada uno; entre todos y el vacío suman exactamente 1
do local a = 0; for _, q in M.L do q.p = 1 / q.en; a += q.p end; M.NADA.p = 1 - a end
-- «1 entre 10 cuatrillones» no entra en un solo número al azar: se tira varias veces seguidas y tienen que salir todas
local function sale(rng, p) while p < 1e-9 do if rng:NextNumber() >= 1e-9 then return false end; p *= 1e9 end; return rng:NextNumber() < p end
function M.saca(rng) -- del más raro al más común, y a cada uno se le descuenta lo que ya se llevaron los anteriores: así cada probabilidad es la que se muestra
	local a = 0; for i = #M.L, 1, -1 do local q = M.L[i]; if sale(rng, q.p / (1 - a)) then return q end; a += q.p end; return M.NADA
end
'''+s[j:]
s=cam(s,'function M.uno(q) local x = 1 / q.p;','function M.uno(q, l) if q.tx then return q.tx[l or 1] or q.tx[1] end; local x = 1 / q.p;')
i=s.index('function M.porc(q)'); j=s.index('return M',i)
s=s[:i]+'''function M.porc(q) local x = q.p * 100; if x < 1e-6 then return "" end; local s = if x >= 1 then string.format("%.1f", x) elseif x >= .001 then string.format("%.4f", x) else string.format("%.7f", x); s = string.gsub(string.gsub(s, "0+$", ""), "%.$", ""); return (string.gsub(s, "%.", ",")) .. " %" end
'''+s[j:]
s=s.replace('-- «1 en N»','-- «1 / N»')
open(f,'w').write(s)
