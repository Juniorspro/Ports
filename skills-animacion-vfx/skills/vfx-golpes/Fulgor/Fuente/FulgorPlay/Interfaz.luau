-- Interfaz adaptable del banco. Todos los controles de toque son botones reales.
local K=require(script.Parent:WaitForChild("Catalogo"))
local UI={}
UI.__index=UI
local rgb=Color3.fromRGB
local px=UDim2.fromOffset
local panel=rgb(12,17,30)
local plate=rgb(26,34,53)
local edge=rgb(55,68,92)
local muted=rgb(168,184,206)
local white=rgb(242,248,255)
local night=rgb(7,14,29)
local heavy=Enum.Font.GothamBold
local medium=Enum.Font.GothamMedium
local align=Enum.TextXAlignment
local function rect(o,x,y,w,h)
    o.Position=px(math.floor(x+.5),math.floor(y+.5))
    o.Size=px(math.floor(w+.5),math.floor(h+.5))
    return o
end
local function round(o,k)
    local c=Instance.new("UICorner")
    c.CornerRadius=UDim.new(0,k);c.Parent=o
end
local function outline(o,c,opacity)
    local s=Instance.new("UIStroke")
    s.ApplyStrokeMode=Enum.ApplyStrokeMode.Border
    s.Thickness=1;s.Color=c;s.Transparency=opacity or 0
    s.Parent=o
    return s
end
local function elem(cls,parent,name,color,r)
    local f=Instance.new(cls)
    f.Name=name;f.BorderSizePixel=0
    f.BackgroundColor3=color or night
    f.BackgroundTransparency=color and 0 or 1
    f.Parent=parent
    if r then round(f,r) end
    return f
end
local function box(parent,name,color,r)
    return elem("Frame",parent,name,color,r)
end
local function card(parent,name)
    local o=box(parent,name,panel,14)
    o.BackgroundTransparency=.045
    outline(o,edge,.19)
    o.Active=true
    return o
end
local function text(o,size,title,c,font,side)
    o.Font=font or heavy;o.TextSize=size;o.TextColor3=c or white
    o.Text=title;o.TextWrapped=false;o.TextXAlignment=side or align.Center
    return o
end
local function label(parent,name,size,title,c,font,side)
    return text(elem("TextLabel",parent,name),size,title,c,font,side)
end
local function action(parent,name,title,f,bg,font)
    local b=elem("TextButton",parent,name,bg or plate,8)
    text(b,13,title,white,font)
    b.AutoButtonColor=true;b.Active=true
    b.Activated:Connect(function()f() end)
    return b
end
local function setfont(o,s) o.TextSize=math.floor(s+.5) end
function UI.new(parent,m,dispatch,dojo)
    local self=setmetatable({m=m,run=dispatch,rows={},chips={},tabs={},tools={},dots={},
        hidden=false,player=false,day=false,colors=false,collapsed=false},UI)
    local ui=Instance.new("ScreenGui")
    ui.Name="Fulgor";ui.ResetOnSpawn=false;ui.DisplayOrder=8
    ui.IgnoreGuiInset=false
    ui.ZIndexBehavior=Enum.ZIndexBehavior.Sibling
    ui.Parent=parent;self.gui=ui
    local root=box(ui,"Pantalla");root.Size=UDim2.fromScale(1,1);self.root=root
    local brand=box(root,"Firma")
    self.brand=brand;self.slashes={}
    for j=1,3 do
        local stroke=box(brand,"Sello",white,1)
        stroke.Rotation=24;self.slashes[j]=stroke
    end
    self.wordmark=label(brand,"Titulo",18,"FULGOR",white,heavy,align.Left)
    self.sub=label(brand,"Laboratorio",11,"VFX",muted,heavy,align.Left)
    if dojo then
        self.cambio=box(root,"Laboratorio")
        self.golpes=action(self.cambio,"Golpes","Golpes",function()dispatch("golpes")end,plate,heavy)
        self.viaje=action(self.cambio,"Recorrido","Girar",function()dispatch("viaje")end,plate,heavy)
        self.llama=action(self.cambio,"Llama","+ Llama",function()dispatch("pincel")end,plate,heavy)
    end
    local nota=label(root,"NotaPintura",11,"",white,heavy,Enum.TextXAlignment.Center)
    nota.BackgroundColor3=panel nota.BackgroundTransparency=.126
    nota.Visible=false
    self.nota=nota
    local bar=box(root,"Ajustes")
    self.toolsBar=bar
    for i,cmd in {"avatar","slow","day","code","hide"} do
        local b=action(bar,cmd,"",function()dispatch(cmd)end,panel)
        b.BackgroundTransparency=.08
        outline(b,edge,.31);self.tools[i]=b
    end
    self.mix=action(bar,"Mezcla","Código",function()dispatch(m.option==1 and "code" or "combine")end,panel)
    outline(self.mix,edge,.28)
    self.show=action(root,"Menu","Menú",function()dispatch("hide")end,panel)
    self.show.BackgroundTransparency=.24
    local dock=card(root,"Pruebas")
    self.dock=dock
    for i,title in K.pruebas do
        local cell=action(dock,"Prueba"..i,"",function() dispatch("option",i) end,panel)
        local key=label(cell,"Tecla",11,tostring(i),muted,heavy)
        key.BackgroundTransparency=0;key.BackgroundColor3=plate;round(key,5)
        local caption=label(cell,"Nombre",14,title,white,heavy)
        self.tabs[i]={cell=cell,key=key,name=caption}
    end
    self.replay=action(dock,"Repetir","Repetir",function()dispatch("reset")end,plate)
    self.progress=box(dock,"Tiempo",edge,1)
    self.life=box(self.progress,"Pulso",white,1)
    local rack=card(root,"Mezclador")
    self.rack=rack
    self.open=action(root,"Desplegar","Capas",function()dispatch("rack")end,panel)
    self.line=box(rack,"Linea",edge)
    self.hint=label(rack,"Titulo",10,"COMBINACIÓN",muted,heavy,align.Left)
    self.index=label(rack,"Indice",11,"01 / 08",muted,medium,align.Right)
    self.prev=action(rack,"Anterior","<",function()dispatch("look",-1)end,plate)
    self.next=action(rack,"Siguiente",">",function()dispatch("look",1)end,plate)
    self.look=action(rack,"Nombre","",function()dispatch("library")end,night)
    -- Una selección puede traer varias capas. "Sumar" sólo recolorea las que coinciden.
    local grid=card(root,"Biblioteca")
    self.grid=grid;self.tiles={};grid.ZIndex=9
    self.group=label(grid,"Cabecera",12,"AURAS",white,heavy,align.Left)
    self.quit=action(grid,"Salir","×",function()dispatch("library")end,plate)
    self.replace=action(grid,"Cambiar","Cambiar",function()dispatch("method",1)end,plate)
    self.merge=action(grid,"Sumar","+ Sumar",function()dispatch("method",2)end,plate)
    for j=1,#K.looks do
        local i=j
        local tone=1
        for _,n in {7,8,9,1,5,6,2,4,3} do
            if K.looks[i].tonos[n]>0 then tone=K.looks[i].tonos[n];break end
        end
        local key=action(grid,"Elegir"..i,K.looks[i].nombre,function()dispatch("recipe",i)end,plate)
        key.TextColor3=m.sets[tone]:GetAttribute("Acento")
        self.tiles[j]={button=key,id=i}
    end
    self.close=action(rack,"Plegar","–",function()dispatch("rack")end,plate)
    self.count=label(rack,"Cuenta",11,"CAPAS",white,heavy,align.Left)
    self.page=action(rack,"Pagina","1/2  >",function()dispatch("page")end,plate)
    self.all=action(rack,"Todas","Todas",function()dispatch("all")end,plate)
    self.note=label(rack,"Ayuda",11,"Tocá el nombre para sumar auras",muted,medium)
    for i,name in K.capas do
        local cell=box(rack,"Capa"..i)
        local sw=action(cell,"Activar","",function()dispatch("layer",i)end,plate)
        local dot=box(sw,"Piloto",white,4)
        local title=label(sw,"Nombre",13,name,white,medium,align.Left)
        local iso=action(cell,"Solo","Solo",function()dispatch("solo",i)end,plate,medium)
        local chip=action(cell,"Color","",function()dispatch("palette",i)end,plate)
        local color=box(chip,"Muestra",white,12)
        self.rows[i]={cell=cell,sw=sw,title=title,dot=dot,iso=iso,chip=chip,color=color}
    end
    local picker=card(root,"Paleta")
    self.picker=picker
    picker.ZIndex=6
    self.which=label(picker,"Capa",13,"Color",white,heavy,align.Left)
    self.cancel=action(picker,"Cerrar","X",function()dispatch("palette",false)end,plate)
    for i,title in K.tonos do
        local color=m.sets[i]:GetAttribute("Acento")
        local b=action(picker,"Tono"..i,"",function()dispatch("tint",i)end,plate)
        local painted=box(b,"Color",color,6)
        local txt=label(b,"Nombre",12,title,white,medium)
        self.chips[i]={b=b,color=painted,txt=txt}
    end
    local win=card(root,"Codigo")
    self.code=win
    win.ZIndex=10
    rect(label(win,"Titulo",15,"Código de aura",white,heavy,align.Left),15,9,183,30)
    rect(action(win,"Cerrar","X",function()dispatch("code")end,plate),228,10,29,28)
    local entry=elem("TextBox",win,"Numero",plate,8)
    text(entry,19,"402000200",white,heavy)
    entry.ClearTextOnFocus=false
    entry.PlaceholderText="000000000"
    self.input=rect(entry,15,47,139,42)
    self.apply=rect(action(win,"Aplicar","Aplicar",function() dispatch("use")end,edge),161,47,96,42)
    self.help=rect(label(win,"Ayuda",12,"Modelo  ·  Auras > Mezcla",muted,medium,align.Left),15,93,247,31)
    local bloom=game:GetService("Lighting"):FindFirstChild("Resplandor · Fulgor")
    local valores={{"Suave",.257,21,1.22},{"Fuerte",.48,28,.96},{"Apagado",0,15,1.5}}
    local lista={}
    local function iluminar(k)
        if not bloom then return end
        local v=valores[k]
        bloom.Intensity=v[2] bloom.Size=v[3] bloom.Threshold=v[4] bloom.Enabled=k~=3
        for i,b in lista do
            b.BackgroundColor3=i==k and Color3.fromRGB(93,231,213) or plate
            b.TextColor3=i==k and night or white
        end
    end
    if bloom then
        rect(label(win,"AjustarBloom",11,"Bloom",muted,heavy,align.Left),15,145,45,36)
        for i,v in valores do
            local b=rect(action(win,"Bloom"..i,v[1],function() iluminar(i) end,plate,heavy),55+(i-1)*69,147,64,33)
            b.TextSize=11 lista[i]=b
        end
        iluminar(1)
    end
    self.estadoVfx=rect(label(win,"Recursos",11,"",muted,medium,align.Left),15,122,246,24)
    return self
end
function UI:layout(state,w,h)
    local m=self.m
    self.w=w;self.h=h
    local hidden=state.hidden
    local small=h<534 or w<810
    local tiny=w<557
    local portrait=h>=w*.98 or (w<504 and h>w*.73)
    local showRack=m.option==1 and not state.collapsed and not hidden
    local opening=m.option==1 and state.collapsed and not hidden
    self.open.Visible=opening
    self.rack.Visible=showRack;self.show.Visible=hidden
    self.brand.Visible=not hidden;self.dock.Visible=not hidden
    self.toolsBar.Visible=not hidden
    self.picker.Visible=showRack and state.palette~=false
    self.left=0;self.right=0;self.bottom=0
    local inset=game:GetService("GuiService"):GetGuiInset()
    self.inset=inset
    self.tall=portrait
    local gap=small and 8 or 18
    local top=small and 31 or 38
    local big=not small
    rect(self.brand,gap+4,gap,168,top)
    local narrow=not portrait and h<356
    local showName=w>=549 and not portrait
    for i,b in self.slashes do
        local z=small and 4 or 6
        local y=small and 17 or 22
        rect(b,(i-1)*(z+3),(top-y)*.5+2*(i-2),z,y-2*math.abs(i-2))
    end
    self.wordmark.Visible=showName
    rect(self.wordmark,small and 34 or 42,0,105,top)
    setfont(self.wordmark,small and 15 or 20)
    self.sub.Visible=w>710
    rect(self.sub,small and 109 or 137,1,38,top)
    local sizes=tiny and {67,43,52,47,46} or small and {83,64,63,56,67} or {111,87,87,77,86}
    if portrait and w<350 then sizes={60,39,43,39,38} end
    local inner=tiny and 4 or small and 6 or 8
    local total=0
    for i,b in self.tools do
        rect(b,total,0,sizes[i],top)
        setfont(b,tiny and 11 or small and 12 or 13)
        total+=sizes[i]+inner
    end
    rect(self.toolsBar,w-gap-total+inner,gap,total-inner,top)
    if tiny and w<total+48 then self.brand.Visible=false end
    if portrait then
        local extra=tiny and 54 or 72
        if w<total+extra+49 then self.brand.Visible=false end
        setfont(self.mix,tiny and 11 or 12)
        rect(self.mix,-extra-inner,0,extra,top)
    else
        local width=small and 83 or 110
        local height=small and 34 or 40
        local margin=small and 7 or 10
        if h<295 then height=28;margin=4 end
        for i,b in self.tools do
            rect(b,0,(i-1)*(height+margin),width,height)
        end
        if h<300 then height=math.max(23,math.floor((h-87)/6));margin=4
            for i,b in self.tools do rect(b,0,(i-1)*(height+margin),width,height) end
        end
        local extent=height*6+5*margin
        rect(self.mix,0,5*(height+margin),width,height)
        setfont(self.mix,small and 12 or 13)
        rect(self.toolsBar,w-gap-width,math.max(gap,(h-extent-(small and 51 or 70))*.5),width,extent)
        if not hidden then self.right=gap+width+6 end
        if narrow then self.brand.Visible=false end
    end
    if self.cambio then
        self.cambio.Visible=not hidden and not state.library and not state.codeBox
        self.llama.Visible=(m.option==1 or m.pin)
        self.viaje.Visible=not state.avatar and m.option==1
        local nb=self.viaje.Visible and 3 or (self.llama.Visible and 2 or 1)
        local bw=small and 73 or 92
        local barY=gap
        local reserve=portrait and 0 or small and 87 or 117
        if portrait then barY=top+gap+6 end
        local totalBar=w-2*gap-reserve
        bw=math.min(bw,math.floor((totalBar-6*(nb-1))/nb))
        local totalLen=bw*nb+(nb-1)*6
        local barX=math.min(w-gap-reserve-totalLen,math.max(w*.5-.5*totalLen,not portrait and self.brand.Visible and (small and 155 or 194) or gap))
        rect(self.cambio,barX,barY,totalLen,top)
        rect(self.viaje,2*bw+12,0,bw,top)
        setfont(self.viaje,small and 12 or 14)
        rect(self.golpes,0,0,bw,top) rect(self.llama,bw+6,0,bw,top)
        setfont(self.golpes,small and 12 or 14) setfont(self.llama,small and 12 or 14)
    end
    self.code.Visible=state.codeBox and not hidden
    self.grid.Visible=state.library==true and not hidden and m.option==1
    if self.grid.Visible then
        local gw=math.min(507,w-gap*2)
        local nc=gw<390 and 2 or 4
        local nr=math.ceil(#self.tiles/nc)
        local spacing=h<388 and 4 or 6
        local dh=math.min(47,math.floor((h-2*gap-57)/nr))
        local gw0=math.floor((gw-20+spacing)/nc)
        local gh=nr*dh+55
        rect(self.grid,math.floor((w-gw)*.5),math.floor((h-gh)*.5),gw,gh)
        rect(self.group,12,9,gw-211,30)
        self.group.Text=gw>329 and "BIBLIOTECA" or "AURAS"
        setfont(self.group,gw<285 and 9 or 12)
        rect(self.replace,gw-207,9,78,30)
        rect(self.merge,gw-124,9,76,30)
        rect(self.quit,gw-43,9,33,30)
        setfont(self.quit,19)
        for j,item in self.tiles do
            local a=j-1
            rect(item.button,10+(a%nc)*gw0,47+math.floor(a/nc)*dh,gw0-spacing,dh-spacing)
            setfont(item.button,gw0<104 and 11 or 13)
        end
    end
    rect(self.code,(w-272)/2,(h-193)/2,272,193)
    rect(self.show,w-66-gap,gap,66,31)
    rect(self.open,gap,top+gap+9,small and 127 or 153,small and 32 or 39)
    local keys=(w>720 and not state.avatar)
    local bottomH=small and 47 or 61
    local dockW=math.min(w-gap*2,keys and (small and 640 or 746) or 552)
    local extra=state.avatar and (w<=799 and h<580) and 44 or 0
    if state.avatar and portrait then extra=math.min(105,h*.15) end
    if state.avatar and showRack then extra=0 end
    local by=h-gap-bottomH-extra
    local replay=tiny and 52 or small and 81 or 111
    local inset=small and 5 or 8
    local space=small and 2 or 4
    local rest=dockW-2*inset-5*space-replay
    local cw=rest/5
    rect(self.dock,(w-dockW)*.5,by,dockW,bottomH)
    local rowH=bottomH-2*inset
    for i,b in self.tabs do
        local x=inset+(i-1)*(cw+space)
        local bw=cw
        rect(b.cell,x,inset,bw,rowH)
        b.key.Visible=keys
        local labelBase=keys and 24 or 0
        local size=keys and 20 or 16
        rect(b.key,7,(rowH-size)*.5,size,size)
        rect(b.name,labelBase,0,bw-labelBase,rowH)
        setfont(b.name,tiny and (w<370 and 10 or 11) or small and 12 or 14)
    end
    rect(self.replay,dockW-inset-replay,inset,replay,rowH)
    setfont(self.replay,tiny and 10 or small and 12 or 14)
    rect(self.progress,14,-4,dockW-28,2)
    self.progress.Visible=m.option~=1
    self.bottom=hidden and 0 or (h-by)+6
    local rw,rx,ry,rh,ph,heading,ey,cols,sub,cap
    local paged=portrait or h<578
    if portrait then
        local baseHeight=math.min(219,math.max(164,h*.268))
        rw=math.min(w-2*gap,458)
        rx=(w-rw)*.5
        rh=math.floor(baseHeight)
        ry=by-rh-8
        ph=math.floor((rh-55)/3)
        heading=48
        ey=45
        cols=2
        sub=false
        cap=9
        if showRack then self.bottom=h-ry+8 end
    else
        local before=narrow and 0 or top+gap
        local available=by-before-14
        local compact=available<327
        local tight=available<268
        local mainH=tight and 72 or compact and 86 or 107
        sub=not compact
        cap=compact and 8 or 12
        local foot=sub and 30 or 6
        local rows=paged and 6 or 9
        ph=math.floor(math.clamp((available-mainH-foot)/rows,19,43))
        rw=small and 182 or 222
        rh=mainH+rows*ph+foot
        ry=math.floor((before+by-rh)*.5)
        rx=gap
        heading=mainH
        ey=tight and 4 or compact and 8 or 29
        cols=1
        if showRack then self.left=rx+rw+10 end
    end
    rect(self.rack,rx,ry,rw,rh)
    self.hint.Visible=sub;self.index.Visible=sub
    rect(self.hint,cap,5,116,22)
    rect(self.index,rw-96,5,83,22)
    local arrow=portrait and 29 or sub and 32 or 28
    local side=portrait and math.floor(rw*.51) or rw-2*cap
    local y=portrait and 8 or ey
    rect(self.prev,cap,y,arrow,arrow)
    rect(self.next,cap+side-arrow,y,arrow,arrow)
    rect(self.look,cap+arrow+2,y,side-2*arrow-4,arrow)
    setfont(self.look,portrait and (rw<351 and 13 or 15) or sub and 17 or 15)
    self.line.Visible=not portrait
    rect(self.line,cap,ey+arrow+6,rw-2*cap,1)
    self.count.Visible=not paged
    local s=portrait and y or heading-32
    local a=portrait and 27 or 24
    rect(self.count,cap,s,89,a)
    rect(self.close,rw-cap-a,s,a,a)
    setfont(self.close,15)
    local allW=portrait and math.min(67,math.floor(rw*.17)) or small and 54 or 65
    local pageX=portrait and (cap+side+6) or cap
    self.page.Visible=paged
    rect(self.page,pageX,s,rw-cap-a-allW-9-pageX,a)
    setfont(self.page,portrait and 11 or 12)
    rect(self.all,rw-cap-a-allW-4,s,allW,a)
    setfont(self.all,11)
    local colW=(rw-2*cap-(cols-1)*6)/cols
    for i,b in self.rows do
        -- Las tres capas de firma aparecen primero. En compacto P cambia de banco.
        local order=not paged and {3,4,5,6,7,8,0,1,2} or state.more and {0,1,2,3,4,5} or {3,false,4,5,false,false,0,1,2}
        local j=order[i]
        b.show=type(j)=="number"
        if not b.show then continue end
        local row=math.floor(j/cols)
        local py=heading+row*ph
        local hh=ph-(ph>=33 and 4 or 2)
        rect(b.cell,cap+(j%cols)*(colW+6),py,colW,hh)
        local swatch=math.min(hh,37)
        local single=colW<153 and 33 or small and 38 or 46
        local remain=colW-swatch-single-6
        rect(b.sw,0,0,remain,hh)
        rect(b.dot,7,(hh-8)*.5,8,8)
        rect(b.title,20,0,remain-20,hh)
        setfont(b.title,remain<79 and 10 or small and 12 or 14)
        rect(b.iso,remain+3,0,single,hh)
        setfont(b.iso,small and 11 or 12)
        rect(b.chip,colW-swatch,0,swatch,hh)
        local d=math.min(18,swatch-9)
        rect(b.color,(swatch-d)*.5,(hh-d)*.5,d,d)
    end
    self.note.Visible=sub
    rect(self.note,cap,rh-31,rw-2*cap,25)
    local pw=math.min(227,w-2*gap)
    local py=portrait and math.max(top+gap,ry-166) or math.clamp(ry+math.floor((rh-153)*.5),gap,h-157)
    rect(self.picker,portrait and (w-pw)*.5 or rx+rw+9,py,pw,154)
    rect(self.which,13,5,pw-57,30)
    rect(self.cancel,pw-35,7,26,25)
    local sw=(pw-28)/3
    for i,e in self.chips do
        local j=i-1
        rect(e.b,9+j%3*(sw+5),38+math.floor(j/3)*55,sw,50)
        rect(e.color,6,6,sw-12,17)
        rect(e.txt,0,24,sw,23)
    end
end
function UI:refresh(state)
    local m=self.m
    local v=self.root.AbsoluteSize
    if v.X<4 or v.Y<4 then v=workspace.CurrentCamera.ViewportSize end
    local w,h=math.max(276,v.X),math.max(235,v.Y)
    self:layout(state,w,h)
    local accent=m.accent
    if self.cambio then
        self.viaje.Text=({"Girar","Correr","Parar"})[(state.recorrido or 0)+1]
        self.viaje.TextColor3=(state.recorrido or 0)>0 and accent or white
        self.golpes.BackgroundColor3=accent self.golpes.TextColor3=night
        self.llama.BackgroundColor3=state.pincel and accent or plate
        self.llama.TextColor3=state.pincel and night or white
        self.llama.Text=state.pincel and "− Llama" or "+ Llama"
    end
    local tiny=w<557
    local compact=w<810 or h<534
    local count=m:count()
    for i,s in self.slashes do s.BackgroundColor3=i==3 and white or i==1 and accent:Lerp(plate,.42) or accent end
    self.look.Text=(m.custom and "Mezcla" or K.looks[m.look].nombre).."  +"
    if #self.look.Text>10 and (compact or self.tall) then setfont(self.look,12) end
    self.replace.BackgroundColor3=state.add and plate or accent
    self.merge.BackgroundColor3=state.add and accent or plate
    self.replace.TextColor3=state.add and white or night
    self.merge.TextColor3=state.add and night or white
    for _,v in self.tiles do v.button.BackgroundColor3=(not m.custom and m.look==v.id) and edge or plate end
    self.look.TextColor3=accent
    self.index.Text=m.custom and "LIBRE" or string.format("%02d / %02d",m.look,#K.looks)
    self.count.Text="CAPAS   "..count.."/"..#K.capas
    self.all.Text=count==#K.capas and "Apagar" or "Todas"
    self.page.Text=(self.tall and "" or count.."/9   ")..(state.more and "<  2/2" or "1/2  >")
    self.page.TextColor3=accent
    self.open.Text="Capas    "..count.."/"..#K.capas
    self.open.TextColor3=accent
    self.life.BackgroundColor3=accent
    self.mix.Text=m.option==1 and "Código" or (m.pin and "Con aura" or "Sin aura")
    self.mix.BackgroundColor3=(state.codeBox or (m.option>1 and m.pin)) and accent or panel
    self.mix.TextColor3=(state.codeBox or (m.option>1 and m.pin)) and night or accent
    self.input.TextColor3=accent
    self.apply.BackgroundColor3=accent;self.apply.TextColor3=night
    self.replay.Text=m.option==1 and (compact and "Invocar" or "R   Invocar") or (compact and "Repetir" or "R   Repetir")
    self.replay.TextColor3=accent
    local controls={
        state.avatar and "Ver R6" or "Mi avatar",
        m.speed<1 and "0.35x" or (compact and "1x" or "Vel. 1x"),
        state.day and "Día" or "Noche",
        "HD",
        tiny and "HUD" or "Ocultar"
    }
    local highlighted={state.avatar,m.speed<1,state.day,m.low,false}
    for i,b in self.tools do
        b.Text=controls[i]
        b.TextColor3=highlighted[i] and night or white
        b.BackgroundColor3=highlighted[i] and accent or panel
    end
    for i,b in self.tabs do
        local active=m.option==i
        b.cell.BackgroundColor3=active and accent or panel
        b.name.TextColor3=active and night or muted
        b.key.TextColor3=active and accent or muted
        b.key.BackgroundColor3=active and night or plate
    end
    for i,r in self.rows do
        local b=m.layers[i]
        r.cell.Visible=b~=nil and r.show
        if b then
            local color=m.sets[b.pal]:GetAttribute("Acento")
            r.dot.BackgroundColor3=b.on and color or edge
            r.title.TextColor3=b.on and white or muted
            r.sw.BackgroundColor3=b.on and plate:Lerp(color,.115) or night
            r.iso.BackgroundColor3=count==1 and b.on and color or plate
            r.iso.TextColor3=count==1 and b.on and night or muted
            r.iso.Text=count==1 and b.on and "Volver" or "Solo"
            if r.iso.Text=="Volver" then r.iso.TextSize=10 end
            r.color.BackgroundColor3=color
            r.chip.BackgroundColor3=state.palette==i and white or plate
        end
    end
    if state.palette then
        self.which.Text="Color · "..K.capas[state.palette]
        for i,b in self.chips do
            if i==m.layers[state.palette].pal then b.b.BackgroundColor3=edge else b.b.BackgroundColor3=plate end
        end
    end
end
function UI:step(state)
    local pintor=self.m.tintas
    local nivel,numero=0,0
    if pintor then nivel,numero=pintor.progreso() end
    local texto=nivel==2 and "COMBINACIÓN" or nivel<0 and "REVISAR HD" or ("TINTAS  "..numero.."/7")
    local sello=nivel==2 and "HD" or nivel<0 and "HD !" or "HD…"
    local motivo,subidas=nil,0
    if pintor and pintor.reporte then motivo,subidas=pintor.reporte() end
    local aviso=motivo=="permiso" and "Activá Mesh / Image APIs"
        or motivo=="memoria" and "Memoria insuficiente. Usá los PNG"
        or motivo=="png" and "Revisá los ID y permisos de los PNG"
        or motivo=="datos" and "Faltan datos de las auras"
        or "Revisá Mesh / Image APIs"
    if state.codeBox then
        local modo=nivel==2 and (subidas==7 and "HD · 7/7 pares de PNG" or "HD · 7/7 hojas a 1024 px")
            or nivel<0 and (numero.."/7 · "..aviso) or ("Preparando HD · "..numero.."/7")
        if self.estadoVfx.Text~=modo then self.estadoVfx.Text=modo end
    end
    local nota=self.nota
    if nivel~=2 and not state.hidden and not state.library and not state.codeBox then
        nota.Visible=true
        nota.Text=nivel<0 and aviso or ("Preparando HD   "..numero.." / 7")
        nota.Position=UDim2.new(.5,-122,0,self.tall and 84 or 53)
        nota.Size=UDim2.fromOffset(244,24)
    elseif nota.Visible then nota.Visible=false end
    if self.hint.Text~=texto then self.hint.Text=texto end
    if self.sub.Text~=sello then self.sub.Text=sello end
    do
        local boton=self.tools[4]
        local disponible=nivel==1 and (tostring(numero).."/7") or
            sello
        if boton.Text~=disponible then boton.Text=disponible end
    end
    local v=self.root.AbsoluteSize
    if v.X>=277 and v.Y>=235 and (v.X~=self.w or v.Y~=self.h) then self:refresh(state) end
    if self.progress.Visible then self.life.Size=UDim2.fromScale(self.m.linear,1) end
end
function UI:blocks(point)
    local v=self.root.AbsolutePosition
    local inset=self.inset or Vector2.zero
    local x,y=point.X-math.max(v.X,inset.X),point.Y-math.max(v.Y,inset.Y)
    for _,obj in {self.dock,self.toolsBar,self.show,self.picker,self.rack,self.open,self.code,self.grid,self.cambio} do
        if obj.Visible then
            local a,b=obj.AbsolutePosition-v,obj.AbsoluteSize
            if x>=a.X and x<=a.X+b.X and y>=a.Y and y<=a.Y+b.Y then return true end
        end
    end
    return false
end
return UI
