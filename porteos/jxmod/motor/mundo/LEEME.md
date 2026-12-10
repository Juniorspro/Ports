# Domo Aero (motor/mundo)

Juego chico sobre `jxmotor` con OpenGL ES 2 (perfil Patata), para celulares muy viejos (Moto G 1, Android 5.0+).
NativeActivity sin Java. Es también la **plantilla para cualquier juego nuevo** sobre el motor.

El mundo de hoy: un domo grande de vidrio celeste (Frutiger Aero) en un campo de pasto verde (adentro, piso blanco), con dos aberturas en arco
enfrentadas (izquierda y derecha), una cama en el centro y el cielo de la foto que pasó el dueño (`aero.py` la vuelve
un panorama de 360°). Se aparece adentro. El mundo anterior (Mundo Viejo, la llanura dreamcore con el filtro VHS) está en
el commit `b0a6213d`; el filtro sigue en `pantalla.rs` (se prende tocando el contador de FPS).

## Comandos

```bash
cd porteos/jxmod/motor
# fotos y medición sin celular (Mesa): recorrido con dedos simulados + 300 cuadros medidos
CARGO_TARGET_DIR=/tmp/claude-0/jxm_target cargo run --release -p jx-mundo --example foto -- /tmp/fotos 1280 590
#   SIN_FILTRO=1 (sin el filtro de pantalla), SIN_HUD=1, SIN_ITEMS=10,3 (saca mallas por id) para depurar
# el APK en un comando (arm64 + armv7, alineado y firmado)
ANDROID_HOME=/opt/android-sdk mundo/armar_apk.sh /ruta/DomoAero.apk   # ETIQUETA=... para otro nombre
# los activos del domo: el cielo desde una foto (o hecho por código con -), el vidrio de adentro (el cielo desenfocado
# horneado) y el de afuera, nervios, tela, luz del piso y sombra; después copiar a mundo/activos
python3 mundo/herramientas/aero.py /tmp/aero <foto_de_cielo.jpg|-> 512
#   TOMAS=1,3 (sólo esas fotos) en el ejemplo foto
# el atlas del HUD (y el cubemap desde un equirect cualquiera)
python3 mundo/herramientas/activos.py <cielo_equirect.jpg> <carpeta_texturas> mundo/activos 128
```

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
- Huecos en una superficie curva: celdas partidas en 4 (hasta 3 veces) cerca del borde; el tubo del marco tapa el escalón.
