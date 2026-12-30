# 16 · Animación de interfaz

De la ficha 221539 (menú animado) más las reglas de motion de este repo. Cómo se ven los paneles, los íconos y el minimapa: lección 37.

## Lo que hace bien ese menú

1. **Un origen**: todo sale de la lente de luz.
2. **Cascada**: un botón cada 125 ms; el texto, 250 a 330 ms después de su forma.
3. **Contorno → relleno → texto.**
4. **Ángulos** en abanico que apuntan al origen.
5. **Estado activo con tres señales**: relleno, desplazamiento y flecha.
6. **Fondo vivo y apagado**: el personaje en penumbra, el borde que ondula.

## Tiempos

| Qué | Milisegundos | Curva |
|---|---|---|
| Entrada de un botón | 180–250 | Quint u Expo Out |
| Entre botones | 50–125 | |
| Texto que aparece | 200 | Sine Out |
| Cursor encima | 100–140 | Quad Out |
| Cursor sale | 70–90 | Quad Out |
| Apretar | 60 (baja a 96 %) y 120 (vuelve) | Quad / Back Out |
| Salida del menú | 70 % de lo que tardó en entrar | Cubic In |
| Barra de vida | golpe instantáneo + «fantasma» que baja en 400 tras 250 de espera | Quad Out |

## Esqueleto en Luau

```lua
local TweenService = game:GetService("TweenService")
local ENTRA = TweenInfo.new(.2, Enum.EasingStyle.Quint, Enum.EasingDirection.Out)
local SOBRE = TweenInfo.new(.12, Enum.EasingStyle.Quad, Enum.EasingDirection.Out)

local function anima(objeto, info, meta) TweenService:Create(objeto, info, meta):Play() end

for i, boton in botones do                                   -- botones: lista de TextButton ya ubicados
	local final, texto = boton.Size, boton.TextTransparency
	boton.Size = UDim2.new(0, 0, final.Y.Scale, final.Y.Offset)
	boton.TextTransparency = 1
	task.delay((i - 1) * .125, anima, boton, ENTRA, { Size = final })
	task.delay((i - 1) * .125 + .3, anima, boton, ENTRA, { TextTransparency = texto })

	local lugar = boton.Position
	boton.MouseEnter:Connect(function() anima(boton, SOBRE, { Position = lugar + UDim2.fromOffset(10, 0), BackgroundTransparency = 0 }) end)
	boton.MouseLeave:Connect(function() anima(boton, SOBRE, { Position = lugar, BackgroundTransparency = .6 }) end)
end
```

## Errores comunes

- Todos los botones entran juntos.
- Rebote exagerado en todo.
- El texto crece con el botón (se deforma): animá la transparencia, no el tamaño.
- En celular no hay cursor: el estado activo tiene que funcionar tocando.
- Animaciones de más de 300 ms en algo que se usa todo el tiempo.
