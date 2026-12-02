import { useMemo } from 'react'
import { Emoji } from '../components/Emoji'
import { Avatar } from '../components/Avatar'
import { ArrowRight, CalendarDays, ChartNoAxesColumn, Ear, Flame, Headphones, Mic, Play, PlayCircle, Quote, RotateCcw, Sparkles, TriangleAlert, Check } from 'lucide-react'
import { sentences, words } from '../data'
import { AudioButton, IconBadge, Progress, Ring, cx } from '../components/ui'
import { currentDay, dayPlan, dayStatus, totalDays, weeklyTests } from '../lib/plan'
import { navigate } from '../lib/router'
import { difficultIds, dueIds } from '../lib/srs'
import { computeStreak, todayKey, useStore } from '../lib/store'

function greeting() {
  const h = new Date().getHours()
  if (h < 6) return 'Goedenacht'
  if (h < 12) return 'Goedemorgen'
  if (h < 18) return 'Goedemiddag'
  return 'Goedenavond'
}

const img = (name: string) => `${import.meta.env.BASE_URL}img/${name}`
/** Fotoğrafın üstü ve altı zemine yumuşakça karışsın */
const fadeY = {
  maskImage: 'linear-gradient(to bottom, transparent 0%, #000 16%, #000 70%, transparent 100%)',
  WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, #000 16%, #000 70%, transparent 100%)',
}
const fadeUp = {
  maskImage: 'linear-gradient(to top, #000 35%, transparent 100%)',
  WebkitMaskImage: 'linear-gradient(to top, #000 35%, transparent 100%)',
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
  const name = s.settings.name
  const learnedW = words.filter((w) => s.cards[w.id]).length
  const learnedS = sentences.filter((x) => s.cards[x.id]).length
  const journey = (learnedW + learnedS) / (words.length + sentences.length)
  const pendingTest = weeklyTests(pace).find((t) => day > t.to && !(s.testScores[t.key] >= 80))
  const allDone = st.status === 'done' && day === T
  const fresh = day === 1 && st.status === 'new' && learnedW === 0
  // Günün cümlesi: tarihe göre sabit
  const dayIdx = Math.floor(Date.now() / 86400000)
  const phrase = sentences[dayIdx % sentences.length]
  const startDay = () => navigate({ name: 'session', mode: 'day', day })

  const title = allDone
    ? 'Tüm günler bitti! 🏆'
    : st.status === 'done'
      ? 'Bugün tamam, harika!'
      : fresh
        ? 'Hollandaca yolculuğuna başla!'
        : 'Hollandaca öğrenmeye devam et!'
  const sub = allDone
    ? 'Artık tekrarlar ve denemelerle pekiştir.'
    : st.status === 'done'
      ? 'Küçük adımlar, büyük değişimler.'
      : <>Gün {day} / {T}<br />{plan.words.length} kelime · {plan.sentences.length} cümle</>
  const cta = st.status === 'done' ? 'Tekrar çöz' : 'Bugünün dersi'
  const goalPct = Math.min(100, Math.round((todayXp / goal) * 100))

  return (
    <div className="animate-fade">
      {/* Menünün arkasında laleler (dekor) */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 -z-10 mx-auto h-36 max-w-xl overflow-hidden opacity-90 dark:opacity-40" style={fadeUp} aria-hidden="true">
        <img src={img('tulips.webp')} alt="" className="h-full w-full object-cover object-top" />
      </div>

      {/* Selamlama */}
      <header className="relative z-10 flex items-center gap-3">
        <button onClick={() => navigate({ name: 'tabs', tab: 'me' })} aria-label="Profil" className="tap rounded-full">
          <Avatar size={48} />
        </button>
        <div className="min-w-0 flex-1 leading-tight">
          <p className="text-[15px] text-slate-600 dark:text-slate-400">{greeting()},</p>
          <p className="truncate text-[19px] font-bold">{name || 'hoş geldin'} <Emoji e="👋" /></p>
        </div>
        <span
          className={cx(
            'flex items-center gap-1.5 rounded-full py-2 pl-3 pr-3.5 text-[15px] font-bold shadow-[0_8px_20px_-12px_rgba(33,76,169,0.5)] ring-1',
            doneToday ? 'bg-white text-orange-600 ring-orange-200 dark:bg-night-2 dark:ring-orange-400/30' : 'bg-white text-slate-500 ring-delft-900/[0.06] dark:bg-night-2 dark:ring-white/10',
          )}
          title="Gün serisi"
        >
          <Flame size={18} className="text-orange-500" fill={doneToday ? 'currentColor' : 'none'} /> {streak} gün
        </span>
      </header>

      {/* Kenardan kenara fotoğraflı karşılama */}
      <section className="relative -mx-5 -mt-3 h-[392px]">
        <div className="absolute inset-0" style={fadeY}>
          <img src={img('hero-home.webp')} alt="Lale tarlası ve yel değirmeni" className="h-full w-full object-cover object-[center_30%]" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#f8faff] via-[#f8faff]/55 to-transparent to-75% dark:from-night dark:via-night/70" />
        </div>
        <div className="relative px-6 pt-16">
          <h1 className="font-display max-w-[9.5ch] text-[34px] font-semibold leading-[1.06] text-delft-900 dark:text-white">{title}</h1>
          <p className="mt-3 max-w-[19ch] text-[15px] font-medium leading-snug text-slate-700 dark:text-slate-200">{sub}</p>
          {!allDone && (
            <button
              onClick={startDay}
              className="tap mt-6 inline-flex h-[52px] items-center gap-2.5 rounded-full bg-gradient-to-b from-[#2b59c3] to-delft-800 pl-5 pr-6 text-[16px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_14px_28px_-12px_rgba(28,61,136,0.95)]"
            >
              <Play size={17} fill="currentColor" /> {cta}
            </button>
          )}
        </div>
      </section>

      {/* Günlük hedef: fotoğrafın altına biner */}
      <section className="card relative z-10 -mt-20 flex items-center gap-4 p-5">
        <Ring value={todayXp / goal} size={78} stroke={7} color="stroke-delft-700 dark:stroke-delft-300" track="stroke-delft-100 dark:stroke-white/10">
          <span className="text-[18px] font-bold text-delft-900 dark:text-white">%{goalPct}</span>
        </Ring>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="text-[17px] font-bold">Günlük hedef</p>
            <button onClick={() => navigate({ name: 'tabs', tab: 'plan' })} aria-label="Plan" className="tap -mr-1 -mt-1 grid h-9 w-9 place-items-center rounded-full text-delft-600 dark:text-delft-300">
              <CalendarDays size={22} />
            </button>
          </div>
          <p className="-mt-1 text-[16px] font-semibold text-slate-700 dark:text-slate-200">
            {Math.min(todayXp, goal)} / {goal} <span className="font-medium text-slate-500 dark:text-slate-400">XP</span>
            {todayXp >= goal && <span className="ml-1">🎉</span>}
          </p>
          <Progress value={todayXp / goal} className="mt-2.5 h-2" />
        </div>
      </section>

      {s.session && (
        <button onClick={() => navigate({ name: 'session', mode: 'resume' })} className="tap card mt-3 flex w-full items-center gap-4 p-4 text-left ring-2 ring-amber-400/70">
          <IconBadge tone="amber"><PlayCircle size={24} /></IconBadge>
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">Yarım kalan: {s.session.title}</p>
            <p className="text-[14px] text-slate-500">Kaldığın yerden devam et</p>
          </div>
          <ArrowRight size={20} className="text-slate-400" />
        </button>
      )}

      {/* Seviye */}
      <div className="mt-6 flex items-center justify-between px-1">
        <p className="text-[18px] font-bold">Seviye: A1</p>
        <button onClick={() => navigate({ name: 'tabs', tab: 'me' })} className="tap flex items-center gap-1 text-[14px] font-semibold text-delft-600 dark:text-delft-300">
          İlerlemem <ArrowRight size={15} strokeWidth={2.5} />
        </button>
      </div>
      <div className="mt-2.5 flex items-center gap-3 rounded-2xl bg-delft-50 px-4 py-3.5 ring-1 ring-delft-100 dark:bg-white/5 dark:ring-white/10">
        <ChartNoAxesColumn size={20} strokeWidth={2.6} className="shrink-0 text-delft-600 dark:text-delft-300" />
        <p className="min-w-0 flex-1 text-[15px] font-medium text-slate-700 dark:text-slate-200">
          {learnedW} / {words.length} kelime · {learnedS} / {sentences.length} cümle
        </p>
        <span className="text-[15px] font-bold text-delft-700 dark:text-delft-200">%{Math.round(journey * 100)}</span>
      </div>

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

      {/* Hızlı pratik: dört küçük kare */}
      <div className="mt-4 grid grid-cols-4 gap-2.5">
        <QuickTile icon={<Headphones size={26} />} color="text-violet-600 dark:text-violet-300" label="Dinleme" onClick={() => navigate({ name: 'listen' })} />
        <QuickTile icon={<Ear size={26} />} color="text-sky-600 dark:text-sky-300" label="Ses ayırt et" onClick={() => navigate({ name: 'session', mode: 'pairs' })} />
        <QuickTile icon={<Mic size={26} />} color="text-emerald-600 dark:text-emerald-300" label="Konuşma" onClick={() => navigate({ name: 'speak' })} />
        <QuickTile icon={<TriangleAlert size={26} />} color="text-rose-500 dark:text-rose-300" label={hard ? `Zor (${hard})` : 'Zor kelimeler'} onClick={() => navigate({ name: 'session', mode: 'difficult' })} />
      </div>

      {/* Günün kalıbı */}
      <section className="card relative mt-4 overflow-hidden p-5">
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

function QuickTile({ icon, color, label, onClick }: { icon: React.ReactNode; color: string; label: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="tap card flex min-h-[92px] flex-col items-center justify-center gap-2 rounded-[22px] px-1 py-3 text-center">
      <span className={color}>{icon}</span>
      <span className="text-[12.5px] font-semibold leading-tight text-slate-700 dark:text-slate-200">{label}</span>
    </button>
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
