// Hatırlatma bildirimleri (web push).
// Sunucu (worker/) saati gelince boş bir "hatırlat" işareti gönderir; yazıyı telefondaki service worker
// (public/push-sw.js) bu dosyanın önbelleğe yazdığı küçük özetten kurar. Böylece ad ve ilerleme telefonda kalır.
import { episodes } from '../data/podcast'
import { currentDay, dayPlan, lessonDay, weeklyTests } from './plan'
import { computeStreak, getState, setState, subscribe, todayKey, type NotifyState } from './store'

/** Cloudflare Worker adresi (worker/ klasörü, `npm run deploy`) */
export const PUSH_API = 'https://hollandaca-push.hollandaca-push.workers.dev'
/** VAPID açık anahtarı (gizli değil; özel anahtar sadece Cloudflare'de) */
export const VAPID_PUBLIC = 'BD1p5TKq5S8sUpX2LiX2i7CW4Z86_JtbeiSTIDVWKwg0ywGjb3NuqBiw4imMawA7x8wKVb-nJlrwrBo6HTGBd9k'

const MINUTES: Record<number, number> = { 5: 10, 10: 15, 15: 20, 20: 30 }
const SNAPSHOT = '__notify.json'

export type Support = 'ok' | 'ios-install' | 'denied' | 'unsupported'

const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const standalone = () =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true

export function support(): Support {
  if (isIOS() && !standalone()) return 'ios-install'
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return 'unsupported'
  if (Notification.permission === 'denied') return 'denied'
  return 'ok'
}

/** Ders sonunda sorulmalı mı? İlk biten dersten sonra bir kez; "Şimdi değil" denirse 3 gün sonra bir kez daha. */
export function shouldAsk(): boolean {
  const n = getState().notify
  if (n.enabled || n.asks >= 2) return false
  if (n.asks === 1 && Date.now() - n.lastAsk < 3 * 86400000) return false
  const s = support()
  return s === 'ok' || s === 'ios-install'
}

export function markAsked() {
  setState((s) => {
    s.notify.asks += 1
    s.notify.lastAsk = Date.now()
  })
}

/** Hatırlatma saati (günün dakikası, 30'a yuvarlı). Otomatikte: genelde başladığın saatten 30 dk sonra. */
export function reminderMinute(n: NotifyState = getState().notify): number {
  if (!n.auto) return n.time
  if (n.times.length < 3) return 19 * 60
  const sorted = [...n.times].sort((a, b) => a - b)
  const median = sorted[Math.floor(sorted.length / 2)]
  return Math.min(21 * 60 + 30, Math.max(8 * 60, Math.round((median + 30) / 30) * 30))
}

export const fmtMinute = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`

function ensureId(): string {
  let id = getState().notify.id
  if (!id) {
    const b = crypto.getRandomValues(new Uint8Array(18))
    id = btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
    setState((s) => {
      s.notify.id = id
    })
  }
  return id
}

function keyBytes(b64: string) {
  const s = b64.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64.length + 3) % 4)
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
}

async function post(path: string, body: unknown) {
  const r = await fetch(PUSH_API + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  if (!r.ok) throw new Error(`sunucu ${r.status}`)
  return r.json()
}

function payload(extra: Record<string, unknown> = {}) {
  const s = getState()
  const n = s.notify
  const studied = (s.activity[todayKey()]?.xp ?? 0) > 0
  return {
    id: n.id,
    tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
    minute: reminderMinute(n),
    daily: n.daily,
    streak: n.streak,
    ...(studied ? { studied: todayKey() } : {}),
    ...extra,
  }
}

/** İzin ister, abone olur ve sunucuya kaydeder. Sonucu kullanıcıya gösterilecek kısa kodla döner. */
export async function enable(): Promise<'ok' | 'denied' | 'error'> {
  try {
    if (!PUSH_API || !VAPID_PUBLIC) throw new Error('sunucu ayarlı değil')
    const perm = await Notification.requestPermission()
    if (perm !== 'granted') return 'denied'
    const id = ensureId()
    const reg = await navigator.serviceWorker.ready
    const sub =
      (await reg.pushManager.getSubscription()) ??
      (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(VAPID_PUBLIC) }))
    setState((s) => {
      s.notify.enabled = true
    })
    await post('/sync', payload({ id, sub: sub.toJSON() }))
    await writeSnapshot()
    return 'ok'
  } catch (e) {
    console.warn('Bildirim açılamadı', e)
    setState((s) => {
      s.notify.enabled = false
    })
    return 'error'
  }
}

export async function disable() {
  const id = getState().notify.id
  setState((s) => {
    s.notify.enabled = false
  })
  try {
    const reg = await navigator.serviceWorker.getRegistration()
    await (await reg?.pushManager.getSubscription())?.unsubscribe()
    if (id && PUSH_API) await post('/sync', { id, off: true })
  } catch {
    /* sunucuya ulaşılamazsa sonraki bildirimde abonelik zaten silinir (410) */
  }
}

/** Ayar değişince sunucuya bildir */
export async function pushSettings() {
  if (!getState().notify.enabled || !PUSH_API) return
  await post('/sync', payload()).catch(() => {})
  await writeSnapshot()
}

export async function sendTest(): Promise<boolean> {
  try {
    await post('/sync', payload())
    const r = await post('/test', { id: getState().notify.id })
    return !!r.ok
  } catch {
    return false
  }
}

/** Service worker'ın bildirim yazısını kurduğu küçük özet (sadece bu telefonda, önbellekte) */
async function writeSnapshot() {
  if (!('caches' in window)) return
  const s = getState()
  const pace = s.settings.pace
  const day = currentDay(s)
  const plan = dayPlan(day, pace)
  const { streak } = computeStreak(s.activity)
  const ep = [...episodes]
    .reverse()
    .find((e) => (e.url || e.audio) && !s.podcastsHeard[e.lesson] && lessonDay(e.lesson, pace) <= day)
  const exam = weeklyTests(pace).find((t) => day > t.to && !(s.testScores[t.key] >= 80))
  const snap = {
    name: s.settings.name,
    day,
    words: plan.words.length,
    minutes: MINUTES[pace] ?? 15,
    streak,
    studied: (s.activity[todayKey()]?.xp ?? 0) > 0 ? todayKey() : '',
    podcast: s.notify.podcast && ep ? ep.title : '',
    exam: s.notify.exam && exam ? exam.week : 0,
  }
  const cache = await caches.open('notify')
  await cache.put(new URL(SNAPSHOT, location.origin + import.meta.env.BASE_URL).href, new Response(JSON.stringify(snap), { headers: { 'Content-Type': 'application/json' } }))
}

/** Uygulama açılınca bir kez: çalışma saatini öğren, "bugün çalıştım" bilgisini ve özeti güncel tut */
export function initNotify() {
  let timer: number | undefined
  const tick = () => {
    const s = getState()
    const today = todayKey()
    const studied = (s.activity[today]?.xp ?? 0) > 0
    if (studied && s.notify.lastPing !== today) {
      const now = new Date()
      setState((x) => {
        x.notify.lastPing = today
        x.notify.times = [...x.notify.times, now.getHours() * 60 + now.getMinutes()].slice(-14)
      })
      if (s.notify.enabled && PUSH_API) post('/sync', payload()).catch(() => {})
    }
    if (s.notify.enabled) {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => writeSnapshot().catch(() => {}), 1500)
    }
  }
  subscribe(tick)
  tick()
  // Günde bir kez tazele (saat dilimi, otomatik saat)
  if (getState().notify.enabled && PUSH_API) post('/sync', payload()).catch(() => {})
}
