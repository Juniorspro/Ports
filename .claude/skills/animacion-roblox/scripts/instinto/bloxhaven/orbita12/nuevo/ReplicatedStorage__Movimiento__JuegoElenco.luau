-- ELENCO: los poderes que se pueden sacar en Lucky Power. Una fila por poder; cuando haya uno nuevo se agrega una fila y listo.
-- id: nombre interno (se guarda en la partida, no cambiarlo) · en: sale una vez cada tantas tiradas
-- oc: poder oculto (trae pelea, despertar y ulti propios) · col: color de su luz · n / d: nombre y frase en es, en, pt
local M = {}; local C3 = Color3.fromRGB
M.LUG, M.GRATIS = 10, 5 -- lugares de la mochila y cuántos vienen abiertos
M.SLOTS = { [6] = { r = 9, id = 3755608605 }, [7] = { r = 199, id = 3755608612 }, [8] = { r = 299, id = 3755608625 }, [9] = { r = 399, id = 3755608634 }, [10] = { r = 499, id = 3755608642 } } -- los demás se abren con Robux: precio y producto
M.DAN = 5 -- tiradas de regalo cada 5 minutos
M.RAR = { [1] = { col = C3(172, 186, 208), n = { "Sin poder", "No power", "Sem poder" } }, [3] = { col = C3(255, 84, 92), n = { "Poder oculto", "Hidden power", "Poder oculto" } }, [6] = { col = C3(150, 232, 255), n = { "Poder oculto secreto", "Secret hidden power", "Poder oculto secreto" } } }
M.L = { -- sólo los poderes que existen de verdad en el juego
	{ id = "tridente", en = 3.5, r = 3, oc = "tridente", col = C3(255, 52, 60), n = { "Asgore", "Asgore", "Asgore" }, d = { "Rey del fuego: lluvia de tridentes", "King of fire: rain of tridents", "Rei do fogo: chuva de tridentes" } },
	{ id = "instinto", en = 1000000, r = 6, oc = "instinto", col = C3(176, 226, 255), n = { "Goku UI", "Goku UI", "Goku UI" }, d = { "El cuerpo pelea solo. Dos ultis distintas", "The body fights on its own. Two ultimates", "O corpo luta sozinho. Duas ultis diferentes" } },
}
M.NADA = { id = "", r = 1, col = C3(150, 168, 200), n = { "Nada", "Nothing", "Nada" }, d = { "Esta vez no salió ningún poder", "No power this time", "Desta vez não saiu nenhum poder" } } -- lo que sobra hasta 1: la tirada sale vacía y la mochila queda como estaba
M.D = {}; for i, q in M.L do q.i = i; M.D[q.id] = q end
-- la probabilidad de cada uno; entre todos y el vacío suman exactamente 1
do local s = 0; for _, q in M.L do q.p = 1 / q.en; s += q.p end; M.NADA.p = 1 - s end
function M.saca(rng) -- del más raro al más común: así los números chiquitos no se pierden en la suma
	local u, a = rng:NextNumber(), 0; for i = #M.L, 1, -1 do a += M.L[i].p; if u < a then return M.L[i] end end; return M.NADA
end
local function miles(x) local s = tostring(math.floor(x + .5)); while true do local q, k = string.gsub(s, "^(%d+)(%d%d%d)", "%1.%2"); s = q; if k == 0 then return s end end end; M.miles = miles
function M.uno(q) local x = 1 / q.p; if x < 100 then return (string.gsub(string.gsub(string.format("%.1f", x), "%.0$", ""), "%.", ",")) end; return miles(x) end -- «1 en N»
function M.porc(q) local x = q.p * 100; local s = if x >= 1 then string.format("%.1f", x) else string.format("%.4f", x); s = string.gsub(string.gsub(s, "0+$", ""), "%.$", ""); return (string.gsub(s, "%.", ",")) .. " %" end
return M
