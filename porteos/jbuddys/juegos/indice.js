// los 15 juegos de JBuddys: 7 en pixel art (tu JBuddy con su skin pixel) y 8 en 3D (tu JBuddy en 3D).
// Al principio se juegan los 3 primeros; el resto se destraba con el nivel del JBuddy (nivel).
// Cada archivo exporta: async function jugar({ contenedor, mascota: { id, nombre, fase, glb, pixel }, sonido }) → { puntos, plata }
//   contenedor: un div a pantalla completa (390×844 lógico, escalado); el juego dibuja adentro y limpia todo al terminar.
//   pixel: 'pixel/<id>.png' (tira de 8 cuadros cuadrados, lado = alto de la imagen (hoy 64×64): quieto0, quieto1, corre0..3, salta, cae); glb: el modelo 3D de su fase.
export const JUEGOS = [
  { id: 'atrapa', nombre: 'Atrapá la comida', tipo: 'pixel', archivo: './pixel/atrapa.js', nivel: 1 },
  { id: 'carrera', nombre: 'Carrera de vereda', tipo: 'pixel', archivo: './pixel/carrera.js', nivel: 1 },
  { id: 'saltos', nombre: 'Salto a las nubes', tipo: 'pixel', archivo: './pixel/saltos.js', nivel: 1 },
  { id: 'bolos', nombre: 'Bolos de juguete', tipo: '3d', archivo: './d3/bolos.js', nivel: 2 },
  { id: 'memoria', nombre: 'Memoria pixel', tipo: 'pixel', archivo: './pixel/memoria.js', nivel: 3 },
  { id: 'aro', nombre: 'Embocá la pelota', tipo: '3d', archivo: './d3/aro.js', nivel: 4 },
  { id: 'pesca', nombre: 'Pesca en el lago', tipo: 'pixel', archivo: './pixel/pesca.js', nivel: 5 },
  { id: 'torre', nombre: 'Torre de bloques', tipo: '3d', archivo: './d3/torre.js', nivel: 6 },
  { id: 'galletitas', nombre: 'Tren de galletitas', tipo: 'pixel', archivo: './pixel/galletitas.js', nivel: 7 },
  { id: 'trineo', nombre: 'Bajada en trineo', tipo: '3d', archivo: './d3/trineo.js', nivel: 8 },
  { id: 'topos', nombre: 'Tocá los bichitos', tipo: 'pixel', archivo: './pixel/topos.js', nivel: 9 },
  { id: 'golf', nombre: 'Mini golf en casa', tipo: '3d', archivo: './d3/golf.js', nivel: 10 },
  { id: 'burbujas', nombre: 'Reventá burbujas', tipo: '3d', archivo: './d3/burbujas.js', nivel: 11 },
  { id: 'esquiva', nombre: 'Esquivá la lluvia', tipo: '3d', archivo: './d3/esquiva.js', nivel: 12 },
  { id: 'equilibrio', nombre: 'Equilibrio', tipo: '3d', archivo: './d3/equilibrio.js', nivel: 13 },
];
export async function cargarJuego(j) { return import(new URL(j.archivo, import.meta.url).href); }
