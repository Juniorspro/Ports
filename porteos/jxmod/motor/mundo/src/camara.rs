//! La «cámara viva»: el estilo de movimiento de cámara en mano, procedural, que se usa en todo el juego (caminar,
//! cinemáticas, sustos, golpes). En vez de una cámara rígida (robótica), le suma tres capas, como una cámara de verdad
//! sostenida por una persona:
//!
//!  1. **Respiración**: un vaivén lento y suave del ojo y del cabeceo, siempre, aunque estés quieto.
//!  2. **Mano**: una deriva orgánica del yaw, el pitch y el roll —suma de senos de frecuencias que no cuadran, como un
//!     ruido de Perlin— que nunca se repite y no se siente mecánica.
//!  3. **Golpe**: un sacudón que decae, que se dispara con un evento (el susto del robot, la caída, el portazo, un
//!     impacto); tiembla fuerte y se calma.
//!
//! Y para los movimientos guionados (una cámara que gira en una cinemática) está `curva`: una interpolación con una
//! aceleración suave y un pasarse un poco al final (overshoot), que fue lo que hizo que el giro al cruzar la puerta se
//! sintiera natural y no robótico.
use crate::juego::w;
use crate::malla::V3;

/// una suma de senos de frecuencias incomensurables (≈ ruido de Perlin 1D, en −1..1): la base de la «mano»
fn ruido(t: f32, semilla: f32) -> f32 {
    0.52 * (t * 0.91 + semilla).sin() + 0.30 * (t * 2.27 + semilla * 1.7).sin() + 0.18 * (t * 5.13 + semilla * 3.3).sin()
}

/// la aceleración suave con un pasarse al final (overshoot): para los giros de cámara de las cinemáticas. 0→1, pero se
/// pasa un poquito antes de asentarse (como una cabeza que gira y rebota)
pub fn curva(u: f32) -> f32 {
    let u = u.clamp(0.0, 1.0);
    let s = u * u * u * (u * (6.0 * u - 15.0) + 10.0);     // smootherstep
    s + 0.06 * (u * std::f32::consts::PI).sin() * u         // el rebote
}

/// la cámara viva, sin los golpes (esos los pone el juego, que tiene el estado): devuelve el corrimiento del ojo (metros)
/// y los grados de más de yaw, pitch y roll.
///   nivel: cuánta cámara en mano (0 nada, 1 normal; en diálogos conviene menos)
///   vel:   la velocidad al caminar (m/s), para el bamboleo del paso
///   paso:  la fase del balanceo del paso (la misma que mueve los pasos y la mano)
pub fn viva(t: f32, nivel: f32, vel: f32, paso: f32) -> (V3, f32, f32, f32) {
    if nivel <= 0.0 { return ([0.0; 3], 0.0, 0.0, 0.0); }
    // 1) respiración: lenta, suave
    let resp = (t * 1.05).sin();
    let mut dz = nivel * 0.005 * resp;
    let mut dpitch = nivel * 0.14 * resp;
    // 2) mano: deriva orgánica
    let dyaw = nivel * 0.32 * ruido(t, 0.0);
    dpitch += nivel * 0.28 * ruido(t, 5.3);
    let mut droll = nivel * 0.5 * ruido(t, 11.1);
    let mut dx = nivel * 0.004 * ruido(t, 17.0);
    let dy = nivel * 0.004 * ruido(t, 23.0);
    // 3) bamboleo del paso: al caminar, el roll y el yaw se mecen con el balanceo, más cuanto más rápido
    let amp = (vel / 4.0).min(1.3);
    droll += amp * 0.85 * paso.sin();
    let dyaw = dyaw + amp * 0.45 * (paso * 0.5).cos();
    dz += amp * 0.01 * (paso).cos().abs();
    dx += amp * 0.006 * paso.sin();
    (w(dx, dy, dz), dyaw, dpitch, droll)
}

/// un golpe de cámara que decae: desde que empezó (e segundos), con una fuerza y una frecuencia (Hz). Devuelve los grados
/// de más de yaw, pitch y roll, y el corrimiento vertical del ojo. Un susto fuerte: fuerza ~1, hz ~7; un pasito: 0.3, 5.
pub fn golpe(e: f32, fuerza: f32, hz: f32) -> (f32, f32, f32, f32) {
    if e < 0.0 || fuerza <= 0.0 { return (0.0, 0.0, 0.0, 0.0); }
    let dur = 0.35 + fuerza * 0.9;
    if e > dur { return (0.0, 0.0, 0.0, 0.0); }
    let env = (1.0 - e / dur).powi(2) * fuerza;             // la envolvente que decae
    let w0 = e * hz * std::f32::consts::TAU;
    let dyaw = env * 1.5 * (w0).sin();
    let dpitch = env * 1.9 * (w0 * 1.3 + 1.1).sin();
    let droll = env * 2.4 * (w0 * 0.8 + 2.2).sin();
    let dz = -env * 0.04 * (w0 * 1.1).sin();
    (dyaw, dpitch, droll, dz)
}
