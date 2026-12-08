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

## Publicar en Rezona

- El archivo que se sube a Rezona es `rezona/index.html`: abre el juego (servido por el Worker en `/jb/`) a pantalla completa en
  un iframe. Los juegos de Rezona se sirven desde `prod.cdn-rezona.com`.
- El juego sólo arranca adentro de Rezona: el Worker devuelve el cartel «JBuddys se juega en Rezona» si `/jb/` se abre suelto o
  dentro de otro sitio, y el cliente chequea `location.ancestorOrigins` / el referrer (en `localhost` y con `?test=1` no se chequea).
- Entrar con Google es obligatorio (la misma página de Google que JXMod, `/api/cuenta/entrar?p=jb`). `/jb/api/google` ata la cuenta
  de Google a un dueño de JBuddys: si ya tenía, vuelve su mascota; si no, se le ata la partida de ese aparato o una nueva. Cada
  aparato tiene su token (`jb_tokens`). En Ajustes está «Salir».
- Sin login: `rezona/sin_login/index.html` abre `/jb/?sl=1` (no pide Google; la mascota queda en el aparato y en el servidor con su
  código). Los dos HTML son sólo la puerta: el juego vive en el servidor, así que todo lo que se agrega o se saca se ve solo, sin
  volver a subir el archivo a Rezona.
- Portada 9:16 para Rezona: `rezona/portada_9x16.jpg` (1080 × 1920). Fondo navideño original hecho con IA (Higgsfield, sin personajes) + las mascotas 3D del juego renderizadas con fondo transparente + logo y botón propios.
