import { useMemo } from 'react'
import { ArrowRight, Check, Ear, Flame, Headphones, Mic, PlayCircle, Quote, RotateCcw, Sparkles, TriangleAlert } from 'lucide-react'
import { sentences, words } from '../data'
import { AudioButton, ColorTile, IconBadge, Progress, Ring, Windmill, cx } from '../components/ui'
import { currentDay, dayPlan, dayStatus, totalDays, weeklyTests } from '../lib/plan'
import { navigate } from '../lib/router'
import { difficultIds, dueIds } from '../lib/srs'
import { computeStreak, todayKey, useStore } from '../lib/store'

function greeting() {
  const h = new Date().getHours()
  if (h < 6) return { nl: 'Goedenacht', tr: 'İyi geceler' }
  if (h < 12) return { nl: 'Goedemorgen', tr: 'Günaydın' }
  if (h < 18) return { nl: 'Goedemiddag', tr: 'İyi günler' }
  return { nl: 'Goedenavond', tr: 'İyi akşamlar' }
}

export default function Home() {
  const s = useStore((x) => x)
  const pace = s.settings.pace
  const T = totalDays(pace)
  const day = currentDay(s)
  const plan = dayPlan(day, pace)
  const st = dayStatus(plan, s)
  const due = useMemo(() => dueIds().length, [s.cards]) // eslint-disable-line react-hooks/exhaustive-deps
  const hard = useMemo(() => difficultIds().length, [s.cards]) // eslint-disable-line react-hooks/exhaustive-deps
  const { streak, doneToday } = computeStreak(s.activity)
  const todayXp = s.activity[todayKey()]?.xp ?? 0
  const goal = s.settings.dailyGoal
  const g = greeting()
  const learnedW = words.filter((w) => s.cards[w.id]).length
  const learnedS = sentences.filter((x) => s.cards[x.id]).length
  const journey = (learnedW + learnedS) / (words.length + sentences.length)
  const pendingTest = weeklyTests(pace).find((t) => day > t.to && !(s.testScores[t.key] >= 80))
  const allDone = st.status === 'done' && day === T
  // Günün cümlesi: tarihe göre sabit
  const dayIdx = Math.floor(Date.now() / 86400000)
  const phrase = sentences[dayIdx % sentences.length]
  const startDay = () => navigate({ name: 'session', mode: 'day', day })

  return (
    <div className="animate-fade">
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[15px] font-medium text-slate-500 dark:text-slate-400">{g.tr}{s.settings.name ? `, ${s.settings.name}` : ''} 👋</p>
          <h1 className="font-display mt-0.5 text-[36px] font-semibold leading-tight">{g.nl}!</h1>
        </div>
        <div
          className={cx(
            'mt-1 flex items-center gap-1.5 rounded-full py-1.5 pl-2.5 pr-3.5 text-[16px] font-bold',
            doneToday
              ? 'bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-[0_8px_18px_-8px_rgba(234,88,12,0.8)]'
              : 'bg-white text-slate-500 ring-1 ring-slate-900/[0.06] dark:bg-night-2 dark:ring-white/10',
          )}
          title="Gün serisi"
        >
          <Flame size={18} fill={doneToday ? 'currentColor' : 'none'} /> {streak}
        </div>
      </header>

      {s.session && (
        <button onClick={() => navigate({ name: 'session', mode: 'resume' })} className="tap card mt-5 flex w-full items-center gap-4 p-4 text-left ring-2 ring-amber-400/70">
          <IconBadge tone="amber"><PlayCircle size={24} /></IconBadge>
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">Yarım kalan: {s.session.title}</p>
            <p className="text-[14px] text-slate-500">Kaldığın yerden devam et</p>
          </div>
          <ArrowRight size={20} className="text-slate-400" />
        </button>
      )}

      {/* Bugünün dersi */}
      <section className="hero mt-5 rounded-[30px] p-5">
        <div className="tiles absolute inset-0 -z-10 opacity-[0.09] [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" />
        <Windmill className="absolute -bottom-3 right-2 -z-10 h-40 w-auto text-white/[0.13]" />

        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[12px] font-bold uppercase tracking-wider ring-1 ring-white/20">
              {st.status === 'done' ? <Check size={13} strokeWidth={3} /> : <Sparkles size={13} />}
              Gün {day} / {T}
            </span>
            <h2 className="font-display mt-3 text-[28px] font-semibold leading-tight">
              {allDone ? 'Tüm günler bitti! 🏆' : st.status === 'done' ? 'Bugün tamam!' : 'Bugünün dersi'}
            </h2>
            <p className="mt-1 text-[14px] text-white/75">
              {allDone
                ? 'Artık tekrarlar ve denemelerle pekiştir.'
                : `${plan.words.length} kelime · ${plan.sentences.length} cümle${plan.lesson ? ` · ${plan.lesson.title}` : ''}`}
            </p>
          </div>
          <Ring value={todayXp / goal} size={68} stroke={6} color="stroke-amber-300" track="stroke-white/20">
            <div className="text-center leading-none">
              <div className="text-[17px] font-bold">{Math.min(todayXp, goal)}</div>
              <div className="mt-0.5 text-[10px] font-semibold text-white/70">/ {goal} XP</div>
            </div>
          </Ring>
        </div>

        {!allDone && (
          <div className="mt-4 flex gap-2">
            {plan.words.slice(0, 5).map((w) => (
              <span key={w.id} className="grid h-11 w-11 place-items-center rounded-2xl bg-white/12 text-[22px] ring-1 ring-white/15 backdrop-blur-sm" title={w.nl}>
                {w.emoji}
              </span>
            ))}
            {plan.words.length > 5 && (
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-white/8 text-[13px] font-bold text-white/80 ring-1 ring-white/10">+{plan.words.length - 5}</span>
            )}
          </div>
        )}

        {!allDone && (
          <button
            onClick={startDay}
            className="mt-5 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-white text-[17px] font-bold text-delft-700 shadow-[0_4px_0_rgba(15,23,42,0.25)] transition-all duration-100 active:translate-y-[3px] active:shadow-[0_1px_0_rgba(15,23,42,0.25)]"
          >
            {st.status === 'done' ? 'Tekrar çöz' : st.status === 'started' ? 'Devam et' : 'Derse başla'}
            <ArrowRight size={20} strokeWidth={2.5} />
          </button>
        )}
        <p className="mt-3 text-center text-[13px] text-white/70">
          {todayXp >= goal ? 'Günlük hedef tamam! 🎉' : 'Kısa ama her gün: en etkili yöntem'}
        </p>
      </section>

      {/* Sıradaki adımlar */}
      <div className="mt-4 grid gap-3">
        <StepCard
          icon={due ? <RotateCcw size={21} /> : <Check size={22} strokeWidth={3} />}
          tone={due ? 'delft' : 'emerald'}
          title="Aralıklı tekrar"
          sub={due ? `${due} öğe hatırlama zamanında` : 'Şimdilik tekrar yok'}
          cta={due ? 'Başla' : undefined}
          onClick={due ? () => navigate({ name: 'session', mode: 'review' }) : undefined}
        />
        {pendingTest && (
          <StepCard
            icon={<Sparkles size={21} />}
            tone="amber"
            title={`Hafta ${pendingTest.week} denemesi`}
            sub={`Gün ${pendingTest.from}–${pendingTest.to} · 20 soru`}
            cta="Çöz"
            onClick={() => navigate({ name: 'session', mode: 'exam', testKey: pendingTest.key, from: pendingTest.from, to: pendingTest.to })}
          />
        )}
      </div>

      {/* İlerleme */}
      <section className="card mt-4 p-5">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-[13px] font-bold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">A1 yolculuğun</p>
            <p className="font-display mt-1 text-[34px] font-semibold leading-none text-delft-700 dark:text-delft-300">%{Math.round(journey * 100)}</p>
          </div>
          <div className="flex gap-4 text-right text-[13px] text-slate-500 dark:text-slate-400">
            <div><b className="block text-[18px] text-slate-900 dark:text-white">{learnedW}</b>/ {words.length} kelime</div>
            <div><b className="block text-[18px] text-slate-900 dark:text-white">{learnedS}</b>/ {sentences.length} cümle</div>
          </div>
        </div>
        <Progress value={journey} className="mt-4" />
      </section>

      {/* Hızlı pratik */}
      <h2 className="mb-3 mt-8 flex items-center gap-2 px-1 text-[13px] font-bold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
        <span className="h-3.5 w-1 rounded-full bg-gradient-to-b from-delft-400 to-delft-600" />
        Hızlı pratik
      </h2>
      <div className="grid grid-cols-2 gap-3">
        <ColorTile tone="violet" icon={<Headphones size={22} />} title="Dinleme modu" sub="Ekrana bakmadan" onClick={() => navigate({ name: 'listen' })} />
        <ColorTile tone="sky" icon={<Ear size={22} />} title="Ses ayırt et" sub="huis / hoes" onClick={() => navigate({ name: 'session', mode: 'pairs' })} />
        <ColorTile tone="emerald" icon={<Mic size={22} />} title="Konuşma" sub="Kaydet & karşılaştır" onClick={() => navigate({ name: 'speak' })} />
        <ColorTile tone="rose" icon={<TriangleAlert size={22} />} title="Zor kelimeler" sub={hard ? `${hard} kelime` : 'Henüz yok'} onClick={() => navigate({ name: 'session', mode: 'difficult' })} />
      </div>

      {/* Günün kalıbı */}
      <section className="card relative mt-8 overflow-hidden p-5">
        <div className="tiles-delft pointer-events-none absolute inset-y-0 right-0 w-40 opacity-[0.08] [mask-image:linear-gradient(to_left,black,transparent)] dark:opacity-[0.12]" />
        <p className="flex items-center gap-1.5 text-[13px] font-bold uppercase tracking-[0.12em] text-delft-600 dark:text-delft-300">
          <Quote size={14} fill="currentColor" /> Günün kalıbı
        </p>
        <div className="relative mt-3 flex items-center gap-3.5">
          <AudioButton text={phrase.nl} opts={{ kind: 'sentence' }} size="sm" className="shrink-0" />
          <div className="min-w-0">
            <p className="font-display text-[21px] font-medium leading-snug">{phrase.nl}</p>
            <p className="mt-0.5 text-[15px] text-slate-500 dark:text-slate-400">{phrase.tr}</p>
          </div>
        </div>
      </section>
    </div>
  )
}

function StepCard({ icon, tone, title, sub, cta, onClick }: { icon: React.ReactNode; tone: 'delft' | 'emerald' | 'amber'; title: string; sub: string; cta?: string; onClick?: () => void }) {
  const Comp = onClick ? 'button' : 'div'
  return (
    <Comp onClick={onClick} className={cx('card flex w-full items-center gap-3.5 p-4 text-left', onClick && 'tap')}>
      <IconBadge tone={tone}>{icon}</IconBadge>
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{title}</p>
        <p className="truncate text-[14px] text-slate-500 dark:text-slate-400">{sub}</p>
      </div>
      {cta && (
        <span className="flex items-center gap-1 rounded-full bg-delft-50 px-3.5 py-2 text-[14px] font-bold text-delft-700 dark:bg-delft-400/15 dark:text-delft-200">
          {cta} <ArrowRight size={15} strokeWidth={2.5} />
        </span>
      )}
    </Comp>
  )
}
