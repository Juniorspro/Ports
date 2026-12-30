import sys; S='/tmp/claude-0/s/948791003206/scratchpad/'
lis,sal,cam=sys.argv[1],sys.argv[2],(sys.argv[3] if len(sys.argv)>3 else '1.0,-.13,14')
s=open(S+'o11/pl_j1.luau').read().split('\n')
s[0]=f'local CAMY, CAMP, CAMD = {cam}; local LISTA, LUG, POD = {{{lis}}}, Vector3.new(690 * 3, 6, -1040 * 3), "gojo"'
t='\n'.join(s).replace('Oc.MO.instinto','Oc.MO.gojo').replace('Oc.pone(POD) end;','A.Ti = X("JuegoTienda") end; A.k0 = (A.k0 or 0) + 1; if A.k0 == 40 then A.Ti.manda("perc", { id = POD }) end; if A.k0 == 90 then A.Ti.pone(1) end;').replace('pod = "instinto"','pod = "gojo"').replace('In.ESC[q[1]]','"ulti"').replace('T + 55','T + 41.8').replace('u > 400','u > 700')
a=t.index('	if q[1] == "poder"'); b=t.index('\n',a)
t=t[:a]+'''	if q[1] == "poder" then if u == 1 and not q.sigue then junto(s, 16); Oc.PE[POD].cool = 0 end; e.poderD = u % 6 == 1 and not q.sigue; local g = Oc.PE[POD].g; if g.raf and g.raf.t >= q[2] or u > 200 then warn(string.format("PO poder t %s quita %.0f cerca %d est %s cool %s", tostring(g.raf and g.raf.t), 9e5 - L.hp, #Lad.cerca(s.p, 50), L.est, tostring(Oc.PE[POD].cool))); sigue("p" .. q[2]) end; return end
	if q[1] == "deja" then if u > q[2] then sigue(q[3]) end; return end'''+t[b:]
a=t.index('	-- escenas:')
t=t[:a]+'''	if q[1] == "apaga" then if u == 1 then local F = require(R.Gojo.Fx); if A.vie then F[A.vie[1]] = A.vie[2]; A.vie = nil end; if q[2] and F[q[2]] then A.vie = { q[2], F[q[2]] }; F[q[2]] = function() return setmetatable({}, { __newindex = function() end }) end end; warn("PO apaga " .. tostring(q[2])) end; if u > 6 then sigue("sin_" .. tostring(q[2])) end; return end
'''+t[a:]
t=t.replace('(A.q3 or 9)','(A.q3 or 3.5)').replace('if LISTA[ip] and LISTA[ip][1] ~= q[1] then','if LISTA[ip] and LISTA[ip][1] ~= q[1] and LISTA[ip][1] ~= "apaga" then')
t=t.replace('	T = A.T0 + q[2]; if u >','''	if q.hasta and q[2] < q.hasta then q[2] = math.min(q.hasta, q[2] + (q.paso or .07)); T = A.T0 + q[2]; if math.floor(q[2] / 5) ~= A.q5 then A.q5 = math.floor(q[2] / 5); warn("PO va por " .. q[2]) end; A.u = 1; return end
	T = A.T0 + q[2]; if u >''')
open(S+sal,'w').write(t)
