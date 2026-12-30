import { Visor } from './visor.js'; import { $, icono, quieto } from './sitio.js'
const c = $('.portada canvas'), b = $('.portada .pausa'), v = new Visor(c, { yaw: 2.2, inc: .1, dist: 12.5, alto: 1.6, gira: .1, corre: a => a > 1.25 ? [.36, -.02] : [0, .34] })
if (v.roto) { c.remove(); b.remove(); $('.portada').style.background = '#0E131F url(imagenes/demo.webp) center/cover' } else {
  const L = [['veloz-b1', 'azul', 0], ['boxeo-b2', 'brasa', 0], ['tranquilo-b3', 'jade', 0], ['tridente-3-torbellino', 'brasa', 0], ['golpes-g-hacha', 'azul', 0], ['esperas-karate', 'azul', 1]]; let i = 0
  const pon = async () => { const [id, color, aura] = L[i]; v.pon({ color, aura }); await v.carga(id) }
  v.avisos.push(q => { if (q == 'vuelta') { i = (i + 1) % L.length; pon() } }); const e = () => { b.innerHTML = icono(v.anda ? 'pausa' : 'play'); b.setAttribute('aria-label', v.anda ? 'Pausar la animación' : 'Reproducir la animación') }
  b.onclick = () => { v.anda = !v.anda; v.gira(); e() }; if (quieto) v.anda = false; e(); pon().then(() => { if (quieto && v.G[0]) setTimeout(() => v.va(v.G[0].t + .05), 600) })
}
