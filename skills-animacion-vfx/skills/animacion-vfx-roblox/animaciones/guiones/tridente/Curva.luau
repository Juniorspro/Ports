--!optimize 2
-- Claves con tangentes monótonas. El reloj se expresa en cuadros fuente a 60 Hz.
local C={}
local function buscar(t,k)
    local lo,hi=1,#t
    while hi>lo+1 do
        local m=math.floor((hi+lo)/2)
        if t[m][1]<=k then lo=m else hi=m end
    end
    return lo
end
local function pendiente(a,b,w,v)
    if a*b<=0 then return 0 end
    return 3*(w+v)/((2*v+w)/a+(2*w+v)/b)
end
function C.leer(t,k,lineal)
    local n=#t
    if n<2 or k<=t[1][1] then return t[1] end
    if k>=t[n][1] then return t[n] end
    local i=buscar(t,k)
    local a,b=t[i],t[i+1]
    if a[1]==k then return a end
    local h=b[1]-a[1]
    local r=(k-a[1])/h
    local datos=table.create(#a)
    datos[1]=k
    if lineal then
        for j=2,#a do datos[j]=a[j]+(b[j]-a[j])*r end
        return datos
    end
    local p,q=t[i-1],t[i+2]
    local hl=p and a[1]-p[1] or h
    local hr=q and q[1]-b[1] or h
    local s=r*r*(3-2*r)
    for j=2,#a do
        local d=(b[j]-a[j])/h
        local l=if p then pendiente((a[j]-p[j])/hl,d,hl,h) else d
        local u=if q then pendiente(d,(q[j]-b[j])/hr,h,hr) else d
        datos[j]=a[j]+s*(b[j]-a[j])+r*(1-r)*h*((1-r)*l-r*u)
    end
    return datos
end
function C.mix(x,y,r) return x+(y-x)*r end
function C.tramo(x,i,j) return math.clamp((x-i)/(j-i),0,1) end
function C.ease(x,i,j) local r=C.tramo(x,i,j) return r*r*(3-2*r) end
function C.angulo(x,y,z)
    return CFrame.Angles(math.rad(x),math.rad(y),math.rad(z))
end
return C
