// Pide los archivos privados con la sesión de quien entró. Sin sesión no muestra nada.
const C = 'sesion'
addEventListener('install', () => skipWaiting())
addEventListener('activate', e => e.waitUntil(clients.claim()))
const clave = () => new URL('./__sesion', registration.scope).href
addEventListener('message', e => e.waitUntil((async () => {
  const c = await caches.open(C)
  if (e.data) await c.put(clave(), new Response(JSON.stringify(e.data))); else await c.delete(clave())
  e.ports[0]?.postMessage(1)
})()))
addEventListener('fetch', e => {
  const u = new URL(e.request.url)
  const m = u.origin == location.origin && u.pathname.match(/^\/t\/(.+)$/)
  if (!m) return
  e.respondWith((async () => {
    const r = await (await caches.open(C)).match(clave()); if (!r) return new Response('sin sesión', { status: 401 })
    const s = await r.json(), h = { Authorization: 'Bearer ' + s.token, apikey: s.publica }, g = e.request.headers.get('Range')
    if (g) h.Range = g
    return fetch(`${s.url}/storage/v1/object/authenticated/tableros/${m[1]}`, { headers: h })
  })())
})
