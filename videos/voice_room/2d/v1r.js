// Video 1, versión ágil (≈20 s): la misma historia contada al hueso. Reusa las escenas de v1.js con otro tiempo.
(() => {
const V = window.VIDEO, P = 60 / V.ppm, de = id => V.escenas.find(e => e.id === id), S = [];
// mapa por tramos: [[tiempo nuevo, tiempo de la escena original]…]
const tramos = L => x => { let i = 1; while (i < L.length - 1 && L[i][0] < x) i++; const [a, u] = L[i - 1], [b, v] = L[i]; return Math.max(0, u + (v - u) * (x - a) / (b - a)); }, desde = (t, vel = 1) => x => t + x * vel;
let a = 0; const pon = (id, n, o = {}) => { S.push({ ...de(id), a, b: a + n, ...o }); a += n; };
pon('S1', 5); pon('S2', 3);                                                        // «everyone can play pool… except HIM»
pon('L2', 3, { mapa: desde(.95) }); pon('S3', 2); pon('S5', 1, { mapa: desde(.18) }); pon('S7', 2);
pon('S8', 3, { mapa: desde(1.37) }); pon('S9', 3); pon('S10', 2.8, {}); pon('S11', 2.2, { mapa: desde(.55) });   // entra la 8, festeja, Rezo no entiende
pon('B1', 9, { mapa: tramos([[0, 4.3 * P], [1.04, 7.3 * P], [1.16, 7.3 * P + 1.33], [2.305, 14.4 * P], [3.2, 14.4 * P + .76]]) });
pon('R1', 6, { mapa: tramos([[0, 0], [.42, .42], [1.45, 6 * P], [3, 6 * P + 1.55]]) });
pon('M1', 3); pon('M2', 3, { mapa: desde(0, 1.15) }); pon('M3', 3, { mapa: desde(0, 1.3) }); pon('S18', 6);
V.escenas = S; V.rutas = { amigosS1: .35, subsS1: [[0, [['everyone', 0]]], [.40, [['can', .40], ['play', .78]]], [1.05, [['pool…', 1.05, 1]]]] };
})();
