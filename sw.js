// 사이트 전체를 브라우저에 저장해 인터넷 없이도 열리게 한다.
// VERSION 과 FILES(파일별 해시)는 npm run web 이 채운다. 내용이 바뀌면 새 묶음을 모두 받은 뒤 한꺼번에 바꾼다.
const VERSION = '8b4caf9efc3f'
const FILES = {
  "index.html": "sha256-S6EZN2xkPArwEG/gPcmr2LjixHsuvtTDHkiWiU6vU9s=",
  "app.js": "sha256-vjQmWw7q9U8VeruKg8DAE2fSJc0p8lpWzHc/qWMU0jY=",
  "index.css": "sha256-EkfIZQCqRxwQ3EyiqAeqFoziQNi9CneOHJJdAsqbDaE=",
  "items.json": "sha256-Wyfs2COR8caqRl2n0F9/BdeK6xEDhbD/tUksqWLeVaw=",
  "settings.json": "sha256-6DmxhDKlYePAcbqCeuHK4wXSUdVT+DN2P0kU9kZ5HH4=",
  "icons.webp": "sha256-+H7VDqgr9EaOhtJx0E56h4RTB5nMTvr5gg5pBuZMXwg=",
  "manifest.webmanifest": "sha256-XNJHnVAf1a3fXAzKaZ9cbAFpfOdcwgnxHDMg/7CxaFU=",
  "icon-192.png": "sha256-xL3cJH3ROpzT6aXZSVF55yQHJ8Q5SYEv2zi0KDfx5QY=",
  "icon-512.png": "sha256-T9fLBoAfKTHxa7vfuHTIh2XeIlXg+u2g+0ZnrTPkrws="
}
const CACHE = `twrpg-site-${VERSION}`, FONTS = 'twrpg-fonts'

self.addEventListener('install', e => e.waitUntil((async () => {
  const cache = await caches.open(CACHE)
  // 해시가 다르면(배포가 덜 퍼져 옛 파일이 오면) 설치를 멈추고 다음 접속 때 다시 받는다
  await Promise.all(Object.entries(FILES).map(async ([f, integrity]) => {
    const r = await fetch(`${f}?v=${VERSION}`, { integrity, cache: 'no-store' })
    if (!r.ok) throw new Error(`${f} ${r.status}`)
    await cache.put(f, r)
  }))
  await self.skipWaiting()
})()))

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('twrpg-site-') && k !== CACHE) await caches.delete(k)
  await self.clients.claim()
})()))

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return
  const url = new URL(e.request.url)
  if (url.host === 'fonts.googleapis.com' || url.host === 'fonts.gstatic.com') {
    e.respondWith((async () => {
      const cache = await caches.open(FONTS), hit = await cache.match(e.request)
      if (hit) return hit
      const r = await fetch(e.request)
      if (r.ok) await cache.put(e.request, r.clone())
      return r
    })())
    return
  }
  if (!url.href.startsWith(self.registration.scope)) return
  const name = url.href.slice(self.registration.scope.length).split(/[?#]/)[0] || 'index.html'
  if (name in FILES) e.respondWith(caches.open(CACHE).then(c => c.match(name)).then(r => r ?? fetch(e.request)))
})
