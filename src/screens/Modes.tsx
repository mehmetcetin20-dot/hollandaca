// Dinleme modu, konuşma modu ve tek başına mini ders ekranı.
import { useEffect, useRef, useState } from 'react'
import { Emoji } from '../components/Emoji'
import { Check, ChevronRight, Pause, Play, SkipBack, SkipForward } from 'lucide-react'
import { catInfo, sentences, words, withArt, type Item, type SentenceCat } from '../data'
import { LessonView, SpeakPanel } from '../components/Exercises'
import { Art, BackButton, Button, TopBar, cx, fit } from '../components/ui'
import { lessons } from '../data/lessons'
import { play, speak, stopAudio } from '../lib/audio'
import { currentDay, dayPlan } from '../lib/plan'
import { back, navigate } from '../lib/router'
import { getState, useStore } from '../lib/store'
import { shuffle } from '../lib/text'

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
const chipOn = 'bg-cobalt text-white'
const chipOff = 'box text-ink dark:text-slate-200'

type Source = 'learned' | 'today' | 'sentences' | 'words'

export function ListenMode() {
  const cards = useStore((s) => s.cards)
  const [source, setSource] = useState<Source>(Object.keys(cards).length >= 5 ? 'learned' : 'today')
  const [list, setList] = useState<Item[]>([])
  const [i, setI] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [readTr, setReadTr] = useState(true)
  const [phase, setPhase] = useState<'nl' | 'tr' | 'ex'>('nl')
  const run = useRef(0)

  useEffect(() => {
    const s = getState()
    let l: Item[] = []
    if (source === 'learned') l = shuffle([...words, ...sentences].filter((x) => s.cards[x.id]))
    if (source === 'today') { const p = dayPlan(currentDay(s), s.settings.pace); l = [...p.words, ...p.sentences] }
    if (source === 'sentences') l = sentences
    if (source === 'words') l = words
    setList(l)
    setI(0)
    setPlaying(false)
    stopAudio()
    run.current++
  }, [source])

  useEffect(() => () => { run.current++; stopAudio() }, [])

  useEffect(() => {
    if (!playing || !list.length) return
    const my = ++run.current
    const alive = () => run.current === my
    ;(async () => {
      for (let k = i; k < list.length && alive(); k++) {
        const it = list[k]
        setI(k)
        setPhase('nl')
        await play(it.nl, { kind: it.kind })
        if (!alive()) return
        await wait(1200)
        if (!alive()) return
        setPhase('tr')
        if (readTr) await speak(it.tr.split(';')[0], 'tr-TR')
        else await wait(1500)
        if (!alive()) return
        await wait(700)
        await play(it.nl, { kind: it.kind })
        if (!alive()) return
        if (it.kind === 'word') {
          setPhase('ex')
          await wait(600)
          await play(it.ex, { voice: 'F', kind: 'sentence' })
        }
        if (!alive()) return
        await wait(1500)
      }
      if (alive()) setPlaying(false)
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, list])

  const jump = (d: number) => {
    run.current++
    stopAudio()
    const n = Math.max(0, Math.min(list.length - 1, i + d))
    setI(n)
    if (playing) { setPlaying(false); setTimeout(() => setPlaying(true), 50) }
  }
  const it = list[i]

  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col">
      <TopBar title="Dinleme modu" />
      <main className="flex flex-1 flex-col px-4 pb-10">
        <div className="scrollbar-none -mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
          {([['learned', 'Öğrendiklerim'], ['today', 'Bugünün dersi'], ['sentences', '100 cümle'], ['words', '500 kelime']] as const).map(([k, l]) => (
            <button key={k} onClick={() => setSource(k)} className={cx('tap h-9 shrink-0 rounded-full px-3.5 text-[14px] font-extrabold', source === k ? chipOn : chipOff)}>{l}</button>
          ))}
        </div>

        {it ? (
          <div className="card mt-4 flex flex-1 flex-col p-2.5">
            {/* Üstte mavi riso panel: kelimenin resmi beyaz dairede */}
            <div className="riso relative grid h-40 place-items-center overflow-hidden rounded-[16px]">
              <span className="absolute right-3 top-3 rounded-full bg-cobalt-soft px-3 py-1 text-[13px] font-black text-white">{i + 1} / {list.length}</span>
              {it.kind === 'word' ? (
                <span className="grid h-28 w-28 place-items-center rounded-full bg-white text-[56px] shadow-[0_0_0_14px_var(--color-cobalt-soft)]"><Emoji e={it.emoji} /></span>
              ) : (
                <Art name="dinleme" className="h-36 w-auto" />
              )}
            </div>
            <div className="flex flex-1 flex-col items-center justify-center px-3 py-6 text-center">
              <h2 className={cx('break-words font-black leading-tight', it.kind === 'word' ? fit(withArt(it)) : 'text-[28px] leading-snug')}>{it.kind === 'word' ? withArt(it) : it.nl}</h2>
              <p className={cx('mt-3 text-xl font-bold transition', phase === 'nl' ? 'text-transparent' : 'text-muted dark:text-slate-200')}>{it.tr}</p>
              {it.kind === 'word' && (
                <p className={cx('mt-4 rounded-2xl px-4 py-3 text-[16px] transition', phase === 'ex' ? 'bg-mist font-bold text-ink dark:bg-white/5 dark:text-slate-200' : 'text-transparent')}>{it.ex}<br /><span className={cx('text-[14px]', phase === 'ex' && 'text-muted')}>{it.exTr}</span></p>
              )}
            </div>
          </div>
        ) : (
          <p className="mt-16 text-center text-slate-500">Bu listede henüz öğe yok.</p>
        )}

        <div className="mt-6 flex items-center justify-center gap-6">
          <button onClick={() => jump(-1)} aria-label="Önceki" className="tap card grid h-14 w-14 place-items-center rounded-full"><SkipBack size={22} /></button>
          <button onClick={() => { if (playing) { run.current++; stopAudio() } setPlaying(!playing) }} disabled={!list.length} aria-label={playing ? 'Duraklat' : 'Oynat'} className="grid h-20 w-20 place-items-center rounded-full bg-cobalt text-white shadow-[0_5px_0_var(--color-cobalt-dark)] transition-all duration-100 active:translate-y-[3px] active:shadow-none">
            {playing ? <Pause size={34} fill="currentColor" /> : <Play size={34} fill="currentColor" className="ml-1" />}
          </button>
          <button onClick={() => jump(1)} aria-label="Sonraki" className="tap card grid h-14 w-14 place-items-center rounded-full"><SkipForward size={22} /></button>
        </div>
        <label className="mt-6 flex items-center justify-center gap-2 text-[15px] font-bold text-muted">
          <input type="checkbox" checked={readTr} onChange={(e) => setReadTr(e.target.checked)} className="h-5 w-5 accent-cobalt" />
          Türkçesini sesli oku
        </label>
        <p className="mt-2 text-center text-[13px] font-bold text-slate-400">Sıra: Hollandaca → (düşün) → Türkçe → Hollandaca → örnek cümle</p>
      </main>
    </div>
  )
}

export function SpeakMode() {
  const [cat, setCat] = useState<SentenceCat | 'all'>('all')
  const list = cat === 'all' ? sentences : sentences.filter((s) => s.cat === cat)
  const [i, setI] = useState(0)
  const it = list[Math.min(i, list.length - 1)]
  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col">
      <TopBar title="Konuşma (gölgeleme)" />
      <main className="flex flex-1 flex-col px-4 pb-10">
        <div className="scrollbar-none -mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
          <button onClick={() => { setCat('all'); setI(0) }} className={cx('tap h-9 shrink-0 rounded-full px-3.5 text-[14px] font-extrabold', cat === 'all' ? chipOn : chipOff)}>Tümü</button>
          {(Object.keys(catInfo) as SentenceCat[]).map((c) => (
            <button key={c} onClick={() => { setCat(c); setI(0) }} className={cx('tap h-9 shrink-0 rounded-full px-3.5 text-[14px] font-extrabold', cat === c ? chipOn : chipOff)}>
              {catInfo[c].label}
            </button>
          ))}
        </div>
        {/* İpucu: kafe çizimi */}
        <div className="riso relative mt-4 flex items-center overflow-hidden rounded-[20px] pl-5">
          <div className="min-w-0 flex-1 py-4">
            <p className="text-[20px] font-black leading-tight">Dinle, söyle, karşılaştır</p>
            <p className="mt-1 text-[14px] font-bold leading-snug text-[#d6e2ff]">Önce dinle, sonra mikrofona dokunup aynı tonla söyle.</p>
          </div>
          <span className="mr-2 grid h-24 w-24 shrink-0 place-items-center rounded-full bg-white"><Art name="konusma" className="h-20 w-20" /></span>
        </div>
        <div className="mt-5" key={it.id}>
          <SpeakPanel text={it.nl} tr={it.tr} kind="sentence" />
        </div>
        <div className="mt-auto grid grid-cols-2 gap-3 pt-8">
          <Button variant="secondary" disabled={i === 0} onClick={() => setI(i - 1)}>Önceki</Button>
          <Button onClick={() => setI((i + 1) % list.length)}>Sonraki</Button>
        </div>
        <p className="mt-3 text-center text-[13px] font-bold text-slate-400">{Math.min(i, list.length - 1) + 1} / {list.length}</p>
      </main>
    </div>
  )
}

export function LessonScreen({ id }: { id: string }) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col">
      <TopBar title="Mini ders" />
      <main className="flex flex-1 flex-col px-4">
        <LessonView id={id} onNext={back} nextLabel="Tamam" />
      </main>
    </div>
  )
}

/** Pratik › Mini dersler: kısa telaffuz ve gramer notları */
export function LessonsList() {
  const seen = useStore((s) => s.lessonsSeen)
  return (
    <div className="animate-fade">
      <div className="pt-safe sticky top-0 z-10 -mx-4 bg-white/[0.97] px-4 pb-2 dark:bg-night/[0.97]">
        <div className="flex items-center gap-3 pt-2">
          <BackButton />
          <div className="min-w-0 flex-1">
            <p className="text-[24px] font-black leading-tight">Mini dersler</p>
            <p className="text-[14px] font-bold text-muted">{lessons.filter((l) => seen[l.id]).length} / {lessons.length} okundu</p>
          </div>
          <Art name="ders" alt="" className="h-16 w-16" />
        </div>
      </div>
      <div className="mt-3 grid gap-3">
        {lessons.map((l, i) => {
          const done = !!seen[l.id]
          const pron = l.kind === 'telaffuz'
          return (
            <button key={l.id} onClick={() => navigate({ name: 'lesson', id: l.id })} className="tap card flex w-full items-center gap-3.5 p-4 text-left">
              <span className={cx('grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-[18px] font-black', done ? 'bg-cobalt text-white' : 'bg-mist text-cobalt dark:bg-white/10 dark:text-delft-300')}>
                {done ? <Check size={20} strokeWidth={3} /> : i + 1}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[16px] font-black leading-snug">{l.title}</span>
                <span className={cx('block text-[13px] font-extrabold', pron ? 'text-cobalt dark:text-delft-300' : 'text-tangerine-ink dark:text-orange-300')}>{pron ? 'Telaffuz' : 'Gramer'}</span>
              </span>
              <ChevronRight size={18} strokeWidth={2.6} className="text-slate-400" />
            </button>
          )
        })}
      </div>
    </div>
  )
}
