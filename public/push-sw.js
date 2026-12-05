// Service worker eki: hatırlatma bildirimleri (vite.config.ts → workbox.importScripts).
// Sunucudan sadece tür gelir ({ t: 'daily' | 'streak' | 'test' }); yazı telefondaki özetten kurulur (src/lib/notify.ts).

const PHRASES = [
  ['Tijd voor Nederlands!', 'Hollandaca zamanı!'],
  ['Even oefenen?', 'Biraz çalışalım mı?'],
  ['Kom op, je kunt het!', 'Hadi, yaparsın!'],
  ['Een klein stapje vandaag', 'Bugün küçük bir adım'],
  ['Tot zo in de les!', 'Derste görüşürüz!'],
  ['Zin in een les?', 'Bir derse ne dersin?'],
  ['Hoi! Klaar voor vandaag?', 'Selam! Bugüne hazır mısın?'],
]

function greeting(h) {
  if (h < 12) return 'Goedemorgen'
  if (h < 18) return 'Goedemiddag'
  return 'Goedenavond'
}

async function snapshot() {
  try {
    const cache = await caches.open('notify')
    const res = await cache.match(new URL('__notify.json', self.registration.scope).href)
    return res ? await res.json() : null
  } catch {
    return null
  }
}

function compose(data, snap) {
  const now = new Date()
  const dayNo = Math.floor(now.getTime() / 86400000)
  const s = snap || {}
  const hi = s.name ? `${greeting(now.getHours())} ${s.name}!` : `${greeting(now.getHours())}!`
  const extras = []
  if (s.podcast) extras.push(`Bonus: yeni podcast, "${s.podcast}".`)
  if (s.exam) extras.push(`Hafta ${s.exam} denemesi de hazır.`)

  if (data.t === 'test') {
    return { title: 'Tijd voor Nederlands!', body: 'Bildirimler çalışıyor. Hatırlatman bu şekilde gelecek.' }
  }
  const streak = Math.max(s.streak || 0, data.streak || 0)
  if (data.t === 'streak' && streak >= 3) {
    return {
      title: `Bijna! ${streak} günlük serin`,
      body: ['Bugün kısa bir tekrar yeter, değirmen dönmeye devam etsin.', ...extras].join(' '),
    }
  }
  const [nl, tr] = dayNo % 3 === 0 ? [hi, ''] : PHRASES[dayNo % PHRASES.length]
  const lesson = s.day ? `Gün ${s.day} seni bekliyor: ${s.words} kelime, yaklaşık ${s.minutes} dakika.` : 'Bugünkü dersin hazır.'
  return { title: tr ? `${nl} · ${tr}` : nl, body: [lesson, ...extras].join(' ') }
}

self.addEventListener('push', (event) => {
  let data = {}
  try {
    data = event.data ? event.data.json() : {}
  } catch {
    data = {}
  }
  event.waitUntil(
    (async () => {
      const snap = await snapshot()
      const { title, body } = compose(data, snap)
      await self.registration.showNotification(title, {
        body,
        icon: new URL('icon-192.png', self.registration.scope).href,
        badge: new URL('icon-192.png', self.registration.scope).href,
        tag: 'hatirlatma', // aynı anda en fazla bir tane görünsün
        renotify: true,
        silent: false,
        vibrate: [120, 80, 120],
        data: { url: self.registration.scope },
      })
    })(),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = (event.notification.data && event.notification.data.url) || self.registration.scope
  event.waitUntil(
    (async () => {
      const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      for (const c of all) {
        if (c.url.startsWith(self.registration.scope) && 'focus' in c) return c.focus()
      }
      return self.clients.openWindow(url)
    })(),
  )
})
