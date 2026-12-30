import { Visor, lista } from './visor.js'; import { $, $$, mandos, icono, esc } from './sitio.js'
const RA = 'skills/animacion-vfx-roblox/animaciones/', url = (...p) => p.join('').split('/').map(encodeURIComponent).join('/')
const FAM = [['', 'Todas'], ['esperas', 'Esperas'], ['golpes', 'Golpes'], ['juego', 'Cuerpo de un juego'], ['semis', 'Semiultis'], ['ultis', 'Ultis'], ['nuevos', 'Combos nuevos']], NUE = ['veloz', 'boxeo', 'tranquilo', 'tridente']
const { clips, grupos } = await lista(), v = new Visor($('#visor')), est = $('#estante'), bus = $('#busca'), fil = $('.filtros'); let fam = '', act = null
const nom = e => e.t || (e.f == 'esperas' ? e.n[0] + e.n.slice(1).toLowerCase() : NUE.includes(e.f) && /^[bl]\d$/.test(e.n) ? e.s + ' ' + e.n[1] : e.s), fa = e => NUE.includes(e.f) ? 'nuevos' : e.f, gr = e => e.f + '|' + e.g, sin = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const ord = clips.map(e => ({ ...e, _: sin([nom(e), e.n, e.s, e.g, FAM.find(f => f[0] == fa(e))[1]].join(' ')) })), O = ['esperas', 'golpes', 'juego', 'semis', 'ultis', ...NUE], GO = Object.keys(grupos); ord.sort((a, b) => O.indexOf(a.f) - O.indexOf(b.f) || GO.indexOf(gr(a)) - GO.indexOf(gr(b)))
fil.innerHTML = FAM.map(([k, t]) => `<button type="button" data-f="${k}" aria-pressed="${k == ''}">${t} ${k ? ord.filter(e => fa(e) == k).length : ord.length}</button>`).join('')
function pinta() {
  const q = sin(bus.value.trim()).split(/\s+/).filter(Boolean), L = ord.filter(e => (!fam || fa(e) == fam) && q.every(w => e._.includes(w))); let g = '', h = ''
  for (const e of L) { if (gr(e) != g) { g = gr(e); const G = grupos[g] || {}; h += `<h2>${esc(G.t || e.g)}</h2>${G.nota ? `<p class="nota">${G.nota}</p>` : ''}` } h += `<button type="button" class="clip" data-id="${e.id}"${act == e.id ? ' aria-current="true"' : ''}>${esc(nom(e))}<span${e.f == 'esperas' || e.t ? ' class="d"' : ''}>${esc(e.f == 'esperas' || e.t ? e.s : e.n)}</span><em>${(e.N / e.fps).toFixed(1).replace('.', ',')} s</em></button>` }
  est.innerHTML = h || `<p class="nada">Nada con «${esc(bus.value)}». Probá con «patada», «correr», «boxeo» o «salto».</p>`; $('#cuantas').textContent = `${L.length} ${L.length == 1 ? 'animación' : 'animaciones'}`
}
async function abre(id, ir) {
  const e = ord.find(c => c.id == id) || ord.find(c => c.id == 'veloz-b1'); act = e.id; for (const b of $$('.clip[aria-current]')) b.removeAttribute('aria-current'); const b = $(`.clip[data-id="${e.id}"]`); b?.setAttribute('aria-current', 'true'); if (ir) b?.scrollIntoView({ block: 'center' })
  const G = grupos[gr(e)] || {}, S = grupos[e.f + '|' + e.n] || G, dos = e.f == 'semis' || e.f == 'ultis', arch = dos ? [['A', 'El que pega'], ['R', 'El que recibe']].map(([k, t]) => [`${e.n}_${k}`, t]) : [[e.n, 'Bajar .rbxm']]
  $('#ficha').innerHTML = `<h1>${esc(nom(e))}</h1><p>${esc(e.t || e.f == 'esperas' ? e.s : (G.t || e.g) + ' · ' + e.n)}</p><div class="fila">${arch.map(([n, t]) => `<a class="b" download href="${url(RA, 'clips/', e.f, '/', n, '.rbxm')}">${icono('baja')}${t}</a>`).join('')}${S.guion ? `<a class="b suave" href="archivos.html#${S.guion}">Guion</a>` : ''}${S.tira ? `<a class="b suave" href="archivos.html#${S.tira}">Tira</a>` : ''}</div>`
  document.title = nom(e) + ' · Animaciones R6'; try { await v.carga(e.id) } catch { $('#ficha').insertAdjacentHTML('afterbegin', '<p>No se pudo bajar esta animación. Revisá la conexión y tocala de nuevo.</p>') }
}
est.addEventListener('click', e => { const b = e.target.closest('.clip'); if (b) { history.replaceState(null, '', '#' + b.dataset.id); if (!matchMedia('(prefers-reduced-motion: reduce)').matches) v.anda = true; abre(b.dataset.id); M?.estado() } })
fil.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; fam = b.dataset.f; for (const x of $$('button', fil)) x.setAttribute('aria-pressed', x == b); pinta() }); bus.addEventListener('input', pinta); addEventListener('hashchange', () => { const h = location.hash.slice(1); if (ord.some(e => e.id == h)) abre(h, true) })
let M; if (v.roto) { $('#visor').outerHTML = '<p class="roto">Tu navegador no tiene WebGL2, así que el visor no anda acá. Abajo podés bajar los clips y ver las tiras igual.</p>'; $('#mandos').remove() } else M = mandos(v, $('#mandos'))
pinta(); abre(location.hash.slice(1) || 'veloz-b1', !!location.hash)
