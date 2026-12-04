// Alıştırma üretici: ders, tekrar, deneme ve ses ayırt etme oturumları.
import { getItem, sentences, words, type Item, type Word } from '../data'
import { minimalPairs } from '../data/lessons'
import type { Voice } from './hash'
import type { DayPlan } from './plan'
import { level } from './srs'
import { getState } from './store'
import { pick, shuffle, tokenize } from './text'

export type Ex =
  | { type: 'lesson'; key: string; lessonId: string }
  | { type: 'intro'; key: string; day: number }
  | { type: 'learn'; key: string; id: string }
  | { type: 'mc'; key: string; id: string; dir: 'nl-tr' | 'tr-nl'; options: string[] }
  | { type: 'listen'; key: string; id: string; options: string[] }
  | { type: 'type'; key: string; id: string }
  | { type: 'dictation'; key: string; id: string }
  | { type: 'dehet'; key: string; id: string }
  | { type: 'match'; key: string; ids: string[] }
  | { type: 'build'; key: string; id: string; tokens: string[] }
  | { type: 'cloze'; key: string; id: string; before: string; after: string; answer: string; options: string[] }
  | { type: 'speak'; key: string; id: string }
  | { type: 'pair'; key: string; pair: number; target: 0 | 1; voice: Voice }

export const scored = (e: Ex) => e.type !== 'lesson' && e.type !== 'learn' && e.type !== 'intro'
export const exItems = (e: Ex): string[] =>
  e.type === 'match' ? e.ids : 'id' in e ? [e.id] : []

let n = 0
const k = (t: string) => `${t}-${Date.now().toString(36)}-${(n++).toString(36)}`

// ---------- Çeldiriciler ----------
function wordDistractors(w: Word, count = 3): Word[] {
  const pool = words.filter((x) => x.id !== w.id && x.nl.toLowerCase() !== w.nl.toLowerCase() && x.tr !== w.tr)
  const same = shuffle(pool.filter((x) => x.pos === w.pos))
  const rest = shuffle(pool.filter((x) => x.pos !== w.pos))
  return [...same, ...rest].slice(0, count)
}

function distractorIds(item: Item, count = 3): string[] {
  if (item.kind === 'word') return wordDistractors(item, count).map((x) => x.id)
  const sameCat = shuffle(sentences.filter((x) => x.id !== item.id && x.cat === item.cat))
  const other = shuffle(sentences.filter((x) => x.id !== item.id && x.cat !== item.cat))
  return [...sameCat.slice(0, 2), ...other].slice(0, count).map((x) => x.id)
}

const opts = (item: Item) => shuffle([item.id, ...distractorIds(item)])

// ---------- Tek tek alıştırma üreticileri ----------
export const mc = (id: string, dir: 'nl-tr' | 'tr-nl'): Ex => ({ type: 'mc', key: k('mc'), id, dir, options: opts(getItem(id)) })
export const listen = (id: string): Ex => ({ type: 'listen', key: k('ls'), id, options: opts(getItem(id)) })
export const typeEx = (id: string): Ex => ({ type: 'type', key: k('ty'), id })
export const dictation = (id: string): Ex => ({ type: 'dictation', key: k('dc'), id })
export const speakEx = (id: string): Ex => ({ type: 'speak', key: k('sp'), id })

export function dehet(id: string): Ex | null {
  const w = getItem(id)
  return w.kind === 'word' && w.pos === 'n' && w.art ? { type: 'dehet', key: k('dh'), id } : null
}

export function build(id: string): Ex | null {
  const s = getItem(id)
  const toks = tokenize(s.nl)
  if (toks.length < 3 || toks.length > 10) return null
  const extra = shuffle(words.filter((w) => !w.nl.includes(' ') && !toks.includes(w.nl))).slice(0, toks.length > 6 ? 1 : 2)
  return { type: 'build', key: k('bd'), id, tokens: shuffle([...toks, ...extra.map((w) => w.nl)]) }
}

export function cloze(id: string): Ex | null {
  const item = getItem(id)
  if (item.kind === 'word') {
    if (item.nl.includes(' ')) return null
    const toks = item.ex.split(' ')
    const idx = toks.findIndex((t) => t.replace(/[.,!?]/g, '').toLowerCase() === item.nl.toLowerCase())
    if (idx < 0) return null
    const clean = toks[idx].replace(/[.,!?]/g, '')
    const punct = toks[idx].slice(clean.length)
    return {
      type: 'cloze', key: k('cz'), id,
      before: toks.slice(0, idx).join(' '),
      after: punct + (idx < toks.length - 1 ? ' ' + toks.slice(idx + 1).join(' ') : ''),
      answer: clean,
      options: shuffle([clean, ...wordDistractors(item).map((w) => (/^[A-Z]/.test(clean) ? cap(w.nl) : w.nl))]),
    }
  }
  const toks = item.nl.split(' ')
  const cands = toks.map((t, i) => [t.replace(/[.,!?]/g, ''), i] as const).filter(([t]) => t.length >= 3 && words.some((w) => w.nl.toLowerCase() === t.toLowerCase()))
  if (!cands.length) return null
  const [clean, idx] = pick(cands)
  const target = words.find((w) => w.nl.toLowerCase() === clean.toLowerCase())!
  const punct = toks[idx].slice(clean.length)
  return {
    type: 'cloze', key: k('cz'), id,
    before: toks.slice(0, idx).join(' '),
    after: punct + (idx < toks.length - 1 ? ' ' + toks.slice(idx + 1).join(' ') : ''),
    answer: clean,
    options: shuffle([clean, ...wordDistractors(target).map((w) => (/^[A-Z]/.test(clean) ? cap(w.nl) : w.nl))]),
  }
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export function pairEx(): Ex {
  return {
    type: 'pair', key: k('pr'),
    pair: Math.floor(Math.random() * minimalPairs.length),
    target: Math.random() < 0.5 ? 0 : 1,
    voice: pick<Voice>(['F', 'M', 'C']),
  }
}

// ---------- Zorluk merdiveni ----------
/** Öğenin seviyesine uygun bir alıştırma seçer: tanı → seç → yaz → söyle */
export function exerciseFor(id: string, opt: { exam?: boolean } = {}): Ex {
  const item = getItem(id)
  const lv = opt.exam ? 3 : level(getState().cards[id])
  const speaking = getState().settings.speaking && !opt.exam
  if (item.kind === 'word') {
    const cands: (Ex | null)[] =
      lv <= 1 ? [mc(id, 'nl-tr'), listen(id)]
        : lv === 2 ? [mc(id, 'tr-nl'), dehet(id), cloze(id), listen(id)]
          : lv === 3 ? [typeEx(id), dictation(id), cloze(id), dehet(id), mc(id, 'tr-nl')]
            : [typeEx(id), dictation(id), speaking ? speakEx(id) : null, cloze(id)]
    return pick(cands.filter(Boolean) as Ex[])
  }
  const cands: (Ex | null)[] =
    lv <= 1 ? [mc(id, 'nl-tr'), listen(id)]
      : lv === 2 ? [build(id), cloze(id), mc(id, 'tr-nl')]
        : [build(id), dictation(id), speaking ? speakEx(id) : null]
  return pick(cands.filter(Boolean) as Ex[])
}

// ---------- Oturumlar ----------
/** Günlük ders: mini ders (yoksa günün ön bilgisi) → yeni kelimeler (4'lü gruplar, hemen hatırlama) → karışık üretim → cümleler */
export function daySession(p: DayPlan): Ex[] {
  const steps: Ex[] = []
  steps.push(p.lesson ? { type: 'lesson', key: k('ls'), lessonId: p.lesson.id } : { type: 'intro', key: k('in'), day: p.day })
  const ws = p.words.map((w) => w.id)
  for (let i = 0; i < ws.length; i += 4) {
    const group = ws.slice(i, i + 4)
    group.forEach((id) => steps.push({ type: 'learn', key: k('ln'), id }))
    shuffle(group).forEach((id, j) => steps.push(j % 2 ? listen(id) : mc(id, 'nl-tr')))
  }
  if (ws.length >= 4) steps.push({ type: 'match', key: k('mt'), ids: shuffle(ws).slice(0, 5) })
  // Üretim turu (karışık): TR→NL, de/het, boşluk doldurma, yazma
  const prod: Ex[] = []
  shuffle(ws).forEach((id, j) => {
    const options = [mc(id, 'tr-nl'), dehet(id), cloze(id), j % 3 === 0 ? typeEx(id) : null].filter(Boolean) as Ex[]
    prod.push(pick(options))
  })
  // Cümleler
  const ss = p.sentences.map((s) => s.id)
  ss.forEach((id) => steps.push({ type: 'learn', key: k('ln'), id }))
  ss.forEach((id) => prod.push(listen(id), build(id) ?? mc(id, 'tr-nl')))
  steps.push(...shuffle(prod))
  if (getState().settings.speaking && ss.length) steps.push(speakEx(pick(ss)))
  return steps
}

export function reviewSession(ids: string[], max = 30): Ex[] {
  return shuffle(ids.slice(0, max)).map((id) => exerciseFor(id))
}

export function examSession(items: Item[], count = 20): Ex[] {
  const chosen = shuffle(items).slice(0, count)
  const out: Ex[] = chosen.map((it) => {
    if (it.kind === 'sentence') return pick([build(it.id), dictation(it.id), mc(it.id, 'tr-nl'), listen(it.id)].filter(Boolean) as Ex[])
    return pick([typeEx(it.id), dictation(it.id), mc(it.id, 'tr-nl'), listen(it.id), dehet(it.id), cloze(it.id)].filter(Boolean) as Ex[])
  })
  return out
}

export function pairsSession(count = 15): Ex[] {
  return Array.from({ length: count }, pairEx)
}
