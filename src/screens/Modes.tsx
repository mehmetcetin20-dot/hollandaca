// Dinleme modu, konuşma modu ve tek başına mini ders ekranı.
import { useEffect, useRef, useState } from 'react'
import { Emoji } from '../components/Emoji'
import { Pause, Play, SkipBack, SkipForward } from 'lucide-react'
import { catInfo, sentences, words, withArt, type Item, type SentenceCat } from '../data'
import { LessonView, SpeakPanel } from '../components/Exercises'
import { Button, TopBar, cx, fit } from '../components/ui'
import { play, speak, stopAudio } from '../lib/audio'
import { currentDay, dayPlan } from '../lib/plan'
import { back } from '../lib/router'
import { getState, useStore } from '../lib/store'
import { shuffle } from '../lib/text'

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
const img = (name: string) => `${import.meta.env.BASE_URL}img/${name}`
const chipOn = 'bg-gradient-to-b from-[#2b59c3] to-delft-800 text-white shadow-[0_8px_16px_-8px_rgba(28,61,136,0.9)]'
const chipOff = 'bg-white text-slate-600 shadow-[0_6px_14px_-10px_rgba(33,76,169,0.4)] ring-1 ring-delft-900/[0.06] dark:bg-night-2 dark:text-slate-300 dark:ring-white/10'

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
      <main className="flex flex-1 flex-col px-5 pb-10">
        <div className="scrollbar-none -mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
          {([['learned', 'Öğrendiklerim'], ['today', 'Bugünün dersi'], ['sentences', '100 cümle'], ['words', '500 kelime']] as const).map(([k, l]) => (
            <button key={k} onClick={() => setSource(k)} className={cx('tap shrink-0 rounded-full px-3.5 py-2 text-[14px] font-bold', source === k ? chipOn : chipOff)}>{l}</button>
          ))}
        </div>

        {it ? (
          <div className="card mt-5 flex flex-1 flex-col p-3">
            {/* Üstte kanal fotoğrafı, köşede kelimenin emojisi */}
            <div className="relative h-36 overflow-hidden rounded-[22px]">
              <img src={img('canal.webp')} alt="" className="h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-delft-950/35 to-transparent" />
              <span className="absolute right-3 top-3 rounded-full bg-white/90 px-3 py-1 text-[13px] font-bold text-delft-700 shadow-sm">{i + 1} / {list.length}</span>
              {it.kind === 'word' && <span className="absolute bottom-3 left-3 grid h-14 w-14 place-items-center rounded-2xl bg-white/95 text-[32px] shadow-lg"><Emoji e={it.emoji} /></span>}
            </div>
            <div className="flex flex-1 flex-col items-center justify-center px-3 py-6 text-center">
              <h2 className={cx('font-display break-words font-semibold leading-tight', it.kind === 'word' ? fit(withArt(it)) : 'text-[28px] leading-snug')}>{it.kind === 'word' ? withArt(it) : it.nl}</h2>
              <p className={cx('mt-3 text-xl font-medium transition', phase === 'nl' ? 'text-transparent' : 'text-slate-700 dark:text-slate-200')}>{it.tr}</p>
              {it.kind === 'word' && (
                <p className={cx('mt-4 rounded-2xl px-4 py-3 text-[16px] transition', phase === 'ex' ? 'bg-delft-50 text-slate-700 dark:bg-white/5 dark:text-slate-200' : 'text-transparent')}>{it.ex}<br /><span className={cx('text-[14px]', phase === 'ex' && 'text-slate-500 dark:text-slate-400')}>{it.exTr}</span></p>
              )}
            </div>
          </div>
        ) : (
          <p className="mt-16 text-center text-slate-500">Bu listede henüz öğe yok.</p>
        )}

        <div className="mt-6 flex items-center justify-center gap-6">
          <button onClick={() => jump(-1)} aria-label="Önceki" className="tap grid h-14 w-14 place-items-center rounded-full bg-white shadow-[0_10px_22px_-14px_rgba(33,76,169,0.6)] ring-1 ring-delft-900/[0.06] dark:bg-night-2 dark:ring-white/10"><SkipBack size={22} /></button>
          <button onClick={() => { if (playing) { run.current++; stopAudio() } setPlaying(!playing) }} disabled={!list.length} aria-label={playing ? 'Duraklat' : 'Oynat'} className="tap grid h-20 w-20 place-items-center rounded-full bg-gradient-to-b from-[#2b59c3] to-delft-800 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_0_0_8px_rgba(57,119,245,0.12),0_16px_30px_-12px_rgba(28,61,136,0.95)]">
            {playing ? <Pause size={34} fill="currentColor" /> : <Play size={34} fill="currentColor" className="ml-1" />}
          </button>
          <button onClick={() => jump(1)} aria-label="Sonraki" className="tap grid h-14 w-14 place-items-center rounded-full bg-white shadow-[0_10px_22px_-14px_rgba(33,76,169,0.6)] ring-1 ring-delft-900/[0.06] dark:bg-night-2 dark:ring-white/10"><SkipForward size={22} /></button>
        </div>
        <label className="mt-6 flex items-center justify-center gap-2 text-[15px] text-slate-600 dark:text-slate-300">
          <input type="checkbox" checked={readTr} onChange={(e) => setReadTr(e.target.checked)} className="h-5 w-5 accent-delft-600" />
          Türkçesini sesli oku
        </label>
        <p className="mt-2 text-center text-[13px] text-slate-400">Sıra: Hollandaca → (düşün) → Türkçe → Hollandaca → örnek cümle</p>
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
      <main className="flex flex-1 flex-col px-5 pb-10">
        <div className="scrollbar-none -mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
          <button onClick={() => { setCat('all'); setI(0) }} className={cx('tap shrink-0 rounded-full px-3.5 py-2 text-[14px] font-bold', cat === 'all' ? chipOn : chipOff)}>Tümü</button>
          {(Object.keys(catInfo) as SentenceCat[]).map((c) => (
            <button key={c} onClick={() => { setCat(c); setI(0) }} className={cx('tap shrink-0 rounded-full px-3.5 py-2 text-[14px] font-bold', cat === c ? chipOn : chipOff)}>
              <Emoji e={catInfo[c].emoji} /> {catInfo[c].label}
            </button>
          ))}
        </div>
        {/* Kafe fotoğraflı ipucu */}
        <div className="relative mt-5 overflow-hidden rounded-[24px] shadow-[0_16px_32px_-20px_rgba(33,76,169,0.7)]">
          <img src={img('cafe.webp')} alt="" className="absolute inset-0 h-full w-full object-cover object-[60%_50%]" />
          <div className="absolute inset-0 bg-gradient-to-r from-delft-950/85 via-delft-900/60 to-delft-900/10" />
          <div className="relative max-w-[75%] p-5 text-white">
            <p className="font-display text-[22px] font-semibold leading-tight">Dinle, söyle, karşılaştır</p>
            <p className="mt-1.5 text-[14px] leading-snug text-white/85">Önce dinle, sonra mikrofona dokunup aynı tonla söyle. Bu yöntem akıcılığı ve tonlamayı geliştirir.</p>
          </div>
        </div>
        <div className="mt-5" key={it.id}>
          <SpeakPanel text={it.nl} tr={it.tr} kind="sentence" />
        </div>
        <div className="mt-auto grid grid-cols-2 gap-3 pt-8">
          <Button variant="secondary" disabled={i === 0} onClick={() => setI(i - 1)}>Önceki</Button>
          <Button onClick={() => setI((i + 1) % list.length)}>Sonraki</Button>
        </div>
        <p className="mt-3 text-center text-[13px] text-slate-400">{Math.min(i, list.length - 1) + 1} / {list.length}</p>
      </main>
    </div>
  )
}

export function LessonScreen({ id }: { id: string }) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col">
      <TopBar title="Mini ders" />
      <main className="flex flex-1 flex-col px-5 pb-10">
        <LessonView id={id} onNext={back} nextLabel="Tamam" />
      </main>
    </div>
  )
}
