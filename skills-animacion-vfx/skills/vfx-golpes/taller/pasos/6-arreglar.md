# 6. Si se ve mal o no aparece

## No aparece
| Qué pasa | Por qué | Arreglo |
|---|---|---|
| Nada, sin error | falta `E.paso(dt)` en RenderStepped, o la carga no terminó | revisar el paso 4; esperar el «Listo» de la demo |
| «revisá el permiso Allow Mesh & Image APIs» | permiso apagado, o cuenta sin verificar en el juego publicado | paso 3, A2; o el camino B |
| Láminas sí, mallas no | `E.nivel` o `Carga.nivel` en 0, o falta la parte `_m` | subir el nivel, copiar todas las partes |
| Mi lámina no sale | recorte sin escribir o nombre de hoja distinto | correr `hace.py` con `--receta` y volver a armar el `.rbxmx` |
| Nada en el piso | falta `o.y` | pasar la altura del piso |

## Se ve mal
| Qué pasa | Arreglo |
|---|---|
| Todo blanco | bajar `b`, o menos hilos en la lámina. Dos o tres láminas encima ya suman |
| Plano, sin profundidad | falta la malla, o le falta la sombra `osc` |
| Parece un resorte | muchas vueltas en `dobla`: media vuelta alcanza |
| Parece una flor o una rueda | largos iguales y repartidos parejo: dejar huecos y volcarlos para un lado |
| Se corta en línea recta | toca el piso (subirlo o achicarlo) o el borde del cuadro (usar `borde`) |
| Los volcados salen de puntos distintos | los carteles giran por el medio: usar `brota` |
| Desaparece visto desde atrás | es `axial` y la cámara mira a lo largo de `d`: apagarla con `perfil(d)` y sumar algo con `contra(p, d)` (así está hecho `bloqueo`) |
| Sale espejado o torcido | en `CFrame.fromMatrix(p, x, y, z)`, `z` tiene que ser `x:Cross(y)`; la prueba `-` lo avisa |
| Titila | un plano que cambia de ángulo al azar muchas veces por segundo, o una luz por golpe: usar una luz pareja |
| Gris al irse | poner `frio = true` y achicar en vez de transparentar |
| Tapa la pantalla | usar `talla`; que nada vaya hacia la cámara más de .2 s |
| En el celular va lento | Limitá el área de transparencias apiladas. Reutilizá los objetos, medí y conservá la resolución de los atlas. |
