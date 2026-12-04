// Datos chicos de JBuddys para el bot: los nombres (de porteos/jbuddys/mascotas.js) y un emoji para cada uno.
export const MASCOTAS = {
  morty: ['Morty', '😅'], rick: ['Rick', '🧪'], steven: ['Steven', '⭐'], hello_kitty: ['Hello Kitty', '🎀'], cinnamoroll: ['Cinnamoroll', '☁️'],
  marshmello: ['Marshmello', '🍡'], my_melody: ['My Melody', '🐰'], messi: ['Messi', '⚽'], mrbeast: ['MrBeast', '💰'], mr_bean: ['Mr. Bean', '🤪'],
  tung_tung_sahur: ['Tung Tung Sahur', '🪵'], keys: ['Keys', '🔑'], pusheen: ['Pusheen', '🐱'], gato_oiia: ['Gato OIIA', '😹'],
  steve_minecraft: ['Steve', '⛏️'], no_signal: ['No Signal', '📺'], astronauta_pelado: ['Astronauta Pelado', '🧑‍🚀'],
  astronauta_serio: ['Astronauta Serio', '🧑‍🚀'], astronauta_colorado: ['Astronauta Colorado', '🧑‍🚀'], astronauta_lentes: ['Astronauta Lentes', '🧑‍🚀'],
  astronauta_sonriente: ['Astronauta Sonriente', '🧑‍🚀'],
};
export const MASCOTAS_NOMBRES = Object.values(MASCOTAS).map((m) => m[0]);
export const emojiDe = (id) => (MASCOTAS[id] ? MASCOTAS[id][1] : '🐾');
export const FASES = ['🥚', '🐣', '🦋'];   // fase 1, 2 y 3
