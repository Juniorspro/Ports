//! Mundo Viejo: la llanura en la niebla (dreamcore / PS1). Todo en coordenadas del motor (Y arriba); el plano del
//! mapa se piensa en (x, y) con y = -z del motor. El juego no sabe de Android: la app (app.rs) y las pruebas
//! (examples/foto.rs) le pasan los dedos y el tiempo, y le piden el cuadro y el HUD.
use crate::hud::{self, Col, TEX_HUD};
use crate::malla::{mulr, rot_x, rot_y, rot_z, Constructor, V3, ID3};
use jxmotor::escena::*;
use jxmotor::mat;

/// del plano del mapa (x, y, alto) al motor (x, alto, -y)
fn w(x: f32, y: f32, h: f32) -> V3 { [x, h, -y] }
fn lin(c: f32) -> f32 { if c <= 0.04045 { c / 12.92 } else { ((c + 0.055) / 1.055).powf(2.4) } }
fn lin3(c: [f32; 3]) -> [f32; 3] { c.map(lin) }

const FOV: f32 = 66.0;
const NIEBLA: [f32; 3] = [0.698, 0.667, 0.698];
const CUPULA: (f32, f32, f32) = (48.0, 0.0, 12.0);
const VIA_Y: f32 = -18.0;
/// monolitos: x, y, ancho, fondo, alto, inclinación
const MONO: [(f32, f32, f32, f32, f32, f32); 7] = [(105.0, 38.0, 6.0, 3.0, 34.0, 0.0), (150.0, -58.0, 5.0, 5.0, 48.0, 6.0), (205.0, 22.0, 8.0, 4.0, 70.0, 0.0),
    (140.0, 100.0, 4.0, 4.0, 30.0, -11.0), (-85.0, 60.0, 6.0, 3.0, 40.0, 0.0), (75.0, -95.0, 5.0, 2.5, 26.0, 13.0), (-60.0, -130.0, 7.0, 7.0, 55.0, 0.0)];
const VAGON_X: f32 = 95.0;
const FLOTANTE: (f32, f32, f32) = (125.0, -30.0, 40.0);

// ids de mallas, materiales y texturas
const M_PISO: i64 = 1; const M_CUPULA: i64 = 2; const M_SOMBRA: i64 = 3; const M_DURM: i64 = 4; const M_RIEL: i64 = 5;
const M_VAGON: i64 = 6; const M_MONO: i64 = 7; const M_FLOT: i64 = 8; const M_SIL: i64 = 9; const M_CEN: i64 = 10;

static ACTIVOS: [(&str, &[u8]); 16] = [
    ("px:pasto", include_bytes!("../activos/pasto.png")), ("px:concreto", include_bytes!("../activos/concreto.png")),
    ("px:monolito", include_bytes!("../activos/monolito.png")), ("px:vagon", include_bytes!("../activos/vagon.png")),
    ("px:madera", include_bytes!("../activos/madera.png")), ("px:riel", include_bytes!("../activos/riel.png")),
    ("sombra", include_bytes!("../activos/sombra.png")), ("px:silueta", include_bytes!("../activos/silueta.png")),
    ("ceniza", include_bytes!("../activos/ceniza.png")), ("hud", include_bytes!("../activos/hud.png")),
    ("c0", include_bytes!("../activos/cielo_0.png")), ("c1", include_bytes!("../activos/cielo_1.png")), ("c2", include_bytes!("../activos/cielo_2.png")),
    ("c3", include_bytes!("../activos/cielo_3.png")), ("c4", include_bytes!("../activos/cielo_4.png")), ("c5", include_bytes!("../activos/cielo_5.png")),
];

#[derive(Clone, Copy)]
struct Dedo { id: i32, palanca: bool, x0: f32, y0: f32, x: f32, y: f32 }

/// la medición: los FPS que se ven y los que daría la placa sin esperar a la pantalla
#[derive(Default)]
pub struct Medidor { cuadros: u32, t: f32, pub fps: f32, pub ms: f32, pub potencial: f32, pub dibujos: u32 }
impl Medidor {
    /// dt: tiempo real entre cuadros (s); trabajo_ms: lo que tardó el cuadro en CPU + GPU (con glFinish)
    pub fn medir(&mut self, dt: f32, trabajo_ms: f32) {
        self.cuadros += 1; self.t += dt;
        self.ms = if self.ms == 0.0 { trabajo_ms } else { self.ms * 0.9 + trabajo_ms * 0.1 };
        if self.t >= 0.5 { self.fps = self.cuadros as f32 / self.t; self.cuadros = 0; self.t = 0.0; self.potencial = 1000.0 / self.ms.max(0.01); }
    }
}

/// las opciones del motor para celulares muy viejos: Patata, sin sombras, sin retoque, sin reflejos y sin la resolución
/// adaptativa (dibuja directo en la pantalla, a resolución completa)
pub fn opciones() -> jxmotor::gl2::Opciones2 {
    jxmotor::gl2::Opciones2 { patata: true, sombras: false, retoque: false, reflejo: false, adapta: false, turbo: false, aaa: false, rayos: false, hongo: 0, escala: 1.0, ..Default::default() }
}

pub struct Juego {
    pub x: f32, pub y: f32, pub yaw: f32, pub pitch: f32,
    pub t: f32, paso: f32, dedos: Vec<Dedo>,
    /// mover y mirar desde un teclado o un mando (las pruebas): [costado, adelante] y grados por segundo
    pub teclas: [f32; 2], pub giro: [f32; 2],
    sil: (f32, f32), azar: u32,
    fijos: Vec<ItemDin>, esf: [[f32; 4]; 11],
    pub med: Medidor, pub placa: String,
    /// el filtro de los videos (baja resolución + VHS); se prende y apaga tocando el contador de FPS
    pub filtro: bool,
}

fn caja_de(r: &[[f32; 3]; 3], t: V3) -> [f32; 16] {
    let mut m = mat::id();
    m[0] = r[0][0]; m[1] = r[1][0]; m[2] = r[2][0]; m[4] = r[0][1]; m[5] = r[1][1]; m[6] = r[2][1];
    m[8] = r[0][2]; m[9] = r[1][2]; m[10] = r[2][2]; m[12] = t[0]; m[13] = t[1]; m[14] = t[2]; m
}
fn mat_de(id: i64, tex: i64, blend: u8, cut: u8) -> Mat {
    Mat { pbr: [0.95, 0.0, 0.04], fol: 0, id, t2: -1, terr: None, c: [1.0; 4], st: [1.0, 1.0, 0.0, 0.0], t: tex, blend, cut, unlit: 0, add: 0, agua: 0, em: [0.0; 3], ti: [0.0; 12] }
}

impl Juego {
    /// arma el mundo: el juego y la escena para `Motor::cargar`
    pub fn nuevo() -> (Juego, Escena) {
        let mut datos: Vec<u8> = vec![]; let mut texs = vec![]; let mut caras = vec![];
        for (i, (n, b)) in ACTIVOS.iter().enumerate() {
            let (tw, th, px) = crate::png_rgba(b);
            while datos.len() % 4 != 0 { datos.push(0); }
            let o = datos.len(); datos.extend_from_slice(&px);
            if n.starts_with('c') && n.len() == 2 { caras.push(o); continue; }
            let id = if *n == "hud" { TEX_HUD } else { i as i64 + 1 };
            texs.push(Tex { id, n: n.to_string(), w: tw, h: th, a: 1, o });
        }
        let mut mallas = vec![]; let mut mats = vec![]; let mut esf = [[0.0; 4]; 11];
        let mut poner = |id: i64, c: &Constructor, tex: i64, blend: u8, cut: u8, datos: &mut Vec<u8>, esf: &mut [[f32; 4]; 11]| {
            mallas.push(c.subir(id, datos)); mats.push(mat_de(id, tex, blend, cut)); esf[id as usize] = c.esfera();
        };
        // el piso: una grilla densa cerca y gruesa lejos; cada celda con sus UV locales (el half-float no pierde detalle)
        let mut lin_x: Vec<f32> = vec![];
        let mut v = -1600.0; while v < -240.0 { lin_x.push(v); v += 80.0; }
        while v < 240.0 { lin_x.push(v); v += 20.0; }
        while v <= 1600.0 { lin_x.push(v); v += 80.0; }
        let mut piso = Constructor::nuevo();
        for a in 0..lin_x.len() - 1 { for b in 0..lin_x.len() - 1 {
            let (x0, x1, y0, y1) = (lin_x[a], lin_x[a + 1], lin_x[b], lin_x[b + 1]);
            let (u1, v1) = ((x1 - x0) / 3.0, (y1 - y0) / 3.0);
            piso.quad([w(x0, y0, 0.0), w(x1, y0, 0.0), w(x1, y1, 0.0), w(x0, y1, 0.0)], [0.0, 1.0, 0.0], [[0.0, 0.0], [u1, 0.0], [u1, v1], [0.0, v1]]);
        } }
        poner(M_PISO, &piso, 1, 0, 0, &mut datos, &mut esf);
        // la cúpula y su sombra de contacto
        let (cx, cy, r) = CUPULA; let (nl, nt) = (28usize, 9usize); let mut cup = Constructor::nuevo();
        for i in 0..=nt { for j in 0..=nl {
            let (la, lo) = (std::f32::consts::FRAC_PI_2 * i as f32 / nt as f32, std::f32::consts::TAU * j as f32 / nl as f32);
            let n = [la.cos() * lo.cos(), la.cos() * lo.sin(), la.sin()];
            cup.p.push(w(cx + r * n[0], cy + r * n[1], r * n[2] - 0.15)); cup.n.push(w(n[0], n[1], n[2])); cup.uv.push([j as f32 / nl as f32 * 6.0, (1.0 - i as f32 / nt as f32) * 2.0]);
        } }
        for i in 0..nt { for j in 0..nl { let k = (i * (nl + 1) + j) as u32; let nn = nl as u32; cup.i.extend_from_slice(&[k, k + nn + 2, k + 1, k, k + nn + 1, k + nn + 2]); } }
        poner(M_CUPULA, &cup, 2, 0, 0, &mut datos, &mut esf);
        let mut som = Constructor::nuevo(); let rs = r * 1.32;
        for k in 0..32 {
            let (a0, a1) = (k as f32 / 32.0 * std::f32::consts::TAU, (k + 1) as f32 / 32.0 * std::f32::consts::TAU);
            som.quad([w(cx, cy, 0.03), w(cx + rs * a1.cos(), cy + rs * a1.sin(), 0.03), w(cx + rs * a0.cos(), cy + rs * a0.sin(), 0.03), w(cx, cy, 0.03)], [0.0, 1.0, 0.0],
                [[0.5, 0.5], [0.5 + 0.5 * a1.cos(), 0.5 - 0.5 * a1.sin()], [0.5 + 0.5 * a0.cos(), 0.5 - 0.5 * a0.sin()], [0.5, 0.5]]);
        }
        poner(M_SOMBRA, &som, 7, 1, 0, &mut datos, &mut esf);
        // las vías y el vagón
        let mut durm = Constructor::nuevo(); let mut x = -60.0;
        while x < 420.0 { durm.caja(w(x, VIA_Y, 0.06), [0.24, 0.12, 2.3], 0.8, &ID3); x += 0.95; }
        poner(M_DURM, &durm, 5, 0, 0, &mut datos, &mut esf);
        let mut riel = Constructor::nuevo();
        for dy in [-0.72f32, 0.72] { riel.caja(w(180.0, VIA_Y + dy, 0.2), [480.0, 0.14, 0.08], 4.0, &ID3); }
        poner(M_RIEL, &riel, 6, 0, 0, &mut datos, &mut esf);
        let mut vag = Constructor::nuevo();
        vag.caja(w(VAGON_X, VIA_Y, 2.55), [13.0, 3.3, 3.0], 1.6, &ID3); vag.caja(w(VAGON_X, VIA_Y, 4.3), [13.4, 0.25, 3.2], 1.6, &ID3);
        vag.caja(w(VAGON_X, VIA_Y, 0.75), [11.0, 0.5, 2.2], 1.6, &ID3);
        for dx in [-4.2f32, -2.8, 2.8, 4.2] { for dy in [-0.72f32, 0.72] { vag.cilindro(w(VAGON_X + dx, VIA_Y + dy, 0.48), 0.45, 0.14, [0.0, 0.0, 1.0], 8); } }
        poner(M_VAGON, &vag, 4, 0, 0, &mut datos, &mut esf);
        // los monolitos (algunos torcidos)
        let mut mono = Constructor::nuevo();
        for &(mx, my, mw, md, mh, inc) in MONO.iter() {
            let r = mulr(&rot_y((mx * 7.0) % 90.0), &rot_z(inc));
            let c = crate::malla::rot(&r, [0.0, mh / 2.0 - 1.0, 0.0]);
            mono.caja([mx + c[0], c[1], -my + c[2]], [mw, mh, md], 4.0, &r);
        }
        poner(M_MONO, &mono, 3, 0, 0, &mut datos, &mut esf);
        // el bloque flotante (en coordenadas locales: lo mueve `cuadro`)
        let mut flot = Constructor::nuevo(); flot.caja([0.0, 0.0, 0.0], [16.0, 2.2, 9.0], 4.0, &ID3); flot.caja([0.0, -2.6, 0.0], [5.0, 3.0, 4.0], 4.0, &ID3);
        poner(M_FLOT, &flot, 3, 0, 0, &mut datos, &mut esf);
        // la silueta (un plano que mira a +X; `cuadro` lo gira hacia el jugador)
        let mut sil = Constructor::nuevo(); sil.quad([[0.0, 0.0, 0.45], [0.0, 0.0, -0.45], [0.0, 1.85, -0.45], [0.0, 1.85, 0.45]], [1.0, 0.0, 0.0], [[0.0, 1.0], [1.0, 1.0], [1.0, 0.0], [0.0, 0.0]]);
        poner(M_SIL, &sil, 8, 0, 1, &mut datos, &mut esf);
        // la ceniza: motitas en una caja de 40x18x40 alrededor del jugador
        let mut cen = Constructor::nuevo(); let mut s: u32 = 12345;
        let mut azar = || { s ^= s << 13; s ^= s >> 17; s ^= s << 5; (s % 10000) as f32 / 10000.0 };
        for _ in 0..520 {
            let p = [azar() * 40.0 - 20.0, azar() * 18.0, azar() * 40.0 - 20.0]; let e = 0.06 + azar() * 0.08;
            cen.quad([[p[0] - e, p[1] - e, p[2]], [p[0] + e, p[1] - e, p[2]], [p[0] + e, p[1] + e, p[2]], [p[0] - e, p[1] + e, p[2]]], [0.0, 0.0, 1.0], [[0.0, 1.0], [1.0, 1.0], [1.0, 0.0], [0.0, 0.0]]);
            cen.quad([[p[0], p[1] - e, p[2] - e], [p[0], p[1] - e, p[2] + e], [p[0], p[1] + e, p[2] + e], [p[0], p[1] + e, p[2] - e]], [1.0, 0.0, 0.0], [[0.0, 1.0], [1.0, 1.0], [1.0, 0.0], [0.0, 0.0]]);
        }
        poner(M_CEN, &cen, 9, 1, 0, &mut datos, &mut esf);
        // el cielo: cubemap gris lavanda (los colores de abajo sólo se usan para el ambiente)
        let (top, mid, bot) = ([0.42, 0.40, 0.44], NIEBLA, [0.55, 0.52, 0.55]);
        let cielo = Cielo { top, mid, bot, exp: [0.8, 1.0], tinte: [1.0; 3], dia: 1.0, k: 1.0, cubo: 1, caras: Some(Caras { l: 128, o: caras }) };
        let fijos = [M_PISO, M_CUPULA, M_SOMBRA, M_DURM, M_RIEL, M_VAGON, M_MONO].iter().map(|&m| {
            let n = mallas.iter().find(|x| x.id == m).map(|x| x.ni).unwrap_or(0);
            ItemDin { m, s0: 0, sn: n, mat: m, mm: mat::id(), esf: if m == M_PISO { [0.0, 0.0, 0.0, 2300.0] } else { esf[m as usize] }, fl: 0, h: vec![] }
        }).collect();
        let cab = Cabecera { mapa: "mundo".into(), w: 0, h: 0, cam: None, luz: None, mallas, mats, texs, lms: vec![], items: vec![], agua: None, cielo: Some(cielo) };
        let j = Juego { x: 0.0, y: 0.0, yaw: 0.0, pitch: -2.0, t: 0.0, paso: 0.0, dedos: vec![], teclas: [0.0; 2], giro: [0.0; 2],
            sil: (75.0, 26.0), azar: 777, fijos, esf, med: Medidor::default(), placa: String::new(), filtro: true };
        (j, Escena { c: cab, datos })
    }

    fn rand(&mut self) -> f32 { self.azar ^= self.azar << 13; self.azar ^= self.azar >> 17; self.azar ^= self.azar << 5; (self.azar % 10000) as f32 / 10000.0 }

    // ---- el tacto: mitad izquierda = joystick (aparece donde se apoya el dedo), el resto = mirar
    pub fn dedo_abajo(&mut self, id: i32, x: f32, y: f32, ancho: f32) {
        if x < ancho * 0.32 && y < ancho * 0.05 { self.filtro = !self.filtro; return; }
        let palanca = x < ancho * 0.45 && !self.dedos.iter().any(|d| d.palanca);
        self.dedos.retain(|d| d.id != id);
        self.dedos.push(Dedo { id, palanca, x0: x, y0: y, x, y });
    }
    pub fn dedo_mueve(&mut self, id: i32, x: f32, y: f32, alto: f32) {
        if let Some(d) = self.dedos.iter_mut().find(|d| d.id == id) {
            if !d.palanca {
                self.yaw -= (x - d.x) / alto * 110.0;
                self.pitch = (self.pitch - (y - d.y) / alto * 80.0).clamp(-85.0, 85.0);
            }
            d.x = x; d.y = y;
        }
    }
    pub fn dedo_arriba(&mut self, id: i32) { self.dedos.retain(|d| d.id != id); }
    pub fn dedos_fuera(&mut self) { self.dedos.clear(); }

    fn palanca(&self, alto: f32) -> Option<(f32, f32, f32, f32)> {
        let r = alto * 0.13;
        self.dedos.iter().find(|d| d.palanca).map(|d| {
            let (mut dx, mut dy) = ((d.x - d.x0) / r, (d.y - d.y0) / r); let l = (dx * dx + dy * dy).sqrt();
            if l > 1.0 { dx /= l; dy /= l; }
            (d.x0, d.y0, dx, dy)
        })
    }

    /// un paso de la simulación
    pub fn paso(&mut self, dt: f32, _ancho: f32, alto: f32) {
        let dt = dt.min(0.1); self.t += dt;
        let (mut fx, mut fy) = (self.teclas[0], self.teclas[1]);
        let mut corre = false;
        if let Some((_, _, dx, dy)) = self.palanca(alto) {
            fx += dx; fy -= dy;
            if let Some(d) = self.dedos.iter().find(|d| d.palanca) { let r = alto * 0.13; corre = ((d.x - d.x0).powi(2) + (d.y - d.y0).powi(2)).sqrt() > r * 1.25; }
        }
        self.yaw += self.giro[0] * dt; self.pitch = (self.pitch + self.giro[1] * dt).clamp(-85.0, 85.0);
        let mag = (fx * fx + fy * fy).sqrt(); if mag > 1.0 { fx /= mag; fy /= mag; }
        let v = 4.0 * if corre { 1.7 } else { 1.0 };
        let (s, c) = self.yaw.to_radians().sin_cos();
        self.x += (c * fy + s * fx) * v * dt; self.y += (s * fy - c * fx) * v * dt;
        self.chocar();
        self.x = self.x.clamp(-900.0, 900.0); self.y = self.y.clamp(-900.0, 900.0);
        if mag > 0.05 { self.paso += dt * v * 2.2; }
        // la silueta: si te acercás, ya no está (aparece más lejos, adelante)
        let (dx, dy) = (self.x - self.sil.0, self.y - self.sil.1);
        if dx * dx + dy * dy < 30.0 * 30.0 {
            let a = (self.yaw + self.rand() * 70.0 - 35.0).to_radians(); let d = 100.0 + self.rand() * 50.0;
            self.sil = (self.x + a.cos() * d, self.y + a.sin() * d);
        }
    }

    fn chocar(&mut self) {
        let mut circ = |cx: f32, cy: f32, r: f32, x: &mut f32, y: &mut f32| {
            let (dx, dy) = (*x - cx, *y - cy); let d = (dx * dx + dy * dy).sqrt(); let m = r + 0.4;
            if d < m && d > 0.001 { *x = cx + dx / d * m; *y = cy + dy / d * m; }
        };
        let (mut x, mut y) = (self.x, self.y);
        circ(CUPULA.0, CUPULA.1, CUPULA.2 + 0.05, &mut x, &mut y);
        for &(mx, my, mw, md, _, _) in MONO.iter() { circ(mx, my, (mw * mw + md * md).sqrt() * 0.5, &mut x, &mut y); }
        // el vagón (caja)
        let (x0, x1, y0, y1) = (VAGON_X - 6.9, VAGON_X + 6.9, VIA_Y - 2.0, VIA_Y + 2.0);
        if x > x0 && x < x1 && y > y0 && y < y1 {
            let (dl, dr, dd, du) = (x - x0, x1 - x, y - y0, y1 - y); let mn = dl.min(dr).min(dd).min(du);
            if mn == dl { x = x0 } else if mn == dr { x = x1 } else if mn == dd { y = y0 } else { y = y1 }
        }
        self.x = x; self.y = y;
    }

    pub fn ojo(&self) -> V3 { w(self.x, self.y, 1.7 + (self.paso * 2.0).sin() * 0.035) }

    /// el cuadro para `Motor::poner_cuadro`
    pub fn cuadro(&self, ancho: f32, alto: f32) -> Cuadro {
        let ojo = self.ojo(); let (sy, cy) = self.yaw.to_radians().sin_cos(); let (sp, cp) = self.pitch.to_radians().sin_cos();
        let fr = [cp * cy, sp, -cp * sy];
        let vista = mat::mirar(ojo, [ojo[0] + fr[0], ojo[1] + fr[1], ojo[2] + fr[2]], [0.0, 1.0, 0.0]);
        let t = 1.0 / (FOV.to_radians() / 2.0).tan(); let asp = ancho / alto.max(1.0); let (n, f) = (0.1f32, 1500.0f32);
        let mut pr = [0.0; 16]; pr[0] = t / asp; pr[5] = t; pr[10] = (f + n) / (n - f); pr[11] = -1.0; pr[14] = 2.0 * f * n / (n - f);
        let vp = mat::mul(&pr, &vista);
        let sol = crate::malla::norm([-0.55, 0.75, 0.35]);
        let luz = Luz { sol, sol_c: lin3([1.0, 0.96, 0.97]).map(|x| x * 1.9), amb_s: lin3([0.72, 0.69, 0.74]).map(|x| x * 1.9), amb_g: lin3([0.5, 0.49, 0.46]).map(|x| x * 1.7),
            nie: Niebla { c: lin3(NIEBLA), a: 2.0, b: 150.0, m: 1.0, s: [0.0; 3] }, expo: 0.66 };
        let mut items = self.fijos.clone();
        // el bloque flotante: gira lento y sube y baja
        let rf = mulr(&rot_y(self.t * 3.0), &rot_x((self.t * 0.2).sin() * 4.0));
        let pf = w(FLOTANTE.0, FLOTANTE.1, FLOTANTE.2 + (self.t * 0.35).sin() * 1.5);
        items.push(ItemDin { m: M_FLOT, s0: 0, sn: 72, mat: M_FLOT, mm: caja_de(&rf, pf), esf: [pf[0], pf[1], pf[2], 10.0], fl: 0, h: vec![] });
        // la silueta mira al jugador
        let a = (self.y - self.sil.1).atan2(self.x - self.sil.0).to_degrees();
        let ps = w(self.sil.0, self.sil.1, 0.0);
        items.push(ItemDin { m: M_SIL, s0: 0, sn: 6, mat: M_SIL, mm: caja_de(&rot_y(a), ps), esf: [ps[0], 1.0, ps[2], 1.5], fl: 0, h: vec![] });
        // la ceniza va con el jugador y cae
        let pc = [ojo[0], 4.0 - (self.t * 0.6) % 9.0, ojo[2]];
        items.push(ItemDin { m: M_CEN, s0: 0, sn: 520 * 12, mat: M_CEN, mm: caja_de(&ID3, pc), esf: [pc[0], pc[1] + 9.0, pc[2], 30.0], fl: 0, h: vec![] });
        let _ = self.esf;
        Cuadro { vp, pos: ojo, luz, agua_y: None, suelo_y: None, tiempo: self.t, luces: vec![], esp: vec![], items, efectos: vec![] }
    }

    /// el HUD: FPS arriba a la izquierda, el joystick y la ayuda de los controles
    pub fn hud(&self, ancho: f32, alto: f32) -> Vec<(i64, Vec<f32>)> {
        let mut v: Vec<f32> = Vec::with_capacity(8192);
        let k = alto / 720.0; let blanco: Col = [1.0, 1.0, 1.0, 0.92];
        let m = &self.med;
        let linea = format!("{:.0} FPS   POTENCIAL {:.0} FPS   {:.2} MS", m.fps, m.potencial, m.ms);
        let x0 = 18.0 * k; let y0 = 14.0 * k; let t = 22.0 * k;
        hud::rect(&mut v, x0 - 8.0 * k, y0 - 6.0 * k, hud::ancho(t, &linea) + 16.0 * k, t + 34.0 * k, [0.08, 0.07, 0.09, 0.38]);
        hud::texto_sombra(&mut v, x0, y0, t, blanco, &linea);
        let sub = format!("MUNDO VIEJO BETA  FILTRO {}  {}", if self.filtro { "SI" } else { "NO" }, self.placa.to_uppercase());
        hud::texto(&mut v, x0, y0 + t + 4.0 * k, 16.0 * k, [1.0, 1.0, 1.0, 0.6], &sub[..sub.len().min(60)]);
        // el joystick: donde está el dedo, o el lugar de siempre (tenue) si no se toca
        let r = alto * 0.13;
        match self.palanca(alto) {
            Some((cx, cy, dx, dy)) => {
                hud::disco(&mut v, cx, cy, r, [0.05, 0.05, 0.07, 0.22]); hud::anillo(&mut v, cx, cy, r, 3.0 * k, [1.0, 1.0, 1.0, 0.55]);
                hud::disco(&mut v, cx + dx * r, cy + dy * r, r * 0.42, [1.0, 1.0, 1.0, 0.72]);
            }
            None => {
                let (cx, cy) = (ancho * 0.12, alto * 0.74);
                hud::disco(&mut v, cx, cy, r, [0.05, 0.05, 0.07, 0.14]); hud::anillo(&mut v, cx, cy, r, 2.5 * k, [1.0, 1.0, 1.0, 0.35]);
                hud::disco(&mut v, cx, cy, r * 0.42, [1.0, 1.0, 1.0, 0.35]);
                hud::texto_sombra(&mut v, cx - hud::ancho(20.0 * k, "MOVER") / 2.0, cy + r + 10.0 * k, 20.0 * k, [1.0, 1.0, 1.0, 0.75], "MOVER");
            }
        }
        if !self.dedos.iter().any(|d| !d.palanca) {
            let s = "ARRASTRA PARA MIRAR"; let tt = 20.0 * k;
            hud::texto_sombra(&mut v, ancho * 0.78 - hud::ancho(tt, s) / 2.0, alto * 0.74 + r + 10.0 * k, tt, [1.0, 1.0, 1.0, 0.75], s);
            hud::anillo(&mut v, ancho * 0.78, alto * 0.74, r * 0.55, 2.0 * k, [1.0, 1.0, 1.0, 0.25]);
        }
        vec![(TEX_HUD, v)]
    }
}
