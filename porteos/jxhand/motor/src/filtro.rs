//! Filtros en el tiempo: One Euro (Casiez y otros, 2012), el que usa MediaPipe para las manos, con la velocidad medida
//! relativa al tamaño de la mano (así filtra igual una mano cerca que una lejos) y una predicción hacia adelante con
//! esa velocidad, para compensar el retraso de la cámara y del cálculo.
use std::f32::consts::PI;

#[derive(Clone, Copy, Debug)]
pub struct UnoEuro { pub min_corte: f32, pub beta: f32, pub d_corte: f32, x: f32, dx: f32, t: f64, listo: bool }

#[inline]
fn alfa(corte: f32, dt: f32) -> f32 { let tau = 1.0 / (2.0 * PI * corte); 1.0 / (1.0 + tau / dt) }

impl UnoEuro {
    pub fn nuevo(min_corte: f32, beta: f32, d_corte: f32) -> Self { UnoEuro { min_corte, beta, d_corte, x: 0.0, dx: 0.0, t: 0.0, listo: false } }
    pub fn reiniciar(&mut self) { self.listo = false; }
    /// filtra `v` (en el instante `t`, segundos); `escala`: el tamaño del objeto en las mismas unidades que `v`
    pub fn filtrar(&mut self, v: f32, t: f64, escala: f32) -> f32 {
        if !self.listo || t <= self.t { if !self.listo { self.x = v; self.dx = 0.0; self.listo = true; } self.t = t; return self.x; }
        let dt = ((t - self.t) as f32).clamp(1e-3, 0.5); self.t = t;
        let dv = (v - self.x) / dt;
        self.dx += (dv - self.dx) * alfa(self.d_corte, dt);
        let corte = self.min_corte + self.beta * (self.dx / escala.max(1e-6)).abs();
        self.x += (v - self.x) * alfa(corte, dt);
        self.x
    }
    pub fn valor(&self) -> f32 { self.x }
    /// la velocidad estimada (unidades por segundo)
    pub fn velocidad(&self) -> f32 { self.dx }
}

/// un punto 3D filtrado, con predicción. La predicción usa su propia velocidad (la de la salida ya filtrada, con un
/// paso bajo más rápido, `v_corte`) y se apaga suave cuando la mano casi no se mueve: así adelantar no agrega temblor
/// con la mano quieta, y el filtro puede ser bien suave quieto sin llegar tarde cuando se mueve.
#[derive(Clone, Copy, Debug)]
pub struct Filtro3 { pub e: [UnoEuro; 3], pub v_corte: f32, previo: [f32; 3], vel: [f32; 3], t: f64, escala: f32, listo: bool }
impl Filtro3 {
    pub fn nuevo(min_corte: f32, beta: f32, d_corte: f32) -> Self { let f = UnoEuro::nuevo(min_corte, beta, d_corte); Filtro3 { e: [f, f, f], v_corte: 5.0, previo: [0.0; 3], vel: [0.0; 3], t: 0.0, escala: 1.0, listo: false } }
    pub fn filtrar(&mut self, v: [f32; 3], t: f64, escala: f32) -> [f32; 3] {
        let x = [self.e[0].filtrar(v[0], t, escala), self.e[1].filtrar(v[1], t, escala), self.e[2].filtrar(v[2], t, escala)];
        if self.listo && t > self.t {
            let dt = ((t - self.t) as f32).clamp(1e-3, 0.5); let a = alfa(self.v_corte, dt);
            for i in 0..3 { self.vel[i] += ((x[i] - self.previo[i]) / dt - self.vel[i]) * a; }
        }
        self.previo = x; self.t = t; self.escala = escala; self.listo = true; x
    }
    pub fn predecir(&self, seg: f32) -> [f32; 3] {
        // la puerta: velocidad en «manos por segundo»; debajo de 0,05 no adelanta, arriba de 0,3 adelanta todo
        let rap = (self.vel[0] * self.vel[0] + self.vel[1] * self.vel[1]).sqrt() / self.escala.max(1e-6);
        let k = ((rap - 0.05) / 0.25).clamp(0.0, 1.0); let k = k * k * (3.0 - 2.0 * k);
        [self.previo[0] + self.vel[0] * seg * k, self.previo[1] + self.vel[1] * seg * k, self.previo[2] + self.vel[2] * seg * k]
    }
    pub fn reiniciar(&mut self) { for f in &mut self.e { f.reiniciar(); } self.listo = false; self.vel = [0.0; 3]; }
}

// ---- la mano entera y los dedos, por separado ----

/// cuánto pesa cada punto para saber cómo se movió la mano entera: la palma manda; las puntas casi no (se mueven solas)
const PESO: [f32; 21] = [1.0, 0.7, 0.35, 0.2, 0.1, 1.0, 0.35, 0.2, 0.1, 1.0, 0.35, 0.2, 0.1, 1.0, 0.35, 0.2, 0.1, 1.0, 0.35, 0.2, 0.1];

/// One Euro con un piso: la velocidad que es sólo ruido (menos de `piso` manos por segundo) no abre el filtro
#[derive(Clone, Copy, Debug)]
struct Suave { x: f32, crudo: f32, v: f32, listo: bool }
impl Suave {
    const fn nuevo() -> Suave { Suave { x: 0.0, crudo: 0.0, v: 0.0, listo: false } }
    fn pasar(&mut self, z: f32, dt: f32, escala: f32, p: &Ajustes) -> f32 {
        if !self.listo { *self = Suave { x: z, crudo: z, v: 0.0, listo: true }; return z; }
        self.v += ((z - self.crudo) / dt - self.v) * alfa(p.d_corte, dt); self.crudo = z;
        // (la velocidad y también lo que quedó atrás: si la salida se despegó de lo medido, el filtro se abre aunque la
        // mano ya haya frenado)
        let vel = (self.v / escala).abs().max((z - self.x).abs() / escala * p.despegue);
        let corte = p.min_corte + p.beta * (vel - p.piso).max(0.0);
        self.x += (z - self.x) * alfa(corte, dt); self.x
    }
}
#[derive(Clone, Copy, Debug)]
pub struct Ajustes { pub min_corte: f32, pub beta: f32, pub d_corte: f32, pub piso: f32, pub despegue: f32 }

/// un Kalman con posición, velocidad y aceleración (que se apaga sola en ~0,3 s: nadie acelera para siempre). Sirve para
/// adelantar: una mano rápida frena y dobla, y con velocidad constante el adelanto se pasa de largo en cada curva.
/// La ganancia depende sólo de los tiempos, no de lo medido: una sola para todas las coordenadas que comparten ruido.
#[derive(Clone, Copy, Debug)]
struct Ganancia { p: [[f64; 3]; 3], k: [f32; 3], q: f64, r: f64, f: [f32; 3], a: f32 }
const T_ACEL: f64 = 0.3;
impl Ganancia {
    /// `q`: cuánto cambia la aceleración (lados² / s⁵); `r`: el ruido de lo medido (lados²)
    fn nueva(q: f64, r: f64) -> Ganancia { Ganancia { p: [[r, 0.0, 0.0], [0.0, 25.0, 0.0], [0.0, 0.0, 900.0]], k: [1.0, 0.0, 0.0], q, r, f: [0.0; 3], a: 1.0 } }
    /// `vel`: qué tan rápido va (lados por segundo) y `salto`: lo que se separó lo medido de lo esperado (lados). Una mano
    /// lenta cambia de a poco: creyéndole menos a cada medida el adelanto tiembla menos; si salta, se abre enseguida
    fn paso(&mut self, dt: f64, vel: f32, salto: f32) {
        let ruido = (self.p[0][0] + self.r).sqrt() as f32; let k = (vel / 1.6).powi(2).max((salto / (ruido * 6.0)).powi(2)).clamp(0.01, 1.0) as f64;
        let mut yo = *self; yo.q *= k; yo.paso_fijo(dt); yo.q = self.q; *self = yo;
    }
    fn paso_fijo(&mut self, dt: f64) {
        let e = (-dt / T_ACEL).exp(); let (b, c) = (T_ACEL * T_ACEL * (dt / T_ACEL - 1.0 + e), T_ACEL * (1.0 - e));
        let f = [[1.0, dt, b], [0.0, 1.0, c], [0.0, 0.0, e]]; let (d2, d3, d4, d5) = (dt * dt / 2.0, dt.powi(3) / 3.0, dt.powi(4) / 8.0, dt.powi(5) / 20.0);
        let q = [[d5, d4, dt.powi(3) / 6.0], [d4, d3, d2], [dt.powi(3) / 6.0, d2, dt]];
        let mut m = [[0f64; 3]; 3]; let mut n = [[0f64; 3]; 3];
        for i in 0..3 { for j in 0..3 { for k in 0..3 { m[i][j] += f[i][k] * self.p[k][j]; } } }
        for i in 0..3 { for j in 0..3 { for k in 0..3 { n[i][j] += m[i][k] * f[j][k]; } n[i][j] += self.q * q[i][j]; } }
        let s = n[0][0] + self.r; let k = [n[0][0] / s, n[1][0] / s, n[2][0] / s];
        for i in 0..3 { for j in 0..3 { self.p[i][j] = n[i][j] - k[i] * n[0][j]; } }
        self.k = [k[0] as f32, k[1] as f32, k[2] as f32]; self.f = [dt as f32, b as f32, c as f32]; self.a = e as f32;
    }
}
#[derive(Clone, Copy, Debug, Default)]
struct Estado3 { x: f32, v: f32, a: f32 }
impl Estado3 {
    fn paso(&mut self, z: f32, g: &Ganancia) {
        let x = self.x + self.v * g.f[0] + self.a * g.f[1]; let v = self.v + self.a * g.f[2]; let a = self.a * g.a;
        let e = z - x; *self = Estado3 { x: x + g.k[0] * e, v: v + g.k[1] * e, a: a + g.k[2] * e };
    }
    fn en(&self, seg: f32) -> f32 { let t = T_ACEL as f32; self.x + self.v * seg + self.a * t * t * (seg / t - 1.0 + (-seg / t).exp()) }
}

/// los 21 puntos en la imagen, filtrados en dos partes:
/// - la mano entera (dónde está, cuánto giró y su tamaño), sacada de los 21 puntos a la vez: el ruido de cada uno se
///   promedia, así que puede seguir el movimiento sin quedarse atrás y casi sin temblar;
/// - cada punto respecto de la mano: mientras la mano se corre entera esto queda quieto y el filtro lo sostiene firme.
/// Un filtro por punto (el de antes) no puede: si la mano se mueve, se abre para todos y deja pasar el ruido.
#[derive(Clone, Debug)]
pub struct FiltroMano {
    pub mano: Ajustes, pub dedos: Ajustes,
    pose: [Suave; 4], loc: [[Suave; 3]; 21],
    /// para adelantar: la misma pose y los mismos puntos, con velocidad y aceleración
    g_pose: Ganancia, k_pose: [Estado3; 4], g_loc: Ganancia, k_loc: [[Estado3; 3]; 21],
    /// la forma de la última salida (en píxeles de cuando arrancó), para medir contra ella cómo se movió la mano
    forma: [[f32; 2]; 21], ang: f32, t: f64, lado: f32, listo: bool,
}
const Q_MANO: f64 = 1100.0; const R_MANO: f64 = 2.0e-6; const Q_DEDO: f64 = 400.0; const R_DEDO: f64 = 1.5e-5;
impl Default for FiltroMano {
    fn default() -> Self {
        FiltroMano { mano: Ajustes { min_corte: 0.6, beta: 160.0, d_corte: 5.0, piso: 0.02, despegue: 4.0 }, dedos: Ajustes { min_corte: 0.5, beta: 60.0, d_corte: 4.0, piso: 0.06, despegue: 4.0 },
            g_pose: Ganancia::nueva(Q_MANO, R_MANO), k_pose: Default::default(), g_loc: Ganancia::nueva(Q_DEDO, R_DEDO), k_loc: [[Estado3::default(); 3]; 21],
            pose: [Suave::nuevo(); 4], loc: [[Suave::nuevo(); 3]; 21], forma: [[0.0; 2]; 21], ang: 0.0, t: 0.0, lado: 1.0, listo: false }
    }
}
/// el movimiento (centro, giro y tamaño) que mejor lleva `a` a `b`, con los pesos de `PESO`
fn parecido(a: &[[f32; 2]; 21], b: &[[f32; 3]; 21]) -> [f32; 4] {
    let (mut w, mut ca, mut cb) = (0f32, [0f32; 2], [0f32; 2]);
    for i in 0..21 { let p = PESO[i]; w += p; for k in 0..2 { ca[k] += p * a[i][k]; cb[k] += p * b[i][k]; } }
    for k in 0..2 { ca[k] /= w; cb[k] /= w; }
    let (mut c, mut s, mut n) = (0f32, 0f32, 0f32);
    for i in 0..21 {
        let (ax, ay, bx, by) = (a[i][0] - ca[0], a[i][1] - ca[1], b[i][0] - cb[0], b[i][1] - cb[1]); let p = PESO[i];
        c += p * (ax * bx + ay * by); s += p * (ax * by - ay * bx); n += p * (ax * ax + ay * ay);
    }
    let esc = (c * c + s * s).sqrt() / n.max(1e-9); let ang = s.atan2(c);
    // b = esc · R(ang) · a + (dónde queda el cero de `a`)
    let (co, si) = (ang.cos() * esc, ang.sin() * esc);
    [cb[0] - (co * ca[0] - si * ca[1]), cb[1] - (si * ca[0] + co * ca[1]), ang, esc.max(1e-6).ln()]
}
impl FiltroMano {
    pub fn reiniciar(&mut self) { let (m, d) = (self.mano, self.dedos); *self = FiltroMano { mano: m, dedos: d, ..FiltroMano::default() }; }
    fn armar(pose: &[f32; 4], loc: &[[f32; 3]; 21]) -> [[f32; 3]; 21] {
        let e = pose[3].exp(); let (c, s) = (pose[2].cos() * e, pose[2].sin() * e);
        std::array::from_fn(|i| { let q = loc[i]; [c * q[0] - s * q[1] + pose[0], s * q[0] + c * q[1] + pose[1], q[2] * e] })
    }
    /// `p`: los puntos medidos (píxeles); `lado`: el tamaño del cuadrado de la mano (píxeles)
    pub fn filtrar(&mut self, p: &[[f32; 3]; 21], t: f64, lado: f32) -> [[f32; 3]; 21] {
        if !self.listo || t - self.t > 0.5 {
            self.reiniciar();
            let (mut cx, mut cy, mut w) = (0f32, 0f32, 0f32); for i in 0..21 { w += PESO[i]; cx += PESO[i] * p[i][0]; cy += PESO[i] * p[i][1]; } cx /= w; cy /= w;
            for i in 0..21 { self.forma[i] = [p[i][0] - cx, p[i][1] - cy]; }
            self.listo = true; self.t = t - 1.0 / 30.0; self.lado = lado;
            self.k_pose = [cx, cy, 0.0, 0.0].map(|x| Estado3 { x, v: 0.0, a: 0.0 });
            for i in 0..21 { for k in 0..3 { self.k_loc[i][k] = Estado3 { x: if k < 2 { self.forma[i][k] } else { p[i][2] }, v: 0.0, a: 0.0 }; } }
        }
        if t <= self.t { return self.predecir(0.0); }
        let dt = ((t - self.t) as f32).clamp(1e-3, 0.5); self.t = t;
        let mut m = parecido(&self.forma, p);
        m[2] = self.ang + (m[2] - self.ang + std::f32::consts::PI).rem_euclid(2.0 * std::f32::consts::PI) - std::f32::consts::PI; self.ang = m[2];
        self.lado = lado;
        // (una unidad de «mano» para el giro y el tamaño: lo que mueve a los puntos de más afuera, a ~0,35 lados del centro)
        let esc = [lado, lado, 2.8, 2.8];
        let n2 = |f: &dyn Fn(usize) -> f32| (0..4).map(|k| (f(k) / esc[k]).powi(2)).sum::<f32>().sqrt();
        self.g_pose.paso(dt as f64, n2(&|k| self.k_pose[k].v), n2(&|k| m[k] - self.k_pose[k].en(dt))); self.g_loc.paso_fijo(dt as f64);
        for k in 0..4 { self.pose[k].pasar(m[k], dt, esc[k], &self.mano); self.k_pose[k].paso(m[k], &self.g_pose); }
        // cada punto respecto de la mano medida (no de la filtrada: si no, el atraso de una parte se cuela en la otra)
        let e = (-m[3]).exp(); let (c, s) = (m[2].cos() * e, m[2].sin() * e); let le = lado * e;
        for i in 0..21 {
            let (dx, dy) = (p[i][0] - m[0], p[i][1] - m[1]);
            let q = [c * dx + s * dy, -s * dx + c * dy, p[i][2] * e];
            for k in 0..3 { self.loc[i][k].pasar(q[k], dt, le, &self.dedos); self.k_loc[i][k].paso(q[k], &self.g_loc); }
            self.forma[i] = [self.loc[i][0].x, self.loc[i][1].x];
        }
        self.predecir(0.0)
    }
    /// dónde va a estar la mano en `seg` segundos: sigue con la velocidad y la aceleración de la mano entera y las de cada
    /// dedo. Quieta no adelanta nada (así adelantar no agrega temblor)
    pub fn predecir(&self, seg: f32) -> [[f32; 3]; 21] {
        // (la puerta: de 0 —quieta— a 1 —moviéndose— según la velocidad en manos por segundo)
        let puerta = |v: f32, a: f32, b: f32| { let k = ((v - a) / (b - a)).clamp(0.0, 1.0); k * k * (3.0 - 2.0 * k) };
        let e = [self.lado, self.lado, 2.8, 2.8];
        let v = (0..4).map(|k| (self.k_pose[k].v / e[k]).powi(2)).sum::<f32>().sqrt(); let g = puerta(v, 0.06, 0.35);
        let pose: [f32; 4] = std::array::from_fn(|k| self.pose[k].x + (self.k_pose[k].en(seg) - self.pose[k].x) * g);
        let le = self.lado * (-self.pose[3].x).exp();
        let loc: [[f32; 3]; 21] = std::array::from_fn(|i| {
            let q = &self.k_loc[i]; let g = puerta((q[0].v.powi(2) + q[1].v.powi(2)).sqrt() / le, 0.25, 0.8);
            std::array::from_fn(|k| self.loc[i][k].x + (q[k].en(seg) - self.loc[i][k].x) * g) });
        Self::armar(&pose, &loc)
    }
    /// la velocidad de la mano entera: píxeles por segundo, y cuánto crece por segundo (logaritmo)
    pub fn velocidad(&self) -> (f32, f32, f32) { (self.k_pose[0].v, self.k_pose[1].v, self.k_pose[3].v) }
}

/// dónde está la mano frente a la cámara: la dirección (que en la imagen se ve con mucha precisión) y la distancia (que
/// se deduce del tamaño y tiembla mucho más) se filtran cada una con lo suyo
#[derive(Clone, Copy, Debug)]
pub struct FiltroLugar { d: [Suave; 3], g: Ganancia, gz: Ganancia, k: [Estado3; 3], pub lado: Ajustes, pub lejos: Ajustes, t: f64, tam: f32, listo: bool }
impl Default for FiltroLugar {
    fn default() -> Self { FiltroLugar { d: [Suave::nuevo(); 3], g: Ganancia::nueva(Q_MANO, R_MANO), gz: Ganancia::nueva(150.0, 1.0e-4), k: [Estado3::default(); 3], lado: Ajustes { min_corte: 0.8, beta: 120.0, d_corte: 5.0, piso: 0.02, despegue: 4.0 }, lejos: Ajustes { min_corte: 0.4, beta: 25.0, d_corte: 3.0, piso: 0.07, despegue: 2.0 }, t: 0.0, tam: 1.0, listo: false } }
}
impl FiltroLugar {
    pub fn filtrar(&mut self, p: [f32; 3], t: f64) -> [f32; 3] {
        if self.listo && t - self.t > 0.5 { *self = FiltroLugar { lado: self.lado, lejos: self.lejos, ..FiltroLugar::default() }; }
        let dt = if self.listo { ((t - self.t) as f32).clamp(1e-3, 0.5) } else { 1.0 / 30.0 }; if self.listo && t <= self.t { return self.predecir(0.0); }
        let primera = !self.listo; self.t = t; self.listo = true; let z = p[2].max(0.03); self.tam = 0.2 / z;
        let m = [p[0] / z, p[1] / z, z.ln()];
        if primera { self.k = m.map(|x| Estado3 { x, v: 0.0, a: 0.0 }); }
        let (t0, k0) = (self.tam, self.k); let n = |a: f32, b: f32| a.hypot(b) / t0;
        self.g.paso(dt as f64, n(k0[0].v, k0[1].v), n(m[0] - k0[0].en(dt), m[1] - k0[1].en(dt))); self.gz.paso_fijo(dt as f64); self.k[0].paso(m[0], &self.g); self.k[1].paso(m[1], &self.g); self.k[2].paso(m[2], &self.gz);
        self.d[0].pasar(p[0] / z, dt, self.tam, &self.lado); self.d[1].pasar(p[1] / z, dt, self.tam, &self.lado); self.d[2].pasar(z.ln(), dt, 1.0, &self.lejos);
        self.predecir(0.0)
    }
    pub fn predecir(&self, seg: f32) -> [f32; 3] {
        let puerta = |v: f32, a: f32, b: f32| { let k = ((v - a) / (b - a)).clamp(0.0, 1.0); k * k * (3.0 - 2.0 * k) };
        let g = puerta((self.k[0].v.powi(2) + self.k[1].v.powi(2)).sqrt() / self.tam, 0.06, 0.35); let gz = puerta(self.k[2].v.abs(), 0.2, 0.8);
        let en = |i: usize, g: f32| self.d[i].x + (self.k[i].en(seg) - self.d[i].x) * g;
        let z = en(2, gz).exp(); [en(0, g) * z, en(1, g) * z, z]
    }
}

/// un giro (cuaternión x, y, z, w) con One Euro: la velocidad angular abre el filtro
#[derive(Clone, Copy, Debug)]
pub struct FiltroGiro { pub min_corte: f32, pub beta: f32, pub d_corte: f32, pub piso: f32, q: [f32; 4], crudo: [f32; 4], w: [f32; 3], t: f64, listo: bool }
impl Default for FiltroGiro { fn default() -> Self { FiltroGiro { min_corte: 0.4, beta: 5.0, d_corte: 3.0, piso: 0.22, q: [0.0, 0.0, 0.0, 1.0], crudo: [0.0, 0.0, 0.0, 1.0], w: [0.0; 3], t: 0.0, listo: false } } }
pub fn qpor(a: [f32; 4], b: [f32; 4]) -> [f32; 4] { [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]] }
fn qinv(a: [f32; 4]) -> [f32; 4] { [-a[0], -a[1], -a[2], a[3]] }
/// el giro como vector (eje × radianes)
fn qlog(q: [f32; 4]) -> [f32; 3] { let s = if q[3] < 0.0 { -1.0 } else { 1.0 }; let n = (q[0] * q[0] + q[1] * q[1] + q[2] * q[2]).sqrt(); let k = if n < 1e-6 { 2.0 * s } else { 2.0 * n.atan2(q[3] * s) / n * s }; [q[0] * k, q[1] * k, q[2] * k] }
fn qexp(v: [f32; 3]) -> [f32; 4] { let a = (v[0] * v[0] + v[1] * v[1] + v[2] * v[2]).sqrt(); let k = if a < 1e-6 { 0.5 } else { (a * 0.5).sin() / a }; [v[0] * k, v[1] * k, v[2] * k, (a * 0.5).cos()] }
fn qnorm(q: [f32; 4]) -> [f32; 4] { let n = (q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]).sqrt().max(1e-9); [q[0] / n, q[1] / n, q[2] / n, q[3] / n] }
impl FiltroGiro {
    pub fn filtrar(&mut self, q: [f32; 4], t: f64) -> [f32; 4] {
        let q = qnorm(q);
        if !self.listo || t - self.t > 0.5 { self.q = q; self.crudo = q; self.w = [0.0; 3]; self.t = t; self.listo = true; return q; }
        if t <= self.t { return self.q; }
        let dt = ((t - self.t) as f32).clamp(1e-3, 0.5); self.t = t;
        let v = qlog(qpor(q, qinv(self.crudo))); self.crudo = q; let a = alfa(self.d_corte, dt);
        for k in 0..3 { self.w[k] += (v[k] / dt - self.w[k]) * a; }
        let d = qlog(qpor(q, qinv(self.q))); let atras = (d[0] * d[0] + d[1] * d[1] + d[2] * d[2]).sqrt();
        let vel = (self.w[0].powi(2) + self.w[1].powi(2) + self.w[2].powi(2)).sqrt().max(atras * 3.0);
        let k = alfa(self.min_corte + self.beta * (vel - self.piso).max(0.0), dt);
        self.q = qnorm(qpor(qexp([d[0] * k, d[1] * k, d[2] * k]), self.q)); self.q
    }
    /// la velocidad (radianes por segundo)
    pub fn velocidad(&self) -> f32 { (self.w[0].powi(2) + self.w[1].powi(2) + self.w[2].powi(2)).sqrt() }
    pub fn predecir(&self, seg: f32) -> [f32; 4] {
        let v = (self.w[0].powi(2) + self.w[1].powi(2) + self.w[2].powi(2)).sqrt(); let k = ((v - 0.35) / 0.9).clamp(0.0, 1.0); let k = k * k * (3.0 - 2.0 * k) * seg;
        qnorm(qpor(qexp([self.w[0] * k, self.w[1] * k, self.w[2] * k]), self.q))
    }
}

/// lo que el ajuste corrige de la red. La red sola es muy pareja de un cuadro al otro, pero se equivoca siempre para el mismo
/// lado; el ajuste no se equivoca así, pero amplifica el ruido (una palma de frente casi no cambia en la imagen al
/// inclinarse). Se usan los dos para lo que sirven: el movimiento sale de la red y la diferencia con el ajuste se suma
/// filtrada, despacio con la mano quieta y más rápido cuanto más se mueve (el error de la red cambia con la pose)
#[derive(Clone, Copy, Debug)]
pub struct Correccion { giro: [f32; 4], pub lejos: f32, pub dedos: [[f32; 4]; 5], t: f64, n: f32 }
/// desde qué diferencia (radianes) el ajuste es sospechoso
const G_RARO: f32 = 0.35;
impl Default for Correccion { fn default() -> Self { Correccion { giro: [0.0, 0.0, 0.0, 1.0], lejos: 0.0, dedos: [[0.0; 4]; 5], t: 0.0, n: 0.0 } } }
impl Correccion {
    /// `red` y `ajuste`: los dos giros de la palma; `lejos`: el logaritmo de la distancia del ajuste sobre la de la red;
    /// `dedos`: la diferencia de cada ángulo; `vel`: cuánto se mueve la mano (radianes por segundo)
    pub fn sumar(&mut self, red: [f32; 4], ajuste: [f32; 4], lejos: f32, dedos: [[f32; 4]; 5], vel: f32, t: f64) {
        if self.n > 0.0 && t - self.t > 1.5 { *self = Correccion::default(); }
        let dt = if self.n > 0.0 { ((t - self.t) as f32).clamp(1e-3, 0.5) } else { 1.0 / 30.0 }; self.t = t; self.n += 1.0;
        // (los primeros cuadros, el promedio: si no, tardaría segundos en llegar)
        let k = alfa(0.08 + 1.2 * (vel - 0.35).max(0.0), dt).max(1.0 / self.n);
        let c = qnorm(qpor(ajuste, qinv(red))); let d = qlog(qpor(c, qinv(self.giro)));
        // (un salto grande del ajuste casi no entra: con una palma casi de frente hay dos inclinaciones que en la imagen se
        // ven igual, y a veces cae en la equivocada por un rato. Sin esto, un puño de frente quedaba torcido hasta 50°)
        let g = (d[0] * d[0] + d[1] * d[1] + d[2] * d[2]).sqrt(); let kg = k * (G_RARO / g.max(G_RARO)).powi(2);
        self.giro = qnorm(qpor(qexp([d[0] * kg, d[1] * kg, d[2] * kg]), self.giro)); self.lejos += (lejos - self.lejos) * k;
        for i in 0..5 { for j in 0..4 { self.dedos[i][j] += (dedos[i][j] - self.dedos[i][j]) * k; } }
    }
    pub fn girar(&self, red: [f32; 4]) -> [f32; 4] { qnorm(qpor(self.giro, red)) }
}

#[cfg(test)]
mod prueba {
    use super::*;
    fn mano(cx: f32, cy: f32, a: f32, e: f32) -> [[f32; 3]; 21] { let (c, s) = (a.cos() * e, a.sin() * e); std::array::from_fn(|i| { let (x, y) = (((i % 5) as f32 - 2.0) * 30.0, ((i / 5) as f32 - 2.0) * 40.0); [c * x - s * y + cx, s * x + c * y + cy, 0.0] }) }
    /// sin ruido y quieta, la salida es la entrada; moviéndose entera a velocidad constante, casi no se queda atrás
    #[test]
    fn sigue_sin_atraso() {
        let mut f = FiltroMano::default(); let m = mano(200.0, 200.0, 0.3, 1.0);
        for k in 0..30 { let s = f.filtrar(&m, k as f64 / 30.0, 300.0); for i in 0..21 { assert!((s[i][0] - m[i][0]).abs() < 1e-2 && (s[i][1] - m[i][1]).abs() < 1e-2); } }
        let mut peor = 0f32;
        for k in 30..70 { let q = mano(200.0 + (k - 30) as f32 * 10.0, 200.0, 0.3 + (k - 30) as f32 * 0.03, 1.0); let s = f.filtrar(&q, k as f64 / 30.0, 300.0); if k > 40 { for i in 0..21 { peor = peor.max((s[i][0] - q[i][0]).hypot(s[i][1] - q[i][1])); } } }
        assert!(peor < 1.5, "se queda {peor} px atrás");
        // y adelantada 33 ms cae donde va a estar en el próximo cuadro
        let q = mano(200.0 + 40.0 * 10.0, 200.0, 0.3 + 40.0 * 0.03, 1.0); let s = f.predecir(1.0 / 30.0); for i in 0..21 { assert!((s[i][0] - q[i][0]).hypot(s[i][1] - q[i][1]) < 2.0); }
    }
    #[test]
    fn giro() {
        let mut f = FiltroGiro::default(); let q = qexp([0.3, -0.2, 0.9]); for k in 0..20 { f.filtrar(q, k as f64 / 30.0); }
        let s = f.filtrar(q, 1.0); let d = qlog(qpor(s, qinv(q))); assert!(d.iter().all(|x| x.abs() < 1e-3));
        let v = [0.4, 1.1, -0.3]; let w = qlog(qexp(v)); for k in 0..3 { assert!((v[k] - w[k]).abs() < 1e-4); }
    }
}
