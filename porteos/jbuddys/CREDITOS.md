# Créditos

En la app están todos juntos en Ajustes → Créditos (ventana con grupos que se abren).

## Sobre JBuddys
- Juego gratis y sin fines de lucro hecho por un usuario (JXApps). No es de Rezona: Rezona no lo distribuye, no lo publica como propio ni se hace cargo de él. No está afiliado ni aprobado por los dueños de los personajes. Nada se vende con plata real.
- Personajes: Rick y Morty (Adult Swim), Steven Universe (Cartoon Network), Hello Kitty, Cinnamoroll y My Melody (Sanrio), Pusheen (Pusheen Co.), Steve (Minecraft, Mojang Studios), Marshmello, Lionel Messi, MrBeast, Mr. Bean, KreekCraft e IShowSpeed son de sus dueños. Tung Tung Tung Sahur, el gato OIIA, No Signal, Keys y la tripulación del «Jupiter Incident 2011» son memes de internet. Los JBuddys son muñequitos inspirados en ellos.
- Código y letras: three.js (licencia MIT); Lilita One y Nunito (Google Fonts, SIL Open Font License 1.1).
- Adornos, casa, minijuegos, partículas y animaciones: código propio (three.js y canvas), sin modelos bajados.

- Música: Kevin MacLeod (incompetech.com), licencia Creative Commons Attribution 4.0
  (http://creativecommons.org/licenses/by/4.0/): "Carefree" (caminata.mp3), "Mining by Moonlight" (misterio.mp3),
  "Hyperfun" (aparece.mp3), "Easy Lemon" (casa.mp3).
- Paneles de la intro (img/): generados con IA (Higgsfield) para este proyecto. Ya no se usan en la apertura (ahora es solo la historia en 3D).
- Íconos de la interfaz (ui/iconos/): generados con Rezona Lab (propios).
- Modelos 3D (glb/): hechos para este proyecto a partir de personajes conocidos (Rick y Morty, Steven Universe, Sanrio,
  Marshmello, Messi, MrBeast, Mr. Bean, Pusheen, Minecraft, Roblox y memes). Los personajes y las personas son de sus
  dueños; uso personal, sin fines de lucro.

## Íconos, comida y muebles 3D (diciembre)
- `ui/iconos/*.png` (20, versión sin adornos navideños), `comida/*.png` (12 íconos) — generados con Rezona Lab (propios).
- `comida/*.glb` (12 modelos de comida) y `casa/{sofa,estante,lampara,planta,baul,cama}.glb` — generados con Rezona Lab (propios), achicados con una herramienta propia (sólo textura de color en JPEG).
- astronautas (`glb/astronauta_*.glb`, 5 JBuddys mini): del dueño (repo te-quiero-mucho), achicados con herramienta propia. Son la tripulación del meme «Jupiter Incident 2011» (Mateo O. Algo, El Traidor, Joe Bartolozzi, KreekCraft e IShowSpeed): muñequitos inspirados en ellos, uso personal.
- Voces de la charla y de lo que dicen solos: voces prearmadas de Gemini dirigidas con la forma de hablar de cada personaje (no se clona la voz de nadie).

## Música (diciembre): temas de Kevin MacLeod
- Todos los temas son de Kevin MacLeod (incompetech.com), licencia Creative Commons Attribution 4.0 (CC BY 4.0), bajados de incompetech.com, recodificados a 96 kbps estéreo y recortados a un loop corto con fundido. Atribución exacta (se muestra también en Ajustes, "Créditos de música"): `"<Título>" Kevin MacLeod (incompetech.com) Licensed under Creative Commons: By Attribution 4.0 License http://creativecommons.org/licenses/by/4.0/`.
- Los reproduce `musica.js` (carga perezosa, crossfade); los de la cinemática los reproduce `cine.js`. Sin otros temas de terceros: sólo Kevin MacLeod.
- Voces (`voz.js`): speechSynthesis del navegador o un balbuceo propio sintetizado con WebAudio; no usa grabaciones ni imita a ninguna persona.

| Tema | Archivo (musica/) | Dónde suena |
|---|---|---|
| "Happy Bee" | carga.mp3 | Pantalla de carga |
| "Easy Lemon" | casa.mp3 | Casa de día |
| "Dreamy Flashback" | casa_noche.mp3 | Casa de noche (mientras duerme) |
| "Local Forecast - Elevator" | tienda.mp3 | Tienda |
| "Enchanted Valley" | album.mp3 | Álbum |
| "Pixel Peeker Polka - faster" | atrapa.mp3 | Minijuego: Atrapá la comida |
| "Bit Shift" | carrera.mp3 | Minijuego: Carrera de vereda |
| "Newer Wave" | saltos.mp3 | Minijuego: Salto a las nubes |
| "Video Dungeon Crawl" | memoria.mp3 | Minijuego: Memoria pixel |
| "Bossa Antigua" | pesca.mp3 | Minijuego: Pesca en el lago |
| "Spazzmatica Polka" | galletitas.mp3 | Minijuego: Tren de galletitas |
| "Monkeys Spinning Monkeys" | topos.mp3 | Minijuego: Tocá los bichitos |
| "Fun in a Bottle" | bolos.mp3 | Minijuego: Bolos de juguete |
| "Merry Go" | aro.mp3 | Minijuego: Embocá la pelota |
| "Life of Riley" | torre.mp3 | Minijuego: Torre de bloques |
| "Frost Waltz" | trineo.mp3 | Minijuego: Bajada en trineo |
| "Sneaky Snitch" | golf.mp3 | Minijuego: Mini golf en casa |
| "Fluffing a Duck" | burbujas.mp3 | Minijuego: Reventá burbujas |
| "Run Amok" | esquiva.mp3 | Minijuego: Esquivá la lluvia |
| "Pamgaea" | equilibrio.mp3 | Minijuego: Equilibrio |
| "Hyperfun" | aparece.mp3 | Cinemática: cuando aparece el huevo |
| "Carefree" | caminata.mp3 | Cinemática: la caminata |
| "Mining by Moonlight" | misterio.mp3 | Cinemática: la caja y el misterio |
- `ui/caras/*.webp` (20 íconos con gorro de Navidad para la charla): generados con IA (Higgsfield, GPT Image) a partir de las fotos 3D de cada JBuddy. Rick usa su foto 3D con gorrito (la IA no lo generó).

## Render de «El Traidor» (traidor/)
- `traidor/mod/Soldier.glb` y `traidor/mod/Xbot.glb`: modelos de ejemplo de three.js (personajes y animaciones de Mixamo), MIT.
- `traidor/lob/`: el lobby de JXMod exportado (nuestro). Fuentes en `traidor/f/`: Anton, Bebas Neue, Lilita One e Inter (OFL).
- La canción no está en el repo: se elige en el celu al renderizar.
- `sprites/vick.png` (+ `vick.json`): Vick, el JBuddy en 2.5D — 24 sprites (8 direcciones, caminata de frente y de espaldas, poses) generados con Rezona Lab (propios), recortados y armados en atlas con una herramienta propia. Personaje inspirado en el vestuario de los videos de Vick Vaciló (homenaje de fan, uso personal).
- `sprites/vick_jb_*.webp` (+ `vick_jb.json`, una página por animación) y `pixel/vick.png`: Vick como JBuddy 2.5D — 8 giros × 5 alturas de cámara (a la altura, casi arriba, arriba total, casi abajo y abajo total), la caminata en 8 direcciones y las 9 animaciones en todas esas vistas (hablar, saludar, correr, patear y los 5 bailes, 8 cuadros cada una), generadas con Rezona Lab (propias) y armadas en atlas con una herramienta propia.

## Render «Vick atrapado» (traidor/vickatrapado.js)
- Música: «Gymnopedie No 1», «Sneaky Snitch», «Run Amok», «Pixelland» y «Hyperfun» — Kevin MacLeod (incompetech.com), licencia Creative Commons Attribution 4.0 (creativecommons.org/licenses/by/4.0/).
- Efectos de sonido: generados con Rezona Lab (propios, sin voces).
- `traidor/juni/juni.glb`: el personaje del dueño, imagen → 3D con esqueleto generado con Rezona Lab desde su propia imagen (`juni/ref_juni.jpg`).
- `traidor/juni/vk/*.webp`: fotogramas 2.5D nuevos de Vick generados con Rezona Lab (homenaje de fan al vestuario, uso personal; sin copiar la cara de nadie).
- `traidor/juni/app_casa.jpg`: captura de la propia app JBuddys.
- `mundo/pj/*.glb`: personajes de JXMod (malla, esqueleto y animaciones del juego horneadas por el motor de Rust con `jxmod/motor/personajes_prueba/examples/glb.rs`; texturas a WebP con `jxmod/herramientas/glb_webp.py`). Origen de cada skin: ver `jxmod/CREDITOS.md`.
- `mundo/obj/*.glb`: adornos del lobby de JXMod (fuente, glorieta, puesto, carrusel, banco, farol, piano), hechos para JXMod con Rezona Lab.
- `mundo/mundo.js`: el mapa (terreno, lago, muelle, bosque, casitas, molino, pasto) es procedural y propio; texturas del lobby de JXMod (`traidor/lob/tex`).
- `ui/iconos3/puerta.png`: ícono generado con Rezona Lab.
- `mundo/dom3d/*.webp`: texturas fotorrealistas de los dominios 3D (Júpiter, la Luna, la Tierra, la Vía Láctea, regolito lunar, Ío, suelo rojo, césped de estadio, hinchada, paneles de metal y billetes), generadas con Rezona Lab. `mundo/dominios3d.js`: los 22 dominios armados en 3D con código (propio).
- `mundo/pj/*.webp`: retratos de los personajes, dibujados con three.js desde sus GLB.
- `mundo/casas.js` y `mundo/pelea.js`: casas, efectos, dominios y peleas hechos con código (propios).
- Corto «Don't Look» (traidor/dontlook.js): sprites de Juni en versión realista generados con Rezona Lab (traidor/dl/, cuadro por cuadro, degradados a PS1); efectos de sonido generados con Rezona Lab (traidor/sfx_dontlook.mp3); entorno 3D propio de biblioteca3d/.
- biblioteca3d/: modelos propios hechos con código (minimercado, autos, árboles, farolas, estacionamiento, cielo); marcas inventadas.
