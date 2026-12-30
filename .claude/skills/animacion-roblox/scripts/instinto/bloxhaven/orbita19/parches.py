# Parches de la Órbita 19: auras como muro de fuego en ronda y todas sus imágenes en la carga
S='/tmp/claude-0/s/948791003206/scratchpad/'; O=S+'o19/juego/'; RS='ReplicatedStorage__Movimiento__'
def pon(n,s): open(O+n+'.luau','w').write(s)
a=open(S+'o19/fuente/Auras.luau').read()
if 'function Au.imagenes' not in a:
    i=a.rindex('return Au'); a=a[:i]+'''-- todos los dibujos de las auras, para la pantalla de carga
function Au.imagenes()
	local L = { ARO, 118593821617495, 76930668449842, 106007393804060 } local function mete(q) for _, x in q do L[#L + 1] = x end end
	mete(ID) mete(ESP) for _, q in LLA do mete(q.ids) end for _, d in FUE do mete(d[7]) end return L
end
'''+a[i:]; open(S+'o19/fuente/Auras.luau','w').write(a)
for k in ('Volumen','Auras'): pon(RS+k,open(S+'o19/fuente/'+k+'.luau').read())
n=RS+'JuegoCargaPoder'; s=open(S+'o17/nuevo/'+n+'.luau').read(); v='		for _, pre in { "e_", "s_" } do id(Es.IM[pre .. q.oc], "img") end\n'; assert s.count(v)==1
s=s.replace(v,'		for _, x in require(R:WaitForChild("Auras")).imagenes() do id(x, "img") end -- las auras\n'+v); pon(n,s)
