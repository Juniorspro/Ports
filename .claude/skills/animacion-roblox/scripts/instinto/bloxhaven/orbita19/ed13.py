S='/tmp/claude-0/s/948791003206/scratchpad/o19/'
f=S+'fuente/Auras.luau'; s=open(f).read()
def c(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:90]); s=s.replace(a,b)
c("return 1 - .78 * ab * clamp(-ade * 2.5, 0, 1) * clamp((3.0 - abs(s:Dot(der)) * r) / 1.4, 0, 1) end","""return 1 - .80 * ab * clamp(.2 - ade * 2.5, 0, 1) * clamp((4.6 - abs(s:Dot(der)) * r) / 1.6, 0, 1) end
	-- ninguna capa atraviesa el cuerpo: o va entera por detrás o entera por delante; al cambiar de lado se apaga un instante
	local function hondo(s, r) local a0 = -s:Dot(mh) local z = -a0 * r * e local q if a0 < .42 then q = max(z, 1.75 * e) else q = min(z, -1.75 * e) end return mh * ((q - z) * fr2), 1 - fr2 * (1 - clamp(abs(a0 - .42) / .13, 0, 1)) end""")
c("* ventana(s, m.r, ade) if op < .03 then continue end","* ventana(s, m.r, ade) local hz, ho = hondo(s, m.r) op *= ho if op < .03 then continue end")
c("local p = c + s * m.r * e - V(0, (m.baja or if m.suelo then .20 elseif m.capas then .13 else .08) * l, 0) local an = y:Cross(cam.Position - p - y * (l * .5)).Unit","local p = c + s * m.r * e + hz - V(0, (if m.capas then .10 else .07) * l, 0) local an = y:Cross(cam.Position - p - y * (l * .5)).Unit p += V(0, min(.16 * l, abs(an.Y) * l * m.asp * .32), 0) -- la que se inclina sube un poco: así el piso no la corta en línea recta")
# corrientes
c("* ventana(s, r, ade)\n		F.corriente(c + s * r * e,","* ventana(s, r, ade) local hz, ho = hondo(s, r) op *= ho\n		F.corriente(c + s * r * e + hz,")
# llamitas sueltas
c("local p = c + s * (2.4 + 1.3 * h(j, 365)) * e +","local rr = 2.4 + 1.3 * h(j, 365) local hz, ho = hondo(s, rr) local p = c + s * rr * e + hz +")
c("(1 - u) ^ .8 * ventana(s, 2.6, ade)","(1 - u) ^ .8 * ho * ventana(s, 2.6, ade)")
# hebras grandes
c("local p = c + s * (r0 + (r1 - r0) * h(j, i0 + 5)) * e local an = tg * .92 + s * (.34 + .3 * lado)","local rr = r0 + (r1 - r0) * h(j, i0 + 5) local hz, ho = hondo(s, rr) op *= ho * ventana(s, rr, ade) local p = c + s * rr * e + hz local an = y:Cross(cam.Position - p).Unit")
open(f,'w').write(s)
