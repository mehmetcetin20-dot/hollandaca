// Günün ön bilgisi: mini dersi olmayan günlerde dersten önce gösterilir.
// İçerik o günün kelime ve cümlelerinden otomatik çıkarılır.
import type { Word } from '../data'
import { lessons, type Lesson } from '../data/lessons'
import { dayPlan, lessonForDay, type DayPlan } from './plan'

export interface Tip {
  title: string
  text: string
  examples: Word[]
}

// Okunuş kuralları: kelimenin yazımında arar. Sıra önemli değil; gün numarasına göre dönüşümlü seçilir.
// say: kelimenin okunuş yazısı kurala uyuyor mu (lunch gibi alıntı kelimeler elensin)
const RULES: { title: string; say?: (say: string) => boolean; text: string; test: (nl: string) => boolean }[] = [
  { title: 'g ve ch', say: (s) => s.includes('H'), text: 'İkisi de boğazdan gelen hırıltılı bir H sesi. Türkçedeki g gibi okunmaz.', test: (s) => /g|ch/.test(s.replace(/sch/g, '')) },
  { title: 'sch', say: (s) => /sH/i.test(s), text: 'sch = s + boğaz H\'si. Türkçedeki ş değildir.', test: (s) => s.includes('sch') },
  { title: 'ui', text: 'Türkçede olmayan bir ses: "ay" ile "öy" arası, dudaklar yuvarlak.', test: (s) => s.includes('ui') },
  { title: 'ij ve ei', say: (s) => s.includes('ey'), text: 'İkisi aynı okunur: "ey" gibi.', test: (s) => /ij|ei/.test(s) },
  { title: 'eu', say: (s) => s.includes('ö'), text: 'Uzun ve yuvarlak bir "ö" sesi.', test: (s) => s.includes('eu') },
  { title: 'oe', say: (s) => s.includes('u'), text: 'oe her zaman "u" okunur.', test: (s) => s.includes('oe') },
  { title: 'ou ve au', say: (s) => s.includes('av') || s.includes('au'), text: 'İkisi de "av" gibi okunur.', test: (s) => /ou|au/.test(s) },
  { title: 'ie', say: (s) => s.includes('i'), text: 'ie uzun bir "i" sesidir.', test: (s) => s.includes('ie') },
  { title: 'Çift harf', text: 'Çift yazılan sesli harf uzun okunur: aa, ee, oo, uu.', test: (s) => /aa|ee|oo|uu/.test(s) },
  { title: 'Sondaki d', say: (s) => /t$/.test(s), text: 'Kelime sonundaki d, t gibi okunur.', test: (s) => /d$/.test(s) },
  { title: 'w', say: (s) => s.includes('v'), text: 'w, dudaklar hafifçe yaklaşarak yumuşak bir v gibi okunur.', test: (s) => s.includes('w') },
  { title: 'j', say: (s) => s.includes('y'), text: 'j her zaman "y" okunur.', test: (s) => /(^|[^i])j/.test(s) },
  { title: 'Sondaki -en', say: (s) => /ı$/.test(s), text: 'Konuşmada sondaki -en çoğu zaman "ı" gibi okunur; n neredeyse duyulmaz.', test: (s) => /en$/.test(s) && s.length > 3 },
  { title: 'u', say: (s) => s.includes('ü'), text: 'Tek u, Türkçedeki ü\'ye yakındır.', test: (s) => /(^|[^aeiou])u([^iu]|$)/.test(s) },
]

// ch'si boğazdan okunmayan kelimeler (lunch gibi) alıntıdır: kurallara örnek olmaz
const isLoan = (w: Word) => /ch/.test(w.nl.replace(/sch/g, '')) && !w.say.includes('H')

export function pronunciationTips(p: DayPlan, max = 2): Tip[] {
  const native = p.words.filter((w) => !isLoan(w))
  const matches = RULES.map((r) => ({ r, ex: native.filter((w) => w.nl.split(/\s+/).some((part) => r.test(part.toLowerCase())) && (!r.say || r.say(w.say))) }))
    .filter((m) => m.ex.length > 0)
  if (!matches.length) return []
  // Her gün farklı kurallar öne çıksın
  const start = p.day % matches.length
  const rotated = [...matches.slice(start), ...matches.slice(0, start)]
  return rotated.slice(0, max).map(({ r, ex }) => ({ title: r.title, text: r.text, examples: ex.slice(0, 3) }))
}

/** Bu günden önceki son mini ders (hatırlatma için) */
export function lastLesson(day: number, pace: number): Lesson | undefined {
  for (let d = day - 1; d >= 1; d--) {
    const l = lessonForDay(d, pace)
    if (l) return l
  }
  return undefined
}

export function dayIntro(day: number, pace: number) {
  const p = dayPlan(day, pace)
  const nouns = p.words.filter((w) => w.pos === 'n' && w.art)
  const het = nouns.filter((w) => w.art === 'het')
  const de = nouns.filter((w) => w.art === 'de')
  const plural = nouns.find((w) => w.forms && !/[ ,/]/.test(w.forms) && !isLoan(w))
  const verbs = p.words.filter((w) => w.pos === 'v')
  return {
    plan: p,
    tips: pronunciationTips(p),
    het,
    de,
    plural,
    verbs,
    notes: p.sentences.filter((s) => s.note),
    reminder: lastLesson(day, pace) ?? lessons[0],
  }
}
