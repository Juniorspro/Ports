# JBuddys

App aparte (vertical, para el celu) de las mascotas JBuddys: intro estilo anime, cinemática en 3D (calle, verdulería,
la caja y el huevo), y el cuidado de tu mascota estilo Talking Tom. Se vincula con JXMod con un código: allá tu JBuddy
te sigue, te habla y te da regalos.

Uso personal y sin fines de lucro. Los personajes son de sus dueños (ver CREDITOS.md).

- `index.html` + `app.js`: la app (casa, misiones, tienda, álbum, ajustes).
- `cine.js`: la intro y la cinemática 3D en primera persona.
- `mascotas.js`: el catálogo (21 mascotas × 3 fases, en `glb/`).
- `img/p1..p6.jpg`: los paneles de la intro (generados con IA para este proyecto).
- `musica/`: temas de Kevin MacLeod (CC BY 4.0), uno por lugar y por minijuego (ver CREDITOS.md).
- `musica.js`: reproductor (crossfade, volumen, ducking, carga perezosa). `voz.js`: la voz de los JBuddys (speechSynthesis en español o balbuceo propio con WebAudio).
