//! Las puertas portal de los mapas (linked_portal_door, del addon World Portals de GMod; portales.js): cada una tiene su
//! compañera en otra parte del mapa y al cruzarla de adelante hacia atrás, por adentro de su rectángulo, se sale por la
//! compañera con la misma dirección y velocidad (media vuelta sobre el eje de arriba: se sigue de largo).
use crate::bsp::PortalBsp;

pub type V = [f32; 3];
/// una puerta, su compañera y de qué lado estaba el jugador en el paso anterior (lo de adelante: lx)
#[derive(Clone, Debug)]
pub struct Portal { pub d: PortalBsp, pub b: Option<usize>, lx: Option<f32> }
#[derive(Default)]
pub struct Portales { pub l: Vec<Portal>, pub saltos: u32 }

impl Portales {
    /// portalesMapa
    pub fn nuevo(ps: &[PortalBsp]) -> Portales {
        let l = ps.iter().enumerate().map(|(i, d)| Portal { d: d.clone(), b: ps.iter().enumerate().position(|(j, x)| j != i && x.n == d.par), lx: None }).collect();
        Portales { l, saltos: 0 }
    }
    /// un punto respecto de una puerta: [adelante, derecha, arriba]
    pub fn local(d: &PortalBsp, p: V) -> V { let (x, y, z) = (p[0] - d.o[0], p[1] - d.o[1], p[2] - d.o[2]); [x * d.f[0] + y * d.f[1] + z * d.f[2], x * d.r[0] + y * d.r[1] + z * d.r[2], x * d.u[0] + y * d.u[1] + z * d.u[2]] }
    /// porPunto: lo que está a x delante de A queda a x detrás de la compañera
    pub fn punto(&self, a: usize, p: V) -> V { let l = Self::local(&self.l[a].d, p); let b = &self.l[self.l[a].b.unwrap()].d; [0, 1, 2].map(|k| b.o[k] - b.f[k] * l[0] - b.r[k] * l[1] + b.u[k] * l[2]) }
    /// porDir
    pub fn dir(&self, a: usize, v: V) -> V {
        let d = &self.l[a].d; let (x, y, z) = (v[0] * d.f[0] + v[1] * d.f[1] + v[2] * d.f[2], v[0] * d.r[0] + v[1] * d.r[1] + v[2] * d.r[2], v[0] * d.u[0] + v[1] * d.u[1] + v[2] * d.u[2]);
        let b = &self.l[self.l[a].b.unwrap()].d; [0, 1, 2].map(|k| -b.f[k] * x - b.r[k] * y + b.u[k] * z)
    }
    /// la vista por la puerta de frente más cercana (portalesVista): la proyección `p` con el plano cercano oblicuo puesto en
    /// la compañera × la vista `v` llevada allá; las 4 esquinas de la puerta y el plano de la compañera (n·x + d > 0: lo de
    /// adelante). None si no hay ninguna de frente, cerca (40 m) y en la pantalla
    pub fn vista(&self, p: &[f32; 16], v: &[f32; 16], cam: V) -> Option<([f32; 16], [V; 4], [f32; 4])> {
        use jxmotor::mat;
        let vp = mat::mul(p, v); let mut mejor: Option<(f32, usize)> = None;
        for (i, e) in self.l.iter().enumerate() {
            if e.b.is_none() { continue; } let d = &e.d; let l = Self::local(d, cam);
            let dist = (l[0] * l[0] + l[1] * l[1] + l[2] * l[2]).sqrt(); if l[0] < 0.02 || dist > 40.0 { continue; }
            // (alguna esquina —o el centro— en la pantalla)
            let mut ve = false;
            for (sx, sy) in [(0.0, 0.0), (-1.0, -1.0), (1.0, -1.0), (1.0, 1.0), (-1.0, 1.0)] { let q = [0, 1, 2].map(|k| d.o[k] + d.r[k] * d.w * sx + d.u[k] * d.h * sy);
                let c = mat::por(&vp, [q[0], q[1], q[2], 1.0]); if c[3] > 0.01 && c[0].abs() <= c[3] * 1.05 && c[1].abs() <= c[3] * 1.05 { ve = true; break; } }
            if ve && mejor.map_or(true, |m| dist < m.0) { mejor = Some((dist, i)); }
        }
        let (_, i) = mejor?; let a = &self.l[i].d; let b = &self.l[self.l[i].b?].d;
        // (lo de B, llevado a A: x = A.o + Qᵀ(x' − B.o), con Q = [−B.f, −B.r, B.u]·[A.f, A.r, A.u]ᵀ)
        let cols = [[-b.f[0], -b.f[1], -b.f[2]], [-b.r[0], -b.r[1], -b.r[2]], b.u];
        let ej = [a.f, a.r, a.u];
        let mut q = [[0f32; 3]; 3]; for r in 0..3 { for c in 0..3 { q[r][c] = (0..3).map(|k| cols[k][r] * ej[k][c]).sum(); } }
        // (Qᵀ en columnas: la columna c de Qᵀ es la fila c de Q)
        let mut minv = mat::id(); for c in 0..3 { for r in 0..3 { minv[c * 4 + r] = q[c][r]; } }
        for r in 0..3 { minv[12 + r] = a.o[r] - (0..3).map(|k| q[k][r] * b.o[k]).sum::<f32>(); }
        let v2 = mat::mul(v, &minv);
        // (el plano de la compañera en la cámara llevada allá, un poco hacia atrás para no cortar el marco)
        let n = b.f; let dw = -(n[0] * b.o[0] + n[1] * b.o[1] + n[2] * b.o[2]) + 0.02;
        let nc = [0, 1, 2].map(|r| v2[r] * n[0] + v2[4 + r] * n[1] + v2[8 + r] * n[2]);
        let po = mat::por(&v2, [b.o[0] - n[0] * 0.02, b.o[1] - n[1] * 0.02, b.o[2] - n[2] * 0.02, 1.0]);
        let cc = [nc[0], nc[1], nc[2], -(nc[0] * po[0] + nc[1] * po[1] + nc[2] * po[2])];
        // (Lengyel: el plano cercano de la proyección pasa a ser ese)
        let mut pp = *p;
        if cc[3] < 0.0 {
            let sg = |x: f32| if x > 0.0 { 1.0 } else if x < 0.0 { -1.0 } else { 0.0 };
            let qv = [(sg(cc[0]) + pp[8]) / pp[0], (sg(cc[1]) + pp[9]) / pp[5], -1.0, (1.0 + pp[10]) / pp[14]];
            let k = 2.0 / (cc[0] * qv[0] + cc[1] * qv[1] + cc[2] * qv[2] + cc[3] * qv[3]);
            pp[2] = cc[0] * k; pp[6] = cc[1] * k; pp[10] = cc[2] * k + 1.0; pp[14] = cc[3] * k;
        }
        let esq = [(-1.0f32, -1.0f32), (1.0, -1.0), (1.0, 1.0), (-1.0, 1.0)].map(|(sx, sy)| [0, 1, 2].map(|k| a.o[k] + a.r[k] * a.w * sx + a.u[k] * a.h * sy));
        Some((mat::mul(&pp, &v2), esq, [n[0], n[1], n[2], dw]))
    }
    /// portalesPaso: si el jugador cruzó, dónde sale, con qué velocidad y mirando hacia dónde (`quieto`: en un vehículo o muerto)
    pub fn paso(&mut self, pos: V, vel: V, yaw: f32, quieto: bool) -> Option<(V, V, f32)> {
        if self.l.is_empty() { return None; }
        if quieto { for d in self.l.iter_mut() { d.lx = None; } return None; }
        for i in 0..self.l.len() {
            let Some(b) = self.l[i].b else { continue };
            let d = &self.l[i].d; let l = Self::local(d, pos);
            let dentro = l[1].abs() <= d.w && l[2] >= -d.h - 1.2 && l[2] <= d.h + 0.4 && l[0].abs() < 1.5;
            if dentro && self.l[i].lx.map(|x| x >= 0.0).unwrap_or(false) && l[0] < 0.0 {
                let fw = self.dir(i, [yaw.sin(), 0.0, yaw.cos()]); let np = self.punto(i, pos); let nv = self.dir(i, vel);
                for e in self.l.iter_mut() { e.lx = None; }
                self.l[b].lx = Some(Self::local(&self.l[b].d, np)[0]); self.saltos += 1;
                return Some((np, nv, fw[0].atan2(fw[2])));
            }
            self.l[i].lx = if dentro { Some(l[0]) } else { None };
        }
        None
    }
}

#[cfg(test)]
mod prueba {
    use super::*;
    /// dos puertas mirándose de frente a 10 m: se cruza la primera y se sale por delante de la otra, siguiendo de largo
    #[test]
    fn cruzar() {
        let a = PortalBsp { n: "a".into(), par: "b".into(), o: [0.0, 1.0, 0.0], f: [0.0, 0.0, 1.0], r: [-1.0, 0.0, 0.0], u: [0.0, 1.0, 0.0], w: 0.8, h: 1.2 };
        let b = PortalBsp { n: "b".into(), par: "a".into(), o: [0.0, 1.0, 10.0], f: [0.0, 0.0, -1.0], r: [1.0, 0.0, 0.0], u: [0.0, 1.0, 0.0], w: 0.8, h: 1.2 };
        let mut p = Portales::nuevo(&[a, b]);
        let yaw = std::f32::consts::PI; // (mirando hacia −z: hacia la puerta a desde adelante)
        assert!(p.paso([0.0, 1.0, 0.3], [0.0, 0.0, -3.0], yaw, false).is_none());
        let (np, nv, ny) = p.paso([0.0, 1.0, -0.05], [0.0, 0.0, -3.0], yaw, false).unwrap();
        assert!((np[2] - 9.95).abs() < 1e-4 && (nv[2] + 3.0).abs() < 1e-4 && (ny.abs() - std::f32::consts::PI).abs() < 1e-4);
        assert!(p.paso([0.0, 1.0, 9.9], [0.0, 0.0, -3.0], ny, false).is_none());
    }
}
