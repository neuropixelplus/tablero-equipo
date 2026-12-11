const $ = s => document.querySelector(s)
const E = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e }
const q = s => String(s ?? '').replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]))
const fs = s => (Math.round(s * 100) / 100).toString().replace('.', ',')
let P, U, cam = [], X = { z: 1, x: 0, y: 0 }, sel = null, vids = [], T = 0, abierto = null, sonido = 'video1', idioma = 'es'
const im = id => P.imagenes.find(x => x.id == id), nu = id => P.imagenes.findIndex(x => x.id == id) + 1
const oj = x => x.estado == 'revisar' ? 'ojo' : x.estado == 'quitar' ? 'quitar' : ''
const existe = id => im(id) || P.tramos.some(x => x.id == id) || P.resultados.some(x => x.id == id) || P.base.id == id
const usa = id => P.tramos.filter(t => t.refs.includes(id)).map(t => t.id)
const llano = t => t.replace(/\{\{([\w-]+)\}\}/g, (m, i) => '@Image ' + nu(i))
const mini = t => `<div class="mini">${t.refs.map(i => `<button class="${oj(im(i))}" data-id="${i}" aria-label="Imagen ${nu(i)}, ${q(im(i).nombre)}"><img src="${U + im(i).archivo}" alt=""><b>${nu(i)}</b></button>`).join('')}</div>`

const am = t => t.cambiado ? `<mark>${q(t.desc)}</mark>` : q(t.desc)
function estadoRef(x) {
  const n = /^igual/i.test(x.cambio) ? q(x.cambio) : `<mark>${q(x.cambio)}</mark>`
  return `${n}<br>${x.estado == 'listo' ? 'Lista' : x.estado == 'quitar' ? 'Quitar' : 'Por revisar'}, ${x.w} × ${x.h}<br>Se usa en ${usa(x.id).join(', ') || 'ningún tramo'}`
}
function tarjeta(x) {
  const c = pend(x.id).length
  const e = E('div', 'ref ' + oj(x) + (x.apagada ? ' muda' : ''),`<div class="est"></div><img src="${U + x.archivo}" alt="${q(x.nombre)}" draggable="false"><div class="pie"><span class="num" title="Arrastra el número para cambiar el orden">${nu(x.id)}</span><div><b>${q(x.nombre)}</b><small>${estadoRef(x)}</small></div></div>${c ? `<span class="tilde">${c}</span>` : ''}`)
  e.dataset.id = x.id; e.dataset.n = x.nombre
  return e
}
// Diferencia por palabras: el amarillo de las hojas.
function dif(a, c) {
  const A = a.match(/\s+|\S+/g) || [], B = c.match(/\s+|\S+/g) || []
  let p = 0, f = 0
  while (p < A.length && p < B.length && A[p] == B[p]) p++
  while (f < A.length - p && f < B.length - p && A[A.length - 1 - f] == B[B.length - 1 - f]) f++
  const a1 = A.slice(p, A.length - f), b1 = B.slice(p, B.length - f), n = a1.length, m = b1.length, w = m + 1, L = new Uint16Array((n + 1) * w)
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i * w + j] = a1[i] == b1[j] ? L[(i + 1) * w + j + 1] + 1 : Math.max(L[(i + 1) * w + j], L[i * w + j + 1])
  const N = new Array(B.length).fill(false)
  let i = 0, j = 0
  while (j < m) { if (i < n && a1[i] == b1[j]) { i++; j++ } else if (i < n && L[(i + 1) * w + j] >= L[i * w + j + 1]) i++; else N[p + j++] = true }
  return B.map((t, k) => [t, N[k]])
}
let cacheD = {}
function bloques(l) {
  if (cacheD[l]) return cacheD[l]
  const out = [[]]
  for (const [t, n] of dif(P.prompt[l + '_prev'] || llano(P.prompt[l]), llano(P.prompt[l]))) { if (/\n\s*\n/.test(t)) out.push([]); else out.at(-1).push([t, n]) }
  return cacheD[l] = out.map(b => {
    let h = '', o = false
    b.forEach(([t, n], k) => {
      const v = n && (t.trim() || (b[k - 1]?.[1] && b[k + 1]?.[1]))
      if (v && !o) h += '<mark>'
      if (!v && o) h += '</mark>'
      o = !!v; h += q(t)
    })
    if (o) h += '</mark>'
    return h.replace(/@Image((?:\s|<\/?mark>)+)(\d+)/g, (m, s, n) => {
      const x = P.imagenes[n - 1]
      const g = s.replace(/\s/g, '')
      return x ? `${g.startsWith('</') ? '</mark>' : g}<span class="ch" data-id="${x.id}" tabindex="0" role="button"><img src="${U + x.archivo}" alt="">@Image ${n}</span>${g.startsWith('</') ? g.slice(7) : ''}` : m
    })
  })
}
// ---------- mesa
const C0 = 0, CW = 380, G = 26
let colX = [], H = 0, W = 0, RX = {}, TX = {}, caja0 = [0, 0, 1, 1]
function tX(t) { const r = P.tramos; for (let i = 0; i < r.length; i++) if (t < r[i].t1 || i == r.length - 1) return colX[i] + Math.min(1, Math.max(0, (t - r[i].t0) / (r[i].t1 - r[i].t0))) * CW }
function xT(x) { const r = P.tramos; for (let i = 0; i < r.length; i++) if (x < colX[i] + CW + G / 2 || i == r.length - 1) return r[i].t0 + Math.min(1, Math.max(0, (x - colX[i]) / CW)) * (r[i].t1 - r[i].t0) }
const pos = (e, l, t, w, h) => { const [dx, dy] = P.pos?.[e.dataset.id] || [0, 0]; Object.assign(e.style, { left: l + dx + 'px', top: t + dy + 'px', width: w + 'px' }, h ? { height: h + 'px' } : {}) }
const curva = (x1, y1, x2, y2) => `M${x1} ${y1}C${x1} ${y1 + (y2 - y1) * .55} ${x2} ${y2 - (y2 - y1) * .55} ${x2} ${y2}`
const boca = e => [e.offsetLeft + e.offsetWidth / 2, e.offsetTop + e.offsetHeight]
function cables() {
  let s = ''
  P.tramos.forEach(t => t.refs.forEach((r, k) => {
    const e = TX[t.id], x2 = e.offsetLeft + CW * tam(t.id) * (k + 1) / (t.refs.length + 1), y2 = e.offsetTop
    const d = `${curva(...boca(RX[r]), x2, y2 - 100)}L${x2} ${y2 - 18}`
    s += `<path data-r="${r}" data-t="${t.id}" class="${oj(im(r))}${im(r)?.apagada ? ' muda' : ''}" d="${d}"/><path class="hit" data-r="${r}" data-t="${t.id}" d="${d}"><title>Imagen ${nu(r)} → ${t.id}</title></path>`
  }))
  $('#cables').innerHTML = s
  $('#cables').querySelectorAll('.hit').forEach(h => {
    const vis = h.previousElementSibling
    h.onpointerenter = () => { vis.classList.add('sobre'); cableSobre = [h.dataset.r, h.dataset.t] }; h.onpointerleave = () => { vis.classList.remove('sobre'); cableSobre = null }
    h.onpointerdown = e => e.stopPropagation()
    h.onclick = e => { e.stopPropagation(); tijera(h.dataset.r, h.dataset.t, e) }
  })
}
// Supr (o Retroceso) borra lo seleccionado, como en ComfyUI. Todo se deshace con Ctrl+Z.
//   cable con el menú abierto o bajo el mouse → se desconecta · en el Enfoque, asset bajo el mouse → se desconecta del tramo
//   imagen seleccionada en la mesa → sale del tablero y de sus cables (queda entre las eliminadas, recuperable). Los tramos no se borran.
let cableSobre = null, tijeraDe = null
addEventListener('keydown', e => {
  if (e.key != 'Delete' && e.key != 'Backspace' || cortando || e.ctrlKey || e.metaKey || e.altKey || $('#lupa') || e.target.closest?.('input,textarea,select,[contenteditable]')) return
  const desc = (r, t) => { const k = P.tramos.find(z => z.id == t); if (k?.refs.includes(r)) cambia({ tipo: 'refs', nodo: t, refs: k.refs.filter(z => z != r) }, `Imagen ${nu(r)} desconectada de ${t} (Ctrl+Z la vuelve)`) }
  const c = $('#tijera') && tijeraDe || cableSobre
  if (focoDe) { const a = document.querySelector('#foco .fa:hover'); if (!a) return; e.preventDefault(); return desc(a.dataset.id, focoDe) }
  if (c) { e.preventDefault(); $('#tijera')?.remove(); return desc(...c) }
  if (sel && im(sel) && !$('#asis:not([hidden]) :focus')) {
    e.preventDefault(); const n = nu(sel), us = P.tramos.filter(t => t.refs.includes(sel)).map(t => t.id)
    cambia({ tipo: 'eliminar', nodo: sel }, `Imagen ${n} eliminada${us.length ? ' y desconectada de ' + us.join(', ') : ''} (Ctrl+Z la recupera)`)
  }
})
// Tocar un cable abre su menú: desconectar la imagen del tramo o pedirle a Claude un paso intermedio.
const TIJ = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8.1 8.1 20 20M8.1 15.9 20 4"/></svg>'
function tijera(r, t, e) {
  document.querySelector('#tijera')?.remove(); tijeraDe = [r, t]
  const m = $('#mesa').getBoundingClientRect(), x = (e.clientX - m.left - X.x) / X.z, y = (e.clientY - m.top - X.y) / X.z
  const b = E('div', '', `<button class="t1">${TIJ}Desconectar <kbd>Supr</kbd></button><button class="t2"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>Insertar paso (Claude)</button>`)
  b.id = 'tijera'; Object.assign(b.style, { left: x + 'px', top: y + 'px', transform: `translate(-50%,12px) scale(${1 / X.z})` })
  b.onpointerdown = ev => ev.stopPropagation(); b.onclick = ev => ev.stopPropagation()
  const k = P.tramos.find(z => z.id == t)
  b.querySelector('.t1').onclick = () => { b.remove(); cambia({ tipo: 'refs', nodo: t, refs: k.refs.filter(z => z != r) }, `Imagen ${nu(r)} desconectada de ${t}`) }
  b.querySelector('.t2').onclick = () => {
    b.remove()
    asistente({ tipo: 'pedido', nodo: r, pre: `Paso intermedio antes de ${t}: `, chip: `Imagen ${nu(r)} → ${t}`, ph: 'Qué paso va en medio: variación, quitar fondo, cambiar la luz, otra pose…' })
  }
  $('#mundo').append(b)
  setTimeout(() => document.addEventListener('pointerdown', ev => { if (!b.contains(ev.target)) b.remove() }, { once: true }), 0)
}
function mesa() {
  const M = $('#mundo')
  M.querySelectorAll(':scope>:not(svg):not(#videos)').forEach(e => e.remove())
  const n = P.imagenes.length, A = P.tramos.length * (CW + G) - G, R = {}
  colX = P.tramos.map((t, i) => C0 + i * (CW + G))
  const rw = Math.max(270, Math.min(440, (A - G * (n - 1)) / n)), gr = n > 1 ? Math.max(G, (A - rw * n) / (n - 1)) : 0
  let maxh = 0
  P.imagenes.forEach((x, i) => {
    const e = R[x.id] = tarjeta(x); RX[x.id] = e
    e.classList.add('nd'); pos(e, C0 + i * (rw + gr), 0, rw)
    e.querySelector('img').style.aspectRatio = x.w + '/' + x.h
    M.append(e); maxh = Math.max(maxh, e.offsetHeight)
  })
  P.imagenes.forEach(x => { R[x.id].style.top = maxh - R[x.id].offsetHeight + (P.pos?.[x.id]?.[1] || 0) + 'px'; const p = E('span', 'puerto'); p.title = 'Arrastra hasta un tramo para conectar'; R[x.id].append(p) })
  const yR = maxh + (n > 8 ? 300 : 210)
  W = Math.max(C0 + A, C0 + n * (rw + gr) - gr)
  const rg = E('div', 'regla'); pos(rg, C0, yR, A, 52)
  P.tramos.forEach((t, i) => {
    const x = colX[i] - C0, d = t.t1 - t.t0, st = d > 1.2 ? .5 : .1
    const s = E('span', '', `${fs(t.t0)} a ${fs(t.t1)} s`); s.style.left = x + 'px'; rg.append(s)
    for (let k = 0; k <= d + .001; k += st) { const u = E('u'); u.style.left = x + k / d * CW + 'px'; u.style.height = '10px'; rg.append(u) }
  })
  M.append(rg); rg.hidden = true   // los tiempos ahora viajan con cada tramo (etiqueta .tt arriba del nodo)
  rg.onpointerdown = e => {
    e.stopPropagation(); rg.setPointerCapture(e.pointerId)
    const f = v => ir(xT((v.clientX - $('#mesa').getBoundingClientRect().left - X.x) / X.z))
    f(e); rg.onpointermove = f; rg.onpointerup = () => rg.onpointermove = null
  }
  const yC = yR + 92
  let th = 0
  // Un nodo por tramo: el clip en bucle de la versión elegida (el animatic cortado, o el draft), su texto y sus conexiones.
  if (!resu()) verId = P.resultados[0]?.id ?? null
  const r0 = resu(), s0 = suelta(r0), v0 = r0 || P.base
  P.tramos.forEach((t, i) => {
    const c = pend(t.id).length, b = Math.min(t.t1, v0.dur)
    const e = E('div', 'nd tr', `<div class="tvc"><video class="tv" muted playsinline preload="auto" poster="${U + (r0?.cuadros?.[t.id] || t.cuadro)}"></video><div class="cp"><span>${fs(t.t1 - t.t0)} s</span><label class="boton cambia" title="Reemplazar esta toma por un video que salió bien" aria-label="Reemplazar la toma de ${q(t.id)}">${RT}<input type="file" accept="video/*" hidden></label><button class="pc" title="Pantalla completa" aria-label="${q(t.id)} en pantalla completa">${PC}</button></div></div><div class="tx"><b>${q(t.id)}, ${q(t.nombre)}</b><p>${am(t)}</p></div>${c ? `<span class="tilde">${c}</span>` : ''}`)
    e.dataset.id = t.id; e.dataset.t = t.id; pos(e, colX[i], yC, CW); e.append(E('span', 'esq'), E('span', 'tt', `${fs(t.t0)} a ${fs(t.t1)} s`)); escala(e, t.id)
    const w = e.querySelector('video'), vuelve = () => { w.currentTime = t.t0 + .02 }
    if (!s0 && t.t0 < v0.dur - .1) {
      w.onloadedmetadata = () => { vuelve(); anima() }
      w.ontimeupdate = () => { if (w.currentTime >= b - .06 || w.currentTime < t.t0 - .3) vuelve() }
      w.onended = () => { vuelve(); w.play().catch(() => { }) }
      baja(v0.archivo).then(u => { if (e.isConnected) w.src = u })
    }
    e.querySelector('.pc').onclick = ev => { ev.stopPropagation(); if (!s0) clipEn(v0, P.tramos.filter(k => k.t0 < v0.dur - .1).indexOf(t)) }
    const lb = e.querySelector('.cambia'); lb.onclick = ev => ev.stopPropagation()
    lb.querySelector('input').onchange = ev => subeToma(t.id, v0.id, ev.target.files[0])
    t.refs.forEach((r, k) => { const p = E('span', 'pt ' + oj(im(r)) + (im(r)?.apagada ? ' muda' : ''), nu(r)); p.dataset.r = r; p.title = 'Arrastra afuera para desconectar'; p.style.left = CW * (k + 1) / (t.refs.length + 1) + 'px'
      const z = Math.min(20, Math.max(14, CW / (t.refs.length + 1) - 6)); Object.assign(p.style, { width: z + 'px', height: z + 'px', lineHeight: z + 'px', marginLeft: -z / 2 + 'px', top: -z / 2 + 'px', fontSize: Math.round(z * .46) + 'px' })
      e.append(p) })
    M.append(e); TX[t.id] = e; th = Math.max(th, e.offsetHeight)
  })
  M.querySelectorAll('.tr').forEach(e => e.style.height = th + 'px')
  const bajo = Math.max(yC + th, ...P.tramos.map(t => TX[t.id].offsetTop + th * tam(t.id)))   // el video unido va debajo del tramo más bajo
  H = cine(bajo + 44) + 30
  cables()
  caja0 = [0, 0, W, H]
  M.querySelectorAll('.nd').forEach(e => { const l = e.offsetLeft, t = e.offsetTop; caja0 = [Math.min(caja0[0], l), Math.min(caja0[1], t), Math.max(caja0[2], l + e.offsetWidth), Math.max(caja0[3], t + e.offsetHeight)] })
  const c = E('div'); c.id = 'cab'; c.style.top = yR + 34 + 'px'; c.style.height = yC + th - yR - 34 + 'px'; M.append(c)
  corteK = null; if (vids[0] && !vids[0].paused) pon(T); else ir(T)
  foco(sel)
}
function foco(id) {
  sel = id
  const M = $('#mundo'), t = P.tramos.find(x => x.id == id), r = im(id)
  M.classList.toggle('foco', !!(t || r))
  M.querySelectorAll('.nd').forEach(e => { const d = e.dataset.id; e.classList.toggle('sel', !!id && d == id); e.classList.toggle('rel', !!(t && t.refs.includes(d) || r && usa(id).includes(d))) })
  $('#cables').querySelectorAll('path').forEach(p => p.classList.toggle('on', p.dataset.r == id || p.dataset.t == id))
}
let tocado = false
function ver() {
  $('#mundo').style.setProperty('--z', X.z); $('#mundo').style.transform = `translate(${X.x}px,${X.y}px) scale(${X.z})`
  let z = $('#zpct'); if (!z) { z = E('div'); z.id = 'zpct'; $('#mesa').append(z) }
  z.textContent = Math.round(X.z * 100) + '%'
}
// Al abrir, la Mesa encuadra las hojas, los tramos y sus videos; el video grande queda abajo (con «Comparar con rodaje» se ve todo). «Ver todo» muestra el mundo entero.
function hojas() {
  const u = $('#videos .uni'), vs = $('#videos'); if (!u || !vs || comparar) return caja0
  const fin = vs.offsetTop + u.offsetTop - 24; return fin > caja0[1] + 200 ? [caja0[0], caja0[1], caja0[2], Math.min(caja0[3], fin)] : caja0
}
function encaja(todo) {
  tocado = false
  const r = $('#mesa').getBoundingClientRect(); if (!r.width) return
  const [a, b, c, d] = todo === true ? caja0 : hojas(), w = c - a, h = d - b; const ml = r.width > 900 ? 64 : 0; X.z = Math.min((r.width - 48 - ml) / w, (r.height - 100) / h); X.x = ml + (r.width - ml - w * X.z) / 2 - a * X.z; X.y = Math.max(20, (r.height - 60 - h * X.z) / 2) - b * X.z; ver()
}
function zoom(o, k, cx, cy, mn, mx) { const z = Math.min(mx, Math.max(mn, o.z * k)); o.x = cx - (cx - o.x) * z / o.z; o.y = cy - (cy - o.y) * z / o.z; o.z = z }
let arr = false
function gestos(el, o, pinta, mn, mx, libre) {
  const ps = new Map(), loc = e => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }
  el.addEventListener('wheel', e => { e.preventDefault(); zoom(o, Math.exp(-e.deltaY * .0015), ...loc(e), mn, mx); pinta() }, { passive: false })
  el.addEventListener('pointerdown', e => { if (!libre(e)) return; if (!ps.size) arr = false; const p = loc(e); ps.set(e.pointerId, [...p, ...p]) })
  addEventListener('pointermove', e => {
    const p = ps.get(e.pointerId); if (!p) return
    const [x, y] = loc(e)
    if (Math.hypot(x - p[2], y - p[3]) > 5) arr = true
    if (ps.size == 1) { if (arr) { o.x += x - p[0]; o.y += y - p[1]; el.classList.add('mov') } }
    else {
      arr = true
      const b = [...ps].find(k => k[0] != e.pointerId)[1], a = Math.hypot(p[0] - b[0], p[1] - b[1]), c = Math.hypot(x - b[0], y - b[1])
      o.x += (x - p[0]) / 2; o.y += (y - p[1]) / 2
      if (a) zoom(o, c / a, (x + b[0]) / 2, (y + b[1]) / 2, mn, mx)
    }
    p[0] = x; p[1] = y; pinta()
  })
  const f = e => { ps.delete(e.pointerId); el.classList.remove('mov') }
  addEventListener('pointerup', f); addEventListener('pointercancel', f)
}
gestos($('#mesa'), X, () => { tocado = true; ver() }, .05, 4, e => !e.target.closest('#mando'))
$('#mesa').addEventListener('click', e => {
  if (arr || e.target.closest('#mando,button,.clip,.uni,.regla,#busca')) return
  const n = e.target.closest('.ref,.tr,.vid')
  if (n) abre(n.dataset.id); else { foco(null); cierra() }
})
$('#mesa').addEventListener('mouseover', e => {
  if (!$('#panel').hidden) return
  const n = e.target.closest('.ref,.tr')
  if (n) foco(n.dataset.id); else if (sel) foco(null)
})
const paso = k => () => { const r = $('#mesa').getBoundingClientRect(); zoom(X, k, r.width / 2, r.height / 2, .05, 4); ver() }
$('#mas').onclick = paso(1.4); $('#menos').onclick = paso(.7); $('#encaja').onclick = () => encaja(true)
// ---------- videos: un clip por corte y, debajo, el video unido
let verId = null, cineK = '', corteK = null, comparar = false, blobs = {}
const UW = 1500, UH = Math.round(UW * 9 / 16)
const resu = () => P.resultados.find(r => r.id == verId)
const suelta = r => !!r && r.dur < P.base.dur * .8   // una toma suelta corre con su propio tiempo
const largo = () => (resu() || P.base).dur
const corte = t => suelta(resu()) ? null : P.tramos.find(k => t < k.t1 - .001) || P.tramos.at(-1)
// Cada video se baja una sola vez: los clips y el video unido usan la misma copia.
function baja(a) { const u = U + a; return blobs[u] ||= fetch(u).then(r => { if (!r.ok) throw Error(); return r.blob() }).then(b => URL.createObjectURL(b)).catch(() => u) }
function cine(y) {
  if (!resu()) verId = P.resultados[0]?.id ?? null
  const r = resu(), s = suelta(r), v0 = r || P.base, D = largo()
  let g = $('#videos'); if (!g) { g = E('div'); g.id = 'videos'; $('#mundo').append(g) }
  g.style.top = y + 'px'
  const yU = 0, alto = y + yU + 70 + UH
  const k = JSON.stringify([U, verId, comparar, P.base.archivo, P.resultados.map(x => [x.id, x.nombre, x.archivo, pend(x.id).length]), pend(P.base.id).length, P.tramos.map(t => [t.id, t.nombre, t.t0, t.t1, t.cuadro, r?.cuadros?.[t.id]])])
  if (k == cineK) return alto
  cineK = k; corteK = null; T = Math.min(T, D); vids.forEach(v => v.pause()); g.innerHTML = ''
  const V = [v0, ...(r && comparar && !s ? [P.base] : [])]
  if (!V.some(v => v.id == sonido)) sonido = V[0].id
  if (false) P.tramos.forEach((t, i) => {   // los clips ahora viven dentro del nodo de cada tramo (mesa)
    if (t.t0 >= D - .1) return
    const b = Math.min(t.t1, D), c = E('div', 'clip', `<video muted playsinline preload="auto" poster="${U + (r?.cuadros?.[t.id] || t.cuadro)}"></video><div class="cp"><b>${q(t.id)}</b><span>${fs(b - t.t0)} s</span><label class="boton cambia" title="Reemplazar esta toma por un video que salió bien" aria-label="Reemplazar la toma de ${q(t.id)}">${RT}<input type="file" accept="video/*" hidden></label><button title="Pantalla completa" aria-label="${q(t.id)} en pantalla completa">${PC}</button></div>`)
    c.dataset.t = t.id; c.style.left = colX[i] + 'px'; c.style.width = CW + 'px'
    const w = c.querySelector('video'), vuelve = () => { w.currentTime = t.t0 + .02 }
    w.muted = true
    w.onloadedmetadata = () => { vuelve(); anima() }
    w.ontimeupdate = () => { if (w.currentTime >= b - .06 || w.currentTime < t.t0 - .3) vuelve() }
    w.onended = () => { vuelve(); w.play().catch(() => { }) }
    c.onclick = () => arr || clipEn(v0, i)
    const lb = c.querySelector('.cambia'); lb.onclick = e => e.stopPropagation()
    lb.querySelector('input').onchange = e => subeToma(t.id, v0.id, e.target.files[0])
    g.append(c); baja(v0.archivo).then(u => { if (c.isConnected) w.src = u })
  })
  const A = P.tramos.length * (CW + G) - G, n = V.length, x0 = Math.max(0, (A - n * UW - (n - 1) * 40) / 2)
  V.forEach((v, i) => {
    const e = E('div', 'uni', `<h3>${v == P.base ? rodaje() : s ? 'Toma suelta' : 'Video unido'}<span>${q(v.nombre)}, ${fs(v.dur)} s</span><button title="Pantalla completa" aria-label="Pantalla completa">${PC}</button></h3><video playsinline preload="auto"></video>`)
    e.dataset.id = v.id; Object.assign(e.style, { left: x0 + i * (UW + 40) + 'px', top: yU + 'px', width: UW + 'px' })
    { const k = 'uni' + i, m = ESC()[k + ':xy']; if (m) { e.style.left = x0 + i * (UW + 40) + m[0] + 'px'; e.style.top = yU + m[1] + 'px' } e.append(E('span', 'esq')); e.dataset.k = k; escala(e, k) }
    const w = e.querySelector('video'); w.onclick = () => arr || toca(); w.onloadedmetadata = () => { if (vids[0].paused) w.currentTime = Math.min(T, w.duration - .05) }
    e.querySelector('button').onclick = () => pantalla(v, 0, v.dur, v.nombre)
    g.append(e); baja(v.archivo).then(u => { if (e.isConnected) w.src = u })
  })
  vids = [...g.querySelectorAll('.uni video')]
  barra(V, D, s)
  return alto
}
const FL = '<button class="fl izq" aria-label="Anterior" title="Anterior (flecha izquierda)">‹</button><button class="fl der" aria-label="Siguiente" title="Siguiente (flecha derecha)">›</button>'
function flechas(g, f) { g.querySelectorAll('.fl').forEach(b => b.onclick = e => { e.stopPropagation(); f(b.classList.contains('izq') ? -1 : 1) }) }
const RT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 0 1 14-5.3L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.3L4 15M4 20v-5h5"/></svg>'
const PC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg>'
const clips = () => [...document.querySelectorAll('.clip video,.tr video.tv[src]')]
// Los clips se mueven solos; descansan mientras suena el video unido o no se ve la mesa.
function anima() { const si = document.body.dataset.v == 'mesa' && !focoDe && !document.hidden && $('#grande').hidden && !(vids[0] && !vids[0].paused); clips().forEach(w => { if (!si) w.pause(); else if (w.paused && w.readyState) w.play().catch(() => { }) }) }
document.addEventListener('visibilitychange', () => P && anima())
function barra(V, D, s) {
  const g = $('#cine'), r = resu()
  g.innerHTML = `<div class="cb"><button id="play" title="Barra espaciadora">Reproducir</button><output id="tc"></output><span class="de">de ${fs(D)} s</span>`
    + (P.resultados.length ? `<select id="cual2" aria-label="Versión de video">${P.resultados.map(x => `<option value="${q(x.id)}" ${x.id == verId ? 'selected' : ''}>${q(x.nombre)}${suelta(x) ? ' (toma suelta)' : ''}</option>`).join('')}</select>` : `<span class="de">${rodaje()}</span>`)
    + (r && !s ? `<button id="comp" aria-pressed="${comparar}" class="${comparar ? 'on' : ''}">Comparar con ${rodaje().toLowerCase()}</button>` : '')
    + (V.length > 1 ? `<button id="sone">Sonido: ${sonido == P.base.id ? rodaje().toLowerCase() : 'versión'}</button>` : '')
    + `<i></i>${r ? `<button class="notas" data-id="${q(r.id)}">Notas${pend(r.id).length ? ` <b class="cnt">${pend(r.id).length}</b>` : ''}</button>` : ''}<button class="notas" data-id="${q(P.base.id)}">Notas del ${rodaje().toLowerCase()}${pend(P.base.id).length ? ` <b class="cnt">${pend(P.base.id).length}</b>` : ''}</button><button id="full">Pantalla completa</button></div>`
    + (s ? '' : cortando ? `<div class="cortes editor"><b>Cortar el ${rodaje().toLowerCase()}</b><button id="kc" title="Tecla C">Cortar aquí</button><button id="kq" title="Tecla Supr" ${edC.length ? '' : 'disabled'}>Quitar corte</button><span class="de">${edC.length + 1} tramos. Flechas: cuadro a cuadro. Arrastra las marcas para mover un corte.</span><i></i><button id="kg" class="on">Guardar cortes</button><button id="kx">Cancelar</button></div>` : '')
    + `<div class="lt${cortando && !s ? ' editando' : ''}">${s ? `<div class="co" style="left:0;width:100%"><b>Toma suelta</b></div>` : cortando ? segC(D) : P.tramos.filter(t => t.t0 < D).map(t => `<div class="co" data-t="${q(t.id)}" style="left:${t.t0 / D * 100}%;width:${(Math.min(t.t1, D) - t.t0) / D * 100}%" title="${q(t.id)}, ${q(t.nombre)}: ${fs(t.t0)} a ${fs(t.t1)} s"><b>${q(t.id)}</b></div>`).join('')}<u id="lc"></u></div>`
  BA = [V, D, s]; if (!s) manejaCortes(g, D)
  const son = () => document.querySelectorAll('.uni').forEach(e => e.querySelector('video').muted = e.dataset.id != sonido)
  son()
  $('#play').onclick = toca
  $('#full').onclick = () => pantalla(V[0], 0, V[0].dur, V[0].nombre)
  g.querySelectorAll('.notas').forEach(b => b.onclick = () => { ir(T); abre(b.dataset.id); const v = $('#panel video'); if (v) v.currentTime = T })
  const otra = f => { vids.forEach(v => v.pause()); f(); mesa(); tocado || encaja() }
  const c = $('#cual2'); if (c) c.onchange = () => otra(() => { const a = suelta(resu()); verId = c.value; sonido = verId; if (a || suelta(resu())) T = 0 })
  if ($('#comp')) $('#comp').onclick = () => otra(() => comparar = !comparar)
  if ($('#sone')) $('#sone').onclick = e => { sonido = sonido == P.base.id ? V[0].id : P.base.id; son(); e.target.textContent = 'Sonido: ' + (sonido == P.base.id ? rodaje().toLowerCase() : 'versión') }
  const lt = g.querySelector('.lt')
  lt.onpointerdown = e => {
    lt.setPointerCapture(e.pointerId)
    const f = v => { const b = lt.getBoundingClientRect(); ir(Math.min(1, Math.max(0, (v.clientX - b.left) / b.width)) * D) }
    f(e); lt.onpointermove = f; lt.onpointerup = lt.onpointercancel = () => lt.onpointermove = null
  }
}
// Pantalla completa de un corte (en bucle) o del video entero.
let pasa = null
function clipEn(v, i) {
  const L = P.tramos.filter(t => t.t0 < v.dur - .1), t = L[(i + L.length) % L.length], k = L.indexOf(t)
  pantalla(v, t.t0, Math.min(t.t1, v.dur), `${t.id}, ${t.nombre}`, d => clipEn(v, k + d))
}
function pantalla(v, a, b, n, sig = null) {
  ir(T); pasa = sig
  const g = $('#grande'), todo = !a && b >= v.dur - .01
  g.innerHTML = '<video playsinline controls></video><div class="gt2"><b></b><i></i><button class="gc">Cerrar</button></div>' + (sig ? FL : '')
  flechas(g, d => pasa?.(d))
  g.querySelector('b').textContent = n
  const w = g.querySelector('video'), t0 = todo ? Math.min(T, v.dur - .1) : a + .02
  w.onloadedmetadata = () => { w.currentTime = t0 > v.dur - .3 ? 0 : t0; w.play().catch(() => { }) }
  if (todo) w.loop = false; else w.ontimeupdate = () => { if (w.currentTime >= b - .06 || w.currentTime < a - .3) w.currentTime = a + .02 }
  if (!todo) w.onended = () => { w.currentTime = a + .02; w.play() }
  g.querySelector('.gc').onclick = chica
  g.hidden = false; anima(); baja(v.archivo).then(u => w.src = u)
  if (g.requestFullscreen && !document.fullscreenElement) g.requestFullscreen().catch(() => { })
}
function chica() {
  const g = $('#grande'); if (g.hidden) return
  g.querySelector('video')?.pause(); g.innerHTML = ''; g.hidden = true
  if (document.fullscreenElement) document.exitFullscreen().catch(() => { })
  anima()
}
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) chica() })
function ahora(t) {
  if (corteK === (t ? t.id : '')) return
  corteK = t ? t.id : ''
  document.querySelectorAll('.co,.clip').forEach(e => e.classList.toggle('on', !!t && e.dataset.t == t.id))
  Object.entries(TX).forEach(([i, e]) => e.classList.toggle('toca', !!t && i == t.id))
  Object.entries(RX).forEach(([i, e]) => e.classList.toggle('toca', !!t && t.refs.includes(i)))
}
function pon(t) {
  T = t; if (!$('#tc')) return
  $('#tc').value = t.toFixed(2).replace('.', ',')
  $('#lc').style.left = t / largo() * 100 + '%'
  const c = $('#cab'); if (c) { c.hidden = suelta(resu()); c.style.left = tX(t) - 2 + 'px' }
  ahora(corte(t))
}
function ir(t) { pon(t); if (!$('#play')) return; vids.forEach(v => { v.pause(); v.currentTime = Math.min(t, (v.duration || 99) - .05) }); $('#play').textContent = 'Reproducir'; anima() }
function toca() {
  const v = vids[0]; if (!v) return
  if (!v.paused) return ir(v.currentTime)
  const t = T >= v.duration - .1 ? 0 : T
  vids.forEach(w => { w.currentTime = Math.min(t, (w.duration || 99) - .05); w.play().catch(() => { }) })
  $('#play').textContent = 'Pausa'; anima()
  const k = () => {
    if (vids[0] != v) return
    if (v.ended) { $('#play').textContent = 'Reproducir'; return anima() }
    if (v.paused) return
    vids.slice(1).forEach(w => { if (!w.ended && !w.seeking && Math.abs(w.currentTime - v.currentTime) > .15) w.currentTime = v.currentTime })
    pon(v.currentTime); requestAnimationFrame(k)
  }
  setTimeout(k, 80)
}
addEventListener('keydown', e => {
  const t = e.target
  if (e.ctrlKey || e.metaKey || e.altKey || !$('#visor').hidden || t.closest?.('input,textarea,select') || t.isContentEditable) return
  const m = document.body.dataset.v
  if (!$('#grande').hidden) {
    const w = $('#grande video')
    if (e.key == 'Escape') chica()
    else if (e.key == 'ArrowLeft' || e.key == 'ArrowRight') { e.preventDefault(); e.stopPropagation(); pasa?.(e.key == 'ArrowLeft' ? -1 : 1) }
    else if (e.key == ' ') { e.preventDefault(); if (!e.repeat) w.paused ? w.play() : w.pause() }
    return
  }
  if (t.closest?.('video')) return
  if (e.key == ' ') {
    if (m != 'mesa' && m != 'montaje') return
    e.preventDefault()
    if (!e.repeat) m == 'mesa' ? toca() : $('#pm')?.click()
  } else if (m == 'mesa' && (e.key == 'ArrowLeft' || e.key == 'ArrowRight')) { e.preventDefault(); ir(Math.min(largo(), Math.max(0, T + (e.key == 'ArrowLeft' ? -1 : 1) / 24))) }
})
// ---------- cortar el video base en tramos (quien edita el tablero; el revisor no ve el botón)
let cortando = false, cortaDe = '', edC = [], selC = -1, BA = null
const rebarra = () => { if (BA) { barra(...BA); pon(T) } }
const aCuadro = t => Math.round(Math.round(t * 24) / 24 * 100) / 100
function segC(D) {
  const L = [0, ...edC, D]
  return L.slice(1).map((b, k) => `<div class="co nuevo" style="left:${L[k] / D * 100}%;width:${(b - L[k]) / D * 100}%" title="Tramo ${k + 1}: ${fs(L[k])} a ${fs(b)} s"><b>${k + 1}</b></div>`).join('')
    + edC.map((c, k) => `<span class="cx${k == selC ? ' sel' : ''}" data-k="${k}" style="left:${c / D * 100}%" title="Corte en ${fs(c)} s"></span>`).join('')
}
function corta() {
  const D = BA[1], t = aCuadro(T)
  if (t < .2 || t > D - .2 || edC.some(c => Math.abs(c - t) < .2)) return aviso('Ahí no cabe un corte: está muy cerca del borde o de otro corte', true)
  edC = [...edC, t].sort((a, b) => a - b); selC = edC.indexOf(t); rebarra()
}
function quitaC() {
  if (!edC.length) return
  const k = selC >= 0 ? selC : edC.reduce((m, c, i) => Math.abs(c - T) < Math.abs(edC[m] - T) ? i : m, 0)
  edC.splice(k, 1); selC = -1; rebarra()
}
function manejaCortes(g, D) {
  const b = id => g.querySelector(id)
  if (cortando && cortaDe != ID()) { cortando = false; return rebarra() }
  document.body.classList.toggle('cortando', cortando)
  if (!cortando) {
    const k = E('button', 'kk', 'Cortar en tramos'); k.id = 'kk'; k.title = 'Dividir el ' + rodaje().toLowerCase() + ' en tramos'
    g.querySelector('.cb i').before(k)
    k.onclick = () => { vids.forEach(v => v.pause()); cortando = true; cortaDe = ID(); edC = P.tramos.slice(1).map(t => t.t0); selC = -1; rebarra() }
    return
  }
  b('#kc').onclick = corta; b('#kq').onclick = quitaC
  b('#kx').onclick = () => { cortando = false; rebarra() }
  b('#kg').onclick = async () => { const c = edC; cortando = false; rebarra(); await cambia({ tipo: 'cortes', cortes: c }, `Cortes guardados: ${c.length + 1} tramos`) }
  const lt = g.querySelector('.lt')
  lt.querySelectorAll('.cx').forEach(x => x.onpointerdown = e => {
    e.stopPropagation(); x.setPointerCapture(e.pointerId)
    const k = +x.dataset.k; selC = k; lt.querySelectorAll('.cx').forEach(y => y.classList.toggle('sel', y == x))
    x.onpointermove = v => {
      const r = lt.getBoundingClientRect(), lo = (edC[k - 1] ?? 0) + .2, hi = (edC[k + 1] ?? D) - .2
      const t = Math.min(hi, Math.max(lo, aCuadro((v.clientX - r.left) / r.width * D))); edC[k] = t; x.style.left = t / D * 100 + '%'; ir(t)
    }
    x.onpointerup = x.onpointercancel = () => { x.onpointermove = null; rebarra() }
  })
}
addEventListener('keydown', e => {
  if (!cortando || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input,textarea,select') || e.target.isContentEditable || document.body.dataset.v != 'mesa' || !$('#grande').hidden) return
  if (e.key == 'c' || e.key == 'C') { e.preventDefault(); corta() }
  else if (e.key == 'Delete' || e.key == 'Backspace') { e.preventDefault(); quitaC() }
})
// ---------- buscador (botón lupa o tecla N): subir, herramientas, modelos, tramos, imágenes y tableros con su miniatura animada
const MODN = { seedance_2_5: 'Seedance 2.5', happy_wan: 'Happy Wan', happy_wan_prime: 'Happy Wan Prime', wan3_0: 'Wan 3.0' }
const MODS = [['seedance_2_5', '480p', 'Draft: barato, para probar el tramo'], ['seedance_2_5', '720p', 'HD'], ['seedance_2_5', '1080p', 'Full HD, para el final'],
  ['happy_wan', '720p', 'Genera, edita o extiende un video'], ['happy_wan', '1080p', 'Genera, edita o extiende un video'], ['happy_wan_prime', '1080p', 'La versión más fina de Happy Wan'], ['wan3_0', '1080p', 'Hasta 10 imágenes y 5 videos de referencia']]
const ICO = {
  subir: ['#5fd39a', 'M12 16V4m-5 5 5-5 5 5M4 20h16'], video: ['#5fd39a', 'M3 6h13v12H3zM16 10l5-3v10l-5-3'], img: ['#8b87ff', 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4'],
  tramo: ['#ffd84a', 'M4 4v16M20 4v16M4 12h16M9 8v8M15 8v8'], tool: ['#4cc9f0', 'M14 6l4 4M5 19l9-9 4 4-9 9H5z'], modelo: ['#ff6fb5', 'M12 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2z'], nota: ['#f0a030', 'M4 5h16v11H9l-5 4z']
}
const ico = k => { const [c, d] = ICO[k]; return `<span class="bi" style="--c:${c}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg></span>` }
const sinTilde = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
let filB = 'todo', selB = 0, itB = []
function itemsB() {
  const it = [], add = (g, i, t, s, f, mini) => it.push({ g, i, t, s, f, mini })
  add('Contenido', 'subir', 'Subir imagen', 'Imagen nueva al tablero', () => $('#bimg').click())
  add('Contenido', 'nota', 'Asistente (Claude)', 'Pídele un nodo nuevo, revisar un prompt o lo que necesites', () => {
    const t = P.tramos.find(k => k.id == abierto)
    asistente({ nodo: t ? t.id : P.base.id, chip: t ? t.id : 'Todo el tablero', ph: 'Pregunta o pide lo que necesites: un nodo nuevo, revisar un prompt…' })
  })
  add('Contenido', 'video', 'Subir video', 'Versión nueva del video (un draft que salió bien)', () => { const i = E('input'); i.type = 'file'; i.accept = 'video/*'; i.onchange = () => subeVideo(i.files[0]); i.click() })
  if ($('#kk') || cortando) add('Herramientas', 'tool', 'Cortar en tramos', `Dividir el ${rodaje().toLowerCase()} con la línea de tiempo`, () => $('#kk')?.click())
  if ($('#comp')) add('Herramientas', 'tool', comparar ? 'Dejar de comparar' : `Comparar con ${rodaje().toLowerCase()}`, 'Los dos videos lado a lado', () => $('#comp').click())
  add('Herramientas', 'tool', 'Pantalla completa', 'El video elegido, entero', () => $('#full')?.click())
  add('Herramientas', 'tool', 'Ver todo', 'Encuadrar el tablero entero', () => encaja(true))
  add('Herramientas', 'nota', 'Notas y cambios', `${pend().length} pendientes para Claude`, () => lista())
  MODS.forEach(([m, r, s]) => add('Modelos de video', 'modelo', `${MODN[m]} · ${r}`, s, () => eligeModelo(m, r)))
  P.tramos.forEach(t => add('Tramos', 'tramo', `${t.id}, ${t.nombre}`, `${fs(t.t0)} a ${fs(t.t1)} s` + (t.gen ? ` · ${MODN[t.gen.modelo]} ${t.gen.resolucion}` : ''), () => { foco(t.id); abre(t.id) }, U + t.cuadro))
  P.imagenes.forEach((x, k) => add('Imágenes', 'img', `${k + 1}. ${x.nombre}`, x.estado == 'listo' ? 'Lista' : x.estado == 'revisar' ? 'Por revisar' : 'Quitar', () => { foco(x.id); abre(x.id) }, U + x.archivo))
  return it
}
function eligeModelo(m, r) {
  const t = P.tramos.find(k => k.id == abierto)
  if (!t) return aviso('Abre primero un tramo (SH01, SH02…) y después elige el modelo', true)
  cambia({ tipo: 'gen', nodo: t.id, modelo: m, resolucion: r }, `${t.id}: ${MODN[m]} ${r}`)
}
function pintaB() {
  const b = $('#busca'), q0 = sinTilde(b.querySelector('input').value.trim())
  itB = itemsB().filter(x => (filB == 'todo' || x.g == filB) && (!q0 || sinTilde(x.t + ' ' + x.s).includes(q0)))
  selB = Math.min(selB, Math.max(0, itB.length - 1))
  let g = '', h = ''
  itB.forEach((x, k) => { if (x.g != g) { g = x.g; h += `<h4>${q(g)}</h4>` } h += `<button class="bit${k == selB ? ' sel' : ''}" data-k="${k}">${x.mini ? `<img src="${q(x.mini)}" alt="">` : ico(x.i)}<span><b>${q(x.t)}</b><small>${q(x.s)}</small></span></button>` })
  b.querySelector('.bl2').innerHTML = h || '<p class="nada">Nada con ese nombre</p>'
  b.querySelectorAll('.bit').forEach(e => { e.onclick = () => usaB(+e.dataset.k); e.onmousemove = () => { if (selB != +e.dataset.k) { selB = +e.dataset.k; b.querySelectorAll('.bit').forEach(y => y.classList.toggle('sel', y == e)) } } })
  b.querySelector('.bit.sel')?.scrollIntoView({ block: 'nearest' })
}
function usaB(k) { const x = itB[k]; if (!x) return; cierraB(); x.f() }
function cierraB() { const b = $('#busca'); if (!b || b.hidden) return; b.hidden = true; b.querySelectorAll('video').forEach(v => v.pause()) }
// ---------- Prompt propio de cada tramo (Seedance): @Image k = k-ésima imagen conectada al tramo, @Video 1 = su clip, @Audio 1 = su audio.
const tLlano = (t, l) => (t.prompt?.[l] || '').replace(/\{\{([\w-]+)\}\}/g, (m, i) => t.refs.includes(i) ? '@Image ' + (t.refs.indexOf(i) + 1) : `[sin conectar: ${i}]`)
const tChips = (t, l) => q(t.prompt?.[l] || '').replace(/\{\{([\w-]+)\}\}/g, (m, i) => { const x = im(i), k = t.refs.indexOf(i) + 1; return k ? `<span class="chip" title="${q(x?.nombre || i)} (imagen ${x ? nu(i) : '?'} del tablero)">@Image ${k}</span>` : `<span class="chip mal">sin conectar: ${q(x?.nombre || i)}</span>` }).replace(/@(Video|Audio) 1/g, '<span class="chip v">@$1 1</span>')
let tIdi = 'es'
function cajaPrompt(t) {
  if (!t.prompt?.es && !t.prompt?.en) return `<div class="tpr"><div class="tph"><b>Prompt de ${q(t.id)}</b><small>Todavía no hay prompt. Pídeselo a Claude en el Asistente.</small></div></div>`
  return `<div class="tpr" data-t="${q(t.id)}"><div class="tph"><b>Prompt de ${q(t.id)}</b>${['es', 'en'].map(l => `<button data-l="${l}" class="${tIdi == l ? 'on' : ''}">${l == 'es' ? 'Español' : 'Inglés'}</button>`).join('')}<i></i><button class="tcp">Copiar</button><button class="ted">Editar</button></div><div class="tpt">${tChips(t, tIdi)}</div></div>`
}
function manejaPrompt(raiz, repinta) {
  raiz.querySelectorAll('.tpr[data-t]').forEach(c => {
    const t = P.tramos.find(k => k.id == c.dataset.t); if (!t) return
    c.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { tIdi = b.dataset.l; repinta() })
    c.querySelector('.tcp').onclick = () => navigator.clipboard.writeText(tLlano(t, tIdi)).then(() => aviso('Prompt copiado'), () => aviso('No se pudo copiar', true))
    c.querySelector('.ted').onclick = () => {
      const s = tLlano(t, tIdi), d = c.querySelector('.tpt'); d.innerHTML = `<textarea rows="18"></textarea><div class="fila"><button class="tg">Guardar</button><button class="tx2">Cancelar</button><small>Usa @Image 1, @Image 2… según el orden de las imágenes conectadas a ${q(t.id)}.</small></div>`
      const ta = d.querySelector('textarea'); ta.value = s; ta.focus(); c.dataset.edita = '1'
      d.querySelector('.tx2').onclick = () => { delete c.dataset.edita; repinta(true) }
      d.querySelector('.tg').onclick = async () => { if (await cambia({ tipo: 'tprompt', nodo: t.id, idioma: tIdi, texto: ta.value }, 'Prompt guardado')) { delete c.dataset.edita; repinta(true) } }
    }
  })
}
// ---------- Enfoque (isolate): tecla F o doble clic en un tramo → su video grande y solo sus assets, grandes.
// Ahí reemplazas, desconectas o silencias cada asset, conectas otros del tablero o subes uno nuevo. Esc o «Salir» vuelve.
let focoDe = null, focoK = '', focoPP = () => { }, focoPaso = () => { }, focoBu = () => { }, focoBucle = true, focoSo = () => { }, focoSon = true
addEventListener('keydown', e => {
  if (!focoDe || $('#lupa') || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input:not([type=range]),textarea,select') || e.target.isContentEditable) return
  if (e.key == ' ') { e.preventDefault(); e.stopImmediatePropagation(); focoPP() }
  else if (e.key == 'ArrowLeft' || e.key == 'ArrowRight') { e.preventDefault(); e.stopImmediatePropagation(); focoPaso((e.key == 'ArrowRight' ? 1 : -1) / 24 * (e.shiftKey ? 12 : 1)) }
  else if (e.key.toLowerCase() == 'l') { e.preventDefault(); e.stopImmediatePropagation(); focoBu() }
  else if (e.key.toLowerCase() == 's') { e.preventDefault(); e.stopImmediatePropagation(); focoSo() }
}, true)
const GRUPOS = [['Lugares y luz'], ['Lente y catalejo'], ['Personajes y escala'], ['Fauna'], ['Otros']]
function grupoA(x) {
  const n = x.nombre || ''
  if (/carlitos|mayra|tom[aá]s|esme|lineup|niños/i.test(n)) return 'Personajes y escala'
  if (/^fondo|^inicio/i.test(n)) return 'Lugares y luz'
  if (/lente|cofre|catalejo del|mirilla/i.test(n) && !/^catalejo:/i.test(n)) return 'Lente y catalejo'
  if (/^sheet|^catalejo:/i.test(n)) return 'Fauna'
  return 'Otros'
}
$('#mesa').addEventListener('dblclick', e => {
  const n = e.target.closest('.tr'); if (!n || e.target.closest('.esq,.pt,button,label')) return
  e.preventDefault(); e.stopPropagation(); enfoca(n.dataset.id)
}, true)
addEventListener('keydown', e => {
  if (e.key.toLowerCase() != 'f' || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input,textarea,select') || e.target.isContentEditable || $('#lupa')) return
  if (focoDe) { e.preventDefault(); return sal() }
  const id = [sel, abierto].find(i => P?.tramos.some(t => t.id == i)) || (P?.tramos.length == 1 ? P.tramos[0].id : null)
  if (id) { e.preventDefault(); enfoca(id) } else aviso('Selecciona un tramo (pasa el mouse o tócalo) y aprieta F', true)
})
function enfoca(id) {
  focoDe = id; focoK = ''
  let f = $('#foco')
  if (!f) {
    f = E('div'); f.id = 'foco'; document.body.append(f)
    addEventListener('keydown', ev => { if (ev.key == 'Escape' && focoDe && !$('#lupa')) { ev.stopPropagation(); sal() } }, true)
    setInterval(() => focoDe && pintaFoco(), 1500)
  }
  f.hidden = false; document.body.classList.add('enfocado'); anima(); pintaFoco()   // los clips de la mesa se pausan: solo corre el del Enfoque
}
function sal() { focoDe = null; const f = $('#foco'); if (f) { f.hidden = true; f.querySelectorAll('video').forEach(v => v.pause()); f.innerHTML = '' } document.body.classList.remove('enfocado'); anima() }
function pintaFoco() {
  const f = $('#foco'), t = P?.tramos.find(k => k.id == focoDe); if (!f || !t) return sal()
  const v0 = resu() || P.base, otras = P.imagenes.filter(x => !t.refs.includes(x.id))
  const k = JSON.stringify([ID(), t, v0.id, tIdi, P.imagenes.map(x => [x.id, x.nombre, x.archivo, x.apagada, x.estado])])
  if (k == focoK || f.querySelector('.tpr[data-edita]')) return; focoK = k
  const card = (x, dentro, i) => `<div class="fa${x.apagada ? ' muda' : ''}" data-id="${q(x.id)}"><img src="${U + x.archivo}" alt="" draggable="false"><div class="fp">${dentro ? `<span class="chip">@Image ${i + 1}</span>` : ''}<span>${q(x.nombre)}</span><b title="Número en el tablero">${nu(x.id)}</b></div>`
    + (dentro ? `<div class="fb"><label class="boton" title="Reemplazar la imagen">Reemplazar<input type="file" accept="image/png,image/jpeg,image/webp" hidden></label><button class="fm">${x.apagada ? 'Activar' : 'Silenciar'}</button><button class="fd">Desconectar</button></div>` : `<button class="fc" title="Conectar a ${q(t.id)}">+ Conectar</button>`) + '</div>'
  const refs = t.refs.map(im).filter(Boolean)
  f.innerHTML = `<div class="fh"><b>${q(t.id)}, ${q(t.nombre)}</b><span>${fs(t.t0)} a ${fs(t.t1)} s · ${refs.length} assets${t.gen ? ' · ' + q(MODN[t.gen.modelo]) + ' ' + q(t.gen.resolucion) : ''}</span><i></i><label class="boton">Subir asset nuevo<input type="file" accept="image/png,image/jpeg,image/webp" hidden class="fn"></label><button class="fs2">Salir (F o Esc)</button></div>
  <div class="fg"><div class="fv"><video playsinline preload="auto"></video><div class="ftl"><button class="fat" title="Cuadro atrás (←)" aria-label="Cuadro atrás">⏮</button><button class="fpp" title="Barra espaciadora">Pausa</button><button class="fad" title="Cuadro adelante (→)" aria-label="Cuadro adelante">⏭</button><button class="fbu" title="Repetir el tramo en bucle (L)"></button><button class="fso" title="Sonido (S)"></button><output></output><input type="range" class="frg" step="0.01" aria-label="Tiempo del tramo"><small>Espacio: pausa · ← →: cuadro a cuadro (Mayús: medio segundo) · L: bucle · S: sonido</small></div><p>${am(t)}</p><small>Doble clic en un asset para verlo en tamaño completo. Los números @Image siguen el orden de los assets de la derecha.</small>${cajaPrompt(t)}</div><div class="fr">${refs.length ? GRUPOS.map(([g, re]) => { const L = refs.map((x, i) => [x, i]).filter(([x]) => grupoA(x) == g); return L.length ? `<h4>${g} <small>${L.length}</small></h4><div class="fgr">${L.map(([x, i]) => card(x, true, i)).join('')}</div>` : '' }).join('') : '<p class="vacio">Este tramo no tiene assets. Conecta alguno de abajo o sube uno nuevo.</p>'}</div></div>
  <div class="fo"><b>Otros assets del tablero</b><div>${otras.map(x => card(x, false)).join('')}</div></div>`
  // El clip propio del tramo (tramos/SH01.mp4…, con su sonido) es liviano y hace bucle limpio; si no hay, el tramo dentro del video entero.
  const w = f.querySelector('video'), propio = t.clip && (!resu() || resu().id == 'animatic'), a0 = propio ? 0 : t.t0, a1 = propio ? t.t1 - t.t0 : Math.min(t.t1, v0.dur), mo = t.t0 - a0
  const rg = f.querySelector('.frg'), pp = f.querySelector('.fpp'), out = f.querySelector('.ftl output'), bu = f.querySelector('.fbu'), so = f.querySelector('.fso')
  let b = a1; rg.min = a0; rg.max = b
  const muestra = () => { rg.value = w.currentTime; out.textContent = `${fs(Math.max(0, w.currentTime - a0))} / ${fs(b - a0)} s  (${fs(w.currentTime + mo)} s del montaje)`; pp.textContent = w.paused ? 'Reproducir' : 'Pausa' }
  const pinta = () => {
    bu.setAttribute('aria-pressed', focoBucle); bu.textContent = focoBucle ? '⟳ Bucle: sí' : '⟳ Bucle: no'; w.loop = !!propio && focoBucle
    so.setAttribute('aria-pressed', focoSon); so.textContent = focoSon ? '🔊 Sonido' : '🔇 Sin sonido'; w.muted = !focoSon
  }
  const juega = () => w.play().catch(() => { if (!w.muted) { w.muted = true; w.play().catch(() => { }) } })   // si el navegador no deja sonar, arranca mudo
  w.onloadedmetadata = () => { if (propio) b = rg.max = w.duration; w.currentTime = a0 + .02; juega(); muestra() }
  w.ontimeupdate = () => {
    if (!propio && !w.paused && w.currentTime < a0 - .3) w.currentTime = a0 + .02
    else if (!propio && !w.paused && w.currentTime >= b - .06) { if (focoBucle) w.currentTime = a0 + .02; else { w.pause(); w.currentTime = b - .04 } }
    muestra()
  }
  w.onended = muestra
  w.onplay = w.onpause = muestra
  focoPP = () => { if (w.paused) { if (w.ended || w.currentTime >= b - .06) w.currentTime = a0 + .02; juega() } else w.pause() }
  focoPaso = d => { w.pause(); w.currentTime = Math.min(b - .01, Math.max(a0, w.currentTime + d)); muestra() }
  focoBu = () => { focoBucle = !focoBucle; pinta() }
  focoSo = () => { focoSon = !focoSon; pinta() }
  pp.onclick = focoPP; w.onclick = focoPP; bu.onclick = focoBu; so.onclick = focoSo; pinta()
  f.querySelector('.fat').onclick = () => focoPaso(-1 / 24); f.querySelector('.fad').onclick = () => focoPaso(1 / 24)
  rg.oninput = () => { w.pause(); w.currentTime = +rg.value; muestra() }
  baja(propio ? t.clip : v0.archivo).then(u => { if (w.isConnected) w.src = u })
  const con = r => cambia({ tipo: 'refs', nodo: t.id, refs: r }, '')
  f.querySelector('.fs2').onclick = sal
  manejaPrompt(f, () => { focoK = ''; pintaFoco() })
  f.querySelectorAll('.fa').forEach(c => {
    const id = c.dataset.id
    c.querySelector('img').ondblclick = () => lupa(im(id))
    c.querySelector('.fd')?.addEventListener('click', () => con(t.refs.filter(r => r != id)).then(ok => ok && aviso(`${nu(id)} desconectada de ${t.id}`)))
    c.querySelector('.fm')?.addEventListener('click', () => silencia(id))
    c.querySelector('.fc')?.addEventListener('click', () => con([...t.refs, id]).then(ok => ok && aviso(`${nu(id)} conectada a ${t.id}`)))
    c.querySelector('input')?.addEventListener('change', ev => sube(id, ev.target.files[0]))
  })
  f.querySelector('.fn').onchange = async ev => {
    const fi = ev.target.files[0]; if (!fi) return
    const j = await manda(`imagen?nombre=${encodeURIComponent(fi.name)}`, fi, ''); if (j?.id) await cambia({ tipo: 'refs', nodo: t.id, refs: [...P.tramos.find(x => x.id == t.id).refs, j.id] }, `Asset nuevo conectado a ${t.id}`)
  }
}
// ---------- Doble clic en una imagen: la ves en tamaño completo en una ventana flotante (rueda = zoom, arrastrar = mover).
$('#mesa').addEventListener('dblclick', e => {
  const n = e.target.closest('.ref'); if (!n || e.target.closest('.esq,.num,button')) return
  const x = im(n.dataset.id); if (!x) return
  e.preventDefault(); e.stopPropagation(); lupa(x)
})
function lupa(x) {
  $('#lupa')?.remove()
  const k = P.imagenes.indexOf(x) + 1
  const a = E('div', '', `<div class="lh"><b>${k}. ${q(x.nombre)}</b><small></small><button class="lf" title="Pantalla completa (F)">${PC} Pantalla completa</button><a class="boton" href="${U + x.archivo}" target="_blank" rel="noopener">Abrir original</a><button class="lx" aria-label="Cerrar">✕</button></div><div class="lv"><img src="${U + x.archivo}" alt="${q(x.nombre)}" draggable="false"></div>`)
  a.id = 'lupa'; document.body.append(a)
  const v = a.querySelector('.lv'), img = a.querySelector('img'); let z = 1, ox = 0, oy = 0
  const pon = () => img.style.transform = `translate(${ox}px,${oy}px) scale(${z})`
  img.onload = () => a.querySelector('small').textContent = `${img.naturalWidth} × ${img.naturalHeight}`
  const cierra2 = () => { if (document.fullscreenElement == a) document.exitFullscreen().catch(() => { }); a.remove(); removeEventListener('keydown', tecla, true) }
  const full = () => document.fullscreenElement == a ? document.exitFullscreen().catch(() => { }) : (a.requestFullscreen || a.webkitRequestFullscreen)?.call(a)?.catch?.(() => { })
  const tecla = ev => { if (ev.key == 'Escape' && !document.fullscreenElement) { ev.stopPropagation(); cierra2() } else if (ev.key.toLowerCase() == 'f') { ev.preventDefault(); full() } }
  a.querySelector('.lf').onclick = full
  addEventListener('keydown', tecla, true)
  a.querySelector('.lx').onclick = cierra2
  a.onclick = ev => { if (ev.target == a) cierra2() }
  v.onwheel = ev => { ev.preventDefault(); const r = v.getBoundingClientRect(), mx = ev.clientX - r.left - r.width / 2 - ox, my = ev.clientY - r.top - r.height / 2 - oy, f = Math.exp(-ev.deltaY * .0015), z2 = Math.max(1, Math.min(8, z * f)); ox -= mx * (z2 / z - 1); oy -= my * (z2 / z - 1); z = z2; if (z == 1) ox = oy = 0; pon() }
  v.ondblclick = () => { z = 1; ox = oy = 0; pon() }
  v.onpointerdown = ev => { const x0 = ev.clientX - ox, y0 = ev.clientY - oy; v.setPointerCapture(ev.pointerId); v.onpointermove = m => { ox = m.clientX - x0; oy = m.clientY - y0; pon() }; v.onpointerup = () => v.onpointermove = null }
}
// ---------- Escalar nodos con la esquina de abajo a la derecha (como Spaces) y mover el video unido por su título.
// El tamaño es de cada pantalla: se guarda en este navegador, no cambia el tablero de los demás.
const ESC = () => { try { return JSON.parse(localStorage['esc:' + ID()] || '{}') } catch (e) { return {} } }
const guardaEsc = (k, v) => { const m = ESC(); if (v == null) delete m[k]; else m[k] = v; localStorage['esc:' + ID()] = JSON.stringify(m) }
// Tramos: su tamaño se guarda en el tablero (3.er número de su posición, en %); el video unido, en este navegador.
const esTr = k => P.tramos.some(t => t.id == k)
const tam = k => esTr(k) ? (TAMV[k] ?? (P.pos?.[k]?.[2] || 100) / 100) : ESC()[k] || 1
const TAMV = {}
function escala(e, k) { const s = tam(k); e.style.transformOrigin = '0 0'; e.style.transform = s == 1 ? '' : `scale(${s})`; e.style.zIndex = s > 1 ? 3 : '' }
addEventListener('pointerdown', e => {   // en window: corre antes que el arrastre de nodos (que está en document)
  const h = e.target.closest?.('#mundo .esq'), u = !h && e.button == 0 && e.target.closest('#mundo .uni > h3')
  if (!h && !u) return
  if (u && e.target.closest('button')) return
  e.stopImmediatePropagation(); e.preventDefault()
  const n = (h || u).closest('.tr,.uni'), k = n.dataset.k || n.dataset.id, s0 = tam(k), w0 = n.offsetWidth
  const l0 = n.offsetLeft, t0 = n.offsetTop, xy0 = ESC()[k + ':xy'] || [0, 0], x0 = e.clientX, y0 = e.clientY
  let dx = 0, dy = 0
  const mv = v => {
    dx = (v.clientX - x0) / X.z; dy = (v.clientY - y0) / X.z
    if (h) { const s = Math.round(Math.max(.5, Math.min(6, s0 + Math.max(dx, dy * 16 / 9) / w0)) * 100) / 100; if (esTr(k)) TAMV[k] = s; else guardaEsc(k, s); escala(n, k); if (n.matches('.tr')) cables() }
    else { n.style.left = l0 + dx + 'px'; n.style.top = t0 + dy + 'px' }
  }
  const fin = () => {
    removeEventListener('pointermove', mv); removeEventListener('pointerup', fin); if (u && (dx || dy)) guardaEsc(k + ':xy', [xy0[0] + dx, xy0[1] + dy]); arr = true; setTimeout(() => arr = false, 0)
    if (h && esTr(k) && TAMV[k] != null) { const p = P.pos?.[k] || [0, 0], s = TAMV[k]; cambia({ tipo: 'pos', nodo: k, xy: [p[0], p[1], Math.round(s * 100)] }, '').finally(() => delete TAMV[k]) }
  }
  addEventListener('pointermove', mv); addEventListener('pointerup', fin)
}, true)
document.addEventListener('dblclick', e => {
  const h = e.target.closest('#mundo .esq'); if (!h) return; e.stopPropagation(); const n = h.closest('.tr,.uni'), k = n.dataset.k || n.dataset.id
  if (esTr(k)) { const p = P.pos?.[k] || [0, 0]; return cambia({ tipo: 'pos', nodo: k, xy: [p[0], p[1]] }, 'Tamaño original') }
  guardaEsc(k, null); escala(n, k); cables()
}, true)
// ---------- Asistente, como el de Magnific: eliges modelo, escribes, y la respuesta aparece aquí.
// Claude contesta por las notas del tablero (le llegan al instante mientras su chat está abierto). Los modelos locales vendrán después.
const LLM = [['claude', 'Claude Opus 5.5', 'Te contesta aquí mismo; nada que cueste se lanza sin tu sí'], ['qwen', 'Qwen (local)', 'Próximamente: corre en esta compu']]
let asisDe = null, llm = 'claude'
function asistente(o) {
  asisDe = o
  let a = $('#asis')
  if (!a) {
    a = E('div', '', `<div class="ah"><b>Asistente</b><button class="am"></button><button class="ax" aria-label="Cerrar">✕</button></div><div class="amenu" hidden></div><div class="ahilo"></div><div class="achip"></div><textarea rows="3"></textarea><div class="apie"><small>Enter envía · Shift+Enter nueva línea</small><button class="aen" aria-label="Enviar">↑</button></div>`)
    a.id = 'asis'; a.hidden = true; $('#mesa').append(a)
    a.addEventListener('pointerdown', e => e.stopPropagation()); a.addEventListener('wheel', e => e.stopPropagation()); a.addEventListener('dblclick', e => e.stopPropagation())
    a.querySelector('.ax').onclick = () => a.hidden = true
    a.querySelector('.am').onclick = () => { const m = a.querySelector('.amenu'); m.hidden = !m.hidden }
    a.querySelector('.amenu').innerHTML = LLM.map(([k, n, s]) => `<button data-k="${k}" ${k != 'claude' ? 'disabled' : ''}><b>${n}</b><small>${s}</small></button>`).join('')
    a.querySelectorAll('.amenu button').forEach(b => b.onclick = () => { llm = b.dataset.k; a.querySelector('.amenu').hidden = true; pintaAsis() })
    const ta = a.querySelector('textarea'), envia = async () => {
      const s = ta.value.trim(), o = asisDe; if (!s || !o) return ta.focus()
      ta.value = ''; const ok = await cambia({ tipo: o.tipo || 'nota', nodo: o.nodo, texto: (o.pre || '') + s }, ''); if (!ok) ta.value = s
      if (ok && o.pre) asisDe = { nodo: P.base.id, chip: 'Todo el tablero' }
      pintaAsis()
    }
    ta.onkeydown = e => { if (e.key == 'Enter' && !e.shiftKey) { e.preventDefault(); envia() } else if (e.key == 'Escape') a.hidden = true }
    a.querySelector('.aen').onclick = envia
    setInterval(() => { if (!a.hidden) pintaAsis() }, 2500)
  }
  a.hidden = false; a.querySelector('textarea').placeholder = o.ph || 'Escríbele a Claude…'; pintaAsis(); a.querySelector('textarea').focus()
}
function pintaAsis() {
  const a = $('#asis'); if (!a || a.hidden) return
  a.querySelector('.am').innerHTML = `${LLM.find(x => x[0] == llm)[1]} ▾`
  a.querySelector('.achip').innerHTML = asisDe?.chip ? `<span>${q(asisDe.chip)}</span>` : ''
  const L = cam.filter(c => ['nota', 'pedido'].includes(c.tipo)).slice(-40)
  const h = L.map(c => `<div class="yo"><small>${q(donde(c))}${c.por ? ' · ' + q(c.por) : ''}</small>${q(c.texto)}</div>` + (c.respuesta ? `<div class="cl"><small>Claude</small>${q(c.respuesta)}</div>` : c.estado == 'hecho' ? `<div class="cl"><small>Claude</small>Hecho.</div>` : `<div class="cl espera"><small>Claude</small>Leyendo…</div>`)).join('') || '<p class="vacio">Pídeme lo que necesites del tablero: un nodo nuevo, revisar el prompt de un tramo, qué assets faltan…</p>'
  const hi = a.querySelector('.ahilo'); if (hi.dataset.h != h) { hi.dataset.h = h; hi.innerHTML = h; hi.scrollTop = hi.scrollHeight }
}
// Silenciar una imagen (como el mute de Comfy): sigue en el tablero, pero no se usa.
function silencia(id) { const x = im(id); if (x) cambia({ tipo: 'apagar', nodo: id, valor: !x.apagada }, x.apagada ? `${nu(id)} activada` : `${nu(id)} silenciada: no se usa`) }
addEventListener('keydown', e => {
  if (e.key.toLowerCase() != 'm' || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input,textarea,select') || e.target.isContentEditable) return
  const id = $('#panel').hidden ? sel : abierto; if (id && im(id)) { e.preventDefault(); silencia(id) }
})
// Doble clic en un lugar vacío: el buscador se abre ahí y la imagen que subas queda en ese punto.
let sitio = null
$('#mesa').addEventListener('dblclick', e => {
  if (document.body.dataset.v != 'mesa' || e.target.closest('.nd,#mando,#busca,#videos,button,#tijera,.regla')) return
  e.preventDefault(); abreB('todo', e)
})
function abreB(f = 'todo', at = null) {
  let b = $('#busca')
  if (!b) {
    b = E('div', '', `<label class="bq">${'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>'}<input placeholder="Buscar" aria-label="Buscar" autocomplete="off"></label><div class="chips">${[['todo', 'Todo'], ['Tramos', 'Tramos'], ['Imágenes', 'Imágenes'], ['Modelos de video', 'Modelos'], ['Herramientas', 'Herramientas']].map(([v, n]) => `<button data-f="${v}">${n}</button>`).join('')}</div><div class="bl2"></div><h4>Tableros</h4><div class="tg"></div><div class="bpie"><span><kbd>N</kbd> Abrir</span><span><kbd>↑↓</kbd> Navegar</span><span><kbd>⏎</kbd> Elegir</span><span><kbd>Esc</kbd> Cerrar</span></div>`)
    b.id = 'busca'; b.hidden = true; $('#mesa').append(b)
    const inp = b.querySelector('input')
    inp.oninput = () => { selB = 0; pintaB() }
    inp.onkeydown = e => {
      if (e.key == 'ArrowDown' || e.key == 'ArrowUp') { e.preventDefault(); selB = Math.max(0, Math.min(itB.length - 1, selB + (e.key == 'ArrowDown' ? 1 : -1))); pintaB() }
      else if (e.key == 'Enter') { e.preventDefault(); usaB(selB) }
      else if (e.key == 'Escape') { e.preventDefault(); cierraB() }
    }
    b.querySelectorAll('.chips button').forEach(c => c.onclick = () => { filB = c.dataset.f; selB = 0; b.querySelectorAll('.chips button').forEach(y => y.classList.toggle('on', y == c)); pintaB(); inp.focus() })
    b.addEventListener('pointerdown', e => e.stopPropagation()); b.addEventListener('wheel', e => e.stopPropagation())
  }
  filB = f; selB = 0; b.querySelector('input').value = ''
  b.querySelectorAll('.chips button').forEach(y => y.classList.toggle('on', y.dataset.f == f))
  const yo = proyDe(LISTA.find(x => x.id == ID()) || {})
  const L = [...LISTA].sort((a, c) => (proyDe(c) == yo) - (proyDe(a) == yo))
  b.querySelector('.tg').innerHTML = L.map(x => `<button class="tc${x.id == ID() ? ' on' : ''}" data-id="${q(x.id)}">${x.vista ? `<video src="/t/${q(x.id)}/${q(x.vista)}" muted loop playsinline preload="none"></video>` : '<i></i>'}<span>${q(x.titulo)}</span><small>${q(proyDe(x))}</small></button>`).join('')
  b.querySelectorAll('.tc').forEach(c => c.onclick = () => { cierraB(); if (c.dataset.id != ID()) carga(c.dataset.id) })
  sitio = at && { clientX: at.clientX, clientY: at.clientY, target: $('#mesa') }
  if (at && innerWidth > 900) {
    const m = $('#mesa').getBoundingClientRect(), w = Math.min(420, innerWidth - 100)
    Object.assign(b.style, { left: Math.max(76, Math.min(at.clientX - m.left + 12, m.width - w - 12)) + 'px', top: Math.max(12, Math.min(at.clientY - m.top - 24, m.height * .35)) + 'px', transform: 'none' })
  } else b.removeAttribute('style')
  b.hidden = false; pintaB(); b.querySelector('input').focus()
  b.querySelectorAll('.tc video').forEach(v => v.play().catch(() => { }))
}
{
  const bb = E('button', '', 'Buscar'); bb.id = 'bbus'; bb.title = 'Buscar y agregar (tecla N)'; bb.setAttribute('aria-label', 'Buscar y agregar')
  const bk = E('button', ''); bk.id = 'bcorta'; bk.title = 'Cortar en tramos (C en la línea de tiempo)'; bk.setAttribute('aria-label', 'Cortar en tramos'); bk.innerHTML = TIJ
  bk.onclick = () => $('#kk') ? $('#kk').click() : cortando && aviso('Ya estás cortando: usa la barra de abajo')
  const bn = E('button', ''); bn.id = 'bnotas'; bn.title = 'Notas y pedidos para Claude'; bn.setAttribute('aria-label', 'Notas para Claude'); bn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16v11H9l-5 4z"/></svg>'
  bn.title = 'Asistente (Claude)'; bn.setAttribute('aria-label', 'Asistente')
  bn.onclick = () => { if ($('#asis') && !$('#asis').hidden) return $('#asis').hidden = true; const t = P.tramos.find(k => k.id == abierto); asistente({ nodo: t ? t.id : P.base.id, chip: t ? t.id : 'Todo el tablero' }) }
  const fl = (id, t, d) => { const b = E('button', '', `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`); b.id = id; b.title = t; b.setAttribute('aria-label', t); b.disabled = true; return b }
  const bd = fl('bdes', 'Deshacer (Ctrl+Z)', 'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3'), br = fl('breh', 'Rehacer (Ctrl+Y)', 'M15 14l5-5-5-5M20 9H10a6 6 0 0 0 0 12h3')
  bd.onclick = () => deshace(false); br.onclick = () => deshace(true)
  const sp = E('span', 'sep'); $('#mando').prepend(bb, bk, bn, bd, br, sp)
  bb.onclick = e => { e.stopPropagation(); $('#busca') && !$('#busca').hidden ? cierraB() : abreB() }
}
document.addEventListener('pointerdown', e => { if (!e.target.closest?.('#busca,#bbus')) cierraB() })
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input,textarea,select') || e.target.isContentEditable || document.body.dataset.v != 'mesa' || !$('#grande').hidden || !$('#visor').hidden) return
  if ((e.key == 'n' || e.key == 'N' || e.key == '/') && !cortando) { e.preventDefault(); abreB() }
})
addEventListener('keyup', e => { if (e.key == ' ' && e.target.closest?.('button') && ['mesa', 'montaje'].includes(document.body.dataset.v) && $('#visor').hidden) e.preventDefault() })
// ---------- guion y prompt
function guion() {
  const g = $('#guion'), r = E('div', 'gr')
  g.innerHTML = '<h2>Imágenes, en orden de carga</h2>'
  P.imagenes.forEach(x => { const e = tarjeta(x); e.tabIndex = 0; e.setAttribute('role', 'button'); e.setAttribute('aria-label', `Imagen ${nu(x.id)}, ${x.nombre}`); e.onclick = () => abre(x.id); e.onkeydown = k => { if (k.key == 'Enter' || k.key == ' ') { k.preventDefault(); abre(x.id) } }; r.append(e) })
  g.append(r, E('h2', '', 'Segundo a segundo'))
  P.tramos.forEach(t => {
    const e = E('div', 'gt', `<div class="s">${fs(t.t0)} a ${fs(t.t1)}<small>segundos</small></div><img src="${U + t.cuadro}" alt="Rodaje ${q(t.id)}"><div><h3>${q(t.id)}, ${q(t.nombre)}</h3><p>${am(t)}</p>${mini(t)}<button class="edit">Editar y notas${pend(t.id).length ? ` <b class="cnt">${pend(t.id).length}</b>` : ''}</button></div>`)
    e.querySelector('img').onclick = () => visor(U + t.cuadro, `${rodaje()}, ${t.id}`, t.id)
    e.querySelector('.edit').onclick = () => abre(t.id)
    e.querySelectorAll('.mini button').forEach(b => b.onclick = () => abre(b.dataset.id))
    g.append(e)
  })
}
const LAP = '<button class="lapiz">Editar</button>'
function prompt_() {
  const g = $('#prompt'), d = E('div', 'dos'); g.innerHTML = ''
  for (const [l, n] of [['es', 'Español'], ['en', 'Inglés, el que se lanza']]) { const c = E('div', '', `<h2>${n}</h2>`); bloques(l).forEach((b, k) => { const e = E('div', 'bl', b + LAP); e.dataset.l = l; e.dataset.k = k; c.append(e) }); enlaza(c); d.append(c) }
  g.append(d)
}
document.addEventListener('click', e => { const c = e.target.closest('.ch'); if (c) abre(c.dataset.id) })
document.addEventListener('keydown', e => { const c = e.target.closest?.('.ch'); if (c && (e.key == 'Enter' || e.key == ' ')) { e.preventDefault(); abre(c.dataset.id) } })
// Escape cierra el panel (si no hay visor ni video grande encima) y el foco vuelve a quien lo abrió
addEventListener('keydown', e => { if (e.key != 'Escape' || $('#panel').hidden || !$('#visor').hidden || !$('#grande').hidden || e.target.closest?.('textarea,input,select')) return; foco(null); cierra() })
let volver = null
// ---------- panel
function cierra() { const vv = volver; volver = null; if (vv && document.contains(vv) && $('#panel').contains(document.activeElement)) vv.focus(); $('#panel').hidden = true; abierto = null; zonaPend = null; delete $('#panel').dataset.img; document.body.classList.remove('conpanel') }
let zonaPend = null
function abre(id) {
  const x = im(id), t = P.tramos.find(k => k.id == id), v = id == P.base.id ? P.base : P.resultados.find(k => k.id == id); if (!x && !t && !v) return
  if (abierto && $('#nota')) borrador[abierto] = $('#nota').value
  const deTeclado = $('#panel').hidden && document.activeElement?.matches?.(':focus-visible'); if ($('#panel').hidden) volver = document.activeElement
  foco(id); abierto = id
  const p = $('#panel'), src = U + (x ? x.archivo : t ? t.cuadro : v.archivo), tit = x ? x.nombre : t ? t.id + ', ' + t.nombre : donde({ nodo: id }), nom = x ? `${nu(id)}. ${x.nombre}` : t ? `${rodaje()}, ${t.id}` : tit
  if (zonaPend && zonaPend.nodo != id) zonaPend = null
  const zp = zonaPend
  p.hidden = false; document.body.classList.add('conpanel'); p.scrollTop = 0
  if (x) p.dataset.img = id; else delete p.dataset.img
  const seg = zp ? zp.segundo : null
  p.innerHTML = `<h2>${x ? `<span class="numero">${nu(id)}</span>` : ''}<span>${q(tit)}</span><button class="x">Cerrar</button></h2>`
    + (v ? `<video class="g" src="${src}" controls playsinline></video><div>${fs(v.dur)} s, ${v.w} × ${v.h}${v.costo != null ? `, ${v.costo} créditos` : ''}</div><div class="fila"><label class="boton">Subir versión de video<input type="file" id="subev" accept="video/*"></label></div>` : `<img class="g" src="${src}" alt="">`)
    + (x ? `<div>${estadoRef(x)}</div><div class="acc" role="group" aria-label="Estado de la imagen">${[['listo', 'Lista'], ['revisar', 'Por revisar'], ['quitar', 'Quitar']].map(([e, n]) => `<button data-e="${e}" class="${x.estado == e ? 'on' : ''}" aria-pressed="${x.estado == e}">${n}</button>`).join('')}</div><div class="fila"><button class="mute${x.apagada ? ' on' : ''}" aria-pressed="${!!x.apagada}">${x.apagada ? 'Silenciada: activar otra vez' : 'Silenciar (no se usa)'}</button><small>Tecla M. Queda en el tablero, pero no viaja a ninguna generación.</small></div><div class="fila"><label for="pos">Orden de carga</label><select id="pos">${P.imagenes.map((k, i) => `<option ${k.id == id ? 'selected' : ''}>${i + 1}</option>`).join('')}</select><i></i>${['localhost', '127.0.0.1'].includes(location.hostname) || document.body.classList.contains('director') ? '<button class="ps">Editar en Photoshop</button>' : x.ia ? `<a class="boton ps2" href="np-photoshop:${encodeURIComponent(x.ia)}">Editar en Photoshop</a>` : ''}${x.ia ? `<div class="donde"><small>Archivo final, se guarda aquí con el mismo nombre</small><code title="${q(x.ia)}">${q(x.ia.split(/KFC_Assets\\/)[1] || x.ia)}</code><button class="ruta">Copiar ruta</button></div>` : ''}<label class="boton">Reemplazar imagen<input type="file" accept="image/png,image/jpeg,image/webp"></label></div><div class="fila"><label for="pedido"><b>Pedir imagen nueva</b></label></div><textarea id="pedido" placeholder="Cómo debe quedar la imagen"></textarea><div class="fila"><button class="pide">Mandar pedido a Claude</button><i></i><button class="elim">Eliminar referencia</button></div><small>Claude la prepara en Magnific y te dice el costo. Solo genera con tu sí en el chat.</small>`
      : t ? `<div>${fs(t.t0)} a ${fs(t.t1)} segundos</div>${t.clip ? `<div class="fila"><a class="boton" href="${U + t.clip}" download="${q(t.id)}.mp4" target="_blank" rel="noopener">Descargar ${q(t.id)}.mp4 (este tramo del ${rodaje().toLowerCase()})</a></div>` : ''}<div class="gen"><div><small>Modelo para generar</small><b>${t.gen ? `${MODN[t.gen.modelo]} · ${t.gen.resolucion}` : 'Sin elegir'}</b></div><button class="gmod">Elegir modelo</button><button class="glanza">Pedir a Claude</button></div><div class="ed" data-t="${q(id)}" data-c="desc"><p>${am(t)}</p>${LAP}</div>${mini(t)}<div class="fila"><b>Imágenes de este tramo</b></div><div class="toggles">${P.imagenes.map((k, i) => `<button data-r="${k.id}" class="${t.refs.includes(k.id) ? 'on' : ''}" aria-pressed="${t.refs.includes(k.id)}" title="${q(k.nombre)}">${i + 1}</button>`).join('')}</div>` : '')
    + `<div class="fila"><label for="nota"><b>${zp ? 'Nota para la zona marcada' : 'Nota para Claude'}</b></label></div><textarea id="nota" placeholder="Qué cambio en ${zp ? 'esta zona' : x ? 'esta imagen' : t ? 'este tramo' : 'este video'}"></textarea>${v ? '<label class="fila"><input type="checkbox" id="conseg" checked> Con el segundo en que está el video</label>' : ''}<div class="fila"><button class="lap">Dejar nota</button>${v ? '' : '<button class="mz">Marcar una zona</button>'}</div><div class="ns"></div>`
    + (t ? `<div class="fila"><b>Texto del prompt</b><i></i>${['es', 'en'].map(l => `<button data-l="${l}" class="${idioma == l ? 'elegido' : ''}">${l == 'es' ? 'Español' : 'Inglés'}</button>`).join('')}</div>${t.bloques.map(b => `<div class="bl" data-l="${idioma}" data-k="${b}">${bloques(idioma)[b] || ''}${LAP}</div>`).join('')}` : '')
  cam.filter(c => c.nodo == id).reverse().forEach(c => p.querySelector('.ns').append(tarjCambio(c, true)))
  enlaza(p)
  const ta = p.querySelector('#nota'); ta.value = borrador[id] || ''; ta.oninput = () => borrador[id] = ta.value
  p.querySelector('.x').onclick = () => { foco(null); cierra() }
  if (!v) { p.querySelector('.g').onclick = () => visor(src, nom, id); p.querySelector('.mz').onclick = () => visor(src, nom, id, true) }
  p.querySelector('.lap').onclick = async () => {
    const txt = ta.value.trim(); if (!txt) return ta.focus()
    const d = { tipo: 'nota', nodo: id, texto: txt }
    if (zp) { d.zona = zp.zona; d.src = zp.src; if (seg != null) d.segundo = seg }
    else if (v && p.querySelector('#conseg').checked) d.segundo = p.querySelector('video').currentTime
    const z = zonaPend; zonaPend = null; borrador[id] = ''; ta.value = ''
    if (!await cambia(d, 'Nota guardada')) { zonaPend = z; borrador[id] = txt; abierto = null; abre(id) }
  }
  if (v) p.querySelector('#subev').onchange = e => subeVideo(e.target.files[0])
  if (t) {
    p.querySelector('.gmod').onclick = e => { e.stopPropagation(); abreB('Modelos de video') }
    p.querySelector('.glanza').onclick = () => {
      if (!t.gen) return aviso('Elige primero el modelo del tramo', true)
      const n = t.refs.filter(r => !im(r)?.apagada).map(r => nu(r)).join(', ') || 'ninguna'
      cambia({ tipo: 'nota', nodo: t.id, texto: `Pedido de lanzamiento: ${t.id} con ${MODN[t.gen.modelo]} ${t.gen.resolucion}, ${fs(t.t1 - t.t0)} s, imágenes ${n}. Claude revisa el prompt y las referencias, me muestra el costo y espera mi «Sí, lánzalo» antes de gastar.` }, 'Pedido enviado: Claude lo revisa antes de lanzar')
    }
  }
  if (x) {
    const d = p.querySelector('#pedido'); d.value = borrador['pedido ' + id] || ''; d.oninput = () => borrador['pedido ' + id] = d.value
    const ps = p.querySelector('.ps'); if (ps) ps.onclick = () => manda('photoshop/' + id, '', 'Abriendo Photoshop. Al guardar, la imagen se actualiza aquí.')
    const rt = p.querySelector('.ruta'); if (rt) rt.onclick = async () => { try { await navigator.clipboard.writeText(x.ia); aviso('Ruta copiada. Ábrela en el Drive, edita y guarda con el mismo nombre.') } catch (e) { aviso(x.ia, true) } }
    const p2 = p.querySelector('.ps2'); if (p2) p2.onclick = () => setTimeout(() => aviso('Si no se abrió Photoshop, instala una vez «Photoshop del tablero» en esta compu (René te lo pasa).', false), 1500)
    p.querySelector('.elim').onclick = e => elimina(id, e.currentTarget)
    p.querySelector('.mute').onclick = () => silencia(id)
    p.querySelector('.pide').onclick = async () => { const s = d.value.trim(); if (!s) return d.focus(); borrador['pedido ' + id] = ''; if (!await cambia({ tipo: 'pedido', nodo: id, texto: s }, 'Pedido enviado')) borrador['pedido ' + id] = s }
  }
  p.querySelectorAll('[data-e]').forEach(b => b.onclick = () => cambia({ tipo: 'estado', nodo: id, valor: b.dataset.e }))
  if (x) { p.querySelector('#pos').onchange = e => mueve(id, +e.target.value); p.querySelector('input[type=file]').onchange = e => sube(id, e.target.files[0]) }
  p.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { const r = b.dataset.r; cambia({ tipo: 'refs', nodo: id, refs: t.refs.includes(r) ? t.refs.filter(k => k != r) : [...t.refs, r] }) })
  p.querySelectorAll('button[data-l]').forEach(b => b.onclick = () => { idioma = b.dataset.l; abre(id) })
  p.querySelectorAll('.mini button').forEach(b => b.onclick = () => abre(b.dataset.id))
  if (deTeclado) p.querySelector('.x').focus()
}
// ---------- visor a escala real
let Z = { z: 1, x: 0, y: 0 }, vis = null
const VI = E('img'); VI.alt = ''; $('#hojaimg').append(VI)
function pz() {
  $('#hojaimg').style.transform = `translate(${Z.x}px,${Z.y}px) scale(${Z.z})`
  $('#vi').textContent = `${VI.naturalWidth} × ${VI.naturalHeight} px, al ${Math.round(Z.z * devicePixelRatio * 100)} %`
  document.querySelectorAll('.zona').forEach(k => k.style.borderWidth = 3 / Z.z + 'px')
}
function fit() { const l = $('#lienzo').getBoundingClientRect(); Z.z = Math.min(l.width / VI.naturalWidth, l.height / VI.naturalHeight); Z.x = (l.width - VI.naturalWidth * Z.z) / 2; Z.y = (l.height - VI.naturalHeight * Z.z) / 2; pz() }
function marca(b) { $('#lienzo').classList.toggle('marca', b); $('#vmarca').classList.toggle('on', b) }
function visor(src, n, nodo, m, segundo = null) { vis = { src, nodo, segundo }; $('#visor').hidden = false; $('#vn').textContent = n; marca(!!m); zonas(); VI.onload = fit; VI.src = ''; VI.src = src }
function zonas() {
  document.querySelectorAll('.zona').forEach(e => e.remove())
  cam.filter(c => c.zona && c.estado == 'pendiente' && U + c.src == vis.src).forEach(c => { const e = E('div', 'zona'), [a, b, w, h] = c.zona; e.style.cssText = `left:${a * 100}%;top:${b * 100}%;width:${w * 100}%;height:${h * 100}%`; $('#hojaimg').append(e) })
}
gestos($('#lienzo'), Z, pz, .05, 12, () => !$('#lienzo').classList.contains('marca'))
const cv = () => $('#visor').hidden = true
$('#vmarca').onclick = () => marca(!$('#vmarca').classList.contains('on')); $('#vfit').onclick = fit; $('#vx').onclick = cv
$('#v1').onclick = () => { const l = $('#lienzo').getBoundingClientRect(); zoom(Z, 1 / devicePixelRatio / Z.z, l.width / 2, l.height / 2, .05, 12); pz() }
// Anterior y siguiente: imágenes con imágenes, cortes con cortes.
function otraImagen(d) {
  const { nodo, src } = vis, r = P.resultados.find(x => x.id == nodo), L = im(nodo) ? P.imagenes : P.tramos
  const k = im(nodo) ? L.findIndex(x => x.id == nodo) : r ? L.findIndex(t => U + r.cuadros?.[t.id] == src) : L.findIndex(t => t.id == nodo)
  if (k < 0) return
  const x = L[(k + d + L.length) % L.length]
  if (im(nodo)) { visor(U + x.archivo, `${nu(x.id)}. ${x.nombre}`, x.id); if (!$('#panel').hidden && im(abierto)) abre(x.id) }
  else if (r) visor(U + r.cuadros[x.id], `Resultado ${r.nombre}, ${x.id}`, r.id, false, x.cuadro_s)
  else visor(U + x.cuadro, `${rodaje()}, ${x.id}`, x.id)
}
$('#lienzo').insertAdjacentHTML('beforeend', FL); flechas($('#lienzo'), otraImagen)
$('#lienzo').querySelectorAll('.fl').forEach(b => b.onpointerdown = e => e.stopPropagation())
addEventListener('keydown', e => {
  if ($('#visor').hidden) return
  if (e.key == 'Escape') cv()
  else if (e.key == 'ArrowLeft' || e.key == 'ArrowRight') { e.preventDefault(); otraImagen(e.key == 'ArrowLeft' ? -1 : 1) }
})
$('#lienzo').addEventListener('pointerdown', e => {
  if (!$('#lienzo').classList.contains('marca')) return
  const r = VI.getBoundingClientRect(), k = v => Math.min(1, Math.max(0, v)), f = v => [k((v.clientX - r.left) / r.width), k((v.clientY - r.top) / r.height)], a = f(e), z = E('div', 'zona')
  let b
  $('#hojaimg').append(z)
  const caja = () => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])]
  const mv = v => { b = f(v); const c = caja(); z.style.cssText = `border-width:${3 / Z.z}px;left:${c[0] * 100}%;top:${c[1] * 100}%;width:${c[2] * 100}%;height:${c[3] * 100}%` }
  const up = () => {
    removeEventListener('pointermove', mv); removeEventListener('pointerup', up)
    if (!b || caja()[2] < .01) return z.remove()
    zonaPend = { nodo: vis.nodo, src: vis.src.slice(U.length), segundo: vis.segundo, zona: caja() }; marca(false); cv(); abre(vis.nodo); $('#nota').focus()
  }
  addEventListener('pointermove', mv); addEventListener('pointerup', up)
})
// ---------- arranque
function todo() { mesa(); guion(); prompt_(); montaje() }
function vista(v) { if (v != 'montaje') paraM(); document.body.dataset.v = v; document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.v == v)); if (v == 'mesa') { mesa(); encaja(); if (innerWidth < 800) { X.z = .3; X.x = 16 - C0 * .3; X.y = 20; tocado = true; ver() } } else { vids.forEach(w => w.pause()); anima() } }
$('#vistas').onclick = e => e.target.dataset.v && vista(e.target.dataset.v)
async function carga(id) {
  selector(id); U = `/t/${id}/`; await trae(id); Object.values(blobs).forEach(b => b.then(u => u.startsWith('blob:') && URL.revokeObjectURL(u))); blobs = {}; RX = {}; TX = {}; T = 0; sel = null; sonido = P.base.id; verId = null; cierra()
  tocado = false
  const m = P.meta; $('#meta').textContent = [m.modelo, m.resolucion, m.duracion, m.lanzamiento].filter(Boolean).join(', ')
  document.title = P.titulo + ' ' + P.version
  guion(); prompt_(); await montaje(); if (!P.montaje && document.body.dataset.v == 'montaje') document.body.dataset.v = 'mesa'; vista(document.body.dataset.v || (innerWidth < 800 ? 'guion' : 'mesa')); history.replaceState(0, '', '#' + id)
}
// Intro: partículas de colores que corren por un infinito; una vez por sesión, se salta con un toque.
function intro() {
  try { if (sessionStorage.intro || matchMedia('(prefers-reduced-motion: reduce)').matches) return; sessionStorage.intro = 1 } catch (e) { return }
  const d = E('div', '', '<canvas></canvas><b>Tablero de hojas</b><small>Toca para entrar</small>'); d.id = 'intro'; document.body.append(d)
  const c = d.querySelector('canvas'), x = c.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1)
  const col = ['#8b87ff', '#5fd39a', '#ff6fb5', '#4cc9f0', '#ffd84a', '#c2a8ff']
  const N = innerWidth < 700 ? 500 : 1100, ps = Array.from({ length: N }, () => ({ t: Math.random() * Math.PI * 2, v: .25 + Math.random() * .5, o: (Math.random() - .5) * .16, s: .6 + Math.random() * 1.8, c: col[Math.random() * col.length | 0] }))
  let w, h, a, vivo = true
  const tam = () => { w = c.width = innerWidth * dpr; h = c.height = innerHeight * dpr; a = Math.min(w * .36, h * .55) }
  tam(); addEventListener('resize', tam)
  const t0 = performance.now()
  const cuadro = now => {
    if (!vivo) return
    const s = (now - t0) / 1000, e = 1 - Math.pow(1 - Math.min(1, s / 1.4), 3)
    x.globalCompositeOperation = 'source-over'; x.fillStyle = 'rgba(11,11,13,.2)'; x.fillRect(0, 0, w, h)
    x.globalCompositeOperation = 'lighter'
    for (const p of ps) {
      p.t += p.v * .016 * 2.2
      const sn = Math.sin(p.t), cs = Math.cos(p.t), k = 1 + sn * sn, r = a * (1 + p.o)
      const px = w / 2 + (r * cs / k) * e, py = h / 2 + (r * sn * cs / k) * e
      x.fillStyle = p.c; x.globalAlpha = .55; x.beginPath(); x.arc(px, py, p.s * dpr, 0, 7); x.fill()
    }
    x.globalAlpha = 1
    requestAnimationFrame(cuadro)
  }
  requestAnimationFrame(cuadro); requestAnimationFrame(() => d.classList.add('va'))
  const fin = () => { if (d.classList.contains('fin')) return; d.classList.add('fin'); setTimeout(() => { vivo = false; removeEventListener('resize', tam); d.remove() }, 650) }
  d.onclick = fin; setTimeout(fin, 3200)
}
addEventListener('tablero', async () => {
  intro()
  await document.fonts.load('16px Geist')
  LISTA = await (await fetch('/api/lista')).json(); const h = location.hash.slice(1)
  const ps = [...new Set(LISTA.map(proyDe))]
  $('#proy').innerHTML = ps.map(p => `<option>${q(p)}</option>`).join('')
  $('#proy').hidden = ps.length < 2
  $('#proy').onchange = e => carga(LISTA.find(x => proyDe(x) == e.target.value).id)
  $('#cual').onchange = e => carga(e.target.value)
  await carga(LISTA.some(x => x.id == h) ? h : LISTA[0].id)
})
new ResizeObserver(() => { if (P && !tocado) encaja() }).observe($('#mesa'))

// Proyectos: KFC, El Baúl de Darwin… Cada tablero dice el suyo en meta.proyecto (o meta.cliente) y su grupo
// en meta.grupo (p. ej. «EP01 · SEQ03 · 11 POV»). Sin grupo, el grupo es la primera palabra del título (Buzo, Minotauro…).
let LISTA = []
const rodaje = () => P?.meta?.base || 'Rodaje'   // en el Baúl el video base es el animatic
const proyDe = x => x.meta?.proyecto || x.meta?.cliente || 'Sin proyecto'
const grupoDe = x => x.meta?.grupo || x.titulo.trim().split(/[\s,:]/)[0]
function selector(id) {
  const x = LISTA.find(y => y.id == id); if (!x) return
  const p = proyDe(x), G = {}
  for (const y of LISTA.filter(y => proyDe(y) == p)) (G[grupoDe(y)] ||= []).push(y)
  $('#proy').value = p
  $('#cual').innerHTML = Object.entries(G).map(([g, ys]) => `<optgroup label="${q(g)}">${ys.map(y => `<option value="${q(y.id)}">${q(y.titulo)}, ${q(y.version)}</option>`).join('')}</optgroup>`).join('')
  $('#cual').value = id
}
