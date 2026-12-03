//! Las armas de fuego del juego son las propias de JXMod: «JXM Armas», las de M9K (el pack clásico de la Workshop,
//! liviano y animado) recortadas y con nuestra pintura (herramientas/armas_jxm.py), que vienen en la APK. Tal cual el mod:
//! al sacar la pistola, el SMG, la AKM, la escopeta, el francotirador o el RPG se pone el arma de M9K que le toca, con
//! su modelo de primera persona —sus brazos y sus animaciones originales—, sus sonidos, su mira de hierro y su
//! retroceso. Lo de Warzone del jugador sigue (sprint táctico, deslizarse, trepar, cuerpo a tierra, placas, vida que
//! vuelve). Ajustes → Controles → «Armas propias (M9K)» las apaga (queda el arma vieja del juego). Hijo de comun.rs.
use super::*;

/// el addon de las armas propias (viene en la APK: app.rs lo copia a los addons)
pub const PACK: &str = "jxm_armas";
/// un arma del juego y la de M9K que la reemplaza: su clase
pub struct M9k { pub n: &'static str, pub clase: &'static str }
pub const M9K: [M9k; 7] = [
    M9k { n: "Pistol", clase: "m9k_m92beretta" },
    M9k { n: "Revolver", clase: "m9k_coltpython" },
    M9k { n: "Smg", clase: "m9k_mp7" },
    M9k { n: "Akm", clase: "m9k_ak47" },
    M9k { n: "Shotgun", clase: "m9k_remington870" },
    M9k { n: "Sniper", clase: "m9k_intervention" },
    M9k { n: "RPG", clase: "m9k_rpg7" },
];
pub fn m9k_de(n: &str) -> Option<&'static M9k> { M9K.iter().find(|x| x.n == n) }
/// el arma del juego que corresponde a una de estas (la pose del cuerpo al tenerla: el AK como el Akm, no como pistola)
pub fn m9k_juego_de(clase: &str) -> Option<&'static str> { let c = clase.trim_start_matches("gm:"); M9K.iter().find(|x| x.clase == c).map(|x| x.n) }

impl Juego {
    /// cada cuadro, con el arma del juego en la mano (sin un arma de un addon): si le toca una de M9K y su pack está, se
    /// pone (si el motor de los addons no arrancó, se arranca)
    pub(super) fn m9k_paso(&mut self, dt: f32) {
        // (apuntando con una de estas —no corriendo, que M9K baja el arma—: lo que se centra la mira, de a poco)
        let apunta = self.gmod_clase_arma().map(|c| c.trim_start_matches("gm:").starts_with("m9k_")).unwrap_or(false)
            && (self.jg.gm_mira || (self.aj.apuntar_mantener && self.apretado(super::Boton::Disparo2))) && self.camara_ef() == 0;
        self.jg.ads_k += ((apunta as u8 as f32) - self.jg.ads_k) * (dt * 9.0).min(1.0);
        // (la mira del mod —IronSightsPos y el NWBool Ironsights—: M9K la prende sólo en el cuadro en que se aprieta el 2 y sin
        // correr, y viniendo de correr a veces se perdía; se pone desde acá al empezar a apuntar y se repasa cada tanto)
        self.jg.m9k_iron_t -= dt;
        if apunta != self.jg.m9k_iron || (apunta && self.jg.m9k_iron_t <= 0.0) {
            self.jg.m9k_iron = apunta; self.jg.m9k_iron_t = 0.3;
            let src = if apunta { "local w = LocalPlayer():GetActiveWeapon() if IsValid(w) and w.SetIronsights and w.GetIronsights and w.SightsPos and not w:GetIronsights() and not w:GetNWBool('Reloading') then w.IronSightsPos = w.SightsPos w.IronSightsAng = w.SightsAng w:SetIronsights(true, LocalPlayer()) end" }
                else { "local w = LocalPlayer():GetActiveWeapon() if IsValid(w) and w.GetIronsights and w:GetIronsights() and not LocalPlayer():KeyDown(IN_SPEED) then w:SetIronsights(false, LocalPlayer()) end" };
            if apunta || self.gmod_arma_activa() { let _ = self.gmod_lua_texto(src); }
        }
        self.cruz_paso(dt);
        // (la pose de correr la pone la nativa —gmod_vista_base—: el arma baja y girada, y se funde en ~0,2 s; la de M9K —RunSightsPos y
        // Ang: el arma de costado y pegada a la cara, parecía apuntar— se anula en el Lua, así corriendo queda la de cadera)
        let es_m9k = self.gmod_clase_arma().map(|c| c.trim_start_matches("gm:").starts_with("m9k_")).unwrap_or(false);
        let hv0 = (self.jug.vel[0].powi(2) + self.jug.vel[2].powi(2)).sqrt();
        let corre = es_m9k && self.camara_ef() == 0 && (self.jg.ent.correr || self.jg.ent.tactico) && hv0 > 2.5 && self.jug.suelo && self.jg.ads_k < 0.05 && !self.jg.tumbado && !self.muerto;
        self.jg.run_k += ((corre as u8 as f32) - self.jg.run_k) * (1.0 - (-dt * 14.0).exp());
        self.jg.m9k_run_t -= dt;
        if es_m9k && self.jg.m9k_run_t <= 0.0 && self.gmod_arma_activa() {
            self.jg.m9k_run_t = 0.2;
            let _ = self.gmod_lua_texto("local w = LocalPlayer():GetActiveWeapon() if IsValid(w) and w.RunSightsPos and not w.JXRun0 then w.RunSightsPos = Vector(0, 0, 0) w.RunSightsAng = Vector(0, 0, 0) w.JXRun0 = true end");
        }
        // (el arma se queda atrás al girar la cámara y vuelve, y se mece al caminar —más corriendo—, como Warzone)
        let (y, p) = (self.jug.yaw, self.jug.pitch);
        let (dy, dp) = match self.jg.vm_ant { Some((y0, p0)) => { let mut d = y - y0; while d > std::f32::consts::PI { d -= std::f32::consts::TAU; } while d < -std::f32::consts::PI { d += std::f32::consts::TAU; } (d, p - p0) } None => (0.0, 0.0) };
        self.jg.vm_ant = Some((y, p)); self.jg.vm_t = (self.jg.vm_t + dt) % 1000.0;
        // (la velocidad de giro, suavizada antes de usarla: con el dedo llega a saltos y el arma temblaba; y poco —como mucho
        // 2°—: antes se corría hasta 6° y se iba del costado derecho al girar)
        let v = [-dy / dt.max(1e-3), -dp / dt.max(1e-3)];
        for i in 0..2 { self.jg.vm_vel[i] += (v[i].clamp(-12.0, 12.0) - self.jg.vm_vel[i]) * (dt * 7.0).min(1.0); }
        // (como el video de referencia: se atrasa bien al girar —hasta 3,5°— y se ladea; apuntando casi nada)
        let obj = [(self.jg.vm_vel[0] * 0.013).clamp(-0.06, 0.06), (self.jg.vm_vel[1] * 0.011).clamp(-0.04, 0.04)];
        for i in 0..2 { self.jg.vm_lag[i] += (obj[i] - self.jg.vm_lag[i]) * (dt * 8.0).min(1.0); }
        let hv = (self.jug.vel[0].powi(2) + self.jug.vel[2].powi(2)).sqrt();
        if self.jug.suelo { self.jg.vm_bob = (self.jg.vm_bob + dt * hv.min(12.0) * 1.2) % (std::f32::consts::TAU * 64.0); }
        let bo = if self.jug.suelo && self.jug.desliz <= 0.0 { (hv / 6.0).min(1.5) } else { 0.0 };
        self.jg.vm_bob_k += (bo - self.jg.vm_bob_k) * (dt * 6.0).min(1.0);
        if self.mapa.is_none() || !self.aj.m9k || self.vehs.jugador.is_some() || self.gmod_arma_activa() || self.muerto { return; }
        let Some(x) = m9k_de(self.armas.def().n) else { return };
        if !self.ws_instalado(PACK) { return; }
        if self.gmod.gm.is_none() { if !self.jg.m9k_arranco { self.jg.m9k_arranco = true; self.gmod_arrancar(); } return; }
        // (cuando el addon ya está cargado y su arma registrada; si no se pudo, no se insiste hasta cambiar de arma)
        if !self.gmod.addons.iter().any(|a| a.sweps.iter().any(|(c, _)| c == x.clase)) || self.jg.m9k_fallo == Some(self.armas.i) { return; }
        let i = self.armas.i; self.gmod_poner(&format!("gmswep:{}", x.clase));
        if !self.gmod_arma_activa() { self.jg.m9k_fallo = Some(i); }
    }
}

/// las de mira óptica, como Warzone: el aumento se ve sólo dentro del lente (una segunda vista) y alrededor el arma y el
/// mundo sin aumento. (aumento, radio del lente en la pantalla —fracción del alto—, retícula de francotirador)
pub fn mira_optica(clase: &str) -> Option<(f32, f32, bool)> {
    match clase { "m9k_intervention" => Some((7.0, 0.36, true)), "m9k_mp7" => Some((2.4, 0.2, false)), _ => None }
}
/// lo que abre la cruz de cadera cada tipo de arma (la pistola poco, la escopeta mucho) y lo que crece al tirar
fn cruz_base(clase: &str) -> (f32, f32) {
    match clase {
        "m9k_m92beretta" | "m9k_coltpython" => (0.7, 0.55), "m9k_mp7" => (0.85, 0.35), "m9k_ak47" => (1.0, 0.45),
        "m9k_remington870" => (2.0, 0.6), "m9k_intervention" => (1.6, 0.9), "m9k_rpg7" => (1.3, 0.5), _ => (1.0, 0.45),
    }
}

impl Juego {
    fn m9k_clase(&self) -> Option<String> { self.gmod_clase_arma().map(|c| c.trim_start_matches("gm:").to_string()).filter(|c| c.starts_with("m9k_")) }
    /// la mira óptica de ahora (aumento, radio, retícula de francotirador, cuánto está apuntando)
    pub(crate) fn mira_activa(&self) -> Option<(f32, f32, bool, f32)> {
        if self.jg.ads_k < 0.3 || self.camara_ef() != 0 { return None; }
        // (sólo la del francotirador: las demás apuntan con su propia mira —la del modelo, IronSightsPos— y sin acercar, así
        // se ven los tiros)
        let (z, r, f) = mira_optica(&self.m9k_clase()?)?; if !f { return None; } Some((z, r, f, self.jg.ads_k))
    }
    /// con un arma de M9K que no es de francotirador: apuntar no acerca la vista
    pub(crate) fn m9k_sin_zoom(&self) -> bool { self.m9k_clase().is_some_and(|c| !mira_optica(&c).is_some_and(|o| o.2)) }
    /// la segunda vista para el lente (con el mismo campo visual dividido por el aumento); true si la puso
    pub(crate) fn mira_rt(&mut self, m: &mut Motor3d, ojos: [f32; 3], yaw: f32, pitch: f32, lejos: f32) -> bool {
        // (el punto rojo —la MP7—: el hueco muestra el mundo de verdad, sin aumento, así se ve del otro lado aunque el tubo del
        // modelo tape)
        let rojo = matches!(self.gmod.mods.lente_c.get(), Some((2, _, r)) if r > 2.0) && self.jg.ads_k >= 0.3 && self.camara_ef() == 0;
        let z = if rojo { 1.0 } else { let Some((z, _, _, _)) = self.mira_activa() else { return false }; z };
        let id = self.gm_rt_id("__mira");
        // (con el vidrio de la mira a la vista: lo que abarca su círculo en la pantalla, dividido por el aumento —una lupa ahí
        // adentro—; si no, el campo visual entero dividido por el aumento)
        let hp = self.med.pantalla.1.max(1.0);
        let parte = match self.gmod.mods.lente_c.get() { Some((1 | 2, _, r)) if r > hp * 0.02 || rojo => (2.0 * r / hp).min(1.0), _ => 1.0 };
        let fovy = 2.0 * ((self.fov_b.max(20.0).to_radians() / 2.0).tan() * parte / z).atan();
        let p = crate::comun::persp(fovy, 1.0, 0.05, lejos.max(50.0));
        let f = [yaw.sin() * pitch.cos(), pitch.sin(), yaw.cos() * pitch.cos()];
        let vista = jxmotor::mat::mirar(ojos, [ojos[0] + f[0], ojos[1] + f[1], ojos[2] + f[2]], [0.0, 1.0, 0.0]);
        m.poner_vista_rt(Some(jxmotor::escena::VistaRt { vp: jxmotor::mat::mul(&p, &vista), tex: id, w: 512, h: 512 }));
        true
    }
    /// el lente (la vista aumentada en un círculo, con el borde oscuro) y su retícula: en `extra` (con textura) y `u`
    pub(crate) fn mira_hud(&self, l: &Letras, extra: &mut Vec<(i64, Vec<f32>)>, wf: f32, hf: f32) {
        // (la del punto rojo —la MP7—: su vidrio es un hueco; el punto se ve en el centro, donde va el tiro, cuando cae adentro)
        if let Some((2, c, r)) = self.gmod.mods.lente_c.get() {
            if self.jg.ads_k >= 0.3 && r > 2.0 { if let Some(&id) = self.gmod.mods.rt_ids.get("__mira") {
                let a = ((self.jg.ads_k - 0.3) / 0.4).clamp(0.0, 1.0); let mut v = vec![];
                for t in self.gmod.mods.lente_px.borrow().iter() { for p in t { v.extend_from_slice(&[p[0], p[1], 0.5 + (p[0] - c[0]) / (2.0 * r), 0.5 - (p[1] - c[1]) / (2.0 * r), 1.0, 1.0, 1.0, a]); } }
                extra.push((id, v));
                let mut uu: Vec<f32> = vec![]; for (dr, al) in [(0.0, 0.55), (0.05, 0.25)] { l.anillo(&mut uu, c[0], c[1], r * (1.0 - dr), [0.02, 0.02, 0.03, al * a]); } extra.push((TEX_LETRAS, uu));
            } }
            let (cx, cy) = (wf / 2.0, hf / 2.0);
            let dentro = |t: &[[f32; 2]; 3]| { let s = |a: [f32; 2], b: [f32; 2]| (b[0] - a[0]) * (cy - a[1]) - (b[1] - a[1]) * (cx - a[0]); let (d0, d1, d2) = (s(t[0], t[1]), s(t[1], t[2]), s(t[2], t[0])); (d0 >= 0.0 && d1 >= 0.0 && d2 >= 0.0) || (d0 <= 0.0 && d1 <= 0.0 && d2 <= 0.0) };
            if self.gmod.mods.lente_px.borrow().iter().any(dentro) {
                let mut uu: Vec<f32> = vec![]; let fino = (hf * 0.0022).max(1.0);
                l.disco(&mut uu, cx, cy, fino * 4.0, [1.0, 0.2, 0.12, 0.25]); l.disco(&mut uu, cx, cy, fino * 2.0, [1.0, 0.16, 0.1, 0.95]); extra.push((TEX_LETRAS, uu));
            }
            return;
        }
        let Some((_, rr, franco, k)) = self.mira_activa() else { return };
        let Some(&id) = self.gmod.mods.rt_ids.get("__mira") else { return };
        let a = ((k - 0.3) / 0.5).clamp(0.0, 1.0);
        // (la vista aumentada adentro del vidrio de la mira del modelo —se mueve con el arma—; sin vidrio, un círculo al centro)
        let lente = match self.gmod.mods.lente_c.get() { Some((1, c, r)) if r > hf * 0.02 && !self.gmod.mods.lente_px.borrow().is_empty() => Some((c, r)), _ => None };
        let (cx, cy, r) = match lente { Some((c, r)) => (c[0], c[1], r), None => (wf / 2.0, hf / 2.0, hf * rr * (0.75 + 0.25 * k)) };
        let n = 48; let mut v = Vec::with_capacity(n * 24);
        if lente.is_some() {
            for t in self.gmod.mods.lente_px.borrow().iter() { for p in t { v.extend_from_slice(&[p[0], p[1], 0.5 + (p[0] - cx) / (2.0 * r), 0.5 - (p[1] - cy) / (2.0 * r), 1.0, 1.0, 1.0, a]); } }
        } else {
            for i in 0..n {
                let (a0, a1) = (i as f32 / n as f32 * std::f32::consts::TAU, (i + 1) as f32 / n as f32 * std::f32::consts::TAU);
                for (x, y) in [(0.0f32, 0.0f32), (a0.cos(), a0.sin()), (a1.cos(), a1.sin())] { v.extend_from_slice(&[cx + x * r, cy + y * r, 0.5 + x * 0.5, 0.5 - y * 0.5, 1.0, 1.0, 1.0, a]); }
            }
        }
        extra.push((id, v));
        // (encima del lente: el borde y la retícula, con las letras —donde está el blanco—)
        let mut uu: Vec<f32> = vec![]; let u = &mut uu;
        // (el borde: en el vidrio, oscuro hacia adentro; el círculo suelto, anillos hacia afuera como el tubo)
        if lente.is_some() { for (dr, al) in [(0.0, 0.7), (0.04, 0.4), (0.09, 0.18)] { l.anillo(u, cx, cy, r * (1.0 - dr), [0.02, 0.02, 0.03, al * a]); } }
        else { for (dr, al) in [(0.0, 0.85), (0.03, 0.6), (0.07, 0.35)] { l.anillo(u, cx, cy, r * (1.0 + dr), [0.02, 0.02, 0.03, al * a]); } }
        let neg = [0.02, 0.02, 0.02, 0.9 * a]; let fino = (hf * 0.0022).max(1.0);
        if franco {
            // (francotirador: postes gruesos desde el borde y la cruz fina en el centro, con el punto)
            let g = (hf * 0.009).max(2.0); let hueco = r * 0.18;
            l.caja(u, cx - r, cy - g / 2.0, r - hueco, g, 0.0, neg); l.caja(u, cx + hueco, cy - g / 2.0, r - hueco, g, 0.0, neg); l.caja(u, cx - g / 2.0, cy + hueco, g, r - hueco, 0.0, neg);
            l.caja(u, cx - hueco, cy - fino / 2.0, hueco * 2.0, fino, 0.0, neg); l.caja(u, cx - fino / 2.0, cy - r, fino, r + hueco, 0.0, neg);
            l.disco(u, cx, cy, fino * 1.6, [0.9, 0.1, 0.1, 0.95 * a]);
        } else {
            // (óptica: el punto rojo con un aro fino)
            l.anillo(u, cx, cy, r * 0.12, [0.95, 0.15, 0.12, 0.8 * a]); l.disco(u, cx, cy, fino * 2.0, [1.0, 0.15, 0.12, 0.95 * a]);
        }
        extra.push((TEX_LETRAS, uu));
    }
    /// la cruz de la cadera, como CoD: cuatro rayitas que se abren según el arma, moverse, saltar y tirar seguido; se va
    /// al apuntar. Devuelve false si no es un arma propia (queda la cruz de siempre)
    /// (cada cuadro, en m9k_paso) lo que se abre la cruz
    fn cruz_paso(&mut self, dt: f32) {
        let Some(c) = self.m9k_clase() else { self.jg.cruz_bloom = 0.0; return };
        let (base, crece) = cruz_base(&c);
        let tirando = self.apretado(super::Boton::Disparo);
        self.jg.cruz_bloom = if tirando { (self.jg.cruz_bloom + dt * crece * 4.0).min(1.6) } else { (self.jg.cruz_bloom - dt * 2.5).max(0.0) };
        let mov = ((self.jug.vel[0].powi(2) + self.jug.vel[2].powi(2)).sqrt() / 6.0).min(1.3);
        let aire = if self.jug.suelo { 0.0 } else { 1.2 }; let agach = if self.jug.agachado || self.jug.tumbado { -0.25 } else { 0.0 };
        let objetivo = (base * (1.0 + 0.6 * mov + aire + agach) + self.jg.cruz_bloom * 1.4).max(0.3);
        self.jg.cruz_k += (objetivo - self.jg.cruz_k) * (dt * 14.0).min(1.0);
    }
    pub(crate) fn cruz_dinamica(&self, l: &Letras, u: &mut Vec<f32>, wf: f32, hf: f32) -> bool {
        if self.m9k_clase().is_none() { return false; }
        let a = (1.0 - self.jg.ads_k * 1.6).clamp(0.0, 1.0) * if self.jug.tac_k > 0.5 { 0.0 } else { 1.0 };
        if a <= 0.01 { return true; }
        let cs = hud_web::css(wf, hf); let (cx, cy) = (wf / 2.0, hf / 2.0);
        let (gap, la, gr) = (cs * (5.0 + 9.0 * self.jg.cruz_k), 7.0 * cs, (1.6 * cs).max(1.0));
        for (e, col) in [(cs * 0.8, [0.0, 0.0, 0.0, 0.4 * a]), (0.0, [1.0, 1.0, 1.0, 0.92 * a])] {
            l.caja(u, cx - gap - la - e, cy - gr / 2.0 - e, la + 2.0 * e, gr + 2.0 * e, 0.0, col); l.caja(u, cx + gap - e, cy - gr / 2.0 - e, la + 2.0 * e, gr + 2.0 * e, 0.0, col);
            l.caja(u, cx - gr / 2.0 - e, cy - gap - la - e, gr + 2.0 * e, la + 2.0 * e, 0.0, col); l.caja(u, cx - gr / 2.0 - e, cy + gap - e, gr + 2.0 * e, la + 2.0 * e, 0.0, col);
        }
        l.disco(u, cx, cy, gr * 0.7, [1.0, 1.0, 1.0, 0.8 * a]);
        true
    }
}
