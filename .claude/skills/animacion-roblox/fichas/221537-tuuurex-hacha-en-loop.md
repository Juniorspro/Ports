# 221537 · @tuuurex · hachazo en loop

576×768, 30 fps. **Loop perfecto de 166 cuadros** (medido: el error entre un cuadro y el de 166 más adelante es de 1,0 sobre 255). Cámara
completamente fija. Atacante con hacha, rival con gorra.

## Cuadro por cuadro

| Cuadros | Qué pasa |
|---|---|
| 0–10 | Sube el hacha: anticipación |
| 12 | Hacha encima de la cabeza |
| **14** | **Golpe. De arriba a abajo en 2 cuadros** |
| **16–44** | **Congelado unos 28 cuadros.** El hacha clavada en el rival |
| 46–48 | La saca de un tirón |
| 50–54 | Hacha arriba |
| 56–64 | Hacha atrás |
| 66–74 | El cuerpo gira |
| 76–82 | Lo engancha |
| 84–90 | Lo trae |
| 95–108 | Se arma otra vez; aguanta ~14 |
| 110–114 | Golpe bajo |
| 115–118 | Lo levanta |
| 118–126 | El rival gira en el aire |
| 126 | Cae |
| 128–138 | Rebota; **las piernas caen al final** |
| 138–166 | Quieto hasta volver al comienzo |

## Qué enseña

1. **Congelar 28 cuadros es válido** cuando la pose es muy buena. El hit-stop largo es puntuación: un punto y aparte.
2. **El tirón para sacar el arma** (2 cuadros) es tan importante como el golpe: dice que estaba clavada.
3. **El cuerpo cae por partes**: torso, cabeza, brazos, piernas. Si todo toca el piso junto, es un bloque de madera.
4. **Cámara fija = animación honesta.** No hay sacudón ni acercamiento que ayude.
5. **El loop se disimula en el tramo quieto**: el empalme cae cuando los dos están inmóviles.

## Cómo hacer un loop que no se note

1. Elegí como empalme el cuadro **más quieto**, nunca el más bonito.
2. La última clave de cada parte es una copia de la primera, y las dos tienen la misma velocidad (si la primera arranca parada, la última llega parada).
3. Si usás el motor de este repo, el vaivén y los resortes no cierran solos: poné `soltura 0` en ese muñeco o dejá al menos 15 cuadros
   quietos antes del empalme.
4. Comprobalo: `analiza.py` busca el loop y dice de cuántos cuadros es y con cuánto error.
