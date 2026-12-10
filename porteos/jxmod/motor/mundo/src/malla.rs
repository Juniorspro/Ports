//! Constructor de mallas al formato de jxmotor (vértice de 14 bytes: posición u16×3 normalizada en la caja de la malla,
//! normal i8×3 + 1 byte, UV en half-float×2). Sirve para cualquier escena hecha por código.
use jxmotor::escena::Malla;

pub type V3 = [f32; 3];

/// float a half-float (IEEE 754 binario16), con redondeo
pub fn f16(v: f32) -> u16 {
    let x = v.to_bits();
    let signo = ((x >> 16) & 0x8000) as u16;
    let e = ((x >> 23) & 0xff) as i32 - 127 + 15;
    let m = x & 0x7f_ffff;
    if e <= 0 {
        if e < -10 { return signo; }
        let mm = (m | 0x80_0000) >> (1 - e) as u32;
        return signo | ((mm + 0x1000) >> 13) as u16;
    }
    if e >= 31 { return signo | 0x7c00; }
    signo | (((e as u32) << 10) + ((m + 0x1000) >> 13)) as u16
}

#[derive(Default, Clone)]
pub struct Constructor { pub p: Vec<V3>, pub n: Vec<V3>, pub uv: Vec<[f32; 2]>, pub i: Vec<u32> }

fn sub(a: V3, b: V3) -> V3 { [a[0] - b[0], a[1] - b[1], a[2] - b[2]] }
fn add(a: V3, b: V3) -> V3 { [a[0] + b[0], a[1] + b[1], a[2] + b[2]] }
fn esc(a: V3, k: f32) -> V3 { [a[0] * k, a[1] * k, a[2] * k] }
fn cruz(a: V3, b: V3) -> V3 { [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]] }
fn punto(a: V3, b: V3) -> f32 { a[0] * b[0] + a[1] * b[1] + a[2] * b[2] }
pub fn norm(a: V3) -> V3 { let l = punto(a, a).sqrt().max(1e-9); esc(a, 1.0 / l) }
/// rota v por la matriz 3x3 r (filas)
pub fn rot(r: &[[f32; 3]; 3], v: V3) -> V3 { [punto(r[0], v), punto(r[1], v), punto(r[2], v)] }
pub fn rot_y(g: f32) -> [[f32; 3]; 3] { let (s, c) = g.to_radians().sin_cos(); [[c, 0.0, s], [0.0, 1.0, 0.0], [-s, 0.0, c]] }
pub fn rot_z(g: f32) -> [[f32; 3]; 3] { let (s, c) = g.to_radians().sin_cos(); [[c, -s, 0.0], [s, c, 0.0], [0.0, 0.0, 1.0]] }
pub fn rot_x(g: f32) -> [[f32; 3]; 3] { let (s, c) = g.to_radians().sin_cos(); [[1.0, 0.0, 0.0], [0.0, c, -s], [0.0, s, c]] }
pub fn mulr(a: &[[f32; 3]; 3], b: &[[f32; 3]; 3]) -> [[f32; 3]; 3] {
    let mut r = [[0.0; 3]; 3];
    for i in 0..3 { for j in 0..3 { r[i][j] = a[i][0] * b[0][j] + a[i][1] * b[1][j] + a[i][2] * b[2][j]; } }
    r
}
pub const ID3: [[f32; 3]; 3] = [[1.0, 0.0, 0.0], [0.0, 1.0, 0.0], [0.0, 0.0, 1.0]];

impl Constructor {
    pub fn nuevo() -> Self { Self::default() }
    pub fn vacio(&self) -> bool { self.i.is_empty() }
    /// un cuadrilátero (p0 p1 p2 p3 en sentido antihorario visto desde la normal)
    pub fn quad(&mut self, p: [V3; 4], n: V3, uv: [[f32; 2]; 4]) {
        let k = self.p.len() as u32;
        for j in 0..4 { self.p.push(p[j]); self.n.push(n); self.uv.push(uv[j]); }
        self.i.extend_from_slice(&[k, k + 1, k + 2, k, k + 2, k + 3]);
    }
    /// caja con centro c, tamaño s, rotación r; UV planar en metros / uvm
    pub fn caja(&mut self, c: V3, s: V3, uvm: f32, r: &[[f32; 3]; 3]) {
        let h = esc(s, 0.5);
        for ax in 0..3 {
            for sg in [-1.0f32, 1.0] {
                let mut n = [0.0; 3]; n[ax] = sg;
                let (u, v): (V3, V3) = if ax == 1 { ([1.0, 0.0, 0.0], [0.0, 0.0, -sg]) } else {
                    let u = if ax == 0 { [0.0, 0.0, -sg] } else { [sg, 0.0, 0.0] }; (u, [0.0, 1.0, 0.0]) };
                let mut p = [[0.0; 3]; 4]; let mut uv = [[0.0; 2]; 4];
                for (j, (a, b)) in [(-1.0, -1.0), (1.0, -1.0), (1.0, 1.0), (-1.0, 1.0)].iter().enumerate() {
                    let q = [n[0] * h[0] + (u[0] * a + v[0] * b) * h[0], n[1] * h[1] + (u[1] * a + v[1] * b) * h[1], n[2] * h[2] + (u[2] * a + v[2] * b) * h[2]];
                    uv[j] = [punto(q, u) / uvm, -punto(q, v) / uvm];
                    p[j] = add(rot(r, q), c);
                }
                self.quad(p, rot(r, n), uv);
            }
        }
    }
    /// cilindro (sin tapas) de radio r y largo l, centrado en c, a lo largo de eje
    pub fn cilindro(&mut self, c: V3, r: f32, l: f32, eje: V3, lados: u32) {
        let e = norm(eje); let a = norm(if e[1].abs() < 0.9 { cruz(e, [0.0, 1.0, 0.0]) } else { cruz(e, [1.0, 0.0, 0.0]) }); let b = cruz(e, a);
        for k in 0..lados {
            let (t0, t1) = (k as f32 / lados as f32 * std::f32::consts::TAU, (k + 1) as f32 / lados as f32 * std::f32::consts::TAU);
            let d0 = add(esc(a, t0.cos()), esc(b, t0.sin())); let d1 = add(esc(a, t1.cos()), esc(b, t1.sin()));
            let (bajo, alto) = (sub(c, esc(e, l / 2.0)), add(c, esc(e, l / 2.0)));
            let (u0, u1) = (k as f32 / lados as f32, (k + 1) as f32 / lados as f32);
            self.quad([add(bajo, esc(d0, r)), add(bajo, esc(d1, r)), add(alto, esc(d1, r)), add(alto, esc(d0, r))], norm(add(d0, d1)), [[u0, 1.0], [u1, 1.0], [u1, 0.0], [u0, 0.0]]);
        }
    }
    /// sube la malla a `datos` (alineada a 4) y devuelve su descripción para la cabecera
    pub fn subir(&self, id: i64, datos: &mut Vec<u8>) -> Malla {
        let mut mn = [f32::MAX; 3]; let mut mx = [f32::MIN; 3];
        for p in &self.p { for k in 0..3 { mn[k] = mn[k].min(p[k]); mx[k] = mx[k].max(p[k]); } }
        let sc = [0, 1, 2].map(|k| (mx[k] - mn[k]).max(1e-4));
        while datos.len() % 4 != 0 { datos.push(0); }
        let vo = datos.len();
        for (j, p) in self.p.iter().enumerate() {
            for k in 0..3 { let q = (((p[k] - mn[k]) / sc[k]) * 65535.0).round().clamp(0.0, 65535.0) as u16; datos.extend_from_slice(&q.to_le_bytes()); }
            let n = norm(self.n[j]);
            for k in 0..3 { datos.push(((n[k] * 127.0).round().clamp(-127.0, 127.0) as i8) as u8); }
            datos.push(0);
            datos.extend_from_slice(&f16(self.uv[j][0]).to_le_bytes()); datos.extend_from_slice(&f16(self.uv[j][1]).to_le_bytes());
        }
        while datos.len() % 4 != 0 { datos.push(0); }
        let io = datos.len(); let i32b = self.p.len() > 65535;
        for &i in &self.i { if i32b { datos.extend_from_slice(&i.to_le_bytes()); } else { datos.extend_from_slice(&(i as u16).to_le_bytes()); } }
        Malla { id, v: self.p.len() as u32, mn, sc, i32: i32b as u8, ni: self.i.len() as u32, vo, io, lo: -1, so: -1, lm: -1 }
    }
    /// la esfera que la envuelve (para el recorte por cámara)
    pub fn esfera(&self) -> [f32; 4] {
        let mut mn = [f32::MAX; 3]; let mut mx = [f32::MIN; 3];
        for p in &self.p { for k in 0..3 { mn[k] = mn[k].min(p[k]); mx[k] = mx[k].max(p[k]); } }
        let c = [0, 1, 2].map(|k| (mn[k] + mx[k]) * 0.5); let r = punto(sub(mx, c), sub(mx, c)).sqrt();
        [c[0], c[1], c[2], r]
    }
}
