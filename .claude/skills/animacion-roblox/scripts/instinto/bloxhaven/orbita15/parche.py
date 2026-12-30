# lo compartido: polvo real en todo el juego, franjas hasta el borde, aura que suena según la cámara, furia de Goku → o15/juego/
import re,os
S='/tmp/claude-0/s/948791003206/scratchpad/o15/'; T=S+'todo/'; J=S+'juego/'; M='ReplicatedStorage__Movimiento__'
def cam(s,*q):
    for a,b in q:
        assert a in s,('NO ESTÁ',a[:90]); s=s.replace(a,b)
    return s
L=lambda n:open(T+n+'.luau').read()
W=lambda n,s:open(J+n+'.luau','w').write(s)
def entre(s,a,b,n):
    i=s.index(a); j=s.index(b,i); return s[:i]+n+s[j:]
W(M+'Volumen',open(S+'Volumen.luau').read())
PONE='-- lo que tiene cuerpo: polvo real, aros, lenguas, orbes\nlocal Vo = game:GetService("ReplicatedStorage"):WaitForChild("Movimiento"):WaitForChild("Volumen") require(Vo).pone(M)\nreturn M'
def fx(s): i=s.rstrip().rindex('return M'); return s[:i]+PONE+'\n'
W(M+'Instinto__Fx',fx(L(M+'Instinto__Fx'))); W(M+'PoderOculto__Golpe__Fx',fx(L(M+'PoderOculto__Golpe__Fx')))
# escenas del Instinto
e=L(M+'Instinto__Escenas')
e=entre(e,'local function onda(pos, w, alto, color, transp)','local function humo(','''local function onda(pos, w, alto, color, transp) -- el aire que empuja a ras del piso: dos aros de luz y la tierra que se levanta justo en el frente
	transp = clamp(transp, 0, 1) if transp > .97 then return end
	F.aro3(CF(pos + V(0, .35, 0)), w, .16 + w * .035, color, transp, 1.6) F.aro3(CF(pos + V(0, .6, 0)), w * .84, .08 + w * .02, BL, transp + (1 - transp) * .4, 1.8)
	F.emite(F.clave("onda"), "arrastre", CF(pos + V(0, .3, 0)), V(w * 2, .2, w * 2), (30 + 5 * min(w, 14)) * (1 - transp), F.tinte(F.suelo(pos)), .8 + min(w, 22) * .05, 1 - transp * .6)
end
''')
e=entre(e,'local function humo(','local function nubarron(','local function humo(pos, w, k, transp, rot, color) F.soplo(pos, w * 1.15, color, 1 - transp) end -- humo de verdad: partículas que toman la luz del lugar\n')
e=entre(e,'local function nubarron(','local function cascotes(','''local function nubarron(pos, t, tam, n, semilla, color, sube) -- explota, crece y se va abriendo
	if not F.nace("nubarron" .. semilla, t) then return end
	local c = F.tinte(color) F.suelta("hongo", CF(pos + V(0, tam * .1, 0)), V(tam * .9, tam * .3, tam * .7), n * 1.7, c, tam / 7) F.suelta("falda", CF(pos + V(0, .3, 0)), V(tam * .6, .2, tam * .6), n * 1.2, c, tam / 8) F.suelta("velo", CF(pos), V(tam, 1, tam), n * .5, c, tam / 9)
end
''')
e=entre(e,'local function polvo(o, u, n, r0, r1, w, semilla, color, op)','\n-- cráter de placas','''local function polvo(o, u, n, r0, r1, w, semilla, color, op)
	if not F.nace("polvo" .. semilla, u) then return end
	local c = F.tinte(color) F.suelta("falda", CF(o + V(0, .25, 0)), V(r0 * 2, .2, r0 * 2), n * 1.4, c, max(.4, (r1 - r0) / 9), op) F.suelta("pluma", CF(o + V(0, .2, 0)), V(r0 * 1.4, .2, r0 * 1.4), n * .7, c, max(.4, w / 3), op) if w > 2.5 then F.suelta("velo", CF(o + V(0, .6, 0)), V(r1, .4, r1), n * .35, c, w / 5, op) end
end
''')
e=entre(e,'local function bruma(t, n, r0, r1, y, w, color, op, semilla)','local function motas(','''local function bruma(t, n, r0, r1, y, w, color, op, semilla) -- polvo bajo que se arrastra
	F.emite("bruma" .. semilla, "bruma", S.raiz * CF(0, y + .8, 0), V(r1 * 2, .6, r1 * 2), max(3, n * .5), F.tinte(color), w / 5.2, min(1, op * 1.2))
end
''')
i=e.index('function M.ulti2(t)'); a,b=e[:i],e[i:]; n=len(re.findall(r'\baura\(',b)); b=re.sub(r'\baura\(','Au.furia(',b); b=re.sub(r'(Au\.furia\([^{]*\{ )',r'\1noche = true, ',b); assert b.count('hoguera(pos, piso - .5, cam, t, 20 + 3 * ss(21.6, 22.4, t), k)')==1; b=b.replace('hoguera(pos, piso - .5, cam, t, 20 + 3 * ss(21.6, 22.4, t), k)','Au.furia(o, cam, t, { noche = true, clave = "g", piso = piso, e = 1.75 + .25 * ss(21.6, 22.4, t), k = k })'); print('auras de la segunda ulti:',n)
W(M+'Instinto__Escenas',a+b)
# golpes: humo de verdad y mucha más energía en el contacto
def imp(s):
    i=s.index('	-- humo del contacto'); j=s.index('	-- el piso responde'); 
    s=s[:i]+'''	-- energía suelta en el contacto y humo de verdad, que sale para donde va la fuerza
	do
		local k = "im" .. tostring(z) F.chispas(k, u, p, d, fz * .8, HI, CE)
		if fuerte and F.nace(k .. "h", u, .04) then F.suelta("chorro", Vol.hacia(p + d * fz, d), V(.8, .2, .8) * fz, 4 + 5 * fz, P(214, 214, 224), .9 * fz, .85) end
	end
'''+s[j:]
    i=s.index('				local T = .55 + .2 * fz\n				if a < T then local e = fre(a / T) plano("humo"'); j=s.index('\n',s.index('plano("humo"',i))
    s=s[:i]+'				F.polvareda("im" .. tostring(z) .. "p", a, b, k * (if gran then 1.5 else .9), nil, V(d.X, 0, d.Z) * .7) F.aro3(CF(b + Y * .2), (1 + 8 * fre(a / .35)) * k, .32 * k * max(0, 1 - a / .35), HI, clamp(a / .35, 0, 1), 2)'+s[j:]
    return s.replace('local F = require(script.Parent:WaitForChild("Fx"))','local F = require(script.Parent:WaitForChild("Fx"))\nlocal Vol = require(game:GetService("ReplicatedStorage"):WaitForChild("Movimiento"):WaitForChild("Volumen"))',1)
for n in ('Instinto__Impacto','PoderOculto__Golpe__Impacto'):
    s=imp(L(M+n)); W(M+n,s)
# el resto del juego
s=L(M+'AuraFx'); i=s.index('local function humo(p, m, r, vel, tam, T, col, o)'); j=s.index('\n',i)
W(M+'AuraFx',s[:i]+'local Volu = require(script.Parent:WaitForChild("Volumen")); local function humo(p, m, r, vel, tam, T, col, o) if col == GRI then col = nil end; Volu.humo(p, N(m), r, vel, tam, T, col, o) end -- polvo real, con la luz y el color del piso'+s[j:])
# la aura se oye de cerca
s=L(M+'JuegoOculto')
s=cam(s,('tridente = { base = .10, des = .16 }, instinto = { base = .13, des = .34 }, gojo = { base = .11, des = .30 } }','tridente = { base = .05, des = .09 }, instinto = { base = .06, des = .16 }, gojo = { base = .05, des = .15 } }\n-- se oye según lo cerca que esté la cámara del cuerpo: pegada, suena entera; a la distancia normal es un murmullo; de lejos, nada\nlocal function cerca_(h) local cm = workspace.CurrentCamera; if not cm or not h then return 0 end; local d = (cm.CFrame.Position - h.Position).Magnitude; return (.14 + .86 * clamp(1 - (d - 3.5) / 8.5, 0, 1) ^ 1.7) * clamp(1 - (d - 16) / 26, 0, 1) end'),
 ('q.s.Volume = q.v;','q.s.Volume = q.v * cerca_(h);'),
 ('n("ScreenGui", { Name = "Oculto", ResetOnSpawn = false, IgnoreGuiInset = true,','n("ScreenGui", { Name = "Oculto", ResetOnSpawn = false, IgnoreGuiInset = true,'))
W(M+'JuegoOculto',s)
# las capas de pantalla entera llegan hasta el borde del teléfono (muesca y esquinas incluidas)
m=L(M+'Instinto__Motor'); m=cam(m,('ZIndexBehavior = Enum.ZIndexBehavior.Global }, yo:WaitForChild("PlayerGui"))','ZIndexBehavior = Enum.ZIndexBehavior.Global }, yo:WaitForChild("PlayerGui")) pcall(function() gui.ScreenInsets = Enum.ScreenInsets.None end) -- hasta el borde del teléfono')); W(M+'Instinto__Motor',m)
for n,a in (('Escena','UI.g = g;'),('JuegoAsalto','UI.g = g;'),('Ulti','UI.g = g;'),('Vfx','M.g = g;')):
    s=L(M+n); assert s.count(a)>=1,n; s=s.replace(a,a+' pcall(function() g.ScreenInsets = Enum.ScreenInsets.None end);',1); W(M+n,s)
s=L(M+'JuegoTrapo'); s=cam(s,('g.IgnoreGuiInset = true;','g.IgnoreGuiInset = true; pcall(function() g.ScreenInsets = Enum.ScreenInsets.None end);')); W(M+'JuegoTrapo',s)
print('listo')
# el contador de golpes también se va durante las cinemáticas
W(M+'Hud',cam(L(M+'Hud'),('sg_.Enabled = not v end -- cinemática','local pe = sg_.Parent:FindFirstChild("Pelea"); if pe and pe:IsA("ScreenGui") then pe.Enabled = not v end; sg_.Enabled = not v end -- cinemática')))
