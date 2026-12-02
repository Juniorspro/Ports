//! Las armas de fuego del juego son las de M9K (el pack clásico de la Workshop, liviano y animado), tal cual el mod:
//! al sacar la pistola, el SMG, la AKM, la escopeta, el francotirador o el RPG se pone el arma de M9K que le toca, con
//! su modelo de primera persona —sus brazos y sus animaciones originales—, sus sonidos, su mira de hierro y su
//! retroceso. Lo de Warzone del jugador sigue (sprint táctico, deslizarse, trepar, cuerpo a tierra, placas, vida que
//! vuelve). Los packs se bajan solos la primera vez que se saca un arma de ese pack (Ajustes → Controles → «Armas M9K»
//! lo apaga; sin el pack queda el arma del juego). Hijo de comun.rs.
use super::*;

/// un arma del juego y la de M9K que la reemplaza: el addon de la Workshop, cuánto pesa (MB) y la clase
pub struct M9k { pub n: &'static str, pub ws: &'static str, pub mb: u32, pub clase: &'static str }
pub const M9K: [M9k; 7] = [
    M9k { n: "Pistol", ws: "128093075", mb: 49, clase: "m9k_m92beretta" },
    M9k { n: "Revolver", ws: "128093075", mb: 49, clase: "m9k_coltpython" },
    M9k { n: "Smg", ws: "128093075", mb: 49, clase: "m9k_mp7" },
    M9k { n: "Akm", ws: "128089118", mb: 44, clase: "m9k_ak47" },
    M9k { n: "Shotgun", ws: "128091208", mb: 56, clase: "m9k_remington870" },
    M9k { n: "Sniper", ws: "128091208", mb: 56, clase: "m9k_intervention" },
    M9k { n: "RPG", ws: "144982052", mb: 32, clase: "m9k_rpg7" },
];
pub fn m9k_de(n: &str) -> Option<&'static M9k> { M9K.iter().find(|x| x.n == n) }

impl Juego {
    /// cada cuadro, con el arma del juego en la mano (sin un arma de un addon): si le toca una de M9K y su pack está, se
    /// pone; si falta, se pide a la Workshop (una vez por pack); si está y el motor de los addons no arrancó, se arranca
    pub(super) fn m9k_paso(&mut self) {
        if self.mapa.is_none() || !self.aj.m9k || self.vehs.jugador.is_some() || self.gmod_arma_activa() || self.muerto { return; }
        let Some(x) = m9k_de(self.armas.def().n) else { return };
        if !self.ws_instalado(x.ws) {
            if self.jg.m9k_pedidos.iter().any(|p| p == x.ws) || self.gmod.http_bin.is_none() { return; }
            self.jg.m9k_pedidos.push(x.ws.to_string());
            self.avisar(format!("Bajando las armas M9K de la Workshop ({} MB, una sola vez)", x.mb));
            self.ws_pedir_faltan(vec![x.ws.to_string()]);
            return;
        }
        if self.gmod.gm.is_none() { if !self.jg.m9k_arranco { self.jg.m9k_arranco = true; self.gmod_arrancar(); } return; }
        // (cuando el addon ya está cargado y su arma registrada; si no se pudo, no se insiste hasta cambiar de arma)
        if !self.gmod.addons.iter().any(|a| a.sweps.iter().any(|(c, _)| c == x.clase)) || self.jg.m9k_fallo == Some(self.armas.i) { return; }
        let i = self.armas.i; self.gmod_poner(&format!("gmswep:{}", x.clase));
        if !self.gmod_arma_activa() { self.jg.m9k_fallo = Some(i); }
    }
}
