# dueños de cada decorado, herramientas para otros poderes
f='o20/juego/ReplicatedStorage__Movimiento__Ippo__Platos.luau'; s=open(f).read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:80]); s=s.replace(a,b)
if 'VEZ' not in s:
    r('local vez = 0\n','local VEZ, CLD = {}, nil -- cada poder barre sólo lo suyo: puede haber dos escenas a la vista\n')
    r('if not q then return nil end q.uso = vez','if not q then return nil end q.uso = VEZ[q.du] or 0')
    r('function M.barre() vez += 1 for _, q in HE do if q.puesto and q.uso ~= vez - 1 then','function M.barre(du) du = du or "ippo" local v = VEZ[du] or 0 VEZ[du] = v + 1 for _, q in HE do if q.du == du and q.puesto and q.uso ~= v then')
    r('function M.fuera() vez += 9 M.barre() M.clima(nil) end','function M.fuera(du) du = du or "ippo" VEZ[du] = (VEZ[du] or 0) + 9 M.barre(du) if CLD == du then M.clima(nil) end end')
    s=s.replace('gi = {}, lz = {}, no = {} }','gi = {}, lz = {}, no = {}, du = q[3] or "ippo" }')
    r('function M.clima(n, R, Ce)\n\tif n == CLA then return end','function M.clima(n, R, Ce, du, toma) -- toma: para volver a apuntar el sol en cada corte\n\tlocal k = n and n .. (toma or "") if k == CLA then return end CLD = n and (du or "ippo") or nil')
    r('end CLA = n local q = n and M.CL[n]','end CLA = k local q = n and M.CL[n]')
    r('local MAL\n','') if 'local MAL\n' in s else None
    r('----------------------------------------------------------------- 1 · EL GIMNASIO','''local MAL
local function malla(n, cf, t, c, m, tr) MAL = MAL or game:GetService("ReplicatedStorage"):WaitForChild("Movimiento"):WaitForChild("Instinto"):WaitForChild("Mallas") local o = MAL:FindFirstChild(n) if not o then return nil end o = o:Clone() o.Size = t o.Color = c o.Material = m or LIS o.Transparency = tr or 0 return pon(o, cf) end
M.h, M.pieza, M.cuna, M.cil, M.bola, M.ovalo, M.tubo, M.viga, M.soga, M.caja, M.vario, M.foco, M.punto, M.malla, M.estrella = h, pieza, cuna, cil, bola, ovalo, tubo, viga, soga, caja, vario, foco, punto, malla, estrella
----------------------------------------------------------------- 1 · EL GIMNASIO''')
    r('function M.arma(raiz) --','function M.suma(du, n, f) for _, q in LISTA do if q[1] == n then return end end LISTA[#LISTA + 1] = { n, f, du } end\nfunction M.arma(raiz, du) --')
    r('for _, q in LISTA do if not HE[q[1]] then local m','for _, q in LISTA do if (q[3] or "ippo") == (du or "ippo") and not HE[q[1]] then local m')
    open(f,'w').write(s)
