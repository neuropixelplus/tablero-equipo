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
  e.dataset.id = x.id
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
      return x ? `${g.startsWith('</') ? '</mark>' : g}<span class="ch" data-id="${x.id}"><img src="${U + x.archivo}" alt="">@Image ${n}</span>${g.startsWith('</') ? g.slice(7) : ''}` : m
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
  M.querySelectorAll(':scope>:not(svg)').forEach(e => e.remove())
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
  H = yC + th + 40
  cables()
  caja0 = [0, 0, W, H]
  M.querySelectorAll('.nd').forEach(e => { const l = e.offsetLeft, t = e.offsetTop; caja0 = [Math.min(caja0[0], l), Math.min(caja0[1], t), Math.max(caja0[2], l + e.offsetWidth), Math.max(caja0[3], t + e.offsetHeight)] })
  const c = E('div'); c.id = 'cab'; c.style.top = yR + 34 + 'px'; c.style.height = H - yR - 34 + 'px'; M.append(c)
  cine(); foco(sel)
}
function foco(id) {
  sel = id
  const M = $('#mundo'), t = P.tramos.find(x => x.id == id), r = im(id)
  M.classList.toggle('foco', !!(t || r))
  M.querySelectorAll('.nd').forEach(e => { const d = e.dataset.id; e.classList.toggle('sel', !!id && d == id); e.classList.toggle('rel', !!(t && t.refs.includes(d) || r && usa(id).includes(d))) })
  $('#cables').querySelectorAll('path').forEach(p => p.classList.toggle('on', p.dataset.r == id || p.dataset.t == id))
}
let tocado = false
function ver() { $('#mundo').style.setProperty('--z', X.z); $('#mundo').style.transform = `translate(${X.x}px,${X.y}px) scale(${X.z})` }
function encaja() {
  tocado = false
  const r = $('#mesa').getBoundingClientRect(); if (!r.width) return
  const [a, b, c, d] = caja0, w = c - a, h = d - b; X.z = Math.min((r.width - 48) / w, (r.height - 100) / h); X.x = (r.width - w * X.z) / 2 - a * X.z; X.y = Math.max(20, (r.height - 60 - h * X.z) / 2) - b * X.z; ver()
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
  if (arr || e.target.closest('#mando,button,.cu,.regla')) return
  const n = e.target.closest('.ref,.tr,.vid')
  if (n) abre(n.dataset.id); else { foco(null); cierra() }
})
$('#mesa').addEventListener('mouseover', e => {
  if (!$('#panel').hidden) return
  const n = e.target.closest('.ref,.tr')
  if (n) foco(n.dataset.id); else if (sel) foco(null)
})
const paso = k => () => { const r = $('#mesa').getBoundingClientRect(); zoom(X, k, r.width / 2, r.height / 2, .05, 4); ver() }
$('#mas').onclick = paso(1.4); $('#menos').onclick = paso(.7); $('#encaja').onclick = encaja
// ---------- videos: rodaje y versión elegida, con los cortes y sus imágenes
let verId = null, cineK = '', corteK = null, oculto = false
const resu = () => P.resultados.find(r => r.id == verId)
const suelta = r => !!r && r.dur < P.base.dur * .8   // una toma suelta corre con su propio tiempo
const largo = () => suelta(resu()) ? resu().dur : P.base.dur
const corte = t => suelta(resu()) ? null : P.tramos.find(k => t < k.t1 - .001) || P.tramos.at(-1)
function cine() {
  if (!resu()) verId = P.resultados[0]?.id ?? null
  const r = resu(), s = suelta(r), k = JSON.stringify([U, verId, P.base.archivo, P.resultados.map(x => [x.id, x.nombre, x.archivo]), P.tramos.map(t => [t.id, t.nombre, t.t0, t.t1, t.refs, t.cuadro, r?.cuadros?.[t.id]]), P.imagenes.map(x => [x.id, x.archivo, x.nombre]), P.base.id && pend().length])
  if (k == cineK && $('#cine video')) return ir(T)
  cineK = k; corteK = null
  const g = $('#cine'), D = largo(), V = [...(s ? [] : [P.base]), ...(r ? [r] : [])]
  if (!V.some(v => v.id == sonido)) sonido = V[0].id
  T = Math.min(T, D)
  g.innerHTML = `<div class="cb"><button id="play" title="Barra espaciadora">Reproducir</button><output id="tc"></output><span class="de">de ${fs(D)} s</span><span class="ayuda">Espacio: reproducir. Flechas: cuadro a cuadro.</span><i></i><button id="cver">Ocultar videos</button></div>`
    + `<div class="cv"><div class="pantallas">${V.map(v => `<div class="pan" data-id="${v.id}"><div class="pt2"><b>${v == P.base ? 'Rodaje' : 'Versión'}</b>${v == P.base ? '' : `<select id="cual2" aria-label="Versión de video">${P.resultados.map(x => `<option value="${q(x.id)}" ${x.id == verId ? 'selected' : ''}>${q(x.nombre)}${suelta(x) ? ' (toma suelta)' : ''}</option>`).join('')}</select>`}<i></i><button class="son">Sonido</button><button class="notas">Notas${pend(v.id).length ? ` <b class="cnt">${pend(v.id).length}</b>` : ''}</button></div><video src="${U + v.archivo}" preload="auto" playsinline></video></div>`).join('')}${r ? '' : '<p class="sin">Todavía no hay versiones. Agrega un video desde Notas del rodaje.</p>'}</div><div class="ahora"></div></div>`
    + `<div class="lt">${s ? `<div class="co" style="left:0;width:100%"><b>Toma suelta, ${fs(D)} s</b></div>` : P.tramos.map(t => `<div class="co" data-t="${q(t.id)}" style="left:${t.t0 / D * 100}%;width:${(Math.min(t.t1, D) - t.t0) / D * 100}%;background-image:url('${U + (r?.cuadros?.[t.id] || t.cuadro)}')" title="${q(t.id)}, ${q(t.nombre)}: ${fs(t.t0)} a ${fs(t.t1)} s"><b>${q(t.id)}</b><small>${fs(t.t1 - t.t0)} s</small></div>`).join('')}<u id="lc"></u></div>`
  vids = [...g.querySelectorAll('video')]
  vids.forEach(v => { v.onclick = toca; v.onloadedmetadata = () => { if (vids[0].paused) v.currentTime = Math.min(T, v.duration - .05) } })
  const son = () => g.querySelectorAll('.pan').forEach(p => { const on = p.dataset.id == sonido; p.querySelector('video').muted = !on; p.querySelector('.son').classList.toggle('on', on) })
  g.querySelectorAll('.pan').forEach(p => {
    p.querySelector('.son').onclick = () => { sonido = p.dataset.id; son() }
    p.querySelector('.notas').onclick = () => { ir(T); abre(p.dataset.id); const v = $('#panel video'); if (v) v.currentTime = T }
  })
  son()
  $('#play').onclick = toca
  $('#cver').onclick = () => { oculto = !oculto; ir(T); lado() }
  const c2 = $('#cual2'); if (c2) c2.onchange = () => { const a = suelta(r); vids.forEach(v => v.pause()); verId = c2.value; if (a || suelta(resu())) T = 0; cine() }
  const lt = g.querySelector('.lt')
  lt.onpointerdown = e => {
    lt.setPointerCapture(e.pointerId)
    const f = v => { const b = lt.getBoundingClientRect(); ir(Math.min(1, Math.max(0, (v.clientX - b.left) / b.width)) * D) }
    f(e); lt.onpointermove = f; lt.onpointerup = lt.onpointercancel = () => lt.onpointermove = null
  }
  lado(); ir(T)
}
function lado() { document.body.classList.toggle('sincine', oculto); $('#cver').textContent = oculto ? 'Mostrar videos' : 'Ocultar videos' }
function ahora(t) {
  if (corteK === (t ? t.id : '')) return
  corteK = t ? t.id : ''
  document.querySelectorAll('.co').forEach(e => e.classList.toggle('on', !!t && e.dataset.t == t.id))
  Object.entries(TX).forEach(([i, e]) => e.classList.toggle('toca', !!t && i == t.id))
  const a = $('#cine .ahora'), r = resu()
  a.innerHTML = t ? `<h3>${q(t.id)}, ${q(t.nombre)}</h3><p>${fs(t.t0)} a ${fs(t.t1)} s</p><b>Imágenes de este corte</b>${t.refs.length ? mini(t) : '<p>Ninguna</p>'}<button class="mzc">Marcar zona</button>` : `<h3>${q(r.nombre)}</h3><p>Toma suelta: corre con su propio tiempo, fuera de los cortes del spot.</p><p>${q(r.nota)}</p>`
  a.querySelectorAll('.mini button').forEach(b => b.onclick = () => { ir(T); abre(b.dataset.id) })
  const z = a.querySelector('.mzc'); if (z) z.onclick = () => { ir(T); const c = r?.cuadros?.[t.id]; c ? visor(U + c, `Versión ${r.nombre}, ${t.id}`, r.id, true, t.cuadro_s) : visor(U + t.cuadro, `Rodaje, ${t.id}`, t.id, true) }
}
function pon(t) {
  T = t; if (!$('#tc')) return; $('#tc').value = t.toFixed(2).replace('.', ',')
  $('#lc').style.left = t / largo() * 100 + '%'
  const c = $('#cab'); if (c) { c.hidden = suelta(resu()); c.style.left = tX(t) - 2 + 'px' }
  ahora(corte(t))
}
function ir(t) { pon(t); if (!$('#play')) return; vids.forEach(v => { v.pause(); v.currentTime = Math.min(t, (v.duration || 99) - .05) }); $('#play').textContent = 'Reproducir' }
function toca() {
  const v = vids[0]; if (!v) return
  if (!v.paused) return ir(v.currentTime)
  const t = T >= v.duration - .1 ? 0 : T
  vids.forEach(w => { w.currentTime = Math.min(t, (w.duration || 99) - .05); w.play().catch(() => { }) })
  $('#play').textContent = 'Pausa'
  const k = () => {
    if (vids[0] != v) return
    if (v.ended) return $('#play').textContent = 'Reproducir'
    if (v.paused) return
    vids.slice(1).forEach(w => { if (!w.ended && !w.seeking && Math.abs(w.currentTime - v.currentTime) > .15) w.currentTime = v.currentTime })
    pon(v.currentTime); requestAnimationFrame(k)
  }
  setTimeout(k, 80)
}
addEventListener('keydown', e => {
  const t = e.target
  if (e.ctrlKey || e.metaKey || e.altKey || !$('#visor').hidden || t.closest?.('input,textarea,select,video') || t.isContentEditable) return
  const m = document.body.dataset.v
  if (e.key == ' ') {
    if (m != 'mesa' && m != 'montaje') return
    e.preventDefault()
    if (!e.repeat) m == 'mesa' ? toca() : $('#pm')?.click()
  } else if (m == 'mesa' && (e.key == 'ArrowLeft' || e.key == 'ArrowRight')) { e.preventDefault(); ir(Math.min(largo(), Math.max(0, T + (e.key == 'ArrowLeft' ? -1 : 1) / 24))) }
})
addEventListener('keyup', e => { if (e.key == ' ' && e.target.closest?.('button') && ['mesa', 'montaje'].includes(document.body.dataset.v) && $('#visor').hidden) e.preventDefault() })
// ---------- guion y prompt
function guion() {
  const g = $('#guion'), r = E('div', 'gr')
  g.innerHTML = '<h2>Imágenes, en orden de carga</h2>'
  P.imagenes.forEach(x => { const e = tarjeta(x); e.onclick = () => abre(x.id); r.append(e) })
  g.append(r, E('h2', '', 'Segundo a segundo'))
  P.tramos.forEach(t => {
    const e = E('div', 'gt', `<div class="s">${fs(t.t0)} a ${fs(t.t1)}<small>segundos</small></div><img src="${U + t.cuadro}" alt="Rodaje ${q(t.id)}"><div><h3>${q(t.id)}, ${q(t.nombre)}</h3><p>${am(t)}</p>${mini(t)}<button class="edit">Editar y notas${pend(t.id).length ? ` <b class="cnt">${pend(t.id).length}</b>` : ''}</button></div>`)
    e.querySelector('img').onclick = () => visor(U + t.cuadro, `Rodaje, ${t.id}`, t.id)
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
// ---------- panel
function cierra() { $('#panel').hidden = true; abierto = null; zonaPend = null; delete $('#panel').dataset.img; document.body.classList.remove('conpanel') }
let zonaPend = null
function abre(id) {
  const x = im(id), t = P.tramos.find(k => k.id == id), v = id == P.base.id ? P.base : P.resultados.find(k => k.id == id); if (!x && !t && !v) return
  if (abierto && $('#nota')) borrador[abierto] = $('#nota').value
  foco(id); abierto = id
  const p = $('#panel'), src = U + (x ? x.archivo : t ? t.cuadro : v.archivo), tit = x ? x.nombre : t ? t.id + ', ' + t.nombre : donde({ nodo: id }), nom = x ? `${nu(id)}. ${x.nombre}` : t ? `Rodaje, ${t.id}` : tit
  if (zonaPend && zonaPend.nodo != id) zonaPend = null
  const zp = zonaPend
  p.hidden = false; document.body.classList.add('conpanel'); p.scrollTop = 0
  if (x) p.dataset.img = id; else delete p.dataset.img
  const seg = zp ? zp.segundo : null
  p.innerHTML = `<h2>${x ? `<span class="numero">${nu(id)}</span>` : ''}<span>${q(tit)}</span><button class="x">Cerrar</button></h2>`
    + (v ? `<video class="g" src="${src}" controls playsinline></video><div>${fs(v.dur)} s, ${v.w} × ${v.h}${v.costo != null ? `, ${v.costo} créditos` : ''}</div><div class="fila"><label class="boton">Subir versión de video<input type="file" id="subev" accept="video/*"></label></div>` : `<img class="g" src="${src}" alt="">`)
    + (x ? `<div>${estadoRef(x)}</div><div class="acc">${[['listo', 'Aprobar'], ['revisar', 'Cambiar'], ['quitar', 'Quitar']].map(([e, n]) => `<button data-e="${e}" class="${x.estado == e ? 'on' : ''}">${n}</button>`).join('')}</div><div class="fila"><label for="pos">Orden de carga</label><select id="pos">${P.imagenes.map((k, i) => `<option ${k.id == id ? 'selected' : ''}>${i + 1}</option>`).join('')}</select><i></i>${['localhost', '127.0.0.1'].includes(location.hostname) || document.body.classList.contains('director') ? '<button class="ps">Editar en Photoshop</button>' : ''}${x.ia ? '<button class="ruta">Copiar ruta para editar</button>' : ''}<label class="boton">Reemplazar imagen<input type="file" accept="image/png,image/jpeg,image/webp"></label></div><div class="fila"><label for="pedido"><b>Pedir imagen nueva</b></label></div><textarea id="pedido" placeholder="Cómo debe quedar la imagen"></textarea><div class="fila"><button class="pide">Mandar pedido a Claude</button><i></i><button class="elim">Eliminar referencia</button></div><small>Claude la prepara en Magnific y te dice el costo. Solo genera con tu sí en el chat.</small>`
      : t ? `<div>${fs(t.t0)} a ${fs(t.t1)} segundos</div><div class="ed" data-t="${q(id)}" data-c="desc"><p>${am(t)}</p>${LAP}</div>${mini(t)}<div class="fila"><b>Imágenes de este tramo</b></div><div class="toggles">${P.imagenes.map((k, i) => `<button data-r="${k.id}" class="${t.refs.includes(k.id) ? 'on' : ''}" aria-pressed="${t.refs.includes(k.id)}" title="${q(k.nombre)}">${i + 1}</button>`).join('')}</div>` : '')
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
    p.querySelector('.elim').onclick = e => elimina(id, e.currentTarget)
    p.querySelector('.pide').onclick = async () => { const s = d.value.trim(); if (!s) return d.focus(); borrador['pedido ' + id] = ''; if (!await cambia({ tipo: 'pedido', nodo: id, texto: s }, 'Pedido enviado')) borrador['pedido ' + id] = s }
  }
  p.querySelectorAll('[data-e]').forEach(b => b.onclick = () => cambia({ tipo: 'estado', nodo: id, valor: b.dataset.e }))
  if (x) { p.querySelector('#pos').onchange = e => mueve(id, +e.target.value); p.querySelector('input[type=file]').onchange = e => sube(id, e.target.files[0]) }
  p.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { const r = b.dataset.r; cambia({ tipo: 'refs', nodo: id, refs: t.refs.includes(r) ? t.refs.filter(k => k != r) : [...t.refs, r] }) })
  p.querySelectorAll('button[data-l]').forEach(b => b.onclick = () => { idioma = b.dataset.l; abre(id) })
  p.querySelectorAll('.mini button').forEach(b => b.onclick = () => abre(b.dataset.id))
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
addEventListener('keydown', e => { if (e.key == 'Escape') cv() })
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
function vista(v) { if (v != 'montaje') paraM(); document.body.dataset.v = v; document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.v == v)); if (v == 'mesa') { mesa(); encaja(); if (innerWidth < 800) { X.z = .3; X.x = 16 - C0 * .3; X.y = 20; tocado = true; ver() } } else vids.forEach(w => w.pause()) }
$('#vistas').onclick = e => e.target.dataset.v && vista(e.target.dataset.v)
async function carga(id) {
  U = `/t/${id}/`; await trae(id); T = 0; sel = null; sonido = P.base.id; verId = null; cierra()
  tocado = false
  const m = P.meta; $('#meta').textContent = [m.modelo, m.resolucion, m.duracion, m.lanzamiento].filter(Boolean).join(', ')
  document.title = P.titulo + ' ' + P.version
  guion(); prompt_(); await montaje(); if (!P.montaje && document.body.dataset.v == 'montaje') document.body.dataset.v = 'mesa'; vista(document.body.dataset.v || (innerWidth < 800 ? 'guion' : 'mesa')); history.replaceState(0, '', '#' + id)
}
addEventListener('tablero', async () => {
  await document.fonts.load('16px Geist')
  const L = await (await fetch('/api/lista')).json(), h = location.hash.slice(1)
  $('#cual').innerHTML = L.map(x => `<option value="${x.id}">${q(x.titulo)}, ${q(x.version)}</option>`).join('')
  $('#cual').value = L.some(x => x.id == h) ? h : L[0].id
  $('#cual').onchange = e => carga(e.target.value); await carga($('#cual').value)
})
new ResizeObserver(() => { if (P && !tocado) encaja() }).observe($('#mesa'))
