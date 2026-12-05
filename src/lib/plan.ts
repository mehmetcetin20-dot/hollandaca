// Günlük plan: 500 kelime + 100 cümle seçilen tempoya göre günlere bölünür.
import { sentences, words, type Item, type Sentence, type Word } from '../data'
import { lessons, type Lesson } from '../data/lessons'
import type { AppState } from './store'

export const PACES = [5, 10, 15, 20]

export function totalDays(pace: number) {
  return Math.ceil(words.length / pace)
}

export interface DayPlan {
  day: number
  words: Word[]
  sentences: Sentence[]
  lesson?: Lesson
  week: number
}

export function dayPlan(day: number, pace: number): DayPlan {
  const T = totalDays(pace)
  const w = words.slice((day - 1) * pace, day * pace)
  const s = sentences.slice(Math.floor(((day - 1) * sentences.length) / T), Math.floor((day * sentences.length) / T))
  return { day, words: w, sentences: s, lesson: lessonForDay(day, pace), week: Math.ceil(day / 7) }
}

export function lessonForDay(day: number, pace: number): Lesson | undefined {
  const T = totalDays(pace)
  const step = Math.max(1, Math.floor(T / lessons.length))
  const i = lessons.findIndex((_, i) => Math.min(T, 1 + i * step) === day)
  return i >= 0 ? lessons[i] : undefined
}

/** Bir mini dersin plandaki günü (lessonForDay'in tersi) */
export function lessonDay(lessonId: string, pace: number): number {
  const T = totalDays(pace)
  const step = Math.max(1, Math.floor(T / lessons.length))
  const i = Math.max(0, lessons.findIndex((l) => l.id === lessonId))
  return Math.min(T, 1 + i * step)
}

export type DayStatus = 'done' | 'started' | 'new'

export function dayStatus(p: DayPlan, s: AppState): { status: DayStatus; progress: number; score?: number } {
  const ids = [...p.words, ...p.sentences].map((x) => x.id)
  const passed = ids.filter((id) => s.cards[id]?.passed).length
  const seen = ids.filter((id) => s.cards[id]).length
  const score = s.dayScores[`${s.settings.pace}-${p.day}`]
  const open = !!s.sessions[`day-${s.settings.pace}-${p.day}`]
  const status: DayStatus = passed === ids.length ? 'done' : seen > 0 || open ? 'started' : 'new'
  return { status, progress: ids.length ? passed / ids.length : 0, score }
}

export function currentDay(s: AppState): number {
  const T = totalDays(s.settings.pace)
  for (let d = 1; d <= T; d++) if (dayStatus(dayPlan(d, s.settings.pace), s).status !== 'done') return d
  return T
}

/** Haftalık denemeler: her 7 günde bir + son hafta */
export function weeklyTests(pace: number) {
  const T = totalDays(pace)
  const out: { week: number; from: number; to: number; key: string }[] = []
  for (let w = 1; (w - 1) * 7 < T; w++) {
    const from = (w - 1) * 7 + 1
    const to = Math.min(T, w * 7)
    out.push({ week: w, from, to, key: `${pace}-w${w}` })
  }
  return out
}

export function itemsForDays(from: number, to: number, pace: number): Item[] {
  const out: Item[] = []
  for (let d = from; d <= to; d++) {
    const p = dayPlan(d, pace)
    out.push(...p.words, ...p.sentences)
  }
  return out
}
