import { useMemo, useState } from 'react'
import { Check, Play, Star, Volume2 } from 'lucide-react'
import { Avatar } from '../components/Avatar'
import { sentences, words } from '../data'
import { Art, Mill, Postmark, Progress, Sheet, Stamp, artSrc, cx } from '../components/ui'
import { DayDetail } from './Plan'
import { play } from '../lib/audio'
import { currentDay, dayPlan, dayStatus, totalDays, weeklyTests } from '../lib/plan'
import { navigate } from '../lib/router'
import { dueIds } from '../lib/srs'
import { computeStreak, todayKey, useStore } from '../lib/store'

function greeting() {
  const h = new Date().getHours()
  if (h < 6) return 'Goedenacht'
  if (h < 12) return 'Goedemorgen'
  if (h < 18) return 'Goedemiddag'
  return 'Goedenavond'
}

const MINUTES: Record<number, number> = { 5: 10, 10: 15, 15: 20, 20: 30 }

export default function Home() {
  const s = useStore((x) => x)
  const pace = s.settings.pace
  const T = totalDays(pace)
  const day = currentDay(s)
  const plan = dayPlan(day, pace)
  const st = dayStatus(plan, s)
  const due = useMemo(() => dueIds().length, [s.cards]) // eslint-disable-line react-hooks/exhaustive-deps
  const { streak, doneToday } = computeStreak(s.activity)
  const todayXp = s.activity[todayKey()]?.xp ?? 0
  const goal = s.settings.dailyGoal
  const name = s.settings.name
  const learnedW = words.filter((w) => s.cards[w.id]).length
  const pendingTest = weeklyTests(pace).find((t) => day > t.to && !(s.testScores[t.key] >= 80))
  const allDone = st.status === 'done' && day === T
  const fresh = day === 1 && st.status === 'new' && learnedW === 0
  // Bu haftanın şeridi
  const weeks = weeklyTests(pace)
  const week = weeks.find((w) => day >= w.from && day <= w.to) ?? weeks[weeks.length - 1]
  const weekDays = Array.from({ length: week.to - week.from + 1 }, (_, i) => week.from + i)
  const weekPassed = s.testScores[week.key] >= 80
  const [pick, setPick] = useState<number | null>(null)
  // Günün kalıbı: tarihe göre sabit
  const phrase = sentences[Math.floor(Date.now() / 86400000) % sentences.length]

  // Kartpostal: bugünün tek ana işi
  let eyebrow = `Gün ${day} / ${T} · ≈${MINUTES[pace] ?? 15} dk`
  let title = `Bugün ${plan.words.length} yeni kelime`
  let sub = `ve ${plan.sentences.length} cümle`
  let cta = st.status === 'started' ? 'Devam et' : 'Derse başla'
  const go = () => navigate({ name: 'session', mode: allDone ? 'review' : 'day', day })
  // Ana kart hep plandaki sıradaki günü gösterir; o gün yarım kaldıysa aynı yerden açılır
  const saved = s.sessions[`day-${pace}-${day}`]?.data as { idx: number; queue: unknown[] } | undefined
  if (saved && !allDone) {
    eyebrow = `Gün ${day} / ${T} · yarım kaldı`
    sub = `${saved.idx}/${saved.queue.length} adım bitti · kaldığın yerden`
    cta = 'Devam et'
  } else if (allDone) {
    eyebrow = `${T} gün tamam`
    title = 'Bütün günleri bitirdin!'
    sub = 'Artık tekrar ve denemelerle pekiştir'
    cta = 'Tekrara başla'
  } else if (fresh) {
    title = 'İlk dersin hazır'
    sub = `${plan.words.length} kelime ve ${plan.sentences.length} cümle`
    cta = 'Başla'
  } else if (doneToday && st.status === 'new') {
    eyebrow = 'Bugünkü ders tamam'
    title = 'Harikaydın!'
    sub = `İstersen Gün ${day}'e şimdiden geç`
    cta = `Gün ${day}'e başla`
  }

  return (
    <div className="animate-fade -mx-4 flex flex-1 flex-col">
      {/* Selamlama */}
      <header className="pt-safe flex items-center gap-3 px-5 pb-3">
        <button onClick={() => navigate({ name: 'tabs', tab: 'me' })} aria-label="Profil" className="tap mt-2 rounded-full">
          <Avatar size={44} ring={0} />
        </button>
        <div className="mt-2 min-w-0 flex-1 leading-tight">
          <p className="text-[14px] font-bold text-muted">{greeting()},</p>
          <p className="truncate text-[19px] font-black">{name || 'hoş geldin'}</p>
        </div>
        <span
          className={cx(
            'mt-2 flex h-9 items-center gap-1.5 rounded-full px-3 text-[15px] font-black',
            doneToday ? 'text-tangerine-ink shadow-[inset_0_0_0_1.5px_#ffd4b5] dark:text-orange-300 dark:shadow-[inset_0_0_0_1.5px_rgb(255_122_26/0.4)]' : 'text-muted shadow-[inset_0_0_0_1.5px_var(--color-line)] dark:shadow-[inset_0_0_0_1.5px_rgb(255_255_255/0.1)]',
          )}
          title="Gün serisi"
        >
          <Mill size={21} spin={doneToday} className={doneToday ? 'text-tangerine' : 'text-slate-400'} /> {streak} gün
        </span>
      </header>

      {/* Kanal sahnesi: ekranın boyuna göre uzar/kısalır */}
      <div className="relative min-h-[150px] overflow-hidden short:min-h-[120px]" style={{ flex: '1 1 0', maxHeight: 380 }}>
        <img src={artSrc('sahne')} alt="Kanal evleri ve köprüde bisiklet" className="absolute inset-0 h-full w-full object-cover object-[60%_80%]" />
      </div>

      {/* Kartpostal ders kartı: sahnenin üstüne biner */}
      <section className="card relative z-10 mx-4 -mt-16 p-[18px] shadow-[0_0_0_1.5px_var(--color-line),0_6px_0_var(--color-line)]">
        <Postmark className="absolute right-[52px] top-[22px]" />
        <Stamp big={day} small="GÜN" className="absolute -top-3.5 right-4" />
        <p className="text-[14px] font-extrabold text-muted">{eyebrow}</p>
        <h1 className="mt-1 max-w-[250px] text-[27px] font-black leading-[1.1] short:text-[22px]">{title}</h1>
        <p className="mt-1 text-[15px] font-bold text-muted">{sub}</p>
        <button
          onClick={go}
          className="mt-4 flex h-[54px] w-full items-center justify-center gap-2.5 rounded-full bg-cobalt text-[18px] font-black text-white shadow-[0_4px_0_var(--color-cobalt-dark)] transition-all duration-100 active:translate-y-[3px] active:shadow-none"
        >
          <Play size={16} fill="currentColor" /> {cta}
        </button>

        {/* Bu haftanın günleri: istenen güne dokunup önizle / başlat */}
        <div className="mt-4 border-t-[1.5px] border-dashed border-line pt-3 dark:border-white/10 short:mt-3 short:pt-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <p className="truncate text-[13px] font-black">
              Hafta {week.week} <span className="font-extrabold text-muted">· istediğin güne dokun</span>
            </p>
            <button onClick={() => navigate({ name: 'plan' })} className="shrink-0 text-[13px] font-black text-cobalt dark:text-delft-300">
              Tüm plan ›
            </button>
          </div>
          <div className="mt-2 flex justify-between">
            {weekDays.map((d) => {
              const ds = dayStatus(dayPlan(d, pace), s).status
              const isCur = d === day && ds !== 'done'
              return (
                <button
                  key={d}
                  onClick={() => setPick(d)}
                  aria-label={`Gün ${d}${ds === 'done' ? ', bitti' : isCur ? ', bugün' : ''}`}
                  className={cx(
                    'tap grid h-10 w-10 place-items-center rounded-full text-[15px] font-black short:h-9 short:w-9',
                    ds === 'done' ? 'bg-cobalt text-white'
                      : isCur ? 'bg-tangerine text-white shadow-[0_0_0_3px_#ffe6d3] dark:shadow-[0_0_0_3px_rgb(255_122_26/0.25)]'
                        : ds === 'started' ? 'bg-mist-2 text-cobalt dark:bg-delft-800 dark:text-white'
                          : 'text-ink shadow-[inset_0_0_0_1.5px_var(--color-sky-line)] dark:text-slate-100',
                  )}
                >
                  {ds === 'done' ? <Check size={17} strokeWidth={3.2} /> : d}
                </button>
              )
            })}
            <button
              onClick={() => navigate({ name: 'session', mode: 'exam', testKey: week.key, from: week.from, to: week.to })}
              aria-label={`Hafta ${week.week} denemesi`}
              className={cx(
                'tap grid h-10 w-10 place-items-center rounded-full bg-[#f5f8ff] short:h-9 short:w-9 dark:bg-white/[0.06]',
                weekPassed ? 'text-tangerine' : 'text-cobalt shadow-[inset_0_0_0_1.5px_var(--color-sky-line)] dark:text-delft-300',
              )}
            >
              <Star size={17} strokeWidth={2.6} fill={weekPassed ? 'currentColor' : 'none'} />
            </button>
          </div>
        </div>
      </section>

      <Sheet open={pick !== null} onClose={() => setPick(null)}>
        {pick !== null && <DayDetail day={pick} onStart={() => { const d = pick; setPick(null); navigate({ name: 'session', mode: 'day', day: d }) }} />}
      </Sheet>

      {/* Günlük hedef */}
      <button onClick={() => navigate({ name: 'plan' })} className="mx-5 mt-5 flex items-center gap-3 text-left">
        <span className="text-[15px] font-black">Günlük hedef</span>
        <Progress value={todayXp / goal} tone="orange" className="flex-1" />
        <span className="text-[14px] font-black text-cobalt dark:text-delft-300">{Math.min(todayXp, goal)}/{goal}</span>
      </button>

      {/* İki küçük kart */}
      <div className="mx-4 mt-4 grid grid-cols-2 gap-3">
        <Mini art="tekrar" onClick={() => navigate({ name: 'session', mode: 'review' })}>
          <p className="text-[22px] font-black leading-none text-cobalt dark:text-delft-300">{due}</p>
          <p className="mt-0.5 text-[14px] font-extrabold">{due ? 'tekrar hazır' : 'tekrar yok'}</p>
        </Mini>
        {pendingTest ? (
          <Mini art="deneme" onClick={() => navigate({ name: 'session', mode: 'exam', testKey: pendingTest.key, from: pendingTest.from, to: pendingTest.to })}>
            <p className="text-[16px] font-black leading-tight">Hafta {pendingTest.week} denemesi</p>
            <p className="mt-0.5 text-[14px] font-bold text-muted">20 soru</p>
          </Mini>
        ) : (
          <Mini art="konusma" onClick={() => play(phrase.nl, { kind: 'sentence' })}>
            <p className="flex items-center gap-1 text-[13px] font-extrabold text-muted"><Volume2 size={14} strokeWidth={2.6} /> Günün kalıbı</p>
            <p className="mt-0.5 line-clamp-2 text-[15px] font-black leading-tight">{phrase.nl}</p>
          </Mini>
        )}
      </div>
    </div>
  )
}

function Mini({ art, onClick, children }: { art: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className="tap box flex flex-col overflow-hidden text-left">
      <span className="relative block h-[74px] short:h-[60px]">
        <Art name={art} className="absolute left-1/2 top-[-6px] h-[84px] w-[84px] -translate-x-1/2 short:h-[70px] short:w-[70px]" />
      </span>
      <span className="block px-3.5 pb-3 pt-2.5">{children}</span>
    </button>
  )
}

