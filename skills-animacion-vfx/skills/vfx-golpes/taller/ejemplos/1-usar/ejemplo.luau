-- EJEMPLO 1: usar los golpes que ya están. LocalScript, al lado de la carpeta VfxGolpes en ReplicatedStorage
local caja = game:GetService("ReplicatedStorage"):WaitForChild("VfxGolpes")
local E = require(caja:WaitForChild("Energia")); local Carga = require(caja:WaitForChild("Carga"))
E.armar(workspace); E.nivel = 2; Carga.nivel = 2 -- 2 alto, 1 medio, 0 bajo
local G = require(caja:WaitForChild("GolpesR"))(E)
task.spawn(Carga.arma, E, caja:WaitForChild("Biblioteca")) -- va armando de fondo; hasta que termina, los golpes no dibujan nada y no dan error
game:GetService("RunService").RenderStepped:Connect(function(dt) if E.vivos > 0 or E.pend then E.paso(math.min(dt, .05)) end end)

-- un color por héroe: con uno alcanza, de ahí salen los cinco tonos
local azul = E.paleta("azul", Color3.fromRGB(60, 140, 255)); local rojo = E.paleta("rojo", Color3.fromRGB(255, 40, 62))

-- al conectar: punto del contacto, hacia dónde va y qué tan fuerte (1, 2 o 3)
local function alPegar(mio, suyo, tipo, fuerza)
	local p = suyo.Position; local dir = (suyo.Position - mio.Position).Unit; local piso = mio.Position.Y - 3
	if tipo == "patada" then G.barrida(azul, mio.Position, dir, fuerza, { y = piso, r = 6 }) -- la barrida va en la cintura del que pega
	elseif tipo == "gancho" then G.gancho(azul, p, Vector3.yAxis, fuerza, { y = piso })
	elseif tipo == "pared" then local r = workspace:Raycast(mio.Position, dir * 12); if r then G.choque(rojo, r.Position, r.Normal, fuerza, { y = piso }) end -- el choque pide la normal de la pared
	else G.corte(azul, p, dir, fuerza, { y = piso }) end
end
return alPegar
