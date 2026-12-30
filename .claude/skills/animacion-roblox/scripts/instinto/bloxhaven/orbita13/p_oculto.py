import os,re; S='/tmp/claude-0/s/948791003206/scratchpad/'; os.chdir(S)
def cam(s,*q):
    for a,b in q:
        assert a in s,('NO ESTÁ',a[:110]); s=s.replace(a,b)
    return s
N='ReplicatedStorage__Movimiento__JuegoOculto.luau'; s=open('o12/juego/'+N).read()
s=cam(s,
('instinto = require(script.Parent:WaitForChild("Instinto"):WaitForChild("Motor")) }','instinto = require(script.Parent:WaitForChild("Instinto"):WaitForChild("Motor")), gojo = require(script.Parent:WaitForChild("Gojo"):WaitForChild("Motor")) }\nlocal D3 = { "instinto", "gojo" }; local ES3 = { instinto = true, gojo = true } -- los poderes que pasan su escena en el lugar de la pelea, con motor propio'),
('instinto = require(script.Parent.Instinto:WaitForChild("Pelea")) }','instinto = require(script.Parent.Instinto:WaitForChild("Pelea")), gojo = require(script.Parent.Gojo:WaitForChild("Pelea")) }'),
('instinto = MO.instinto.CIELO }','instinto = MO.instinto.CIELO, gojo = MO.gojo.CIELO }'),
('instinto = "o_instinto" }','instinto = "o_instinto", gojo = "o_gojo" }'),('instinto = "ulti" }','instinto = "ulti", gojo = "ulti" }'),
('instinto = 78200059640756 }','instinto = 78200059640756, gojo = require(script.Parent.Gojo:WaitForChild("Sonidos")).aura }; if AURA.gojo < 1 then AURA.gojo = AURA.instinto end'),
('oc_vuelve_i = { "La ulti vuelve en ", "Ultimate back in ", "A ulti volta em " } }','oc_vuelve_i = { "La ulti vuelve en ", "Ultimate back in ", "A ulti volta em " },\n	oc_cora_g = { "DOMINIO LISTO", "DOMAIN READY", "DOMÍNIO PRONTO" }, oc_carga_g = { "El dominio se carga pegando", "Land hits to charge the domain", "Acerte golpes para carregar o domínio" }, oc_modo_g = { "Gojo  ·  azul, rojo y morado", "Gojo  ·  blue, red and purple", "Gojo  ·  azul, vermelho e roxo" }, oc_vuelve_g = { "El dominio vuelve en ", "Domain back in ", "O domínio volta em " } }; local SUF = { instinto = "_i", gojo = "_g" }'),
('instinto = MO.instinto.NOCHE }','instinto = MO.instinto.NOCHE, gojo = MO.gojo.NOCHE }'),
('D.Tx(mp() == "instinto" and k .. "_i" or k)','D.Tx(k .. (SUF[mp()] or ""))'),
('local function mirar(q, esc, con) local In = MO.instinto;','local function mirar(q, esc, con, pod) local In = MO[pod];'),
('local In = MO.instinto; local va = In.enCine(); local hondo = 1; for _, x in ACT do if x.pod == "instinto" then','local In, va; for _, n in D3 do local w = MO[n].enCine(); if w then va = w; In = MO[n] end end; In = In or MO[a and ES3[a.pod] and a.pod or "instinto"]; local hondo = 1; for _, x in ACT do if ES3[x.pod] then'),
('t > x.t0 + CIELO.instinto and','t > x.t0 + CIELO[x.pod] and'),
('va and In.capa() or In.capaPelea()','va and In.capa() or MO.instinto.capaPelea() or MO.gojo.capaPelea()'),
("q.pod == 'instinto' and not q.base and not c and not k then mirar(q, 'despertar', q.con) end","ES3[q.pod] and not q.base and not c and not k then mirar(q, 'despertar', q.con, q.pod) end"),
('if a.pod == "instinto" and not c and not k then mirar(q, MO.instinto.ESC[q.v], q.con) end','if ES3[a.pod] and not c and not k then mirar(q, MO[a.pod].ESC[q.v], q.con, a.pod) end'),
('instinto = { base = .13, des = .34 } }','instinto = { base = .13, des = .34 }, gojo = { base = .11, des = .30 } }'),
('if a.pod == "instinto" then return end; local Mo = MO.tridente','if ES3[a.pod] then return end; local Mo = MO.tridente'),
('M.calla = des and a.pod ~= "instinto" or','M.calla = des and not ES3[a.pod] or'),
('local Tr, In = MO.tridente, MO.instinto; if c or k then In.dejaDeMirar() end; In.abre()','local Tr = MO.tridente; local us = {}; for _, q in ACT do us[q.pod or "tridente"] = true end; for _, q in M.chau or {} do us[q.pod or "tridente"] = true end; for _, n in D3 do local Mo = MO[n]; if c or k then Mo.dejaDeMirar() end; if us[n] or M.us_ and M.us_[n] or Mo.miron() then Mo.abre() end end; M.us_ = us'),
('if pod == "instinto" then\n','if ES3[pod] then\n'),('or In.miron() == u then','or Mo.miron() == u then'),('				In.aura(u, P,','				Mo.aura(u, P,'),
('a.pod == "instinto" and In.listo() or nil','ES3[a.pod] and MO[a.pod].listo() or nil'),
('In.barre(); local mi = mp()','for _, n in D3 do MO[n].barre() end; local mi = mp()'),
('if In.listo() then PE.instinto.dibuja(nil, cam, mi == "instinto" and yoG or nil, nil, dt) end end; In.cierra()','for _, n in D3 do if MO[n].listo() then PE[n].dibuja(nil, cam, mi == n and yoG or nil, nil, dt) end end end; for _, n in D3 do MO[n].cierra() end'),
)
print('quedan:',[s[max(0,m.start()-50):m.end()+30].replace('\n',' ') for m in re.finditer(r'"instinto"|\bIn\.',s)])
open('o13/juego/'+N,'w').write(s)
N='ServerScriptService__Oculto.luau'; s=open('o12/juego/'+N).read()
s=cam(s,('instinto = true }','instinto = true, gojo = true }'),('instinto = B.cineI }','instinto = B.cineI, gojo = B.cineG }'),('instinto = B.pegaI }','instinto = B.pegaI, gojo = B.pegaG }'),
('local ULTI = { a = B.ultiA, b = B.ultiB } -- las dos ultis del Instinto','local ULTI = { instinto = { a = B.ultiA, b = B.ultiB }, gojo = { a = B.ultiG } } -- las ultis que pasan en el lugar: las dos del Instinto y el dominio de Gojo'),
('if a.pod == "instinto" then v = ULTI[q.v] and q.v or "a"; dur = ULTI[v];','local UL = ULTI[a.pod]; if UL then v = UL[q.v] and q.v or "a"; dur = UL[v];'))
open('o13/juego/'+N,'w').write(s)
N='ReplicatedStorage__Movimiento__JuegoBalance.luau'; f='o12/juego/'+N; f=f if os.path.exists(f) else 'o12/base/'+N
open('o13/juego/'+N,'w').write(cam(open(f).read(),('B.OCULTO = { cineI = 55,','B.OCULTO = { cineG = 41.8, pegaG = 2.93, ultiG = 52.4, -- GOJO: el despertar, desde cuándo se le ve el aura y el dominio (segundos)\n	cineI = 55,')))

# íconos y dibujos
import json; I={k:v[0] for k,v in json.load(open('o13/ico/ids.json')).items()}
N='ReplicatedFirst__Estilo.luau'; open('o13/juego/'+N,'w').write(cam(open('o12/juego/'+N).read(),('e_instinto = ',f"e_gojo = {I['e_gojo']}, s_gojo = {I['s_gojo']}, e_instinto = ")))
N='ReplicatedStorage__Movimiento__Iconos.luau'; open('o13/juego/'+N,'w').write(cam(open('o12/juego/'+N).read(),('local SUE = { ',f"local SUE = {{ o_gojo = \"rbxassetid://{I['o_gojo']}\", ")))
