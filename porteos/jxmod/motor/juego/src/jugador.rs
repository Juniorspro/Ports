//! El jugador, como jugador.js de la versión web (las mismas cuentas, para que se juegue igual): una cápsula de esferas
//! de radio 0,45 (los pies a 0,95 m del centro, los ojos a 1,67 m de los pies), camina a 6 m/s (corre ×1,35, agachado
//! ×0,5), salta 1,1 m, sube escalones de 0,45 m como Source, se pega a las rampas al bajar y choca con los triángulos y
//! los cuerpos fijos del mapa. La cámara: los ojos con la hundida al caer, el balanceo al caminar y el agacharse suave.
//! En el agua (aguaJugador de agua.js): a la cintura camina más lento, con el pecho abajo nada hacia donde mira, el aire dura
//! 12 s bajo el agua y después ahoga, y se sale saltando contra un borde bajo. Con los objetos sueltos de la física
//! (paso_con): choca con ellos, se para arriba y los empuja según su masa. Lo que todavía no: los vehículos.
use crate::fisica::Fisica;
use crate::mundo::{add, dot, esc, largo, Mundo, V};

const GRAV: f32 = 9.81;

/// lo que pide el jugador este paso: moverse (x: a la derecha, y: adelante, de -1 a 1), saltar, agacharse, correr
#[derive(Clone, Copy, Default, Debug)]
pub struct Entrada { pub x: f32, pub y: f32, pub saltar: bool, pub agachar: bool, pub correr: bool, /** deslizarse (corriendo en el piso) */ pub deslizar: bool, /** cuerpo a tierra */ pub tumbado: bool, /** sprint táctico (la palanca bien al fondo) */ pub tactico: bool, /** apuntando: camina más despacio */ pub apunta: bool }

pub struct Jugador {
    pub pos: V, pub vel: V, pub yaw: f32, pub pitch: f32,
    pub suelo: bool, pub suelo_n: V,
    pub radio: f32, pub medio: f32,
    pub vel_max: f32, pub acel: f32, pub salto: f32,
    /// las esferas del cuerpo (alto sobre el centro, si es el pie) parado y agachado
    esf: Vec<(f32, bool)>, esf_ag: Vec<(f32, bool)>,
    pub ojo_alto: f32, ojo_ag: f32, pub tam: f32,
    tiempo_suelo: f32, t_aire: f32, reloj: f32, salto_t: f32,
    ag_col: bool, pub agachado: bool,
    /// deslizándose (lo que le queda, en segundos) y cuerpo a tierra (y cuánto: 0 a 1, suave)
    pub desliz: f32, pub tumbado: bool, pub tumb_k: f32, /** de qué lado se tiró cuerpo a tierra: 0 de panza (adelante), 1 de espalda (atrás), 2 de costado hacia la derecha (empujando a la derecha), 3 hacia la izquierda */ pub tumb_lado: u8, /** agacharse del paso anterior y si estaba en el piso (para ver cuándo se aprieta y cuándo aterriza) */ pub ag_ant: bool, pub suelo_ant: bool, /** dónde estaba antes del último paso fijo y cuánto del próximo ya pasó (0 a 1): los ojos se dibujan entre los dos, así la cámara no avanza a saltos cuando los cuadros no caen justo en los pasos */ pub pos_ant: V, pub interp: f32, /** deslizándose, suave (0 a 1): el cuerpo echado atrás */ pub desl_k: f32,
    /// el sprint táctico (como Warzone): cuánto queda (segundos; se recarga solo o al cancelar un deslizamiento) y si va
    /// ahora (0 a 1, suave: el arma va levantada), los deslizamientos cancelados con un salto y el trepar a un borde
    /// (desde, hasta, de 0 a 1) con cuándo fue el último
    pub tac_carga: f32, pub tac_k: f32, pub cancelados: u32, /** deslizamientos y zambullidas (para los sonidos y las pruebas) */ pub deslizados: u32, pub zambullidas: u32, pub trepa: Option<(V, V, f32)>, trepa_t: f32, pub trepados: u32, /** los pies la última vez en el piso */ suelo_y: f32,
    pub noclip: bool,
    /// trepar también a los objetos de la física (Domo Aero: lo congelado con el Moldeador); apagado, sólo al mapa
    pub trepa_objetos: bool,
    // la cámara
    ojo_esc: f32, caida_v: f32, caida_p: f32, bob: f32, bob_k: f32, ag_k: f32,
    /// la gravedad propia del jugador (la de un mod), por la del mapa
    pub grav: f32,
    /// el último golpe al caer (velocidad), para el sonido y el temblor
    pub golpe: f32,
    /// el agua del mapa (cajas: x0, y0, z0, x1, y1, z1 —hasta arriba—), si nada, cuánta agua tiene encima de los pies, lo
    /// que frena el agua al caminar, el aire que le queda y la vida
    pub aguas: Vec<[f32; 6]>, pub nada: bool, pub hondo: f32, pub vadeo: f32, pub aire: f32, ahogo_t: f32, tiempo_salida: f32, pub vida: f32,
    /// cuántas veces saltó y cuántas se ahogó un poco (para los sonidos)
    pub saltos: u32, pub ahogos: u32,
    /// el blindaje (como Warzone: hasta 3 placas de 50), las placas de repuesto y desde cuándo no recibe daño (la vida se
    /// regenera sola a los 5 s)
    pub blindaje: f32, pub placas: u32, pub sin_dano: f32,
}

/// lo que dura el sprint táctico entero (segundos) y lo que tarda en recargarse del todo
pub const TAC_MAX: f32 = 4.0;
const TAC_RECARGA: f32 = 3.0;

impl Default for Jugador { fn default() -> Self { Jugador::nuevo() } }

impl Jugador {
    pub fn nuevo() -> Jugador {
        let mut j = Jugador { pos: [0.0, 5.0, 0.0], vel: [0.0; 3], yaw: 0.0, pitch: 0.0, suelo: false, suelo_n: [0.0, 1.0, 0.0], radio: 0.45, medio: 0.5,
            vel_max: 6.0, acel: 24.0, salto: 1.1, esf: vec![(-0.5, true), (0.0, false), (0.5, false)], esf_ag: vec![], ojo_alto: 1.67, ojo_ag: 0.0, tam: 1.0,
            tiempo_suelo: 0.0, t_aire: 0.0, reloj: 0.0, salto_t: -9.0, ag_col: false, agachado: false, desliz: 0.0, tumbado: false, tumb_k: 0.0, tumb_lado: 0, ag_ant: false, suelo_ant: true, pos_ant: [0.0; 3], interp: 1.0, desl_k: 0.0, tac_carga: TAC_MAX, tac_k: 0.0, cancelados: 0, deslizados: 0, zambullidas: 0, trepa: None, trepa_t: -9.0, trepados: 0, suelo_y: 0.0, noclip: false, trepa_objetos: false,
            ojo_esc: 0.0, caida_v: 0.0, caida_p: 0.0, bob: 0.0, bob_k: 0.0, ag_k: 0.0, grav: 1.0, golpe: 0.0,
            aguas: vec![], nada: false, hondo: 0.0, vadeo: 1.0, aire: 12.0, ahogo_t: 0.0, tiempo_salida: 0.0, vida: 100.0, saltos: 0, ahogos: 0, blindaje: 150.0, placas: 5, sin_dano: 99.0 };
        j.ag_esf(); j
    }
    /// agachado (como GMod: el cuerpo mide la mitad y los ojos van bien abajo): jugadorAgEsf
    fn ag_esf(&mut self) {
        let pie = -self.medio - self.radio; let tope = self.esf.last().map(|e| e.0).unwrap_or(0.0) + self.radio;
        let tope_ag = pie + (tope - pie) * 0.5; let alto = tope_ag - self.radio;
        self.esf_ag = if alto > -self.medio + 1e-3 { vec![(-self.medio, true), (alto, false)] } else { vec![(-self.medio, true)] };
        self.ojo_ag = (self.ojo_alto * 0.44).min(tope_ag - pie - 0.18);
    }

    /// aparecer en un punto (sobre el piso, como jugadorAparecer)
    pub fn aparecer(&mut self, m: &Mundo, p: V, yaw: Option<f32>) {
        self.pos = [p[0], p[1] + 1.2, p[2]]; self.vel = [0.0; 3]; self.blindaje = 150.0; self.placas = self.placas.max(5); self.sin_dano = 99.0; self.trepa = None;
        if let Some(y) = yaw { self.yaw = y; }
        self.pitch = 0.0;
        if let Some(h) = m.rayo([self.pos[0], self.pos[1] - self.medio, self.pos[2]], [0.0, -1.0, 0.0], 2.5) {
            if h.n[1] > 0.6 && h.t > self.radio { self.pos[1] -= h.t - self.radio; self.suelo = true; }
        }
    }

    /// saca una esfera (centro c, radio r) del mapa: triángulos y cuerpos fijos (esferaFuera)
    fn esfera_fuera(&mut self, m: &Mundo, f: &mut Option<&mut Fisica>, cerca: &[u32], c: &mut V, r: f32, corr: &mut V, es_pie: bool, ts: &mut Vec<u32>, cs: &mut Vec<u32>) {
        m.cerca(c[0] - r, c[2] - r, c[0] + r, c[2] + r, ts, cs);
        for &t in ts.iter() {
            // (lejos del plano del triángulo no lo toca)
            let n0 = m.normal(t); let a = m.vert(t, 0);
            let pl = n0[0] * (c[0] - a[0]) + n0[1] * (c[1] - a[1]) + n0[2] * (c[2] - a[2]);
            if pl >= r || pl <= -r { continue; }
            let p = m.tri_cercano(t, *c);
            let (dx, dy, dz) = (c[0] - p[0], c[1] - p[1], c[2] - p[2]); let d2 = dx * dx + dy * dy + dz * dz;
            if d2 >= r * r { continue; }
            let d = d2.sqrt();
            let n = if d > 1e-6 { [dx / d, dy / d, dz / d] } else { n0 };
            let k = r - d;
            // (los pies sobre piso caminable se sacan sólo para arriba: si no, parado en una loma se va resbalando)
            if es_pie && n[1] > 0.6 { let kv = k / n[1]; c[1] += kv; corr[1] += kv; self.suelo = true; self.suelo_n = n; }
            else { for e in 0..3 { c[e] += n[e] * k; corr[e] += n[e] * k; } }
        }
        for &b in cs.iter() {
            let a = m.cuerpos[b as usize].aabb;
            if c[0] + r < a[0] || c[0] - r > a[3] || c[1] + r < a[1] || c[1] - r > a[4] || c[2] + r < a[2] || c[2] - r > a[5] { continue; }
            let Some((n, d)) = m.fuera_de_cuerpo(b as usize, *c, r) else { continue };
            if es_pie && n[1] > 0.6 { let kv = d / n[1]; c[1] += kv; corr[1] += kv; }
            else { for e in 0..3 { c[e] += n[e] * d; corr[e] += n[e] * d; } }
            if es_pie && n[1] > 0.6 { self.suelo = true; self.suelo_n = n; }
        }
        // los objetos sueltos: el jugador sale de ellos y, si se mueven, los corre según su masa (un auto casi no, una caja sí)
        let Some(fz) = f.as_deref_mut() else { return };
        for &id in cerca {
            let Some(b) = fz.cuerpo(id) else { continue };
            // (lo agarrado y las partes de los muñecos —los NPC tirados—: se los atraviesa, como en la web)
            if b.agarrado || b.grupo >= crate::persona::GRUPO_MUNECO { continue; }
            let (din, masa) = (b.dinamico(), b.masa);
            for k in 0..fz.partes(id) {
                let c64 = [c[0] as f64, c[1] as f64, c[2] as f64];
                let Some((n, d)) = fz.empuje(id, k, c64, r as f64) else { continue };
                let (n, d) = ([n[0] as f32, n[1] as f32, n[2] as f32], d as f32);
                if din {
                    let kk = 80.0 / (80.0 + masa as f32);
                    for e in 0..3 { c[e] += n[e] * d * (1.0 - kk); corr[e] += n[e] * d * (1.0 - kk); }
                    if n[1] < 0.6 {
                        let emp = (d * 30.0).min(2.0) * kk;
                        if let Some(bm) = fz.cuerpo_mut(id) { bm.despertar(); for e in 0..3 { bm.vel[e] -= (n[e] * emp) as f64; } }
                    }
                } else if es_pie && n[1] > 0.6 { let kv = d / n[1]; c[1] += kv; corr[1] += kv; }
                else { for e in 0..3 { c[e] += n[e] * d; corr[e] += n[e] * d; } }
                if es_pie && n[1] > 0.6 { self.suelo = true; self.suelo_n = n; }
            }
        }
    }

    /// moverse en pasos chicos y sacar la cápsula de lo que toque (jugadorMoverChocar)
    fn mover_chocar(&mut self, m: &Mundo, f: &mut Option<&mut Fisica>, dt: f32, tramo: f32) {
        let pasos = ((largo(self.vel) * dt / tramo).ceil() as usize).max(1);
        self.suelo = false;
        let esf = if self.ag_col { self.esf_ag.clone() } else { self.esf.clone() };
        let (mut ts, mut cs) = (Vec::with_capacity(64), Vec::with_capacity(8));
        // (los objetos que se pueden tocar en todo el movimiento: la caja del recorrido con el radio y las esferas)
        let cerca = match f.as_deref_mut() {
            Some(fz) if !fz.cuerpos.is_empty() => {
                let (mut dy0, mut dy1) = (0.0f32, 0.0f32); for e in &esf { dy0 = dy0.min(e.0); dy1 = dy1.max(e.0); }
                let (p, v, r) = (self.pos, self.vel, self.radio + 0.25); let e = esc(v, dt);
                fz.cerca([(p[0].min(p[0] + e[0]) - r) as f64, (p[1].min(p[1] + e[1]) + dy0 - r) as f64, (p[2].min(p[2] + e[2]) - r) as f64,
                    (p[0].max(p[0] + e[0]) + r) as f64, (p[1].max(p[1] + e[1]) + dy1 + r) as f64, (p[2].max(p[2] + e[2]) + r) as f64])
            }
            _ => vec![],
        };
        for _ in 0..pasos {
            self.pos = add(self.pos, esc(self.vel, dt / pasos as f32));
            for _ in 0..2 {
                let mut corr = [0.0f32; 3];
                for &(dy, pie) in &esf {
                    let mut p = [self.pos[0], self.pos[1] + dy, self.pos[2]];
                    let r = self.radio;
                    self.esfera_fuera(m, f, &cerca, &mut p, r, &mut corr, pie, &mut ts, &mut cs);
                    self.pos = [p[0], p[1] - dy, p[2]];
                }
                // quitar la velocidad que va contra lo que chocó
                let cl = largo(corr);
                if cl > 1e-5 { let n = esc(corr, 1.0 / cl); let vn = dot(self.vel, n); if vn < 0.0 { self.vel = add(self.vel, esc(n, -vn)); } } else { break; }
            }
        }
    }

    /// ¿se puede parar? (agachado bajo un techo se queda agachado hasta salir)
    fn cabe_parado(&mut self, m: &Mundo, f: &mut Option<&mut Fisica>) -> bool {
        let ya = self.esf_ag.last().map(|e| e.0).unwrap_or(0.0);
        let (mut ts, mut cs) = (vec![], vec![]);
        let (suelo, sn) = (self.suelo, self.suelo_n);
        let esf = self.esf.clone(); let mut ok = true;
        for (dy, _) in esf {
            if dy <= ya + 1e-3 { continue; }
            let mut c = [self.pos[0], self.pos[1] + dy, self.pos[2]]; let mut corr = [0.0; 3];
            let r = self.radio * 0.96;
            self.esfera_fuera(m, f, &[], &mut c, r, &mut corr, false, &mut ts, &mut cs);
            if largo(corr) > 0.01 { ok = false; break; }
        }
        self.suelo = suelo; self.suelo_n = sn; ok
    }

    /// ¿cabe el cuerpo parado con el centro en p? (todas las esferas, un poco más chicas)
    fn cabe_en(&mut self, m: &Mundo, f: &mut Option<&mut Fisica>, p: V) -> bool {
        let (mut ts, mut cs) = (vec![], vec![]); let (suelo, sn) = (self.suelo, self.suelo_n); let esf = self.esf.clone(); let mut ok = true;
        for (dy, _) in esf { let mut c = [p[0], p[1] + dy, p[2]]; let mut corr = [0.0; 3]; self.esfera_fuera(m, f, &[], &mut c, self.radio * 0.9, &mut corr, false, &mut ts, &mut cs); if largo(corr) > 0.02 { ok = false; break; } }
        self.suelo = suelo; self.suelo_n = sn; ok
    }
    /// el borde al que se puede trepar delante (como Warzone): una pared a menos de 0,9 m a la altura del pecho, con el
    /// piso de arriba entre 0,6 y 2,05 m sobre los pies, casi plano, sin techo encima y con lugar para pararse. Devuelve
    /// dónde queda el centro del cuerpo arriba
    fn borde(&mut self, m: &Mundo, f: &mut Option<&mut Fisica>, fw: V) -> Option<V> {
        let pies = self.pos[1] - 0.95;
        // (con `trepa_objetos`, los rayos ven también los cuerpos de la física, salvo lo agarrado)
        let objetos = self.trepa_objetos;
        let mut rayo = |o: V, d: V, max: f32| -> Option<crate::mundo::Golpe> {
            if objetos { if let Some(fz) = f.as_deref_mut() {
                let agarrados: Vec<u32> = fz.cuerpos.iter().filter(|b| b.agarrado || b.grupo >= crate::persona::GRUPO_MUNECO).map(|b| b.id).collect();
                return fz.rayo(m, [o[0] as f64, o[1] as f64, o[2] as f64], [d[0] as f64, d[1] as f64, d[2] as f64], max as f64, &agarrados).map(|g| crate::mundo::Golpe { t: g.t as f32, n: [g.n[0] as f32, g.n[1] as f32, g.n[2] as f32] });
            } }
            m.rayo(o, d, max)
        };
        let h = rayo([self.pos[0], pies + 1.0, self.pos[2]], fw, self.radio + 0.5)?;
        if h.n[1].abs() > 0.5 { return None; }
        let d = h.t + 0.4; let alto = pies + 2.3; let q = [self.pos[0] + fw[0] * d, alto, self.pos[2] + fw[2] * d];
        let arriba = rayo(q, [0.0, -1.0, 0.0], 2.3 - 0.45)?;
        if arriba.n[1] < 0.7 { return None; }
        let tope = alto - arriba.t; let sube = tope - pies;
        // (saltando se llega un poco más alto, pero no más de 2,3 m sobre el piso de donde saltó)
        if !(0.6..=2.05).contains(&sube) || (!self.suelo && tope - self.suelo_y > 2.3) { return None; }
        // (sin techo sobre la cabeza al subir)
        if m.rayo([self.pos[0], self.pos[1] + 0.9, self.pos[2]], [0.0, 1.0, 0.0], sube + 0.1).is_some() { return None; }
        let b = [q[0], tope + 0.97, q[2]];
        if !self.cabe_en(m, f, b) { return None; }
        Some(b)
    }
    /// el agua en (x, y, z): la caja que la tiene (aguaEn)
    fn agua_en(&self, x: f32, y: f32, z: f32) -> Option<[f32; 6]> {
        self.aguas.iter().copied().find(|v| v[4] > v[1] + 0.002 && y >= v[1] - 0.02 && y <= v[4] && x >= v[0] && x <= v[3] && z >= v[2] && z <= v[5])
    }
    /// el jugador en el agua (aguaJugador): devuelve si nada (entonces ya se movió)
    fn agua_paso(&mut self, m: &Mundo, f: &mut Option<&mut Fisica>, dt: f32, ent: &Entrada) -> bool {
        let pies = self.pos[1] - 0.95; let alto = 1.9 * self.tam; let v = self.agua_en(self.pos[0], pies + 0.02, self.pos[2]);
        self.hondo = v.map(|v| (v[4] - pies).max(0.0)).unwrap_or(0.0); let ojos = pies + self.ojo_alto;
        self.vadeo = 1.0 - 0.45 * (self.hondo / (0.62 * alto)).clamp(0.0, 1.0);   // (con el agua a la cintura, 55 % más lento)
        // el aire: con los ojos bajo el agua dura 12 s; después se ahoga de a 10 por segundo, como en HL2
        if let Some(v) = v.filter(|v| ojos < v[4] - 0.03) {
            let _ = v; self.aire -= dt;
            if self.aire < 0.0 { self.ahogo_t -= dt; if self.ahogo_t <= 0.0 { self.ahogo_t = 1.0; self.vida -= 10.0; self.ahogos += 1; } }
        } else { self.aire = (self.aire + dt * 4.0).min(12.0); self.ahogo_t = 0.0; }
        self.nada = v.is_some() && self.hondo > 0.66 * alto && !self.noclip;   // (el agua pasa el pecho)
        if !self.nada { return false; }
        let v = v.unwrap();
        // como en Source: se nada hacia donde mira la cámara; el salto sube y agacharse baja (hasta 20° para abajo se sigue
        // por la superficie: en el celular la cámara casi nunca queda derecha)
        let fv = [self.yaw.sin() * self.pitch.cos(), self.pitch.sin(), self.yaw.cos() * self.pitch.cos()]; let rgt = [-self.yaw.cos(), 0.0, self.yaw.sin()];
        let dz = 0.34; let fy = if fv[1].abs() < dz { 0.0 } else { (fv[1] - fv[1].signum() * dz) / (1.0 - dz) };
        let mut w = [fv[0] * ent.y + rgt[0] * ent.x, fy * ent.y + if ent.saltar { 1.0 } else { 0.0 } - if ent.agachar { 1.0 } else { 0.0 }, fv[2] * ent.y + rgt[2] * ent.x];
        let wl = largo(w).min(1.0); if wl > 1e-3 { w = esc(w, 1.0 / largo(w)); }
        let vm = self.vel_max * 0.62 * if ent.correr { 1.3 } else { 1.0 };
        let mut ty = w[1] * vm * wl;
        // (sin apretar nada flota con la cara justo afuera; nadando derecho cerca de la superficie, se queda ahí)
        if wl < 0.05 || (w[1].abs() < 0.05 && ojos > v[4] - 0.45) { ty = ((v[4] + 0.12 - ojos) * 2.2).clamp(-0.8, 1.6); }
        if ojos > v[4] + 0.3 && ty > 0.0 { ty = 0.0; }
        let kv = (dt * (3.2 + self.vel[1].abs() * 0.9)).min(1.0);   // (al caer rápido el agua frena enseguida)
        self.vel[0] += (w[0] * vm * wl - self.vel[0]) * kv; self.vel[1] += (ty - self.vel[1]) * kv; self.vel[2] += (w[2] * vm * wl - self.vel[2]) * kv;
        // salir del agua: con el salto, en la superficie y contra un borde a menos de un metro sobre el agua
        if ent.saltar && ojos > v[4] - 0.35 && self.tiempo_salida <= 0.0 {
            let f = [self.yaw.sin(), 0.0, self.yaw.cos()];
            let pared = m.rayo([self.pos[0], v[4] - 0.1, self.pos[2]], f, self.radio + 0.6).is_some();
            let libre = m.rayo([self.pos[0], v[4] + 1.05, self.pos[2]], f, self.radio + 0.7).is_none();
            if pared && libre { self.vel = [f[0] * 2.2, 6.4, f[2] * 2.2]; self.tiempo_salida = 0.6; }
        }
        self.tiempo_salida -= dt;
        self.mover_chocar(m, f, dt, 0.25);
        self.tiempo_suelo = 0.0; self.bob_k *= (-dt * 8.0).exp();
        true
    }

    /// un paso de la física del jugador (jugadorPaso)
    pub fn paso(&mut self, m: &Mundo, dt: f32, ent: &Entrada) { self.paso_con(m, None, dt, ent) }
    /// un paso con los objetos sueltos de la física: se choca con ellos, se para arriba y los empuja (empujarDeCuerpo)
    pub fn paso_con(&mut self, m: &Mundo, mut fis: Option<&mut Fisica>, dt: f32, ent: &Entrada) {
        let f = &mut fis;
        self.reloj += dt; self.golpe = 0.0;
        if !self.aguas.is_empty() && !self.noclip && self.agua_paso(m, f, dt, ent) { return; }
        let (sy, cy) = (self.yaw.sin(), self.yaw.cos());
        // (adelante +Z girado; la derecha es -X girado, como en el juego)
        let fw = [sy, 0.0, cy]; let rgt = [-cy, 0.0, sy];
        // (trepando a un borde, como Warzone: primero sube y después pasa por encima, en 0,45 s; sin física mientras)
        if let Some((a, b, t)) = self.trepa {
            let t = t + dt / 0.45; let s = |k: f32| k * k * (3.0 - 2.0 * k);
            if t >= 1.0 { self.pos = b; self.trepa = None; self.vel = esc(fw, 2.5); self.suelo = true; self.tiempo_suelo = 0.1; self.t_aire = 0.0; }
            else { let (ku, kf) = ((t / 0.62).min(1.0), ((t - 0.4) / 0.6).clamp(0.0, 1.0)); self.pos = [a[0] + (b[0] - a[0]) * s(kf), a[1] + (b[1] - a[1]) * s(ku), a[2] + (b[2] - a[2]) * s(kf)]; self.vel = [0.0; 3]; self.trepa = Some((a, b, t)); }
            self.ag_col = false; self.desliz = 0.0; self.tumbado = false; return;
        }
        if ent.saltar && ent.y > 0.3 && !self.tumbado && self.reloj - self.trepa_t > 0.6 && (self.suelo || self.t_aire < 0.7) {
            if let Some(b) = self.borde(m, f, fw) { self.trepa = Some((self.pos, b, 0.0)); self.trepa_t = self.reloj; self.trepados += 1; return; }
        }
        // (el sprint táctico: con la palanca al fondo yendo para adelante, mientras quede; se recarga despacio sin usarlo)
        // (en cualquier dirección, como el «omnimovimiento» de CoD: basta la palanca al fondo)
        let tac = ent.tactico && ent.correr && (ent.x * ent.x + ent.y * ent.y).sqrt() > 0.7 && self.tac_carga > 0.0 && !ent.apunta && !self.agachado && (self.suelo || self.t_aire < 0.3);
        if tac { self.tac_carga = (self.tac_carga - dt).max(0.0); } else { self.tac_carga = (self.tac_carga + dt * TAC_MAX / TAC_RECARGA).min(TAC_MAX); }
        self.tac_k += ((tac as u8 as f32) - self.tac_k) * (dt * 9.0).min(1.0);
        let mut wish = [fw[0] * ent.y + rgt[0] * ent.x, 0.0, fw[2] * ent.y + rgt[2] * ent.x];
        let wl = largo(wish).min(1.0); if wl > 1e-3 { wish = esc(wish, 1.0 / largo(wish)); }
        // (deslizarse: corriendo en el piso, un envión para adelante que se frena solo, agachado; cuerpo a tierra: chocando como
        // agachado, despacio y con los ojos casi en el piso. Al terminar se para sólo si cabe)
        let hv = (self.vel[0] * self.vel[0] + self.vel[2] * self.vel[2]).sqrt();
        // (también con el botón de agacharse: apretarlo corriendo —con la mira alcanza con moverse—; y si se lo mantiene
        // apretado en el aire, al tocar el piso se desliza otra vez, una y otra vez: deslizar, saltar, deslizar…)
        let ag_sube = ent.agachar && !self.ag_ant; self.ag_ant = ent.agachar;
        let aterriza = self.suelo && !self.suelo_ant; self.suelo_ant = self.suelo;
        let rapido = hv > 1.2; // (también caminando, no sólo corriendo)
        let pide = ent.deslizar || (rapido && !self.tumbado && (ag_sube || (aterriza && ent.agachar)));
        if pide && self.suelo && !self.noclip && self.desliz <= 0.0 && hv > 1.2 {
            // (como CoD: un envión hacia donde se empuja la palanca —o hacia donde iba—, más largo; encadenados no se
            // acelera sin fin: hasta 13 m/s)
            let s = if hv > self.vel_max * 1.12 { (hv * 1.25).max(10.5).min(13.0) } else { (hv * 1.7).max(7.5).min(9.5) }; let d = if wl > 0.3 { wish } else { [self.vel[0] / hv, 0.0, self.vel[2] / hv] };
            self.vel[0] = d[0] * s; self.vel[2] = d[2] * s; self.desliz = 1.25; self.tumbado = false; self.deslizados += 1;
        }
        // (zambullida, como CoD: cuerpo a tierra corriendo es tirarse para adelante y caer acostado)
        // (de qué lado cae: hacia donde empuja la palanca —o hacia donde iba—; atrás de espalda, a los costados de costado)
        if ent.tumbado && !self.tumbado {
            let (lx, ly) = if wl > 0.3 { (ent.x, ent.y) } else if hv > 1.0 { ((self.vel[0] * rgt[0] + self.vel[2] * rgt[2]) / hv, (self.vel[0] * fw[0] + self.vel[2] * fw[2]) / hv) } else { (0.0, 1.0) };
            self.tumb_lado = if ly < -0.5 && -ly >= lx.abs() { 1 } else if lx.abs() > 0.5 && lx.abs() > ly.abs() { if lx > 0.0 { 2 } else { 3 } } else { 0 };
        }
        if ent.tumbado && !self.tumbado && self.suelo && !self.noclip && hv > if self.tumb_lado == 0 { 6.5 } else { 3.5 } {
            let d = if wl > 0.3 { wish } else { [self.vel[0] / hv, 0.0, self.vel[2] / hv] }; let s = (hv * 1.1).max(8.0);
            self.vel = [d[0] * s, 3.4, d[2] * s]; self.suelo = false; self.tiempo_suelo = 0.0; self.salto_t = self.reloj; self.zambullidas += 1;
        }
        // (termina cuando ya va más lento que caminando: nunca queda «caminando agachado despacito»)
        if self.desliz > 0.0 { self.desliz -= dt; if hv < (self.vel_max * 0.62).max(2.4) || !self.suelo && self.t_aire > 0.3 { self.desliz = 0.0; } }
        // (cancelar el deslizamiento saltando, como Warzone: sigue con el envión, se para y recarga el sprint táctico)
        let mut cancela = false;
        if self.desliz > 0.0 && ent.saltar && self.suelo { cancela = true; self.desliz = 0.0; self.ag_col = false; self.tac_carga = TAC_MAX; self.cancelados += 1; }
        self.tumbado = ent.tumbado && !self.noclip && self.desliz <= 0.0;
        if self.tumbado || self.desliz > 0.0 { self.ag_col = true; }
        else if ent.agachar || self.noclip { self.ag_col = !self.noclip && ent.agachar; } else if self.ag_col && self.cabe_parado(m, f) { self.ag_col = false; }
        let agachado = ent.agachar || self.ag_col; self.agachado = agachado;
        let vmax = self.vel_max * if tac { 1.62 } else if ent.correr && !self.tumbado && !ent.apunta { 1.35 } else { 1.0 } * if self.tumbado { 0.22 } else if agachado { 0.5 } else { 1.0 }
            * if ent.apunta && !self.tumbado { 0.62 } else { 1.0 } * self.vadeo;
        if self.noclip {
            let fv = [self.yaw.sin() * self.pitch.cos(), self.pitch.sin(), self.yaw.cos() * self.pitch.cos()];
            let sube = if ent.saltar { 1.0 } else { 0.0 } - if ent.agachar { 1.0 } else { 0.0 };
            self.vel = [(fv[0] * ent.y + rgt[0] * ent.x) * vmax * 2.0, (fv[1] * ent.y + sube) * vmax * 2.0, (fv[2] * ent.y + rgt[2] * ent.x) * vmax * 2.0];
            self.pos = add(self.pos, esc(self.vel, dt)); return;
        }
        let acel = if self.desliz > 0.0 { 0.0 } else if self.suelo { self.acel } else { self.acel * 0.35 };
        if self.desliz > 0.0 && self.suelo {
            // (como CoD: casi sin frenar al principio y frenando cada vez más al final)
            let t = ((1.25 - self.desliz) / 1.25).clamp(0.0, 1.0); let k = (-dt * (0.2 + 2.0 * t * t)).exp(); self.vel[0] *= k; self.vel[2] *= k;
            // (deslizando se dobla un poco hacia la palanca)
            if wl > 0.3 { let hv2 = (self.vel[0] * self.vel[0] + self.vel[2] * self.vel[2]).sqrt(); let t = (dt * 2.0).min(1.0); let nx = self.vel[0] / hv2.max(1e-4) * (1.0 - t) + wish[0] * t; let nz = self.vel[2] / hv2.max(1e-4) * (1.0 - t) + wish[2] * t; let nl = (nx * nx + nz * nz).sqrt().max(1e-4); self.vel[0] = nx / nl * hv2; self.vel[2] = nz / nl * hv2; }
        }
        // (en el aire no se frena: si venía más rápido —saltando de un deslizamiento— conserva el envión y sólo dobla hacia
        // la palanca; así se encadena deslizar, saltar y deslizar sin perder velocidad)
        let va = if self.suelo { vmax * wl } else { (vmax * wl).max((self.vel[0] * self.vel[0] + self.vel[2] * self.vel[2]).sqrt().min(13.0) * wl.max(0.0)) };
        let (tx, tz) = (wish[0] * va, wish[2] * va);
        let (dvx, dvz) = (tx - self.vel[0], tz - self.vel[2]); let dl = (dvx * dvx + dvz * dvz).sqrt();
        let mx = acel * dt * if self.suelo || wl > 0.0 { 1.0 } else { 0.2 };
        if dl > 0.0 { let k = (mx / dl).min(1.0); self.vel[0] += dvx * k; self.vel[2] += dvz * k; }
        let g = GRAV * m.gravedad * self.grav;
        // (también recién despegado del piso, 0,12 s: en una escalera el pie toca las puntas y no siempre está «en el piso»)
        // (saltando del deslizamiento sale en el mismo paso, sin esperar)
        if ent.saltar && ((self.suelo && (self.tiempo_suelo > 0.05 || cancela)) || (!self.suelo && self.t_aire < 0.12 && self.reloj - self.salto_t > 0.4 && self.vel[1] < 1.0)) {
            self.vel[1] = (2.0 * g.abs() * self.salto).sqrt() * if g < 0.0 { -1.0 } else { 1.0 }; self.suelo = false; self.tiempo_suelo = 0.0; self.salto_t = self.reloj; self.saltos += 1;
        }
        if !self.suelo { self.vel[1] -= g * dt; } else if self.vel[1] < 0.0 { self.vel[1] = -0.5; }
        let (vy_antes, era_suelo) = (self.vel[1], self.suelo);
        let (p0, v0) = (self.pos, self.vel);
        self.mover_chocar(m, f, dt, 0.25);
        if !ent.saltar && (era_suelo || (self.t_aire < 0.25 && self.vel[1] < 1.0)) { self.escalon(m, f, dt, p0, v0, tx, tz); }
        // (caminando —sin haber saltado—, chocar con la punta de un escalón no lanza para arriba)
        if !ent.saltar && self.reloj - self.salto_t > 0.35 && (era_suelo || self.t_aire < 0.25) && g > 0.0 && self.vel[1] > 0.0 { self.vel[1] = 0.0; }
        self.t_aire = if self.suelo { 0.0 } else { self.t_aire + dt };
        // pegarse al piso al bajar rampas (si estaba en el piso y no saltó)
        if !self.suelo && era_suelo && self.vel[1] <= 0.0 {
            if let Some(h) = m.rayo([self.pos[0], self.pos[1] - self.medio, self.pos[2]], [0.0, -1.0, 0.0], self.radio + 0.35) {
                if h.n[1] > 0.6 { self.pos[1] -= h.t - self.radio; self.suelo = true; self.vel[1] = -0.5; self.mover_chocar(m, f, 0.0, 0.25); self.suelo = true; }
            }
        }
        if self.suelo { self.suelo_y = self.pos[1] - 0.95; }
        if self.suelo { self.tiempo_suelo += dt; if wl < 0.01 && self.desliz <= 0.0 { let k = (-dt * 12.0).exp(); self.vel[0] *= k; self.vel[2] *= k; } } else { self.tiempo_suelo = 0.0; }
        // la cámara: golpe al caer y balanceo al caminar
        if !era_suelo && self.suelo && vy_antes < -3.0 { self.caida_v = self.caida_v.max((-vy_antes * 0.36).min(3.0)); self.golpe = -vy_antes; }
        let vh = (self.vel[0] * self.vel[0] + self.vel[2] * self.vel[2]).sqrt();
        if self.suelo { self.bob += vh * dt * 1.75; }
        self.bob_k += ((if self.suelo { (vh / 6.0).min(1.0) } else { 0.0 }) - self.bob_k) * (dt * 8.0).min(1.0);
        self.ag_k += ((if agachado { 1.0 } else { 0.0 }) - self.ag_k) * (dt * 12.0).min(1.0);
        // (el cuerpo echado atrás al deslizarse: en el paso, así anda también en tercera persona)
        self.desl_k += (((self.desliz > 0.0) as u8 as f32) - self.desl_k) * (dt * 10.0).min(1.0);
    }

    /// subir un escalón (como Source: StepSize de 0,45 m): si el paso avanzó menos del 92 % de lo que quería, se prueba
    /// subir, avanzar y bajar; si así avanza más y queda parado en piso caminable, vale ese (jugadorEscalon)
    fn escalon(&mut self, m: &Mundo, f: &mut Option<&mut Fisica>, dt: f32, p0: V, v0: V, tx: f32, tz: f32) {
        let quiere_mas = (tx * tx + tz * tz).sqrt() > (v0[0] * v0[0] + v0[2] * v0[2]).sqrt();
        let (vx, vz) = if quiere_mas { (tx, tz) } else { (v0[0], v0[2]) };
        let quiero = (vx * vx + vz * vz).sqrt() * dt; if quiero < 1e-4 || self.noclip { return; }
        let hecho = ((self.pos[0] - p0[0]).powi(2) + (self.pos[2] - p0[2]).powi(2)).sqrt(); if hecho > quiero * 0.92 { return; }
        let (gp, gv, gn, gs) = (self.pos, self.vel, self.suelo_n, self.suelo);
        let alto = 0.45 * self.tam.clamp(0.6, 1.0);
        self.pos = p0; self.vel = [0.0, alto / dt, 0.0]; self.mover_chocar(m, f, dt, 0.25);
        let subio = self.pos[1] - p0[1];
        if subio > 0.04 {
            self.vel = [vx, 0.0, vz]; self.mover_chocar(m, f, dt, 0.25);
            // (la bajada en pasitos de 4 cm: de a más el pie atravesaba la punta del escalón)
            self.vel = [0.0, -(subio + 0.06) / dt, 0.0]; self.mover_chocar(m, f, dt, 0.04);
            let avance = ((self.pos[0] - p0[0]).powi(2) + (self.pos[2] - p0[2]).powi(2)).sqrt(); let dh = self.pos[1] - p0[1];
            if self.suelo && avance > hecho + quiero * 0.08 && dh > -0.02 && dh < alto + 0.02 { self.vel = [vx, -0.5, vz]; self.ojo_esc += dh.max(0.0); return; }
        }
        self.pos = gp; self.vel = gv; self.suelo_n = gn; self.suelo = gs;
    }

    /// dónde van los ojos este cuadro (con la hundida al caer, el balanceo y el agacharse suave), y la inclinación del
    /// balanceo (jugadorCamara, primera persona)
    pub fn ojos(&mut self, dt: f32) -> (V, f32) {
        let dt = dt.clamp(0.0, 0.05);
        self.caida_v += (-self.caida_p * 90.0 - self.caida_v * 13.0) * dt; self.caida_p += self.caida_v * dt;
        let ag = if self.noclip { 0.0 } else { self.ag_k };
        let dy = -self.caida_p * 0.45 + self.bob.sin().abs() * 0.035 * self.bob_k - 0.015 * self.bob_k;
        self.ojo_esc *= (-dt * 10.0).exp();
        self.tumb_k += ((self.tumbado as u8 as f32) - self.tumb_k) * (dt * 14.0).min(1.0);
        let tumb = (self.ojo_ag - 0.34).max(0.0) * self.tumb_k;
        let oy = self.pos[1] - 0.95 + self.ojo_alto + (self.ojo_ag - self.ojo_alto) * ag + dy - self.ojo_esc - tumb;
        let p = self.pos_vista();
        ([p[0], oy + p[1] - self.pos[1], p[2]], self.bob.sin() * 0.006 * self.bob_k)
    }
    /// dónde se dibuja (entre el paso anterior y el último, según `interp`; si saltó lejos —un teletransporte—, donde está)
    pub fn pos_vista(&self) -> V {
        let d = [self.pos[0] - self.pos_ant[0], self.pos[1] - self.pos_ant[1], self.pos[2] - self.pos_ant[2]];
        let a = if d[0] * d[0] + d[1] * d[1] + d[2] * d[2] < 1.0 { self.interp.clamp(0.0, 1.0) - 1.0 } else { 0.0 };
        [self.pos[0] + d[0] * a, self.pos[1] + d[1] * a, self.pos[2] + d[2] * a]
    }
}

impl Jugador {
    /// jugadorMoverChocar desde afuera (volar, de nativos.js: el mod mueve y esto saca la cápsula de lo que toca)
    pub fn mover_chocar_ext(&mut self, m: &Mundo, mut fis: Option<&mut Fisica>, dt: f32) { let f = &mut fis; self.mover_chocar(m, f, dt, 0.25); }
}

#[cfg(test)]
mod pruebas_warzone {
    use super::*;
    use crate::mundo::{cruz, sub};
    /// un piso grande y una caja de alto `h` delante (de z 2 a 3), con las caras para afuera
    fn mundo(h: f32) -> Mundo {
        let mut t: Vec<f32> = vec![];
        let mut tri = |a: V, b: V, c: V, n: V| { let k = cruz(sub(b, a), sub(c, a)); if dot(k, n) >= 0.0 { t.extend_from_slice(&[a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]]); } else { t.extend_from_slice(&[a[0], a[1], a[2], c[0], c[1], c[2], b[0], b[1], b[2]]); } };
        let mut quad = |a: V, b: V, c: V, d: V, n: V| { tri(a, b, c, n); tri(a, c, d, n); };
        quad([-30.0, 0.0, -30.0], [30.0, 0.0, -30.0], [30.0, 0.0, 30.0], [-30.0, 0.0, 30.0], [0.0, 1.0, 0.0]);
        let (x0, x1, z0, z1) = (-3.0, 3.0, 2.0, 3.0);
        quad([x0, h, z0], [x1, h, z0], [x1, h, z1], [x0, h, z1], [0.0, 1.0, 0.0]);
        quad([x0, 0.0, z0], [x1, 0.0, z0], [x1, h, z0], [x0, h, z0], [0.0, 0.0, -1.0]);
        quad([x0, 0.0, z1], [x1, 0.0, z1], [x1, h, z1], [x0, h, z1], [0.0, 0.0, 1.0]);
        quad([x0, 0.0, z0], [x0, 0.0, z1], [x0, h, z1], [x0, h, z0], [-1.0, 0.0, 0.0]);
        quad([x1, 0.0, z0], [x1, 0.0, z1], [x1, h, z1], [x1, h, z0], [1.0, 0.0, 0.0]);
        Mundo::nuevo(t, vec![], 1.0)
    }
    fn correr_hasta(j: &mut Jugador, m: &Mundo, seg: f32, ent: Entrada) { let n = (seg * 60.0) as usize; for _ in 0..n { j.paso(m, 1.0 / 60.0, &ent); } }
    #[test]
    fn trepa_bordes_y_no_paredes() {
        for (h, debe) in [(1.2f32, true), (1.9, true), (2.6, false)] {
            let m = mundo(h); let mut j = Jugador::nuevo(); j.aparecer(&m, [0.0, 0.0, 0.0], Some(0.0)); correr_hasta(&mut j, &m, 0.5, Entrada::default());
            correr_hasta(&mut j, &m, 0.6, Entrada { y: 1.0, ..Default::default() });
            for _ in 0..54 { j.paso(&m, 1.0 / 60.0, &Entrada { y: 1.0, saltar: true, ..Default::default() }); if j.trepados > 0 { break; } }
            for _ in 0..40 { if j.trepa.is_none() { break; } j.paso(&m, 1.0 / 60.0, &Entrada::default()); }
            correr_hasta(&mut j, &m, 0.3, Entrada::default());
            let pies = j.pos[1] - 0.95;
            println!("caja de {h} m: trepó {} veces, pies a {pies:.2} m, z {:.2}", j.trepados, j.pos[2]);
            if debe { assert!(j.trepados == 1 && (pies - h).abs() < 0.12 && j.pos[2] > 2.0 && j.pos[2] < 3.6, "tenía que subir a {h}"); } else { assert!(j.trepados == 0 && pies < 1.5, "no tenía que subir a {h}"); }
        }
    }
    #[test]
    fn sprint_tactico_y_cancelar() {
        let m = mundo(0.01); let mut j = Jugador::nuevo(); j.aparecer(&m, [0.0, 0.0, -25.0], Some(0.0)); correr_hasta(&mut j, &m, 0.5, Entrada::default());
        let hv = |j: &Jugador| (j.vel[0] * j.vel[0] + j.vel[2] * j.vel[2]).sqrt();
        correr_hasta(&mut j, &m, 1.0, Entrada { y: 1.0, correr: true, ..Default::default() }); let corre = hv(&j);
        correr_hasta(&mut j, &m, 1.0, Entrada { y: 1.0, correr: true, tactico: true, ..Default::default() }); let tac = hv(&j); let carga = j.tac_carga;
        correr_hasta(&mut j, &m, 0.5, Entrada { y: 1.0, correr: true, apunta: true, ..Default::default() }); let apunta = hv(&j);
        println!("corre {corre:.2} m/s · táctico {tac:.2} (queda {carga:.2} s) · apuntando {apunta:.2}");
        assert!(tac > corre * 1.15 && carga < TAC_MAX - 0.9 && apunta < corre * 0.75);
        // (deslizarse y cancelar saltando: sigue rápido, recarga el táctico y queda parado)
        correr_hasta(&mut j, &m, 0.6, Entrada { y: 1.0, correr: true, ..Default::default() });
        j.paso(&m, 1.0 / 60.0, &Entrada { y: 1.0, correr: true, deslizar: true, ..Default::default() }); let d = j.desliz;
        correr_hasta(&mut j, &m, 0.2, Entrada { y: 1.0, correr: true, ..Default::default() });
        j.tac_carga = 0.5; j.paso(&m, 1.0 / 60.0, &Entrada { y: 1.0, correr: true, saltar: true, ..Default::default() });
        println!("deslizando {d:.2} s → cancelado {} · {:.2} m/s · táctico {:.2} · agachado {}", j.cancelados, hv(&j), j.tac_carga, j.ag_col);
        assert!(d > 0.5 && j.cancelados == 1 && j.desliz <= 0.0 && j.tac_carga > TAC_MAX - 0.1 && hv(&j) > corre * 0.95 && !j.ag_col);
    }
    #[test]
    fn omnimovimiento_y_zambullida() {
        let m = mundo(0.01); let mut j = Jugador::nuevo(); j.aparecer(&m, [0.0, 0.0, -25.0], Some(0.0)); correr_hasta(&mut j, &m, 0.5, Entrada::default());
        let hv = |j: &Jugador| (j.vel[0] * j.vel[0] + j.vel[2] * j.vel[2]).sqrt();
        // (sprint táctico de costado)
        correr_hasta(&mut j, &m, 1.0, Entrada { x: 1.0, correr: true, tactico: true, ..Default::default() }); let lado = hv(&j);
        // (deslizarse hacia atrás a la izquierda: va para donde empuja la palanca)
        correr_hasta(&mut j, &m, 0.5, Entrada { y: 1.0, correr: true, ..Default::default() });
        j.paso(&m, 1.0 / 60.0, &Entrada { x: -0.7, y: -0.7, correr: true, deslizar: true, ..Default::default() }); let dv = j.vel;
        correr_hasta(&mut j, &m, 1.2, Entrada::default());
        // (zambullida: cuerpo a tierra corriendo)
        correr_hasta(&mut j, &m, 1.0, Entrada { y: 1.0, correr: true, ..Default::default() }); let antes = hv(&j);
        j.paso(&m, 1.0 / 60.0, &Entrada { y: 1.0, correr: true, tumbado: true, ..Default::default() }); let (vy, h0) = (j.vel[1], hv(&j));
        correr_hasta(&mut j, &m, 1.0, Entrada { tumbado: true, ..Default::default() });
        println!("táctico de costado {lado:.2} m/s · deslizar atrás-izquierda vel {:?} · zambullida: {antes:.2} → {h0:.2} m/s, sube {vy:.2} · acostado {} ({} zambullidas)", dv, j.tumbado, j.zambullidas);
        assert!(lado > 9.0 && dv[2] < -5.0 && j.zambullidas == 1 && vy > 3.0 && h0 > antes && j.tumbado);
    }
}
