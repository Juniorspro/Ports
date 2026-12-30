f='/tmp/claude-0/s/948791003206/scratchpad/o19/fuente/Auras.luau'; s=open(f).read()
def c(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:90]); s=s.replace(a,b)
c(".95 * k * min(1, u * 6) * min(1, (1 - u) * 5)\n",".95 * k * min(1, u * 6) * min(1, (1 - u) * 5) * (if i == 5 then 1 else 1 - .92 * fr2 * clamp(-(b.Position - pos):Dot(mh) / .9, 0, 1)) -- el brazo que queda entre la cámara y la cara no tapa la cara\n")
i=s.index("local ZA = {"); j=s.index("\nlocal Z",i+10); z=s[i:j]
assert z.count("n = 4, r = 1.7, l = 13.6, asp = .56, f0 = .2,")==1 and z.count("cen = .55")==1
z=z.replace("n = 4, r = 1.7, l = 13.6, asp = .56, f0 = .2,","n = 4, r = 1.7, l = 13.6, asp = .56, f0 = .2, cen = .85,").replace("cen = .55","cen = .85").replace("P(220, 20, 16)","P(244, 74, 20)")
s=s[:i]+z+s[j:]; open(f,'w').write(s)
