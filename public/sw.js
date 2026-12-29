// Caches the app itself so it opens quickly on slow connections.
// Supabase requests are on another origin and are never touched.
const CACHE = 'shop-list-v1'

// Save the page and the built files it uses, so one visit is enough to reopen offline.
async function saveApp() {
  const html = await (await fetch('/', { cache: 'no-cache' })).text()
  const files = html.match(/\/assets\/[^"]+/g) ?? []
  const cache = await caches.open(CACHE)
  await cache.addAll(['/', ...files])
}

self.addEventListener('install', (event) => {
  event.waitUntil(saveApp())
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

async function fetchAndCache(request, key) {
  const response = await fetch(request)
  if (response.ok) {
    const cache = await caches.open(CACHE)
    await cache.put(key, response.clone())
  }
  return response
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return

  if (request.mode === 'navigate') {
    // Latest version when online, cached copy when not.
    event.respondWith(fetchAndCache(request, '/').catch(() => caches.match('/')))
  } else if (url.pathname.startsWith('/assets/')) {
    // Built files have a hash in their name, so a cached copy is never stale.
    event.respondWith(caches.match(request, { ignoreVary: true }).then((hit) => hit ?? fetchAndCache(request, request)))
  }
})
