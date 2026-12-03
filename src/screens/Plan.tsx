import { useState } from 'react'
import { Emoji } from '../components/Emoji'
import { Check, ChevronRight, Star } from 'lucide-react'
import { withArt } from '../data'
import { AudioButton, BlueHeader, Button, Sheet, cx } from '../components/ui'
import { thisWeek } from '../components/Week'
import { currentDay, dayPlan, dayStatus, PACES, totalDays, weeklyTests } from '../lib/plan'
import { navigate } from '../lib/router'
import { updateSettings, useStore } from '../lib/store'

/*
  Tek ekran plan: her satır bir hafta (7 gün + deneme yıldızı).
  Güne dokununca alttaki kart o günü gösterir; kaydırma yok.
*/
export default function Plan() {
  const s = useStore((x) => x)
  const pace = s.settings.pace
  const T = totalDays(pace)
  const cur = currentDay(s)
  const weeks = weeklyTests(pace)
  const statusOf = (d: number) => dayStatus(dayPlan(d, pace), s)
  const doneDays = Array.from({ length: T }, (_, i) => i + 1).filter((d) => statusOf(d).status === 'done').length
  const activeDays = thisWeek(s.activity).filter((d) => d.done).length
  // Seçim: pozitif = gün, negatif = hafta denemesi
  const [sel, setSel] = useState<number>(cur)
  const [paceOpen, setPaceOpen] = useState(false)
  const [detail, setDetail] = useState<number | null>(null)
  // Satır sayısına göre kare boyu (günde 5 kelimede 15 hafta olur)
  const tile = weeks.length <= 8 ? 34 : weeks.length <= 11 ? 28 : 23

  // Alttaki kartın içeriği
  let card: { sub: string; title: string; info: string; cta: string; go: () => void; day?: number }
  if (sel < 0) {
    const w = weeks[-sel - 1]
    const best = s.testScores[w.key]
    card = {
      sub: `Gün ${w.from}–${w.to}`,
      title: `Hafta ${w.week} denemesi`,
      info: best !== undefined ? `20 soru · en iyi %${best}` : '20 soru · geçmek için %80',
      cta: 'Çöz',
      go: () => navigate({ name: 'session', mode: 'exam', testKey: w.key, from: w.from, to: w.to }),
    }
  } else {
    const p = dayPlan(sel, pace)
    const st = statusOf(sel)
    const info = `${p.words.length} kelime · ${p.sentences.length} cümle`
    const go = () => navigate({ name: 'session', mode: 'day', day: sel })
    card =
      st.status === 'done'
        ? { sub: `Tamamlandı${st.score !== undefined ? ` · en iyi %${st.score}` : ''}`, title: `Gün ${sel}`, info, cta: 'Tekrar', go, day: sel }
        : sel === cur
          ? { sub: st.status === 'started' ? 'Bugün · yarım kaldı' : 'Bugün', title: `Gün ${sel}`, info: `${info} · ≈15 dk`, cta: st.status === 'started' ? 'Devam' : 'Başla', go, day: sel }
          : { sub: 'İleride · istersen şimdi aç', title: `Gün ${sel}`, info, cta: 'Aç', go, day: sel }
  }

  return (
    <div className="animate-fade flex flex-1 flex-col">
      <BlueHeader
        title="Plan"
        sub={`${doneDays}/${T} gün tamam · bu hafta ${activeDays}/5`}
        right={
          <button onClick={() => setPaceOpen(true)} className="tap mt-1 h-[34px] shrink-0 rounded-full bg-cobalt-soft px-3 text-[13px] font-extrabold text-white">
            {pace} kelime/gün
          </button>
        }
      />

      {/* Yol haritası */}
      <section className="card relative -mt-3 flex flex-1 flex-col px-3 pb-4 pt-4">
        <div className="mb-3 flex items-center justify-between pl-1">
          <span className="text-[17px] font-black">Yol haritan</span>
          <span className="flex gap-2.5 text-[12px] font-extrabold text-muted">
            <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-cobalt" />bitti</span>
            <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-tangerine" />bugün</span>
            <span className="flex items-center gap-1"><Star size={12} strokeWidth={3} className="text-cobalt dark:text-delft-300" />deneme</span>
          </span>
        </div>
        <div className="flex flex-1 flex-col justify-center gap-[5px]">
          {weeks.map((w) => (
            <div key={w.week} className="flex items-center justify-center gap-[5px]">
              <span className="w-7 text-[12px] font-black text-muted">H{w.week}</span>
              {Array.from({ length: 7 }, (_, i) => w.from + i).map((d) => {
                if (d > w.to) return <span key={d} style={{ width: tile, height: tile }} />
                const st = statusOf(d).status
                return (
                  <button
                    key={d}
                    onClick={() => setSel(d)}
                    aria-label={`Gün ${d}`}
                    style={{ width: tile, height: tile, fontSize: tile >= 30 ? 13 : 11, ...(d === cur && st !== 'done' ? { outline: '2px dotted #fff', outlineOffset: -5 } : {}) }}
                    className={cx(
                      'grid shrink-0 place-items-center rounded-[9px] font-black transition-shadow',
                      st === 'done' ? 'bg-cobalt text-white'
                        : d === cur ? 'bg-tangerine text-white'
                          : st === 'started' ? 'bg-delft-200 text-ink dark:bg-delft-800 dark:text-white'
                            : 'bg-mist-2 text-muted dark:bg-white/10 dark:text-slate-300',
                      sel === d && 'shadow-[0_0_0_3px_#fff,0_0_0_5px_var(--color-ink)] dark:shadow-[0_0_0_3px_var(--color-night-2),0_0_0_5px_#fff]',
                    )}
                  >
                    {d}
                  </button>
                )
              })}
              {(() => {
                const passed = s.testScores[w.key] >= 80
                return (
                  <button
                    onClick={() => setSel(-w.week)}
                    aria-label={`Hafta ${w.week} denemesi`}
                    style={{ width: tile, height: tile }}
                    className={cx(
                      'ml-1.5 grid shrink-0 place-items-center rounded-[9px] bg-white dark:bg-night-2',
                      passed ? 'text-tangerine shadow-[inset_0_0_0_1.5px_#ffb27a]' : 'text-cobalt shadow-[inset_0_0_0_1.5px_var(--color-sky-line)] dark:text-delft-300',
                      sel === -w.week && '!shadow-[0_0_0_3px_#fff,0_0_0_5px_var(--color-ink)]',
                    )}
                  >
                    <Star size={tile >= 30 ? 16 : 13} strokeWidth={2.6} fill={passed ? 'currentColor' : 'none'} />
                  </button>
                )
              })()}
            </div>
          ))}
        </div>
      </section>

      {/* Seçilen gün */}
      <section className="mt-3 flex items-center gap-3.5 rounded-[22px] bg-mist px-[18px] py-4 dark:bg-white/[0.06]">
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-extrabold text-muted">{card.sub}</p>
          <p className="text-[22px] font-black leading-tight">{card.title}</p>
          <p className="mt-0.5 text-[14px] font-bold text-muted">{card.info}</p>
          {card.day !== undefined && (
            <button onClick={() => setDetail(card.day!)} className="mt-1 flex items-center gap-0.5 text-[14px] font-black text-cobalt dark:text-delft-300">
              Kelimeleri gör <ChevronRight size={16} strokeWidth={3} />
            </button>
          )}
        </div>
        <button onClick={card.go} className="tap h-12 shrink-0 rounded-full bg-cobalt px-5 text-[16px] font-black text-white shadow-[0_4px_0_var(--color-cobalt-dark)]">
          {card.cta}
        </button>
      </section>

      <Sheet open={paceOpen} onClose={() => setPaceOpen(false)}>
        <h2 className="text-[24px] font-black">Günlük tempo</h2>
        <p className="mt-1 text-[15px] font-bold text-muted">Tempoyu değiştirsen de öğrendiklerin kaybolmaz.</p>
        <div className="mt-5 grid grid-cols-4 gap-2">
          {PACES.map((p) => (
            <button
              key={p}
              onClick={() => { updateSettings({ pace: p }); setSel(1); setPaceOpen(false) }}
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

function DayDetail({ day, onStart }: { day: number; onStart: () => void }) {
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
