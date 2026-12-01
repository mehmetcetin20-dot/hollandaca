// Uygulamadaki tüm Hollandaca metinleri toplar → scripts/audio_texts.json
// Çalıştır: node scripts/collect_texts.ts  (Node 22.6+ TypeScript'i doğrudan çalıştırır)
import { readFileSync, writeFileSync } from 'node:fs'
import { lessons, minimalPairs } from '../src/data/lessons.ts'

type Item = { text: string; voice: 'F' | 'M' | 'C'; kind: 'word' | 'sentence' }
const out = new Map<string, Item>()
const add = (text: string, voice: Item['voice'], kind: Item['kind']) => out.set(`${voice}|${text}`, { text, voice, kind })

for (let i = 1; i <= 5; i++) {
  const words = JSON.parse(readFileSync(new URL(`../src/data/words${i}.json`, import.meta.url), 'utf8')) as string[][]
  for (const w of words) {
    add(w[0], 'F', 'word')
    add(w[0], 'M', 'word')
    add(w[5], 'F', 'sentence')
  }
}
const sentences = JSON.parse(readFileSync(new URL('../src/data/sentences.json', import.meta.url), 'utf8')) as string[][]
for (const s of sentences) {
  add(s[0], 'F', 'sentence')
  add(s[0], 'M', 'sentence')
}
for (const l of lessons) for (const b of l.blocks) if (b.t === 'ex') add(b.nl, 'F', 'sentence')
for (const p of minimalPairs) for (const w of [p[0], p[2]]) for (const v of ['F', 'M', 'C'] as const) add(w, v, 'word')

writeFileSync(new URL('./audio_texts.json', import.meta.url), JSON.stringify([...out.values()], null, 0))
console.log(`${out.size} ses metni toplandı → scripts/audio_texts.json`)
