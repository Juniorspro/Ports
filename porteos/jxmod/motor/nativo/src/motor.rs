//! Los motores para elegir, con lo mismo para el juego: OpenGL 3 (jxmotor::gpu) y OpenGL 2 para los teléfonos viejos
//! (jxmotor::gl2). Vulkan (jxmotor::vk) quedó sólo para las pruebas en la compu: en los celulares fallaba.
#![cfg_attr(target_os = "android", allow(unreachable_patterns))]
use jxmotor::escena::{Cuadro, Escena};

pub enum Motor3d {
    /// OpenGL 3: dibuja en `salida` (None: la ventana de EGL); la app pone el cuadro en la pantalla (eglSwapBuffers)
    Gl(jxmotor::gpu::Motor, Option<glow::Framebuffer>),
    /// Vulkan: dibuja y pone el cuadro en la pantalla él mismo (sólo en las pruebas de la compu: en el celular fallaba)
    #[cfg(not(target_os = "android"))]
    Vk(jxmotor::vk::Motor),
    /// OpenGL 2: como OpenGL 3
    Gl2(jxmotor::gl2::Motor, Option<glow::Framebuffer>),
}

impl Motor3d {
    pub unsafe fn cargar(&mut self, e: &Escena) -> Result<(), String> { match self { Motor3d::Gl(m, _) => m.cargar(e), #[cfg(not(target_os = "android"))] Motor3d::Vk(m) => m.cargar(e), Motor3d::Gl2(m, _) => m.cargar(e) } }
    pub unsafe fn vaciar(&mut self) { match self { Motor3d::Gl(m, _) => m.vaciar(), #[cfg(not(target_os = "android"))] Motor3d::Vk(m) => m.vaciar(), Motor3d::Gl2(m, _) => m.vaciar() } }
    /// las pantallas con video (la tele dentro del mundo; Vulkan no las dibuja)
    /// (el fondo del menú con video) la tanda de la interfaz con el número `.0` va con la textura externa `.1`
    /// DrawColorModify de los addons
    pub fn post_gmod(&mut self, v: Option<[f32; 10]>) { match self { Motor3d::Gl(m, _) => m.post_gmod(v), #[cfg(not(target_os = "android"))] Motor3d::Vk(_) => { let _ = v; } Motor3d::Gl2(m, _) => m.post_gmod(v) } }
    pub fn color_modify(&mut self, v: Option<[f32; 9]>) { match self { Motor3d::Gl(m, _) => m.color_modify(v), #[cfg(not(target_os = "android"))] Motor3d::Vk(_) => { let _ = v; } Motor3d::Gl2(m, _) => m.color_modify(v) } }
    pub fn ui_externa(&mut self, v: Option<(i64, u32)>) { match self { Motor3d::Gl(m, _) => m.ui_externa(v), #[cfg(not(target_os = "android"))] Motor3d::Vk(_) => { let _ = v; } Motor3d::Gl2(m, _) => m.ui_externa(v) } }
    /// (video detrás del juego) dónde la ventana queda transparente: las 4 esquinas de la pantalla con video
    pub fn poner_hueco(&mut self, q: Option<[[f32; 3]; 4]>) { match self { Motor3d::Gl(m, _) => m.poner_hueco(q), Motor3d::Gl2(m, _) => m.poner_hueco(q), #[allow(unreachable_patterns)] _ => { let _ = q; } } }
    pub fn poner_pantallas(&mut self, v: Vec<jxmotor::escena::Pantalla>) { match self { Motor3d::Gl(m, _) => m.poner_pantallas(v), #[cfg(not(target_os = "android"))] Motor3d::Vk(_) => { let _ = v; } Motor3d::Gl2(m, _) => m.poner_pantallas(v) } }
    /// una textura para un SurfaceTexture de Android (0 si no se puede)
    /// (la tele) el brillo del centro de una textura externa (None: no se pudo medir)
    pub unsafe fn brillo_externa(&mut self, tex: u32) -> Option<f32> { match self { Motor3d::Gl(m, _) => jxmotor::gpu::brillo_externa(&m.gl, tex, true), #[cfg(not(target_os = "android"))] Motor3d::Vk(_) => { let _ = tex; None }, Motor3d::Gl2(m, _) => jxmotor::gpu::brillo_externa(&m.gl, tex, false) } }
    pub unsafe fn textura_externa(&mut self) -> u32 { match self { Motor3d::Gl(m, _) => m.textura_externa(), #[cfg(not(target_os = "android"))] Motor3d::Vk(_) => 0, Motor3d::Gl2(m, _) => m.textura_externa() } }
    /// el nombre de GL de una textura cargada (subir_tex) con su id, para una Pantalla (0: no está o Vulkan)
    pub fn tex_nombre(&self, id: i64) -> u32 { match self { Motor3d::Gl(m, _) => m.tex_nombre(id), #[cfg(not(target_os = "android"))] Motor3d::Vk(_) => { let _ = id; 0 }, Motor3d::Gl2(m, _) => m.tex_nombre(id) } }
    /// (pruebas) una textura común con la primera fila arriba
    pub unsafe fn textura_poner(&mut self, tex: u32, w: u32, h: u32, px: &[u8]) { match self { Motor3d::Gl(m, _) => m.textura_poner(tex, w, h, px), #[cfg(not(target_os = "android"))] Motor3d::Vk(_) => { let _ = (tex, w, h, px); } Motor3d::Gl2(m, _) => m.textura_poner(tex, w, h, px) } }
    pub unsafe fn textura_comun(&mut self, w: u32, h: u32, px: &[u8]) -> u32 { match self { Motor3d::Gl(m, _) => m.textura_comun(w, h, px), #[cfg(not(target_os = "android"))] Motor3d::Vk(_) => 0, Motor3d::Gl2(m, _) => m.textura_comun(w, h, px) } }
    /// una vista a textura (render targets de GMod; OpenGL 3 y 2, Vulkan no la dibuja)
    pub fn poner_vista_rt(&mut self, v: Option<jxmotor::escena::VistaRt>) { match self { Motor3d::Gl(m, _) => m.poner_vista_rt(v), #[cfg(not(target_os = "android"))] Motor3d::Vk(_) => { let _ = v; } Motor3d::Gl2(m, _) => m.poner_vista_rt(v) } }
    /// la puerta portal a la vista (OpenGL 3 y 2; Vulkan no la dibuja)
    pub fn poner_portal(&mut self, p: Option<jxmotor::escena::PortalVista>) { match self { Motor3d::Gl(m, _) => m.poner_portal(p), #[cfg(not(target_os = "android"))] Motor3d::Vk(_) => { let _ = p; } Motor3d::Gl2(m, _) => m.poner_portal(p) } }
    pub fn poner_cuadro(&mut self, c: Cuadro) { match self { Motor3d::Gl(m, _) => m.poner_cuadro(c), #[cfg(not(target_os = "android"))] Motor3d::Vk(m) => m.poner_cuadro(c), Motor3d::Gl2(m, _) => m.poner_cuadro(c) } }
    /// JX Turbo: el cuadro intermedio —el último dibujado, corrido a la cámara `vp`— y la interfaz encima; false si este motor
    /// no lo tiene o todavía no hay cuadro guardado (OpenGL 3 y 2)
    /// (`arma`: cuánto se movió la raíz del arma desde el último cuadro de verdad —en el mundo—; None: el arma no está a la vista)
    pub unsafe fn intermedio(&mut self, w: i32, h: i32, vp: &[f32; 16], arma: Option<&[f32; 16]>, ui: &[(i64, Vec<f32>)]) -> bool {
        match self {
            Motor3d::Gl(m, salida) => { if !m.intermedio(*salida, w, h, vp, arma) { return false; } if !sin_ui() { for (t, v) in ui { m.ui(*salida, w, h, *t, v); } } true }
            Motor3d::Gl2(m, salida) => { if !m.intermedio(*salida, w, h, vp, arma) { return false; } if !sin_ui() { for (t, v) in ui { m.ui(*salida, w, h, *t, v); } } true }
            _ => false,
        }
    }
    /// JX Turbo: si este motor puede armar ya un cuadro intermedio
    pub fn turbo_listo(&self, w: i32, h: i32) -> bool { match self { Motor3d::Gl(m, _) => m.turbo_listo(w, h), Motor3d::Gl2(m, _) => m.turbo_listo(w, h), _ => false } }
    /// lo que tarda la placa (los medidores de tiempo, sin frenarla): se abre antes del cuadro y se cierra después (`inter`: si
    /// fue un cuadro intermedio de JX Turbo). Vulkan tiene sus marcas de tiempo
    pub unsafe fn reloj_empezar(&mut self) { match self { Motor3d::Gl(m, _) => if let Some(r) = m.reloj.as_mut() { r.empezar(&m.gl) }, Motor3d::Gl2(m, _) => if let Some(r) = m.reloj.as_mut() { r.empezar(&m.gl) }, _ => {} } }
    pub unsafe fn reloj_terminar(&mut self, inter: bool) { match self { Motor3d::Gl(m, _) => if let Some(r) = m.reloj.as_mut() { r.terminar(&m.gl, inter) }, Motor3d::Gl2(m, _) => if let Some(r) = m.reloj.as_mut() { r.terminar(&m.gl, inter) }, _ => {} } }
    /// (real, intermedio) en ms, si la placa tiene los medidores y ya se midió un cuadro de verdad
    pub fn reloj(&self) -> Option<(f32, f32)> { let r = match self { Motor3d::Gl(m, _) => m.reloj.as_ref(), Motor3d::Gl2(m, _) => m.reloj.as_ref(), _ => None }?; (r.real_ms > 0.0).then_some((r.real_ms, r.inter_ms)) }
    /// si la placa tiene los medidores de tiempo
    pub fn tiene_reloj(&self) -> bool { match self { Motor3d::Gl(m, _) => m.reloj.is_some(), Motor3d::Gl2(m, _) => m.reloj.is_some(), _ => false } }
    /// la cámara (vista y proyección) del último cuadro
    pub fn vp_actual(&self) -> Option<[f32; 16]> { match self { Motor3d::Gl(m, _) => m.c.as_ref().map(|c| c.vp), Motor3d::Gl2(m, _) => m.c.as_ref().map(|c| c.vp), #[cfg(not(target_os = "android"))] Motor3d::Vk(m) => m.c.as_ref().map(|c| c.vp) } }
    /// los dibujos (llamadas a la placa) del último cuadro
    pub fn dibujos(&self) -> u32 { match self { Motor3d::Gl(m, _) => m.dibujos, #[cfg(not(target_os = "android"))] Motor3d::Vk(m) => m.dibujos, Motor3d::Gl2(m, _) => m.dibujos } }
    /// la altura del piso que se reflejó en el último cuadro (Definitivo)
    pub fn piso_refleja(&self) -> Option<f32> { match self { Motor3d::Gl(m, _) => m.piso_refleja(), #[cfg(not(target_os = "android"))] Motor3d::Vk(m) => m.piso_refleja(), Motor3d::Gl2(m, _) => m.piso_refleja() } }
    pub fn resumen(&self) -> String { match self { Motor3d::Gl(m, _) => m.resumen(), #[cfg(not(target_os = "android"))] Motor3d::Vk(m) => m.resumen(), Motor3d::Gl2(m, _) => m.resumen() } }
    pub fn es_vulkan(&self) -> bool { #[cfg(not(target_os = "android"))] { matches!(self, Motor3d::Vk(_)) } #[cfg(target_os = "android")] { false } }
    /// si el motor dibuja el hongo de las nucleares con volumen (OpenGL 3 y 2 con la calidad en Bajo o más; si no, carteles)
    pub fn hongo_listo(&self) -> bool {
        match self {
            Motor3d::Gl(m, _) => m.op.hongo > 0 && m.hongos.listo(),
            Motor3d::Gl2(m, _) => m.op.hongo > 0 && m.hongo_puede(),
            #[cfg(not(target_os = "android"))] Motor3d::Vk(_) => false,
        }
    }
    /// lo de Ajustes (la calidad): OpenGL 3 y Vulkan usan todo; OpenGL 2 sólo la resolución y el retoque
    pub fn opciones(&mut self, op: &jxmotor::gpu::Opciones) {
        match self {
            Motor3d::Gl(m, _) => m.op = op.clone(),
            #[cfg(not(target_os = "android"))] Motor3d::Vk(m) => m.op = op.clone(),
            Motor3d::Gl2(m, _) => { m.op.simple = op.simple; m.op.patata = op.patata; m.op.escala = op.escala; m.op.retoque = op.retoque; m.op.sombras = op.sombras; m.op.sombra_px = op.sombra_px.min(1024); m.op.sombra_cada = op.sombra_cada.max(2); m.op.cascadas = op.cascadas; m.op.cielo_frutiger = op.cielo_frutiger; m.op.sombra_radio = if op.cascadas == 1 { op.sombra_radio.clamp(15.0, 60.0) } else { (op.sombra_radio * 1.35).clamp(30.0, 60.0) }; m.op.reflejo = op.reflejo && op.sombras; m.op.reflejo_div = op.reflejo_div.max(3); m.op.reflejo_piso = std::env::var_os("JXM_GL2_SIN_PISO").is_none(); m.op.rayos = op.rayos && std::env::var_os("JXM_SIN_RAYOS").is_none(); m.op.hongo = op.hongo; m.op.aaa = op.aaa; m.op.adapta = op.adapta && op.rayos; m.op.turbo = op.turbo; }
        }
    }
    /// el cuadro entero: la escena (si hay mapa) y el HUD (`ui`: tandas de vértices, cada una con su textura —las letras, los
    /// íconos—)
    pub unsafe fn dibujar(&mut self, w: i32, h: i32, hay_mapa: bool, ui: &[(i64, Vec<f32>)]) -> Result<(), String> {
        match self {
            Motor3d::Gl(m, salida) => {
                use glow::HasContext;
                if hay_mapa { m.dibujar(*salida, w, h); }
                else { m.gl.bind_framebuffer(glow::FRAMEBUFFER, *salida); m.gl.viewport(0, 0, w, h); m.gl.clear_color(0.06, 0.07, 0.09, 1.0); m.gl.clear(glow::COLOR_BUFFER_BIT); }
                if !sin_ui() { for (t, v) in ui { m.ui(*salida, w, h, *t, v); } }
                m.marca("interfaz");
                Ok(())
            }
            #[cfg(not(target_os = "android"))] Motor3d::Vk(m) => { if !hay_mapa { m.c = None; } let t: Vec<(i64, &[f32])> = ui.iter().filter(|_| !sin_ui()).map(|(t, v)| (*t, v.as_slice())).collect(); m.dibujar(&t).map(|_| ()) }
            Motor3d::Gl2(m, salida) => {
                if !hay_mapa { m.c = None; }
                use glow::HasContext;
                if hay_mapa { m.dibujar(*salida, w, h); }
                else { m.gl.bind_framebuffer(glow::FRAMEBUFFER, *salida); m.gl.viewport(0, 0, w, h); m.gl.clear_color(0.06, 0.07, 0.09, 1.0); m.gl.clear(glow::COLOR_BUFFER_BIT); }
                if !sin_ui() { for (t, v) in ui { m.ui(*salida, w, h, *t, v); } }
                Ok(())
            }
        }
    }
    /// el modo VR: la escena dos veces, una por ojo (su cámara y su lugar), cada una en su mitad de la pantalla, y la interfaz
    /// encima de las dos (OpenGL 3 y 2; Vulkan dibuja la imagen común)
    pub unsafe fn dibujar_vr(&mut self, w: i32, h: i32, ojos: &[([f32; 16], [f32; 3]); 2], ui: &[(i64, Vec<f32>)]) -> Result<(), String> {
        let mitad = (w / 2).max(16);
        match self {
            Motor3d::Gl(m, salida) => {
                use glow::HasContext;
                m.gl.bind_framebuffer(glow::FRAMEBUFFER, *salida); m.gl.viewport(0, 0, w, h); m.gl.clear_color(0.0, 0.0, 0.0, 1.0); m.gl.clear(glow::COLOR_BUFFER_BIT);
                for (k, (vp, pos)) in ojos.iter().enumerate() { if let Some(c) = m.c.as_mut() { c.vp = *vp; c.pos = *pos; } m.vx = k as i32 * mitad; m.dibujar(*salida, mitad, h); }
                m.vx = 0; if !sin_ui() { for (t, v) in ui { m.ui(*salida, w, h, *t, v); } }
                Ok(())
            }
            Motor3d::Gl2(m, salida) => {
                use glow::HasContext;
                m.gl.bind_framebuffer(glow::FRAMEBUFFER, *salida); m.gl.viewport(0, 0, w, h); m.gl.clear_color(0.0, 0.0, 0.0, 1.0); m.gl.clear(glow::COLOR_BUFFER_BIT);
                m.vr = true; for (k, (vp, pos)) in ojos.iter().enumerate() { if let Some(c) = m.c.as_mut() { c.vp = *vp; c.pos = *pos; } m.vx = k as i32 * mitad; m.dibujar(*salida, mitad, h); }
                m.vr = false; m.vx = 0; if !sin_ui() { for (t, v) in ui { m.ui(*salida, w, h, *t, v); } }
                Ok(())
            }
            #[allow(unreachable_patterns)] _ => self.dibujar(w, h, true, ui),
        }
    }
    /// espera a que la placa termine todo (para medirla: sólo en OpenGL; Vulkan tiene sus marcas de tiempo)
    pub unsafe fn esperar(&self) { use glow::HasContext; match self { Motor3d::Gl(m, _) => m.gl.finish(), Motor3d::Gl2(m, _) => m.gl.finish(), _ => {} } }
    /// lo que tardó la placa en el último cuadro medido (Vulkan: por pasada)
    #[allow(unreachable_patterns)]
    pub fn tiempos(&self) -> Option<(f32, String)> { match self { #[cfg(not(target_os = "android"))] Motor3d::Vk(m) => m.tiempos_placa(), _ => None } }
    /// el tamaño en que dibuja Vulkan (la pantalla de costado)
    #[allow(unreachable_patterns)]
    pub fn tam(&self) -> Option<(u32, u32)> { match self { #[cfg(not(target_os = "android"))] Motor3d::Vk(m) => Some(m.tam()), _ => None } }
}

/// (JXM_SIN_UI, para medir: el cuadro sin el HUD)
fn sin_ui() -> bool { static S: std::sync::OnceLock<bool> = std::sync::OnceLock::new(); *S.get_or_init(|| std::env::var_os("JXM_SIN_UI").is_some()) }
