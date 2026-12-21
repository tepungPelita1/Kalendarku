// VERSI, SCAN dan FAIL ditambah di atas fail ini semasa build (vite.config.ts)
const SIMPAN = 'kalendarku-' + VERSI, IMBAS = 'imbas'

self.addEventListener('install', (e) => {
  // reload: jangan ambil fail lama dari cache HTTP. Kalau satu fail gagal, versi lama kekal.
  e.waitUntil(caches.open(SIMPAN).then((c) => c.addAll(FAIL.map((f) => new Request(f, { cache: 'reload' })))))
})
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('kalendarku-') && n !== SIMPAN).map((n) => caches.delete(n)))).then(() => caches.open(IMBAS)).then((c) => c.keys().then((k) => Promise.all(k.filter((r) => !new URL(r.url).pathname.startsWith(SCAN + '/')).map((r) => c.delete(r))))).then(() => self.clients.claim()))
})
self.addEventListener('message', (e) => { if (e.data === 'guna') self.skipWaiting() })
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url)
  if (e.request.method !== 'GET' || u.origin !== location.origin) return
  const kunci = e.request.mode === 'navigate' ? '/' : u.pathname
  // Pembaca teks kad besar, jadi ia disimpan bila mula-mula digunakan dan bukan semasa install
  if (kunci.startsWith(SCAN + '/')) return e.respondWith(caches.open(IMBAS).then(async (c) => (await c.match(kunci)) || fetch(e.request).then((r) => { if (r.ok) e.waitUntil(c.put(kunci, r.clone())); return r })))
  if (FAIL.includes(kunci)) e.respondWith(caches.open(SIMPAN).then((c) => c.match(kunci)).then((r) => r || fetch(e.request)))
})
