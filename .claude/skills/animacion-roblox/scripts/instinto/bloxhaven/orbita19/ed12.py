S='/tmp/claude-0/s/948791003206/scratchpad/o19/'
f=S+'fuente/Auras.luau'; s=open(f).read()
def c(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:90]); s=s.replace(a,b)
K=lambda *z: "NumberSequence.new({ "+", ".join("NumberSequenceKeypoint.new(%s, %s)"%(a,b) for a,b in z)+" })"
c("NumberSequenceKeypoint.new(.50, 0), NumberSequenceKeypoint.new(.72, .42), NumberSequenceKeypoint.new(.86, .96), NumberSequenceKeypoint.new(1, 1) })","NumberSequenceKeypoint.new(.48, 0), NumberSequenceKeypoint.new(.66, .40), NumberSequenceKeypoint.new(.82, .96), NumberSequenceKeypoint.new(1, 1) })") if s.count("NumberSequenceKeypoint.new(.50, 0), NumberSequenceKeypoint.new(.72, .42)") else c("NumberSequenceKeypoint.new(0.5, 0), NumberSequenceKeypoint.new(0.72, 0.42), NumberSequenceKeypoint.new(0.86, 0.96), NumberSequenceKeypoint.new(1, 1) })","NumberSequenceKeypoint.new(.48, 0), NumberSequenceKeypoint.new(.66, .40), NumberSequenceKeypoint.new(.82, .96), NumberSequenceKeypoint.new(1, 1) })")
c("	local NUCLEO = ","	local BRUMA = "+K((0,.3),(.35,.1),(.52,.55),(.64,1),(1,1))+" -- se apaga antes de tocar el piso\n	local NUCLEO = ")
c('elseif p[1] == "H" then if o.h[z]','elseif p[1] == "H" or p[1] == "B" then if o.h[z]')
c('elseif p[1] == "N" then NUCLEO','elseif p[1] == "N" then NUCLEO elseif p[1] == "B" then BRUMA')
import re
n0=s.count('luzba = { { "H"'); assert n0==4; s=s.replace('luzba = { { "H"','luzba = { { "B"')
c("n = 16, x0 = 60, cw = 416, y0 = 66, ch = 446, asp = .80 }","n = 16, x0 = 100, cw = 296, y0 = 66, ch = 446, asp = .58 }")
c("if rico and not m.suelo then .34 else nil","if rico and ade < .25 then .34 else nil")
open(f,'w').write(s)
