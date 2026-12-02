//! Importar personaje (juego/pjimportar.js): un GLB, GLTF, VRM u OBJ (o el .zip de Sketchfab) se vuelve un personaje para
//! jugar, por el mismo camino que los modelos de jugador de GMod (gmod_pm.rs): por dentro sigue siendo el Hero (física,
//! animaciones, emotes, armas, muñeco de trapo) y cada hueso del modelo copia el giro del hueso del Hero que le toca.
//!  1. se lee (accesorio.rs, con su esqueleto si trae piel), se para derecho (con esqueleto, por sus huesos: los pies abajo,
//!     la cabeza arriba, la cadera izquierda a la izquierda) y se escala (entre 0,4 y 3 m se deja su alto; si no, 1,83 m,
//!     el de un jugador de GMod) con el piso en y = 0 y la cadera en el medio;
//!  2. si trae esqueleto humanoide (VRM, Mixamo, Unreal, Blender, VRoid, Valve o cualquier nombre parecido: pjiMapaHumano)
//!     se usa el suyo con sus pesos (los tres más pesados de cada vértice; como mucho 255 huesos: los que no mueven nada se
//!     sacan y las puntas que sobran le pasan su peso al padre); si no, el rig automático de gmod_autorig;
//!  3. se guarda empacado (JXPZ, como los accesorios) en datos/personajes y aparece en Personajes como uno más
//!     («gmpm:jxpj/<id>.mdl»); se arma (malla con piel y materiales) la primera vez que alguien lo tiene puesto.
use super::gmod_pm::{vb_mix, DefPm, HeroD};
use super::*;
use jxgmod::formatos as gmf;
use personajes::accesorio::{self, Crudo, EsqI};
use jxmotor::escena::{Cabecera, Escena, Mat, Tex};
use serde_json::{json, Value};
use std::rc::Rc;
use std::sync::{Arc, Mutex};

type V = [f32; 3];
const GS: f32 = 0.0254;
/// lo más que se acepta (triángulos) y lo más que pesa una imagen tal cual (más grande, se vuelve a guardar más chica)
pub const PJI_TRIS: usize = 150_000;
const IMG_MAX: usize = 1_500_000;

/// un personaje importado: su id (la huella del paquete), su nombre, sus triángulos, si trae su esqueleto y cuándo
#[derive(Clone, Debug)]
pub struct MetaPji { pub id: String, pub n: String, pub tris: usize, pub propio: bool, pub fecha: u64, /** su retrato recién importado (ICO × ICO, RGBA) */ pub ret: Vec<u8> }
/// lo que se está importando en otro hilo
pub type TrabajoPji = Arc<Mutex<Option<Result<(MetaPji, Vec<u8>), String>>>>;

// ---------------- 1. a qué hueso del Hero va cada uno (pjiMapaHumano) ----------------
const DEDOS: [(&str, &str); 6] = [("thumb", "Thumb"), ("index", "Index"), ("middle", "Middle"), ("ring", "Ring"), ("pinky", "Pinky"), ("little", "Pinky")];
/// el hueso del Hero (el nombre de mixamo, sin «mixamorig:») de un hueso por su nombre, de cualquier programa: mixamo,
/// Unreal (spine_01, upperarm_l), Blender (upper_arm.L, DEF-…), VRoid (J_Bip_L_UpperArm), Valve (ValveBiped.Bip01_…) o los
/// del VRM (leftUpperArm; `vrm1`: el pulgar del VRM 1.0, que empieza en el metacarpo)
pub fn humano_de(nombre: &str, vrm1: bool) -> Option<String> {
    let mut s = nombre.to_lowercase();
    if let Some(i) = s.rfind(':') { s = s[i + 1..].to_string(); }
    if let Some(i) = s.find("bip01") { return vb_mix(s[i + 5..].trim_start_matches(['_', ' ', '.'])); }
    for p in ["def-", "org-", "mch-", "j_bip_", "cc_base_", "armature_", "rig_"] { if let Some(r) = s.strip_prefix(p) { s = r.to_string(); } }
    let mut lado = "";
    let toks: Vec<String> = s.split(|c: char| !c.is_ascii_alphanumeric()).filter(|t| !t.is_empty()).filter(|t| match *t {
        "l" | "left" => { lado = "Left"; false } "r" | "right" => { lado = "Right"; false } "c" | "f" | "jnt" | "joint" | "bone" => false, _ => true }).map(String::from).collect();
    let mut b = toks.concat();
    if lado.is_empty() { if let Some(r) = b.strip_prefix("left") { lado = "Left"; b = r.to_string(); } else if let Some(r) = b.strip_prefix("right") { lado = "Right"; b = r.to_string(); } }
    if b.is_empty() || ["end", "nub", "tip", "top"].iter().any(|x| b.ends_with(x)) || ["twist", "roll", "helper", "ik", "pole", "target"].iter().any(|x| b.contains(x)) { return None; }
    let corte = b.trim_end_matches(|c: char| c.is_ascii_digit()).len(); let (w, d) = b.split_at(corte); let cero = d.len() > 1 && d.starts_with('0'); let num: Option<u32> = d.parse().ok();
    // (los dedos: LeftHandIndex1 de mixamo, index_01_l de Unreal, leftIndexProximal del VRM)
    let wd = w.strip_prefix("hand").filter(|r| DEDOS.iter().any(|x| r.starts_with(x.0))).unwrap_or(w);
    for (k, dn) in DEDOS {
        let Some(resto) = wd.strip_prefix(k) else { continue }; if lado.is_empty() { return None; }
        let n = match resto { "" => num?, "metacarpal" if dn == "Thumb" => 1, "proximal" => if dn == "Thumb" && vrm1 { 2 } else { 1 }, "intermediate" => 2, "distal" => 3, _ => return None };
        return (1..=3).contains(&n).then(|| format!("{lado}Hand{dn}{n}"));
    }
    if lado.is_empty() {
        let h = match (w, num, cero) {
            ("hips" | "hip" | "pelvis", None | Some(0), _) => "Hips",
            ("spine", None | Some(0), _) | ("spine", Some(1), true) => "Spine",
            ("spine", Some(1), false) | ("spine", Some(2), true) | ("chest", None | Some(0), _) => "Spine1",
            ("spine", Some(2), false) | ("spine", Some(3), true) | ("upperchest", None | Some(0), _) | ("chest", Some(1), _) => "Spine2",
            ("neck", None | Some(0) | Some(1), _) => "Neck",
            ("head", None | Some(0) | Some(1), _) => "Head",
            _ => return None,
        };
        return Some(h.into());
    }
    if num.map(|n| n > 1).unwrap_or(false) { return None; }
    let p = match w {
        "shoulder" | "clavicle" | "collar" | "collarbone" => "Shoulder",
        "upperarm" | "arm" | "uparm" | "armupper" => "Arm",
        "forearm" | "lowerarm" | "elbow" | "armlower" => "ForeArm",
        "hand" | "wrist" => "Hand",
        "upleg" | "upperleg" | "thigh" | "legupper" | "hip" => "UpLeg",
        "leg" | "lowerleg" | "calf" | "shin" | "knee" | "leglower" => "Leg",
        "foot" | "ankle" => "Foot",
        "toebase" | "toe" | "toes" | "ball" => "ToeBase",
        _ => return None,
    };
    Some(format!("{lado}{p}"))
}
/// el nombre de Valve de un hueso del Hero (al revés que vb_mix): lo que lee gmod_pm.rs
fn valve_de(m: &str) -> Option<String> {
    let c = match m { "Hips" => "Pelvis", "Spine" => "Spine", "Spine1" => "Spine1", "Spine2" => "Spine2", "Neck" => "Neck1", "Head" => "Head1", _ => "" };
    if !c.is_empty() { return Some(format!("ValveBiped.Bip01_{c}")); }
    let (l, r) = if let Some(r) = m.strip_prefix("Left") { ("L", r) } else if let Some(r) = m.strip_prefix("Right") { ("R", r) } else { return None };
    let p = match r { "Shoulder" => "Clavicle".to_string(), "Arm" => "UpperArm".into(), "ForeArm" => "Forearm".into(), "Hand" => "Hand".into(), "UpLeg" => "Thigh".into(), "Leg" => "Calf".into(), "Foot" => "Foot".into(), "ToeBase" => "Toe0".into(),
        x => { let x = x.strip_prefix("Hand")?; let k = DEDOS.iter().take(5).position(|d| x.starts_with(d.1))?; let n: usize = x[DEDOS[k].1.len()..].parse().ok()?; format!("Finger{k}{}", match n { 1 => "", 2 => "1", 3 => "2", _ => return None }) } };
    Some(format!("ValveBiped.Bip01_{l}_{p}"))
}
/// los huesos del Hero de un esqueleto (el primero de cada uno): por el VRM y, lo que falte, por el nombre
fn mapa_humano(e: &EsqI) -> HashMap<String, usize> {
    let mut m: HashMap<String, usize> = HashMap::new(); let vrm1 = e.vrm.iter().any(|x| x.0.to_lowercase().contains("metacarpal"));
    for (b, k) in &e.vrm { if let Some(h) = humano_de(b, vrm1) { m.entry(h).or_insert(*k); } }
    // (en el orden del árbol: los padres primero, así un «Spine» de más abajo no le gana al de arriba)
    let prof = |mut i: usize| { let mut p = 0; while e.pa[i] >= 0 && p < 300 { i = e.pa[i] as usize; p += 1; } p };
    let mut orden: Vec<usize> = (0..e.n.len()).collect(); orden.sort_by_key(|&i| prof(i));
    for i in orden { if let Some(h) = humano_de(&e.n[i], false) { m.entry(h).or_insert(i); } }
    m
}
/// ¿`b` cuelga de `a`?
fn cuelga(pa: &[i32], a: usize, mut b: usize) -> bool { for _ in 0..300 { if pa[b] < 0 { return false; } b = pa[b] as usize; if b == a { return true; } } false }
/// ¿las cadenas del cuerpo están bien armadas? (el muslo cuelga de la cadera, la rodilla del muslo, el pie de la rodilla…)
fn cadenas_ok(pa: &[i32], m: &HashMap<String, usize>) -> bool {
    for l in ["Left", "Right"] { for c in [vec!["Hips".to_string(), format!("{l}UpLeg"), format!("{l}Leg"), format!("{l}Foot")], vec![format!("{l}Arm"), format!("{l}ForeArm"), format!("{l}Hand")]] {
        for w in c.windows(2) { let (Some(&a), Some(&b)) = (m.get(&w[0]), m.get(&w[1])) else { return false }; if !cuelga(pa, a, b) { return false; } } } }
    true
}
/// pjiMapaForma: los huesos del cuerpo por la forma del árbol (con +Y arriba, +X la izquierda): la cadera es la que tiene dos
/// cadenas que bajan y una que sube; las piernas siguen para abajo; la columna sube hasta el pecho (de donde salen los
/// brazos a los costados) y de ahí el cuello y la cabeza
fn mapa_forma(e: &EsqI, bp: &[V]) -> Option<HashMap<String, usize>> {
    let nb = e.n.len(); let mut hijos = vec![vec![]; nb]; for b in 0..nb { if e.pa[b] >= 0 && (e.pa[b] as usize) < nb { hijos[e.pa[b] as usize].push(b); } }
    let (y0, y1) = bp.iter().fold((f32::MAX, f32::MIN), |a, p| (a.0.min(p[1]), a.1.max(p[1]))); let hh = (y1 - y0).max(1e-4);
    // (lo que abarca cada rama: y mínima, y máxima, x mínima y máxima)
    let mut caja = vec![[0f32; 4]; nb];
    fn abarca(b: usize, hijos: &[Vec<usize>], bp: &[V], caja: &mut Vec<[f32; 4]>, prof: usize) -> [f32; 4] {
        let mut c = [bp[b][1], bp[b][1], bp[b][0], bp[b][0]]; if prof < 300 { for &h in &hijos[b] { let d = abarca(h, hijos, bp, caja, prof + 1); c = [c[0].min(d[0]), c[1].max(d[1]), c[2].min(d[2]), c[3].max(d[3])]; } } caja[b] = c; c }
    for b in 0..nb { if e.pa[b] < 0 { abarca(b, &hijos, bp, &mut caja, 0); } }
    let baja = |b: usize, c: usize| caja[c][0] < bp[b][1] - 0.25 * hh; let sube = |b: usize, c: usize| caja[c][1] > bp[b][1] + 0.12 * hh;
    let hips = (0..nb).filter(|&b| hijos[b].iter().filter(|&&c| baja(b, c)).count() >= 2 && hijos[b].iter().any(|&c| sube(b, c) && !baja(b, c))).min_by_key(|&b| { let mut p = 0; let mut i = b; while e.pa[i] >= 0 && p < 300 { i = e.pa[i] as usize; p += 1; } p })?;
    let mut m = HashMap::new(); m.insert("Hips".to_string(), hips);
    // (una cadena: de hijo en hijo, siguiendo al que más baja, al que más sube o al que más se abre al costado)
    let cadena = |ini: usize, clave: &dyn Fn(usize) -> f32| { let mut c = vec![ini]; let mut b = ini; while let Some(&h) = hijos[b].iter().max_by(|&&x, &&y| clave(x).partial_cmp(&clave(y)).unwrap_or(std::cmp::Ordering::Equal)) { c.push(h); b = h; if c.len() > 40 { break; } } c };
    let mut piernas: Vec<usize> = hijos[hips].iter().copied().filter(|&c| baja(hips, c)).collect(); piernas.sort_by(|&a, &b| caja[a][0].partial_cmp(&caja[b][0]).unwrap_or(std::cmp::Ordering::Equal)); piernas.truncate(2);
    if piernas.len() < 2 { return None; }
    for &c in &piernas {
        let l = if bp[c][0] > bp[hips][0] || (caja[c][2] + caja[c][3]) / 2.0 > bp[hips][0] { "Left" } else { "Right" };
        let mut ch = cadena(c, &|x| -caja[x][0]);
        // (un hueso cortito de cadera antes del muslo se saltea)
        if ch.len() >= 4 { let d = |a: usize, b: usize| { let v = sub(bp[b], bp[a]); dot(v, v).sqrt() }; if d(ch[0], ch[1]) < 0.06 * hh && d(ch[1], ch[2]) > 0.15 * hh { ch.remove(0); } }
        if ch.len() < 3 { return None; }
        for (k, n) in ["UpLeg", "Leg", "Foot", "ToeBase"].iter().enumerate() { if let Some(&b) = ch.get(k) { m.insert(format!("{l}{n}"), b); } }
    }
    if m.get("LeftUpLeg") == m.get("RightUpLeg") { return None; }
    let col = hijos[hips].iter().copied().filter(|&c| sube(hips, c) && !baja(hips, c)).max_by(|&a, &b| caja[a][1].partial_cmp(&caja[b][1]).unwrap_or(std::cmp::Ordering::Equal))?;
    let lateral = |b: usize, c: usize| (caja[c][3] - bp[b][0]).max(bp[b][0] - caja[c][2]) > 0.15 * hh && caja[c][1] < bp[b][1] + 0.1 * hh;
    let mut camino = vec![col]; let mut b = col; let mut pecho = None;
    for _ in 0..40 { if hijos[b].iter().filter(|&&c| lateral(b, c)).count() >= 2 { pecho = Some(b); break; } let Some(&h) = hijos[b].iter().max_by(|&&x, &&y| caja[x][1].partial_cmp(&caja[y][1]).unwrap_or(std::cmp::Ordering::Equal)) else { break }; camino.push(h); b = h; }
    let pecho = pecho?;
    m.insert("Spine".into(), camino[0]); m.insert("Spine2".into(), pecho); if camino.len() >= 3 { m.insert("Spine1".into(), camino[camino.len() / 2]); }
    let mut brazos: Vec<usize> = hijos[pecho].iter().copied().filter(|&c| lateral(pecho, c)).collect(); brazos.sort_by(|&a, &b| { let ea = (caja[a][3] - bp[pecho][0]).abs().max((caja[a][2] - bp[pecho][0]).abs()); let eb = (caja[b][3] - bp[pecho][0]).abs().max((caja[b][2] - bp[pecho][0]).abs()); eb.partial_cmp(&ea).unwrap_or(std::cmp::Ordering::Equal) }); brazos.truncate(2);
    if brazos.len() < 2 { return None; }
    for &c in &brazos {
        let izq = (caja[c][2] + caja[c][3]) / 2.0 > bp[pecho][0]; let l = if izq { "Left" } else { "Right" };
        let ch = cadena(c, &|x| if izq { caja[x][3] } else { -caja[x][2] });
        let hombro = ch.len() >= 4 && (bp[ch[0]][0] - bp[pecho][0]).abs() < 0.07 * hh; let o = hombro as usize;
        if ch.len() < o + 3 { return None; }
        if hombro { m.insert(format!("{l}Shoulder"), ch[0]); }
        for (k, n) in ["Arm", "ForeArm", "Hand"].iter().enumerate() { m.insert(format!("{l}{n}"), ch[o + k]); }
    }
    if let Some(cu) = hijos[pecho].iter().copied().filter(|&c| !brazos.contains(&c) && caja[c][1] > bp[pecho][1] + 0.03 * hh).max_by(|&a, &b| caja[a][1].partial_cmp(&caja[b][1]).unwrap_or(std::cmp::Ordering::Equal)) {
        let ch = cadena(cu, &|x| caja[x][1]); if ch.len() >= 2 { m.insert("Neck".into(), ch[0]); m.insert("Head".into(), ch[1]); } else { m.insert("Head".into(), ch[0]); }
    }
    Some(m)
}
const NECESARIOS: [&str; 13] = ["Hips", "LeftUpLeg", "LeftLeg", "LeftFoot", "RightUpLeg", "RightLeg", "RightFoot", "LeftArm", "LeftForeArm", "LeftHand", "RightArm", "RightForeArm", "RightHand"];

// ---------------- 2. pararlo derecho, escalarlo y su esqueleto ----------------
fn sub(a: V, b: V) -> V { [a[0] - b[0], a[1] - b[1], a[2] - b[2]] }
fn dot(a: V, b: V) -> f32 { a[0] * b[0] + a[1] * b[1] + a[2] * b[2] }
fn cruz(a: V, b: V) -> V { [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]] }
fn norm(a: V) -> V { let l = dot(a, a).sqrt(); if l > 1e-9 { [a[0] / l, a[1] / l, a[2] / l] } else { a } }
/// el esqueleto ya en los ejes del juego: (huesos para el paquete, 3 huesos y 2 pesos por vértice)
type Rig = (Value, Vec<u8>, Vec<u8>);
/// pjiNormalizar (+ pjiRigPropio): deja la cruda en los ejes del juego y en metros, con el piso en y = 0; con un esqueleto
/// humanoide, devuelve sus huesos y pesos
fn preparar(c: &mut Crudo) -> Result<Option<Rig>, String> {
    let n = c.pos.len() / 3; if n == 0 { return Err("no tiene mallas".into()); }
    if c.nor.len() != n * 3 { c.nor = accesorio::normales(&c.pos, &c.grupos); }
    if c.uv.len() != n * 2 { c.uv = vec![0.0; n * 2]; }
    if c.mats.is_empty() { c.mats.push(accesorio::MatI { c: [0.8, 0.8, 0.8, 1.0], img: -1, alfa: "op".into(), dos: false }); }
    let esq = c.esq.take();
    let (mapa, bp): (HashMap<String, usize>, Vec<V>) = match &esq { Some(e) => (mapa_humano(e), e.w.iter().map(|w| [w[12] as f32, w[13] as f32, w[14] as f32]).collect()), None => (HashMap::new(), vec![]) };
    let completo = |m: &HashMap<String, usize>| NECESARIOS.iter().all(|k| m.contains_key(*k)) && (m.contains_key("Head") || m.contains_key("Neck"));
    // (si por los nombres no está todo o las cadenas no cuelgan una de otra, por la forma del árbol; los dedos que cuelguen de
    // las manos se quedan)
    let mut mapa = mapa;
    if let Some(e) = &esq { if !(completo(&mapa) && cadenas_ok(&e.pa, &mapa)) { if let Some(mut f) = mapa_forma(e, &bp) {
        for (k, &b) in &mapa { if k.contains("Hand") && k.len() > 9 { let mano = if k.starts_with("Left") { "LeftHand" } else { "RightHand" }; if f.get(mano).map(|&h| cuelga(&e.pa, h, b)).unwrap_or(false) { f.entry(k.clone()).or_insert(b); } } }
        mapa = f; } } }
    let con_rig = esq.is_some() && completo(&mapa) && esq.as_ref().map(|e| cadenas_ok(&e.pa, &mapa)).unwrap_or(false);
    // (los ejes: con esqueleto, arriba de los pies a la cabeza e izquierda de la cadera derecha a la izquierda; sin, los de glTF)
    let (izq, arr, ade) = if con_rig {
        let h = |k: &str| bp[mapa[k]]; let pie = [(h("LeftFoot")[0] + h("RightFoot")[0]) / 2.0, (h("LeftFoot")[1] + h("RightFoot")[1]) / 2.0, (h("LeftFoot")[2] + h("RightFoot")[2]) / 2.0];
        let cab = mapa.get("Head").or(mapa.get("Neck")).map(|&i| bp[i]).unwrap_or(pie);
        let arr = norm(sub(cab, pie)); let l = sub(h("LeftUpLeg"), h("RightUpLeg")); let izq = norm(sub(l, [arr[0] * dot(l, arr), arr[1] * dot(l, arr), arr[2] * dot(l, arr)]));
        if dot(arr, arr) < 0.5 || dot(izq, izq) < 0.5 { ([1.0, 0.0, 0.0], [0.0, 1.0, 0.0], [0.0, 0.0, 1.0]) } else { (izq, arr, cruz(izq, arr)) }
    } else { ([1.0, 0.0, 0.0], [0.0, 1.0, 0.0], [0.0, 0.0, 1.0]) };
    let a_j = |p: V| [dot(izq, p), dot(arr, p), dot(ade, p)];
    let mut pos: Vec<V> = (0..n).map(|i| a_j([c.pos[i * 3], c.pos[i * 3 + 1], c.pos[i * 3 + 2]])).collect();
    for i in 0..n { let v = norm(a_j([c.nor[i * 3], c.nor[i * 3 + 1], c.nor[i * 3 + 2]])); c.nor[i * 3..i * 3 + 3].copy_from_slice(&v); }
    let (mut mn, mut mx) = ([f32::INFINITY; 3], [f32::NEG_INFINITY; 3]); for p in &pos { for k in 0..3 { mn[k] = mn[k].min(p[k]); mx[k] = mx[k].max(p[k]); } }
    let alto = mx[1] - mn[1]; if !(alto > 1e-6) { return Err("no tiene alto".into()); }
    let k = if (0.4..=3.0).contains(&alto) { 1.0 } else { 1.83 / alto };
    let centro = if con_rig { a_j(bp[mapa["Hips"]]) } else { [(mn[0] + mx[0]) / 2.0, 0.0, (mn[2] + mx[2]) / 2.0] };
    let fin = |p: V| [(p[0] - centro[0]) * k, (p[1] - mn[1]) * k, (p[2] - centro[2]) * k];
    for p in pos.iter_mut() { *p = fin(*p); }
    for (i, p) in pos.iter().enumerate() { c.pos[i * 3..i * 3 + 3].copy_from_slice(p); }
    let (Some(e), true) = (esq, con_rig) else { return Ok(None) };
    // (los huesos en el juego; los vértices sin hueso, al más cercano)
    let nb = e.n.len(); let hp: Vec<V> = bp.iter().map(|p| fin(a_j(*p))).collect();
    let mut hb = e.hb; let mut hw = e.hw; hb.resize(n, [u16::MAX; 4]); hw.resize(n, [0.0; 4]);
    for v in 0..n {
        if (0..4).any(|c| (hb[v][c] as usize) < nb && hw[v][c] > 0.0) { continue; }
        let mut best = (f32::INFINITY, 0usize); for (b, q) in hp.iter().enumerate() { let d = sub(pos[v], *q); let d = dot(d, d); if d < best.0 { best = (d, b); } }
        hb[v] = [best.1 as u16, 0, 0, 0]; hw[v] = [1.0, 0.0, 0.0, 0.0];
    }
    // (como mucho 255: se quedan los del cuerpo, los que mueven algo y los que llevan a uno de ésos; si sobran, las puntas
    // que no son del cuerpo le pasan su peso al padre, empezando por las que menos pesan)
    let mut peso = vec![0f32; nb]; for v in 0..n { for c in 0..4 { let b = hb[v][c] as usize; if b < nb { peso[b] += hw[v][c]; } } }
    let del_cuerpo: Vec<bool> = (0..nb).map(|b| mapa.values().any(|&x| x == b)).collect();
    let mut queda: Vec<bool> = (0..nb).map(|b| peso[b] > 0.0 || del_cuerpo[b]).collect();
    for b in 0..nb { if queda[b] { let mut i = b; let mut p = 0; while e.pa[i] >= 0 && p < 300 { i = e.pa[i] as usize; queda[i] = true; p += 1; } } }
    loop {
        let cuantos = queda.iter().filter(|x| **x).count(); if cuantos <= 255 { break; }
        let hoja = (0..nb).filter(|&b| queda[b] && !del_cuerpo[b] && e.pa[b] >= 0 && !(0..nb).any(|h| queda[h] && e.pa[h] == b as i32)).min_by(|&a, &b| peso[a].partial_cmp(&peso[b]).unwrap_or(std::cmp::Ordering::Equal));
        let Some(h) = hoja else { return Err("tiene demasiados huesos".into()) }; queda[h] = false; let pa = e.pa[h] as usize; peso[pa] += peso[h];
    }
    let destino = |mut b: usize| -> usize { let mut p = 0; while !queda[b] && e.pa[b] >= 0 && p < 300 { b = e.pa[b] as usize; p += 1; } b };
    // (en orden: cada padre antes que sus hijos)
    let mut orden: Vec<usize> = vec![]; let mut visto = vec![false; nb];
    fn poner(i: usize, pa: &[i32], queda: &[bool], visto: &mut Vec<bool>, orden: &mut Vec<usize>, prof: usize) { if visto[i] || prof > 300 { return; } visto[i] = true; if pa[i] >= 0 && queda[pa[i] as usize] { poner(pa[i] as usize, pa, queda, visto, orden, prof + 1); } orden.push(i); }
    for b in 0..nb { if queda[b] { poner(b, &e.pa, &queda, &mut visto, &mut orden, 0); } }
    let mut nuevo = vec![-1i32; nb]; for (k, &b) in orden.iter().enumerate() { nuevo[b] = k as i32; }
    let mix_de: HashMap<usize, &String> = mapa.iter().map(|(k, &v)| (v, k)).collect();
    let r5 = |x: f32| ((x as f64) * 100000.0).round() / 100000.0;
    let huesos: Vec<Value> = orden.iter().map(|&b| { let pa = if e.pa[b] >= 0 { nuevo[destino(e.pa[b] as usize)] } else { -1 };
        json!({ "n": e.n[b].chars().take(64).collect::<String>(), "pa": pa, "p": [r5(hp[b][0]), r5(hp[b][1]), r5(hp[b][2])], "q": [0, 0, 0, 1], "mix": mix_de.get(&b).map(|s| s.to_string()) }) }).collect();
    let (mut ob, mut ow) = (vec![0u8; n * 3], vec![0u8; n * 2]);
    for v in 0..n {
        let mut jb: Vec<(i32, f32)> = vec![];
        for c in 0..4 { let b = hb[v][c] as usize; if b >= nb || !(hw[v][c] > 0.0) { continue; } let d = nuevo[destino(b)]; if d < 0 { continue; } match jb.iter_mut().find(|x| x.0 == d) { Some(x) => x.1 += hw[v][c], None => jb.push((d, hw[v][c])) } }
        if jb.is_empty() { jb.push((nuevo[destino(hb[v][0].min(nb as u16 - 1) as usize)].max(0), 1.0)); }
        jb.sort_by(|a, b| b.1.partial_cmp(&a.1).unwrap_or(std::cmp::Ordering::Equal)); jb.truncate(3); let t: f32 = jb.iter().map(|x| x.1).sum::<f32>().max(1e-6);
        for k in 0..3 { ob[v * 3 + k] = jb.get(k).map(|x| x.0).unwrap_or(jb[0].0) as u8; }
        let a = (jb[0].1 / t * 255.0).round().clamp(0.0, 255.0) as u8; let b2 = jb.get(1).map(|x| (x.1 / t * 255.0).round()).unwrap_or(0.0).clamp(0.0, (255 - a) as f32) as u8;
        ow[v * 2] = a; ow[v * 2 + 1] = b2;
    }
    Ok(Some((Value::from(huesos), ob, ow)))
}
/// una imagen RGBA en PNG
fn png_de(w: u32, h: u32, px: &[u8]) -> Option<Vec<u8>> {
    let mut o = vec![]; { let mut e = png::Encoder::new(&mut o, w, h); e.set_color(png::ColorType::Rgba); e.set_depth(png::BitDepth::Eight); let mut wr = e.write_header().ok()?; wr.write_image_data(px).ok()?; } Some(o)
}
/// pjiImportar: el archivo → el paquete (en otro hilo: puede tardar)
pub fn importar(ruta: &std::path::Path) -> Result<(MetaPji, Vec<u8>), String> {
    let l = accesorio::leer(ruta, PJI_TRIS)?; let tris = l.tris; let mut c = l.c;
    let rig = preparar(&mut c)?;
    // (las imágenes muy pesadas se guardan de nuevo, como mucho de 1024)
    for (i, ib) in c.img_bytes.iter_mut().enumerate() { if ib.as_ref().map(|x| x.1.len() > IMG_MAX).unwrap_or(false) { *ib = c.imgs.get(i).and_then(|x| x.as_ref()).and_then(|(w, h, px)| png_de(*w, *h, px)).map(|b| ("image/png".to_string(), b)); } }
    let alto = (0..c.pos.len() / 3).map(|i| c.pos[i * 3 + 1]).fold(0f32, f32::max);
    let propio = rig.is_some();
    let pack = match &rig { Some((h, hb, hw)) => accesorio::empacar_rig(&c, alto, h.clone(), Some((hb, hw))), None => accesorio::empacar_rig(&c, alto, json!([]), None) };
    if pack.len() > accesorio::PJI_TOT * 3 { return Err("pesa demasiado (más de 24 MB con las texturas)".into()); }
    // (el rig automático tiene que haber salido con forma de persona: la cadera por la mitad y la cabeza arriba)
    if !propio { let u = accesorio::desempacar(&pack)?; let m = mdl_de(&u, "x").ok_or("no parece una persona parada: armale el esqueleto en Mixamo (es gratis) y probá de nuevo")?; if !rig_sano(&m) { return Err("no se le pudo armar bien el esqueleto: armáselo en Mixamo (es gratis) y probá de nuevo".into()); } }
    let id = accesorio::huella(&pack);
    let ret = prop_importar::retrato(&c, personajes::ICO);
    Ok((MetaPji { id, n: c.nombre.chars().take(24).collect(), tris, propio, fecha: accesorio::ahora_ms(), ret }, pack))
}

/// el paquete desempacado → un .mdl (en Source: x adelante, y izquierda, z arriba, en pulgadas) con su esqueleto o el rig
/// automático (None si no parece una persona)
pub fn mdl_de(u: &accesorio::Desempacado, ruta: &str) -> Option<gmf::Mdl> {
    let n = u.pos.len() / 3; let src = |p: V| [p[2] / GS, p[0] / GS, p[1] / GS]; let dsrc = |p: V| [p[2], p[0], p[1]];
    let hj = u.huesos.as_array().cloned().unwrap_or_default(); let propio = !hj.is_empty() && u.hb.len() >= n * 3 && u.hw.len() >= n * 2;
    let f3 = |x: &Value| [x[0].as_f64().unwrap_or(0.0) as f32, x[1].as_f64().unwrap_or(0.0) as f32, x[2].as_f64().unwrap_or(0.0) as f32];
    let hueso = |nom: String, pa: i32, local: V, mundo: V| { let t = src([-mundo[0], -mundo[1], -mundo[2]]);
        gmf::Hueso { n: nom, pa, pos: src(local), q: [0.0, 0.0, 0.0, 1.0], rot: [0.0; 3], ps: [0.0; 3], rs: [0.0; 3], p2b: [1.0, 0.0, 0.0, t[0], 0.0, 1.0, 0.0, t[1], 0.0, 0.0, 1.0, t[2]], superficie: String::new(), proc: None } };
    let huesos: Vec<gmf::Hueso> = if propio {
        let pw: Vec<V> = hj.iter().map(|h| f3(&h["p"])).collect();
        hj.iter().enumerate().map(|(i, h)| { let pa = h["pa"].as_i64().unwrap_or(-1) as i32; let pa = if pa >= 0 && (pa as usize) < i { pa } else { -1 };
            let nom = h["mix"].as_str().and_then(valve_de).unwrap_or_else(|| format!("jx_{}", h["n"].as_str().unwrap_or("hueso")));
            hueso(nom, pa, if pa >= 0 { sub(pw[i], pw[pa as usize]) } else { pw[i] }, pw[i]) }).collect()
    } else { vec![hueso("raiz".into(), -1, [0.0; 3], [0.0; 3])] };
    let v = gmf::Vertices { n, pos: (0..n).map(|i| src([u.pos[i * 3], u.pos[i * 3 + 1], u.pos[i * 3 + 2]])).collect(), nor: (0..n).map(|i| dsrc([u.nor[i * 3], u.nor[i * 3 + 1], u.nor[i * 3 + 2]])).collect(),
        uv: (0..n).map(|i| [u.uv[i * 2], u.uv[i * 2 + 1]]).collect(),
        hb: (0..n).map(|i| if propio { [u.hb[i * 3], u.hb[i * 3 + 1], u.hb[i * 3 + 2]] } else { [0; 3] }).collect(),
        w: (0..n).map(|i| if propio { let (a, b) = (u.hw[i * 2] as f32, u.hw[i * 2 + 1] as f32); [a / 255.0, b / 255.0, (255.0 - a - b).max(0.0) / 255.0] } else { [1.0, 0.0, 0.0] }).collect() };
    // (las caras al revés: Source las da en el otro sentido y la piel las vuelve a dar vuelta)
    let mallas: Vec<gmf::MallaGeo> = u.grupos.iter().enumerate().map(|(gi, g)| gmf::MallaGeo { cuerpo: 0, modelo: 0, mat: gi as i32, tris: g.1.chunks_exact(3).flat_map(|t| [t[0], t[2], t[1]]).collect() }).collect();
    let mut mdl = gmf::Mdl { version: 48, nombre: ruta.to_string(), hull: [[0.0; 3]; 2], flags: 0, huesos, texturas: vec![], carpetas: vec![], pieles: vec![(0..mallas.len() as i16).collect()], adjuntos: vec![],
        cuerpos: vec![gmf::CuerpoMdl { n: "cuerpo".into(), modelos: vec![gmf::ModeloMdl { n: "pji".into(), nv: n as i32, vi: 0, mallas: vec![] }] }], anims: vec![], secuencias: vec![], pose_params: vec![], pose_rangos: vec![],
        ani_nom: String::new(), bloques: vec![], b: Rc::from(Vec::<u8>::new()), ani: None, v: Some(v), mallas, mallas_lejos: vec![] };
    if !propio { mdl = jxgmod::autorig::rig(&mdl)?; }
    Some(mdl)
}

/// ¿el esqueleto tiene forma de persona? (la cadera entre el 38 y el 66 % del alto, la cabeza arriba del 75 %, los pies abajo)
fn rig_sano(m: &gmf::Mdl) -> bool {
    let Some(v) = &m.v else { return false }; let (z0, z1) = v.pos.iter().fold((f32::MAX, f32::MIN), |a, p| (a.0.min(p[2]), a.1.max(p[2]))); let hh = (z1 - z0).max(1e-4);
    let mut w: Vec<[f32; 3]> = vec![]; for h in &m.huesos { let b = if h.pa >= 0 && (h.pa as usize) < w.len() { w[h.pa as usize] } else { [0.0; 3] }; w.push([b[0] + h.pos[0], b[1] + h.pos[1], b[2] + h.pos[2]]); }
    let z = |k: &str| m.huesos.iter().position(|h| h.n.eq_ignore_ascii_case(&format!("ValveBiped.Bip01_{k}"))).map(|i| (w[i][2] - z0) / hh);
    matches!((z("Pelvis"), z("Head1"), z("L_Foot"), z("R_Foot")), (Some(p), Some(c), Some(a), Some(b)) if (0.38..=0.66).contains(&p) && c > 0.75 && a < 0.2 && b < 0.2)
}

// ---------------- 3. en el juego ----------------
impl Juego {
    pub(crate) fn pji_dir(&self) -> Option<std::path::PathBuf> { self.datos.as_ref().map(|d| d.join("personajes")) }
    /// la lista de los importados (una vez)
    pub(crate) fn pji_cargar(&mut self) {
        if self.gmod.pm.pji_cargada { return; } self.gmod.pm.pji_cargada = true;
        let Some(d) = self.pji_dir() else { return };
        let v: Value = serde_json::from_str(&std::fs::read_to_string(d.join("lista.json")).unwrap_or_default()).unwrap_or(Value::Null);
        self.gmod.pm.pji = v.as_array().map(|a| a.iter().filter_map(|x| Some(MetaPji { id: x["id"].as_str()?.into(), n: x["n"].as_str().unwrap_or("Personaje").into(), tris: x["tris"].as_u64().unwrap_or(0) as usize, propio: x["propio"].as_bool().unwrap_or(false), fecha: x["fecha"].as_u64().unwrap_or(0), ret: vec![] })).filter(|m| d.join(format!("{}.pk", m.id)).exists()).collect()).unwrap_or_default();
    }
    fn pji_guardar_lista(&self) {
        let Some(d) = self.pji_dir() else { return }; let _ = std::fs::create_dir_all(&d);
        let v: Vec<Value> = self.gmod.pm.pji.iter().map(|m| json!({ "id": m.id, "n": m.n, "tris": m.tris, "propio": m.propio, "fecha": m.fecha })).collect();
        let _ = std::fs::write(d.join("lista.json"), Value::from(v).to_string());
    }
    /// el skin de un importado
    pub fn pji_skin(id: &str) -> String { format!("gmpm:jxpj/{id}.mdl") }
    /// el nombre de un skin importado
    pub fn pji_nom(&self, skin: &str) -> Option<String> {
        let id = skin.strip_prefix("gmpm:jxpj/")?.strip_suffix(".mdl")?; Some(self.gmod.pm.pji.iter().find(|m| m.id == id).map(|m| m.n.clone()).unwrap_or_else(|| "Importado".into()))
    }
    /// «Importar personaje»: el selector de archivos (en la compu, el último de la carpeta «importar»)
    pub fn pji_elegir(&mut self) { if self.gmod.pm.pji_trabajo.is_some() { return; } self.pri.para_pj = true; self.pri_elegir(false); }
    /// el archivo elegido: se lee y se arma en otro hilo
    pub fn pji_importar(&mut self, ruta: std::path::PathBuf) {
        let r: TrabajoPji = Arc::new(Mutex::new(None)); self.gmod.pm.pji_trabajo = Some(r.clone());
        self.avisar("Importando el personaje…".to_string());
        std::thread::spawn(move || { let h = importar(&ruta); if let Ok(mut g) = r.lock() { *g = Some(h); } });
    }
    /// borrar un importado (si lo tenía puesto, vuelve a Nico)
    pub fn pji_borrar(&mut self, skin: &str) {
        let Some(id) = skin.strip_prefix("gmpm:jxpj/").and_then(|x| x.strip_suffix(".mdl")).map(String::from) else { return };
        self.gmod.pm.pji.retain(|m| m.id != id); self.pji_guardar_lista();
        if let Some(d) = self.pji_dir() { let _ = std::fs::remove_file(d.join(format!("{id}.pk"))); let _ = std::fs::remove_file(d.join(format!("{id}.ret"))); }
        self.pjs.retratos = None; self.gmod.pm.defs.remove(&format!("jxpj/{id}.mdl"));
        if self.skin == skin { self.pj_poner_skin("Hero"); }
    }
    /// cada cuadro (también sin mapa): la lista y lo que terminó de importarse
    pub(crate) fn pji_recibir(&mut self) {
        self.pji_cargar();
        let Some(r) = self.gmod.pm.pji_trabajo.clone() else { return };
        let Some(h) = r.lock().ok().and_then(|mut g| g.take()) else { return }; self.gmod.pm.pji_trabajo = None;
        match h {
            Ok((meta, pack)) => {
                // (el mismo modelo importado de nuevo reemplaza al de antes)
                let viejos: Vec<String> = self.gmod.pm.pji.iter().filter(|m| m.n == meta.n && m.tris == meta.tris && m.id != meta.id).map(|m| m.id.clone()).collect();
                for v in viejos { self.pji_borrar(&Self::pji_skin(&v)); }
                if let Some(d) = self.pji_dir() { let _ = std::fs::create_dir_all(&d); let _ = std::fs::write(d.join(format!("{}.pk", meta.id)), &pack); let _ = std::fs::write(d.join(format!("{}.ret", meta.id)), &meta.ret); }
                self.pjs.retratos = None;
                let skin = Self::pji_skin(&meta.id); self.gmod.pm.defs.remove(&format!("jxpj/{}.mdl", meta.id));
                self.gmod.pm.pji.retain(|m| m.id != meta.id); self.gmod.pm.pji.push(meta.clone()); self.pji_guardar_lista();
                self.avisar(format!("{} importado ({} triángulos{})", meta.n, meta.tris, if meta.propio { ", con su esqueleto" } else { ", con rig automático" }));
                self.pj_poner_skin(&skin);
            }
            Err(e) => self.avisar(format!("No se pudo importar: {e}")),
        }
    }
    /// cada cuadro con mapa: arma los importados que hacen falta (el del jugador y los de los NPC), uno por cuadro
    pub(crate) fn pji_paso(&mut self, m: &mut Motor3d) {
        let mut quiero: Vec<String> = vec![];
        if let Some(r) = Self::gmp_ruta(&self.skin).filter(|r| r.starts_with("jxpj/")) { quiero.push(r.to_string()); }
        for p in &self.npcs.lista { if let Some(r) = Self::gmp_ruta(&p.skin).filter(|r| r.starts_with("jxpj/")) { if !quiero.iter().any(|x| x == r) { quiero.push(r.to_string()); } } }
        if quiero.is_empty() { return; }
        if self.gmod.pm.hero.is_none() {
            let h = self.pj.as_ref().filter(|p| p.skin == "Hero").map(HeroD::de).or_else(|| self.npcs.lista.iter().find(|p| p.pj.skin == "Hero").map(|p| HeroD::de(&p.pj)));
            if let Some(h) = h { self.gmod.pm.hero = Some(Rc::new(h)); }
        }
        for r in quiero { if !self.gmod.pm.defs.contains_key(&r) { let d = self.pji_def(m, &r); if d.is_none() { self.avisar("No se pudo armar el personaje importado".to_string()); } self.gmod.pm.defs.insert(r, d); break; } }
    }
    /// pjiDef: el paquete → un .mdl (en Source: x adelante, y izquierda, z arriba, en pulgadas) con su esqueleto (o el rig
    /// automático), su malla con piel y sus materiales
    pub(crate) fn pji_def(&mut self, m: &mut Motor3d, ruta: &str) -> Option<Rc<DefPm>> {
        let id = ruta.strip_prefix("jxpj/")?.strip_suffix(".mdl")?;
        let b = std::fs::read(self.pji_dir()?.join(format!("{id}.pk"))).ok()?; let u = accesorio::desempacar(&b).ok()?;
        let mdl = mdl_de(&u, ruta)?;
        // (los materiales y sus texturas)
        let mut datos = vec![]; let mut texs = vec![]; let mut tex_id = vec![-1i64; u.imgs.len()];
        for (i, img) in u.imgs.iter().enumerate() { if let Some((w, h, px)) = img { let t = self.gm_id_pub(); let o = datos.len(); datos.extend_from_slice(px); while datos.len() % 4 != 0 { datos.push(0); } texs.push(Tex { id: t, n: format!("pji{t}"), w: *w, h: *h, a: 1, o }); tex_id[i] = t; } }
        let mut mats = vec![]; let mut id_mat = vec![];
        for mt in &u.mats {
            let id = self.gm_id_pub(); let blend = mt.alfa == "blend" || mt.c[3] < 0.99; let cut = !blend && mt.alfa == "cut";
            let t = if mt.img >= 0 { tex_id.get(mt.img as usize).copied().unwrap_or(-1) } else { -1 };
            mats.push(Mat { ti: [0.0; 12], pbr: [0.85, 0.0, 0.04], fol: 0, id, t2: -1, terr: None, c: mt.c, st: [1.0, 1.0, 0.0, 0.0], t, blend: blend as u8, cut: cut as u8, unlit: 0, add: 0, agua: 0, em: [0.0; 3] }); id_mat.push(id);
        }
        let cab = Cabecera { mapa: String::new(), w: 0, h: 0, cam: None, luz: None, mallas: vec![], mats, texs, lms: vec![], items: vec![], agua: None, cielo: None };
        unsafe { m.cargar(&Escena { c: cab, datos }) }.ok()?;
        let por_malla: Vec<i64> = u.grupos.iter().map(|g| id_mat.get(g.0).copied().unwrap_or(-1)).collect();
        let modelo = self.gm_modelo_piel(m, &mdl, por_malla)?;
        DefPm::armar(ruta, Rc::new(mdl), modelo, None).map(Rc::new)
    }
}

#[cfg(test)]
mod pruebas {
    use super::*;
    #[test]
    fn nombres() {
        let c = |n: &str| humano_de(n, false);
        assert_eq!(c("mixamorig:Hips").as_deref(), Some("Hips"));
        assert_eq!(c("mixamorig:LeftUpLeg").as_deref(), Some("LeftUpLeg"));
        assert_eq!(c("mixamorig:RightHandIndex2").as_deref(), Some("RightHandIndex2"));
        assert_eq!(c("mixamorig:LeftHandThumb4"), None);
        assert_eq!(c("mixamorig:HeadTop_End"), None);
        assert_eq!(c("spine_01").as_deref(), Some("Spine")); assert_eq!(c("spine_03").as_deref(), Some("Spine2"));
        assert_eq!(c("upperarm_l").as_deref(), Some("LeftArm")); assert_eq!(c("upperarm_twist_01_l"), None);
        assert_eq!(c("calf_r").as_deref(), Some("RightLeg")); assert_eq!(c("thumb_02_r").as_deref(), Some("RightHandThumb2"));
        assert_eq!(c("DEF-upper_arm.L").as_deref(), Some("LeftArm")); assert_eq!(c("DEF-shin.R").as_deref(), Some("RightLeg"));
        assert_eq!(c("J_Bip_C_UpperChest").as_deref(), Some("Spine2")); assert_eq!(c("J_Bip_L_LowerArm").as_deref(), Some("LeftForeArm"));
        assert_eq!(c("ValveBiped.Bip01_R_Forearm").as_deref(), Some("RightForeArm"));
        assert_eq!(humano_de("leftThumbProximal", true).as_deref(), Some("LeftHandThumb2"));
        assert_eq!(humano_de("leftThumbProximal", false).as_deref(), Some("LeftHandThumb1"));
        assert_eq!(c("rightToes").as_deref(), Some("RightToeBase")); assert_eq!(c("leftUpperLeg").as_deref(), Some("LeftUpLeg"));
        for h in ["Hips", "Spine", "Neck", "Head", "LeftShoulder", "RightForeArm", "LeftToeBase", "RightHandPinky3", "LeftHandThumb1"] {
            assert_eq!(vb_mix(valve_de(h).unwrap().trim_start_matches("ValveBiped.Bip01_")).as_deref(), Some(h), "{h}");
        }
    }
    /// (a mano: JXM_PJI=carpeta) importa cada modelo de la carpeta y dice qué salió
    #[test]
    #[ignore]
    fn modelos() {
        let Ok(d) = std::env::var("JXM_PJI") else { return };
        let mut l: Vec<_> = std::fs::read_dir(d).unwrap().flatten().map(|e| e.path()).collect(); l.sort();
        for r in l {
            let t0 = std::time::Instant::now();
            match importar(&r) {
                Ok((m, pack)) => {
                    let u = accesorio::desempacar(&pack).unwrap(); let hs = u.huesos.as_array().cloned().unwrap_or_default();
                    let mix: Vec<String> = hs.iter().filter_map(|h| h["mix"].as_str().map(String::from)).collect();
                    let n = u.pos.len() / 3; let (mut y0, mut y1) = (f32::MAX, f32::MIN); let (mut x0, mut x1, mut z0, mut z1) = (f32::MAX, f32::MIN, f32::MAX, f32::MIN);
                    for i in 0..n { y0 = y0.min(u.pos[i * 3 + 1]); y1 = y1.max(u.pos[i * 3 + 1]); x0 = x0.min(u.pos[i * 3]); x1 = x1.max(u.pos[i * 3]); z0 = z0.min(u.pos[i * 3 + 2]); z1 = z1.max(u.pos[i * 3 + 2]); }
                    let hp = |k: &str| hs.iter().find(|h| h["mix"].as_str() == Some(k)).map(|h| format!("[{:.2},{:.2},{:.2}]", h["p"][0].as_f64().unwrap_or(0.0), h["p"][1].as_f64().unwrap_or(0.0), h["p"][2].as_f64().unwrap_or(0.0))).unwrap_or("-".into());
                    let toe = |k: &str| hs.iter().find(|h| h["mix"].as_str() == Some(k)).map(|h| h["p"][2].as_f64().unwrap_or(0.0)).unwrap_or(0.0) - hs.iter().find(|h| h["mix"].as_str() == Some(k.replace("ToeBase", "Foot").as_str())).map(|h| h["p"][2].as_f64().unwrap_or(0.0)).unwrap_or(0.0);
                    println!("{:?}: {} tris {} propio {} huesos {} humanos {} y[{:.2},{:.2}] x[{:.2},{:.2}] z[{:.2},{:.2}] cadera {} cabeza {} manoI {} pieI {} dedoI-pieI z {:+.3} pack {} KB {} ms", r.file_name().unwrap(), m.n, m.tris, m.propio, hs.len(), mix.len(), y0, y1, x0, x1, z0, z1, hp("Hips"), hp("Head"), hp("LeftHand"), hp("LeftFoot"), toe("LeftToeBase"), pack.len() / 1024, t0.elapsed().as_millis());
                    let falta: Vec<&str> = ["Spine", "Spine1", "Spine2", "Neck", "Head", "LeftShoulder", "RightShoulder", "LeftToeBase", "RightToeBase", "LeftHandIndex1", "RightHandThumb1"].into_iter().filter(|k| !mix.iter().any(|x| x == k)).collect();
                    if m.propio { println!("   faltan: {falta:?}"); }
                }
                Err(e) => println!("{:?}: ERROR {e} ({} ms)", r.file_name().unwrap(), t0.elapsed().as_millis()),
            }
        }
    }
    /// (a mano: JXM_PJI) dónde quedan los huesos del rig (propio o automático), en el juego, con el alto de la malla
    #[test]
    #[ignore]
    fn rig() {
        let Ok(d) = std::env::var("JXM_PJI") else { return };
        let mut l: Vec<_> = std::fs::read_dir(d).unwrap().flatten().map(|e| e.path()).collect(); l.sort();
        for r in l {
            let Ok((_, pack)) = importar(&r) else { continue }; let u = accesorio::desempacar(&pack).unwrap();
            let Some(m) = mdl_de(&u, "x") else { println!("{:?}: sin rig", r.file_name().unwrap()); continue };
            let pv = |p: [f32; 3]| [p[1] * GS, p[2] * GS, p[0] * GS];
            let mut w: Vec<V> = vec![]; for h in &m.huesos { let p = pv(h.pos); let b = if h.pa >= 0 { w[h.pa as usize] } else { [0.0; 3] }; w.push([b[0] + p[0], b[1] + p[1], b[2] + p[2]]); }
            let y1 = m.v.as_ref().unwrap().pos.iter().map(|p| p[2] * GS).fold(f32::MIN, f32::max);
            let ver = |k: &str| m.huesos.iter().position(|h| h.n.eq_ignore_ascii_case(&format!("ValveBiped.Bip01_{k}"))).map(|i| format!("{k} [{:.2},{:.2},{:.2}]", w[i][0], w[i][1], w[i][2])).unwrap_or(format!("{k} -"));
            println!("{:?}: alto {:.2} huesos {} · {} · {} · {} · {} · {} · {}", r.file_name().unwrap(), y1, m.huesos.len(), ver("Pelvis"), ver("L_Thigh"), ver("L_Calf"), ver("L_Foot"), ver("Head1"), ver("L_Hand"));
        }
    }
}
