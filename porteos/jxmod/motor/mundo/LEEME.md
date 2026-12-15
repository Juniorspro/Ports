# Domo Aero (motor/mundo)

Juego chico sobre `jxmotor` con OpenGL ES 2 (perfil Patata), para celulares muy viejos (Moto G 1, Android 5.0+).
NativeActivity sin Java. Es también la **plantilla para cualquier juego nuevo** sobre el motor.

El mundo de hoy: un domo grande de vidrio celeste (Frutiger Aero) en un campo de pasto verde (adentro, piso blanco), con dos aberturas en arco
enfrentadas (izquierda y derecha), una cama en el centro y el cielo de la foto que pasó el dueño (`aero.py` la vuelve
un panorama de 360°). Se aparece adentro. El mundo anterior (Mundo Viejo, la llanura dreamcore con el filtro VHS) está en
el commit `b0a6213d`.

**Estilos** (se cambian tocando el contador de FPS; arranca en PS1):
- **PS1**: la escena a 240 líneas, los vértices pegados a esa grilla (el temblor al moverse), la textura afín (sin
  perspectiva, se deforma; se apaga de a poco entre 30 y 60 m), texturas con píxeles duros y 15 bits de color con el
  tramado 4x4 de la consola. En el motor: `Motor::ps1` (uniforme `uPs1` de VS_LUZ/FS_LUZ) y `Motor::texturas_pixel`.
- **HD**: directo a resolución completa.
- **VHS**: el filtro dreamcore de Mundo Viejo (270 líneas, arrastre, estela, gradación fría).

## Comandos

```bash
cd porteos/jxmod/motor
# fotos y medición sin celular (Mesa): recorrido con dedos simulados + 300 cuadros medidos
CARGO_TARGET_DIR=/tmp/claude-0/jxm_target cargo run --release -p jx-mundo --example foto -- /tmp/fotos 1280 590
#   ESTILO=ps1|hd|vhs (SIN_FILTRO=1 = hd), SIN_HUD=1, TOMAS=1,3 (sólo esas fotos), CLIP=90 (cuadros caminando en clip/)
# el APK en un comando (arm64 + armv7, alineado y firmado)
ANDROID_HOME=/opt/android-sdk mundo/armar_apk.sh /ruta/DomoAero.apk   # ETIQUETA=... para otro nombre
# los activos del domo: el cielo desde una foto (o hecho por código con -), el vidrio de adentro (el cielo desenfocado
# horneado) y el de afuera, nervios, tela, luz del piso y sombra; después copiar a mundo/activos
python3 mundo/herramientas/aero.py /tmp/aero <foto_de_cielo.jpg|-> 512
# el atlas del HUD (y el cubemap desde un equirect cualquiera)
python3 mundo/herramientas/activos.py <cielo_equirect.jpg> <carpeta_texturas> mundo/activos 128
```

## Decoración y campo (cómo se rehacen los activos)

```bash
# 1) texturas de la cama, robot, tele (Inter Display), hojas, corteza, matas; árboles y arbusto procedurales (JXM1) y sus
#    imágenes de lejos (rasterizador propio)
python3 mundo/herramientas/deco.py /tmp/deco          # copiar *.png, *.bin y lejos.txt a mundo/activos
# 2) el cielo: COLLAGE=1 reparte las nubes recortadas de la foto en 360 grados (sin espejo); EQUIRECT=1 usa un panorama
#    2:1 ya hecho. Copiar cielo_0..5.png
COLLAGE=1 python3 mundo/herramientas/aero.py /tmp/aero <foto_de_cielo.jpg> 512
# 3) el vidrio esmerilado con lo de afuera de verdad: 4 vistas desde el centro (sólo lo de afuera) y hornear
SIN_HUD=1 ESTILO=hd PANO=1 cargo run --release -p jx-mundo --example foto -- /tmp/pano 512 512
COLLAGE=1 PANO=/tmp/pano python3 mundo/herramientas/aero.py /tmp/aero <foto> 512   # copiar vidrio_adentro.png
```

- `decor.rs`: la cama contra la pared, alfombra, robot echado (parpadea, la antena titila), tele flotante con NO SIGNAL,
  mesa curva que sigue la pared, mesa de luz, puf, plantas y burbujas que suben. Lo fijo del mismo material se junta en
  un solo dibujo (`Armado::fijo`).
- `campo.rs`: árboles y arbustos en bosquecitos; cerca la 3D, lejos carteles que miran al jugador, todos los de una
  imagen en una sola malla que se rehace al moverse (`Motor::malla_rehacer`); matas en trozos de 20 m; caminos de piedras.

## Capítulo 4 y el Taller

La pistola es el Moldeador (una physgun) y hay física de verdad (la de JXMod). La historia, las salas, los controles
y cómo se prueba están en [`CAPITULO4.md`](CAPITULO4.md). El menú ofrece CONTINUAR (el progreso se guarda en
`progreso.txt`) y TALLER, el sandbox suelto.

## Capítulo 5

Adentro del dibujo de los hijos de Tom: papel, crayón y la soldadura (UNIR). Ver [`CAPITULO5.md`](CAPITULO5.md). Los
recuerdos y las texturas son imágenes de IA (`herramientas/ia_activos.py` las convierte); los recuerdos tienen personas
y no van al repo.

## Animación

Todas las técnicas de animación del juego, con sus fórmulas y números: [`ANIMACIONES.md`](ANIMACIONES.md).

## Piezas reutilizables

| Archivo | Qué es |
|---|---|
| `src/malla.rs` | `Constructor`: quad, caja (con rotación), cilindro, `tubo` (sigue una curva: nervios, marcos), `caja_redonda` (con deformación: almohadas, acolchados) y `suavizar` (normales suaves) → `subir()` al formato de 14 bytes del motor (+ `esfera()` para el recorte) |
| `src/hud.rs` | HUD con atlas propio: `texto`, `texto_sombra`, `rect`, `disco`, `anillo` |
| `src/pantalla.rs` | Efectos de pantalla: la escena a 240 líneas + filtro VHS/PS1 (15 bits con tramado, color corrido, lavado, grano, viñeta); `dibujar_todo` |
| `src/juego.rs` | El mundo, el jugador (joystick flotante + arrastrar para mirar), colisiones, `Medidor` (FPS reales y potenciales), `opciones()` del motor |
| `src/app.rs` | Android: EGL ES 2, bucle sin tope (swap interval 0), tacto |
| `examples/foto.rs` | Contexto EGL sin pantalla, PNGs y medición |
| `armar_apk.sh` | APK sin Java: cambiar PAQUETE/ETIQUETA/CRATE para otro juego |

## Notas del motor (aprendidas acá)

- Una esfera de recorte con radio negativo **no** se dibuja siempre: el piso desaparecía al moverse. Usar una esfera real.
- Las UV van en half-float: en mallas grandes, UV locales por celda (si no, el pasto se deforma lejos).
- `gl2.rs`: una textura con nombre `px:...` se magnifica con NEAREST (look PS1).
- Con `adapta`, `turbo` o `aaa` el motor dibuja en un búfer escalado: para un juego chico, apagados (`opciones()`).
- Vidrio con dos caras: el motor no descarta caras traseras, así que una sola cáscara se ve de los dos lados; el juego
  elige el material por cuadro (esmerilado adentro, transparente afuera). Lo transparente se ordena por la esfera de
  cada item: el domo va en 8 gajos (tramos `s0`/`sn` de la misma malla) para que desde afuera se pinte de atrás para adelante.
- «Desenfocado» sin pasada extra: lo de afuera visto desde el centro va horneado y desenfocado en la textura del vidrio
  (el cielo está en el infinito, así que sirve desde cualquier lugar de adentro).
- Patata no tiene brillo especular: los reflejos del vidrio y de los nervios van pintados en la textura.
- Para que el piso lejano se funda con el horizonte del cielo: `niebla_para()` invierte la curva de Patata (ACES y raíz).
- **El giro de las caras importa aunque no se descarten**: Patata da vuelta la normal de lo que se ve de atrás. Una malla con
  los triángulos al revés queda sin sol (el pasto salía oscuro cerca y claro lejos). Todo antihorario visto desde afuera.
- Dos suelos al mismo nivel no se pueden encimar (profundidad de 16 bits en el celular): el pasto tiene un agujero justo
  del tamaño del disco blanco, cosido con un aro que comparte los puntos del borde.
- PS1 con vértices pegados a la grilla: los triángulos lejanos y diminutos se invierten. Como Patata da vuelta la normal
  de lo visto de atrás, quedaban motas oscuras en el horizonte: con `uPs1` prendido no se da vuelta.
- La textura afín necesita piezas chicas cerca: el suelo va en anillos de 2,5 m y celdas de 5 m hasta 120 m.
- **Optimización (medida con el ejemplo foto, 300 cuadros):** la pasada de sombras vuelve a dibujar todo lo opaco, así
  que el piso, el pasto, las piedras, las matas y los arbustos llevan FL_SIN_SOMBRA (sólo tiran sombra muebles, robot,
  tele y árboles) y se rehace cada 3 cuadros; matas hasta 24 m; 3D de árboles hasta 30 m y de arbustos hasta 16 m;
  resolución dinámica en los estilos de baja resolución (baja 10% si el cuadro pasa 20 ms, hasta 60%). En llvmpipe:
  Sueño 67 → 46 ms, PS1 38 → 24 ms, de 120 a 87 dibujos.
- Huecos en una superficie curva: celdas partidas en 4 (hasta 3 veces) cerca del borde; el tubo del marco tapa el escalón.
