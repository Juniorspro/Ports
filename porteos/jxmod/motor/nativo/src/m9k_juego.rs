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

impl Juego {
    /// cada cuadro, con el arma del juego en la mano (sin un arma de un addon): si le toca una de M9K y su pack está, se
    /// pone (si el motor de los addons no arrancó, se arranca)
    pub(super) fn m9k_paso(&mut self, dt: f32) {
        // (apuntando con una de estas —no corriendo, que M9K baja el arma—: lo que se centra la mira, de a poco)
        let apunta = self.gmod_clase_arma().map(|c| c.trim_start_matches("gm:").starts_with("m9k_")).unwrap_or(false)
            && (self.jg.gm_mira || (self.aj.apuntar_mantener && self.apretado(super::Boton::Disparo2))) && !self.jg.ent.correr && self.camara_ef() == 0;
        self.jg.ads_k += ((apunta as u8 as f32) - self.jg.ads_k) * (dt * 9.0).min(1.0);
        // (las de mira óptica: el centro de la óptica va más arriba que el caño)
        if apunta { self.jg.ads_extra = match self.gmod_clase_arma().as_deref().map(|c| c.trim_start_matches("gm:")) { Some("m9k_mp7") => -0.105, _ => 0.0 }; }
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
