-- Referencia local. Usar desde un LocalScript en StarterPlayerScripts de una copia de prueba.
-- Copiar únicamente ReplicatedStorage/VfxGolpes desde Fulgor41-HD.rbxl.
-- En el muestrario FulgorPlay ya hay un reloj, no instales este segundo controlador allí.
local rs = game:GetService("ReplicatedStorage")
local carpeta = assert(rs:WaitForChild("VfxGolpes", 10), "Falta el banco VfxGolpes de Fulgor 4.1")
local banco = require(assert(carpeta:WaitForChild("Sesion", 10), "Falta Sesion")).auto(2)
local fin = os.clock() + 25
repeat
    task.wait()
until (not banco.cargando and (banco.laminas or banco.sinRecursos)) or os.clock() > fin
if banco.cargando or not banco.laminas then
    warn("El banco todavía no está disponible", banco:info(), banco.detalle)
    return
end

local function contacto(punto, salida, alturaPiso)
    local azul = Color3.fromRGB(40, 166, 255)
    return banco:golpe("gancho", azul, punto, salida, 2, {y = alturaPiso})
end

-- Ensayo visual en (0, 4, 0), sobre un piso con cara superior a Y = 0.
-- Cambiá estas coordenadas si el escenario de prueba está en otra posición.
-- Al integrarlo, reemplazá esta llamada por el contacto confirmado de tu juego.
local ok = contacto(Vector3.new(0, 4, 0), Vector3.new(0, 0.94, -0.34), 0)
print("[ContactoHD]", ok, banco:info())

