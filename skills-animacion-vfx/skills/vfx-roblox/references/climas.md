# Climas para una ciudad en Roblox (sol, nublado, niebla, lluvia con charcos que reflejan, tormenta)

Módulo listo: `scripts/JuegoClima.luau` (se copia del juego). Todo son mallas y luz: no hace falta subir ningún archivo.

## 1. Charcos que reflejan de verdad (sin trucos de pantalla)
Roblox no refleja en tiempo real, así que el reflejo **se construye**:
1. Al hornear la calle se le **recortan huecos** con forma de charco (mancha irregular, más seguido contra el cordón)
   y el pedazo recortado se guarda aparte como «tapa», 8 mm más abajo y 3 cm más ancha.
2. **Seco:** la tapa es igual al piso (mismo material, mismo color por vértice) → no se nota.
3. **Mojado:** la tapa pasa a SmoothPlastic, celeste oscuro, `Transparency` 0 → .68. Por el hueco se ve lo de abajo.
4. Abajo del piso se pone la ciudad **dada vuelta** respecto del plano del charco: `y' = 2·Y0 − y`.
   - Edificios: la versión lejana (liviana) de las manzanas a 20–95 m, armada con la Y negada, el orden de los
     triángulos invertido y la normal Y negada (un `CFrame` no puede espejar).
   - Autos, postes, árboles (parejos de los dos lados): clon con `CFrame.fromMatrix(p', (r.x,−r.y,r.z), (u.x,−u.y,u.z), −(b.x,−b.y,b.z))`.
   - Personaje: clon del avatar, mismas partes, invirtiendo el eje X en vez del Z.
5. Hay que **sacar lo que tape** entre la calle y el reflejo (placas de agua, bases) sólo mientras está mojado.
- Los pedazos recortados se **solapan 12 mm** (`buffer(.012, mitre)`): si no, quedan hileras de puntitos (rendijas en T).
- La **tapa entra 32 cm por debajo** del asfalto (va 8 mm más abajo): con 3 cm, mirando al ras, se ve el cielo por el borde lejano.
- La tapa mojada se oscurece (azul noche) y queda transparente .78: asfalto mojado, no pintura. No se abre hasta que lo reflejado terminó de cargar (si no, se ve un agujero celeste).
- `FallenPartsDestroyHeight` bien abajo (−2400): los edificios reflejados llegan muy hondo; lo guardado sin usar va a y=−300.

- **Toda la calle brillante** (piso de póster): con la ciudad espejada ya puesta, alcanza con que el asfalto mojado pase a
  `Transparency` .30 (medio) o .36 (alto), subiendo de a poco y volviendo a 0 donde termina el espejo. Reflejo real, sin pedirle
  nada nuevo al motor. En gráficos bajos queda sólo en los charcos (el costo es pintar dos veces la calle).
- Plazas: buscar el piso por altura (acá 1 cm arriba de la vereda) y prohibir la planta de todo lo que se levanta más de 8 cm.

- **Escalones por gráficos**: `UserSettings():GetService("UserGameSettings").SavedQualityLevel.Value` da 0 (automático) o 1..10
  desde un LocalScript. Tabla `NI` en JuegoClima: 1–2 sin espejo (charco macizo y oscuro), 3 sólo la
  manzana cercana y a media cadencia, 4–5 suman autos y árboles, 6+ toda la calle, 10 completo. En automático se parte de la
  calibración del aparato. Freno por FPS: saca de a 2, mide 4 s; si ni apagado mejora 8 %, la culpa era de otra cosa y se devuelve.
- **Costo medido** (emulador sin placa de video, ida y vuelta entre niveles en la misma esquina): nivel 3 ≈ 0–16 % por cuadro,
  6–10 ≈ 10–30 %; el ruido del tránsito es ±10 %. La copia es sólo ~6 % de las caras; pesa pintar la calle transparente y lo de abajo.
- El auto reflejado usa SIEMPRE el modelo liviano (menos en 9–10): copiar el detallado con ruedas y puertas era gasto tirado.
- El charco macizo (sin espejo) con mucha `Reflectance` sale celeste chillón: refleja el cielo de fábrica. Dejarla ≤ .06.
- Desde muy arriba (cámara a más de ~165 studs) el espejo se funde y la carpeta sale de `workspace`: el agua real tampoco
  refleja mirando casi derecho hacia abajo.

## 2. Aire
- La `Atmosphere` no se dibuja en todos los motores y en gráficos bajos cambia: para niebla usar **FogStart/FogEnd/FogColor**
  y sacar la `Atmosphere` (si está, Roblox ignora la niebla clásica). Interpolar `1/FogEnd`, no `FogEnd`.
- Una cúpula de nubes más chica que la del cielo (mismas 8 piezas), entera hasta abajo para que los charcos tengan cielo,
  girando despacio. Tormenta = la misma foto con `Color` más oscuro.
- La luz se filtra **encima** del cielo elegido (factores para sol y ambiente), nunca se pisa: así cada cielo tiene sus climas.
- Lluvia ≠ oscuro: ambiente ×0.9–1.1 azulado y bajar el sol. Si se baja todo junto queda negro.

## 3. Lluvia barata
- Dos **tubos de agujas** (3 triángulos por gota: punta arriba, gorda abajo) centrados en la cámara: cerca (radio 2,8 a 14 studs, 230 gotas)
  y lejos (10 a 44, 520). Cada tubo se repite una sola vez para abajo y baja con `avance % alto`: nunca se crea nada.
- El **hueco del medio** es lo que evita la gota gigante pegada al ojo. (La cortina que se repite para los costados no lo puede evitar.)
- El tubo se orienta con `viento·velocidad de caída − velocidad de la cámara` suavizada: parado llueve casi derecho y al correr
  la lluvia **se viene encima como un túnel**. Es física real y el mejor efecto por el precio (cero).
- Ancho ≈ 1–2 píxeles a su distancia: .03 a 10 studs, .10 a 40. Más fino no se ve; más grueso, las que pasan pegadas a la cámara parecen caños blancos. Mejor más gotas que gotas más gordas.
- **Nada de `Material.Glass` en la escena**: un solo vidrio a la vista puede apagar TODO lo semitransparente (lluvia, aros, bloques) en motores que copian la pantalla para refractarlo, y en celulares cuesta caro. Vidrio = `SmoothPlastic` + transparencia + `Reflectance`. Síntoma: `GL_INVALID_FRAMEBUFFER_OPERATION glCopyTexSubImage2D` en el registro.
- Para encontrar qué tapa un efecto: 4 bloques de prueba delante de la cámara (Neon/plástico × opaco/medio transparente) y mirar cuáles faltan.
- Techo: un rayo corto hacia arriba desde la cámara cada .2 s apaga la lluvia y cambia el sonido.
- Salpicaduras: 9–32 aros reciclados, la mitad en los charcos cercanos.

## 4. Rayos y truenos
- Línea quebrada con ramas, Neon, ancho 6,6 a 520–700 studs (más lejos de ~800 algunos motores no lo dibujan); el tronco tira hacia su eje; la malla incluye un punto en la cámara para que no se deje de dibujar.
- En la calle el único cielo es el del fondo de la avenida: apuntar el rayo al eje de la calle más cercano a la mirada (±4°); arriba de los techos, al azar ±30°.
- Fogonazo: golpe .06 s, corte, golpe, cola; sube ambiente y exposición, con copias cian/magenta desfasadas un instante.
- El trueno llega después según la distancia. En cinemáticas no caen rayos; con «movimiento reducido» el fogonazo baja a un tercio.

## 5. Para todos igual y sin gastar red
El clima sale de `workspace:GetServerTimeNow()` dividido en tramos de 170 s con una semilla: todos los jugadores ven lo mismo sin
mandar nada. Se moja en ~24 s y se seca en ~70 s (después de llover quedan charcos al sol).
