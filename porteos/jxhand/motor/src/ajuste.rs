//! El ajuste de la mano en el espacio: junta lo que la red ve bien (los 21 puntos en la imagen) con lo que se sabe de
//! cualquier mano (el largo de los huesos y la forma rígida de la palma) y con la cámara de verdad (perspectiva completa),
//! y saca los 21 puntos en metros frente a la cámara.
//!
//! Por qué: la red da también puntos «en metros», pero con la profundidad aplastada y girados como si la mano estuviera
//! siempre en el centro de la imagen. Medido contra 1725 cuadros con la verdad en 3D (HanCo, 40 grabaciones): el giro de
//! la palma se equivocaba 27° (mediana) y con el ajuste, 16°; la duda en la distancia pasó de 25–30 % a 14 %.
//!
//! Cómo: mínimos cuadrados (Gauss-Newton) sobre los 21 puntos y un corrimiento, con tres clases de resortes:
//!   1. la proyección de cada punto tiene que caer donde lo vio la red (con pesos robustos: un punto disparatado no
//!      arrastra a los demás);
//!   2. los 20 huesos y 9 distancias de la palma tienen que medir lo que miden en una mano;
//!   3. la forma se tiene que parecer a la que dio la red, más floja en profundidad (que es donde la red duda).
//! La palma va con las proporciones de la anatomía (radiografías: Buryanov y Kotiuk, 2010); los dedos, con las de la
//! red, que marca los nudillos sobre la piel, corregidas con TU mano (`esqueleto::Calibracion`).
use crate::esqueleto::V3;
use crate::mano::{Roi, P3, PUNTOS};

/// la cámara: foco y centro, en píxeles de la imagen que mira el motor
#[derive(Clone, Copy, Debug)]
pub struct Lente { pub fx: f32, pub fy: f32, pub cx: f32, pub cy: f32 }
impl Lente {
    pub fn de_fov(w: usize, h: usize, fov_grados: f32) -> Lente { let f = (w as f32 / 2.0) / (fov_grados.to_radians() / 2.0).tan(); Lente { fx: f, fy: f, cx: w as f32 / 2.0, cy: h as f32 / 2.0 } }
    pub fn proyectar(&self, p: V3) -> (f32, f32) { let k = 1.0 / p.z.max(0.02); (self.fx * p.x * k + self.cx, self.fy * p.y * k + self.cy) }
}

/// las distancias que se cuidan: los 20 huesos (como `esqueleto::HUESOS`) y 9 de la palma
pub const PARES: [(usize, usize); 29] = [(0, 1), (1, 2), (2, 3), (3, 4), (0, 5), (5, 6), (6, 7), (7, 8), (0, 9), (9, 10), (10, 11), (11, 12), (0, 13), (13, 14), (14, 15), (15, 16), (0, 17), (17, 18), (18, 19), (19, 20),
    (5, 9), (9, 13), (13, 17), (5, 17), (5, 13), (9, 17), (1, 5), (1, 9), (1, 17)];
/// la mano de un adulto promedio (metros): 18,3 cm de la muñeca a la punta del medio
pub const PROMEDIO: [f32; 29] = [0.0380, 0.0300, 0.0330, 0.0265, 0.0920, 0.0253, 0.0213, 0.0245, 0.0900, 0.0302, 0.0261, 0.0245, 0.0840, 0.0258, 0.0236, 0.0220, 0.0800, 0.0197, 0.0195, 0.0166,
    0.0220, 0.0200, 0.0190, 0.0580, 0.0410, 0.0385, 0.0420, 0.0550, 0.0750];
/// los huesos que se calibran con cada persona (las falanges)
pub const fn es_falange(i: usize) -> bool { i < 20 && i % 4 != 0 }
pub const LARGO_MANO: f32 = 0.183;

const N: usize = 66;
// cuánto se le cree a cada cosa
const S_PX: f32 = 0.03 / 2.6; // la red en la imagen: 3 % de la palma (el cuadrado mide unas 2,6 palmas)
const S_HUESO: f32 = 0.0018; // m
const S_FORMA: (f32, f32) = (0.012, 0.020); // m, de costado y en profundidad

/// el giro que lleva el eje de la cámara (z) a la dirección en la que se ve la mano. La red mira un recorte y no sabe en
/// qué parte de la imagen estaba: una mano en el borde se ve «de costado» sin haber girado
pub fn giro_rayo(l: &Lente, u: f32, v: f32) -> [V3; 3] {
    let r = V3::n((u - l.cx) / l.fx, (v - l.cy) / l.fy, 1.0).unit();
    // Rodrigues con eje z × r = (−ry, rx, 0) y coseno rz (rz > 0 siempre)
    let k = 1.0 / (1.0 + r.z);
    [V3::n(1.0 - r.x * r.x * k, -r.x * r.y * k, r.x), V3::n(-r.x * r.y * k, 1.0 - r.y * r.y * k, r.y), V3::n(-r.x, -r.y, r.z)]
}
#[inline]
pub fn aplicar(m: &[V3; 3], v: V3) -> V3 { V3::n(m[0].punto(v), m[1].punto(v), m[2].punto(v)) }

/// lo que sale: los puntos en metros frente a la cámara y cuánto quedó sin explicar (en palmas: 0,03 es bueno)
#[derive(Clone, Copy, Debug)]
pub struct Ajustada { pub p: [V3; PUNTOS], /** la forma que dio la red, ya girada al rayo de la cámara (desde la muñeca) */ pub forma: [V3; PUNTOS], pub error: f32 }

/// `largos`: los de esta mano (en el orden de `PARES`). `antes`: los puntos del cuadro anterior, si la mano se venía
/// siguiendo (sólo para arrancar cerca y terminar en menos vueltas: no frena el movimiento)
pub fn ajustar(img: &[P3; PUNTOS], mundo: &[P3; PUNTOS], roi: &Roi, l: &Lente, largos: &[f32; 29], antes: Option<&[V3; PUNTOS]>, vueltas: usize) -> Ajustada {
    let giro = giro_rayo(l, roi.cx, roi.cy);
    let forma: [V3; PUNTOS] = std::array::from_fn(|i| aplicar(&giro, V3::n(mundo[i].x - mundo[0].x, mundo[i].y - mundo[0].y, mundo[i].z - mundo[0].z)));
    // arranque: la forma de la red puesta a la distancia que da su tamaño en la imagen
    let (mut mi, mut mf) = ((0f32, 0f32), V3::default());
    for i in 0..PUNTOS { mi.0 += img[i].x / 21.0; mi.1 += img[i].y / 21.0; mf = mf.mas(forma[i].por(1.0 / 21.0)); }
    let (mut si, mut sf) = (0f32, 0f32);
    for i in 0..PUNTOS { si += (img[i].x - mi.0).powi(2) + (img[i].y - mi.1).powi(2); sf += (forma[i].x - mf.x).powi(2) + (forma[i].y - mf.y).powi(2); }
    let z = (l.fx * (sf / si.max(1e-6)).sqrt()).clamp(0.05, 5.0);
    let centro = V3::n((mi.0 - l.cx) / l.fx * z, (mi.1 - l.cy) / l.fy * z, z);
    let mut p: [V3; PUNTOS] = std::array::from_fn(|i| centro.mas(forma[i].menos(mf)));
    if let Some(a) = antes {
        // la del cuadro anterior corrida hasta donde está ahora, a mitad de camino con la de la red
        let (mut ma, mut mb) = (V3::default(), (0f32, 0f32));
        for q in a { ma = ma.mas(q.por(1.0 / 21.0)); let (u, v) = l.proyectar(*q); mb.0 += u / 21.0; mb.1 += v / 21.0; }
        let mut sa = 0f32; for q in a { let (u, v) = l.proyectar(*q); sa += (u - mb.0).powi(2) + (v - mb.1).powi(2); }
        let za = (ma.z * (sa / si.max(1e-6)).sqrt()).clamp(0.05, 5.0);
        let ca = V3::n((mi.0 - l.cx) / l.fx * za, (mi.1 - l.cy) / l.fy * za, za);
        for i in 0..PUNTOS { p[i] = ca.mas(forma[i].menos(mf).por(0.5)).mas(a[i].menos(ma).por(0.5)); }
    }
    let mut t = p[0];
    let s_px = (roi.lado * S_PX).max(0.5);
    // los pesos de la forma en ejes de la cámara: G · diag(1/s²) · Gᵀ
    let (wa, wz) = (1.0 / (S_FORMA.0 * S_FORMA.0), 1.0 / (S_FORMA.1 * S_FORMA.1));
    let d = [wa, wa, wz]; let g = [[giro[0].x, giro[0].y, giro[0].z], [giro[1].x, giro[1].y, giro[1].z], [giro[2].x, giro[2].y, giro[2].z]];
    let mut wf = [[0f32; 3]; 3];
    for a in 0..3 { for b in 0..3 { for k in 0..3 { wf[a][b] += g[a][k] * d[k] * g[b][k]; } } }
    let mut m = vec![0f64; N * N]; let mut b; let mut error = 0f32;
    for vuelta in 0..vueltas {
        m.iter_mut().for_each(|x| *x = 0.0); b = [0.0; N]; error = 0.0;
        // 1) la imagen
        for i in 0..PUNTOS {
            let q = p[i]; let iz = 1.0 / q.z.max(0.03); let k = i * 3;
            let ru = (l.fx * q.x * iz + l.cx - img[i].x) / s_px; let rv = (l.fy * q.y * iz + l.cy - img[i].y) / s_px;
            let r = (ru * ru + rv * rv).sqrt(); error += r;
            let w = if r > 2.0 { 2.0 / r } else { 1.0 };
            let ju = [l.fx * iz / s_px, 0.0, -l.fx * q.x * iz * iz / s_px]; let jv = [0.0, l.fy * iz / s_px, -l.fy * q.y * iz * iz / s_px];
            for a in 0..3 { for c in 0..3 { m[(k + a) * N + k + c] += (w * (ju[a] * ju[c] + jv[a] * jv[c])) as f64; } b[k + a] -= (w * (ju[a] * ru + jv[a] * rv)) as f64; }
        }
        // 2) los huesos
        for (e, &(i, j)) in PARES.iter().enumerate() {
            let v = p[j].menos(p[i]); let largo = v.largo().max(1e-6); let u = v.por(1.0 / largo); let u = [u.x, u.y, u.z];
            let w = 1.0 / (S_HUESO * S_HUESO); let r = largo - largos[e]; let (ki, kj) = (i * 3, j * 3);
            for a in 0..3 {
                for c in 0..3 { let x = (w * u[a] * u[c]) as f64; m[(ki + a) * N + ki + c] += x; m[(kj + a) * N + kj + c] += x; m[(ki + a) * N + kj + c] -= x; m[(kj + a) * N + ki + c] -= x; }
                let x = (w * r * u[a]) as f64; b[ki + a] += x; b[kj + a] -= x;
            }
        }
        // 3) la forma que dio la red
        for i in 0..PUNTOS {
            let dif = p[i].menos(t).menos(forma[i]); let dif = [dif.x, dif.y, dif.z]; let k = i * 3; let kt = 63;
            for a in 0..3 {
                let mut x = 0f32;
                for c in 0..3 { let w = wf[a][c]; x += w * dif[c]; let w = w as f64; m[(k + a) * N + k + c] += w; m[(kt + a) * N + kt + c] += w; m[(k + a) * N + kt + c] -= w; m[(kt + a) * N + k + c] -= w; }
                b[k + a] -= x as f64; b[kt + a] += x as f64;
            }
        }
        for i in 0..N { m[i * N + i] += 1.0; }
        if !resolver(&mut m, &mut b) { break; }
        // (el paso, con tope: 4 cm por vuelta)
        let mut mayor = 0f64;
        for i in 0..PUNTOS { let k = i * 3; let c = |x: f64| x.clamp(-0.04, 0.04) as f32; p[i] = p[i].mas(V3::n(c(b[k]), c(b[k + 1]), c(b[k + 2]))); p[i].z = p[i].z.max(0.04); for a in 0..3 { mayor = mayor.max(b[k + a].abs()); } }
        t = t.mas(V3::n(b[63] as f32, b[64] as f32, b[65] as f32));
        if mayor < 2e-4 && vuelta > 0 { break; }
    }
    Ajustada { p, forma, error: error / 21.0 * 0.03 }
}

/// resuelve M x = b por Cholesky (M simétrica y definida positiva); x queda en b. Saltea los ceros: la matriz casi no
/// tiene (cada punto se junta sólo con sus vecinos)
fn resolver(m: &mut [f64], b: &mut [f64; N]) -> bool {
    for j in 0..N {
        // columna j de L (se guarda por filas en el triángulo de abajo)
        let (arriba, resto) = m.split_at_mut(j * N);
        let _ = arriba;
        let mut s = resto[j]; for k in 0..j { s -= resto[k] * resto[k]; }
        if !(s > 0.0) || !s.is_finite() { return false; }
        let dj = s.sqrt(); let inv = 1.0 / dj; resto[j] = dj;
        let (fj, abajo) = resto.split_at_mut(N);
        // (dónde empieza lo que no es cero en la fila j)
        let ini = fj[..j].iter().position(|x| *x != 0.0).unwrap_or(j);
        for i in 0..N - 1 - j {
            let fi = &mut abajo[i * N..i * N + j + 1];
            let mut s = fi[j]; for (x, y) in fi[ini..j].iter().zip(&fj[ini..j]) { s -= x * y; }
            fi[j] = s * inv;
        }
    }
    for i in 0..N { let mut s = b[i]; for k in 0..i { s -= m[i * N + k] * b[k]; } b[i] = s / m[i * N + i]; }
    for i in (0..N).rev() { let mut s = b[i]; for k in i + 1..N { s -= m[k * N + i] * b[k]; } b[i] = s / m[i * N + i]; }
    b.iter().all(|x| x.is_finite())
}

#[cfg(test)]
mod prueba {
    use super::*;
    /// una mano armada con los largos promedio (los dedos en abanico y un poco doblados), girada y puesta en un lugar
    fn mano(giro: f32, lugar: V3) -> [V3; PUNTOS] {
        let base = [V3::n(0.0, 0.0, 0.0), V3::n(0.030, -0.023, 0.004), V3::n(0.052, -0.043, 0.010), V3::n(0.069, -0.068, 0.018), V3::n(0.082, -0.090, 0.020),
            V3::n(0.027, -0.088, 0.0), V3::n(0.030, -0.112, 0.008), V3::n(0.031, -0.130, 0.018), V3::n(0.031, -0.150, 0.032), V3::n(0.005, -0.090, 0.0), V3::n(0.005, -0.118, 0.010), V3::n(0.005, -0.141, 0.022), V3::n(0.005, -0.161, 0.036),
            V3::n(-0.015, -0.083, 0.002), V3::n(-0.017, -0.107, 0.011), V3::n(-0.018, -0.127, 0.023), V3::n(-0.018, -0.144, 0.037), V3::n(-0.033, -0.073, 0.004), V3::n(-0.038, -0.091, 0.010), V3::n(-0.041, -0.108, 0.018), V3::n(-0.043, -0.122, 0.027)];
        let (c, s) = (giro.cos(), giro.sin());
        std::array::from_fn(|i| { let q = base[i]; lugar.mas(V3::n(c * q.x + s * q.z, q.y, -s * q.x + c * q.z)) })
    }
    fn largos_de(p: &[V3; PUNTOS]) -> [f32; 29] { std::array::from_fn(|e| p[PARES[e].1].menos(p[PARES[e].0]).largo()) }
    /// con puntos perfectos en la imagen, una red que aplasta la profundidad a la mitad y no sabe de perspectiva, el
    /// ajuste tiene que devolver la mano donde está
    #[test]
    fn recupera_la_mano() {
        let l = Lente { fx: 480.0, fy: 480.0, cx: 240.0, cy: 320.0 };
        for (giro, lugar) in [(0.0, V3::n(0.0, 0.05, 0.45)), (0.7, V3::n(0.12, 0.0, 0.5)), (-0.9, V3::n(-0.1, 0.12, 0.4))] {
            let v = mano(giro, lugar); let lar = largos_de(&v);
            let img: [P3; PUNTOS] = std::array::from_fn(|i| { let (x, y) = l.proyectar(v[i]); P3 { x, y, z: 0.0 } });
            let roi = crate::mano::roi_de_puntos(&img); let g = giro_rayo(&l, roi.cx, roi.cy);
            // lo que daría la red: la forma vista desde el rayo de la mano (Gᵀ), con la profundidad ×0,5
            let red: [P3; PUNTOS] = std::array::from_fn(|i| { let q = v[i].menos(v[0]); P3 { x: g[0].x * q.x + g[1].x * q.y + g[2].x * q.z, y: g[0].y * q.x + g[1].y * q.y + g[2].y * q.z, z: 0.5 * (g[0].z * q.x + g[1].z * q.y + g[2].z * q.z) } });
            let a = ajustar(&img, &red, &roi, &l, &lar, None, 12);
            let e = (0..PUNTOS).map(|i| a.p[i].menos(v[i]).largo()).sum::<f32>() / 21.0;
            let ingenuo = (0..PUNTOS).map(|i| V3::de(&red[i]).menos(v[i].menos(v[0])).largo()).sum::<f32>() / 21.0;
            println!("giro {giro}: {:.1} mm (la red sola {:.1} mm sin contar dónde está)", e * 1e3, ingenuo * 1e3);
            assert!(e < 0.012, "error {e}");
            assert!((a.p[9].z - v[9].z).abs() < 0.015);
        }
    }
    #[test]
    fn rayo_es_un_giro() {
        let l = Lente { fx: 480.0, fy: 480.0, cx: 240.0, cy: 320.0 };
        let g = giro_rayo(&l, 400.0, 100.0); let z = aplicar(&g, V3::n(0.0, 0.0, 1.0)); let r = V3::n(160.0 / 480.0, -220.0 / 480.0, 1.0).unit();
        assert!(z.menos(r).largo() < 1e-5); assert!((g[0].cruz(g[1]).menos(g[2])).largo() < 1e-5);
    }
}
