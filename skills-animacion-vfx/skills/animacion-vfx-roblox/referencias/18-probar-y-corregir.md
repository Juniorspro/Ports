# 18 · Probar, y qué tocar cuando algo se ve mal

## Antes de mostrar
1. `horno.py`: contacto a menos de 0,05 studs, sin `PATINA` ni `ALTO`.
2. Mirá la tira **con los ojos**, cuadro por cuadro. Los números no ven una pose fea.
3. `lune run scripts/prueba/compila.luau scripts ejemplos`: 0 errores.
4. Perfil, frente, espalda y desde arriba. Cámara de juego, no la linda.
5. Velocidad normal y 35 %. Tres veces seguidas y contra dos rivales distintos.
6. Gráficos en 1 y en 10. Fondo claro y fondo oscuro.
7. Cancelá a la mitad, morí en el medio y repetí 50 veces: las piezas y las luces vuelven a cero.
8. Celular de verdad, con el juego publicado.

Decí qué se probó y dónde. «Anda en el emulador» no es «anda en Roblox».

## Síntoma → causa → arreglo
| Se ve | Casi siempre es | Hacé |
|---|---|---|
| Robótico | todo llega junto y los intervalos son iguales | desfase por pieza (guía 02), ráfaga despareja |
| Sin peso | falta carga o el cuerpo no se hunde | bajá el torso en la carga, alargala y acortá la descarga |
| «Parece un PNG» | el bloque gira como palo, sin torsión | codo → mano, rodilla → pie, más giro |
| Flota | cadera alta con la rodilla en el piso, o sin sombra | cadera 1,0–1,3; pie clavado |
| Patina | el pie acelera durante el apoyo | que retroceda parejo; atá el clip a la velocidad |
| El golpe no llega | se estiró el brazo en vez de acercar el cuerpo | paso más largo, `medidas.txt` |
| El golpe no se entiende | la cámara lo tapa | perfil, FOV más cerrado, 2 cuadros más de clavada |
| Todo blanco | Bloom con umbral bajo, muchas capas aditivas o luz pegada | guía 09 |
| Efecto plano | un solo cartel grande | capas con reloj propio y placas clavadas en el mundo |
| Aura que rebota | usa el reloj de la animación | reloj propio y constante |
| Aura que tapa | altura pareja en todo el anillo | atrás 1, costados .87, adelante .15 |
| Bordes oscuros en el dibujo | color negro bajo el transparente | extendé el color antes de guardar |
| Hojas en blanco | sin moderar, otro creador o sin permiso | guía 13 |
| Efecto atrasado | se dibuja en Heartbeat | PreRender |
| El cuerpo vuelve a la pose de antes | Transform escrito antes del Animator | PreSimulation |
| Se congela después de una cinemática | se apagó el control antes de un error | validar primero, vigía de 2,6 s |
| Baja a 20 cuadros en la pelea | se crean cosas en el golpe | reservar y reciclar |
| Carga eterna | se precarga todo el juego | lista de lo usado, 95 % o 25 s |
| Cuello roto | cabeza a más de 62° del pecho | girá el pecho |
| Sonido tarde | silencio al inicio del MP3 | OGG y medir el pico |

## Trampas de Roblox
- `BillboardGui` y `SurfaceGui` necesitan `Adornee` y estar en `PlayerGui` para recibir toques.
- `Beam` se achata si los dos puntos y la cámara están en línea.
- `CanvasGroup` se ve borroso en gráficos bajos.
- `TweenService` y tu bucle sobre la misma propiedad pelean: elegí uno.
- `Debris` no avisa: si el efecto se recicla, no lo uses.
- `workspace:GetServerTimeNow()` para sincronizar entre jugadores; `os.clock()` para lo local.
- `WaitForChild` sin tope cuelga la pantalla de carga para siempre.
- Escalar un Model mueve sus uniones: medí de nuevo los puntos.

Más: [trampas de Roblox](../lecciones/39-trampas-de-roblox.md) · [errores y arreglos](../lecciones/27-errores-y-arreglos.md) · [probar sin Studio](../lecciones/40-probar-sin-studio.md)
