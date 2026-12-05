import { useRef, useState } from 'react'
import { Emoji } from '../components/Emoji'
import { Check, ChevronLeft, ChevronRight, Play, Star } from 'lucide-react'
import { withArt } from '../data'
import { AudioButton, BlueHeader, Button, Sheet, cx } from '../components/ui'
import { thisWeek } from '../components/Week'
import { currentDay, dayPlan, dayStatus, PACES, totalDays, weeklyTests } from '../lib/plan'
import { back, navigate } from '../lib/router'
import { updateSettings, useStore } from '../lib/store'

/*
  Plan: en üstte bugünün dersi, altında tek bir hafta (7 gün alt alta + hafta denemesi).
  Oklarla / kaydırarak haftalar arasında geçilir; güne dokununca o günün kartı açılır.
*/
const MINUTES: Record<number, number> = { 5: 10, 10: 15, 15: 20, 20: 30 }

export default function Plan() {
  const s = useStore((x) => x)
  const pace = s.settings.pace
  const T = totalDays(pace)
  const cur = currentDay(s)
  const weeks = weeklyTests(pace)
  const statusOf = (d: number) => dayStatus(dayPlan(d, pace), s)
  const doneDays = Array.from({ length: T }, (_, i) => i + 1).filter((d) => statusOf(d).status === 'done').length
  const activeDays = thisWeek(s.activity).filter((d) => d.done).length
  const [wi, setWi] = useState(() => Math.ceil(cur / 7) - 1)
  const [paceOpen, setPaceOpen] = useState(false)
  const [detail, setDetail] = useState<number | null>(null)
  const touch = useRef<number | null>(null)

  const week = weeks[Math.min(wi, weeks.length - 1)]
  const days = Array.from({ length: week.to - week.from + 1 }, (_, i) => week.from + i)
  const weekDone = days.filter((d) => statusOf(d).status === 'done').length
  const go = (d: number) => setWi((w) => Math.max(0, Math.min(weeks.length - 1, w + d)))

  // Bugünün kartı
  const today = dayPlan(cur, pace)
  const st = statusOf(cur)
  const allDone = st.status === 'done' && cur === T
  const saved = s.sessions[`day-${pace}-${cur}`]?.data as { idx: number; queue: unknown[] } | undefined
  const eyebrow = allDone ? 'PLAN TAMAM' : saved || st.status === 'started' ? `YARIM KALDI · GÜN ${cur}` : `BUGÜN · GÜN ${cur}`
  const title = allDone ? `${T} günün hepsi bitti` : `${today.words.length} kelime ve ${today.sentences.length} cümle`
  const sub = allDone
    ? 'Tekrar ve denemelerle pekiştir'
    : saved
      ? `${saved.idx}/${saved.queue.length} adım bitti · kaldığın yerden`
      : `≈${MINUTES[pace] ?? 15} dk · ${today.lesson ? `mini ders: ${today.lesson.title}` : 'önce kısa bir ön bilgi'}`
  const cta = allDone ? 'Tekrara başla' : saved || st.status === 'started' ? 'Devam et' : 'Başla'
  const start = () => navigate(allDone ? { name: 'session', mode: 'review' } : { name: 'session', mode: 'day', day: cur })

  const passed = s.testScores[week.key] >= 80
  const best = s.testScores[week.key]

  return (
    <div className="animate-fade flex flex-1 flex-col">
      <BlueHeader
        onBack={back}
        title="Plan"
        sub={`${doneDays}/${T} gün · bu hafta ${activeDays}/5`}
        right={
          <button onClick={() => setPaceOpen(true)} className="tap mt-1 h-[34px] shrink-0 rounded-full bg-cobalt-soft px-3 text-[13px] font-extrabold text-white">
            {pace} kelime/gün
          </button>
        }
      />

      {/* Bugün */}
      <section className="card relative z-10 -mt-6 px-[18px] pb-4 pt-4 short:-mt-7 short:pb-3.5 short:pt-3">
        <p className="text-[13px] font-black tracking-[0.04em] text-tangerine-ink dark:text-orange-300">{eyebrow}</p>
        <p className="mt-1 text-[23px] font-black leading-tight short:text-[21px]">{title}</p>
        <p className="mt-0.5 truncate text-[14px] font-bold text-muted">{sub}</p>
        <button
          onClick={start}
          className="mt-3 flex h-[50px] w-full items-center justify-center gap-2.5 rounded-full bg-cobalt text-[18px] font-black text-white shadow-[0_4px_0_var(--color-cobalt-dark)] transition-all duration-100 active:translate-y-[3px] active:shadow-none short:h-12"
        >
          <Play size={15} fill="currentColor" /> {cta}
        </button>
      </section>

      {/* Hafta seçici */}
      <div className="mt-4 flex items-center gap-2.5 short:mt-3">
        <WeekArrow dir={-1} disabled={wi === 0} onClick={() => go(-1)} />
        <div className="min-w-0 flex-1 text-center">
          <p className="text-[19px] font-black leading-tight">
            Hafta {week.week} <span className="font-extrabold text-muted">/ {weeks.length}</span>
            <span className="hidden text-[13px] font-bold text-muted short:inline"> · {weekDone}/{days.length} bitti</span>
          </p>
          <p className="text-[13px] font-bold text-muted short:hidden">Gün {week.from}–{week.to} · {weekDone}/{days.length} bitti</p>
        </div>
        <WeekArrow dir={1} disabled={wi === weeks.length - 1} onClick={() => go(1)} />
      </div>

      {/* Haftanın günleri */}
      <section
        className="card mt-3 flex flex-1 flex-col overflow-hidden short:mt-2.5"
        onTouchStart={(e) => { touch.current = e.touches[0].clientX }}
        onTouchEnd={(e) => {
          if (touch.current === null) return
          const dx = e.changedTouches[0].clientX - touch.current
          touch.current = null
          if (Math.abs(dx) > 60) go(dx < 0 ? 1 : -1)
        }}
      >
        {days.map((d, i) => {
          const ds = statusOf(d)
          const isCur = d === cur && ds.status !== 'done'
          const lesson = dayPlan(d, pace).lesson
          const meta =
            ds.status === 'done' ? (ds.score !== undefined ? `%${ds.score}` : 'bitti')
              : isCur ? 'Bugün'
                : ds.status === 'started' ? 'yarım'
                  : lesson ? 'mini ders' : ''
          return (
            <button
              key={d}
              onClick={() => setDetail(d)}
              className={cx('flex max-h-[58px] min-h-[42px] flex-1 items-center gap-3 pl-3 pr-3.5 short:min-h-[34px] text-left active:bg-mist dark:active:bg-white/5', i > 0 && 'border-t-[1.5px] border-[#eef0f4] dark:border-white/5')}
            >
              <span
                className={cx(
                  'grid h-[30px] w-[30px] shrink-0 place-items-center rounded-full text-[13px] font-black',
                  ds.status === 'done' ? 'bg-cobalt text-white'
                    : isCur ? 'bg-tangerine text-white'
                      : ds.status === 'started' ? 'bg-mist-2 text-cobalt dark:bg-delft-800 dark:text-white'
                        : 'text-muted shadow-[inset_0_0_0_1.5px_#d5dae3] dark:shadow-[inset_0_0_0_1.5px_rgb(255_255_255/0.15)]',
                )}
              >
                {ds.status === 'done' ? <Check size={16} strokeWidth={3.2} /> : d}
              </span>
              <span className="flex-1 text-[16px] font-black">Gün {d}</span>
              <span className={cx('text-[13px] font-extrabold', isCur ? 'text-tangerine-ink dark:text-orange-300' : ds.status === 'started' ? 'text-cobalt dark:text-delft-300' : 'text-slate-500 dark:text-slate-400')}>{meta}</span>
              <ChevronRight size={16} strokeWidth={2.8} className="text-slate-400" />
            </button>
          )
        })}
        <button
          onClick={() => navigate({ name: 'session', mode: 'exam', testKey: week.key, from: week.from, to: week.to })}
          className="flex max-h-[64px] min-h-[50px] flex-1 items-center gap-3 border-t-[1.5px] short:min-h-[40px] border-[#eef0f4] bg-[#f5f8ff] pl-3 pr-3.5 text-left dark:border-white/5 dark:bg-white/[0.04]"
        >
          <span className={cx('grid h-[30px] w-[30px] shrink-0 place-items-center rounded-full bg-white dark:bg-night-3', passed ? 'text-tangerine' : 'text-cobalt shadow-[inset_0_0_0_1.5px_var(--color-sky-line)] dark:text-delft-300')}>
            <Star size={16} strokeWidth={2.6} fill={passed ? 'currentColor' : 'none'} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[16px] font-black leading-tight">Hafta {week.week} denemesi</span>
            <span className="block text-[13px] font-bold text-muted short:hidden">20 soru · geçmek için %80</span>
          </span>
          {best !== undefined ? (
            <span className={cx('text-[13px] font-extrabold', passed ? 'text-tangerine-ink dark:text-orange-300' : 'text-slate-500')}>en iyi %{best}</span>
          ) : weekDone === days.length ? (
            <span className="rounded-full bg-cobalt px-3 py-1.5 text-[13px] font-black text-white">Çöz</span>
          ) : (
            <span className="text-[13px] font-extrabold text-slate-500">Gün {week.to}'ten sonra</span>
          )}
        </button>
      </section>

      <Sheet open={paceOpen} onClose={() => setPaceOpen(false)}>
        <h2 className="text-[24px] font-black">Günlük tempo</h2>
        <p className="mt-1 text-[15px] font-bold text-muted">Tempoyu değiştirsen de öğrendiklerin kaybolmaz.</p>
        <div className="mt-5 grid grid-cols-4 gap-2">
          {PACES.map((p) => (
            <button
              key={p}
              onClick={() => { updateSettings({ pace: p }); setWi(0); setPaceOpen(false) }}
              className={cx('tap rounded-2xl py-3 text-center', p === pace ? 'bg-cobalt text-white shadow-[0_4px_0_var(--color-cobalt-dark)]' : 'box')}
            >
              <div className="text-[22px] font-black">{p}</div>
              <div className={cx('text-[12px] font-bold', p === pace ? 'text-white/80' : 'text-muted')}>{totalDays(p)} gün</div>
            </button>
          ))}
        </div>
        <p className="mt-3 text-[14px] font-bold text-muted">Günde {pace} kelime · ~{Math.ceil(100 / T)} cümle</p>
      </Sheet>

      <Sheet open={detail !== null} onClose={() => setDetail(null)}>
        {detail !== null && <DayDetail day={detail} onStart={() => { const d = detail; setDetail(null); navigate({ name: 'session', mode: 'day', day: d }) }} />}
      </Sheet>
    </div>
  )
}

function WeekArrow({ dir, disabled, onClick }: { dir: 1 | -1; disabled: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={dir < 0 ? 'Önceki hafta' : 'Sonraki hafta'}
      className="tap grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white short:h-10 short:w-10 text-ink shadow-[inset_0_0_0_1.5px_var(--color-line)] disabled:opacity-35 dark:bg-night-2 dark:text-slate-100 dark:shadow-[inset_0_0_0_1.5px_rgb(255_255_255/0.1)]"
    >
      {dir < 0 ? <ChevronLeft size={22} strokeWidth={2.8} /> : <ChevronRight size={22} strokeWidth={2.8} />}
    </button>
  )
}

export function DayDetail({ day, onStart }: { day: number; onStart: () => void }) {
  const s = useStore((x) => x)
  const p = dayPlan(day, s.settings.pace)
  const st = dayStatus(p, s)
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <h2 className="text-[28px] font-black">Gün {day}</h2>
        {st.score !== undefined && <span className="font-black text-cobalt">En iyi %{st.score}</span>}
      </div>
      {p.lesson && <p className="mt-1 text-[15px] font-bold text-muted">Mini ders: {p.lesson.title}</p>}
      <Button className="mt-4 w-full" onClick={onStart}>
        {st.status === 'done' ? 'Tekrar çöz' : st.status === 'started' ? 'Devam et' : 'Bu günü başlat'} <ChevronRight size={20} strokeWidth={2.8} />
      </Button>
      <p className="mt-6 px-1 text-[14px] font-black text-muted">{p.words.length} kelime · {p.sentences.length} cümle</p>
      <div className="mt-2 divide-y-[1.5px] divide-line dark:divide-white/10">
        {p.words.map((w) => (
          <div key={w.id} className="flex items-center gap-3 py-2">
            <span className="w-8 text-center text-[22px]"><Emoji e={w.emoji} /></span>
            <div className="min-w-0 flex-1">
              <p className="font-black">{withArt(w)}</p>
              <p className="truncate text-[14px] font-bold text-muted">{w.tr}</p>
            </div>
            {s.cards[w.id]?.passed && <Check size={18} strokeWidth={3} className="text-cobalt" />}
            <AudioButton text={w.nl} opts={{ kind: 'word' }} size="sm" />
          </div>
        ))}
        {p.sentences.map((x) => (
          <div key={x.id} className="flex items-center gap-3 py-2">
            <span className="w-8 text-center text-[22px]"><Emoji e="💬" /></span>
            <div className="min-w-0 flex-1">
              <p className="font-black">{x.nl}</p>
              <p className="truncate text-[14px] font-bold text-muted">{x.tr}</p>
            </div>
            <AudioButton text={x.nl} opts={{ kind: 'sentence' }} size="sm" />
          </div>
        ))}
      </div>
    </div>
  )
}
