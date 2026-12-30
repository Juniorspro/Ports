# 23 · Paso a paso: de cero a una pelea terminada

El recorrido completo, en el orden que funcionó. Vale para el motor de texto, Blender, Moon o el editor de Roblox; cambian los botones, no los pasos.

## Paso 0 · La frase
«El azul le mete dos golpes rápidos, se carga y lo manda a volar.» Si no entra en una frase, son dos animaciones.

## Paso 1 · Los personajes
Uno claro y otro oscuro. Un rasgo cada uno. Una actitud: el azul, sobrado; el rojo, nervioso.

## Paso 2 · La tabla de contactos

| Cuadro | Quién | Qué | Dónde pega | Sale |
|---|---|---|---|---|
| 10 | A | piña derecha | cara | atrás |
| 17 | A | gancho izquierdo | cara | al costado |
| **58** | A | **final** | pecho | volando, 26 cuadros |
| 84 | R | piso | | rebota |
| 95 | R | piso | | queda |

Mirá los huecos: 7, **41**, 26, 11. Ninguno igual. Hay una espera larga antes del fuerte.

## Paso 3 · Sólo los torsos
Escribí una línea por contacto y una por armado, **únicamente con `t`**:

```
@ fin 118
0 C  | p 1 -11 2 | q 1.5 0 2.6 | f 42
0 A l  | t -5.2 0 2.2 92 58 -10
6 A i  | t -1.5 0 2.3 60 26 10
10 A O | t! .35 0 2.42 122 18 -8
…
```
Renderizá en chico (`haz.py … -e 20 -s 1`). Los brazos cuelgan: está bien. **¿Se entiende?** Si no, seguí acá. No avances.

## Paso 4 · Los pies
Clavá los que apoyan (`D`, `I`). Soltá con `^` los que vuelan. Revisá que ninguno patine.

## Paso 5 · Cabezas
Al rival, casi siempre. En los golpes recibidos, latigazo.

## Paso 6 · El brazo que pega
Armado abierto y separado, contacto con `!` y `>`, rolido 150–200° de diferencia entre uno y otro.

## Paso 7 · El brazo libre
En contra del que pega, 2 o 3 cuadros tarde.

## Paso 8 · Aguantes
Entre 32 y 55 poné una segunda clave de **todo**, un poco más exagerada. Eso es la deriva.

## Paso 9 · Exagerar
Volvé a cada pose y empujala un 30 %. Dos veces.

## Paso 10 · La reacción
El rival se dobla en el mismo cuadro del contacto. Extremidades 2 cuadros después y al revés. `c` hasta el contacto para que no se adelante.

## Paso 11 · Vuelo y caída
Parábola, una vuelta cada 9–10 cuadros, impacto por partes, dos rebotes.

## Paso 12 · Revisión de soltura
Hoja de 1 en 1 en cada golpe. ¿Llega todo junto? ¿Hay algo quieto? ¿El hombro se mueve? (Lección 04.)

## Paso 13 · Cámara
Una foto por toma. Baja, cerca, torcida. Salta al otro lado en el golpe. Sacudón sólo donde pesa.

## Paso 14 · Cuadros de impacto y congelado
Sólo en el 58: `@ fx impacto` en 58 y 59, `--congela 58:4`.

## Paso 15 · Efectos
Primero los que marcan contacto (`toque`, `golpe`), después los que marcan movimiento (`estela`, `smear`), después ambiente (`polvo`, `aura`). Si tapan, achicá.

## Paso 16 · Caras y luz
Expresión que cambia **en** el contacto. Contraluz. Clima.

## Paso 17 · Sonido
Cuatro capas por golpe fuerte, silencio de 60 ms antes del final.

## Paso 18 · Mostrar en chico
Antes del render final. Es cuando opinar sale barato.

## Paso 19 · Final y entrega
Una sola vez. Lección 22.

El resultado de estos pasos está hecho en `ejercicios/07-combo-corto.txt` (con su guion de sonido). Compará tu paso 3 con el archivo terminado.

---

## Los siete ejercicios, en orden

| # | Archivo | Practica | Terminaste cuando… |
|---|---|---|---|
| 1 | `01-respirar` | deriva y desfase | parece vivo y no molesta |
| 2 | `02-giro-lento-y-seco` | el timing actúa | se nota lo que piensa cada uno |
| 3 | `03-pina-con-anticipacion` | las ocho partes del golpe | pega fuerte aun sin efectos (borrá las líneas `@ fx` y probá) |
| 4 | `04-lanzamiento-y-vacio` | la espera, el rebote | el hueco no se siente un error |
| 5 | `05-caminata` | pies clavados | no patina ni un píxel |
| 6 | `06-martillo` | peso | te cansa mirarlo |
| 7 | `07-combo-corto` | todo | |

Para cada uno: 1) correlo; 2) **cambiá un número por vez** y mirá qué pasa (la anticipación de 24 a 8; el ladeo a 0; las curvas a `l`); 3) escribí uno propio con la misma idea.
