S='/tmp/claude-0/s/948791003206/scratchpad/'
b=open(S+'o15/base/Instinto__Aura.luau').read().rstrip(); assert b.endswith('return M'); b=b[:-8]
f=open(S+'o15/furia.luau').read()
s=b+'\nlocal function fuera1(u) return 1 - (1 - clamp(u, 0, 1)) ^ 3 end\n'+f
if not s.rstrip().endswith('return M'): s+='\nreturn M\n'
for p in ('o15/juego/ReplicatedStorage__Movimiento__Instinto__Aura.luau','o15/mod/Instinto__Aura.luau'): open(S+p,'w').write(s)
g=open(S+'o13/nuevo/ReplicatedStorage__Movimiento__Gojo__Aura.luau').read(); g=g[:g.index('-- orbe de poder: centro')]
import os
n=S+'o15/nuevo/ReplicatedStorage__Movimiento__Gojo__Aura.luau'
open(S+'o15/mod/Gojo__Aura.luau','w').write(open(n).read() if os.path.exists(n) else g+open(S+'o15/aura_g.luau').read())
open(S+'o15/mod/Volumen.luau','w').write(open(S+'o15/Volumen.luau').read())
