# Combate R6 en Blender: suelto, dinámico y con pinta de anime

> **La versión completa es la skill `animacion-roblox`** (28 lecciones, 15 fichas, ejercicios y scripts). Esto es el resumen.

Sale de estudiar cuadro por cuadro 15 videos (10 peleas R6 y 5 lecciones de animación), de recrear uno entero y de las
correcciones del dueño sobre la animación propia. Herramientas: `.claude/skills/animacion-roblox/scripts/`. Referencias de estudio: kraftyy1232, hovark_, selsegisvfx, mjjbadev,
tuuurex, cesscret, gfxcomet (peleas e interfaz); weenocks (timing en R6), ershariumus y balamakesgames (12 principios),
drawlikeasir (exageración), likinema (smears). Se estudian; no se copian sus coreografías ni se suben sus videos.

## Las correcciones del dueño (mandan sobre todo lo demás)

1. **En R6 el brazo es un antebrazo, de codo a mano.** Va suelto: gira sobre su eje, se despega del hombro y atraviesa el cuerpo.
2. **«Se siente robótico y muy armado».** Pasa cuando todas las partes llegan juntas a la pose, los golpes están a la misma
   distancia y la cámara mira siempre de costado.
3. **FK, no IK.** Se rota desde el hombro y la cadera; la mano no se planta en un punto. Con el IK los brazos quedan duros.
4. **Primero el torso y la raíz.** La raíz baja en la anticipación, el torso gira de más y recién después llegan los brazos.
5. **Desfasar 2–3 cuadros:** torso → brazo derecho → brazo izquierdo → cabeza al final.
6. **Exagerar y pasarse siempre.** Antes de la piña todo se encoge hacia atrás; al pegar se pasa de largo.
7. **Curvas suaves, nunca lineales entre poses:** entrada lenta, salida rápida.

## Números medidos

| Qué | Cuánto (a 30 fps) |
|---|---|
| Anticipación grande sostenida | 30–35 cuadros con deriva lenta; nunca congelada |
| Ataque | 1–4 cuadros |
| Freno después del golpe | 8–30 cuadros con micro deriva |
| Cuadro de impacto (blanco y negro o color plano) | 1–2 cuadros, sólo en los 2 o 3 golpes que importan |
| Ráfaga | golpes cada 2, 3, 2, 2, 3, 2 cuadros; jamás parejos; después una pausa larga y el golpe grande |
| Media vuelta «cautelosa» contra «seca» (weenocks) | 70 cuadros contra 22 |
| Dentro de la vuelta seca | giro en 6–8; a la mitad la raíz **se hunde** ~0,5 y el torso se inclina ~25°; los brazos se pasan 3–5 después; asienta en ~10 |
| Estallido de golpe | 2–3 cuadros: núcleo con agujas → anillo → resto fino |
| Sacudón de cámara | ±10–40 px, se apaga en unos 12 cuadros |

Más separadas las claves, más lento; más juntas, más seco. La duración también actúa: la misma vuelta puede ser miedo o susto.

## Poses

- **Línea de acción**: una sola curva de la cabeza al pie. Se dibuja, se empuja, y se vuelve a empujar. Pausado puede quedar
  deforme: se juzga en movimiento.
- El torso casi nunca está derecho: 40–70° de inclinación en la acción, giro de más y algo de ladeo.
- Asimetría: un brazo cierra y el otro abre; una pierna empuja y la otra cuelga.
- Las extremidades se mueven sobre todo en el plano que ve la cámara (balanceo). Abrirlas hacia la cámara las convierte en un
  cubo gigante que tapa todo. De a ratos sirve; como regla, no.
- Silueta distinta cada 2 cuadros. Si dos cuadros seguidos de acción se parecen, falta movimiento.
- Los que reciben también actúan: el torso reacciona en el cuadro del golpe, las extremidades 2–3 después y al revés.
- Con el torso volcado, un golpe horizontal **no** es «brazo a 90°»: hay que sumarle la inclinación (el puño salía al piso).

## Smears (gota sólida, no desenfoque)

Sólo donde la pieza recorre más de ~1,4 studs por cuadro **vista desde la cámara**, y sólo en esos 1–2 cuadros. La forma es
una gota: llena en la posición nueva, fina hacia la vieja, con jirones, del mismo color y material de la pieza. En los
extremos lentos, la pieza normal. No van en los cuadros de impacto. (`VFX.barrido` en `vfx.py`.)

## Cámara

- Gran angular (56–66°), baja y cerca. El encuadre se inclina 5–15° y cambia de lado en cada toma.
- Pasa por las claves sin frenar y tiene pulso de mano; se clava sólo en el golpe.
- Si un brazo tapa la acción, se corre la cámara antes que la pose. Los dos cuerpos tienen que separarse en silueta.
- El sol y el contraluz se acomodan por toma, aunque no sea «real».

## Efectos

- Cada golpe de una ráfaga con un dibujo distinto y muerto en 3 cuadros, para no tapar al siguiente.
- Anillos: nunca de canto (se inclina el eje hacia la cámara). En el piso, una banda bajita.
- Lo brillante no puede tapar el puño ni la cara: si el disco cubre la pose, se achica.
- Cartas con halo: el halo tiene que morir antes del borde o se ve el rectángulo.
- Personaje blanco delante de algo negro lee; silueta negra sobre disco negro no.

## Cómo se trabaja (`.claude/skills/animacion-roblox/scripts/`)

1. `*_poses.txt`: la coreografía en texto, una línea por pose, en FK (sintaxis arriba de `rig.py`). `!` marca el contacto exacto,
   `>` apunta un antebrazo a un rumbo del mundo (lo convierte a FK en esa clave) y `@` lo suelta en el mundo.
2. `rig.py` pone la soltura: demoras por parte, resortes (llegan tarde, se pasan, vuelven), giro sobre el eje según la velocidad,
   latigazo de cabeza, vaivén para que nada quede quieto y estirón en los cuadros más rápidos.
3. `--simple` arma la maqueta sin efectos: 60 cuadros en unos 15 s. **Mirar cuadros seguidos, no poses clave.** `REVISA=1` lista
   piezas que van y vuelven de golpe y `VER="A238"` imprime dónde cae la punta de una pieza.
4. Recién con el movimiento aprobado: efectos, corto entero en chico, sonido, y el render final una sola vez.

## Lista antes de entregar

¿El torso arranca antes que los brazos? ¿Algo llega junto? ¿Hay dos golpes a la misma distancia? ¿Hay una pausa que respire
antes del golpe grande? ¿Se lee el golpe en silueta? ¿Algún cubo tapa la cámara más de 2 cuadros? ¿La pose sostenida deriva?
¿Los pies apoyados patinan? ¿Los smears aparecen sólo donde va rápido?
