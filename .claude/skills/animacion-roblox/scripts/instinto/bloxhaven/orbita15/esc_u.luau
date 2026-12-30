----------------------------------------------------------------- 2 · LA ULTI (52,4 s): expansión de dominio, «Vacío Infinito». Sin diálogo; le pega en la cabeza, todo negro, y el otro muere
-- todo se ubica en la pantalla: x, y van de -.5 a .5 (derecha y arriba) y los tamaños son partes del alto o del ancho del cuadro
local function pp(cam, d, x, y) local a = 2 * d * math.tan(rad(S.cam.FieldOfView) / 2) local w = a * razon() return cam.Position + cam.LookVector * d + cam.RightVector * (x * w) + cam.UpVector * (y * a), a, w end
local function marco(cam, d, cx, cy, hw, hh, color) -- todo de un color menos un rectángulo
	local function losa(x0, x1, y0, y1) if x1 - x0 > .002 and y1 - y0 > .002 then local p, a, w = pp(cam, d, (x0 + x1) / 2, (y0 + y1) / 2) F.malla("bloque", cam - cam.Position + p, V((x1 - x0) * w, (y1 - y0) * a, .2), color, 0, NEON) end end
	losa(-1.2, cx - hw, -1.2, 1.2) losa(cx + hw, 1.2, -1.2, 1.2) losa(cx - hw - .01, cx + hw + .01, cy + hh, 1.2) losa(cx - hw - .01, cx + hw + .01, -1.2, cy - hh)
end
-- rayas que salen de un punto y se vienen encima: una fija y cuatro que crecen, desfasadas
local function rayas(img, cam, d, x, y, t, op, vel, k0, k1, color)
	local p, _, w = pp(cam, d, x, y) k0, k1 = k0 or 1.45, k1 or 3.5
	F.cartel(img, p, w * mez(k0, k1, .42), w * mez(k0, k1, .42), nil, color, 1 - .62 * op, 13, 1.3)
	for i = 0, 3 do local u = (t * vel + i / 4) % 1 local k = w * mez(k0, k1, u ^ 1.5) F.cartel(img, p - cam.LookVector * (.3 + i * .2), k, k, nil, color, 1 - op * .6 * sin(pi * u) ^ 1.6, i * 77 + floor(t * vel + i / 4) * 41, 1.8) end
end
-- rayas acostadas que pasan volando
local function hilos(img, cam, d, t, op, vel, k, color, rot)
	for j = 0, 1 do for i = 0, 1 do local K = k * (1 + .4 * j) local x = ((t * vel * (1 + .55 * j) + i / 2) % 1 - .5) * 2 * K local p, a, w = pp(cam, d - j * 2, x * cos(rad(rot or 0)), -x * sin(rad(rot or 0)) * razon() + .06 * j) F.cartel(img, p, w * K * 1.02, a * (1.35 + .7 * j), nil, color, 1 - op * (1 - .35 * j), rot or 0, 1.25) end end
end
local function vienen(cam, d, x, y, t, n, sem, op, c1, c2, vel) -- un túnel de verdad: rayas de luz que nacen en el fondo y le pasan por al lado a la cámara
	local o = pp(cam, 105, x, y) local ej = (cam.Position - o).Unit local X = ej:Cross(cam.UpVector).Unit local Y_ = X:Cross(ej) local L = (cam.Position - o).Magnitude vel = vel or 1
	for i = 1, n do
		local f = t * vel * (.75 + .8 * h(i, sem)) + h(i, sem + 1) local u = f % 1 local j = i + floor(f) * 31 % 907 local g = (i + .8 * h(j, sem + 2)) / n * 6.283 local r = 4.5 + 15 * h(j, sem + 3) local dir = X * cos(g) + Y_ * sin(g)
		local z = L * 1.02 * u ^ 1.7 local l = 5 + 17 * u local p, q = o + ej * z + dir * r * (.25 + .75 * u), o + ej * (z + l) + dir * r * min(1, .3 + .75 * u)
		F.tramo(p, (q - p) * .33, q, (q - p) * .33, .02, (.07 + .80 * h(j, sem + 4) ^ 2) * max(.06, 1.05 - z / L), if j % 5 < 2 then BL elseif j % 2 == 0 then c1 else c2, 1 - op * min(1, u * 5), 2.6, 1)
	end
end
local function pasan(cam, d, t, n, sem, op, c1, c2, rot, vel) -- lo mismo, acostadas: cada una a su distancia
	local g = rad(-(rot or 0)) local X, Y_ = cam.RightVector * cos(g) + cam.UpVector * sin(g), cam.UpVector * cos(g) - cam.RightVector * sin(g)
	for i = 1, n do
		local f = t * vel * (1.4 + 1.3 * h(i, sem)) + h(i, sem + 1) local j = i + floor(f) * 31 % 907 local z = 12 + 48 * h(j, sem + 2) local _, a, w = pp(cam, z, 0, 0) local c = cam.Position + cam.LookVector * z + X * (((f % 1) * 2.8 - 1.4) * w) + Y_ * (((i + h(j, sem + 3)) / n - .5) * a * 1.25) local l = X * w * (.2 + .4 * h(j, sem + 4))
		F.tramo(c - l, l * .66, c + l, l * .66, .02, (.03 + .13 * h(j, sem + 5) ^ 2) * z * .06, if j % 5 < 2 then BL elseif j % 2 == 0 then c1 else c2, 1 - op * (.6 + .4 * h(j, sem + 5)), 2.4, 3)
	end
end
local function estrellado(cam, c, t, w, op) -- el golpe en luz: halo, destello y rayas que se abren desde el puño, por detrás de los cuerpos
	local z = (c - cam.Position):Dot(cam.LookVector) local _, a = pp(cam, z, 0, 0) local v = c - cam.Position local x, y = v:Dot(cam.RightVector) / (a * razon()), v:Dot(cam.UpVector) / a local q, b, an = pp(cam, 80, x, y) local g = fuera((w + .06) / .16)
	capa(cam, 80, "halo", q, b * 1.5 * g, b * 1.5 * g, nil, VIO, 1 - .75 * op, 0, 1.4) capa(cam, 70, "halo", q, b * .7 * g, b * .7 * g, nil, P(236, 230, 255), 1 - op, 0, 2)
	for i = 1, 44 do
		local k = i + floor(t * 12) * 57 local r = (i + .8 * h(k, 131)) / 44 * 6.283 local d = cam.RightVector * cos(r) + cam.UpVector * sin(r) local l = b * (.25 + .85 * h(k, 132) ^ 1.6) * g local e = b * (.004 + .016 * h(k, 133) ^ 2)
		capa(cam, 64, "halo", q + d * (b * .10 + l * .5), l * 1.4, e * 4, nil, if i % 3 == 0 then P(24, 14, 60) elseif i % 3 == 1 then P(120, 86, 255) else P(76, 150, 255), 1 - op, -math.deg(r), 1.3)
	end
end
local function trozo(cam, d, x, y, a_, k, op, rot) -- pedazo de vacío que vuela: un racimo de astillas encendidas que gira
	local p, a = pp(cam, d * .55, x, y) local s = a_ * a * .5 local g = CF(p) * A(S.t * 1.1 + k * 2, S.t * .8 + k, rad(rot or 0))
	for i = 1, 11 do local v = V(h(i, k + 31) - .5, h(i, k + 32) - .5, h(i, k + 33) - .5) if v.Magnitude > .05 then local e = (g * CF(v.Unit * s * (.15 + .5 * h(i, k + 34)))) F.astilla(e.Position, e.Position - p, s * (.35 + .6 * h(i, k + 35)), s * (.10 + .12 * h(i, k + 36)), if i % 3 == 0 then BL elseif i % 3 == 1 then P(255, 206, 255) else VIO, 1 - op) end end
	F.cartel("halo", p, s * 2.6, s * 2.6, nil, VIO, 1 - .4 * op, 0, 1.5)
end
-- el vacío: negro azulado, la niebla que cruza y el agujero con su anillo de luz. alto: tamaño del dibujo (el anillo mide 0,7 de eso)
local function vac(cam, t, x, y, alto, dx, dy, kn)
	liso(cam, 210, P(3, 4, 12)) fondo("gj_cosmos", cam, 184, kn or 1.25, 1, nil, 0, 1.1, (dx or .12) + .01 * sin(t * .4), dy or 0) fondo("gj_cosmos", cam, 160, (kn or 1.25) * 1.35, .35, P(150, 190, 255), 0, 1.1, (dx or .12) - .05 + .02 * sin(t * .3), (dy or 0) + .05)
	local p, a = pp(cam, 120, x, y) a = a * alto
	capa(cam, 138, "halo", p, a * 1.9, a * 1.7, nil, P(74, 104, 226), .52, 0, 1.2) mosaico("gj_hoyo", cam, p, a, a, BL, 0, 1.6 * sin(t * .5), 1.2)
	-- encima de la pintura, lo que gira de verdad: el disco de luz en capas, inclinado, y los anillos de fotones
	local R = a * .335 local c = CF(p) * (cam - cam.Position) local g = c * A(rad(78), 0, rad(9))
	F.aro3(c * A(rad(90), 0, 0), R * 1.04, R * .07, P(255, 240, 214), .15, 2.6) F.aro3(c * A(rad(90), 0, 0), R * 1.12, R * .16, P(150, 180, 255), .55, 2, .3, t * .5) F.aro3(c * A(rad(90), 0, 0), R * 1.2, R * .05, BL, .3, 2.6, .55, -t * .8)
	for i = 1, 11 do local r = R * (1.35 + .15 * i) F.aro3(g * CF(0, R * .04 * sin(i * 2.3), 0), r, R * (.09 + .04 * h(i, 521)), if i < 4 then P(255, 244, 226) elseif i % 3 == 0 then P(255, 214, 160) elseif i % 3 == 1 then P(186, 204, 255) else P(110, 136, 240), .40 + .04 * i, 2, .30 + .45 * h(i, 522), t * 2.2 / (1 + i * .16) + i * 2.1) end
	estrellas(cam, t, 60, 1, 540) polvillo(cam, t, 24, P(196, 214, 255), .9, 560, 1.5) F.emite("vacio", "nubecita", cam * CF(0, -5, -34), V(70, 12, 30), 3, P(70, 90, 170), 1.6, .35)
end
-- borde de espuma con volumen alrededor de un agujero redondo. r: radio (respecto del alto de la pantalla) · filas: { radio, bolas, tamaño }
local function boca(cam, d, cx, cy, r, filas, color, sombra, sem, achata)
	local a = 2 * d * math.tan(rad(S.cam.FieldOfView) / 2) local ra, t = razon(), S.t
	for q, f in filas do for i = 1, f[2] do
		local n = i + q * 100 + sem local g = i / f[2] * 6.283 + .5 * h(n, 621) + .06 * sin(t * 1.3 + n) local R = r * f[1] * (1 + .16 * (h(n, 622) - .5) + .02 * sin(t * 3 + n * 2)) local b = r * f[3] * (.62 + .76 * h(n, 623))
		local x, y = cx * ra + cos(g) * R, cy + sin(g) * R * (achata or 1) if abs(x) < ra * .5 + b and abs(y) < .5 + b then local z = d * (1.02 - .10 * h(n, 624)) local m = a * z / d F.malla("bola", CF(cam * V(x * m, y * m, -z)), V(b, b, b) * 2 * m, color:Lerp(sombra, .8 * h(n, 625) ^ 1.5), 0, NEON) end
	end end
end
-- tinta blanca con cuerpo: masas de bolas a distinta profundidad que respiran y se corren solas. Al mover la cámara se ve que tienen espesor, y no depende de que cargue ninguna imagen
local TINTA3 = { man_A = "883 200 119 522 194 119 717 167 119 595 133 119 539 56 119 822 500 95 656 61 93 461 -39 90 561 294 87 811 139 84 189 44 80 745 500 78 789 228 70 -889 0 67 -100 -28 65 239 89 63 361 -6 63 -717 456 62 483 -161 62 617 339 61 428 206 61 122 39 61 661 411 56 883 106 56 717 444 52 611 -6 52 467 117 52 806 283 49 272 128 49 78 22 49 -50 0 49 394 -61 49 -495 -206 49 439 150 49 472 -111 49 572 -33 48 517 350 47 883 317 45 533 -39 45 -217 -72 45 -739 500 44 -778 433 44 472 278 43 311 6 43 839 78 41 -672 -211 41 -244 -100 39 672 250 39 261 44 39 -150 -39 39 -122 -78 39 533 -150 39 489 -211 39 -172 -106 37 -533 -189 37 633 294 37 -11 -6 37 150 -6 37 567 -167 37 -695 500 36 383 189 36 728 72 36 617 -228 36 828 422 35 -889 -283 35 -117 22 33 33 6 33 -461 -183 33 -861 -50 32 883 456 31 -817 439 31 -789 400 31 622 389 31 550 367 31 656 367 31 700 267 31 178 144 31 200 122 31 444 72 31 -183 -50 31 -489 -244 31 683 500 28 389 233 28 -889 56 28 367 -89 28 -656 -183 28 -817 -261 28 -667 456 27 761 439 27 828 322 27 611 228 27 -889 -117 27 506 -239 27 639 -250 27 800 428 26 756 417 26 472 339 26 639 222 26 444 33 26 656 -17 26 572 -72 26 -228 -128 26 -761 -233 26 -706 406 25 378 256 25 11 111 25 372 44 25 -850 39 25 700 -39 25 328 -44 25 -283 -106 25 -428 -156 25 -467 -233 25 806 72 23 228 -6 23 756 78 23 -139 72 23 -50 -39 23 845 -150 23 456 311 23 617 422 23 -339 -94 23 -795 -256 23 -711 -183 20 -845 -28 23 -67 -67 23 -761 -211 23 -44 -122 23 -200 -133 23 550 456 20 -733 361 20 506 -378 20 722 28 20 150 -67 23 -561 -200 20 -800 500 20 850 289 20 839 367 20 656 -267 20 -528 -228 20 -767 383 23 -845 489 23 139 83 20 -611 -206 20 800 322 20 -595 -222 20 -545 -161 20 317 -28 23 883 -183 19 -861 -272 20 578 -194 19 850 328 20 -889 428 20 -739 411 23 -839 289 20 311 111 19 189 -94 20 -645 450 19 328 39 20 289 89 20 -239 -33 20 -406 -183 20 -611 -156 19 589 -256 20 506 -361 19 -67 44 20 272 167 20 -817 -283 19 433 -111 19 244 11 20 156 100 20 556 -200 19 -150 -128 19 -406 -133 19 100 144 20 -389 -133 19 733 261 19 706 400 19 -889 -56 19 -889 -94 19 689 -6 20 -567 -139 19 683 -344 19 89 100 19 -317 -100 18 -578 -200 19 511 -94 19 828 344 19 -250 -133 19 372 217 19", man_B = "-889 500 119 695 500 119 -889 206 119 883 -11 119 861 -106 119 789 -172 119 883 -200 119 806 -267 119 883 -322 119 783 -361 119 -789 -400 119 700 -417 119 861 -417 119 -889 -433 119 611 -461 119 778 -472 119 -756 -489 119 883 150 106 -795 183 100 -795 500 93 -889 111 89 -695 500 80 650 417 78 -889 406 78 -428 500 75 -117 500 69 522 -494 67 789 500 64 -717 167 64 778 450 61 -828 428 58 -700 -361 58 -811 -306 56 556 -378 54 -817 106 52 506 -344 52 -428 -494 52 -889 300 52 -722 228 50 717 -111 48 811 411 47 883 233 45 267 -356 45 600 -367 44 -689 250 43 -661 -494 43 -217 -494 43 -822 378 43 589 422 41 -667 161 41 739 417 39 -889 39 39 789 -33 39 711 -256 39 -595 500 39 -61 500 39 622 361 39 -672 -444 39 -311 -494 39 800 44 37 -695 -417 37 -822 -261 37 200 -272 37 111 183 36 -722 117 36 -811 261 35 806 178 35 806 122 35 633 -350 35 -628 500 33 -561 500 33 883 417 33 856 411 33 -617 -494 33 -883 344 32 144 194 32 839 72 32 517 -439 32 -383 -483 32 -178 -494 32 -67 -494 32 -550 456 31 -845 289 31 -656 244 31 661 -94 31 695 -156 31 133 -322 31 689 -322 31 239 -333 31 400 500 28 428 500 28 561 406 28 745 -83 28 -767 -306 28 600 500 27 883 478 27 656 356 27 167 183 27 -728 83 27 -683 -317 27 -639 -428 27 -367 500 26 883 500 26 606 461 26 -750 439 26 689 367 26 711 350 26 -817 344 26 -772 106 26 639 -106 26 72 -183 26 67 -206 26 700 -206 26 -556 -494 25 678 -261 26 -78 461 25 -672 -278 26 495 -428 23 -728 -322 26 467 -361 25 -795 -250 23 194 -439 25 656 -333 25 -622 39 25 711 400 25 -322 -61 25 -244 289 25 478 -467 25 -545 417 23 522 -306 25 -456 444 23 -661 194 23 -850 -328 23 261 367 23 -656 -350 23 700 -6 23 -889 -50 23 839 494 25 133 128 23 822 94 23 -489 200 20 495 -450 23 -222 -378 23 261 406 23 883 328 23 -889 6 23 278 -389 23 56 -56 23 589 356 23 -750 256 23 -300 -22 23 -172 -361 23 -633 56 23 -506 500 23 217 -311 23 772 -72 23 -889 -150 23 -233 -461 23 733 -44 23 -17 383 20 556 372 23 -206 483 23 789 17 20 -411 -144 23 -117 444 20 500 -389 23 -783 261 20 -472 461 20 583 -133 20 -889 -339 23 350 78 20 -417 439 20 -633 -333 20 -372 422 20 -567 111 20 528 -417 20 -189 -228 20 172 -250 20 -161 467 20 -706 433 20 278 106 20 750 -33 20 -633 256 20 183 -422 20 378 500 20 -67 400 20 -645 -183 20 -600 -450 20 -528 500 20 -689 -294 20", man_C = "-761 500 119 -667 500 119 -572 500 119 144 500 119 239 500 119 -717 417 119 189 417 119 -811 383 119 272 372 119 -889 328 119 -811 272 119 339 -261 119 228 -294 119 306 -350 119 -889 217 111 78 -367 110 400 -344 108 -539 411 105 11 -494 102 -578 -11 98 128 344 97 -728 -161 97 -622 417 96 167 -367 90 -695 -306 85 -478 356 84 411 33 82 728 -94 80 -889 39 79 489 -344 79 272 -439 77 -889 128 74 -728 -239 73 811 383 69 745 -33 69 367 350 68 722 450 65 -239 -494 65 883 394 65 -889 -494 62 200 311 61 250 -494 61 -622 -78 61 333 500 60 350 -167 60 -683 328 58 -833 -67 58 256 278 56 239 217 56 -795 -94 56 733 500 55 6 -317 55 406 100 55 -650 -356 54 -728 317 52 361 -22 52 467 -56 52 -667 -111 52 367 -122 52 567 -439 52 133 -300 52 -400 -494 52 328 450 50 94 417 50 56 317 50 -761 189 50 317 117 50 522 33 50 -461 289 49 750 22 49 361 -72 49 522 -400 49 -839 -494 49 417 378 48 50 356 48 478 44 48 -845 -6 48 -328 -494 48 67 444 47 -783 -217 47 -417 328 45 -889 -72 45 761 417 44 556 61 44 -628 50 44 506 -39 44 756 -217 44 217 -417 44 -889 439 43 -28 278 43 -722 239 43 -572 67 43 -500 -11 43 -550 -83 43 -756 -333 43 -700 -372 43 572 -494 43 -478 500 43 272 183 43 6 128 43 789 -117 43 728 -161 43 517 -289 43 611 128 39 361 94 39 67 78 39 -650 -161 39 433 -244 39 -706 -428 39 589 500 39 178 -211 39 -11 -361 39 367 -422 39 -50 -411 28 -317 -433 28 -400 211 28 817 311 28 -583 -356 28 672 189 28 567 -356 28 361 422 28 -822 67 28 845 61 28 139 -256 28 683 256 28 -500 -78 28 394 -183 28 817 -144 28 -606 -356 28 417 417 28 328 289 28 750 283 28 -200 128 28 -133 -217 28 478 389 28 -333 -450 28 211 -189 28 722 72 28 -300 -406 28 695 -11 28 344 28 28 -772 -483 28 -545 -344 28 -372 322 28 -533 56 28 0 178 28 406 267 28 -617 -389 28 -272 -422 28 -133 -189 28 -828 139 28 -67 -261 28 422 -428 28 -150 -172 28 822 -122 28 -450 417 28 706 228 28 800 294 28 294 -172 28 406 311 28 -639 339 28 -172 494 28 689 -39 28 0 -411 28 -661 267 28 -33 -289 28 106 -450 28 578 117 28 672 -250 28 -539 328 28 -361 278 28 -567 111 28 311 272 28 678 422 28 761 61 28 339 -450 28 -622 -300 28 772 472 28 -144 -494 28 883 33 28 839 39 28 450 406 28 778 278 28 -256 -444 28 767 -144 28 833 156 28 -406 361 28 72 39 28 700 67 28 -511 -494 28", man_D = "-889 261 119 294 278 116 311 500 110 122 194 110 -889 167 102 317 367 102 200 267 94 522 500 86 -28 222 82 -122 250 80 478 89 79 -811 139 77 506 33 73 33 200 72 572 -11 71 450 500 70 -628 133 68 -711 117 68 133 -94 68 -889 -394 68 428 133 65 394 217 64 -811 317 61 100 -144 61 39 -194 60 -528 172 60 -745 389 57 -783 361 56 -578 178 56 261 428 55 883 111 54 22 -239 54 -761 100 52 -811 200 52 -183 233 49 -483 194 49 161 117 49 883 50 49 639 -83 49 -433 172 49 -400 83 49 -500 -228 49 194 144 48 839 500 47 -889 356 45 389 167 45 883 -289 43 94 278 43 883 156 43 -44 -494 43 394 478 41 -222 278 41 617 433 39 -795 272 39 0 150 39 561 444 39 -89 194 39 61 -50 39 883 500 37 522 167 37 -411 39 37 11 350 37 878 -44 37 -767 428 36 -6 283 36 439 244 36 -595 89 35 606 -56 35 183 -72 35 11 -156 35 456 444 33 150 322 33 -194 194 33 317 189 33 -889 83 33 422 50 33 800 39 33 -472 -256 33 883 -328 33 -572 222 32 -72 167 32 -428 122 32 72 122 32 789 -11 32 717 -56 32 -722 -300 32 -772 -322 32 -839 -367 32 595 500 31 233 461 31 394 350 31 -17 311 31 -161 300 31 -750 156 31 333 156 31 233 144 31 0 117 31 -372 111 31 845 39 31 -461 22 31 -433 17 31 78 6 31 483 -22 31 167 -50 31 -733 -267 31 56 -317 31 -861 -344 31 -211 -472 31 -817 400 28 394 383 28 33 322 28 -767 206 28 -400 200 28 -583 44 28 -17 -261 26 139 -172 28 883 233 26 -139 189 27 -100 311 26 500 -67 26 -422 -67 26 -489 -189 27 -39 106 26 361 144 27 800 222 26 -22 -239 27 -261 272 26 622 17 26 -545 -328 26 239 350 26 -739 433 27 122 106 27 67 -17 27 817 -206 28 94 317 26 -356 311 25 817 -272 25 -289 289 26 383 322 26 -344 122 26 783 -39 26 100 111 26 -789 -150 26 -144 167 26 495 150 26 439 378 26 789 339 26 -678 161 26 128 283 26 344 200 26 856 206 26 28 378 25 -717 -44 25 511 433 26 456 6 25 133 83 25 -706 -322 25 -583 22 25 600 -94 25 -789 -344 27 178 -128 25 678 -89 26 556 61 25 -183 272 26 89 -194 26 367 433 25 222 500 25 -117 -139 25 417 394 25 83 -72 27 783 -83 25 -200 -494 23 822 467 25 -778 61 25 750 17 25 -244 306 25 -750 -311 25 -472 44 23 -528 122 23 -595 239 23 -394 250 23 867 -456 23 289 183 23 117 -44 23 -767 289 25 -539 -39 23 -839 -422 23 606 33 23 -700 383 23 -578 117 23" }
local TIN = {}
local function manchas(img, cam, d, k, dx, dy, op, rot, color)
	local L = TIN[img] if not L then L = {} for x, y, r in string.gmatch(TINTA3[img], "(%-?%d+) (%-?%d+) (%d+)") do L[#L + 1] = { tonumber(x) / 1000, tonumber(y) / 1000, tonumber(r) / 1000 } end TIN[img] = L end
	op = op or 1 color = color or P(250, 248, 255) k = cubre(k, rot, dx, dy) local osc = color:Lerp(P(92, 78, 176), .62) local g = rad(rot or 0) local cg, sg = cos(g), sin(g) local t = S.t
	local tn = math.tan(rad(S.cam.FieldOfView) / 2) local ra = razon() local lx, ly = ra * .5, .5 local e = k * max(ra, 16 / 9) * 9 / 16
	for i, b in L do
		local f = h(i, 601) local bx, by = b[1] + .006 * sin(t * .9 + i * 1.7), b[2] + .008 * cos(t * .7 + i * 2.3) local r = b[3] * e * (1 + .07 * sin(t * (1.1 + f) + i)) * op
		local x, y = (bx * cg - by * sg) * e + (dx or 0) * ra, (bx * sg + by * cg) * e + (dy or 0)
		if abs(x) < lx + r and abs(y) < ly + r then
			local z = d * (1.16 - .30 * f) local a = 2 * z * tn local p = cam * V(x * a, y * a, -z)
			F.malla("bola", CF(p), V(r, r, r) * 2 * a, color:Lerp(osc, .62 * (1 - f) ^ 1.6), 0, NEON)
			if b[3] > .035 then local q = d * 1.2 local aq = 2 * q * tn F.malla("bola", CF(cam * V((x + r * .16) * aq, (y - r * .20) * aq, -q)), V(r, r, r) * 2.16 * aq, osc, 0, NEON) end
		end
	end
	for i = 1, 26 do local u = (t * (.10 + .16 * h(i, 611)) + h(i, 612)) % 1 local b = L[1 + floor(h(i, 613) * (#L - 1))] local a = h(i, 614) * 6.283 -- gotitas que se desprenden
		local x, y = (b[1] * e + cos(a) * .16 * u + (dx or 0) * ra), (b[2] * e + sin(a) * .16 * u + (dy or 0)) local r = .007 * (.5 + h(i, 615)) * sin(pi * u) if abs(x) < lx and abs(y) < ly then local z = d * .84 local m = 2 * z * tn F.malla("bola", CF(cam * V(x * m, y * m, -z)), V(r, r, r) * 2 * m, color, 0, NEON) end end
end
local function nublado(cam, t, k, dx, dy, km, mx, my, rot) -- las tomas de cerca: nube azul y espuma blanca, casi quietas
	fondo("gj_nublado", cam, 120, k, 1, nil, rot or 0, 1.1, dx + .006 * t % .2, dy) manchas("man_D", cam, 95, km + .012 * (t % 4), mx, my, 1, rot)
end
-- la esfera del dominio vista de afuera: un cuerpo negro de verdad, con el borde encendido, anillos que la rodean y placas de nácar que la van cubriendo. e: 0 negra · 1 perla
local function perla(c, R, t, cam, e, luz_, refleja)
	local v = cam.Position - c local d = v.Magnitude if d < R * 1.15 then return end v = v / d
	local cla = ss(.55, 1, e) local col = P(5, 5, 14):Lerp(P(206, 218, 246), cla) local az = P(96, 140, 255):Lerp(P(190, 216, 255), e)
	F.malla("bola", CF(c), V(R, R, R) * 1.96, col, 0, if cla > .5 then NEON else LISA).CastShadow = false
	F.malla("bola", CF(c) * A(t * .3, t * .5, 0), V(R, R, R) * 2.06, az, 0, Enum.Material.ForceField) F.malla("bola", CF(c) * A(0, -t * .4, t * .2), V(R, R, R) * 2.22, VIO:Lerp(BL, e * .7), .35, Enum.Material.ForceField)
	F.cartel("halo", c - v * R, R * (3.3 + 2.4 * luz_), R * (3.3 + 2.4 * luz_), nil, P(120, 160, 255), .55 - .5 * luz_, 0, 1.6)
	if e > .02 and cla < 1 then for i = 1, 46 do -- cada placa nace en su lugar y crece hasta tocar a las vecinas
		local y = 1 - 2 * (i - .5) / 46 local r = math.sqrt(1 - y * y) local a = i * 2.39996 + t * .12 local n = V(cos(a) * r, y, sin(a) * r) local k = ss(h(i, 71) * .7, h(i, 71) * .7 + .3, e) if k > .02 then local w = R * (.42 + .22 * h(i, 72)) * k F.malla("bola", Vo.hacia(c + n * R * .965, n) * A(0, i, 0), V(w * 1.25, R * .09, w), P(196, 210, 248):Lerp(BL, h(i, 73)), 0, NEON) end
	end end
	for i = 1, 3 do F.aro3(CF(c) * A(.5 * i + .2 * sin(t + i), t * .4 * i, .7 * i), R * (1.18 + .13 * i), R * .07, if i == 2 then VIO else az, .25, 2.2, .35, t * (1.6 + .4 * i) * (if i % 2 == 0 then -1 else 1)) F.aro3(CF(c) * A(.5 * i + .2 * sin(t + i), t * .4 * i, .7 * i), R * (1.18 + .13 * i), R * .022, BL, .05, 3, .5, t * (1.6 + .4 * i) * (if i % 2 == 0 then -1 else 1) + .3) end
	F.emite("perlaE", "electro", CF(c), V(R, R, R) * 1.7, 14, P(190, 206, 255), R * .42) F.emite("perlaC", "chupa", CF(c), V(R, R, R) * 5, 60, P(170, 190, 255), 1.5) F.emite("perlaV", "vapor", CF(c - V(0, R * .7, 0)), V(R * 2.4, .5, R * 2.4), 22, P(110, 120, 255), 1.7 + luz_)
	F.fogonazo(c, az, 2.4 + 3 * luz_, R * 6)
	if luz_ > .01 then F.cartel("halo", c + v * R * 1.02, R * 2.7, R * 2.7, nil, P(214, 232, 255), 1 - .8 * luz_, 0, 2.2) end
	if refleja then local g = V(c.X, S.raiz.Y + .14, c.Z) F.piso("halo", CF(g), R * 3.6, P(80, 130, 255), .5 - .35 * luz_) for i = 0, 2 do local u = (t * .45 + i / 3) % 1 F.aro3(CF(g), R * (2.6 - 1.9 * u), .22 * sin(pi * u) + .02, if i == 1 then VIO else az, 1 - .8 * sin(pi * u), 2.2) end F.emite("perlaP", "arrastre", CF(g), V(R * 3, .2, R * 3), 26, F.tinte(F.suelo(g)), 1.3) end
end
local ROTO = 47.66
local function estalla(t, c, R, cam) -- la perla se deshace en luz: onda en todas las direcciones, el piso se sacude y las esquirlas caen como nieve
	local v = t - ROTO if v < 0 then return end
	if v < 1.1 then
		brillo(c, R * 7 * exp(-v * 4), P(214, 232, 255), min(1, .02 + v), 2.8) Q.estampida(c, v / .85, R * 5.4, P(140, 180, 255), VIO) F.burbuja3(c, R * (1 + 3 * fuera(v / .8)), P(170, 200, 255), max(0, 1 - v / .8)) onda(V(c.X, S.raiz.Y, c.Z), R + 26 * fuera(v / .8), 4, P(190, 214, 255), .1 + v)
		F.fogonazo(c, P(170, 196, 255), 7 * exp(-v * 3), 60)
	end
	F.polvareda("estalla", v, V(c.X, S.raiz.Y + .1, c.Z), 3.4) F.chispas("estallaC", v, c, ARR, 3.4, P(170, 196, 255), VIO)
	if v < .7 then for i = 1, 46 do local a = V(h(i, 61) - .5, h(i, 62) - .4, h(i, 63) - .5).Unit local z = (3 + 26 * h(i, 64)) * fuera(v / .7) F.astilla(c + a * (R * .8 + z), a, (1 + 2.2 * h(i, 65)) * (1 - v / .7), .22 * (1 - v / .7), if i % 3 == 0 then VIO else BL) end end
	if v < 1.6 then for i = 1, 16 do local a, r = h(i, 66) * 6.283, 5 + 12 * h(i, 67) local y = (14 + 12 * h(i, 68)) * v - 24 * v * v if y > -.5 then F.malla("roca" .. (i % 3 + 1), CF(c.X + cos(a) * (R + r * v), S.raiz.Y + y, c.Z + sin(a) * (R + r * v)) * A(v * 7 + i, v * 5, i), V(1.6, 1.2, 1.4) * (.4 + .8 * h(i, 69)), P(98, 96, 108), 0, ROCA) end end end
	if v < 4.8 then for i = 1, 110 do
		local a = V(h(i, 11) - .5, h(i, 12) - .34, h(i, 13) - .5).Unit local p = c + a * (R * (.5 + .5 * h(i, 14)) + (2 + 8 * h(i, 15)) * fuera(v / 1.3)) + V(.5 * sin(t * 1.3 + i), -(.35 + .9 * h(i, 16)) * v * v * .55, .4 * sin(t + i * 2))
		if p.Y > S.raiz.Y + .1 then local k = (.45 + .55 * sin(t * (5 + 6 * h(i, 18)) + i)) * (1 - ss(2.6, 4.8, v)) if i % 2 == 0 then brillo(p, .20 + .55 * h(i, 17) ^ 2, if i % 3 == 0 then P(150, 214, 255) else BL, 1 - k, 2.7) else F.malla("aguja", CF(p) * A(t * 3 + i, t * 2, i), V(.10, .34, .04) * (.6 + h(i, 17)) * k, if i % 3 == 0 then P(176, 210, 255) else BL, 0, NEON) end end
	end end
end
local function ve(L, t) for _, q in L do if t >= q[1] and t < q[2] then return true end end return false end
local VP, VE = { { 0, 7.88 }, { 9.28, 11.12 }, { 33.80, 46.30 }, { ROTO, 999 } }, { { 7.88, 9.28 }, { 12.36, 15.89 }, { 16.64, 17.64 }, { 18.39, 19.14 }, { 20.02, 46.30 }, { ROTO, 999 } }
local CENTRO, RADIO = V(0, 5.0, -5.5), 4.7
function M.ulti(t)
	F.ini() gasto = 0 S.t = t Q.pint = false
	local cam = encuadre("ulti", t, .003 + sacude(t, 10.47, .22, .5) + sacude(t, 25.77, .12, .22) + sacude(t, 34.37, .10, .25) + sacude(t, 44.47, 1.3, .42) + sacude(t, ROTO, .5, .5) + sacude(t, 49.59, .16, .25) + sacude(t, 50.04, .4, .35))
	S.viento = V(.4, .3, .2)
	local o, r = S.act.P, S.act.E local vo, vr = ve(VP, t), ve(VE, t)
	pon("ulti", "P", t, vo) pon("ulti", "E", t, vr)
	local W = function(x, y, z) return (S.raiz * CF(x, y, z)).Position end
	local pos = vo and o.cf[1] and o.cf[1].Position or W(0, 3, 0) local riv = vr and r.cf[1] and r.cf[1].Position or W(0, 3, -11)
	local cab, car = vo and o.cf[2] or CF(pos + V(0, 1.6, 0)), vr and r.cf[2] or CF(riv + V(0, 1.6, 0))
	local amb, mas, tin, sat, sil, bo, br, con = "hondo", 0, BL, nil, nil, nil, nil, true
	local AZ = P(230, 237, 252)
	if t < 5.92 then -- 1 a 3 · de costado se tira del cuello, la cámara le baja por la cara hasta los ojos y se abre: la seña
		amb = "sena" sat = -.16 tin = P(255, 236, 226) luz(1, pos + V(3, 2.4, -4.5), P(255, 188, 126), 17, 3) luz(2, pos + V(-3, -1, -2.5), P(255, 84, 62), 14, 2)
		local q = if t < .75 then .10 else -.04 fondo("gj_brasas", cam, 75, if t < .75 then 1.5 elseif t < 3.17 then 1.7 - .1 * (t - .75) else 1.28 + .012 * t, 1, P(226, 206, 255), 0, 1.0, q + .006 * t, .02) fondo("gj_vacio", cam, 73, 1.6 + .01 * t, .46, P(196, 140, 255), 12, 1.1, -q - .008 * t, 0) nubes3(cam, t, 7, 24, 58, 17, P(104, 52, 122), .34, 910, 1.4)
		polvillo(cam, t, 26, P(255, 150, 84), .85, 900, 7) if t > 3.17 then br = nil bo = { P(255, 196, 150), 0, .022 } end
		if t > .75 and t < 5.92 then local k = ss(1.5, 2.1, t) for i = -1, 1, 2 do local e = cab * V(.15 * i, .23, -.64) brillo(e, .13 * k + .02 * sin(t * 9), CIA, .45, 2.2) F.cartel("estallido", e, (.22 + .5 * exp(-abs(t - 2.1) * 5)) * k + .01, .03, { 512, 512, 512, 512 }, P(190, 246, 255), .35, 0, 2.6) end end
		
	elseif t < 7.88 then -- 4 · desde el cielo: la lava, y él chiquito que se enciende
		local u = t - 5.92 amb = "sena" tin = P(255, 240, 216) luz(1, pos + V(2, 4, -3), P(255, 170, 80), 18, 3.2) luz(2, pos + V(-3, 1, 3), P(255, 214, 130), 14, 2)
		fondo("gj_lava", cam, 130, 1.10 + .03 * u, 1, nil, 0, 1.12 + .10 * sin(t * 5)) fondo("gj_lava", cam, 126, 1.16 + .10 * u, .32, P(255, 200, 130), 0, 1.5, .01, .015 * u) polvillo(cam, t, 34, P(255, 190, 90), .9, 920, 9)
		local p1, a = pp(cam, (pos - cam.Position).Magnitude + 5, 0, 0) local p = pos + (pos - cam.Position).Unit * 5 local v = t - 6.36
		if v > 0 then local q = a * min(4.5, .11 * exp(v * 2.75)) * (1 + .04 * sin(t * 60)) F.cartel("halo", p, q * 2.6, q * 2.2, nil, P(255, 214, 120), .15, 0, 1.8) brillo(p, q * 1.9, P(255, 248, 216), 0, 2.8) F.cartel("halo", p - cam.LookVector, q * 1.3, q * 1.2, nil, P(255, 255, 240), 0, 0, 2.4) F.burbuja3(p, q * .75, P(255, 226, 150), .8) for i = 1, 4 do F.aro3(CF(p) * A(i * .9 + t * 2, i, t * 1.4), q * (.55 + .18 * i), q * .05, if i % 2 == 0 then BL else P(255, 214, 130), .1, 2.4, .35, t * 9 + i) end F.emite("lavaC", "chupa", CF(p), V(q, q, q) * 5, 70, P(255, 224, 150), max(1, q * .5)) F.emite("lavaE", "electro", CF(p), V(q, q, q) * .6, 16, P(255, 244, 210), max(.6, q * .4)) for i = 1, 14 do local g = h(i, 61) * 6.283 local z = (t * 1.7 + h(i, 62)) % 1 local d = (cam.RightVector * cos(g) + cam.UpVector * sin(g)) F.cinta(p + d * q * .5, d, p + d * q * (.6 + 1.1 * z), d, q * .035 * (1 - z), .01, P(255, 244, 200), .2 + .8 * z, 2.2) end end
		flash(18, ss(7.12, 7.66, t), P(255, 253, 244))
	elseif t < 9.28 then -- 5 · el blanco se come el mundo alrededor del rival
		local u = t - 7.88 local k = clamp(u / 1.22, 0, 1) amb = "claro" mas = .03 + .05 * k sat = -.05 - .45 * k tin = P(255, 247, 232):Lerp(P(248, 250, 244), k) local bla = P(255, 253, 246)
		fondo("gj_lava", cam, 90, 1.25, 1, P(255, 236, 190), 0, 1.15, .05 + .03 * u, .03) nubes3(cam, t, 5, 40, 80, 20, P(255, 206, 130), .3, 930, 2)
		if k < .985 then local s = mez(1.86, .20, k) * (1 + .012 * sin(t * 40)) local cx, cy = mez(.07, .43, k), mez(.12, .42, k) local p, a, w = pp(cam, 66, cx, cy) boca(cam, 66, cx, cy, s * razon(), { { .37, 34, .045 }, { .44, 26, .085 }, { .56, 20, .13 }, { .68, 14, .15 } }, bla, P(226, 206, 178), 700, .76) marco(cam, 66, cx, cy, s * .494, s * .494 * 1.35, bla) else liso(cam, 66, bla) end
		for i = 1, 22 do local z = (t * (1.1 + h(i, 71)) + h(i, 72)) % 1 local x, y = mez(-.5, mez(.0, .4, k), z) + .2 * (h(i, 73) - .5), (h(i, 74) - .5) * 1.1 local p, a = pp(cam, 60, x, y) brillo(p, a * (.02 + .05 * h(i, 75)), BL, 1 - sin(pi * z), 2.4) end
		br = { P(255, 252, 240), 0, .05 } flash(18, 1 - ss(0, .14, u), P(255, 253, 244))
	elseif t < 10.47 then -- 6 · sobre blanco, con la seña
		amb = "claro" sat = -.10 tin = P(249, 236, 251) liso(cam, 80, P(253, 248, 253)) luz(1, pos + V(-3, 3, -4), P(210, 160, 255), 14, 1) bo = nil
	elseif t < 11.12 then -- 7 · el dominio rompe el blanco desde atrás de él
		local u = t - 10.47 amb = "claro" tin = P(238, 226, 255) local s = .50 + 4.4 * u local cx, cy = -.01, .13 - .12 * u liso(cam, 100, P(253, 248, 253))
		local p, _, w = pp(cam, 92, cx, cy) local R = w * s * .30 F.malla("cilindro", (cam - cam.Position + p) * A(0, rad(90), 0), V(.2, R * 1.92, R * 1.92), P(9, 4, 20), 0, NEON) boca(cam, 91, cx, cy, s * .30 * razon(), { { .92, 40, .15 }, { 1.12, 34, .075 }, { 1.30, 26, .035 } }, P(9, 4, 20), P(30, 12, 66), 800) boca(cam, 95, cx, cy, s * .30 * razon(), { { 1.16, 30, .15 }, { 1.44, 24, .09 } }, P(222, 206, 246), P(178, 150, 236), 900) if u > .5 then capa_(NE, 0, 3) F.malla("bloque", (cam - cam.Position + p + cam.LookVector * 30), V(w * 1.8, w * 1.2, .2), P(8, 3, 16), 1 - ss(.5, .62, u), NEON) end
		F.cartel("halo", p - cam.LookVector, w * s * .5, w * s * .5, nil, P(96, 44, 190), .45, 0, 1.4) rayas("gj_rayasV", cam, 86, cx, cy, t, ss(.34, .52, u), 2.6) vienen(cam, 85, cx, cy, t, 70, 850, ss(.08, .3, u), VIO, MAG, 1.6)
		trozo(cam, 84, cx + .06 * s * .5, cy + .22 * s * .5, .26 * s * .55, 0, 1, -24) trozo(cam, 84, cx + .24 * s * .5, cy + .10 * s * .5, .22 * s * .5, 1, .9, 10) trozo(cam, 84, cx - .22 * s * .5, cy - .06 * s * .5, .24 * s * .5, 3, .9, 0)
		bo = { P(196, 150, 255), 0, .045 } luz(1, pos + V(0, 3, 3), P(170, 90, 255), 14, 2.4) if u < .05 then flash(18, .7, BL) end flash(6, ss(.52, .65, u) * .5, P(150, 80, 255))
	elseif t < 14.31 then -- 8 · latigazo por las rayas hasta el rival
		amb = "hondo" tin = P(246, 232, 255) liso(cam, 120, P(9, 3, 20)) local k = ss(12.55, 12.85, t)
		if k < 1 then local rot = -9 * (1 - ss(11.12, 12.3, t)) hilos("gj_hilosV", cam, 100, t, 1 - k, 2.7, 1.9, nil, rot) hilos("gj_hilosM", cam, 95, t + .3, .55 * (1 - k), 3.9, 2.6, nil, rot) pasan(cam, 93, t, 46, 840, 1 - k, VIO, MAG, rot, 1.5) local p, a = pp(cam, 110, -.12, .02) F.cartel("halo", p, a * 1.9, a * .9, nil, P(130, 50, 255), .45, 0, 1.5)
			for i = 1, 5 do local z = (t * (.9 + .3 * h(i, 81)) + h(i, 82)) % 1 trozo(cam, 90, .75 - 1.5 * z, (h(i + floor(t * (.9 + .3 * h(i, 81)) + h(i, 82)) * 7, 83) - .5) * .8, .20 + .16 * h(i, 84), i % 4, .9 * (1 - k), h(i, 85) * 40 - 20) end end
		local x, y = .37 - .05 * ss(12.8, 14.3, t), .06 if k > 0 then rayas("gj_rayasV", cam, 100, x, y, t, k, 1.5) rayas("gj_rayasM", cam, 97, x, y, t + .4, .5 * k, 1.1) local p, a = pp(cam, 96, x, y) F.cartel("halo", p, a * .8, a * .8, nil, P(8, 2, 18), .1, 0, 1) vienen(cam, 100, x, y, t, 64, 860, k, VIO, MAG) end
		if t > 12.3 then local e = pp(cam, 70, 0, 0) local dir = (riv + V(0, .2, 0) - cam.Position).Unit local q, a = cam.Position + dir * 70 / max(.3, dir:Dot(cam.LookVector)), select(2, pp(cam, 70, 0, 0)) local f = 1 - ss(12.5, 13.3, t) F.cartel("gj_astilla", q + cam.RightVector * a * .12, a * (.75 + 1.3 * f), a * (.75 + 1.1 * f), { 0, 512, 512, 512 }, BL, .1 + .9 * ss(12.9, 13.7, t), -20, 1.5) F.cartel("gj_astilla", q - cam.RightVector * a * .5, a * .7 * (.6 + f), a * .8 * (.6 + f), { 512, 0, 512, 512 }, BL, .05 + .7 * (1 - f), 14, 1.6) end
		br = { P(255, 214, 250), 0, .05 } luz(1, riv + V(3, 2, -4), P(255, 120, 230), 16, 2.6) luz(2, riv + V(-3, 1, 3), P(150, 90, 255), 14, 2) if t > 11.12 and t < 11.2 then flash(18, .5 * (1 - (t - 11.12) / .08), P(214, 180, 255)) end
	elseif t < 15.45 then -- 9 · el rival de cerca, todo magenta
		amb = "hondo" tin = P(255, 226, 246) liso(cam, 120, P(22, 4, 28)) rayas("gj_rayasM", cam, 100, .37, -.06, t, 1, 1.35) rayas("gj_rayasV", cam, 97, .37, -.06, t + .3, .45, .9) local p, a = pp(cam, 95, .37, -.06) F.cartel("halo", p, a * .6, a * .7, nil, P(20, 2, 24), .05, 0, 1) vienen(cam, 100, .37, -.06, t, 64, 870, 1, MAG, ROJ)
		trozo(cam, 90, .25, .06, .16, 0, .9, 10) trozo(cam, 90, .47, .30, .3, 1, .8, 0) br = { P(255, 176, 238), 0, .045 } luz(1, riv + V(4, 1.5, -3.5), P(255, 90, 214), 16, 3.2) luz(2, riv + V(-4, 2, -3), P(255, 226, 246), 14, 1.6)
	elseif t < 21.14 then -- 10 · se le mete todo adentro: su cabeza y lo que ve, intercalados
		local n = if t < 15.89 then 0 elseif t < 16.64 then 1 elseif t < 17.64 then 0 elseif t < 18.39 then 2 elseif t < 19.14 then 0 elseif t < 20.02 then 3 else 0
		if n == 0 then
			amb = "hondo" tin = P(255, 222, 244) liso(cam, 120, P(26, 5, 32)) hilos("gj_hilosM", cam, 100, -t, 1, 2.3, 1.8) hilos("gj_hilosV", cam, 96, -t + .2, .4, 3.4, 2.4) pasan(cam, 94, -t + 99, 46, 845, 1, MAG, ROJ, 0, 1.3) local z = (t * .8 + .3) % 1 trozo(cam, 90, .6 - 1.1 * z, .29, .30, 0, .95, 0) trozo(cam, 90, .7 - 1.2 * ((z + .5) % 1), -.24, .15, 3, .9, 0)
			local G_ = car * CF(.655, .02, 0) * A(0, rad(90), 0) F.plano("gj_rayasM", G_ * A(0, 0, t * .4), .98, .98, { 212, 212, 600, 600 }, P(255, 236, 252), .30, 1.5) F.plano("halo", G_ * CF(0, 0, .01), 1.0, 1.0, TODO, P(255, 240, 255), .55 + .1 * sin(t * 24), 1.3)
			br = { P(255, 226, 248), 0, .05 } luz(1, car.Position + V(3, .5, 2.5), P(255, 150, 232), 12, 3.6) luz(2, car.Position + V(2, 2, -2), P(255, 236, 250), 10, 2)
		elseif n == 1 then local u = t - 15.89 amb = "bn" liso(cam, 80, P(2, 2, 3)) fondo("gj_rama", cam, 70, 1.02 + .10 * u, 1, nil, 0, 1.25) fondo("gj_rama", cam, 68, 1.05 + .22 * u, .28, nil, 0, 1.4) for i = 1, 18 do local p, a = pp(cam, 60, (h(i, 91) - .5) + .02 * sin(t * 3 + i), (h(i, 92) - .5) + .1 * u) brillo(p, a * .012, BL, .3 + .4 * h(i, 93), 2) end
		elseif n == 2 then local u = t - 17.64 amb = "hondo" liso(cam, 80, P(10, 15, 13)) local p, a = pp(cam, 70, 0, 0) local s = a * (.84 + .06 * u) F.cartel("halo", p, s * 1.9, s * 1.9, nil, P(40, 190, 190), .62, 0, 1.3) F.cartel("gj_figura", p, s, s, nil, BL, .05, t * 38, 1.5) F.cartel("gj_figura", p - cam.LookVector, s * .82, s * .82, nil, P(170, 255, 250), .45, -t * 52, 1.6) F.cartel("gj_figura", p - cam.LookVector * 2, s * .5, s * .5, nil, BL, .5, t * 90, 1.8)
			for i = 1, 26 do local q = pp(cam, 60, (h(i, 94) - .5) * 1.1 + .02 * sin(t * 2 + i), (h(i, 95) - .5) * 1.1 + .06 * u * h(i, 96)) F.cartel("halo", q, a * (.02 + .03 * h(i, 97)), a * .025, nil, P(120, 130, 120), .45, 0, 1) end
		else local u = t - 19.14 amb = "hondo" liso(cam, 80, P(6, 13, 16)) local _, a = pp(cam, 60, 0, 0) F.cartel("halo", (pp(cam, 78, 0, 0)), a * 2.6, a * 1.9, nil, P(24, 66, 74), .4, 0, 1)
			for i = 1, 46 do local q = pp(cam, 66, (h(i, 98) - .5) * 1.1, (h(i, 99) - .5) * 1.1 + .12 * u) brillo(q, a * (.006 + .014 * h(i, 100)), P(170, 210, 205), .35, 1.6) end
			for i = 1, 58 do
				local e = h(i, 101) ^ 2.4 local s_ = .06 + .44 * e local x, y = (h(i, 102) - .5) * 1.15, (h(i, 103) - .5) * 1.5 + (.10 + .5 * e) * u if e > .45 then x = x + (if x < 0 then -.12 else .12) end local d = 64 - 24 * e local q = pp(cam, d, x + .008 * sin(t * 5 + i), y) local b = select(2, pp(cam, d, 0, 0)) * s_ local bx, by = b * (1 + .04 * sin(t * 9 + i)), b * (1 - .04 * sin(t * 9 + i)) local at, X, Y_ = cam.LookVector, cam.RightVector, cam.UpVector
				F.cartel("halo", q + at * .6, bx * .98, by * .98, nil, P(8, 30, 34), .10, 0, 1) F.cartel("halo", q + at * .4 + X * b * .10 - Y_ * b * .16, bx * .78, by * .62, nil, P(96, 156, 160), .42, 0, 1.2) F.cartel("halo", q + at * .2 - X * b * .13 + Y_ * b * .17, bx * .52, by * .40, nil, P(226, 244, 236), .22, -30, 1.4)
				F.cartel("gj_burbu", q, bx, by, { i % 2 * 512, i // 2 % 2 * 512, 512, 512 }, P(226, 246, 240), 0, h(i, 104) * 50 - 25 + 10 * u, 1.7)
			end end
		for _, q in { 15.89, 16.64, 17.64, 18.39, 19.14, 20.02 } do local v = t - q if v >= 0 and v < .05 then flash(18, .55, if n == 0 then MAG else BL) end end
	elseif t < 23.70 then -- 11 · cae de espaldas por el remolino hasta el blanco
		local u = t - 21.14 local k = ss(0, 2.2, u) local x, y = mez(-.38, 0, k), mez(.16, .13, k) amb = "hondo" tin = P(255, 212, 232) liso(cam, 120, P(15, 4, 20)) rayas("gj_rayasM", cam, 100, x, y, t, 1, 1.5 + k) rayas("gj_rayasV", cam, 97, x, y, t + .3, .35 + .35 * k, 1.1 + k)
		local p, a = pp(cam, 95, x, y) F.cartel("halo", p, a * (.7 + .9 * k), a * (.7 + .9 * k), nil, P(18, 4, 24):Lerp(P(255, 206, 250), k), .15 + .2 * k, 0, 1 + k) vienen(cam, 100, x, y, t, 70, 880, 1, MAG, VIO, 1 + .5 * k)
		trozo(cam, 90, mez(.02, .20, k), .16 - .04 * k, .34, 1, .95, 0) trozo(cam, 90, mez(-.12, -.26, k), mez(.34, .36, k), .34, 0, .8, -16) trozo(cam, 90, .43, -.30, .22, 0, .9, 12) br = { P(255, 130, 190), 0, .05 } luz(1, riv + V(0, 3, 4), P(255, 90, 150), 16, 3.2) luz(2, riv + V(0, 1, -5), P(190, 40, 80), 14, 1.8)
		flash(18, ss(2.10, 2.54, u), BL)
	elseif t < 27.15 then -- 12 · VACÍO INFINITO
		local u = t - 23.70 tin = AZ sat = -.22 vac(cam, t, -.225, .015, 1.15 + .008 * u, .20, 0) br = { P(236, 244, 255), 0, .06 } luz(1, riv + V(-3, 2, 4), P(170, 200, 255), 16, 2.8) luz(2, riv + V(2, 2, -5), P(90, 120, 210), 14, 1.6)
		local w = t - 25.77 if w >= 0 then if w < .10 then fondo("gj_crece", cam, 60, 1.02, 1, P(252, 250, 250), 0, 1.02, 0, .0, { 0, 0, 1024, 512 }) else manchas("man_A", cam, 60, 1.02 + .05 * exp(-(w - .1) * 16) + .004 * w, 0, 0) end if w < .04 then flash(18, .35, BL) end end
		w = t - 26.47 if w >= 0 then local s = fuera(w / .12) for i, q in { { .0, -.335, .19 }, { .40, -.33, .10 }, { .46, -.44, .20 }, { .36, -.46, .08 } } do local p, a = pp(cam, 40, q[1], q[2]) F.cartel("gj_astilla", p, a * q[3] * 2 * s, a * q[3] * 2 * s, { 0, 512, 512, 512 }, P(250, 250, 255), 0, i * 70, 1.2) end end
		flash(18, .82 * (1 - ss(.16, .70, u)), BL) flash(19, 1 - ss(0, .22, u), BL)
	elseif t < 28.82 then local u = t - 27.15 tin = AZ sat = -.2 vac(cam, t, 0, .06, 1.26 + .05 * u, 0, 0) manchas("man_B", cam, 80, 1.06 + .05 * u, 0, 0) br = { P(236, 244, 255), 0, .13 } luz(1, riv + V(0, 3, -5), P(190, 214, 255), 16, 3.2) -- 13 · el agujero de frente
	elseif t < 29.98 then -- 14 · su cara, con todo reflejado
		local u = t - 28.82 tin = P(196, 212, 255) sat = -.45 liso(cam, 90, P(5, 7, 24)) local p, a = pp(cam, 80, 0, 0) F.cartel("halo", p, a * 2.3, a * 1.5, nil, P(96, 124, 214), .35, 0, 1) local G_ = car * CF(0, .02, -.665)
		for i = 0, 1 do for j = 0, 1 do local z = .50 + .04 * u F.plano("gj_hoyo_" .. (j * 2 + i + 1), G_ * CF((i - .5) * z, (.5 - j) * z, 0), z, z, PEDAZO, BL, .18, 1.2) end end
		local e = car * V(-.30, .10, -.72) brillo(e, .44 + .06 * sin(t * 11), P(90, 226, 255), .05, 2.6) F.cartel("estallido", e, 1.5, .10, { 512, 512, 512, 512 }, P(200, 246, 255), .2, 0, 2.6) brillo(car * V(.02, .04, -.72), .15, BL, .1, 2.6) luz(1, car.Position + V(1.5, 1, -3), P(150, 180, 255), 10, 2.6) luz(2, car.Position + V(-2, -1, -2), P(60, 90, 200), 10, 2) br = { P(150, 180, 255), 0, .03 }
	elseif t < 31.19 then local u = (t - 29.98) / 1.21 tin = AZ sat = -.2 vac(cam, t, 0, .02, 1.22 + .5 * u ^ 1.4, 0, 0) manchas("man_C", cam, 90, 1.12 + .28 * u ^ 1.4, .03, -.02) br = { P(240, 246, 255), 0, .14 } luz(1, riv + V(0, 3, 5), P(190, 214, 255), 16, 3.2) -- 15 · se acerca
	elseif t < 32.86 then local u = t - 31.19 tin = AZ sat = -.16 vac(cam, t, -.13, -.11, 1.72 + .02 * u, .15, 0) manchas("man_C", cam, 60, 1.16 + .02 * u, .07 - .01 * u, .06) br = { P(236, 242, 255), 0, .05 } luz(1, riv + V(-5, 3, 3), P(190, 210, 255), 16, 3) luz(2, riv + V(-3, -3, -4), P(255, 210, 150), 14, 1) -- 16 · suspendido
	elseif t < 35.34 then -- 17 · de perfil. Una mano entra por la derecha y se le apoya en la cabeza
		local u = t - 32.86 tin = P(230, 238, 252) sat = -.12 vac(cam, t, -.34, -.09, 2.05, .15, 0) manchas("man_A", cam, 60, 1.34, .05, .10 + .004 * u, 1, -4)
		local w = t - 34.37 local c = car * V(0, .62, 0) local op = if w < 0 then 1 else exp(-w * 7) F.cinta(c, V(0, 3, 0), c + V(0, 9, 0), V(0, 3, 0), .75, 1.5, P(176, 200, 255), 1 - .55 * op, 1.6) F.cinta(c, V(0, 3, 0), c + V(0, 9, 0), V(0, 3, 0), .34, .8, P(230, 240, 255), 1 - .6 * op, 2) F.cartel("halo", c + V(0, 1.2, 0), 2.6, 4.6, nil, P(150, 184, 255), 1 - .5 * op, 0, 1.4)
		if w >= 0 and w < .5 then for i = 0, 2 do F.aro3(CF(c + V(0, .05 + .12 * i, 0)), .5 + (2 + .5 * i) * fuera(w / .4), .12 * (1 - w * 1.6), if i == 1 then CIA else BL, .1 + 1.6 * w, 2.4) end F.chispas("mano", w, c, ARR, .45, P(190, 214, 255), CIA) end
		br = { P(240, 246, 255), 0, .05 } bo = { P(200, 214, 255), 0, .04 } luz(1, riv + V(5, 3, 0), P(214, 226, 255), 14, 2.8) luz(2, riv + V(-2, 3, 4), P(110, 140, 230), 14, 1.6)
	elseif t < 36.58 then local u = t - 35.34 tin = AZ sat = -.14 vac(cam, t, -.145, .02, 1.14 + .01 * u, .18, 0) manchas("man_C", cam, 60, 1.03 + .01 * u, -.02, 0) br = { P(236, 242, 255), 0, .06 } bo = br luz(1, riv + V(0, 4, 5), P(200, 216, 255), 18, 3.2) -- 18 · los dos delante del agujero
	elseif t < 44.47 then -- 19 a 23 · de cerca: lo tiene agarrado de la cabeza
		tin = P(234, 240, 255) sat = -.04 luz(1, riv + V(-3, 3, -5), P(255, 240, 226), 15, .7) luz(2, riv + V(4, 3, 3), P(80, 150, 255), 16, 1.4) br = { P(226, 236, 255), 0, .04 } bo = { P(190, 212, 255), 0, .04 }
		if t < 37.97 then nublado(cam, t, 1.12, 0, 0, 1.06, -.03, .06) elseif t < 39.25 then nublado(cam, t, 1.45, .12, 0, 1.45, -.14, .02) elseif t < 41.21 then nublado(cam, t, 1.6, -.1, .1, 1.7, .12, -.14) elseif t < 42.67 then nublado(cam, t, 1.4, .05, -.1, 1.5, -.05, -.18, 14) else nublado(cam, t, 1.3, -.12, 0, 1.36, .14, .10) end
		if t < 42.67 and t > 36.58 then for i = -1, 1, 2 do local e = cab * V(.15 * i, .23, -.64) brillo(e, .15 + .03 * sin(t * 7), CIA, .35, 2.4) end end
		if t > 42.67 then local k = ss(43.5, 44.3, t) barrido("P", t, "ulti") local m = o.cf[4] * V(0, -1.15, 0) if k > 0 then brillo(m, 1.4 * k + .12 * sin(t * 50), P(190, 214, 255), .15, 2.6) for i = 1, 3 do local a = h(i + floor(t * 18), 4) * 6.283 chispazo(m, m + V(cos(a), sin(a), .3 * i) * 1.5 * k, 4, .6, t, .06, if i % 2 == 0 then CIA else VIO, k, 20 + i) end for i = 1, 10 do local z = (t * 2.2 + h(i, 12)) % 1 local a = h(i + floor(t * 2.2 + h(i, 12)), 13) * 6.283 local d = cam.RightVector * cos(a) + cam.UpVector * sin(a) F.cinta(m + d * mez(3.4, .5, z), d * .3, m + d * mez(4.4, .6, z), d * .3, .06, .01, BL, 1 - k * sin(pi * z), 2) end end if t > 44.36 then flash(6, .55 * ss(44.36, 44.46, t), BL) end end
	elseif t < 46.44 then -- 24 · el golpe: se vuelve línea, después tinta, después nada
		local v = t - 44.47 amb = "claro" con = false tin = BL sat = 0
		if t < 44.95 then
			local c = car.Position + V(0, .3, 0)
			if v < .24 then -- papel y línea
				sil = P(236, 236, 242) sat = -1 bo = { P(8, 6, 14), 0, .06 } br = bo liso(cam, 110, P(248, 248, 252)) manchas("man_D", cam, 100, 1.4 + .5 * v, .1, .05, 1, 0, P(212, 212, 226)) if v < .035 then barrido("P", t, "ulti") end if v < .10 then choque(t, 44.47, 5, c, 1.9, "ulti") end if v < .035 then flash(19, 1, BL) tinta(t, 19, P(6, 4, 20), .40, .40, 1.6) elseif v < .07 then flash(19, 1, NE) tinta(t, 19, BL, .40, .40, 1.7) elseif v < .10 then flash(6, .8, BL) end
			else -- el golpe suelta luz violeta para todos lados: ni manchas rojas ni nada que salga del cuerpo (Roblox lo toma como sangre)
				local w = v - .24 sil = true bo = { P(250, 250, 252), 0, .02 } br = bo liso(cam, 110, P(250, 250, 252)) manchas("man_D", cam, 100, 1.95 + .8 * w, 0, 0, .9, 40, P(196, 188, 255)) estrellado(cam, c, t, w, 1)
			end
		else -- abajo y lejos: él con el puño arriba, el otro doblado, y la banda violeta
			local w = t - 44.95 sil = true bo = { P(250, 250, 252), 0, .02 } br = bo liso(cam, 110, P(250, 250, 252)) manchas("man_A", cam, 100, 1.12 + .03 * w, .02, .06, 1, 0, P(112, 84, 240))
			local c = car.Position + V(0, .2, 0) estrellado(cam, c, t, w, 1 - ss(46.0, 46.4, t))
			if w < .05 then flash(19, 1, NE) end capa_(NE, ss(46.18, 46.30, t), 20)
		end
	elseif t < 48.89 then -- 25 · afuera, en la calle de verdad: la perla sobre el piso, se enciende y estalla
		local c = W(0, CENTRO.Y + .15 * sin(t * 2), CENTRO.Z) amb = "sena" mas = -.02 tin = P(168, 200, 255) sat = .06 luz(1, c + V(0, -1, 0), P(120, 176, 255), 26, 1.6 + 2 * ss(47.3, 47.66, t))
		if t < ROTO then perla(c, RADIO * (1 + .10 * ss(47.56, ROTO, t)), t, cam, clamp((t - 46.55) / .75, 0, 1), ss(47.1, 47.64, t), true) for i = 1, 14 do local z = (t * .25 + h(i, 5)) % 1 local a = h(i, 6) * 6.283 + t * .2 brillo(W(cos(a) * (RADIO + 1.5), z * 8, CENTRO.Z + sin(a) * (RADIO + 1.5)), .22, P(170, 214, 255), 1 - sin(pi * z), 2.4) end
		else aura(o, cam, t, { piso = S.raiz.Y }) con = false end
		local v = t - ROTO if v >= 0 then flash(18, .85 * (1 - ss(0, .34, v)), P(206, 228, 255)) lineas(t, 8, .5 + .5 * min(1, v), BL, 1.1) end estalla(t, c, RADIO, cam) capa_(NE, 1 - ss(46.46, 46.66, t), 18)
	else -- 26 · cae de rodillas y no se levanta más
		amb = "sena" tin = P(196, 216, 255) br = { P(170, 180, 240), 0, .04 } con = false aura(o, cam, t, { piso = S.raiz.Y, k = 1 - .45 * ss(51.2, 52.1, t) }) luz(1, pos + V(0, 2, 0), P(130, 150, 255), 18, 2) luz(2, riv + V(0, 3, 0), CIA, 14, .6) estalla(t, W(0, CENTRO.Y, CENTRO.Z), RADIO, cam)
		for i, q in { 49.59, 50.04 } do local v = t - q if v > 0 and v < .9 then local e = V(riv.X, S.raiz.Y + .1, riv.Z) F.polvareda("cae" .. i, v, e, if i == 1 then .7 else 1.5) onda(e, 1 + (8 + 6 * i) * fuera(v / .6), 1.6, P(210, 206, 240), .25 + v) end end
		if t > 50.2 then local v = t - 50.2 for i = 1, 22 do local w = (v * (.22 + .2 * h(i, 41)) + h(i, 42)) % 1 if v * .5 > h(i, 42) * .6 then brillo(riv + V((h(i, 43) - .5) * 3.4 + sin(t * 2 + i) * .3, w * 8, (h(i, 44) - .5) * 5), .14 + .22 * h(i, 45), if i % 2 == 0 then CIA else BL, 1 - .85 * sin(pi * w), 2.4) end end end
		capa_(NE, ss(52.08, 52.38, t), 18)
	end
	ambiente(amb, mas) if S.ciudad then S.cc.TintColor = tin S.cc.Saturation = sat or CIU[amb].sat end
	if (o.sil or nil) ~= sil then C.silueta(o, sil or false) end if (r.sil or nil) ~= sil then C.silueta(r, sil or false) end
	if con or sil then Au.contorno(o, cam, nil) end Au.contorno(r, cam, nil)
	if vo then G.borde(o, bo and bo[1], bo and bo[2], bo and bo[3]) end if vr then G.borde(r, br and br[1], br and br[2], br and br[3]) end
	F.fin()
end
----------------------------------------------------------------- lo que ven los demás, desde donde estén parados: él flotando sobre la calle, o la esfera negra que se los traga, se vuelve perla y estalla
function M.mirones(esc, t)
	F.ini() gasto = 0 S.t = t Q.pint = false
	encuadre(esc, t, 0) local cam = S.cam.CFrame local fs = F.pantalla F.pantalla = function() end
	local W = function(x, y, z) return (S.raiz * CF(x, y, z)).Position end
	local ok, er = pcall(function()
		if esc == "despertar" then
			local k = if t < 17.1 then 9.5 + abs((t % 9) - 4.5) elseif t < 34 then 17.1 + abs((t % 5.6) - 2.8) else t
			pon(esc, "P", k) local o = S.act.P local pos = o.cf[1] and o.cf[1].Position or W(0, 17, 0) local f = ss(.3, 2.5, t) luz(1, pos, ORO, 26, 1.2 * f)
			F.mandala3(S.raiz * CF(0, .2, 0), 12, t, f, CIA, VIO) F.mandala3(CF(pos - V(0, 4, 0)), 6, -t, f, P(150, 190, 255), CIA, true) F.columna3(S.raiz.Position, 5 * f, 40, t, f, P(130, 160, 255)) F.emite("miraP", "arrastre", S.raiz * CF(0, .3, 0), V(16, .2, 16), 22 * f, F.tinte(F.suelo(S.raiz.Position)), 1.2)
			for i = 0, 1 do local a = t * 1.7 + i * pi orbe(if i == 0 then "gj_azul" else "gj_rojo", pos + V(cos(a) * 5.4, .6 * sin(t * 2 + i), sin(a) * 5.4), .85 * f, t, 1, if i == 0 then P(60, 140, 255) else ROJ, if i == 0 then 1 else -1) end
			aura(o, cam, t, { piso = pos.Y - 3.4, k = f }) F.emite("miraN", "nubecita", CF(pos - V(0, 4, 0)), V(26, 3, 26), 5, P(255, 236, 214), 1.1, .7)
		elseif t < 10.75 or t >= ROTO then
			pon(esc, "P", if t >= 7.86 and t < 9.29 then 7.86 else t) pon(esc, "E", if t < 7.9 then 7.9 elseif t > 9.26 and t < 10.8 then 9.26 else t) local o = S.act.P aura(o, cam, t, { piso = S.raiz.Y })
			if t >= 10.47 and t < 10.8 then perla(W(0, CENTRO.Y, CENTRO.Z), 1 + 7 * fuera((t - 10.47) / .5), t, cam, 0, .2) end estalla(t, W(0, CENTRO.Y, CENTRO.Z), RADIO, cam)
		else
			C.mover(S.act.P, nil) C.mover(S.act.E, nil) Au.contorno(S.act.P, cam, nil) local c = W(0, CENTRO.Y + .15 * sin(t * 2), CENTRO.Z) luz(1, c, P(120, 150, 255), 30, 1.2)
			local R = mez(mez(1, 8, fuera((t - 10.47) / .5)), RADIO, ss(12, 14, t)) perla(c, R, t, cam, ss(44.47, 47.3, t), ss(47.1, 47.64, t), true)
			for i = 1, 12 do local v = (t * .3 + h(i, 5)) % 1 local a = h(i, 6) * 6.283 F.malla("roca" .. (i % 3 + 1), CF(W(cos(a) * (R + 3), v * 9, CENTRO.Z + sin(a) * (R + 3))) * A(t + i, t, i), V(1, 1, 1) * (.4 + .7 * h(i, 7)) * (1 - v), P(50, 44, 80), 0, ROCA) end
			for i = 1, 5 do local a = h(i + floor(t * 10), 2) * 6.283 chispazo(c + V(cos(a) * R, 0, sin(a) * R), W(cos(a) * R * 1.6, .1, CENTRO.Z + sin(a) * R * 1.6), 6, 1.4, t, .10, if i % 2 == 0 then CIA else VIO, .8, 40 + i) end
		end
	end)
	F.pantalla = fs F.fin() if not ok then error(er) end
end
