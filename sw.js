const CACHE_NAME = 'shop-compare-v1'
const CORE_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './manifest.json',
  './icons/icon-192.svg',
  './icons/icon-512.svg'
]
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(CORE_ASSETS))
  )
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(keys.map(k => {
      if (k !== CACHE_NAME) return caches.delete(k)
    })))
  )
  self.clients.claim()
})
self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  event.respondWith(
    caches.match(request).then(cached => {
      const fetchPromise = fetch(request).then(response => {
        try {
          const copy = response.clone()
          const url = new URL(request.url)
          if (url.origin === location.origin) {
            caches.open(CACHE_NAME).then(cache => cache.put(request, copy))
          }
        } catch {}
        return response
      }).catch(() => cached)
      return cached || fetchPromise
    })
  )
})
