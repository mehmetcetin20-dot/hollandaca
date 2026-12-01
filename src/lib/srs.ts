// FSRS aralıklı tekrar: her kelime/cümle için "unutmadan hemen önce" tekrar zamanı hesaplar.
import { createEmptyCard, fsrs, generatorParameters, Rating, type Grade } from 'ts-fsrs'
import { getState, setState, type CardState } from './store'

const scheduler = fsrs(
  generatorParameters({
    request_retention: 0.9,
    enable_fuzz: true,
    learning_steps: ['10m'],
    relearning_steps: ['10m'],
    maximum_interval: 365,
  }),
)

export { Rating }

export function gradeFor(correct: boolean, hard = false): Grade {
  if (!correct) return Rating.Again
  return hard ? Rating.Hard : Rating.Good
}

/** Bir öğeyi derecelendir; yeni ise kart oluşturur. */
export function review(id: string, grade: Grade, opts: { passed?: boolean } = {}) {
  setState((s) => {
    const now = new Date()
    const existing = s.cards[id]
    const base = existing?.fsrs ?? createEmptyCard(now)
    const { card } = scheduler.next(base, now, grade)
    const next: CardState = {
      fsrs: JSON.parse(JSON.stringify(card)),
      introducedAt: existing?.introducedAt ?? now.getTime(),
      correct: (existing?.correct ?? 0) + (grade === Rating.Again ? 0 : 1),
      wrong: (existing?.wrong ?? 0) + (grade === Rating.Again ? 1 : 0),
      lastAt: now.getTime(),
      passed: existing?.passed || opts.passed,
    }
    s.cards[id] = next
  })
}

export function markPassed(ids: string[]) {
  setState((s) => {
    for (const id of ids) if (s.cards[id]) s.cards[id].passed = true
  })
}

export const dueTime = (c: CardState) => new Date(c.fsrs.due).getTime()

/** Şu an tekrarı gelmiş öğeler (en gecikmişten başlayarak). */
export function dueIds(now = Date.now()): string[] {
  const cards = getState().cards
  return Object.entries(cards)
    .filter(([, c]) => dueTime(c) <= now)
    .sort((a, b) => dueTime(a[1]) - dueTime(b[1]))
    .map(([id]) => id)
}

/** Kartın öğrenme seviyesi (zorluk merdiveni için): 0 yeni … 4 sağlam */
export function level(c?: CardState): number {
  if (!c) return 0
  const s = c.fsrs.stability
  if (s < 1.5) return 1
  if (s < 5) return 2
  if (s < 15) return 3
  return 4
}

/** Zor kelimeler: en az 2 yanlış ve yanlış oranı yüksek. */
export function difficultIds(): string[] {
  const cards = getState().cards
  return Object.entries(cards)
    .filter(([, c]) => c.wrong >= 2 && c.wrong / Math.max(1, c.correct + c.wrong) >= 0.3)
    .sort((a, b) => b[1].wrong - a[1].wrong)
    .map(([id]) => id)
}

export const isMastered = (c: CardState) => c.fsrs.stability >= 21
