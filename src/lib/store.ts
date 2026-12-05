// Kalıcı uygulama durumu: localStorage'a her değişiklikte yazılır.
// Uygulama kapanıp açılınca kaldığı yerden devam eder.
import { useSyncExternalStore } from 'react'
import type { Card } from 'ts-fsrs'

export interface CardState {
  fsrs: Card
  introducedAt: number
  correct: number
  wrong: number
  lastAt: number
  passed?: boolean // gün dersinde başarıyla geçildi
}

export interface Settings {
  name: string
  pace: number // günlük yeni kelime
  voice: 'mix' | 'F' | 'M'
  speed: number // 1 normal
  theme: 'system' | 'light' | 'dark'
  sfx: boolean
  speaking: boolean
  dailyGoal: number // XP
  onboarded: boolean
  autoplay: boolean
  /** Profil resmi: '' = baş harf, 'avatar:a01' = çizim avatar (public/avatars), 'data:image/jpeg…' = kendi fotoğrafı (küçültülmüş, sadece bu telefonda) */
  avatar: string
}

export interface DayActivity {
  xp: number
  reviews: number
  learned: number
  ms: number
}

export interface SavedSession {
  key: string
  title: string
  savedAt: number
  data: unknown
}

/** Bir oturumun kayıt anahtarı. Ses ayırt etme (pairs) kaydedilmez. */
export function sessionKey(mode: string, pace: number, day?: number, testKey?: string): string | null {
  if (mode === 'day') return day ? `day-${pace}-${day}` : null
  if (mode === 'review' || mode === 'difficult') return mode
  if (mode === 'exam') return `exam-${testKey ?? 'genel'}`
  return null
}

/** Hatırlatma bildirimleri (bkz. lib/notify.ts). Sunucuya sadece id, push adresi, saat dilimi, saat ve "bugün çalıştı" gider. */
export interface NotifyState {
  id: string // rastgele, kişiyle bağı yok
  enabled: boolean
  asks: number // ders sonunda kaç kez soruldu
  lastAsk: number
  auto: boolean // saat alışkanlıktan
  time: number // elle seçilen saat (günün dakikası)
  daily: boolean
  streak: boolean
  podcast: boolean
  exam: boolean
  /** Son günlerde çalışmaya başlanan saatler (günün dakikası) */
  times: number[]
  lastPing: string // en son "çalıştım" bildirilen gün
}

export interface AppState {
  v: 1
  settings: Settings
  cards: Record<string, CardState>
  dayScores: Record<string, number> // `${pace}-${day}` → en iyi %
  testScores: Record<string, number> // test anahtarı → en iyi %
  lessonsSeen: Record<string, number>
  /** Podcast bölümleri: ders kimliği → "Dinledim" işaretlendiği an */
  podcastsHeard: Record<string, number>
  favorites: Record<string, true>
  notes: Record<string, string> // kişisel ezber notları
  activity: Record<string, DayActivity> // YYYY-MM-DD
  xp: number
  /** Yarım kalan oturumlar: her gün / mod kendi yerini tutar (bkz. sessionKey) */
  sessions: Record<string, SavedSession>
  notify: NotifyState
  /** Eski sürümden kalan tek kayıt; yüklenirken sessions'a taşınır */
  session?: SavedSession | null
  createdAt: number
}

const KEY = 'nederlands-app-v1'

const defaults = (): AppState => ({
  v: 1,
  settings: {
    name: '',
    pace: 10,
    voice: 'mix',
    speed: 1,
    theme: 'system',
    sfx: true,
    speaking: true,
    dailyGoal: 60,
    onboarded: false,
    autoplay: true,
    avatar: '',
  },
  cards: {},
  dayScores: {},
  testScores: {},
  lessonsSeen: {},
  podcastsHeard: {},
  favorites: {},
  notes: {},
  activity: {},
  xp: 0,
  sessions: {},
  notify: {
    id: '',
    enabled: false,
    asks: 0,
    lastAsk: 0,
    auto: true,
    time: 19 * 60,
    daily: true,
    streak: true,
    podcast: true,
    exam: true,
    times: [],
    lastPing: '',
  },
  createdAt: Date.now(),
})

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return defaults()
    const parsed = JSON.parse(raw) as AppState
    const d = defaults()
    const out: AppState = { ...d, ...parsed, settings: { ...d.settings, ...parsed.settings }, notify: { ...d.notify, ...parsed.notify }, sessions: { ...parsed.sessions } }
    // Eski tek kayıtlı "session" → gün/mod anahtarlı kayıt
    const old = parsed.session as (SavedSession & { data: { mode?: string; day?: number; testKey?: string } }) | null | undefined
    if (old?.data?.mode) {
      const k = sessionKey(old.data.mode, out.settings.pace, old.data.day, old.data.testKey)
      if (k) out.sessions[k] = { ...old, key: k }
    }
    delete out.session
    return out
  } catch {
    return defaults()
  }
}

let state: AppState = load()
const listeners = new Set<() => void>()
let saveTimer: number | undefined

function persist() {
  window.clearTimeout(saveTimer)
  saveTimer = window.setTimeout(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state))
    } catch (e) {
      console.error('Kayıt başarısız', e)
    }
  }, 150)
}

// Sayfa kapanırken bekleyen kaydı hemen yaz
if (typeof window !== 'undefined') {
  const flush = () => {
    window.clearTimeout(saveTimer)
    try {
      localStorage.setItem(KEY, JSON.stringify(state))
    } catch {
      /* yok say */
    }
  }
  window.addEventListener('pagehide', flush)
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && flush())
}

export function getState() {
  return state
}

export function setState(fn: (s: AppState) => AppState | void) {
  const draft = structuredClone(state)
  const next = fn(draft) ?? draft
  state = next
  persist()
  listeners.forEach((l) => l())
}

export function subscribe(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function useStore<T>(sel: (s: AppState) => T): T {
  return useSyncExternalStore(subscribe, () => sel(state))
}

export const updateSettings = (patch: Partial<Settings>) =>
  setState((s) => {
    s.settings = { ...s.settings, ...patch }
  })

export function todayKey(d = new Date()) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function addActivity(patch: Partial<DayActivity>) {
  setState((s) => {
    const k = todayKey()
    const a = s.activity[k] ?? { xp: 0, reviews: 0, learned: 0, ms: 0 }
    a.xp += patch.xp ?? 0
    a.reviews += patch.reviews ?? 0
    a.learned += patch.learned ?? 0
    a.ms += patch.ms ?? 0
    s.activity[k] = a
    s.xp += patch.xp ?? 0
  })
}

/**
 * Affedici seri: bugün ya da dün çalışıldıysa seri sürer.
 * Arada tek bir boş gün, son 7 günde başka affedilen gün yoksa "dondurma" ile affedilir.
 */
export function computeStreak(activity: Record<string, DayActivity>): { streak: number; doneToday: boolean } {
  const has = (d: Date) => (activity[todayKey(d)]?.xp ?? 0) > 0
  const d = new Date()
  const doneToday = has(d)
  if (!doneToday) d.setDate(d.getDate() - 1)
  let streak = 0
  let lastFreeze = -100
  for (let i = 0; i < 2000; i++) {
    if (has(d)) {
      streak++
    } else {
      const prev = new Date(d)
      prev.setDate(prev.getDate() - 1)
      if (streak > 0 && i - lastFreeze > 7 && has(prev)) {
        lastFreeze = i
      } else break
    }
    d.setDate(d.getDate() - 1)
  }
  return { streak, doneToday }
}

export function exportBackup() {
  const blob = new Blob([JSON.stringify(state)], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `hollandaca-yedek-${todayKey()}.json`
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}

export async function importBackup(file: File) {
  const text = await file.text()
  const parsed = JSON.parse(text) as AppState
  if (parsed.v !== 1 || !parsed.cards) throw new Error('Geçersiz yedek dosyası')
  // Bildirim kaydı bu telefona ait: yedekten gelmez, olduğu gibi kalır
  setState(() => ({ ...defaults(), ...parsed, settings: { ...defaults().settings, ...parsed.settings }, notify: state.notify }))
}

export function resetAll() {
  setState(() => ({ ...defaults(), settings: { ...state.settings }, notify: state.notify }))
}
