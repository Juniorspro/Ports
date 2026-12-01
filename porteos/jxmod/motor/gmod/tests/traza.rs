//! La traza del addon de prueba (tests/addon_prueba: hooks, timers, net, cvars, HUD, un arma y una entidad) tiene que ser
//! la misma que da la capa GMod de la web con su arnés (tests/web/traza_web.js), con cada llamada a la API.
//! Para regenerar lo esperado: node tests/web/traza_web.js tests/addon_prueba --api --ticks 60 > tests/addon_prueba.esperado

#[test]
fn traza_igual_a_la_web() {
    let dir = concat!(env!("CARGO_MANIFEST_DIR"), "/tests/addon_prueba");
    let arch = jxgmod::traza::leer(dir).expect("addon de prueba");
    let (s, _, _) = jxgmod::traza::correr(vec![(dir.to_string(), arch)], 60, false, true, false);
    let esperado = std::fs::read_to_string(concat!(env!("CARGO_MANIFEST_DIR"), "/tests/addon_prueba.esperado")).unwrap();
    if s != esperado {
        let (a, b): (Vec<&str>, Vec<&str>) = (esperado.lines().collect(), s.lines().collect());
        let i = a.iter().zip(b.iter()).position(|(x, y)| x != y).unwrap_or(a.len().min(b.len()));
        panic!("la traza difiere en la línea {}:\n  web:  {}\n  rust: {}\n(web {} líneas, rust {})", i + 1, a.get(i).unwrap_or(&"-"), b.get(i).unwrap_or(&"-"), a.len(), b.len());
    }
}

/// lo básico de la API desde Lua, sin la web: hooks, timers, entidades, la HUD
#[test]
fn api_basica() {
    use jxgmod::prueba::AnfitrionPrueba;
    let mut gm = jxgmod::Gmod::nuevo(Box::new(AnfitrionPrueba::nuevo()));
    let r = gm.correr("local n = 0 hook.Add('Think', 'x', function() n = n + 1 end) _G.cuenta = function() return n end timer.Simple(0, function() print('timer') end) return Vector(1, 2, 3):Length(), type(Angle()), IsValid(NULL)", "prueba", false).unwrap();
    assert_eq!(r.len(), 3);
    for k in 1..=3 { gm.anfitrion(|h| { let p = h.como_any().unwrap().downcast_mut::<AnfitrionPrueba>().unwrap(); p.t = k as f64 / 60.0; }); gm.paso(1.0 / 60.0, &[]); }
    let r = gm.correr("return cuenta()", "prueba2", false).unwrap();
    assert!(matches!(r[0], jxlua::Valor::Num(n) if n == 3.0));
    gm.correr("hook.Add('HUDPaint', 'h', function() surface.SetDrawColor(255, 0, 0) surface.DrawRect(1, 2, 3, 4) end)", "hud", true).unwrap();
    let r = gm.correr("local e = ents.Create('prop_physics') e:SetModel('models/props_c17/oildrum001.mdl') e:Spawn() return e:EntIndex(), e:GetModel()", "prueba3", false).unwrap();
    assert!(matches!(r[0], jxlua::Valor::Num(_)));
    gm.hud();
    let traza = gm.anfitrion(|h| h.como_any().unwrap().downcast_mut::<AnfitrionPrueba>().unwrap().traza.clone());
    assert!(traza.iter().any(|l| l.contains("crear_objeto \"Crate\"")), "{:?}", traza);
    assert!(traza.iter().any(|l| l.contains("\"rect\" 1 2 3 4 \"rgba(255,0,0,1)\"")), "{:?}", traza);
    assert!(traza.iter().any(|l| l.contains("consola \"timer\"")), "{:?}", traza);
}

/// los EFFECT de lua/effects (gmrEfecto): util.Effect crea la entidad del cliente, llama a Init con el CEffectData, Think
/// cada cuadro hasta que devuelve false (con OnRemove) y Render en la pasada de dibujo, con lo que heredan de la base
#[test]
fn efectos_lua() {
    use jxgmod::prueba::AnfitrionPrueba;
    let ef = br#"
function EFFECT:Init(d) self.Pos = d:GetOrigin() self.Fin = CurTime() + 0.05 self:SetPos(self.Pos) self.Cuantos = d:GetMagnitude() _G.jx_init = (_G.jx_init or 0) + 1 end
function EFFECT:Think() _G.jx_think = (_G.jx_think or 0) + 1 return CurTime() < self.Fin end
function EFFECT:Render() render.SetMaterial(Material("sprites/light_glow02_add")) render.DrawSprite(self:GetPos(), 16, 16, Color(255, 200, 100)) _G.jx_tracer = isfunction(self.GetTracerShootPos) end
function EFFECT:OnRemove() _G.jx_fin = (_G.jx_fin or 0) + 1 end
"#;
    let mut gm = jxgmod::Gmod::nuevo(Box::new(AnfitrionPrueba::nuevo()));
    gm.montar(jxgmod::Addon::de_archivos("ef", "ef", vec![("lua/effects/jx_chispa/init.lua".into(), ef.to_vec())]));
    let r = |gm: &mut jxgmod::Gmod, s: &str| gm.correr(s, "p", true).unwrap();
    r(&mut gm, "local d = EffectData() d:SetOrigin(Vector(10, 20, 30)) d:SetMagnitude(3) util.Effect('jx_chispa', d) util.Effect('JX_Chispa', d)");
    let num = |gm: &mut jxgmod::Gmod, k: &str| match r(gm, &format!("return {k}"))[0] { jxlua::Valor::Num(n) => n, _ => -1.0 };
    assert_eq!(num(&mut gm, "jx_init"), 2.0);
    let d = gm.dibujar3d(1.0 / 60.0);
    assert_eq!(d.sprites.len(), 2, "un sprite por efecto");
    assert!(matches!(r(&mut gm, "return jx_tracer")[0], jxlua::Valor::Bool(true)), "hereda de __EFFECT_BASE");
    for k in 1..=10 { gm.anfitrion(|h| { let p = h.como_any().unwrap().downcast_mut::<AnfitrionPrueba>().unwrap(); p.t = k as f64 / 60.0; }); gm.paso(1.0 / 60.0, &[]); }
    assert_eq!(num(&mut gm, "jx_fin"), 2.0, "se terminan cuando Think da false");
    assert!(num(&mut gm, "jx_think") >= 4.0);
    assert_eq!(gm.dibujar3d(1.0 / 60.0).sprites.len(), 0);
}

/// las partículas de Lua (ParticleEmitter/CLuaParticle, gmrApiParticulas): se mueven con su velocidad y gravedad, cambian de
/// tamaño y alfa, guardan los campos del Lua, corren su Think, se dibujan con su material (sin material, no) y mueren a su hora
#[test]
fn particulas_lua() {
    use jxgmod::prueba::AnfitrionPrueba;
    let mut gm = jxgmod::Gmod::nuevo(Box::new(AnfitrionPrueba::nuevo()));
    let r = |gm: &mut jxgmod::Gmod, s: &str| gm.correr(s, "p", true).unwrap();
    r(&mut gm, r#"
        local em = ParticleEmitter(Vector(0, 0, 100))
        local p = em:Add("particle/smokesprites_0001", Vector(0, 0, 100))
        p:SetDieTime(0.5) p:SetStartSize(10) p:SetEndSize(20) p:SetStartAlpha(255) p:SetEndAlpha(0) p:SetVelocity(Vector(100, 0, 0)) p:SetGravity(Vector(0, 0, -600))
        p:SetRoll(1) p:SetRollDelta(2) p.Mio = 7 jx_p = p
        p:SetThinkFunction(function(q) jx_pthink = (jx_pthink or 0) + 1 q:SetNextThink(CurTime()) end) p:SetNextThink(CurTime())
        local l = em:Add("effects/spark", Vector(0, 0, 50)) l:SetDieTime(2) l:SetVelocity(Vector(0, 100, 0)) l:SetStartLength(30) l:SetEndLength(10)
        local s = em:Add("", Vector(0, 0, 0)) s:SetDieTime(2)
        em:Finish() jx_fant = em:Add("x", Vector()) ~= nil
    "#);
    let d = gm.dibujar3d(1.0 / 60.0);
    assert_eq!(d.sprites.len(), 2, "humo y chispa (la sin material no se dibuja): {:?}", d.sprites);
    assert!(matches!(r(&mut gm, "return jx_p.Mio")[0], jxlua::Valor::Num(n) if n == 7.0), "campos del Lua");
    assert!(matches!(r(&mut gm, "return jx_fant")[0], jxlua::Valor::Bool(true)), "con el emisor terminado devuelve una fantasma");
    let z0 = match r(&mut gm, "return jx_p:GetPos().z")[0] { jxlua::Valor::Num(n) => n, _ => f64::NAN };
    for k in 1..=12 { gm.anfitrion(|h| { let p = h.como_any().unwrap().downcast_mut::<AnfitrionPrueba>().unwrap(); p.t = k as f64 / 60.0; }); gm.paso(1.0 / 60.0, &[]); }
    let (x1, z1) = match (r(&mut gm, "return jx_p:GetPos().x")[0].clone(), r(&mut gm, "return jx_p:GetPos().z")[0].clone()) { (jxlua::Valor::Num(a), jxlua::Valor::Num(b)) => (a, b), _ => (f64::NAN, f64::NAN) };
    assert!((x1 - 20.0).abs() < 1.5, "avanzó 100 u/s × 0,2 s: {x1}");
    assert!(z1 < z0 - 5.0, "la gravedad la baja: {z0} → {z1}");
    assert!(matches!(r(&mut gm, "return jx_pthink")[0], jxlua::Valor::Num(n) if n >= 10.0), "su Think corre cada cuadro");
    let d = gm.dibujar3d(1.0 / 60.0);
    let humo = d.sprites.iter().find(|s| s.mat.contains("smoke")).expect("el humo sigue");
    let ancho = humo.esq[0].sub(humo.esq[1]).len() / 0.0254 / 2.0;
    assert!(ancho > 13.0 && ancho < 15.0 && humo.color[3] < 0.7, "a los 0,2 s de 0,5: tamaño ~14 y alfa ~0,6: {ancho} {:?}", humo.color);
    for k in 13..=40 { gm.anfitrion(|h| { let p = h.como_any().unwrap().downcast_mut::<AnfitrionPrueba>().unwrap(); p.t = k as f64 / 60.0; }); gm.paso(1.0 / 60.0, &[]); }
    let d = gm.dibujar3d(1.0 / 60.0);
    assert!(d.sprites.iter().all(|s| !s.mat.contains("smoke")), "el humo murió a los 0,5 s");
    assert_eq!(d.sprites.iter().filter(|s| s.mat.contains("spark")).count(), 1);
}
