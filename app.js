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
  const e = E('div', 'ref ' + oj(x), `<div class="est"></div><img src="${U + x.archivo}" alt="${q(x.nombre)}" draggable="false"><div class="pie"><span class="num" title="Arrastra el número para cambiar el orden">${nu(x.id)}</span><div><b>${q(x.nombre)}</b><small>${estadoRef(x)}</small></div></div>${c ? `<span class="tilde">${c}</span>` : ''}`)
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
    const e = TX[t.id], x2 = e.offsetLeft + CW * (k + 1) / (t.refs.length + 1), y2 = e.offsetTop
    s += `<path data-r="${r}" data-t="${t.id}" class="${oj(im(r))}" d="${curva(...boca(RX[r]), x2, y2 - 100)}L${x2} ${y2 - 18}"/>`
  }))
  $('#cables').innerHTML = s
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
  M.append(rg)
  rg.onpointerdown = e => {
    e.stopPropagation(); rg.setPointerCapture(e.pointerId)
    const f = v => ir(xT((v.clientX - $('#mesa').getBoundingClientRect().left - X.x) / X.z))
    f(e); rg.onpointermove = f; rg.onpointerup = () => rg.onpointermove = null
  }
  const yC = yR + 92
  let th = 0
  P.tramos.forEach((t, i) => {
    const c = pend(t.id).length
    const e = E('div', 'nd tr', `<img src="${U + t.cuadro}" alt="Rodaje ${q(t.id)}" draggable="false"><div class="tx"><b>${q(t.id)}, ${q(t.nombre)}</b><p>${am(t)}</p></div>${c ? `<span class="tilde">${c}</span>` : ''}`)
    e.dataset.id = t.id; pos(e, colX[i], yC, CW)
    t.refs.forEach((r, k) => { const p = E('span', 'pt ' + oj(im(r)), nu(r)); p.dataset.r = r; p.title = 'Arrastra afuera para desconectar'; p.style.left = CW * (k + 1) / (t.refs.length + 1) + 'px'; e.append(p) })
    M.append(e); TX[t.id] = e; th = Math.max(th, e.offsetHeight)
  })
  M.querySelectorAll('.tr').forEach(e => e.style.height = th + 'px')
  H = cine(yC + th + 44) + 30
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
  if (arr || e.target.closest('#mando,button,.clip,.uni,.regla')) return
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
  const yU = s ? 0 : 330, alto = y + yU + 70 + UH
  const k = JSON.stringify([U, verId, comparar, P.base.archivo, P.resultados.map(x => [x.id, x.nombre, x.archivo, pend(x.id).length]), pend(P.base.id).length, P.tramos.map(t => [t.id, t.nombre, t.t0, t.t1, t.cuadro, r?.cuadros?.[t.id]])])
  if (k == cineK) return alto
  cineK = k; corteK = null; T = Math.min(T, D); vids.forEach(v => v.pause()); g.innerHTML = ''
  const V = [v0, ...(r && comparar && !s ? [P.base] : [])]
  if (!V.some(v => v.id == sonido)) sonido = V[0].id
  if (!s) P.tramos.forEach((t, i) => {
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
const clips = () => [...document.querySelectorAll('.clip video')]
// Los clips se mueven solos; descansan mientras suena el video unido o no se ve la mesa.
function anima() { const si = document.body.dataset.v == 'mesa' && !document.hidden && $('#grande').hidden && !(vids[0] && !vids[0].paused); clips().forEach(w => { if (!si) w.pause(); else if (w.paused && w.readyState) w.play().catch(() => { }) }) }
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
  if (cortando && cortaDe != P.id) { cortando = false; return rebarra() }
  document.body.classList.toggle('cortando', cortando)
  if (!cortando) {
    const k = E('button', 'kk', 'Cortar en tramos'); k.id = 'kk'; k.title = 'Dividir el ' + rodaje().toLowerCase() + ' en tramos'
    g.querySelector('.cb i').before(k)
    k.onclick = () => { vids.forEach(v => v.pause()); cortando = true; cortaDe = P.id; edC = P.tramos.slice(1).map(t => t.t0); selC = -1; rebarra() }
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
    + (x ? `<div>${estadoRef(x)}</div><div class="acc" role="group" aria-label="Estado de la imagen">${[['listo', 'Lista'], ['revisar', 'Por revisar'], ['quitar', 'Quitar']].map(([e, n]) => `<button data-e="${e}" class="${x.estado == e ? 'on' : ''}" aria-pressed="${x.estado == e}">${n}</button>`).join('')}</div><div class="fila"><label for="pos">Orden de carga</label><select id="pos">${P.imagenes.map((k, i) => `<option ${k.id == id ? 'selected' : ''}>${i + 1}</option>`).join('')}</select><i></i>${['localhost', '127.0.0.1'].includes(location.hostname) || document.body.classList.contains('director') ? '<button class="ps">Editar en Photoshop</button>' : x.ia ? `<a class="boton ps2" href="np-photoshop:${encodeURIComponent(x.ia)}">Editar en Photoshop</a>` : ''}${x.ia ? `<div class="donde"><small>Archivo final, se guarda aquí con el mismo nombre</small><code title="${q(x.ia)}">${q(x.ia.split(/KFC_Assets\\/)[1] || x.ia)}</code><button class="ruta">Copiar ruta</button></div>` : ''}<label class="boton">Reemplazar imagen<input type="file" accept="image/png,image/jpeg,image/webp"></label></div><div class="fila"><label for="pedido"><b>Pedir imagen nueva</b></label></div><textarea id="pedido" placeholder="Cómo debe quedar la imagen"></textarea><div class="fila"><button class="pide">Mandar pedido a Claude</button><i></i><button class="elim">Eliminar referencia</button></div><small>Claude la prepara en Magnific y te dice el costo. Solo genera con tu sí en el chat.</small>`
      : t ? `<div>${fs(t.t0)} a ${fs(t.t1)} segundos</div>${t.clip ? `<div class="fila"><a class="boton" href="${U + t.clip}" download="${q(t.id)}.mp4" target="_blank" rel="noopener">Descargar ${q(t.id)}.mp4 (este tramo del ${rodaje().toLowerCase()})</a></div>` : ''}<div class="ed" data-t="${q(id)}" data-c="desc"><p>${am(t)}</p>${LAP}</div>${mini(t)}<div class="fila"><b>Imágenes de este tramo</b></div><div class="toggles">${P.imagenes.map((k, i) => `<button data-r="${k.id}" class="${t.refs.includes(k.id) ? 'on' : ''}" aria-pressed="${t.refs.includes(k.id)}" title="${q(k.nombre)}">${i + 1}</button>`).join('')}</div>` : '')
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
  if (x) {
    const d = p.querySelector('#pedido'); d.value = borrador['pedido ' + id] || ''; d.oninput = () => borrador['pedido ' + id] = d.value
    const ps = p.querySelector('.ps'); if (ps) ps.onclick = () => manda('photoshop/' + id, '', 'Abriendo Photoshop. Al guardar, la imagen se actualiza aquí.')
    const rt = p.querySelector('.ruta'); if (rt) rt.onclick = async () => { try { await navigator.clipboard.writeText(x.ia); aviso('Ruta copiada. Ábrela en el Drive, edita y guarda con el mismo nombre.') } catch (e) { aviso(x.ia, true) } }
    const p2 = p.querySelector('.ps2'); if (p2) p2.onclick = () => setTimeout(() => aviso('Si no se abrió Photoshop, instala una vez «Photoshop del tablero» en esta compu (René te lo pasa).', false), 1500)
    p.querySelector('.elim').onclick = e => elimina(id, e.currentTarget)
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
