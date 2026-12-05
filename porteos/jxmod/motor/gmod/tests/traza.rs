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
    assert_eq!(d.tris.iter().filter(|t| t.mat.contains("light_glow02")).map(|t| t.v.len()).sum::<usize>(), 12, "un sprite (2 triángulos) por efecto");
    assert!(matches!(r(&mut gm, "return jx_tracer")[0], jxlua::Valor::Bool(true)), "hereda de __EFFECT_BASE");
    for k in 1..=10 { gm.anfitrion(|h| { let p = h.como_any().unwrap().downcast_mut::<AnfitrionPrueba>().unwrap(); p.t = k as f64 / 60.0; }); gm.paso(1.0 / 60.0, &[]); }
    assert_eq!(num(&mut gm, "jx_fin"), 2.0, "se terminan cuando Think da false");
    assert!(num(&mut gm, "jx_think") >= 4.0);
    assert!(gm.dibujar3d(1.0 / 60.0).tris.is_empty());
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
    let mats: Vec<&str> = d.tris.iter().map(|t| t.mat.as_str()).collect();
    assert_eq!(mats, vec!["particle/smokesprites_0001", "effects/spark"], "humo y chispa (la sin material no se dibuja)");
    assert!(d.tris.iter().all(|t| t.v.len() == 6));
    assert!(matches!(r(&mut gm, "return jx_p.Mio")[0], jxlua::Valor::Num(n) if n == 7.0), "campos del Lua");
    assert!(matches!(r(&mut gm, "return jx_fant")[0], jxlua::Valor::Bool(true)), "con el emisor terminado devuelve una fantasma");
    let z0 = match r(&mut gm, "return jx_p:GetPos().z")[0] { jxlua::Valor::Num(n) => n, _ => f64::NAN };
    for k in 1..=12 { gm.anfitrion(|h| { let p = h.como_any().unwrap().downcast_mut::<AnfitrionPrueba>().unwrap(); p.t = k as f64 / 60.0; }); gm.paso(1.0 / 60.0, &[]); }
    let (x1, z1) = match (r(&mut gm, "return jx_p:GetPos().x")[0].clone(), r(&mut gm, "return jx_p:GetPos().z")[0].clone()) { (jxlua::Valor::Num(a), jxlua::Valor::Num(b)) => (a, b), _ => (f64::NAN, f64::NAN) };
    assert!((x1 - 20.0).abs() < 1.5, "avanzó 100 u/s × 0,2 s: {x1}");
    assert!(z1 < z0 - 5.0, "la gravedad la baja: {z0} → {z1}");
    assert!(matches!(r(&mut gm, "return jx_pthink")[0], jxlua::Valor::Num(n) if n >= 10.0), "su Think corre cada cuadro");
    let d = gm.dibujar3d(1.0 / 60.0);
    let humo = d.tris.iter().find(|s| s.mat.contains("smoke")).expect("el humo sigue");
    let (a, b) = (humo.v[0], humo.v[1]); let ancho = ((a[0] - b[0]).powi(2) + (a[1] - b[1]).powi(2) + (a[2] - b[2]).powi(2)).sqrt() / 0.0254 / 2.0;
    assert!(ancho > 13.0 && ancho < 15.0 && humo.v[0][6] < 0.7, "a los 0,2 s de 0,5: tamaño ~14 y alfa ~0,6: {ancho} {:?}", humo.v[0]);
    for k in 13..=40 { gm.anfitrion(|h| { let p = h.como_any().unwrap().downcast_mut::<AnfitrionPrueba>().unwrap(); p.t = k as f64 / 60.0; }); gm.paso(1.0 / 60.0, &[]); }
    let d = gm.dibujar3d(1.0 / 60.0);
    assert!(d.tris.iter().all(|s| !s.mat.contains("smoke")), "el humo murió a los 0,5 s");
    assert_eq!(d.tris.iter().filter(|s| s.mat.contains("spark")).map(|t| t.v.len()).sum::<usize>(), 6);
}

/// lo que el Lua dibuja en triángulos (render3d.rs): caja, líneas, malla, matriz de modelo, IgnoreZ, el 2D sobre un plano y
/// las estelas
#[test]
fn dibujo_3d_lua() {
    use jxgmod::prueba::AnfitrionPrueba;
    let mut gm = jxgmod::Gmod::nuevo(Box::new(AnfitrionPrueba::nuevo()));
    let r = |gm: &mut jxgmod::Gmod, s: &str| gm.correr(s, "p", true).unwrap();
    r(&mut gm, r#"
        jx_p = ents.Create("prop_physics") jx_p:SetPos(Vector(0, 0, 0)) jx_p:Spawn()
        util.SpriteTrail(jx_p, 0, Color(255, 0, 0), true, 10, 0, 1, 0.1, "trails/laser")
        hook.Add("PostDrawTranslucentRenderables", "jx", function()
            render.SetColorMaterial()
            render.DrawBox(Vector(0, 0, 0), Angle(0, 0, 0), Vector(-10, -10, -10), Vector(10, 10, 10), Color(255, 0, 0, 128))
            render.DrawLine(Vector(0, 0, 0), Vector(0, 0, 100), Color(0, 255, 0), false)
            local m = Matrix() m:Translate(Vector(100, 0, 0)) cam.PushModelMatrix(m)
            render.SetMaterial(Material("models/wireframe"))
            mesh.Begin(MATERIAL_QUADS, 1) mesh.Position(Vector(0, 0, 0)) mesh.Color(255, 255, 255, 255) mesh.TexCoord(0, 0, 0) mesh.AdvanceVertex()
            mesh.Position(Vector(0, 10, 0)) mesh.TexCoord(0, 1, 0) mesh.AdvanceVertex() mesh.Position(Vector(0, 10, 10)) mesh.TexCoord(0, 1, 1) mesh.AdvanceVertex()
            mesh.Position(Vector(0, 0, 10)) mesh.TexCoord(0, 0, 1) mesh.AdvanceVertex() mesh.End()
            cam.PopModelMatrix()
            cam.Start3D2D(Vector(0, 0, 50), Angle(0, 90, 90), 0.1)
                draw.RoundedBox(4, 0, 0, 100, 20, Color(0, 0, 0, 200)) draw.SimpleText("Hola", "DermaDefault", 4, 2, Color(255, 255, 255))
            cam.End3D2D()
        end)
    "#);
    let d = gm.dibujar3d(1.0 / 60.0);
    let caja = d.tris.iter().find(|t| t.mat == "__color" && !t.sin_z).expect("la caja");
    assert_eq!(caja.v.len(), 36, "6 caras de 2 triángulos");
    assert!((caja.v[0][6] - 128.0 / 255.0).abs() < 1e-3);
    let linea = d.tris.iter().find(|t| t.mat == "__color" && t.sin_z).expect("la línea sin profundidad (writez false)");
    assert_eq!(linea.v.len(), 6);
    let malla = d.tris.iter().find(|t| t.mat.contains("wireframe")).expect("la malla");
    assert_eq!(malla.v.len(), 6);
    // (con la matriz: x de Source + 100 → z del juego + 2,54 m)
    assert!(malla.v.iter().all(|v| (v[2] - 2.54).abs() < 1e-3), "{:?}", malla.v);
    assert_eq!(d.planos.len(), 1, "un plano 3D2D");
    let pl = &d.planos[0];
    assert!(pl.cmds.iter().any(|c| matches!(c, jxgmod::Cmd2D::Texto { s, .. } if s == "Hola")), "{:?}", pl.cmds);
    assert!((pl.ex.len() - 0.1 * 0.0254).abs() < 1e-6 && (pl.ey.len() - 0.1 * 0.0254).abs() < 1e-6);
    // (la estela: al moverse lo que sigue deja puntos)
    for k in 1..=5 {
        r(&mut gm, &format!("jx_p:SetPos(Vector({}, 0, 0))", k * 20));
        gm.anfitrion(|h| { let p = h.como_any().unwrap().downcast_mut::<AnfitrionPrueba>().unwrap(); p.t = k as f64 / 60.0; });
        gm.dibujar3d(1.0 / 60.0);
    }
    let d = gm.dibujar3d(1.0 / 60.0);
    let est = d.tris.iter().find(|t| t.mat.starts_with("trails/laser")).expect("la estela");
    assert!(est.mat.ends_with("#suma") && est.v.len() >= 6 * 3, "{} {}", est.mat, est.v.len());
}

#[test]
fn halos_lua() {
    use jxgmod::prueba::AnfitrionPrueba;
    let mut gm = jxgmod::Gmod::nuevo(Box::new(AnfitrionPrueba::nuevo()));
    gm.correr(r#"
        jx_p = ents.Create("prop_physics") jx_p:SetModel("models/props_c17/oildrum001.mdl") jx_p:SetPos(Vector(0, 0, 0)) jx_p:Spawn()
        hook.Add("PreDrawHalos", "jx", function() halo.Add({ jx_p }, Color(255, 0, 0), 2, 2, 1) end)
    "#, "p", true).unwrap();
    let d = gm.dibujar3d(1.0 / 60.0);
    assert_eq!(d.halos.len(), 1, "el prop resaltado");
    assert!((d.halos[0].1[0] - 1.0).abs() < 1e-3 && d.halos[0].1[1] < 1e-3, "{:?}", d.halos[0].1);
}

#[test]
fn render_targets_lua() {
    use jxgmod::prueba::AnfitrionPrueba;
    let mut gm = jxgmod::Gmod::nuevo(Box::new(AnfitrionPrueba::nuevo()));
    gm.correr(r#"
        jx_rt = GetRenderTarget("jx_camara", 256, 128)
        jx_mat = CreateMaterial("jx_pantalla", "UnlitGeneric", {})
        jx_mat:SetTexture("$basetexture", jx_rt)
        render.PushRenderTarget(jx_rt)
        render.RenderView({ origin = Vector(0, 0, 100), angles = Angle(0, 90, 0), fov = 60 })
        render.PopRenderTarget()
        render.RenderView({ origin = Vector(0, 0, 0), angles = Angle(0, 0, 0), x = 10, y = 20, w = 200, h = 100 })
        jx_err = jx_rt:IsError()
    "#, "p", true).unwrap();
    let v = jxgmod::rt::vistas();
    assert_eq!(v.len(), 2, "{v:?}");
    assert_eq!(v[0].rt.as_deref(), Some("jx_camara"));
    assert!((v[0].fov - 60.0).abs() < 1e-6 && v[0].fwd.x.abs() > 0.99, "yaw 90 en Source = izquierda = x del juego: {:?}", v[0].fwd);
    assert_eq!(v[1].rect, Some([10.0, 20.0, 200.0, 100.0]));
    assert_eq!(jxgmod::rt::de_material("jx_pantalla").as_deref(), Some("jx_camara"));
    assert!(jxgmod::rt::lista().iter().any(|x| x.0 == "jx_camara" && x.1 == 256.0));
    let r = gm.correr("return tostring(jx_err)", "p", true).unwrap(); assert_eq!(r.first().map(|v| format!("{v:?}")).unwrap_or_default().contains("false"), true, "{r:?}");
}

#[test]
fn audio_y_http_sin_red() {
    use jxgmod::prueba::AnfitrionPrueba;
    let mut gm = jxgmod::Gmod::nuevo(Box::new(AnfitrionPrueba::nuevo()));
    gm.correr(r#"
        jx_r = {}
        sound.PlayURL("https://ejemplo.invalid/radio.mp3", "noplay", function(c, e, n) jx_r.url = (c == nil) and n or "canal" end)
        sound.PlayFile("sound/no_existe.mp3", "", function(c, e, n) jx_r.archivo = (c == nil) and n or "canal" end)
        http.Fetch("https://ejemplo.invalid/x", function() jx_r.f = "ok" end, function(err) jx_r.f = "mal:" .. tostring(err) end)
        jx_ok = HTTP({ url = "https://ejemplo.invalid", method = "POST", failed = function(e) jx_r.h = e end })
    "#, "p", true).unwrap();
    for _ in 0..3 { gm.paso(1.0 / 30.0, &[]); }
    let r = gm.correr("return tostring(jx_r.url) .. '|' .. tostring(jx_r.archivo) .. '|' .. tostring(jx_r.f) .. '|' .. tostring(jx_r.h)", "p", true).unwrap();
    let s = format!("{:?}", r);
    assert!(s.contains("BASS_ERROR_FILEOPEN|BASS_ERROR_FILEOPEN|mal:sin red|sin red"), "{s}");
}
