--!optimize 2
-- R6.luau · el cuerpo por DOS PUNTOS. En R6 el bloque del brazo es el antebrazo (codo → mano) y el de la pierna, la canilla (rodilla → pie).
-- La parte de arriba no se dibuja, se imagina: por eso cada bloque se define con sus dos puntas y una torsión, nunca con ángulos de hombro o cadera.
--
--   local rig = R6.rig(personaje)                                  -- junta los Motor6D y apaga las animaciones comunes
--   RunService.PreSimulation:Connect(function()
--       R6.pone(rig, R6.pose(torso, { d = "recto", i = "guarda", D = "medio", I = "cuelga" }))
--   end)
--
-- Coordenadas de una pose: (afuera, arriba, adelante) en studs desde el centro del torso. La izquierda se espeja sola.
local R6 = {}
local V, CF = Vector3.new, CFrame.new
R6.PIEZAS = { "Torso", "Head", "Right Arm", "Left Arm", "Right Leg", "Left Leg" }
R6.MOTORES = { "RootJoint", "Neck", "Right Shoulder", "Left Shoulder", "Right Hip", "Left Hip" }
-- { codo o rodilla (3), mano o pie (3), torsión en grados }
R6.BRAZO = {
	cae = { 1.52, .92, -.02, 1.56, -1.05, .22, 8 }, suelto = { 1.6, .8, .12, 1.75, -1.08, .62, -10 },
	guarda = { 1.4, -.42, .5, .88, .95, 1.95, 40 }, guardaA = { 1.52, -.3, .12, .95, .9, 1.4, 30 },
	carga = { 1.62, .42, -1.15, 1.42, -.3, .68, 70 }, cargaL = { 1.75, .62, -1.75, 1.5, -.1, .05, 80 },
	recto = { .85, .5, 1.22, .3, .55, 3.15, 200 }, palma = { .95, .15, 1.15, .35, .35, 3, 120 },
	gancho = { 1.85, .45, .95, .15, .62, 2, 110 }, upper = { 1, -.35, 1.35, .45, 1.35, 2.35, 150 }, codo = { .55, .85, 1.75, 1.75, .35, .25, 90 },
	atras = { 1.62, .45, -.35, 1.85, -.75, -1.85, -20 }, abre = { 1.62, .7, .05, 3.35, 1.05, -.55, -40 }, cruza = { 1.15, .1, .95, -.45, .85, 1.85, 60 },
	arriba = { 1.45, 1.35, .2, 1.2, 3.2, .55, 120 }, recoge = { 1.15, -.45, .85, .15, -.05, 2.15, 50 }, cubre = { 1.05, 0, 1.05, .35, 1.55, 1.95, 80 },
	piso = { 1.35, -.35, .95, 1.45, -1.85, 2.1, 0 }, mira = { 1.25, -.25, .55, .62, .62, 2.05, 150 }, vuela = { 1.7, .35, -.6, 2.55, .15, -2.2, -30 },
}
R6.PIERNA = {
	cuelga = { .5, -1, .1, .55, -2.95, -.12, 0 }, medio = { .5, -.85, .55, .52, -2.65, -.25, 0 }, pliega = { .52, -.55, 1.05, .55, -2.05, -.18, 0 },
	rodilla = { .42, -.1, 1.65, .5, -1.75, .6, 0 }, atras = { .5, -1.15, -.05, .58, -1.95, -1.8, 0 }, estira = { .5, -1.25, -.35, .55, -2.2, -2.1, 0 },
	patea = { .35, -.45, 1.1, .2, -.05, 3.05, 0 }, pateaA = { .38, .05, 1.05, .25, 1.55, 2.4, 0 }, lado = { 1.05, -.65, .35, 3, -.35, .45, -70 },
	hacha = { .32, .55, .85, .25, 2.35, 1.55, 0 }, talon = { .4, -.6, 1.05, .35, -1.55, 2.85, 0 }, encoge = { .55, -.35, 1.15, .6, -1.75, -.45, 0 },
}
-- El bloque: su +Y va de la mano al codo. `marco` da el frente (la rotación del torso) y `giro` lo rueda sobre su propio eje.
function R6.bloque(codo: Vector3, mano: Vector3, giro: number?, marco: CFrame?): (CFrame, number)
	local d = codo - mano
	local arriba = if d.Magnitude > .01 then d.Unit else Vector3.yAxis
	local m = (marco or CFrame.identity).Rotation
	local c = m.YVector:Dot(arriba) -- giro mínimo que lleva el «arriba» del torso al del bloque: así nunca da la vuelta solo
	local eje = m.YVector:Cross(arriba)
	local r = if eje.Magnitude < 1e-4 then (if c > 0 then m else m * CFrame.Angles(math.pi, 0, 0)) else CFrame.fromAxisAngle(eje.Unit, math.acos(math.clamp(c, -1, 1))) * m
	local largo = math.clamp(d.Magnitude / 2, .8, 1.34) -- 1 = medida normal; más de 1,34 se ve de goma
	return CF(mano + arriba * largo) * r * CFrame.Angles(0, math.rad(giro or 0), 0), largo
end
local function punto(torso: CFrame, x: number, y: number, z: number, lado: number) return torso * V(x * lado, y, -z) end
-- torso: CFrame del centro del torso · q = { d=, i=, D=, I= } con un nombre de pose o una lista de 7 números · cabeza: CFrame relativo al cuello (opcional)
function R6.pose(torso: CFrame, q: any, cabeza: CFrame?): ({ CFrame }, { number })
	local C, L = { torso, torso * CF(0, 1, 0) * (cabeza or CFrame.identity) * CF(0, .5, 0) }, { 1, 1 }
	for k, n in { "d", "i", "D", "I" } do
		local brazo, lado = k <= 2, if k % 2 == 1 then 1 else -1
		local v = q[n] or (if brazo then "cae" else "cuelga")
		if type(v) == "string" then v = (if brazo then R6.BRAZO else R6.PIERNA)[v] end
		C[k + 2], L[k + 2] = R6.bloque(punto(torso, v[1], v[2], v[3], lado), punto(torso, v[4], v[5], v[6], lado), v[7] * lado, torso)
	end
	return C, L
end
function R6.rig(ch: Model)
	local r = { ch = ch, raiz = ch:WaitForChild("HumanoidRootPart") :: BasePart, p = {}, m = {} }
	for i, n in R6.PIEZAS do r.p[i] = ch:WaitForChild(n) end
	for i, n in R6.MOTORES do r.m[i] = (if i == 1 then r.raiz else r.p[1]):FindFirstChild(n) end
	local a = ch:FindFirstChild("Animate") if a and a:IsA("LocalScript") then a.Enabled = false end
	local h = ch:FindFirstChildOfClass("Humanoid") local an = h and h:FindFirstChildOfClass("Animator")
	if an then for _, t in an:GetPlayingAnimationTracks() do t:Stop(0) end end
	return r
end
-- Pone las seis piezas. Con motores escribe Transform (se llama en PreSimulation, después del Animator); un muñeco anclado sin motores se mueve por CFrame.
function R6.pone(r, C: { CFrame })
	for i = 1, 6 do
		local m = r.m[i]
		if m and not r.p[i].Anchored then
			local a = if i == 1 then r.raiz.CFrame else C[1]
			m.Transform = m.C0:Inverse() * a:Inverse() * C[i] * m.C1
		else r.p[i].CFrame = C[i] end
	end
end
function R6.suelta(r) for i = 1, 6 do if r.m[i] then r.m[i].Transform = CFrame.identity end end local a = r.ch:FindFirstChild("Animate") if a then a.Enabled = true end end
function R6.punta(c: CFrame, largo: number?) return c * V(0, -(largo or 1), 0) end -- mano o pie
return R6
