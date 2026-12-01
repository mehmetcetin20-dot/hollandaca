import w1 from './words1.json'
import w2 from './words2.json'
import w3 from './words3.json'
import w4 from './words4.json'
import w5 from './words5.json'
import sentenceRows from './sentences.json'

export type Pos = 'n' | 'v' | 'adj' | 'adv' | 'pron' | 'prep' | 'conj' | 'q' | 'det' | 'num' | 'int'

export interface Word {
  kind: 'word'
  id: string
  index: number
  nl: string
  art: '' | 'de' | 'het'
  tr: string
  forms: string
  say: string
  ex: string
  exTr: string
  emoji: string
  pos: Pos
}

export interface Sentence {
  kind: 'sentence'
  id: string
  index: number
  nl: string
  tr: string
  cat: SentenceCat
  note: string
}

export type Item = Word | Sentence

export type SentenceCat = 'kennis' | 'taal' | 'winkel' | 'cafe' | 'dokter' | 'gemeente' | 'vervoer' | 'werk' | 'huis' | 'dagelijks'

export const catInfo: Record<SentenceCat, { label: string; emoji: string }> = {
  kennis: { label: 'Tanışma', emoji: '👋' },
  taal: { label: 'Dil & anlamama', emoji: '🗣️' },
  winkel: { label: 'Market & alışveriş', emoji: '🛒' },
  cafe: { label: 'Kafe & restoran', emoji: '☕' },
  dokter: { label: 'Doktor & eczane', emoji: '🩺' },
  gemeente: { label: 'Belediye & resmi işler', emoji: '🏛️' },
  vervoer: { label: 'Ulaşım', emoji: '🚆' },
  werk: { label: 'İş', emoji: '💼' },
  huis: { label: 'Ev & komşular', emoji: '🏠' },
  dagelijks: { label: 'Günlük & acil', emoji: '🕒' },
}

export const posLabel: Record<Pos, string> = {
  n: 'isim', v: 'fiil', adj: 'sıfat', adv: 'zarf', pron: 'zamir', prep: 'edat',
  conj: 'bağlaç', q: 'soru', det: 'belirleyici', num: 'sayı', int: 'kalıp',
}

const rows = [...w1, ...w2, ...w3, ...w4, ...w5] as string[][]

export const words: Word[] = rows.map((r, i) => ({
  kind: 'word',
  id: `w${i + 1}`,
  index: i,
  nl: r[0],
  art: r[1] as Word['art'],
  tr: r[2],
  forms: r[3],
  say: r[4],
  ex: r[5],
  exTr: r[6],
  emoji: r[7],
  pos: r[8] as Pos,
}))

export const sentences: Sentence[] = (sentenceRows as string[][]).map((r, i) => ({
  kind: 'sentence',
  id: `s${i + 1}`,
  index: i,
  nl: r[0],
  tr: r[1],
  cat: r[2] as SentenceCat,
  note: r[3],
}))

export const itemsById = new Map<string, Item>([...words, ...sentences].map((x) => [x.id, x]))
export const getItem = (id: string) => itemsById.get(id)!

/** Kelimenin artikelle birlikte gösterimi: "het huis" */
export const withArt = (w: Word) => (w.art && w.pos === 'n' ? `${w.art} ${w.nl}` : w.nl)
