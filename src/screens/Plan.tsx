import { useEffect, useRef, useState } from 'react'
import { Check, Lock, Sparkles } from 'lucide-react'
import { withArt } from '../data'
import { AudioButton, Button, PageHeader, Progress, Sheet, cx, tones } from '../components/ui'
import { currentDay, dayPlan, dayStatus, PACES, totalDays, weeklyTests } from '../lib/plan'
import { navigate } from '../lib/router'
import { updateSettings, useStore } from '../lib/store'

export default function Plan() {
  const s = useStore((x) => x)
  const pace = s.settings.pace
  const T = totalDays(pace)
  const cur = currentDay(s)
  const [open, setOpen] = useState<number | null>(null)
  const curRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    curRef.current?.scrollIntoView({ block: 'center' })
  }, [])
  const tests = weeklyTests(pace)
  const doneDays = Array.from({ length: T }, (_, i) => i + 1).filter((d) => dayStatus(dayPlan(d, pace), s).status === 'done').length

  return (
    <div className="animate-fade">
      <PageHeader eyebrow={`${doneDays} / ${T} gün tamam`} title="Plan" sub="Tüm günler açık: ileri gidebilir, geri dönüp tekrar çözebilirsin." />
      <Progress value={doneDays / T} className="mt-4" />

      <div className="card mt-5 p-4">
        <p className="text-[14px] font-semibold">Günlük tempo</p>
        <div className="mt-3 grid grid-cols-4 gap-2">
          {PACES.map((p) => (
            <button key={p} onClick={() => updateSettings({ pace: p })} className={cx('tap rounded-2xl py-2.5 text-center', p === pace ? 'hero' : 'bg-slate-900/[0.04] dark:bg-white/5')}>
              <div className="text-lg font-bold">{p}</div>
              <div className={cx('text-[11px]', p === pace ? 'text-white/80' : 'text-slate-500')}>{totalDays(p)} gün</div>
            </button>
          ))}
        </div>
        <p className="mt-2.5 text-[13px] text-slate-500">Günde {pace} kelime · ~{Math.ceil(100 / T)} cümle. Tempoyu değiştirsen de öğrendiklerin kaybolmaz.</p>
      </div>

      {tests.map((t) => (
        <section key={t.week} className="mt-8">
          <div className="mb-3 flex items-center gap-3 px-1">
            <span className="font-display text-[22px] font-semibold">Hafta {t.week}</span>
            <span className="h-px flex-1 bg-gradient-to-r from-slate-900/15 to-transparent dark:from-white/15" />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {Array.from({ length: t.to - t.from + 1 }, (_, i) => t.from + i).map((d) => {
              const p = dayPlan(d, pace)
              const st = dayStatus(p, s)
              const isCur = d === cur
              const done = st.status === 'done'
              return (
                <button
                  key={d}
                  ref={isCur ? curRef : undefined}
                  onClick={() => setOpen(d)}
                  className={cx(
                    'tap relative overflow-hidden rounded-[24px] p-4 text-left',
                    isCur ? 'hero' : done ? 'bg-emerald-50 ring-1 ring-emerald-200/80 dark:bg-emerald-500/10 dark:ring-emerald-400/20' : 'card',
                  )}
                >
                  {isCur && <div className="tiles absolute inset-0 -z-10 opacity-[0.08]" />}
                  <div className="flex items-center justify-between">
                    <span className={cx('text-[13px] font-bold', isCur ? 'text-white/80' : done ? 'text-emerald-700 dark:text-emerald-300' : 'text-slate-500')}>Gün {d}</span>
                    {done ? (
                      <span className="grid h-6 w-6 place-items-center rounded-full bg-emerald-500 text-white shadow-sm"><Check size={14} strokeWidth={3} /></span>
                    ) : st.status === 'started' ? (
                      <span className="h-6 w-6 rounded-full border-[3px] border-amber-400" />
                    ) : isCur ? (
                      <span className="rounded-full bg-amber-300 px-2 py-0.5 text-[11px] font-bold text-amber-950">BUGÜN</span>
                    ) : null}
                  </div>
                  <p className="mt-2 text-2xl">{p.words.slice(0, 3).map((w) => w.emoji).join(' ')}</p>
                  <p className="mt-1 truncate text-[14px] font-medium">{p.words.slice(0, 3).map((w) => w.nl).join(', ')}…</p>
                  <div className={cx('mt-2 flex items-center gap-2 text-[12px]', isCur ? 'text-white/75' : 'text-slate-500')}>
                    {p.lesson && <span>{p.lesson.emoji} ders</span>}
                    {st.score !== undefined && <span className={cx('font-semibold', isCur ? 'text-white' : 'text-emerald-600')}>%{st.score}</span>}
                  </div>
                </button>
              )
            })}
            <button
              onClick={() => navigate({ name: 'session', mode: 'exam', testKey: t.key, from: t.from, to: t.to })}
              className={cx('tap relative isolate flex flex-col justify-between overflow-hidden rounded-[24px] p-4 text-left text-white', s.testScores[t.key] >= 80 ? tones.emerald : tones.amber)}
            >
              <span className="absolute -right-6 -top-6 -z-10 h-20 w-20 rounded-full bg-white/15" />
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-bold text-white/85">Deneme</span>
                {cur <= t.to && !(s.testScores[t.key] >= 80) && <Lock size={14} className="text-white/80" />}
              </div>
              <Sparkles className="mt-2" size={26} />
              <p className="mt-1 text-[14px] font-bold">Hafta {t.week} sınavı</p>
              <p className="text-[12px] text-white/80">{s.testScores[t.key] !== undefined ? `En iyi: %${s.testScores[t.key]}` : '20 soru'}</p>
            </button>
          </div>
        </section>
      ))}

      <Sheet open={open !== null} onClose={() => setOpen(null)}>
        {open !== null && <DayDetail day={open} onStart={() => { const d = open; setOpen(null); navigate({ name: 'session', mode: 'day', day: d }) }} />}
      </Sheet>
    </div>
  )
}

function DayDetail({ day, onStart }: { day: number; onStart: () => void }) {
  const s = useStore((x) => x)
  const p = dayPlan(day, s.settings.pace)
  const st = dayStatus(p, s)
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <h2 className="font-display text-[28px] font-semibold">Gün {day}</h2>
        {st.score !== undefined && <span className="font-semibold text-emerald-600">En iyi: %{st.score}</span>}
      </div>
      {p.lesson && <p className="mt-1 text-[15px] text-slate-500">{p.lesson.emoji} Mini ders: {p.lesson.title}</p>}
      <div className="mt-4 space-y-1.5">
        {p.words.map((w) => (
          <div key={w.id} className="flex items-center gap-3 rounded-2xl px-2 py-1.5">
            <span className="w-8 text-center text-xl">{w.emoji}</span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{withArt(w)}</p>
              <p className="truncate text-[14px] text-slate-500">{w.tr}</p>
            </div>
            {s.cards[w.id]?.passed && <Check size={18} className="text-emerald-500" />}
            <AudioButton text={w.nl} opts={{ kind: 'word' }} size="sm" />
          </div>
        ))}
        {p.sentences.map((x) => (
          <div key={x.id} className="flex items-center gap-3 rounded-2xl bg-delft-50/60 px-2 py-2 dark:bg-white/5">
            <span className="w-8 text-center text-xl">💬</span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{x.nl}</p>
              <p className="truncate text-[14px] text-slate-500">{x.tr}</p>
            </div>
            <AudioButton text={x.nl} opts={{ kind: 'sentence' }} size="sm" />
          </div>
        ))}
      </div>
      <Button className="mt-5 w-full" onClick={onStart}>{st.status === 'done' ? 'Tekrar çöz' : st.status === 'started' ? 'Devam et' : 'Bu günü başlat'}</Button>
    </div>
  )
}
