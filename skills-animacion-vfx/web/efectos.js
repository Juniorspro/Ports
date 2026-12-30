import { Visor, CAPAS } from './visor.js'; import { $, $$, mandos, quieto } from './sitio.js'
const v = new Visor($('#golpe'), { dist: 12.5, alto: 1.02, yaw: 2.5 }), MS = 1350
if (!v.roto) {
  const M = mandos(v, $('#mandos'), { vel: .25, aura: false }), P = $('.pistas'); $('[data-ef]').remove()
  P.innerHTML = CAPAS.map(([k, t, a, b]) => `<label class="capa"><input type="checkbox" checked data-c="${k}">${t}<span class="pista"><i style="left:${a / MS * 100}%;width:${(b - a) / MS * 100}%"></i></span></label>`).join('') + '<div class="aguja"></div>'; $('.escalas div:last-child').innerHTML = [0, 250, 500, 750, 1000, 1250].map(m => `<s style="left:${m / MS * 100}%"${m % 500 ? ' class="m"' : ''}>${m}${m ? '' : ' ms'}</s>`).join('')
  P.style.setProperty('--paso', 250 / MS * 100 + '%'); const ag = $('.aguja'); v.avisos.push(q => { if (q == 'cuadro' && v.G?.[0]) { const u = (v.t - v.G[0].t) * 1000, k = Math.max(0, Math.min(1, u / MS)); ag.style.transform = `translateX(${k * (P.clientWidth - 162)}px)`; ag.style.opacity = u < 0 || u > MS ? .25 : 1 } })
  const pon = () => { for (const i of $$('.pistas input')) v.capas[i.dataset.c] = i.checked; v.capas.tajo = v.capas.masa; if (!v.anda) v.pinta() }; P.addEventListener('change', pon)
  $('#fuerza').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; for (const x of $$('#fuerza button')) x.setAttribute('aria-pressed', x == b); v.fuerza = +b.dataset.z; if (!v.anda) v.pinta() })
  $('#todas').onclick = () => { const L = $$('.pistas input'), t = L.every(i => i.checked); for (const i of L) i.checked = !t; pon() }
  v.carga('golpes-g-cruz').then(() => { v.fin = v.G[0].t + 1.45; for (const f of v.avisos) f('clip', v.clip); if (quieto) setTimeout(() => v.va(v.G[0].t + .05), 500) })
  const a = new Visor($('#aura'), { dist: 15, alto: 1.05, inc: .1, yaw: 2.7, gira: .15 }); a.aura = 1; mandos(a, $('#mandos-aura')); a.pon({ aura: 1, color: 'brasa' }); a.carga('esperas-bestia')
}
// hojas: cada tarjeta pasa sus ocho dibujos
const T = $$('[data-hoja]'), im = {}, trae = n => im[n] ??= new Promise((r, f) => { const i = new Image; i.onload = () => r(i); i.onerror = f; i.src = `web/hojas/${n}.webp` }); let color = 'azul'
const vis = new Set, io = new IntersectionObserver(L => { for (const e of L) e.isIntersecting ? vis.add(e.target) : vis.delete(e.target) }); for (const t of T) io.observe(t)
async function dibuja(t, q) { const n = t.dataset.hoja, k = +t.dataset.n, al = n.startsWith('llama'), c = $('canvas', t), i = q % k, h = `${color}_${n}_${(al ? i >> 1 : i >> 2) + 1}`; const m = await trae(h).catch(() => null); if (!m) return; const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); al ? g.drawImage(m, (i % 2) * 256, 0, 256, 512, 0, 0, c.width, c.height) : g.drawImage(m, (i % 4 % 2) * 256, (i % 4 >> 1) * 256, 256, 256, 0, 0, c.width, c.height) }
let q = 0; const paso = () => { for (const t of vis) dibuja(t, q); q++ }; const enlaces = () => { for (const t of T) $('.bajas', t).innerHTML = Array.from({ length: +t.dataset.h }, (_, i) => { const n = `${color}_${t.dataset.hoja}_${i + 1}`; return `<a download href="skills/animacion-vfx-roblox/hojas/${n}.png">PNG ${i + 1}</a>` }).join('') }; enlaces()
if (quieto) { q = 2; setTimeout(() => T.forEach(t => dibuja(t, 2)), 300) } else setInterval(() => { if (!document.hidden) paso() }, 110)
$('#colores').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; color = b.dataset.col; for (const x of $$('#colores button')) x.setAttribute('aria-pressed', x == b); enlaces(); if (quieto) T.forEach(t => dibuja(t, 2)) })
