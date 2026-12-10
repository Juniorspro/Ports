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
    pub fn cilindro(&mut self, c: V3, r: f32, l: f32, eje: V3, lados: u32) { self.cilindro_t(c, r, r, l, eje, lados, false) }
    /// cilindro (o cono truncado: radio de abajo r0 y de arriba r1) con normales suaves y, si `tapas`, cerrado en las puntas
    pub fn cilindro_t(&mut self, c: V3, r0: f32, r1: f32, l: f32, eje: V3, lados: u32, tapas: bool) {
        let (k0, i0) = (self.p.len(), self.i.len());
        let e = norm(eje); let a = norm(if e[1].abs() < 0.9 { cruz(e, [0.0, 1.0, 0.0]) } else { cruz(e, [1.0, 0.0, 0.0]) }); let b = cruz(e, a);
        let (bajo, alto) = (sub(c, esc(e, l / 2.0)), add(c, esc(e, l / 2.0)));
        let inc = (r0 - r1) / l.max(1e-4);
        for k in 0..=lados {
            let t = k as f32 / lados as f32 * std::f32::consts::TAU; let d = add(esc(a, t.cos()), esc(b, t.sin()));
            let n = norm(add(d, esc(e, inc)));
            self.p.push(add(bajo, esc(d, r0))); self.n.push(n); self.uv.push([k as f32 / lados as f32, 1.0]);
            self.p.push(add(alto, esc(d, r1))); self.n.push(n); self.uv.push([k as f32 / lados as f32, 0.0]);
        }
        for k in 0..lados { let q = k0 as u32 + k * 2; self.i.extend_from_slice(&[q, q + 2, q + 3, q, q + 3, q + 1]); }
        if tapas {
            for (p0, r, s) in [(bajo, r0, -1.0f32), (alto, r1, 1.0)] {
                let kc = self.p.len() as u32; self.p.push(p0); self.n.push(esc(e, s)); self.uv.push([0.5, 0.5]);
                for k in 0..=lados { let t = k as f32 / lados as f32 * std::f32::consts::TAU; let d = add(esc(a, t.cos()), esc(b, t.sin()));
                    self.p.push(add(p0, esc(d, r))); self.n.push(esc(e, s)); self.uv.push([0.5 + 0.5 * t.cos(), 0.5 + 0.5 * t.sin()]); }
                for k in 0..lados { self.i.extend_from_slice(&[kc, kc + 1 + k, kc + 2 + k]); }
            }
        }
        self.orientar(k0, i0);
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
    /// gira (r) y mueve (t) los vértices desde k0
    pub fn transformar(&mut self, k0: usize, r: &[[f32; 3]; 3], t: V3) {
        for k in k0..self.p.len() { self.p[k] = add(rot(r, self.p[k]), t); self.n[k] = rot(r, self.n[k]); }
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
    /// lee una malla JXM1 (de herramientas/deco.py): 'JXM1', u32 vértices, u32 índices, f32 pos[3v], normal[3v], uv[2v], u32 índices
    pub fn leer_jxm1(b: &[u8]) -> Constructor {
        let u = |o: usize| u32::from_le_bytes([b[o], b[o + 1], b[o + 2], b[o + 3]]);
        let f = |o: usize| f32::from_le_bytes([b[o], b[o + 1], b[o + 2], b[o + 3]]);
        assert!(&b[0..4] == b"JXM1", "no es JXM1");
        let (nv, ni) = (u(4) as usize, u(8) as usize); let (op, on, ou, oi) = (12, 12 + nv * 12, 12 + nv * 24, 12 + nv * 32);
        Constructor {
            p: (0..nv).map(|k| [f(op + k * 12), f(op + k * 12 + 4), f(op + k * 12 + 8)]).collect(),
            n: (0..nv).map(|k| [f(on + k * 12), f(on + k * 12 + 4), f(on + k * 12 + 8)]).collect(),
            uv: (0..nv).map(|k| [f(ou + k * 8), f(ou + k * 8 + 4)]).collect(),
            i: (0..ni).map(|k| u(oi + k * 4)).collect(),
        }
    }
    /// agrega otra malla (desde ya transformada: rotación r, escala e y traslación t)
    pub fn sumar(&mut self, o: &Constructor, r: &[[f32; 3]; 3], e: V3, t: V3) {
        let k0 = self.p.len() as u32;
        for j in 0..o.p.len() {
            let p = o.p[j]; self.p.push(add(rot(r, [p[0] * e[0], p[1] * e[1], p[2] * e[2]]), t));
            let n = o.n[j]; self.n.push(norm(rot(r, [n[0] / e[0], n[1] / e[1], n[2] / e[2]]))); self.uv.push(o.uv[j]);
        }
        self.i.extend(o.i.iter().map(|&i| i + k0));
    }
    /// elipsoide: centro c, radios (a lo largo de x, y, z locales), rotación r; u da la vuelta alrededor del eje x local y
    /// v va de la punta +x (0) a la punta -x (1)
    pub fn elipsoide(&mut self, c: V3, rad: V3, r: &[[f32; 3]; 3], nu: u32, nv: u32) {
        let (k0, i0) = (self.p.len(), self.i.len());
        for i in 0..=nv { for j in 0..=nu {
            let (th, ph) = (i as f32 / nv as f32 * std::f32::consts::PI, j as f32 / nu as f32 * std::f32::consts::TAU);
            let q = [th.cos(), th.sin() * ph.cos(), th.sin() * ph.sin()];
            let p = [q[0] * rad[0], q[1] * rad[1], q[2] * rad[2]];
            self.p.push(add(rot(r, p), c)); self.n.push(rot(r, norm([q[0] / rad[0], q[1] / rad[1], q[2] / rad[2]])));
            self.uv.push([j as f32 / nu as f32, i as f32 / nv as f32]);
        } }
        let fila = nu + 1;
        for i in 0..nv { for j in 0..nu { let a = k0 as u32 + i * fila + j; self.i.extend_from_slice(&[a, a + 1, a + fila + 1, a, a + fila + 1, a + fila]); } }
        self.orientar(k0, i0);
    }
    /// una cápsula (elipsoide estirado) entre dos puntos, de radio r
    pub fn capsula(&mut self, a: V3, b: V3, r: f32) {
        let d = sub(b, a); let l = punto(d, d).sqrt(); let x = norm(d);
        let y = norm(if x[1].abs() < 0.9 { cruz([0.0, 1.0, 0.0], x) } else { cruz([1.0, 0.0, 0.0], x) }); let z = cruz(x, y);
        let rm = [[x[0], y[0], z[0]], [x[1], y[1], z[1]], [x[2], y[2], z[2]]];
        self.elipsoide(esc(add(a, b), 0.5), [l * 0.5 + r, r, r], &rm, 12, 10);
    }
    /// da vuelta los triángulos (desde i0) que quedaron al revés de sus normales: así todo queda antihorario visto
    /// desde afuera sin pensar el orden a mano (el sombreado da vuelta la normal de lo que se ve de atrás)
    pub fn orientar(&mut self, _k0: usize, i0: usize) {
        for t in (i0..self.i.len()).step_by(3) {
            let (a, b, c) = (self.i[t] as usize, self.i[t + 1] as usize, self.i[t + 2] as usize);
            let g = cruz(sub(self.p[b], self.p[a]), sub(self.p[c], self.p[a]));
            let n = add(add(self.n[a], self.n[b]), self.n[c]);
            if punto(g, n) < 0.0 { self.i.swap(t + 1, t + 2); }
        }
    }
    /// un disco (o tapa) en el plano horizontal, mirando hacia arriba (ar = true) o abajo; UV del centro al borde
    pub fn disco(&mut self, c: V3, r: f32, n: u32, ar: bool) {
        let (k0, i0) = (self.p.len(), self.i.len()); let ny = if ar { 1.0 } else { -1.0 };
        self.p.push(c); self.n.push([0.0, ny, 0.0]); self.uv.push([0.5, 0.5]);
        for k in 0..=n { let a = k as f32 / n as f32 * std::f32::consts::TAU; self.p.push([c[0] + r * a.cos(), c[1], c[2] + r * a.sin()]); self.n.push([0.0, ny, 0.0]); self.uv.push([0.5 + 0.5 * a.cos(), 0.5 + 0.5 * a.sin()]); }
        for k in 0..n { self.i.extend_from_slice(&[k0 as u32, k0 as u32 + k + 1, k0 as u32 + k + 2]); }
        self.orientar(k0, i0);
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
