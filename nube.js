// Conecta el tablero con Supabase: entrada con correo, lectura y envío de cambios. app.js y edicion.js son los mismos de la compu.
const N = window.CONFIG, nube = (() => {
  let S = null
  const pide = window.fetch.bind(window), K = 'tablero_sesion'
  try { S = JSON.parse(localStorage[K] || 'null') } catch (e) { }
  async function aSW(x) {
    const sw = (await navigator.serviceWorker.ready).active
    await new Promise(f => { const c = new MessageChannel(); c.port1.onmessage = f; sw.postMessage(x, [c.port2]) })
  }
  async function guarda(j) {
    S = j && { token: j.access_token, refresco: j.refresh_token, vence: Date.now() + j.expires_in * 1000, email: j.user.email, uid: j.user.id }
    if (S) localStorage[K] = JSON.stringify(S); else localStorage.removeItem(K)
    await aSW(S && { token: S.token, url: N.url, publica: N.publica })
  }
  async function auth(tipo, b) {
    const r = await pide(`${N.url}/auth/v1/token?grant_type=${tipo}`, { method: 'POST', headers: { apikey: N.publica, 'Content-Type': 'application/json' }, body: JSON.stringify(b) })
    if (!r.ok) { const e = Error('El correo o la contraseña no coinciden.'); e.rechazo = r.status >= 400 && r.status < 429; throw e }
    await guarda(await r.json())
  }
  let enCurso = null
  async function fresca() {
    if (!S) throw Error('Entra con tu correo.')
    if (S.vence - Date.now() > 120000) return
    enCurso ||= (async () => {
      try { await auth('refresh_token', { refresh_token: S.refresco }) }
      catch (e) { if (e.rechazo) { await guarda(null); location.reload() } throw e }
      finally { enCurso = null }
    })()
    return enCurso
  }
  async function rest(ruta, o = {}) {
    await fresca()
    const r = await pide(N.url + ruta, { ...o, headers: { apikey: N.publica, Authorization: 'Bearer ' + S.token, ...o.headers } })
    if (!r.ok) throw Error(r.status == 401 || r.status == 403 ? 'Tu correo no tiene permiso.' : 'No se pudo conectar con el tablero.')
    return r
  }
  const tabla = async q => (await rest('/rest/v1/' + q)).json()
  const ok = (x, s = 200) => new Response(typeof x == 'string' ? x : JSON.stringify(x), { status: s })
  const espera = ms => new Promise(f => setTimeout(f, ms))
  const colgadas = id => tabla(`entradas?tablero=eq.${id}&estado=in.(nueva,tomada)&order=creado&select=id,autor,accion,cuerpo,creado`)
  async function rev(id) {
    const [t, e] = await Promise.all([tabla(`tableros?id=eq.${id}&select=rev`), colgadas(id)])
    return t[0].rev + '|' + e.map(x => x.id).join()
  }
  async function envia(id, accion, cuerpo, f) {
    let archivo = null
    if (f) {
      if (f.size > 50 << 20) return ok('El archivo pasa de 50 MB. Redúcelo y vuelve a intentar.', 409)
      archivo = `entradas/${S.uid}/${crypto.randomUUID()}`
      await rest('/storage/v1/object/tableros/' + archivo, { method: 'POST', headers: { 'Content-Type': f.type || 'application/octet-stream' }, body: f })
    }
    const [e] = await (await rest('/rest/v1/entradas', { method: 'POST', headers: { 'Content-Type': 'application/json', Prefer: 'return=representation' }, body: JSON.stringify({ tablero: id, accion, cuerpo, archivo }) })).json()
    for (let k = 0; k < (f ? 50 : 20); k++) {
      await espera(k < 15 ? 300 : 1000)
      const [x] = await tabla(`entradas?id=eq.${e.id}&select=estado,respuesta`)
      if (x.estado == 'hecha') return ok(x.respuesta || {})
      if (x.estado == 'error') return ok(x.respuesta?.error || 'No se pudo aplicar.', 409)
    }
    const msg = 'Enviado. Se aplicará cuando la compu de René esté encendida.'
    if (f && accion == 'imagen') return ok(msg, 409)
    setTimeout(() => aviso(msg), 50)
    return ok({})
  }
  async function api(u, o) {
    const p = u.pathname.slice(5).split('/'), id = p[0]
    if (id == 'lista') return ok(await tabla('tableros?id=neq.demo&select=id,titulo:proyecto->>titulo,version:proyecto->>version,meta:proyecto->meta,vista:proyecto->>vista&order=id'))
    if (o?.method != 'POST') {
      if (p[1] == 'rev') return ok({ rev: await rev(id), cod: N.cod })
      if (p[1] == 'partes') return ok((await tabla(`tableros?id=eq.${id}&select=partes`))[0].partes)
      const [[t], es, ms] = await Promise.all([tabla(`tableros?id=eq.${id}`), colgadas(id), tabla('miembros')])
      const yo = ms.find(m => m.email == S.email), ed = yo && (yo.rol == 'director' || yo.rol == 'editor' && yo.puede.some(p => p == id || p.endsWith('*') && id.startsWith(p.slice(0, -1))))
      document.body.classList.toggle('revisor', !ed); document.body.classList.toggle('director', yo?.rol == 'director')
      for (const e of es) if (['nota', 'pedido'].includes(e.cuerpo.tipo)) t.cambios.push({ ...e.cuerpo, id: e.id, fecha: e.creado, estado: 'pendiente', enviando: true, por: ms.find(m => m.email == e.autor)?.nombre || e.autor })
      return ok({ rev: t.rev + '|' + es.map(x => x.id).join(), proyecto: t.proyecto, cambios: t.cambios })
    }
    const nombre = u.searchParams.get('nombre') || ''
    if (p[1] == 'cambio') return envia(id, 'cambio', JSON.parse(o.body))
    if (p[1] == 'imagen') return envia(id, 'imagen', { nombre, nodo: p[2] || null }, o.body)
    if (p[1] == 'video') return envia(id, 'video', { nombre }, o.body)
    if (p[1] == 'photoshop') return envia(id, 'cambio', { tipo: 'photoshop', nodo: p[2] })
    return ok('Esto solo se hace desde la compu de René.', 409)
  }
  window.fetch = async (r, o) => {
    const u = new URL(typeof r == 'string' ? r : r.url, location.href)
    if (u.origin != location.origin || !u.pathname.startsWith('/api/')) return pide(r, o)
    try { return await api(u, o) } catch (e) { return ok(e.message, 500) }
  }
  async function entrar() {
    if (!N.url) throw Error('Todavía no está conectado.')
    await navigator.serviceWorker.register('sw.js')
    await navigator.serviceWorker.ready
    if (!navigator.serviceWorker.controller) await new Promise(f => navigator.serviceWorker.addEventListener('controllerchange', f, { once: true }))
    // El enlace de invitación trae correo y contraseña detrás de #inv= : no viajan al servidor de la página y se borran de la barra.
    const inv = location.hash.match(/^#inv=([\w-]+)/)
    if (inv) {
      history.replaceState(0, '', location.pathname)
      try { const [email, ...k] = atob(inv[1].replace(/-/g, '+').replace(/_/g, '/')).split(':'); await auth('password', { email, password: k.join(':') }) } catch (e) { }
    }
    if (S) { try { await fresca(); await aSW({ token: S.token, url: N.url, publica: N.publica }) } catch (e) { } }
    if (!S) await new Promise(f => {
      const d = document.querySelector('#entrada'); d.hidden = false
      d.onsubmit = async e => {
        e.preventDefault(); const m = d.querySelector('p')
        try { await auth('password', { email: d.correo.value.trim().toLowerCase(), password: d.pase.value }); d.pase.value = ''; d.hidden = true; f() } catch (x) { m.textContent = x.message }
      }
    })
    if (!(await tabla('tableros?select=id&limit=1')).length) { document.querySelector('#vacio').hidden = false; return new Promise(() => { }) }
    document.querySelector('#salir').onclick = async () => { await guarda(null); location.reload() }
    setInterval(async () => { if (!S) return; const t = S.token; try { await fresca(); if (S.token != t) await aSW({ token: S.token, url: N.url, publica: N.publica }) } catch (e) { } }, 30000)
  }
  return { entrar }
})()
