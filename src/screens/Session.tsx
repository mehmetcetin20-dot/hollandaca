// Ders / tekrar / deneme oturumu yürütücüsü.
// Her cevap anında kaydedilir; uygulama kapanırsa oturum kaldığı yerden devam eder.
import { useEffect, useMemo, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import { ArrowRight, Check, Flame, Sparkles, Trophy, X } from 'lucide-react'
import { getItem, withArt, type Item } from '../data'
import { minimalPairs } from '../data/lessons'
import {
  Build, Cloze, DeHet, LearnCard, LessonView, Listen, MC, Match, Pair, Speak, TypeAnswer, type Answer,
} from '../components/Exercises'
import { AudioButton, Button, IconBadge, Progress, Ring, cx, type Tone } from '../components/ui'
import { haptic, play, sfx, stopAudio } from '../lib/audio'
import {
  daySession, examSession, exItems, pairsSession, reviewSession, scored, exerciseFor, type Ex,
} from '../lib/exercises'
import { dayPlan, itemsForDays } from '../lib/plan'
import { goTab, type Route } from '../lib/router'
import { difficultIds, dueIds, gradeFor, markPassed, review } from '../lib/srs'
import { addActivity, computeStreak, getState, setState } from '../lib/store'
import { words, sentences } from '../data'

type Mode = Exclude<Extract<Route, { name: 'session' }>['mode'], 'resume'>

interface Run {
  mode: Mode
  title: string
  day?: number
  testKey?: string
  queue: Ex[]
  idx: number
  first: Record<string, 'good' | 'hard' | 'again'> // öğe → ilk deneme
  retried: string[]
  scoredTotal: number
  scoredRight: number
  xp: number
  newIds: string[]
  startedAt: number
  wrongIds: string[]
}

function createRun(r: Extract<Route, { name: 'session' }>): Run | null {
  const s = getState()
  const pace = s.settings.pace
  const base = { idx: 0, first: {}, retried: [], scoredTotal: 0, scoredRight: 0, xp: 0, newIds: [], startedAt: Date.now(), wrongIds: [] }
  if (r.mode === 'day' && r.day) {
    const p = dayPlan(r.day, pace)
    return { ...base, mode: 'day', day: r.day, title: `Gün ${r.day}`, queue: daySession(p) }
  }
  if (r.mode === 'review') {
    const ids = dueIds()
    if (!ids.length) return null
    return { ...base, mode: 'review', title: 'Günlük tekrar', queue: reviewSession(ids) }
  }
  if (r.mode === 'difficult') {
    const ids = difficultIds()
    if (!ids.length) return null
    return { ...base, mode: 'difficult', title: 'Zor kelimelerim', queue: ids.slice(0, 20).map((id) => exerciseFor(id)) }
  }
  if (r.mode === 'exam') {
    let items: Item[]
    let title = 'Deneme sınavı'
    if (r.from && r.to) {
      items = itemsForDays(r.from, r.to, pace)
      title = `Haftalık deneme · Gün ${r.from}–${r.to}`
    } else if (r.all) {
      items = [...words, ...sentences]
      title = 'Genel deneme (tüm içerik)'
    } else {
      items = [...words, ...sentences].filter((x) => s.cards[x.id])
      title = 'Genel deneme (öğrendiklerim)'
    }
    if (items.length < 4) return null
    return { ...base, mode: 'exam', testKey: r.testKey, title, queue: examSession(items, r.from ? 20 : 30) }
  }
  if (r.mode === 'pairs') return { ...base, mode: 'pairs', title: 'Ses ayırt etme', queue: pairsSession(15) }
  return null
}

const saveRun = (run: Run | null) =>
  setState((s) => {
    s.session = run && run.mode !== 'pairs' ? { key: run.mode, title: run.title, savedAt: Date.now(), data: run } : null
  })

export default function Session({ route }: { route: Extract<Route, { name: 'session' }> }) {
  const [run, setRun] = useState<Run | null>(() => {
    if (route.mode === 'resume') return (getState().session?.data as Run) ?? null
    const r = createRun(route)
    saveRun(r)
    return r
  })
  const [answer, setAnswer] = useState<Answer | null>(null)
  const [finished, setFinished] = useState(false)
  const [confirmQuit, setConfirmQuit] = useState(false)

  useEffect(() => () => stopAudio(), [])

  if (!run) {
    return (
      <div className="pt-safe mx-auto flex min-h-dvh max-w-xl flex-col items-center justify-center p-6 text-center">
        <div className="text-6xl">🎉</div>
        <h1 className="font-display mt-4 text-[28px] font-semibold">Şu an yapılacak bir şey yok</h1>
        <p className="mt-2 text-slate-500">Tekrar edilecek kelimen kalmadı ya da henüz yeterli kelime öğrenmedin.</p>
        <Button className="mt-8 w-full" onClick={() => goTab('home')}>Ana sayfa</Button>
      </div>
    )
  }

  if (finished)
    return (
      <Result
        run={run}
        onRestart={() => {
          const r = createRun({ name: 'session', mode: run.mode, day: run.day })
          saveRun(r)
          setRun(r)
          setAnswer(null)
          setFinished(false)
        }}
      />
    )

  const ex = run.queue[run.idx]
  const total = run.queue.length
  const progress = run.idx / total

  const finish = (r: Run) => {
    // Gün dersi: %80 ve üstü → gün tamamlandı
    const pct = r.scoredTotal ? Math.round((r.scoredRight / r.scoredTotal) * 100) : 100
    setState((s) => {
      if (r.mode === 'day' && r.day) {
        const key = `${s.settings.pace}-${r.day}`
        s.dayScores[key] = Math.max(s.dayScores[key] ?? 0, pct)
      }
      if (r.testKey) s.testScores[r.testKey] = Math.max(s.testScores[r.testKey] ?? 0, pct)
      if (r.mode === 'exam' && !r.testKey) s.testScores['genel'] = Math.max(s.testScores['genel'] ?? 0, pct)
      s.session = null
    })
    if (r.mode === 'day' && r.day && pct >= 80) {
      const p = dayPlan(r.day, getState().settings.pace)
      markPassed([...p.words, ...p.sentences].map((x) => x.id))
    }
    const bonus = r.mode === 'day' && pct >= 80 ? 20 : r.mode === 'exam' && pct >= 80 ? 15 : 0
    addActivity({ xp: bonus, ms: Math.min(Date.now() - r.startedAt, 60 * 60 * 1000) })
    r.xp += bonus
    setRun({ ...r })
    setFinished(true)
    sfx.done()
    if (pct >= 80) confetti({ particleCount: 120, spread: 75, origin: { y: 0.7 }, colors: ['#2a4bd1', '#5f86f7', '#f59e0b', '#10b981', '#ffffff'] })
  }

  const next = () => {
    stopAudio()
    setAnswer(null)
    const r = { ...run, idx: run.idx + 1 }
    if (r.idx >= r.queue.length) return finish(r)
    setRun(r)
    saveRun(r)
  }

  const onAnswer = (a: Answer) => {
    const r: Run = { ...run, first: { ...run.first }, retried: [...run.retried], queue: [...run.queue], newIds: [...run.newIds], wrongIds: [...run.wrongIds] }
    const isRetry = run.retried.includes(ex.key)
    if (!a.skipped && scored(ex)) {
      const items = exItems(ex)
      for (const id of items) {
        const ok = a.perItem ? a.perItem[id] : a.correct
        if (!(id in r.first) && ex.type !== 'pair') {
          r.first[id] = ok ? (a.hard ? 'hard' : 'good') : 'again'
          const wasNew = !getState().cards[id]
          if (wasNew) r.newIds.push(id)
          // FSRS: ilk denemenin sonucu hemen kaydedilir (deneme modunda sadece bilinen öğeler)
          if (run.mode !== 'exam' || !wasNew) review(id, gradeFor(ok, a.hard))
        }
        if (!ok && !r.wrongIds.includes(id)) r.wrongIds.push(id)
      }
      if (!isRetry) {
        r.scoredTotal++
        if (a.correct) r.scoredRight++
      }
      const gained = a.correct ? (isRetry ? 3 : a.hard ? 7 : 10) : 0
      r.xp += gained
      addActivity({ xp: gained, reviews: run.mode === 'review' || run.mode === 'difficult' ? 1 : 0, learned: r.newIds.length - run.newIds.length })
      // Yanlış → sonda tekrar sor (bir kez)
      if (!a.correct && !isRetry && run.mode !== 'exam' && ex.type !== 'match') {
        const again: Ex = ex.type === 'pair' ? { ...ex, key: ex.key + 'r' } : ex.type === 'speak' ? { ...ex, key: ex.key + 'r' } : { ...ex, key: ex.key + 'r' }
        r.queue.push(again)
        r.retried.push(again.key)
      }
      if (a.correct) { sfx.correct(); haptic(10) } else { sfx.wrong(); haptic([30, 50, 30]) }
    }
    setRun(r)
    saveRun({ ...r, idx: r.idx + 1 > r.queue.length - 1 ? r.idx : r.idx + 1 })
    if (a.auto) {
      setTimeout(() => {
        setAnswer(null)
        const n = { ...r, idx: r.idx + 1 }
        if (n.idx >= n.queue.length) finish(n)
        else { setRun(n); saveRun(n) }
      }, 250)
      return
    }
    setAnswer(a)
    // Doğru cevabı seslendir (pekiştirme)
    const item = 'id' in ex && ex.type !== 'speak' ? getItem(ex.id) : null
    if (item && ex.type !== 'listen' && ex.type !== 'dictation') setTimeout(() => play(item.nl, { kind: item.kind }), 250)
  }

  const props = { onAnswer, onNext: next, answered: !!answer }

  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col">
      <header className="pt-safe sticky top-0 z-20 bg-cream/90 px-4 pb-3 backdrop-blur-xl dark:bg-night/90">
        <div className="flex items-center justify-between gap-3 pt-1">
          <button aria-label="Kapat" onClick={() => setConfirmQuit(true)} className="tap grid h-11 w-11 place-items-center rounded-full bg-white text-slate-700 shadow-[0_8px_20px_-12px_rgba(33,76,169,0.55)] ring-1 ring-delft-900/[0.05] dark:bg-night-2 dark:text-slate-200 dark:ring-white/10">
            <X size={22} strokeWidth={2.4} />
          </button>
          <span className="flex items-center gap-1.5 rounded-full bg-white py-2 pl-3 pr-3.5 text-[15px] font-bold text-slate-700 shadow-[0_8px_20px_-12px_rgba(33,76,169,0.55)] ring-1 ring-delft-900/[0.05] dark:bg-night-2 dark:text-slate-100 dark:ring-white/10">
            <Sparkles size={16} className="text-amber-500" /> {run.xp} XP
          </span>
        </div>
        <div className="mt-3 flex items-center gap-3">
          <Progress value={progress} className="h-2.5 flex-1" />
          <span className="text-[14px] font-bold tabular-nums text-slate-700 dark:text-slate-200">{Math.min(run.idx + 1, total)} / {total}</span>
        </div>
      </header>

      <main className="flex flex-1 flex-col px-5 pb-40 pt-3" key={ex.key}>
        {ex.type === 'lesson' && <LessonView id={ex.lessonId} onNext={next} />}
        {ex.type === 'learn' && <LearnCard ex={ex} {...props} />}
        {ex.type === 'mc' && <MC ex={ex} {...props} />}
        {ex.type === 'listen' && <Listen ex={ex} {...props} />}
        {(ex.type === 'type' || ex.type === 'dictation') && <TypeAnswer ex={ex} {...props} />}
        {ex.type === 'dehet' && <DeHet ex={ex} {...props} />}
        {ex.type === 'match' && <Match ex={ex} {...props} />}
        {ex.type === 'build' && <Build ex={ex} {...props} />}
        {ex.type === 'cloze' && <Cloze ex={ex} {...props} />}
        {ex.type === 'speak' && <Speak ex={ex} {...props} />}
        {ex.type === 'pair' && <Pair ex={ex} {...props} />}
      </main>

      {answer && <Feedback ex={ex} answer={answer} onNext={next} />}

      {confirmQuit && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/40 p-4 backdrop-blur-sm sm:items-center" onClick={() => setConfirmQuit(false)}>
          <div className="animate-rise pb-safe w-full max-w-md rounded-[28px] bg-white p-6 dark:bg-night-2" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-display text-[24px] font-semibold leading-tight">Dersi şimdi bırakmak mı istiyorsun?</h3>
            <p className="mt-2 text-slate-500">İlerlemen kaydedildi. Ana sayfadan kaldığın yerden devam edebilirsin.</p>
            <div className="mt-6 grid gap-2.5">
              <Button onClick={() => setConfirmQuit(false)}>Devam et</Button>
              <Button variant="secondary" onClick={() => goTab('home')}>Sonra devam ederim</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function Feedback({ ex, answer, onNext }: { ex: Ex; answer: Answer; onNext: () => void }) {
  const ok = answer.correct
  const item = 'id' in ex ? getItem(ex.id) : null
  const ref = useRef<HTMLButtonElement>(null)
  useEffect(() => { ref.current?.focus() }, [])
  let correctText: string | null = null
  let sub: string | null = null
  if (ex.type === 'pair') {
    const p = minimalPairs[ex.pair]
    correctText = ex.target === 0 ? p[0] : p[2]
    sub = ex.target === 0 ? p[1] : p[3]
  } else if (ex.type === 'cloze') {
    correctText = ex.answer
    sub = item ? (item.kind === 'word' ? item.ex : item.nl) : null
  } else if (item) {
    correctText = item.kind === 'word' ? withArt(item) : item.nl
    sub = item.tr
  }
  return (
    <div className="animate-rise pb-safe fixed inset-x-0 bottom-0 z-30 rounded-t-[30px] bg-white/95 shadow-[0_-16px_40px_-18px_rgba(33,76,169,0.45)] ring-1 ring-delft-900/[0.05] backdrop-blur-xl dark:bg-night-2/95 dark:ring-white/10">
      <div className="mx-auto max-w-xl px-5 pb-3 pt-4">
        <div className={cx('flex items-start gap-3.5 rounded-[22px] p-4 ring-1', ok ? 'bg-emerald-50 ring-emerald-100 dark:bg-emerald-500/10 dark:ring-emerald-400/20' : 'bg-rose-50 ring-rose-100 dark:bg-rose-500/10 dark:ring-rose-400/20')}>
          <div className={cx('animate-pop grid h-12 w-12 shrink-0 place-items-center rounded-full text-white shadow-[0_8px_16px_-8px_rgba(15,23,42,0.5)]', ok ? 'bg-gradient-to-b from-emerald-500 to-emerald-600' : 'bg-gradient-to-b from-rose-500 to-rose-600')}>
            {ok ? <Check size={26} strokeWidth={3} /> : <X size={26} strokeWidth={3} />}
          </div>
          <div className="min-w-0 flex-1">
            <p className={cx('font-display text-[24px] font-semibold leading-tight', ok ? 'text-emerald-800 dark:text-emerald-200' : 'text-rose-800 dark:text-rose-200')}>
              {ok ? (answer.hard ? 'Neredeyse!' : pickPraise()) : 'Doğru cevap:'}
            </p>
            {correctText && (
              <div className="mt-1 flex items-center gap-2">
                <p className={cx('text-[17px] font-semibold', ok ? 'text-emerald-900 dark:text-emerald-100' : 'text-rose-900 dark:text-rose-100')}>{correctText}</p>
                {item && <AudioButton text={item.nl} opts={{ kind: item.kind }} size="sm" />}
              </div>
            )}
            {sub && <p className={cx('mt-0.5 text-[15px]', ok ? 'text-emerald-800/80 dark:text-emerald-200/70' : 'text-rose-800/80 dark:text-rose-200/70')}>{sub}</p>}
            {!ok && item?.kind === 'word' && ex.type === 'dehet' && <p className="mt-1 text-[14px] text-rose-800/80 dark:text-rose-200/70">İpucu: "{withArt(item)}" diye birlikte ezberle.</p>}
          </div>
        </div>
        <button ref={ref} onClick={onNext} className="mt-4 flex h-14 w-full items-center justify-center gap-2 rounded-[20px] bg-gradient-to-b from-delft-600 to-delft-700 text-[17px] font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_12px_26px_-12px_rgba(33,76,169,0.9)] transition-all duration-100 active:scale-[0.98] dark:from-delft-500 dark:to-delft-600">
          Devam <ArrowRight size={19} strokeWidth={2.5} />
        </button>
      </div>
    </div>
  )
}

const praises = ['Harika!', 'Doğru!', 'Çok iyi!', 'Süper!', 'Goed zo!', 'Prima!', 'Bravo!', 'Perfect!']
const pickPraise = () => praises[Math.floor(Math.random() * praises.length)]

function Result({ run, onRestart }: { run: Run; onRestart: () => void }) {
  const pct = run.scoredTotal ? Math.round((run.scoredRight / run.scoredTotal) * 100) : 100
  const streak = useMemo(() => computeStreak(getState().activity).streak, [])
  const passed = pct >= 80
  const wrong = run.wrongIds.map(getItem)
  const minutes = Math.max(1, Math.round((Date.now() - run.startedAt) / 60000))
  const headline =
    run.mode === 'day' ? (passed ? `Gün ${run.day} tamamlandı!` : `Gün ${run.day} bitti`) :
      run.mode === 'exam' ? (passed ? 'Denemeyi geçtin!' : 'Deneme bitti') :
        run.mode === 'pairs' ? 'Kulağın gelişiyor!' : 'Tekrar tamamlandı!'
  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col px-5 pb-8">
      {/* Üstte değirmen fotoğrafı, zemine karışarak */}
      <div className="pointer-events-none relative -mx-5 h-60" aria-hidden="true" style={{ maskImage: 'linear-gradient(to bottom, #000 45%, transparent 100%)', WebkitMaskImage: 'linear-gradient(to bottom, #000 45%, transparent 100%)' }}>
        <img src={`${import.meta.env.BASE_URL}img/hero-home.webp`} alt="" className="h-full w-full object-cover object-[center_35%]" />
      </div>
      <div className="animate-rise relative -mt-32 flex flex-col items-center text-center">
        <div className="relative">
          <div className={cx('absolute inset-0 -z-10 scale-125 rounded-full blur-2xl', passed ? 'bg-emerald-400/30' : 'bg-amber-400/30')} />
          <div className="rounded-full bg-white p-3 shadow-[0_18px_40px_-18px_rgba(29,45,104,0.5)] ring-1 ring-slate-900/[0.06] dark:bg-night-2 dark:ring-white/10">
            <Ring value={pct / 100} size={148} stroke={12} color={passed ? 'stroke-emerald-500' : 'stroke-amber-500'}>
              <div>
                <div className="font-display text-[44px] font-semibold leading-none">%{pct}</div>
                <div className="mt-1 text-[13px] text-slate-500">doğruluk</div>
              </div>
            </Ring>
          </div>
        </div>
        <h1 className="font-display mt-6 text-[34px] font-semibold leading-tight">{headline}</h1>
        <p className="mt-2 text-slate-500 dark:text-slate-400">
          {passed ? 'Harika gidiyorsun. Beynin bu kelimeleri tam unutacağı zaman tekrar göreceksin.' : run.mode === 'day' ? 'Günü tamamlamak için %80 gerekiyor. Bir tur daha yaparsan çok daha kalıcı olur!' : 'Yanlışlar tekrar listene eklendi. Yakında yine karşına çıkacaklar.'}
        </p>
      </div>
      <div className="mt-8 grid grid-cols-3 gap-3">
        <Stat icon={<Sparkles size={18} />} value={`+${run.xp}`} label="XP" tone="amber" />
        <Stat icon={<Flame size={18} />} value={String(streak)} label="gün seri" tone="rose" />
        <Stat icon={<Trophy size={18} />} value={run.mode === 'day' ? String(run.newIds.length) : `${minutes} dk`} label={run.mode === 'day' ? 'yeni öğe' : 'süre'} tone="delft" />
      </div>
      {wrong.length > 0 && (
        <div className="mt-8">
          <h2 className="mb-3 px-1 text-[19px] font-bold">Tekrar edilecekler</h2>
          <div className="card divide-y divide-slate-900/5 dark:divide-white/5">
            {wrong.map((it) => (
              <div key={it.id} className="flex items-center gap-3 p-3.5">
                <AudioButton text={it.nl} opts={{ kind: it.kind }} size="sm" />
                <div className="min-w-0">
                  <p className="truncate font-semibold">{it.kind === 'word' ? withArt(it) : it.nl}</p>
                  <p className="truncate text-[14px] text-slate-500">{it.tr}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="mt-auto grid gap-2.5 pt-8">
        <Button onClick={() => goTab('home')}>Devam <ArrowRight size={19} strokeWidth={2.5} /></Button>
        {(run.mode === 'day' || run.mode === 'pairs') && (
          <Button variant="secondary" onClick={onRestart}>{run.mode === 'day' ? 'Günü tekrar çöz' : 'Bir tur daha'}</Button>
        )}
      </div>
    </div>
  )
}

function Stat({ icon, value, label, tone }: { icon: React.ReactNode; value: string; label: string; tone: Tone }) {
  return (
    <div className="card flex flex-col items-center p-4">
      <IconBadge tone={tone} className="h-9 w-9 rounded-xl">{icon}</IconBadge>
      <span className="mt-2 text-2xl font-bold">{value}</span>
      <span className="text-[12px] text-slate-500">{label}</span>
    </div>
  )
}
