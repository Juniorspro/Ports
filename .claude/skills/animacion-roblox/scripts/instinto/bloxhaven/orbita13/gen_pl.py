import sys; S='/tmp/claude-0/s/948791003206/scratchpad/'
esc,fs,lug,sal=sys.argv[1],sys.argv[2],sys.argv[3],sys.argv[4]
s=open(S+'po/pl_a.luau').read().split('\n'); o=[]
o.append(f'local FS, LUG, ESC = {{{fs}}}, V3({lug}), "{esc}"'.replace('V3','Vector3.new'))
for l in s:
    if l.startswith('local PARTE') or l.startswith('local function tde') or l.startswith('--'): continue
    if 'local LU = LUG' in l: l=l.replace('LUG or V(4 * 212 * 3, 4, -5 * 86 * 3)','LUG').replace('tv, nF = "carga", os.clock(), 0, 0, 1, nil, 1000, 0','tv, nF = "carga", os.clock(), 0, 0, 1, nil, 1000, 0')
    if 'if fase == "carga"' in l: l=l.replace('Mo = Oc.motor;','yo:SetAttribute("poder", "gojo"); Mo = Oc.motor; Mg = Oc.MO.gojo; Mo.elige = Mg.elige;').replace('Mo.traza = function(k) warn(string.format("PO etapa %s %.1f s cuadro %d", k, os.clock() - t0, nF)) end;','')
    if 'Mo.elige(P, V(7, 0, 2))' in l: l=l.replace('Mo.elige(P, V(7, 0, 2))','Mg.elige(P, V(7, 0, 2), { ESC })').replace('local q0 = os.clock();','local q0 = os.clock(); while not Mg.listo() do task.wait(.2) end;').replace('A.y = y; A.P = P end)','A.y = y; A.P = P end)')
    if 'if fase == "elige"' in l:
        l='''	if fase == "elige" then if A.y then fase = "cine"; local re = function() return tv end; Oc.MO.tridente.reloj = re; Mg.reloj = re; Oc.blanco_ = L; Oc.ACT[yo.UserId] = nil; table.clear(Oc.ACT)
		local lu = { A.P.X, A.P.Y, A.P.Z, A.y }
		if ESC == "despertar" then Oc.llega({ u = yo.UserId, id = 1, b = "errantes", pod = "gojo", t0 = tv, ini = tv + 41.8, fin = tv + 500, pausa = 0, o = lu })
		else Oc.llega({ u = yo.UserId, id = 1, b = "errantes", pod = "gojo", t0 = tv - 60, ini = tv - 18, fin = tv + 500, pausa = 0, o = lu }); Oc.corazon({ t = "ocus", u = yo.UserId, id = 1, t0 = tv, dur = 33, v = "a", o = lu, antes = 0, fin = tv + 540, npc = { g = 1 } }) end
		warn("PO arranca " .. ESC .. " " .. tostring(Mg.enCine() ~= nil)) end; return end'''
    if 'local F = FS[ip]' in l: l=l.replace('warn("PO fin vida L','warn("PO en cine " .. tostring(Mg.enCine() ~= nil)); warn("PO fin vida L')
    if 'local T = 1000' in l: l=l.replace('tde(F)','F').replace('Mo.enCine() ~= nil','Mg.enCine() ~= nil')
    if l.startswith('local X = '): l=l.replace('local Pr, Lad, Oc, Mo;','local Pr, Lad, Oc, Mo, Mg;')
    o.append(l)
open(S+sal,'w').write('\n'.join(o))
