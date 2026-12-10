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

pub fn sub(a: V3, b: V3) -> V3 { [a[0] - b[0], a[1] - b[1], a[2] - b[2]] }
pub fn add(a: V3, b: V3) -> V3 { [a[0] + b[0], a[1] + b[1], a[2] + b[2]] }
pub fn esc(a: V3, k: f32) -> V3 { [a[0] * k, a[1] * k, a[2] * k] }
pub fn cruz(a: V3, b: V3) -> V3 { [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]] }
pub fn punto(a: V3, b: V3) -> f32 { a[0] * b[0] + a[1] * b[1] + a[2] * b[2] }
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
    /// (ojo: el motor no descarta caras traseras, pero el sombreado da vuelta la normal de lo que se ve de atrás: todo
    /// va en sentido antihorario visto desde afuera, o la luz sale al revés)
    /// un tubo que sigue `pts` (cerrado: vuelve al primero). `refs`: para cada punto, hacia dónde mira el lado u = 0 de la
    /// vuelta (la normal de la superficie que recorre); u da la vuelta al tubo y v avanza en metros
    pub fn tubo(&mut self, pts: &[V3], refs: &[V3], r: f32, lados: u32, cerrado: bool) {
        let n = pts.len(); if n < 2 { return; }
        let k0 = self.p.len() as u32; let filas = if cerrado { n + 1 } else { n }; let mut largo = 0.0;
        for f in 0..filas {
            let i = f % n;
            let (a, b) = if cerrado { (pts[(i + n - 1) % n], pts[(i + 1) % n]) } else { (pts[i.saturating_sub(1)], pts[(i + 1).min(n - 1)]) };
            let t = norm(sub(b, a)); let rf = refs[i];
            let ax = norm(sub(rf, esc(t, punto(rf, t)))); let bx = cruz(t, ax);
            if f > 0 { let d = sub(pts[i], pts[(f - 1) % n]); largo += punto(d, d).sqrt(); }
            for l in 0..=lados {
                let th = l as f32 / lados as f32 * std::f32::consts::TAU; let d = add(esc(ax, th.cos()), esc(bx, th.sin()));
                self.p.push(add(pts[i], esc(d, r))); self.n.push(d); self.uv.push([l as f32 / lados as f32, largo]);
            }
        }
        let fila = lados + 1;
        for f in 0..filas as u32 - 1 { for l in 0..lados {
            let a = k0 + f * fila + l; let b = a + fila;
            self.i.extend_from_slice(&[a, a + 1, b, a + 1, b + 1, b]);
        } }
    }
    /// caja redondeada: centro c, tamaño s, radio de los bordes r (m pasos por curva), `dentro` divisiones de lo plano
    /// (para deformarlo), rotación rt. `def` deforma cada punto en coordenadas locales (almohadas, acolchados); después de
    /// deformar, `suavizar` rehace las normales. Las caras van en sentido antihorario visto desde afuera
    pub fn caja_redonda(&mut self, c: V3, s: V3, r: f32, m: u32, dentro: u32, rt: &[[f32; 3]; 3], def: &dyn Fn(V3) -> V3) {
        let h = esc(s, 0.5); let r = r.min(h[0]).min(h[1]).min(h[2]).max(1e-4); let m = m.max(1); let d = dentro.max(1);
        let ejes: Vec<Vec<f32>> = (0..3).map(|k| {
            let hi = h[k] - r; let mut v = vec![];
            for j in (1..=m).rev() { v.push(-hi - r * (j as f32 / m as f32 * std::f32::consts::FRAC_PI_4).tan()); }
            for j in 0..=d { v.push(-hi + 2.0 * hi * j as f32 / d as f32); }
            for j in 1..=m { v.push(hi + r * (j as f32 / m as f32 * std::f32::consts::FRAC_PI_4).tan()); }
            v
        }).collect();
        for ax in 0..3 { for sg in [1.0f32, -1.0] {
            let (a1, a2) = if sg > 0.0 { ((ax + 1) % 3, (ax + 2) % 3) } else { ((ax + 2) % 3, (ax + 1) % 3) };
            let (e1, e2) = (&ejes[a1], &ejes[a2]); let k0 = self.p.len() as u32;
            for &y in e2 { for &x in e1 {
                let mut q = [0.0; 3]; q[ax] = sg * h[ax]; q[a1] = x; q[a2] = y;
                let inn = [0, 1, 2].map(|k| q[k].clamp(-(h[k] - r), h[k] - r));
                let n = norm(sub(q, inn)); let p = def(add(inn, esc(n, r)));
                self.p.push(add(rot(rt, p), c)); self.n.push(rot(rt, n)); self.uv.push([p[a1] * 2.0, p[a2] * 2.0]);
            } }
            let nx = e1.len() as u32;
            for j in 0..e2.len() as u32 - 1 { for i in 0..nx - 1 {
                let a = k0 + j * nx + i;
                self.i.extend_from_slice(&[a, a + 1, a + nx + 1, a, a + nx + 1, a + nx]);
            } }
        } }
    }
    /// escala los vértices desde k0 (alrededor del origen), con las normales corregidas
    pub fn escalar(&mut self, k0: usize, s: V3) {
        for k in k0..self.p.len() {
            let (p, n) = (self.p[k], self.n[k]);
            self.p[k] = [p[0] * s[0], p[1] * s[1], p[2] * s[2]]; self.n[k] = norm([n[0] / s[0], n[1] / s[1], n[2] / s[2]]);
        }
    }
    /// rehace las normales (suaves, soldando los puntos que coinciden) de los vértices desde k0, con los triángulos desde i0
    pub fn suavizar(&mut self, k0: usize, i0: usize) {
        let clave = |p: V3| [(p[0] * 1e4).round() as i32, (p[1] * 1e4).round() as i32, (p[2] * 1e4).round() as i32];
        let mut acc: std::collections::HashMap<[i32; 3], V3> = std::collections::HashMap::new();
        for t in self.i[i0..].chunks(3) {
            let (a, b, c) = (self.p[t[0] as usize], self.p[t[1] as usize], self.p[t[2] as usize]);
            let n = cruz(sub(b, a), sub(c, a));
            for &v in t { let e = acc.entry(clave(self.p[v as usize])).or_insert([0.0; 3]); *e = add(*e, n); }
        }
        for k in k0..self.p.len() { if let Some(n) = acc.get(&clave(self.p[k])) { self.n[k] = norm(*n); } }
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
