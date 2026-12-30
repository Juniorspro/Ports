# 24 · Llevarlo a Roblox Studio

**Qué está probado y qué no.** La conversión de poses se comprobó con números: la pose de reposo exporta en cero y al rearmar las piezas desde el archivo la diferencia es menor a 0,001 studs. **No se abrió en Roblox
Studio** (acá no hay). Los pasos de menú y el código de abajo son conocimiento general y de la documentación: probalos en un lugar de prueba.

## Tiempo de poses

Por defecto se escribe una clave por dibujo con estilo constante. En un vuelo con `@ trayecto` se añaden posiciones a mitad de dibujo. `@ chop 2 3` retiene algunas poses. `--fluido` solicita interpolación lineal con protección alrededor de los cortes de cuerpo. Los contactos y los dos lados de un corte se conservan con `--paso`.

La secuencia se mide desde la primera clave hasta la última. Usá `--cerrar` si querés incluir la duración completa del último dibujo. En el caso P000 la exportación cerrada dura 284/30 s antes de sumar las ocho exposiciones extra de montaje. Para sincronizar con el MP4 consultá `estudios/P000/montaje.csv`. Las pausas editoriales pertenecen a la película.

## Exportar

```
python scripts/a_roblox.py ejercicios/03-pina-con-anticipacion.txt A pina_A.rbxmx
python scripts/a_roblox.py ejercicios/03-pina-con-anticipacion.txt R pina_R.rbxmx
python scripts/a_roblox.py ejercicios/01-respirar.txt A respirar.rbxmx --loop --paso 3
```

- Un archivo por personaje. `desde hasta` al final exporta un tramo. `--paso 2` muestrea cada dos dibujos y respeta los anclajes indicados arriba.
- Viajan rotación **y posición** de las seis piezas: los antebrazos separados se conservan.
- **No** viajan: estirones, smears, efectos, cámara, sonido ni la bufanda.
- El `HumanoidRootPart` queda quieto donde arrancó el muñeco. Si el personaje avanza 5 studs en la animación, el torso se va 5 studs del `HumanoidRootPart` y al terminar **vuelve de golpe**. Para el juego, animá en el lugar y mové
  el personaje con código, o usalo sólo en escenas con el rig anclado.

## Importar

1. Poné un rig **R6** (Avatar → Rig Builder → R6).
2. Arrastrá el `.rbxmx` a la ventana de Studio: aparece un `KeyframeSequence`.
3. Abrí el **Animation Editor**, elegí el rig y cargá la secuencia. Según la versión, el menú «⋯» ofrece *Load* o *Import*; el editor guarda sus animaciones como `KeyframeSequence` en `ServerStorage`, así que ahí es donde mejor queda.
4. Revisá la pose de reposo. Si algo está girado 90° o corrido, el rig tiene otros `C0`/`C1`: compará con la lección 01.
5. *Publish to Roblox* y copiá el ID.

**Moon Animator** trabaja con el mismo tipo de poses, pero tiene su propio formato de archivo; para pasar una `KeyframeSequence` usá su opción de importar.

## Usarla en el juego

```lua
local animador = personaje:WaitForChild("Humanoid"):WaitForChild("Animator")
local animacion = Instance.new("Animation")
animacion.AnimationId = "rbxassetid://TU_ID"
local pista = animador:LoadAnimation(animacion)
pista.Priority = Enum.AnimationPriority.Action
pista:Play(.05)
```

## Marcadores: el contacto manda

En el editor agregá un *Animation Event* llamado `Golpe` en el cuadro del contacto.

```lua
pista:GetMarkerReachedSignal("Golpe"):Connect(function()
	golpear()                       -- daño, sonido, partículas y sacudón salen del mismo punto
	pista:AdjustSpeed(0)            -- hit-stop
	task.wait(4 / 30)
	pista:AdjustSpeed(1)
end)
```

El daño lo decide **el servidor**; el hit-stop, los efectos y la cámara, el cliente.

## Sacudón y destello

```lua
local function sacudon(fuerza)
	local camara, t0 = workspace.CurrentCamera, os.clock()
	local nombre = "Sacudon" .. t0
	game:GetService("RunService"):BindToRenderStep(nombre, Enum.RenderPriority.Camera.Value + 1, function()
		local e = fuerza * math.exp(-(os.clock() - t0) * 7)
		if e < .01 then game:GetService("RunService"):UnbindFromRenderStep(nombre) return end
		camara.CFrame *= CFrame.new((math.random() - .5) * e, (math.random() - .5) * e, 0)
	end)
end

local function destello(personaje, color)
	local h = Instance.new("Highlight")
	h.FillColor, h.FillTransparency, h.OutlineTransparency, h.Parent = color, 0, 1, personaje
	game:GetService("TweenService"):Create(h, TweenInfo.new(.15), { FillTransparency = 1 }):Play()
	game:GetService("Debris"):AddItem(h, .2)
end
```

## Diferencias que conviene saber

| En el video | En el juego |
|---|---|
| 30 cuadros fijos | los que dé la máquina: el juego interpola entre claves |
| Anticipación de 35 cuadros | en un ataque del jugador, **8 a 12**: si no, se siente que no responde. La larga queda para jefes, remates y cinemáticas |
| El rival siempre a la distancia justa | hay que alinearlo: al conectar, acomodá al rival con un `CFrame` relativo al atacante |
| Aguante de 30 cuadros | que se pueda cancelar con otra acción |
| Cámara de cine | sólo en remates; en el resto, sacudón y un poco de `FieldOfView` |
| Cuadros de impacto | con opción para apagarlos |

## Fuentes consultadas

- Documentación de Roblox: [editor de animaciones](https://create.roblox.com/docs/animation/editor), [eventos de animación](https://create.roblox.com/docs/animation/events),
  [AnimationTrack](https://create.roblox.com/docs/reference/engine/classes/AnimationTrack), [Motor6D](https://create.roblox.com/docs/reference/engine/classes/Motor6D).
