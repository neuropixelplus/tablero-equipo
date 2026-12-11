// Edición: todo se guarda en la compu al momento. app.js dibuja; este archivo escribe.
let REV = '', COD = '', ocupado = 0
const borrador = {}
function aviso(t, mal, deshace) {
  const e = $('#aviso'); e.textContent = t; if (deshace) { const b = E('button', 'desh', 'Deshacer'); b.onclick = () => { e.hidden = true; deshace() }; e.append(' ', b) }; e.className = mal ? 'mal' : ''; e.hidden = false
  clearTimeout(aviso.t); if (deshace) { const x = E('button', 'desh cerrar', 'Cerrar'); x.onclick = () => e.hidden = true; e.append(x) } else aviso.t = setTimeout(() => e.hidden = true, mal ? 7000 : 2200)
}
const ID = () => U.split('/')[2]
async function manda(ruta, cuerpo, ok = 'Guardado') {
  ocupado++
  try {
    const r = await fetch(`/api/${ID()}/${ruta}`, { method: 'POST', headers: { 'X-Tablero': '1' }, body: cuerpo })
    if (!r.ok) { aviso(await r.text(), true); return null }
    const j = await r.json()
    if (ok) aviso(ok)
    await recarga()
    return j
  } catch (e) { aviso('No se guardó: el servidor no responde. Revisa que esté encendido.', true); return null }
  finally { ocupado-- }
}
// Deshacer y rehacer: cada cambio guarda su contrario, calculado con el tablero de antes de mandarlo.
const PILA = { atras: [], adelante: [], de: '' }
function inverso(x) {
  const t = x.nodo && P.tramos.find(k => k.id == x.nodo), i = x.nodo && im(x.nodo)
  switch (x.tipo) {
    case 'refs': return t && { tipo: 'refs', nodo: t.id, refs: [...t.refs] }
    case 'tramo': return t && { tipo: 'tramo', nodo: t.id, campo: x.campo, antes: String(x.texto).trim(), texto: t[x.campo] }
    case 'estado': return i && { tipo: 'estado', nodo: i.id, valor: i.estado }
    case 'tprompt': return t && { tipo: 'tprompt', nodo: t.id, idioma: x.idioma, texto: tLlano(t, x.idioma) }
    case 'apagar': return i && { tipo: 'apagar', nodo: i.id, valor: !!i.apagada }
    case 'orden': return { tipo: 'orden', ids: P.imagenes.map(k => k.id) }
    case 'gen': return t?.gen && { tipo: 'gen', nodo: t.id, ...t.gen }
    case 'cortes': return { tipo: 'cortes', cortes: P.tramos.slice(1).map(k => k.t0) }
    case 'pos': return { tipo: 'pos', nodo: x.nodo, xy: P.pos?.[x.nodo] || [0, 0] }
    case 'prompt': return { tipo: 'prompt', idioma: x.idioma, bloque: x.bloque, antes: String(x.texto).trim().replace(/\r\n/g, '\n').replace(/\n\s*\n/g, '\n'), texto: x.antes }
    case 'eliminar': return { tipo: 'recuperar', nodo: x.nodo }
    case 'recuperar': return { tipo: 'eliminar', nodo: x.nodo }
  }
  return null
}
// El tablero cambia en pantalla al instante; el servidor (o la compu de René, en la web) confirma después y la recarga lo deja exacto.
function optimista(x) {
  const t = x.nodo && P.tramos.find(k => k.id == x.nodo), i = x.nodo && im(x.nodo)
  if (x.tipo == 'refs' && t) t.refs = [...x.refs]
  else if (x.tipo == 'estado' && i) i.estado = x.valor
  else if (x.tipo == 'apagar' && i) { if (x.valor) i.apagada = true; else delete i.apagada }
  else if (x.tipo == 'gen' && t) t.gen = { modelo: x.modelo, resolucion: x.resolucion }
  else if (x.tipo == 'tramo' && t) t[x.campo] = String(x.texto).trim()
  else if (x.tipo == 'pos') { P.pos ||= {}; P.pos[x.nodo] = x.xy; POSL[x.nodo] = { xy: x.xy, t: Date.now() }; return }   // el nodo ya quedó donde lo soltaste
  else return
  todo()
  if (!$('#panel').hidden && abierto && abierto != '*' && existe(abierto)) { const y = $('#panel').scrollTop; abre(abierto); $('#panel').scrollTop = y }
}
async function cambia(x, ok, desde) {
  if (PILA.de != ID()) Object.assign(PILA, { atras: [], adelante: [], de: ID() })
  const inv = inverso(x)
  try { optimista(x) } catch (e) { }
  const j = await manda('cambio', JSON.stringify(x), ok)
  if (j && inv) { (desde == 'atras' ? PILA.adelante : PILA.atras).push(inv); if (!desde) PILA.adelante = [] }
  pilaB(); return j
}
async function deshace(rehacer) {
  const L = rehacer ? PILA.adelante : PILA.atras; if (PILA.de != ID() || !L.length || ocupado) return
  const x = L.pop(); pilaB()
  if (!await cambia(x, rehacer ? 'Rehecho' : 'Deshecho', rehacer ? 'adelante' : 'atras')) pilaB()
}
function pilaB() { const a = $('#bdes'), b = $('#breh'); if (a) a.disabled = PILA.de != ID() || !PILA.atras.length; if (b) b.disabled = PILA.de != ID() || !PILA.adelante.length }
addEventListener('keydown', e => {
  if (!(e.ctrlKey || e.metaKey) || e.altKey || e.target.closest?.('input,textarea,select') || e.target.isContentEditable) return
  const k = e.key.toLowerCase()
  if (k == 'z' && !e.shiftKey) { e.preventDefault(); deshace(false) } else if (k == 'y' || k == 'z' && e.shiftKey) { e.preventDefault(); deshace(true) }
})
async function trae(id) {
  const r = await fetch(`/api/${id}/todo`); if (!r.ok) throw Error(await r.text())
  const j = await r.json(); REV = j.rev; P = j.proyecto; cam = j.cambios; cacheD = {}; cuenta()
  // En la web la compu confirma antes de subir el tablero: la posición recién soltada manda hasta que llegue (máx. 60 s).
  for (const [k, v] of Object.entries(POSL)) {
    if (String(P.pos?.[k]) == String(v.xy) || Date.now() - v.t > 60000) delete POSL[k]
    else { P.pos ||= {}; P.pos[k] = v.xy }
  }
}
const POSL = {}
const pend = id => cam.filter(c => c.estado == 'pendiente' && (!id || c.nodo == id))
function cuenta() { const n = pend().length; $('#bcam b').textContent = n; $('#bcam').classList.toggle('hay', n > 0) }
async function recarga() {
  const id = ID(); await trae(id); if (id != ID()) return
  todo()
  const a = abierto
  if (!$('#panel').hidden) { const y = $('#panel').scrollTop; a == '*' ? lista() : a && existe(a) ? abre(a) : cierra(); $('#panel').scrollTop = y }
  if (!$('#visor').hidden) zonas()
}
async function mira() {
  if (!P || ocupado || document.hidden || vids.some(v => !v.paused) || jugando || document.querySelector('.editor') || $('#lienzo').classList.contains('marca')) return
  try {
    const id = ID(), r = await (await fetch(`/api/${id}/rev`)).json()
    // Si el programa cambió, la ventana se recarga sola (nunca con texto a medio escribir).
    COD ||= r.cod
    if (r.cod != COD && !ocupado && $('#visor').hidden && !document.querySelector('.editor') && ![...document.querySelectorAll('textarea')].some(t => t.value.trim())) return location.reload()
    if (id == ID() && r.rev != REV && !ocupado && !document.querySelector('.editor')) {
      const foc = ['nota', 'pedido'].includes(document.activeElement?.id) && '#' + document.activeElement.id, t = foc && [$(foc).selectionStart, $(foc).selectionEnd]
      await recarga(); aviso('Tablero actualizado'); if (foc && $(foc)) { $(foc).focus(); $(foc).setSelectionRange(...t) }
    }
  } catch (e) { }
}
setInterval(mira, 4000)
// Al volver (por ejemplo desde Photoshop) se actualiza al momento.
addEventListener('visibilitychange', mira); addEventListener('focus', mira)

const TIPO = { nota: 'Nota', estado: 'Estado', orden: 'Orden', tramo: 'Texto del tramo', refs: 'Imágenes del tramo', prompt: 'Prompt', reemplazo: 'Imagen nueva', pedido: 'Pedido de imagen', eliminar: 'Imagen eliminada', agregada: 'Imagen agregada', cortes: 'Cortes', gen: 'Modelo del tramo' }
function donde(c) {
  if (c.tipo == 'prompt') return `Prompt en ${c.idioma == 'es' ? 'español' : 'inglés'}, bloque ${c.bloque + 1}`
  const i = c.nodo; if (c.tipo == 'cortes') return 'Línea de tiempo'; if (!i) return 'Todas las imágenes'
  if (im(i)) return `Imagen ${nu(i)}, ${im(i).nombre}`
  const t = P.tramos.find(x => x.id == i); if (t) return `Tramo ${i}, ${t.nombre}`
  const g = (P.quitadas || []).find(x => x.imagen.id == i); if (g) return 'Eliminada, ' + g.imagen.nombre
  const r = P.resultados.find(x => x.id == i); return r ? 'Resultado ' + r.nombre : '@Video 1'
}
function tarjCambio(c, corta) {
  const e = E('div', 'nota ' + c.estado, `<small>${corta ? '' : q(donde(c)) + ', '}${q(c.zona ? 'zona marcada' : TIPO[c.tipo].toLowerCase())}${c.segundo != null ? ', segundo ' + fs(c.segundo) : ''}${c.estado == 'hecho' ? ', hecho' : ''}${c.por ? ', de ' + q(c.por) : ''}${c.enviando ? ', enviando' : ''}</small><div class="t">${q(c.texto)}</div>${c.respuesta ? `<div class="resp"><b>Claude:</b> ${q(c.respuesta)}</div>` : ''}`)
  if (c.zona) { const b = E('button', '', 'Ver zona'); b.onclick = () => visor(U + c.src, donde(c), c.nodo); e.append(b) }
  if (['nota', 'pedido'].includes(c.tipo) && c.estado == 'pendiente') { const b = E('button', '', c.tipo == 'nota' ? 'Borrar nota' : 'Borrar pedido'); b.onclick = () => cambia({ tipo: 'borrar', id: c.id }, 'Borrado'); e.append(b) }
  if (!corta && c.nodo && existe(c.nodo)) { const b = E('button', '', 'Abrir'); b.onclick = () => abre(c.nodo); e.prepend(b); b.className = 'ir' }
  return e
}
function lista() {
  foco(null); abierto = '*'
  const p = $('#panel'); p.hidden = false; document.body.classList.add('conpanel')
  p.innerHTML = `<h2><span>Cambios para Claude</span><button class="x">Cerrar</button></h2>`
  const a = pend(), h = cam.filter(c => c.estado == 'hecho')
  if (!a.length) p.append(E('p', '', 'No hay cambios pendientes. Toca una imagen o un tramo para dejar uno.'))
  a.slice().reverse().forEach(c => p.append(tarjCambio(c)))
  const G = P.quitadas || []
  if (G.length) p.append(E('h3', '', 'Referencias eliminadas'))
  G.slice().reverse().forEach(g => { const e = E('div', 'elimd', `<img src="${U + g.imagen.archivo}" alt=""><span>${q(g.imagen.nombre)}</span>`), b = E('button', '', 'Recuperar'); b.onclick = () => cambia({ tipo: 'recuperar', nodo: g.imagen.id }, 'Referencia recuperada'); e.append(b); p.append(e) })
  if (h.length) { p.append(E('h3', '', 'Hechos')); h.slice().reverse().forEach(c => p.append(tarjCambio(c))) }
  p.querySelector('.x').onclick = cierra
}
$('#bcam').onclick = lista
$('#bpdf').onclick = async () => {
  const w = open('', '_blank'); aviso('Creando el PDF')
  const j = await manda('pdf', null, 'PDF listo'); if (j && w) w.location = j.url; else w?.close()
}
// ---------- reemplazar
async function sube(id, f) { if (f) await manda(`imagen/${id}?nombre=${encodeURIComponent(f.name)}`, f, `Imagen ${nu(id)} reemplazada`) }
const blanco = e => e.target.closest?.('.ref,#panel[data-img]'), idB = n => n.id == 'panel' ? n.dataset.img : n.dataset.id
addEventListener('dragover', e => { if (!e.dataTransfer?.types.includes('Files')) return; e.preventDefault(); document.querySelectorAll('.suelta').forEach(x => x.classList.remove('suelta')); blanco(e)?.classList.add('suelta') })
addEventListener('drop', e => {
  if (!e.dataTransfer?.files.length) return
  e.preventDefault(); document.querySelectorAll('.suelta').forEach(x => x.classList.remove('suelta'))
  const f0 = e.dataTransfer.files[0]; if (f0.type.startsWith('video/')) return subeVideo(f0)
  const n = blanco(e); n ? sube(idB(n), f0) : agrega([...e.dataTransfer.files], e)
})
// ---------- agregar: soltar fuera de una tarjeta, pegar con Ctrl+V o el botón
async function agrega(fs, e) {
  fs = fs.filter(f => f.type.startsWith('image/')); if (!fs.length) return aviso('Eso no es una imagen.', true)
  const tab = ID(), t = e && tramoEn(e)?.dataset.id, p = e && document.body.dataset.v == 'mesa' && e.target.closest?.('#mesa') && punto(e)
  aviso('Agregando imagen')
  for (const [k, f] of fs.entries()) {
    const j = await manda(`imagen?nombre=${encodeURIComponent(f.name || 'pegada.png')}`, f, ''); if (!j || ID() != tab) return
    if (t) await cambia({ tipo: 'refs', nodo: t, refs: [...P.tramos.find(x => x.id == t).refs, j.id] }, '')
    else if (p) { const r = RX[j.id]; await cambia({ tipo: 'pos', nodo: j.id, xy: [p[0] - r.offsetLeft - r.offsetWidth / 2 + k * 60, p[1] - r.offsetTop - r.offsetHeight / 2 + k * 60] }, '') }
    if (k == fs.length - 1) aviso(`Imagen ${nu(j.id)} agregada${t ? ' y conectada a ' + t : ''}`, false, fs.length > 1 ? null : () => { if (ID() == tab) cambia({ tipo: 'eliminar', nodo: j.id }, 'Deshecho') })
  }
}
addEventListener('paste', e => {
  const fs = [...e.clipboardData?.files || []].filter(f => f.type.startsWith('image/')); if (!fs.length || !P) return
  e.preventDefault(); agrega(fs)
})
$('#bimg').onchange = e => { agrega([...e.target.files], sitio); sitio = null; e.target.value = '' }
// ---------- reordenar: arrastra el número (compu) o elige el número en el panel
function mueve(id, n) { const ids = P.imagenes.map(x => x.id).filter(i => i != id); ids.splice(n - 1, 0, id); return cambia({ tipo: 'orden', ids }, 'Orden cambiado') }
document.addEventListener('pointerdown', e => {
  const n = e.target.closest('.ref .num'); if (!n || e.button) return
  e.stopPropagation(); e.preventDefault()
  const r = n.closest('.ref'), id = r.dataset.id, cont = r.parentElement, x0 = e.clientX, y0 = e.clientY
  const z = cont.id == 'mundo' ? X.z : 1
  let mov = false, dest = null
  const mv = v => {
    if (!mov && Math.hypot(v.clientX - x0, v.clientY - y0) < 6) return
    mov = arr = true; r.classList.add('vuela'); r.style.transform = `translate(${(v.clientX - x0) / z}px,${(v.clientY - y0) / z}px)`
    r.style.pointerEvents = 'none'
    document.querySelectorAll('.destino').forEach(k => k.classList.remove('destino'))
    dest = document.elementsFromPoint(v.clientX, v.clientY).map(k => k.closest('.ref')).find(k => k && k != r); dest?.classList.add('destino')
  }
  const fin = v => {
    removeEventListener('pointermove', mv); removeEventListener('pointerup', fin); removeEventListener('pointercancel', fin)
    r.classList.remove('vuela'); r.style.transform = r.style.pointerEvents = ''
    document.querySelectorAll('.destino').forEach(k => k.classList.remove('destino'))
    if (!mov) return abre(id)
    const tapa = c => { c.stopPropagation(); c.preventDefault() }
    addEventListener('click', tapa, { capture: true, once: true }); setTimeout(() => removeEventListener('click', tapa, true), 50)
    if (v.type == 'pointerup' && dest) mueve(id, nu(dest.dataset.id))
  }
  addEventListener('pointermove', mv); addEventListener('pointerup', fin); addEventListener('pointercancel', fin)
}, true)
// ---------- editar texto
function editor(caja, texto, guarda) {
  if (caja.querySelector('.editor')) return
  const antes = caja.innerHTML
  caja.innerHTML = ''
  const d = E('div', 'editor'), t = E('textarea'), f = E('div', 'fila'), a = E('button', 'lap', 'Guardar texto'), c = E('button', '', 'Cancelar')
  t.value = texto; f.append(a, c); d.append(t, f); caja.append(d)
  t.style.height = Math.max(110, t.scrollHeight + 6) + 'px'; t.focus()
  const fuera = () => { caja.innerHTML = antes; enlaza(caja) }
  c.onclick = e => { e.stopPropagation(); fuera() }
  a.onclick = async e => {
    e.stopPropagation(); if (t.value.trim() == texto.trim()) return fuera()
    a.disabled = true; d.classList.remove('editor')
    if (!await guarda(t.value)) { d.classList.add('editor'); a.disabled = false }
  }
}
const planos = l => llano(P.prompt[l]).split(/\n\s*\n/).filter(b => b.trim())
function editaBloque(caja) { const l = caja.dataset.l, k = +caja.dataset.k, t = planos(l)[k]; editor(caja, t, v => cambia({ tipo: 'prompt', idioma: l, bloque: k, antes: t, texto: v })) }
function editaTramo(caja) { const t = P.tramos.find(x => x.id == caja.dataset.t), k = caja.dataset.c; editor(caja, t[k], v => cambia({ tipo: 'tramo', nodo: t.id, campo: k, antes: t[k], texto: v })) }
function enlaza(raiz) {
  const s = raiz.matches('.bl,.ed') ? [raiz] : raiz.querySelectorAll('.bl,.ed')
  s.forEach(c => { const b = c.querySelector('.lapiz'); if (b) b.onclick = e => { e.stopPropagation(); c.matches('.bl') ? editaBloque(c) : editaTramo(c) } })
}

// ---------- mover nodos y cables
async function subeToma(tid, base, f) { if (!f) return; aviso(`Armando la versión nueva con la toma de ${tid}`); const j = await manda(`toma/${encodeURIComponent(tid)}?base=${encodeURIComponent(base)}&nombre=${encodeURIComponent(f.name)}`, f, `Toma de ${tid} reemplazada: versión nueva`); if (j?.id) { verId = j.id; todo() } }
async function subeVideo(f) { if (!f) return; aviso('Subiendo el video'); await manda(`video?nombre=${encodeURIComponent(f.name)}`, f, 'Video guardado como versión nueva') }
const punto = e => { const r = $('#mesa').getBoundingClientRect(); return [(e.clientX - r.left - X.x) / X.z, (e.clientY - r.top - X.y) / X.z] }
async function refs(tid, lista, msg) {
  const t = P.tramos.find(x => x.id == tid), antes = [...t.refs], tab = ID()
  if (await cambia({ tipo: 'refs', nodo: tid, refs: lista }, '')) aviso(msg, false, () => { if (ID() == tab) cambia({ tipo: 'refs', nodo: tid, refs: antes }, 'Deshecho') })
}
function arrastra(e, mv, fin) {
  e.stopPropagation(); arr = false; ocupado++
  const x0 = e.clientX, y0 = e.clientY
  const a = v => { if (v.pointerId != e.pointerId) return; if (!arr && Math.hypot(v.clientX - x0, v.clientY - y0) < 6) return; arr = true; mv(v, (v.clientX - x0) / X.z, (v.clientY - y0) / X.z) }
  const b = v => { if (v.pointerId != e.pointerId) return; removeEventListener('pointermove', a); removeEventListener('pointerup', b); removeEventListener('pointercancel', b); ocupado--; fin(v, arr && v.type == 'pointerup') }
  addEventListener('pointermove', a); addEventListener('pointerup', b); addEventListener('pointercancel', b)
}
const tramoEn = v => document.elementsFromPoint(v.clientX, v.clientY).map(k => k.closest('.tr')).find(Boolean)
function cable(e, rid, desde) {
  const svg = $('#cables'), l = document.createElementNS('http://www.w3.org/2000/svg', 'path'); l.setAttribute('class', 'nuevo'); svg.append(l)
  const viejo = desde && svg.querySelector(`path[data-r="${rid}"][data-t="${desde}"]`)
  const limpia = () => document.querySelectorAll('.destino').forEach(k => k.classList.remove('destino'))
  arrastra(e, v => { limpia(); if (viejo) viejo.style.opacity = 0; l.setAttribute('d', curva(...boca(RX[rid]), ...punto(v))); tramoEn(v)?.classList.add('destino') },
    async (v, ok) => {
      limpia(); l.remove(); if (viejo) viejo.style.opacity = ''
      if (!ok) { if (!arr) abre(rid); return }
      const d = tramoEn(v)?.dataset.id, tr = i => P.tramos.find(t => t.id == i)
      if (d == desde) return
      if (d && tr(d).refs.includes(rid)) return aviso(`La imagen ${nu(rid)} ya está en ${d}`)
      if (d) return refs(d, [...tr(d).refs, rid], `Imagen ${nu(rid)} conectada a ${d}`)
      if (desde) return refs(desde, tr(desde).refs.filter(k => k != rid), `Imagen ${nu(rid)} desconectada de ${desde}`)
    })
}
document.addEventListener('pointerdown', e => {
  if (e.button || !e.target.closest('#mundo')) return
  const p = e.target.closest('.puerto'), k = e.target.closest('.tr .pt'), n = e.target.closest('.nd')
  if (p) return cable(e, p.closest('.ref').dataset.id)
  if (k) return cable(e, k.dataset.r, k.closest('.tr').dataset.id)
  if (!n || e.pointerType == 'touch' || e.target.closest('button,.num')) return
  const id = n.dataset.id, l = n.offsetLeft, t = n.offsetTop, o = P.pos?.[id] || [0, 0]
  let dx = 0, dy = 0
  arrastra(e, (v, x, y) => { dx = x; dy = y; n.style.left = l + x + 'px'; n.style.top = t + y + 'px'; n.classList.add('vuela'); cables() },
    async (v, ok) => {
      n.classList.remove('vuela')
      if (ok) { if (await cambia({ tipo: 'pos', nodo: id, xy: [Math.round(o[0] + dx), Math.round(o[1] + dy), ...o.slice(2)] }, '')) return }
      if (dx || dy) { n.style.left = l + 'px'; n.style.top = t + 'px'; cables() }
    })
}, true)
$('#ordena').onclick = async () => { if (await cambia({ tipo: 'ordenar' }, 'Nodos en su lugar')) encaja() }
// ---------- montaje
let PM = [], VM = [], jugando = false, gM = 0, kM = 0, TM = 0, firmaM = ''
const durM = p => Math.max(.1, Math.min(p.hasta, p.videos.find(v => v.id == p.video).dur) - p.desde)
const iniM = k => PM.slice(0, k).reduce((a, p) => a + durM(p), 0), totM = () => iniM(PM.length)
async function montaje() {
  const s = $('#montaje'); $('[data-v=montaje]').hidden = !P.montaje
  if (!P.montaje) { paraM(); PM = []; VM = []; firmaM = ''; s.innerHTML = ''; return }
  const id = ID(); let L
  try { const r = await fetch(`/api/${id}/partes`); if (!r.ok) throw 0; L = await r.json() } catch (e) { return }
  if (id != ID()) return
  const f = id + JSON.stringify(L); if (f == firmaM) return
  firmaM = f; paraM(); PM = L; TM = Math.min(TM, totM())
  s.innerHTML = `<div class="cine"></div><div class="mandoM"><button id="pm">Reproducir</button><output id="tm"></output><i></i><span>${fs(Math.round(totM() * 100) / 100)} s en total</span></div><div class="pista"></div>`
  VM = PM.map(p => { const v = E('video'); v.src = p.videos.find(x => x.id == p.video).archivo; v.preload = 'auto'; v.playsInline = true; v.onloadedmetadata = () => { if (!jugando) irM(TM) }; s.querySelector('.cine').append(v); return v })
  const pi = s.querySelector('.pista')
  PM.forEach((p, k) => {
    const e = E('div', 'parte', `<div class="barraM"><u></u></div><b>${q(p.titulo)}</b><small>${fs(iniM(k))} a ${fs(iniM(k) + durM(p))} s</small><select aria-label="Versión de video">${p.videos.map(v => `<option value="${q(v.id)}" ${v.id == p.video ? 'selected' : ''}>${q(v.nombre)}</option>`).join('')}</select><button>Abrir parte</button>`)
    e.style.flexGrow = durM(p)
    e.querySelector('.barraM').onpointerdown = v => { const r = v.currentTarget.getBoundingClientRect(); irM(iniM(k) + (v.clientX - r.left) / r.width * durM(p)) }
    e.querySelector('select').onchange = v => cambia({ tipo: 'montaje', parte: k, video: v.target.value }, 'Versión elegida')
    e.querySelector('button').onclick = () => { $('#cual').value = p.tablero; document.body.dataset.v = 'mesa'; carga(p.tablero) }
    pi.append(e)
  })
  $('#pm').onclick = () => jugando ? irM(TM) : juega()
  irM(TM)
}
function ponM() {
  $('#tm').value = TM.toFixed(2).replace('.', ',')
  document.querySelectorAll('#montaje u').forEach((u, k) => u.style.width = Math.min(1, Math.max(0, (TM - iniM(k)) / durM(PM[k]))) * 100 + '%')
  VM.forEach((v, k) => v.classList.toggle('on', k == kM))
}
function paraM() { jugando = false; gM++; VM.forEach(v => v.pause()); if ($('#pm')) $('#pm').textContent = 'Reproducir' }
function irM(t) {
  paraM(); TM = Math.min(Math.max(0, t), totM()); kM = 0
  while (kM < PM.length - 1 && TM >= iniM(kM + 1) - .001) kM++
  VM.forEach((v, k) => { if (v.readyState) v.currentTime = k == kM ? PM[k].desde + Math.min(TM - iniM(k), durM(PM[k]) - .04) : PM[k].desde })
  ponM()
}
async function juega() {
  if (TM >= totM() - .1) irM(0)
  vids.forEach(w => w.pause()); jugando = true; const g = ++gM; $('#pm').textContent = 'Pausa'
  const falla = () => { if (g == gM) { paraM(); aviso('No se pudo reproducir ese video', true) } }
  VM[kM].play().catch(falla)
  const paso = () => {
    if (g != gM) return
    const p = PM[kM], v = VM[kM], d = durM(p)
    TM = iniM(kM) + Math.min(d, Math.max(0, v.currentTime - p.desde))
    if (v.ended || v.currentTime >= p.desde + d - .012) {
      v.pause()
      if (kM == PM.length - 1) { TM = totM(); ponM(); return paraM() }
      kM++; VM[kM].play().catch(falla)
    }
    ponM(); setTimeout(paso, 15)
  }
  setTimeout(paso, 15)
}
// ---------- eliminar una referencia: pide un segundo toque y se puede deshacer
async function elimina(id, b) {
  if (!b.classList.contains('seguro')) { b.classList.add('seguro'); b.textContent = 'Toca otra vez para eliminar'; setTimeout(() => { if (b.isConnected) { b.classList.remove('seguro'); b.textContent = 'Eliminar referencia' } }, 4000); return }
  const n = im(id).nombre, tab = ID()
  if (await cambia({ tipo: 'eliminar', nodo: id }, '')) aviso(n + ' eliminada', false, () => { if (ID() == tab) cambia({ tipo: 'recuperar', nodo: id }, 'Referencia recuperada') })
}

// ---------- temas (los tres son grises neutros, para no engañar al ojo con el color)
function tema(v) { document.documentElement.dataset.tema = v; try { localStorage.tema = v } catch (e) { } document.querySelectorAll('#temas button').forEach(b => b.setAttribute('aria-pressed', b.dataset.tema == v)) }
document.querySelectorAll('#temas button').forEach(b => b.onclick = () => tema(b.dataset.tema)); tema(document.documentElement.dataset.tema || 'noche')

dispatchEvent(new Event('tablero'))
