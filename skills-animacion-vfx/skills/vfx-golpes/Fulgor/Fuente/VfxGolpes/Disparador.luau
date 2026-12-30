-- Adapta la dirección y referencia del modelo de edición a la API. Origen a los pies.
local D={}
local V=Vector3.new
local arriba=Vector3.yAxis
function D.calcular(id,cf,e)
    local p,d=V(0,3.49,0),V(0,0,-1)
    if id=="gancho" then p=V(0,3.81,0) d=V(0,.94,-.34)
    elseif id=="barrida" then p=V(0,3.2,0)
    elseif id=="clavada" then p=V(0,2.16,0) d=V(0,-.97,-.25)
    elseif id=="choque" then p=V(0,3.69,0) d=V(0,0,1)
    elseif id=="bloqueo" then p=V(0,3.57,-.3)
    elseif id=="pisoton" then p=V(0,.63,0) d=-arriba
    elseif id=="taladro" then p=V(0,3.51,0) d=V(0,.02,-1) end
    return cf:PointToWorldSpace(p*(e or 1)),cf:VectorToWorldSpace(d.Unit)
end
function D.activar(s,cf,id,color,k,e,piso)
    e=math.clamp(e or 1,.35,2)
    local p,d=D.calcular(id,cf,e)
    local o={e=e,y=piso~=false and cf.Y+.011 or nil}
    if id=="barrida" then o.r=4.34*e end
    return s:golpe(id,color,p,d,k,o)
end
return D
