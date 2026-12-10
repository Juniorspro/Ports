# Ahorrar tokens y créditos (obligatorio)

## Lo que ya dicen los repos (reglas del dueño)

- **`Ports/TRASPASO.md` §2:** «**Gastar pocos créditos:** no lanzar agentes del modelo grande; agentes chicos (haiku o
  sonnet) sólo para cosas mecánicas o de búsqueda. Hacer uno mismo lo que son pocos pasos.»
- **Higgsfield** (`TRASPASO.md`, `HACELO_VOS.md`): decir cuántos créditos cuesta **antes** de generar. Mejor dibujos
  propios (SVG, CSS o Canvas).
- **`te-quiero-mucho/CLAUDE.md`:** respuestas cortas; no preguntar lo que se puede deducir (cada ida y vuelta cuesta).
  Sin créditos, los modelos 3D se hacen por código (`three/proc.js`, `MODELADO_PROCEDURAL.md`).
- **`HABILIDADES.md` §9:** hay alternativas sin créditos para modelos 3D, voz en inglés (`voz_local.py`), sonido
  sintetizado y música (`herr/musica.py`, `score.py`, `chiptune.py`).
- **Rezona Lab** (`rodaje`): pedir todos los assets juntos y esperar una sola vez (`pedir` varios y después `bajar`).
- **Pruebas baratas antes del render** (`EFECTOS.md`, `ESTILO_PINTADO.md`): `VW=270 VH=480 DPR=1` con `cada` en 2 o 3;
  cuadros sueltos a 360×640; una hoja con un cuadro por plano antes de renderizar todo.

## Cómo se aplica al animar

1. **Leer por partes.** `GUIA_ANIMACION.md` pesa unos 70 KB: no se lee entera. `grep -n '^##' references/GUIA_ANIMACION.md`
   y después `sed -n 'A,Bp'` sólo de la sección que hace falta (por ejemplo, el recetario o el detector de slop).
2. **Las salidas de comandos, filtradas.** `| grep -v '^\s*$'`, `head` y `--jq` en `gh api`. Para buscar en otras ramas,
   el árbol por API (`gh api repos/O/R/git/trees/RAMA?recursive=1`), no clonar ni hacer `fetch` de repos pesados.
3. **Mirar imágenes, no videos.** Primero una sola hoja de control (`render.mjs --hoja`: 8 cuadros en una imagen). Una
   imagen cuesta lo mismo que una captura suelta y muestra toda la pieza. Para un remate, un cuadro suelto en ese instante.
4. **Iterar sobre la hoja, no sobre el MP4.** El video final se renderiza una vez, cuando la hoja pasó la revisión.
5. **Editar, no reescribir.** Para cambios chicos, `Edit` o `sed` sobre el archivo; nunca volver a escribir la pieza
   entera para cambiar un número.
6. **No volver a leer** lo que se acaba de escribir (la herramienta ya avisa si falló).
7. **Plantillas.** Partir de `plantillas/titulo_cinetico.html` (utilidades de curvas, resorte, `seek(t)` y vista previa)
   en vez de escribir todo de cero.
8. **Agentes:** casi nunca. Para buscar en muchos archivos, uno chico (haiku o sonnet). Nunca para revisar el propio
   trabajo (eso lo hace la hoja de control).
9. **Investigación web:** la búsqueda estándar primero; un `WebFetch` por página con una pregunta concreta. Si la página
   es un resumen, ir una sola vez a la fuente y no dar vueltas.
10. **Respuesta final corta:** qué se hizo, el archivo, qué quedó pendiente. Sin repetir el contenido del archivo.
