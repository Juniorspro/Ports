# Mundo Viejo (motor/mundo)

Juego chico sobre `jxmotor` con OpenGL ES 2 (perfil Patata), para celulares muy viejos (Moto G 1, Android 5.0+).
APK de ~3 MB, NativeActivity sin Java. Es también la **plantilla para cualquier juego nuevo** sobre el motor.

## Comandos

```bash
cd porteos/jxmod/motor
# fotos y medición sin celular (Mesa): recorrido con dedos simulados + 300 cuadros medidos
CARGO_TARGET_DIR=/tmp/claude-0/jxm_target cargo run --release -p jx-mundo --example foto -- /tmp/fotos 1280 590
#   SIN_FILTRO=1 (sin el filtro de pantalla), SIN_HUD=1, SIN_ITEMS=10,3 (saca mallas por id) para depurar
# el APK en un comando (arm64 + armv7, alineado y firmado)
ANDROID_HOME=/opt/android-sdk mundo/armar_apk.sh /ruta/MundoViejo.apk
# los activos (cubemap desde un cielo equirect, atlas del HUD, texturas)
python3 mundo/herramientas/activos.py <cielo_equirect.jpg> <carpeta_texturas> mundo/activos 128
```

## Piezas reutilizables

| Archivo | Qué es |
|---|---|
| `src/malla.rs` | `Constructor`: quad, caja (con rotación), cilindro → `subir()` al formato de 14 bytes del motor (+ `esfera()` para el recorte) |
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
