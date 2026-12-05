// Ders / tekrar / deneme oturumu yürütücüsü.
// Her cevap anında kaydedilir; uygulama kapanırsa oturum kaldığı yerden devam eder.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import { ArrowRight, Check, Sparkles, Trophy, X } from 'lucide-react'
import { getItem, withArt, type Item } from '../data'
import { minimalPairs } from '../data/lessons'
import {
  Build, Cloze, DayIntro, DeHet, LearnCard, LessonView, Listen, MC, Match, Pair, Speak, TypeAnswer, type Answer,
} from '../components/Exercises'
import { Art, AudioButton, Button, IconBadge, Mill, Progress, cx, type Tone } from '../components/ui'
import { NotifyAsk } from '../components/NotifyAsk'
import { shouldAsk } from '../lib/notify'
import { haptic, play, sfx, stopAudio } from '../lib/audio'
import {
  daySession, examSession, exItems, pairsSession, reviewSession, scored, exerciseFor, type Ex,
} from '../lib/exercises'
import { dayPlan, itemsForDays } from '../lib/plan'
import { goTab, type Route } from '../lib/router'
import { difficultIds, dueIds, gradeFor, markPassed, review } from '../lib/srs'
import { addActivity, computeStreak, getState, sessionKey, setState } from '../lib/store'
import { words, sentences } from '../data'

type Mode = Exclude<Extract<Route, { name: 'session' }>['mode'], 'resume'>

interface Run {
  key?: string // kayıt anahtarı (sessionKey)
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

const keyOf = (r: Extract<Route, { name: 'session' }>, pace: number) =>
  sessionKey(r.mode, pace, r.day, r.testKey ?? (r.all ? 'tum' : undefined))

const saveRun = (run: Run) =>
  setState((s) => {
    if (run.key) s.sessions[run.key] = { key: run.key, title: run.title, savedAt: Date.now(), data: run }
  })

const dropRun = (key?: string) =>
  setState((s) => {
    if (key) delete s.sessions[key]
  })

/**
 * Aynı gün / mod daha önce yarım bırakıldıysa oradan devam; yoksa yeni oturum.
 * Saf fonksiyon: kayıt ekran çizilirken değil, Session'ın useEffect'inde yapılır
 * (çizim sırasında store'u değiştirmek React'te "Cannot update a component while rendering" uyarısı verir).
 */
function openRun(r: Extract<Route, { name: 'session' }>): { run: Run | null; isNew: boolean } {
  const s = getState()
  if (r.mode === 'resume') {
    const last = Object.values(s.sessions).sort((a, b) => b.savedAt - a.savedAt)[0]
    return { run: (last?.data as Run) ?? null, isNew: false }
  }
  const key = keyOf(r, s.settings.pace) ?? undefined
  const saved = key ? (s.sessions[key]?.data as Run | undefined) : undefined
  if (saved && saved.idx < saved.queue.length) return { run: { ...saved, key }, isNew: false }
  const run = createRun(r)
  if (run) run.key = key
  return { run, isNew: true }
}

export default function Session({ route }: { route: Extract<Route, { name: 'session' }> }) {
  const [opened] = useState(() => openRun(route))
  const [run, setRun] = useState<Run | null>(opened.run)
  const [answer, setAnswer] = useState<Answer | null>(null)
  const [finished, setFinished] = useState(false)
  const [confirmQuit, setConfirmQuit] = useState(false)

  useEffect(() => () => stopAudio(), [])
  // Yeni oturumu açılır açılmaz kaydet (yarım kalırsa aynı yerden dönülsün)
  useEffect(() => {
    if (opened.isNew && opened.run) saveRun(opened.run)
  }, [opened])

  if (!run) {
    return (
      <div className="pt-safe mx-auto flex min-h-dvh max-w-xl flex-col items-center justify-center p-6 text-center">
        <Art name="degirmen" alt="Yel değirmeni" className="h-40 w-40" />
        <h1 className="mt-4 text-[28px] font-black leading-tight">Şu an yapılacak bir şey yok</h1>
        <p className="mt-2 font-bold text-muted">Tekrar edilecek kelimen kalmadı ya da henüz yeterli kelime öğrenmedin.</p>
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
          if (r) {
            r.key = run.key
            saveRun(r)
          }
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
    })
    dropRun(r.key)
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
    if (pct >= 80) confetti({ particleCount: 120, spread: 75, origin: { y: 0.7 }, colors: ['#1e4fd8', '#9db6f7', '#ff7a1a', '#ffffff'] })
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
      <header className="pt-safe sticky top-0 z-20 bg-white/[0.97] px-4 pb-3 dark:bg-night/[0.97]">
        <div className="flex items-center gap-3 pt-1">
          <button aria-label="Kapat" onClick={() => setConfirmQuit(true)} className="tap grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white text-ink shadow-[inset_0_0_0_1.5px_var(--color-line)] dark:bg-night-2 dark:text-slate-200 dark:shadow-[inset_0_0_0_1.5px_rgb(255_255_255/0.1)]">
            <X size={20} strokeWidth={2.8} />
          </button>
          <Progress value={progress} tone="orange" className="flex-1" />
          <span className="text-[15px] font-black tabular-nums">{Math.min(run.idx + 1, total)}/{total}</span>
          <span className="flex items-center gap-1 text-[14px] font-black text-tangerine-ink dark:text-orange-300">
            <Sparkles size={15} strokeWidth={2.6} /> {run.xp}
          </span>
        </div>
      </header>

      <main
        className={cx('flex flex-1 flex-col px-4 pt-3', ex.type === 'lesson' || ex.type === 'intro' ? 'pb-0' : ex.type === 'learn' ? 'pb-24' : 'pb-10')}
        // Cevap paneli açıkken alttaki boşluk panelin boyu kadar: panel hiçbir şeyi kapatmaz
        style={answer ? { paddingBottom: 'calc(var(--fb-h, 240px) + 16px)' } : undefined}
        key={ex.key}
      >
        <ScrollTop />
        {ex.type === 'lesson' && <LessonView id={ex.lessonId} onNext={next} />}
        {ex.type === 'intro' && <DayIntro day={ex.day} onNext={next} />}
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
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 p-4 sm:items-center" onClick={() => setConfirmQuit(false)}>
          <div className="animate-rise pb-safe w-full max-w-md rounded-[28px] bg-white p-6 dark:bg-night-2" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-[24px] font-black leading-tight">Dersi şimdi bırakmak mı istiyorsun?</h3>
            <p className="mt-2 font-bold text-muted">İlerlemen kaydedildi. {run.mode === 'day' ? `Gün ${run.day}'i tekrar açınca` : 'Tekrar açınca'} kaldığın yerden devam eder.</p>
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
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => { ref.current?.focus({ preventScroll: true }) }, [])
  // Panelin boyunu sayfaya bildir; içerik panelin altında kaldıysa görünür yere kaydır
  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const root = document.documentElement
    const apply = () => root.style.setProperty('--fb-h', `${el.offsetHeight}px`)
    apply()
    const ro = new ResizeObserver(apply)
    ro.observe(el)
    const t = setTimeout(() => {
      if (root.scrollHeight > window.innerHeight + 2) window.scrollTo({ top: root.scrollHeight, behavior: 'smooth' })
    }, 60)
    return () => { ro.disconnect(); clearTimeout(t); root.style.removeProperty('--fb-h') }
  }, [])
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
    <div ref={box} className="animate-rise pb-safe fixed inset-x-0 bottom-0 z-30 rounded-t-[28px] bg-white shadow-[0_-1.5px_0_var(--color-line)] dark:bg-night-2 dark:shadow-[0_-1px_0_rgb(255_255_255/0.1)]">
      <div className="mx-auto max-w-xl px-5 pb-3 pt-4">
        <div className={cx('flex items-start gap-3.5 rounded-[20px] p-4', ok ? 'bg-emerald-50 dark:bg-emerald-500/10' : 'bg-rose-50 dark:bg-rose-500/10')}>
          <div className={cx('animate-pop grid h-12 w-12 shrink-0 place-items-center rounded-full text-white', ok ? 'bg-emerald-500' : 'bg-rose-500')}>
            {ok ? <Check size={26} strokeWidth={3} /> : <X size={26} strokeWidth={3} />}
          </div>
          <div className="min-w-0 flex-1">
            <p className={cx('text-[22px] font-black leading-tight', ok ? 'text-emerald-800 dark:text-emerald-200' : 'text-rose-800 dark:text-rose-200')}>
              {ok ? (answer.hard ? 'Neredeyse!' : pickPraise()) : 'Doğru cevap:'}
            </p>
            {correctText && (
              <div className="mt-1 flex items-center gap-2">
                <p className={cx('text-[20px] font-black leading-tight', ok ? 'text-emerald-900 dark:text-emerald-100' : 'text-rose-900 dark:text-rose-100')}>{correctText}</p>
                {item && <AudioButton text={item.nl} opts={{ kind: item.kind }} size="sm" />}
              </div>
            )}
            {sub && <p className={cx('mt-0.5 text-[15px] font-bold', ok ? 'text-emerald-800/80 dark:text-emerald-200/70' : 'text-rose-800/80 dark:text-rose-200/70')}>{sub}</p>}
            {!ok && item?.kind === 'word' && ex.type === 'dehet' && <p className="mt-1 text-[14px] text-rose-800/80 dark:text-rose-200/70">İpucu: "{withArt(item)}" diye birlikte ezberle.</p>}
          </div>
        </div>
        <button ref={ref} onClick={onNext} className={cx('mt-4 flex h-14 w-full items-center justify-center gap-2 rounded-full text-[18px] font-black text-white transition-all duration-100 active:translate-y-[3px] active:shadow-none', ok ? 'bg-emerald-500 shadow-[0_4px_0_#047857]' : 'bg-rose-500 shadow-[0_4px_0_#be123c]')}>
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
  // Biten bir dersten sonra bir kez: "Yarın hatırlatayım mı?"
  const [ask, setAsk] = useState(false)
  useEffect(() => {
    if (!passed || run.mode !== 'day' || !shouldAsk()) return
    const t = setTimeout(() => setAsk(true), 1200)
    return () => clearTimeout(t)
  }, [passed, run.mode])
  const headline =
    run.mode === 'day' ? (passed ? `Gün ${run.day} tamamlandı!` : `Gün ${run.day} bitti`) :
      run.mode === 'exam' ? (passed ? 'Denemeyi geçtin!' : 'Deneme bitti') :
        run.mode === 'pairs' ? 'Kulağın gelişiyor!' : 'Tekrar tamamlandı!'
  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col px-4 pb-8">
      {/* Üstte mavi riso bant + gün çizimi */}
      <div className="riso relative -mx-4 flex flex-col items-center px-5 pb-10 text-center" style={{ paddingTop: 'calc(max(env(safe-area-inset-top), 0.75rem) + 0.75rem)' }}>
        <span className="grid h-44 w-44 place-items-center rounded-full bg-white shadow-[0_0_0_14px_var(--color-cobalt-soft)] short:h-36 short:w-36">
          <Art name={passed ? 'bisiklet' : 'degirmen'} alt="" className="h-36 w-36 short:h-28 short:w-28" />
        </span>
        <h1 className="animate-rise mt-7 text-[32px] font-black leading-tight">{headline}</h1>
        <p className="mt-2 max-w-[32ch] text-[15px] font-bold text-[#d6e2ff]">
          {passed ? 'Harika gidiyorsun. Beynin bu kelimeleri tam unutacağı zaman tekrar göreceksin.' : run.mode === 'day' ? 'Günü tamamlamak için %80 gerekiyor. Bir tur daha yaparsan çok daha kalıcı olur!' : 'Yanlışlar tekrar listene eklendi. Yakında yine karşına çıkacaklar.'}
        </p>
        <svg viewBox="0 0 390 24" preserveAspectRatio="none" aria-hidden="true" className="pointer-events-none absolute inset-x-0 -bottom-px h-6 w-full">
          <path d="M0 12Q24.4 0 48.75 12T97.5 12T146.25 12T195 12T243.75 12T292.5 12T341.25 12T390 12V24H0Z" className="fill-white dark:fill-night" />
        </svg>
      </div>
      <div className="-mt-2 grid grid-cols-3 gap-3">
        <Stat icon={<Trophy size={18} />} value={`%${pct}`} label="doğruluk" tone={passed ? 'blue' : 'orange'} />
        <Stat icon={<Sparkles size={18} />} value={`+${run.xp}`} label="XP" tone="orange" />
        <Stat icon={run.mode === 'day' ? <Sparkles size={18} /> : <Mill size={19} />} value={run.mode === 'day' ? String(run.newIds.length) : String(streak)} label={run.mode === 'day' ? 'yeni öğe' : 'gün seri'} tone="blue" />
      </div>
      <p className="mt-3 text-center text-[13px] font-bold text-slate-400">{minutes} dk · {streak} gün seri</p>
      {wrong.length > 0 && (
        <div className="mt-6">
          <h2 className="mb-2 px-1 text-[19px] font-black">Tekrar edilecekler</h2>
          <div className="divide-y-[1.5px] divide-line dark:divide-white/10">
            {wrong.map((it) => (
              <div key={it.id} className="flex items-center gap-3 px-1 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-black">{it.kind === 'word' ? withArt(it) : it.nl}</p>
                  <p className="truncate text-[14px] font-bold text-muted">{it.tr}</p>
                </div>
                <AudioButton text={it.nl} opts={{ kind: it.kind }} size="sm" />
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="mt-auto grid gap-3 pt-8">
        {ask && <NotifyAsk onClose={() => setAsk(false)} />}
        <Button onClick={() => goTab('home')}>Devam <ArrowRight size={19} strokeWidth={2.8} /></Button>
        {(run.mode === 'day' || run.mode === 'pairs') && (
          <Button variant="secondary" onClick={onRestart}>{run.mode === 'day' ? 'Günü tekrar çöz' : 'Bir tur daha'}</Button>
        )}
      </div>
    </div>
  )
}

function Stat({ icon, value, label, tone }: { icon: React.ReactNode; value: string; label: string; tone: Tone }) {
  return (
    <div className="card flex flex-col items-center p-3.5">
      <IconBadge tone={tone} className="h-9 w-9 rounded-xl">{icon}</IconBadge>
      <span className="mt-2 text-[24px] font-black leading-none">{value}</span>
      <span className="mt-1 text-[12px] font-bold text-muted">{label}</span>
    </div>
  )
}

// Her yeni alıştırma sayfanın en üstünden açılır
function ScrollTop() {
  useEffect(() => { window.scrollTo(0, 0) }, [])
  return null
}
