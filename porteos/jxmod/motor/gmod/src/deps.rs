//! Las dependencias de un addon (gmDependencias de la web): las bases de armas y librerías que usa sin traerlas. Es lo que en
//! el Workshop serían los «Required items», pero muchos addons viejos lo dicen sólo en la descripción: acá se reconoce en su
//! Lua (SWEP.Base/ENT.Base de una base conocida que el addon no trae, o una librería global conocida)

/// las bases conocidas y el addon del Workshop que las trae ("" = la trae el juego)
pub const BASES: &[(&str, &str)] = &[
    ("fas2_base", "180507408"), ("fas2_base_shotgun", "180507408"), ("bobs_gun_base", "144982052"), ("bobs_scoped_base", "144982052"), ("bobs_shotty_base", "144982052"),
    ("wac_hc_base", "953396297"), ("wac_pl_base", "953396297"), ("wac_hc_base_c", "953396297"),
    // (la TFA Base de ahora: la vieja —415143062— ya no está en el Workshop)
    ("tfa_gun_base", "2840031720"), ("tfa_bash_base", "2840031720"), ("tfa_melee_base", "2840031720"), ("tfa_nade_base", "2840031720"), ("tfa_shotty_base", "2840031720"),
    ("tfa_scoped_base", "2840031720"), ("tfa_knife_base", "2840031720"), ("tfa_bow_base", "2840031720"), ("tfa_sword_advanced_base", "2840031720"),
    ("cw_base", "349050451"), ("cw_grenade_base", "349050451"), ("arccw_base", "2131057232"), ("arccw_base_melee", "2131057232"), ("arccw_base_nade", "2131057232"),
    ("arc9_base", "2910505837"), ("arc9_base_nade", "2910505837"), ("mg_base", "2459720887"), ("weapon_cs_base2", ""),
];
/// bases viejas que el Workshop todavía pide y que ya reemplaza otra que trae lo mismo (la de los aviones WAC original: con las
/// dos, la cámara de WAC tiraba error)
pub const EQUIV: &[(&str, &str)] = &[("104990330", "953396297")];
/// las que ya no existen en el Workshop: se pide la que la reemplaza (los packs viejos de TFA piden la TFA Base vieja, borrada)
pub const REEMPLAZO: &[(&str, &str)] = &[("415143062", "2840031720")];

/// el addon que se pide en lugar de `id` (si ya no existe en el Workshop)
pub fn reemplazo(id: &str) -> &str { REEMPLAZO.iter().find(|x| x.0 == id).map(|x| x.1).unwrap_or(id) }
/// el addon que ya trae lo mismo que `id`
pub fn equivalente(id: &str) -> Option<&'static str> { EQUIV.iter().find(|x| x.0 == id).map(|x| x.1) }

fn es_pal(c: u8) -> bool { c.is_ascii_alphanumeric() || c == b'_' }
/// si `s` tiene `pat` con borde de palabra antes (y después, si `fin`); con `sigue`, seguido de una letra de palabra
fn hay(s: &[u8], pat: &[u8], fin: bool, sigue: bool) -> bool {
    let mut i = 0;
    while let Some(k) = s.get(i..).and_then(|r| r.windows(pat.len()).position(|w| w == pat)) {
        let a = i + k; let b = a + pat.len();
        let ini_ok = a == 0 || !es_pal(s[a - 1]);
        let fin_ok = if sigue { s.get(b).map(|c| es_pal(*c)).unwrap_or(false) } else if fin { s.get(b).map(|c| !es_pal(*c)).unwrap_or(true) } else { true };
        if ini_ok && fin_ok { return true; }
        i = a + 1;
    }
    false
}
/// las librerías globales conocidas: si el Lua las usa, hace falta su addon
fn globales(s: &[u8], out: &mut Vec<&'static str>) {
    let mut add = |id: &'static str| { if !out.contains(&id) { out.push(id); } };
    if hay(s, b"createManagedCModel", true, false) || hay(s, b"FAS2_", false, false) { add("180507408"); }
    if ["aircraft", "pod", "hook", "keyboard"].iter().any(|w| hay(s, format!("wac.{w}").as_bytes(), true, false)) { add("953396297"); }
    if hay(s, b"TFA.", false, true) { add("2840031720"); }
    if hay(s, b"CustomizableWeaponry", true, false) { add("349050451"); }
    if hay(s, b"ArcCW", true, false) { add("2131057232"); }
    if hay(s, b"ARC9", true, false) { add("2910505837"); }
    if hay(s, b"simfphys", true, false) { add("771487490"); }
}
/// los nombres de SWEP.Base = "x" y ENT.Base = "x"
fn bases_usadas(s: &[u8], out: &mut Vec<String>) {
    for pat in [&b"SWEP.Base"[..], &b"ENT.Base"[..]] {
        let mut i = 0;
        while let Some(k) = s.get(i..).and_then(|r| r.windows(pat.len()).position(|w| w == pat)) {
            let a = i + k; i = a + 1;
            if a > 0 && es_pal(s[a - 1]) { continue; }
            let mut p = a + pat.len();
            while s.get(p).map(|c| c.is_ascii_whitespace()).unwrap_or(false) { p += 1; }
            if s.get(p) != Some(&b'=') { continue; } p += 1;
            while s.get(p).map(|c| c.is_ascii_whitespace()).unwrap_or(false) { p += 1; }
            let Some(&q) = s.get(p).filter(|c| **c == b'"' || **c == b'\'') else { continue }; p += 1;
            let ini = p; while s.get(p).map(|c| es_pal(*c) || *c == b'-').unwrap_or(false) { p += 1; }
            if p > ini && s.get(p) == Some(&q) { let n = String::from_utf8_lossy(&s[ini..p]).to_lowercase(); if !out.contains(&n) { out.push(n); } }
        }
    }
}
/// las dependencias de un addon (los addons del Workshop que hacen falta) a partir de sus archivos de Lua (ruta, contenido)
pub fn dependencias(lua: &[(String, Vec<u8>)]) -> Vec<String> {
    let mut propias = vec![];
    for (r, _) in lua {
        let r = r.to_lowercase().replace('\\', "/");
        for d in ["lua/weapons/", "lua/entities/"] {
            if let Some(x) = r.strip_prefix(d) { let n = x.split('/').next().unwrap_or(""); let n = n.strip_suffix(".lua").unwrap_or(n); if !n.is_empty() && !propias.iter().any(|p: &String| p == n) { propias.push(n.to_string()); } }
        }
    }
    let (mut usadas, mut out) = (vec![], vec![]);
    for (r, b) in lua { if r.to_lowercase().ends_with(".lua") { bases_usadas(b, &mut usadas); globales(b, &mut out); } }
    let mut v: Vec<String> = out.into_iter().map(String::from).collect();
    for n in &usadas { if propias.contains(n) { continue; } if let Some((_, id)) = BASES.iter().find(|x| x.0 == n) { if !id.is_empty() && !v.iter().any(|x| x == id) { v.push(id.to_string()); } } }
    // (si la base la trae el mismo addon, la librería también: no se pide)
    for (n, id) in BASES { if propias.iter().any(|p| p == n) { v.retain(|x| x != id); } }
    v
}

#[cfg(test)]
mod pruebas {
    use super::*;
    fn a(r: &str, s: &str) -> (String, Vec<u8>) { (r.into(), s.as_bytes().to_vec()) }
    #[test]
    fn bases_y_librerias() {
        let l = vec![a("lua/weapons/tfa_mi_ak.lua", "SWEP.Base = \"tfa_gun_base\"\nSWEP.x = 1"), a("lua/autorun/x.lua", "if ArcCW then end local y = MyTFA.x")];
        assert_eq!(dependencias(&l), vec!["2131057232".to_string(), "2840031720".to_string()]);
        // (TFA.algo cuenta; MyTFA.x no; ArcCWx no)
        assert_eq!(dependencias(&[a("lua/autorun/a.lua", "MyTFA.x ArcCWx")]), Vec::<String>::new());
        assert_eq!(dependencias(&[a("lua/autorun/a.lua", "TFA.AddAmmo()")]), vec!["2840031720".to_string()]);
        // (la base que trae el mismo addon no se pide, ni su librería)
        let l = vec![a("lua/weapons/tfa_gun_base/shared.lua", "TFA.x = 1"), a("lua/weapons/w.lua", "SWEP.Base='tfa_gun_base'")];
        assert!(dependencias(&l).is_empty());
        // (ENT.Base con comillas simples y espacios; una base del juego —weapon_cs_base2— no pide nada)
        assert_eq!(dependencias(&[a("lua/entities/e.lua", "ENT.Base  =  'wac_hc_base'"), a("lua/weapons/c.lua", "SWEP.Base = \"weapon_cs_base2\"")]), vec!["953396297".to_string()]);
        assert_eq!(reemplazo("415143062"), "2840031720"); assert_eq!(reemplazo("1"), "1"); assert_eq!(equivalente("104990330"), Some("953396297"));
    }
}
