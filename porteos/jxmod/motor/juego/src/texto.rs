//! El texto y los rectángulos de la interfaz con el atlas de letras (herramientas/atlas_letras.py): cada letra es un
//! rectángulo con su parte del atlas; los rectángulos lisos usan el cuadrado blanco del atlas. Salen como vértices para la
//! pasada de interfaz del motor (x, y en píxeles; u, v; color).
use serde_json::Value;
use std::collections::HashMap;

/// (por letra: x, y, ancho, alto en el atlas; corrimiento y avance en px de `tam`; la escala de su dibujo —las de otros
/// idiomas van más chicas en el atlas—)
pub struct Letras { lado: (f32, f32), tam: f32, pub alto: f32, blanco: (f32, f32), c: HashMap<char, [f32; 8]>, disco: [f32; 4], anillo: [f32; 4] }

impl Letras {
    pub fn de_json(t: &str) -> Result<Letras, String> {
        let v: Value = serde_json::from_str(t).map_err(|e| format!("letras: {e}"))?;
        let f = |x: &Value| x.as_f64().unwrap_or(0.0) as f32;
        let mut c = HashMap::new();
        for (k, m) in v["c"].as_object().ok_or("letras sin caracteres")? {
            if let (Some(ch), Some(a)) = (k.chars().next(), m.as_array()) { let mut x = [0f32; 8]; x[7] = 1.0; for (i, e) in a.iter().take(8).enumerate() { x[i] = f(e); } c.insert(ch, x); }
        }
        let r4 = |k: &str| { let b = f(&v["blanco"][0]); let mut r = [b, b, 0.0, 0.0]; if let Some(a) = v[k].as_array() { for (i, e) in a.iter().take(4).enumerate() { r[i] = f(e); } } r };
        Ok(Letras { lado: (f(&v["lado"][0]), f(&v["lado"][1])), tam: f(&v["tam"]), alto: f(&v["alto"]), blanco: (f(&v["blanco"][0]), f(&v["blanco"][1])), c,
            disco: r4("disco"), anillo: r4("anillo") })
    }
    fn quad(v: &mut Vec<f32>, x: f32, y: f32, w: f32, h: f32, u0: f32, v0: f32, u1: f32, v1: f32, col: [f32; 4]) {
        let p = [(x, y, u0, v0), (x + w, y, u1, v0), (x + w, y + h, u1, v1), (x, y, u0, v0), (x + w, y + h, u1, v1), (x, y + h, u0, v1)];
        for (a, b, c, d) in p { v.extend_from_slice(&[a, b, c, d, col[0], col[1], col[2], col[3]]); }
    }
    /// un rectángulo liso
    pub fn rect(&self, v: &mut Vec<f32>, x: f32, y: f32, w: f32, h: f32, col: [f32; 4]) {
        let (u, t) = (self.blanco.0 / self.lado.0, self.blanco.1 / self.lado.1); Self::quad(v, x, y, w, h, u, t, u, t, col);
    }
    /// un rectángulo con un color en cada esquina (arriba izq., arriba der., abajo der., abajo izq.): degradés
    pub fn rect4(&self, v: &mut Vec<f32>, x: f32, y: f32, w: f32, h: f32, c: [[f32; 4]; 4]) {
        let (u, t) = (self.blanco.0 / self.lado.0, self.blanco.1 / self.lado.1); let p = [(x, y), (x + w, y), (x + w, y + h), (x, y + h)];
        for i in [0usize, 1, 2, 0, 2, 3] { v.extend_from_slice(&[p[i].0, p[i].1, u, t, c[i][0], c[i][1], c[i][2], c[i][3]]); }
    }
    /// un triángulo con un color en cada punta (las líneas de velocidad, los rayos de un impacto, una franja inclinada)
    pub fn tri(&self, v: &mut Vec<f32>, p: [(f32, f32); 3], c: [[f32; 4]; 3]) {
        let (u, t) = (self.blanco.0 / self.lado.0, self.blanco.1 / self.lado.1);
        for i in 0..3 { v.extend_from_slice(&[p[i].0, p[i].1, u, t, c[i][0], c[i][1], c[i][2], c[i][3]]); }
    }
    /// una parte del atlas (en píxeles del atlas) estirada en el rectángulo
    fn parte(&self, v: &mut Vec<f32>, x: f32, y: f32, w: f32, h: f32, p: [f32; 4], col: [f32; 4]) {
        let (lx, ly) = self.lado; Self::quad(v, x, y, w, h, p[0] / lx, p[1] / ly, (p[0] + p[2]) / lx, (p[1] + p[3]) / ly, col);
    }
    /// un círculo lleno de radio `r` con centro en (cx, cy)
    pub fn disco(&self, v: &mut Vec<f32>, cx: f32, cy: f32, r: f32, col: [f32; 4]) { self.parte(v, cx - r, cy - r, r * 2.0, r * 2.0, self.disco, col); }
    /// un aro (el borde de un círculo)
    pub fn anillo(&self, v: &mut Vec<f32>, cx: f32, cy: f32, r: f32, col: [f32; 4]) { self.parte(v, cx - r, cy - r, r * 2.0, r * 2.0, self.anillo, col); }
    /// un rectángulo con las esquinas redondeadas (radio `ra`): las esquinas son los cuartos del disco
    pub fn caja(&self, v: &mut Vec<f32>, x: f32, y: f32, w: f32, h: f32, ra: f32, col: [f32; 4]) {
        let ra = ra.min(w / 2.0).min(h / 2.0); let d = self.disco; let m = d[2] / 2.0;
        let q = |i: f32, j: f32| [d[0] + i * m, d[1] + j * m, m, m];
        self.parte(v, x, y, ra, ra, q(0.0, 0.0), col); self.parte(v, x + w - ra, y, ra, ra, q(1.0, 0.0), col);
        self.parte(v, x, y + h - ra, ra, ra, q(0.0, 1.0), col); self.parte(v, x + w - ra, y + h - ra, ra, ra, q(1.0, 1.0), col);
        self.rect(v, x + ra, y, w - 2.0 * ra, ra, col); self.rect(v, x, y + ra, w, h - 2.0 * ra, col); self.rect(v, x + ra, y + h - ra, w - 2.0 * ra, ra, col);
    }
    /// el ancho de un texto de `tam` píxeles de alto (en el idioma elegido: idiomas.rs)
    pub fn ancho(&self, tam: f32, s: &str) -> f32 { let s = crate::idiomas::tr(s); let k = tam / self.tam; s.chars().map(|ch| self.c.get(&ch).or(self.c.get(&'?')).map(|m| m[6]).unwrap_or(0.0) * k).sum() }
    /// un texto con su borde de arriba en `y`; devuelve el ancho
    /// como texto(), pero pintado en una imagen RGBA de `dw` × `dh` (en la CPU, desde el atlas `at` de `lw` × `lh`): para
    /// carteles y placas que van pegados en el mundo como textura
    pub fn pintar(&self, at: &[u8], lw: u32, lh: u32, dst: &mut [u8], dw: usize, dh: usize, x: f32, y: f32, tam: f32, col: [f32; 4], s: &str) -> f32 {
        let s = crate::idiomas::visual(crate::idiomas::tr(s)); let k = tam / self.tam; let mut px = x;
        let (sx, sy) = (lw as f32 / self.lado.0.max(1.0), lh as f32 / self.lado.1.max(1.0));
        let leer = |ax: f32, ay: f32| -> [f32; 4] { let (xi, yi) = ((ax.max(0.0) as u32).min(lw - 1), (ay.max(0.0) as u32).min(lh - 1)); let i = ((yi * lw + xi) * 4) as usize;
            if i + 3 >= at.len() { return [0.0; 4]; } [at[i] as f32 / 255.0, at[i + 1] as f32 / 255.0, at[i + 2] as f32 / 255.0, at[i + 3] as f32 / 255.0] };
        for ch in s.chars() {
            let Some(m) = self.c.get(&ch).or(self.c.get(&'?')) else { continue };
            if ch != ' ' {
                let (gx, gy, gw, gh) = (px + m[4] * k, y + m[5] * k, m[2] * k * m[7], m[3] * k * m[7]);
                if gw > 0.0 && gh > 0.0 {
                    for yy in (gy.floor().max(0.0) as usize)..((gy + gh).ceil().max(0.0) as usize).min(dh) { for xx in (gx.floor().max(0.0) as usize)..((gx + gw).ceil().max(0.0) as usize).min(dw) {
                        let (u, v) = ((xx as f32 + 0.5 - gx) / gw, (yy as f32 + 0.5 - gy) / gh); if !(0.0..=1.0).contains(&u) || !(0.0..=1.0).contains(&v) { continue; }
                        // (bilineal: el atlas en píxeles)
                        let (ax, ay) = ((m[0] + u * m[2]) * sx - 0.5, (m[1] + v * m[3]) * sy - 0.5); let (fx, fy) = (ax - ax.floor(), ay - ay.floor());
                        let (a, b, c, d) = (leer(ax.floor(), ay.floor()), leer(ax.floor() + 1.0, ay.floor()), leer(ax.floor(), ay.floor() + 1.0), leer(ax.floor() + 1.0, ay.floor() + 1.0));
                        let t: [f32; 4] = std::array::from_fn(|i| (a[i] * (1.0 - fx) + b[i] * fx) * (1.0 - fy) + (c[i] * (1.0 - fx) + d[i] * fx) * fy);
                        let al = t[3] * col[3]; if al <= 0.0 { continue; }
                        let o = (yy * dw + xx) * 4;
                        for i in 0..3 { let f = t[i] * col[i]; dst[o + i] = ((dst[o + i] as f32 / 255.0) * (1.0 - al) * 255.0 + f * al * 255.0).clamp(0.0, 255.0) as u8; }
                        dst[o + 3] = dst[o + 3].max((al * 255.0) as u8);
                    } }
                }
            }
            px += m[6] * k;
        }
        px - x
    }
    pub fn texto(&self, v: &mut Vec<f32>, x: f32, y: f32, tam: f32, col: [f32; 4], s: &str) -> f32 {
        let s = crate::idiomas::visual(crate::idiomas::tr(s)); let k = tam / self.tam; let mut px = x;
        for ch in s.chars() {
            let Some(m) = self.c.get(&ch).or(self.c.get(&'?')) else { continue };
            if ch != ' ' { Self::quad(v, px + m[4] * k, y + m[5] * k, m[2] * k * m[7], m[3] * k * m[7], m[0] / self.lado.0, m[1] / self.lado.1, (m[0] + m[2]) / self.lado.0, (m[1] + m[3]) / self.lado.1, col); }
            px += m[6] * k;
        }
        px - x
    }
    /// un texto con sombra (se lee sobre cualquier fondo)
    pub fn texto_sombra(&self, v: &mut Vec<f32>, x: f32, y: f32, tam: f32, col: [f32; 4], s: &str) -> f32 {
        let d = (tam * 0.06).max(1.0); self.texto(v, x + d, y + d, tam, [0.0, 0.0, 0.0, col[3] * 0.7], s); self.texto(v, x, y, tam, col, s)
    }
}
