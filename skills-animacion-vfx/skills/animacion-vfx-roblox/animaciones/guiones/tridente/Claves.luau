--!optimize 2
-- De una lista de poses a las tablas que simula Pose. Cada pose: {cuadro, c=cadera, k=cabeza, D=pie derecho, I=pie izquierdo,
-- d=brazo derecho, i=brazo izquierdo, a=arma, g=mano izquierda en el asta, l=arma clavada en el mundo}. Lo que falta se interpola.
--  c {x,y,z,giro,cabeceo,ladeo,aplaste}   k {giro,cabeceo,ladeo}
--  D/I {x,alto,z,giro,ángulo,vuelco,apunta,en la cadera}   d/i {afuera,arriba,adelante,cabeceo,apertura,torsión,largo}
--  a {acimut,caída,giro de hoja,altura de la mano,ladeo}   g {peso,altura}   l {peso,x,y,z,acimut,ladeo,caída,giro}
local M={}
local NOM={c="cad",k="cab",D="pD",I="pI",d="sD",i="sI",a="ar",g="gI",l="cl"}
local FALTA={
    c={0,2,0,0,0,0,1},k={0,0,0},D={-.6,0,0,-12,0,0,1,0},I={.6,0,0,12,0,0,1,0},
    d={0,0,0,0,8,0,2},i={0,0,0,0,8,0,2},g={0,1},
}
local function completar(n,q)
    local b=FALTA[n]
    if not b then return q end
    local r=table.clone(q)
    for i=#r+1,#b do r[i]=b[i] end
    return r
end
-- opc: n (largo), ciclo, golpes, envion, aire, temblor y lo que haga falta agregar.
function M.tablas(lista,opc)
    local G={golpes={},envion={},aire={{0,.5,1.1}},temblor={{0,0}},fija={{0,0}}}
    for k,v in opc do G[k]=v end
    for corto,largo in NOM do
        local T={}
        for _,p in lista do
            local q=p[corto]
            if q then local r={p[1]} for _,v in completar(corto,q) do r[#r+1]=v end T[#T+1]=r end
        end
        if #T==0 and FALTA[corto] then local r={0} for _,v in FALTA[corto] do r[#r+1]=v end T[1]=r end
        if #T>0 then
            if G.ciclo then
                -- Se repite la vuelta para los dos lados: así la costura tiene las mismas velocidades.
                local n,suma=G.n,G.suma and G.suma[corto]
                local R={}
                for v=-3,2 do for _,r in T do
                    if r[1]>=n then continue end
                    local z=table.clone(r) z[1]+=v*n
                    if suma then for j,s in suma do z[j+1]+=s*v end end
                    R[#R+1]=z
                end end
                T=R
            end
            G[largo]=T
        end
    end
    return G
end
return M
