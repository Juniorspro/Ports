-- Panel local, tamaños en píxeles de la zona segura. Sin imágenes ni fuentes remotas.
local Panel={}
Panel.__index=Panel
local C=Color3.fromRGB
local white,muted,petrol,slate,edge,black=C(241,248,255),C(167,183,207),C(11,17,31),C(27,37,56),C(55,72,96),C(5,13,24)
local px,sc=UDim2.fromOffset,UDim2.fromScale
local fg,fb,ff=Enum.Font.GothamMedium,Enum.Font.GothamBold,Enum.Font.Code
local f,clamp,min,max=math.floor,math.clamp,math.min,math.max
local names={"Gancho","Barrida","Clavada","Ráfaga","Taladro","Corte","Choque","Bloqueo","Pisotón","Resaca","Fauces","Ruptura"}
local function put(o,x,y,w,h)
    o.Size=px(f(w+.5),f(h+.5)) o.Position=px(f(x+.5),f(y+.5))
end
local function make(host,k,n,col,r)
    local o=Instance.new(k)
    o.Name=n o.BorderSizePixel=0 o.BackgroundColor3=col or petrol
    o.BackgroundTransparency=col and 0 or 1
    if r then
        local q=Instance.new("UICorner") q.CornerRadius=UDim.new(0,r) q.Parent=o
    end
    o.Parent=host
    return o
end
local function word(o,txt,n,col,ft)
    o.Text=txt o.TextSize=n o.Font=ft or fg o.TextColor3=col or white
    return o
end
local function label(host,nombre,v,n,col,ft,side)
    local a=word(make(host,"TextLabel",nombre),v,n,col,ft)
    if side then a.TextXAlignment=side end
    return a
end
local function stroke(o,c,a)
    local q=Instance.new("UIStroke")
    q.ApplyStrokeMode=Enum.ApplyStrokeMode.Border
    q.Color=c or edge q.Transparency=a or .32 q.Thickness=1
    q.Parent=o return q
end
local function card(host,n)
    local o=make(host,"Frame",n,petrol,13)
    o.BackgroundTransparency=.052
    stroke(o)
    return o
end
local function button(root,nombre,txt,call)
    local bt=word(make(root,"TextButton",nombre,slate,8),txt,13,white,fb)
    bt.Active=true bt.AutoButtonColor=true
    bt.Activated:Connect(function()call()end)
    return bt
end
local function activo(o,a,col)
    o.BackgroundColor3=a and col or slate
    o.TextColor3=a and black or white
end
function Panel.new(gui,call,tones)
    local self=setmetatable({items={},shades={},setting={},play={},mark={}},Panel)
    local all=make(gui,"Frame","Banco de golpes")
    all.Size=sc(1,1) all.Visible=false self.all=all
    self.show=button(all,"Menu","Menú",function()call("hide")end)
    local root=make(all,"Frame","Controles")
    root.Size=sc(1,1) self.root=root
    local top=make(root,"Frame","Cabecera")
    self.top=top
    for i=1,3 do
        local q=make(top,"Frame","Marca",white,2)
        q.Rotation=24 self.mark[i]=q
    end
    self.title=label(top,"Titulo","GOLPES",19,white,fb,Enum.TextXAlignment.Left)
    self.readout=label(top,"Avance","",12,muted,fg,Enum.TextXAlignment.Left)
    self.combo=button(top,"MiAura","Mi aura",function()call("combinar")end)
    stroke(self.combo)
    self.back=button(top,"Auras","Auras",function()call("back")end)
    self.hide=button(top,"Ocultar","Ocultar",function()call("hide")end)
    local stack=card(root,"Secuencias")
    self.stack=stack
    self.head=label(stack,"Texto","SECUENCIAS",11,muted,fb,Enum.TextXAlignment.Left)
    self.count=label(stack,"Indice","",12,white,ff,Enum.TextXAlignment.Right)
    for i,name in names do
        self.items[i]=button(stack,"Golpe"..i,name,function()call("index",i)end)
    end
    local colors=make(stack,"Frame","Paleta")
    self.colors=colors
    for i,c in tones do
        local q=button(colors,"Tono"..i,"",function()call("color",i)end)
        local s=make(q,"Frame","Muestra",c,32)
        local b=stroke(s,white,.03)
        self.shades[i]={btn=q,dot=s,edge=b}
    end
    local conf=make(root,"Frame","Ajustes")
    self.conf=conf
    for i,type in {"quality","camera","power","aura","ink","day"} do
        local q=button(conf,type,"",function()call(type)end)
        stroke(q) self.setting[i]=q
    end
    local dock=card(root,"Transporte")
    self.dock=dock
    self.track=make(dock,"Frame","Pista",edge,3)
    self.tick=make(self.track,"Frame","Contacto",white,1)
    self.life=make(self.track,"Frame","Tiempo",white,3)
    self.time=label(dock,"Tiempo","",15,white,ff)
    for i,type in {"restart","speed","pause","frame","contact","series"} do
        self.play[i]=button(dock,type,"",function()call(type)end)
    end
    return self
end
function Panel:distribuir(m)
    local vp=self.all.AbsoluteSize
    if vp.X<16 or vp.Y<16 then vp=workspace.CurrentCamera.ViewportSize end
    self.size=vp
    local w,h=vp.X,vp.Y
    local alto=h>w*.91 or w<533
    local chico=h<530 or w<860
    local g=chico and 8 or 17
    local hueco=chico and 4 or 6
    local header=chico and 32 or 39
    local minim=h<350 and not alto
    self.root.Visible=not m.oculto self.show.Visible=m.oculto
    put(self.show,w-g-67,g,67,32)
    put(self.top,g,g,w-2*g,header)
    local wh=chico and 68 or 96
    local topW=w-2*g
    put(self.hide,topW-wh,0,wh,header)
    put(self.back,topW-2*wh-hueco,0,wh,header)
    self.hide.TextSize=chico and 12 or 14 self.back.TextSize=self.hide.TextSize
    for i,e in self.mark do
        local b=chico and 4 or 6
        local height=header*.61
        put(e,4+(i-1)*(b+3),.5*(header-height)+(i-2)*2,b,height-2*math.abs(i-2))
    end
    local libre=topW-3*wh-2*hueco
    put(self.combo,libre,0,wh,header)
    self.combo.TextSize=self.back.TextSize
    self.title.Visible=libre>=106
    local ll=chico and 34 or 43
    self.title.TextSize=chico and 15 or 19
    put(self.title,ll,0,94,header)
    local corr=chico and 111 or 144
    self.readout.Visible=libre-corr>115
    put(self.readout,corr,1,max(8,libre-corr-5),header)
    self.readout.TextSize=chico and 11 or 13
    local anch=min(w-2*g,chico and 625 or 733)
    local dh=chico and 49 or 62
    if minim then dh=41 end
    local dy=h-g-dh
    put(self.dock,(w-anch)/2,dy,anch,dh)
    local gap=chico and 5 or 8
    local cd=dh-2*gap
    self.time.Visible=anch>=482
    local timer=self.time.Visible and (chico and 58 or 92) or 0
    put(self.time,gap,gap,timer,cd)
    self.time.TextSize=chico and 13 or 16
    local co=(anch-2*gap-timer-hueco*5)/6
    self.co=co
    for j,bt in self.play do
        put(bt,gap+timer+(j-1)*(co+hueco),gap,co,cd)
        bt.TextSize=co<58 and 10 or co<78 and 11 or chico and 12 or 14
    end
    put(self.track,7,-5,anch-14,3)
    local fin=dy-9
    local inicio=header+2*g
    self.L=0 self.R=0 self.topH=inicio self.bottomH=h-fin
    local cols=alto and 3 or 2
    local rows=12/cols
    local sw=alto and min(w-2*g,468) or chico and 172 or 222
    local board=alto and min(max(124,h*.239),203) or min(fin-inicio,chico and 314 or 374)
    local sx=alto and (w-sw)/2 or g
    local sy=alto and (fin-board-g) or inicio+(fin-inicio-board)*.5
    local margin=chico and 6 or 10
    local head=(board>=246 or (not alto and board>=213)) and (chico and 23 or 32) or 0
    local palate=chico and (minim and 25 or 32) or 37
    put(self.stack,sx,sy,sw,board)
    self.head.Visible=head>0 self.count.Visible=head>0
    put(self.head,margin+3,margin,sw-60,head)
    put(self.count,sw-69,margin,58,head)
    local hRow=(board-2*margin-head-palate-rows*hueco)/rows
    local bw=(sw-2*margin-(cols-1)*hueco)/cols
    for i,b in self.items do
        put(b,margin+((i-1)%cols)*(bw+hueco),margin+head+f((i-1)/cols)*(hRow+hueco),bw,hRow)
        b.TextSize=hRow<23 and 11 or chico and 12 or 14
    end
    put(self.colors,margin,board-margin-palate,sw-2*margin,palate)
    local span=(sw-2*margin)/6
    for i,b in self.shades do
        put(b.btn,(i-1)*span,0,span,palate)
        b.btn.BackgroundTransparency=1
        local dot=min(span-8,palate-10,23)
        put(b.dot,(span-dot)/2,(palate-dot)/2,dot,dot)
    end
    local tallThin=alto and w<477
    local nb=alto and (tallThin and 3 or 6) or 1
    local nh=6/nb
    local toolW=alto and (sw-(nb-1)*hueco)/nb or (chico and 91 or 117)
    local total=fin-inicio
    local bH=alto and (h<523 and 25 or 33) or min(chico and 34 or 42,(total-5*hueco)/6)
    local toolH=(bH+hueco)*nh-hueco
    local x=alto and sx or w-g-toolW
    local y=alto and sy-toolH-hueco or inicio+(total-toolH)*.5
    put(self.conf,x,y,alto and sw or toolW,toolH)
    for i,b in self.setting do
        put(b,((i-1)%nb)*(toolW+hueco),f((i-1)/nb)*(bH+hueco),toolW,bH)
        b.TextSize=toolW<79 and 10 or chico and 12 or 13
    end
    if alto then self.bottomH=h-y+g else self.L=sw+g+7 self.R=toolW+g+7 end
    self.alto=alto
    if m.oculto then self.topH=0 self.bottomH=0 self.L=0 self.R=0 end
end
function Panel:refresh(m)
    if self.size~=self.all.AbsoluteSize or self.oldHide~=m.oculto then
        self:distribuir(m) self.oldHide=m.oculto
    end
    local col=m.tones[m.tono]
    local name=m.s:info()
    local state=table.concat({name,m.tono,tostring(m.manual),m.id,m.vista,m.fuerza,tostring(m.tinta),tostring(m.pausa),m.ritmo,tostring(m.serie),tostring(m.dia),tostring(m.aura),tostring(m.miAura),m.s.pedido,tostring(self.co)},":")
    if self.dirty~=state then
        self.dirty=state
        activo(self.combo,m.miAura,m.m.accent)
        self.combo.Text=m.miAura and "Mi aura +" or "Mi aura"
        self.back.BackgroundColor3=col self.back.TextColor3=black
        for i,q in self.mark do q.BackgroundColor3=i==3 and white or i==1 and col:Lerp(slate,.39) or col end
        self.readout.Text=m.s.cargando and name or m.s.sinRecursos and "HD · Revisá Código" or m.mostrarHD and (m.s.completo and "39/39 · 1024" or "HD · 3/3 hojas") or m.manual and "Color fijo" or "Color por golpe"
        self.count.Text=string.format("%02d/12",m.id) self.count.TextColor3=col
        for i,b in self.items do activo(b,m.id==i,col) end
        for i,s in self.shades do s.edge.Enabled=i==m.tono s.edge.Thickness=2 end
        local calidad=m.s.cargando and "HD…" or m.s.sinRecursos and "HD !" or "HD"
        local tool={calidad,({"3/4","Costado","Atrás","Arriba"})[m.vista],"Fuerza "..m.fuerza,m.aura and "Llama +" or "Llama",m.tinta and "B/N sí" or "B/N",m.dia and "Día" or "Noche"}
        local yes={m.mostrarHD==true,m.vista~=1,m.fuerza==3,m.aura,m.tinta,m.dia}
        for j,b in self.setting do b.Text=tool[j] activo(b,yes[j],col) end
        local mini=self.co<58
        local plays={mini and "Otra" or "Repetir",({"1x","0.35x","0.15x"})[m.ritmo],m.pausa and (mini and "Play" or "Seguir") or "Pausa","+1 f",mini and "Golpe" or "Impacto",mini and "Auto" or "Serie"}
        for j,b in self.play do
            b.Text=plays[j]
            activo(b,(j==3 and m.pausa) or (j==6 and m.serie) or (j==2 and m.ritmo~=1),col)
        end
        self.life.BackgroundColor3=col
        self.tick.Size=px(3,9) self.tick.Position=UDim2.new(.4/m.duracion,-1,0,-3)
    end
    if not m.oculto or m.pausa then
        local frame=f(m.t*60+.5)
        if self.wrote~=frame then
            self.wrote=frame
            self.life.Size=sc(clamp(m.t/m.duracion,0,1),1)
            self.time.Text=string.format("%03d f",frame)
        end
    end
end
return Panel
