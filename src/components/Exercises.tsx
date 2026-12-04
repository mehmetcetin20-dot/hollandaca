import { useEffect, useMemo, useRef, useState } from 'react'
import { Emoji } from './Emoji'
import { createPortal } from 'react-dom'
import { ArrowRight, Check, ChevronDown, ChevronRight, Mic, Pause, PenLine, Play, RotateCcw, Square, Video as Youtube, Volume2, X } from 'lucide-react'
import { catInfo, getItem, posLabel, withArt, words, type Item } from '../data'
import { lessons, minimalPairs } from '../data/lessons'
import { haptic, play, sfx } from '../lib/audio'
import { dayIntro } from '../lib/intro'
import type { Ex } from '../lib/exercises'
import { setState, useStore } from '../lib/store'
import { checkTyped, normalize, shuffle, similarity, tokenize } from '../lib/text'
import { ArtBadge, AudioButton, Button, Say, cx, fit } from './ui'

export interface Answer {
  correct: boolean
  hard?: boolean
  /** eşleştirmede öğe bazlı sonuç */
  perItem?: Record<string, boolean>
  skipped?: boolean
  auto?: boolean // geri bildirim panelini atla
}

export interface ExProps {
  ex: Ex
  onAnswer: (a: Answer) => void
  onNext: () => void
  answered: boolean
}

const display = (it: Item) => (it.kind === 'word' ? withArt(it) : it.nl)
const playItem = (it: Item, slow = false) => play(it.nl, { kind: it.kind, slow })

function Prompt({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="animate-rise">
      <Eyebrow>{label}</Eyebrow>
      {children}
    </div>
  )
}

/** Alıştırmanın üstündeki küçük renkli etiket */
function Eyebrow({ children, tone = 'delft' }: { children: React.ReactNode; tone?: 'delft' | 'amber' }) {
  return (
    <p className={cx('mb-4 inline-flex items-center gap-1.5 rounded-xl px-3 py-1 text-[13px] font-black', tone === 'delft' ? 'bg-mist text-cobalt dark:bg-white/10 dark:text-delft-200' : 'bg-tangerine text-white')}>
      {children}
    </p>
  )
}

/** Beyaz, yumuşak gölgeli basılabilir kutu (seçenekler, eşleştirme, kelime parçaları) */
const pressable = 'bg-white shadow-[inset_0_0_0_1.5px_var(--color-line),0_4px_0_var(--color-line)] active:translate-y-[2px] dark:bg-night-2 dark:shadow-[inset_0_0_0_1.5px_rgb(255_255_255/0.1),0_4px_0_rgb(0_0_0/0.35)]'

function Option({ children, state, onClick, disabled }: { children: React.ReactNode; state?: 'right' | 'wrong' | 'dim'; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      disabled={disabled}
      onClick={onClick}
      className={cx(
        'flex w-full items-center gap-3 rounded-[18px] px-4 py-4 text-left text-[17px] font-extrabold transition-all duration-100',
        !state && pressable,
        state === 'right' && 'animate-pop bg-emerald-500 text-white shadow-[0_4px_0_#047857]',
        state === 'wrong' && 'animate-shake bg-rose-50 text-rose-900 ring-2 ring-rose-500 dark:bg-rose-500/15 dark:text-rose-100',
        state === 'dim' && 'bg-white opacity-45 shadow-[inset_0_0_0_1.5px_var(--color-line)] dark:bg-night-2',
      )}
    >
      <span className="min-w-0 flex-1">{children}</span>
      {state === 'right' && <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-white text-emerald-600"><Check size={15} strokeWidth={3.2} /></span>}
      {state === 'wrong' && <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-rose-500 text-white"><X size={15} strokeWidth={3} /></span>}
    </button>
  )
}

function useChoice(correctId: string, onAnswer: ExProps['onAnswer']) {
  const [chosen, setChosen] = useState<string | null>(null)
  const choose = (id: string) => {
    if (chosen) return
    setChosen(id)
    onAnswer({ correct: id === correctId })
  }
  const stateOf = (id: string): 'right' | 'wrong' | 'dim' | undefined =>
    !chosen ? undefined : id === correctId ? 'right' : id === chosen ? 'wrong' : 'dim'
  return { chosen, choose, stateOf }
}

/**
  Uzun bilgi sayfalarının altındaki sabit buton: sayfanın sonu görünene kadar "Devamını oku"
  der ve aşağı kaydırır; sonuna gelince "Derse geç" olur. Bilgiler atlanmasın diye.
*/
function ReadOn({ onNext, label = 'Derse geç' }: { onNext: () => void; label?: string }) {
  const endRef = useRef<HTMLDivElement>(null)
  const [atEnd, setAtEnd] = useState(false)
  useEffect(() => {
    const el = endRef.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) setAtEnd(true) }, { rootMargin: '0px 0px -90px 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return (
    <>
      <div ref={endRef} className="h-px" />
      <div className="sticky bottom-0 z-10 -mx-4 mt-auto bg-gradient-to-t from-white from-75% to-transparent px-4 pt-6 dark:from-night" style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 16px)' }}>
        {atEnd ? (
          <Button className="w-full" onClick={onNext}>{label}</Button>
        ) : (
          <Button className="w-full" onClick={() => window.scrollBy({ top: window.innerHeight * 0.6, behavior: 'smooth' })}>
            Devamını oku <ChevronDown size={20} strokeWidth={2.8} />
          </Button>
        )}
      </div>
    </>
  )
}

// ---------------- Günün ön bilgisi ----------------
export function DayIntro({ day, onNext }: { day: number; onNext: () => void }) {
  const pace = useStore((s) => s.settings.pace)
  const d = useMemo(() => dayIntro(day, pace), [day, pace])
  const [lesson, setLesson] = useState(false)
  const p = d.plan
  return (
    <div className="animate-rise flex flex-1 flex-col">
      <div><Eyebrow>Başlamadan önce · Gün {day}</Eyebrow></div>
      <h1 className="text-[28px] font-black leading-tight">
        Bugün {p.words.length} kelime{p.sentences.length ? `, ${p.sentences.length} cümle` : ''}
      </h1>

      <div className="card mt-4 divide-y-[1.5px] divide-[#eef0f4] overflow-hidden dark:divide-white/5">
        {p.words.map((w) => (
          <div key={w.id} className="flex items-center gap-3 py-2 pl-2.5 pr-3.5">
            <AudioButton text={w.nl} opts={{ kind: 'word' }} size="sm" />
            <span className="w-7 shrink-0 text-center text-[20px]"><Emoji e={w.emoji} /></span>
            <span className="min-w-0 flex-1 text-[17px] font-black">
              {w.art && w.pos === 'n' && <span className="font-extrabold text-muted">{w.art} </span>}
              {w.nl}
            </span>
            <span className="max-w-[45%] truncate text-right text-[15px] font-bold text-muted">{w.tr.split(';')[0]}</span>
          </div>
        ))}
      </div>

      <div className="mt-3 space-y-3">
        {d.tips.map((tip) => (
          <Note key={tip.title} label={`Okunuş ipucu · ${tip.title}`}>
            {tip.text}{' '}
            {tip.examples.map((w, i) => (
              <span key={w.id}>
                {i > 0 && ', '}
                <b className="font-black text-ink dark:text-white">{w.nl}</b> {w.say && <Say text={w.say} />}
              </span>
            ))}
          </Note>
        ))}

        {(d.het.length > 0 || d.de.length > 0) && (
          <Note label="de mi het mi?">
            {d.het.length === 0 ? (
              <>Bugünkü isimlerin hepsi <b className="font-black text-ink dark:text-white">de</b>.</>
            ) : d.de.length === 0 ? (
              <>Bugünkü isimlerin hepsi <b className="font-black text-ink dark:text-white">het</b>: {d.het.map((w) => w.nl).join(', ')}.</>
            ) : (
              <>
                {d.het.map((w, i) => <span key={w.id}>{i > 0 && ', '}<b className="font-black text-ink dark:text-white">het {w.nl}</b></span>)}
                . Diğer {d.de.length === 1 ? 'isim' : `${d.de.length} isim`} <b className="font-black text-ink dark:text-white">de</b>.
              </>
            )}{' '}
            Artikeli kelimeyle birlikte ezberle.
            {d.plural && <> Çoğullar her zaman de alır: <b className="font-black text-ink dark:text-white">de {d.plural.forms}</b>.</>}
          </Note>
        )}

        {d.verbs.length > 0 && (
          <Note label="Fiiller">
            {d.verbs.map((w, i) => <span key={w.id}>{i > 0 && ', '}<b className="font-black text-ink dark:text-white">{w.nl}</b></span>)}
            . Sözlükte fiiller -en ile biter. "ik" ile kullanırken sondaki -en düşer: werken → ik werk.
          </Note>
        )}

        {d.notes.map((s) => (
          <Note key={s.id} label="Cümle notu">
            <b className="font-black text-ink dark:text-white">{s.nl}</b> {s.tr}
            <span className="mt-1 block">{s.note}</span>
          </Note>
        ))}

        <button onClick={() => setLesson(true)} className="flex items-center gap-1.5 px-1 py-1 text-left text-[15px] font-black text-cobalt dark:text-delft-300">
          Hatırlatma: son mini ders “{d.reminder.title}” <ChevronRight size={17} strokeWidth={2.8} className="shrink-0" />
        </button>
      </div>

      <ReadOn onNext={onNext} />

      {lesson && createPortal(
        <div className="fixed inset-0 z-50 flex items-end justify-center" onClick={() => setLesson(false)}>
          <div className="absolute inset-0 bg-ink/50" />
          <div onClick={(e) => e.stopPropagation()} className="animate-rise pb-safe relative max-h-[88vh] w-full max-w-xl overflow-y-auto rounded-t-[28px] bg-white p-5 dark:bg-night-2">
            <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-line dark:bg-white/15" />
            <LessonView id={d.reminder.id} />
            <Button variant="secondary" className="mt-5 w-full" onClick={() => setLesson(false)}>Kapat</Button>
          </div>
        </div>,
        document.body,
      )}
    </div>
  )
}

function Note({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-[18px] bg-[#f5f8ff] px-4 py-3.5 dark:bg-white/[0.05]">
      <p className="text-[12px] font-black uppercase tracking-[0.06em] text-cobalt dark:text-delft-300">{label}</p>
      <p className="mt-1 text-[15px] font-bold leading-relaxed text-slate-700 dark:text-slate-300">{children}</p>
    </div>
  )
}

// ---------------- Öğrenme kartı ----------------
export function LearnCard({ ex, onNext }: ExProps & { ex: Extract<Ex, { type: 'learn' }> }) {
  const it = getItem(ex.id)
  const autoplay = useStore((s) => s.settings.autoplay)
  return (
    <div className="animate-rise flex flex-1 flex-col">
      <div><Eyebrow tone="amber">{it.kind === 'word' ? 'Yeni kelime' : 'Yeni cümle'}</Eyebrow></div>
      {it.kind === 'word' ? <WordCard w={it} autoplay={autoplay} /> : <SentenceCard s={it} autoplay={autoplay} />}
      <NoteEditor id={it.id} />
      {/* Devam butonu ekranın altında sabit (animasyonlu kapsayıcı fixed'i bozmasın diye body'ye) */}
      {createPortal(
        <div className="pb-safe fixed inset-x-0 bottom-0 z-20 bg-gradient-to-t from-white via-white/95 to-transparent pt-5 dark:from-night dark:via-night/95">
          <div className="mx-auto max-w-xl px-5 pb-3">
            <Button className="w-full" onClick={onNext}>Anladım, devam <ArrowRight size={19} strokeWidth={2.5} /></Button>
          </div>
        </div>,
        document.body,
      )}
    </div>
  )
}

export function WordCard({ w, autoplay }: { w: Extract<Item, { kind: 'word' }>; autoplay?: boolean }) {
  return (
    <div className="card relative overflow-hidden p-2.5">
      {/* Mavi riso alan: kelimenin resmi beyaz dairede */}
      <div className="riso relative grid h-44 place-items-center overflow-hidden rounded-[14px] short:h-24">
        <span className="grid h-[124px] w-[124px] place-items-center rounded-full bg-white text-[72px] leading-none shadow-[0_0_0_16px_var(--color-cobalt-soft)] short:h-[70px] short:w-[70px] short:text-[40px] short:shadow-[0_0_0_9px_var(--color-cobalt-soft)]">
          <Emoji e={w.emoji} />
        </span>
        <div className="absolute left-3 top-3 flex items-center gap-1.5">
          <ArtBadge art={w.pos === 'n' ? w.art : ''} onBlue />
          <span className="rounded-full bg-cobalt-soft px-2.5 py-1 text-[12px] font-extrabold text-white">{posLabel[w.pos]}</span>
        </div>
      </div>
      <div className="px-2.5 pb-2.5 pt-4 short:pt-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className={cx('break-words font-black leading-none', fit(w.nl))}>{w.nl}</h1>
            <div className="mt-2"><Say text={w.say} /></div>
          </div>
          <AudioButton text={w.nl} opts={{ kind: 'word' }} size="md" autoPlay={autoplay} className="flex-col" />
        </div>
        <p className="mt-3 text-[21px] font-black leading-snug short:mt-2 text-cobalt dark:text-delft-300">{w.tr}</p>
        {w.forms && (
          <p className="mt-1 text-[14px] font-bold text-muted">
            {w.pos === 'v' ? 'Çekim: ' : 'Çoğul: '}
            <span className="font-black text-ink dark:text-slate-200">{w.pos === 'n' ? `de ${w.forms}` : w.forms}</span>
          </p>
        )}
        <div className="mt-4 rounded-[18px] bg-mist p-4 short:mt-3 short:p-3.5 dark:bg-white/[0.05]">
          <p className="text-[13px] font-extrabold text-muted short:hidden">Örnek cümle</p>
          <div className="mt-1 flex short:mt-0 items-start gap-3">
            <p className="min-w-0 flex-1 text-[18px] font-black leading-snug">{w.ex}</p>
            <AudioButton text={w.ex} opts={{ voice: 'F', kind: 'sentence' }} size="sm" className="mt-0.5" />
          </div>
          <p className="mt-0.5 text-[15px] font-bold text-muted">{w.exTr}</p>
        </div>
      </div>
    </div>
  )
}

export function SentenceCard({ s, autoplay }: { s: Extract<Item, { kind: 'sentence' }>; autoplay?: boolean }) {
  const toks = s.nl.split(' ')
  const [open, setOpen] = useState<number | null>(null)
  return (
    <div className="card relative overflow-hidden p-2.5">
      <div className="riso relative grid h-32 place-items-center overflow-hidden rounded-[14px] short:h-24">
        <span className="grid h-20 w-20 place-items-center rounded-full bg-white text-[46px] leading-none shadow-[0_0_0_12px_var(--color-cobalt-soft)] short:h-[60px] short:w-[60px] short:text-[34px] short:shadow-[0_0_0_9px_var(--color-cobalt-soft)]">
          <Emoji e={catInfo[s.cat]?.emoji ?? '💬'} />
        </span>
        <span className="absolute left-3 top-3 rounded-full bg-cobalt-soft px-2.5 py-1 text-[12px] font-extrabold text-white">{catInfo[s.cat]?.label ?? 'Cümle'}</span>
      </div>
      <div className="px-2.5 pb-2.5 pt-4">
        <div className="flex items-start justify-between gap-3">
          <h1 className="flex min-w-0 flex-wrap gap-x-2 gap-y-1 text-[27px] font-black leading-tight">
            {toks.map((t, i) => {
              const clean = t.replace(/[.,!?]/g, '').toLowerCase()
              const w = words.find((x) => x.nl.toLowerCase() === clean)
              return (
                <button key={i} onClick={() => setOpen(open === i ? null : i)} className={cx('relative rounded-md', w && 'underline decoration-sky-line decoration-dotted decoration-2 underline-offset-[6px]')}>
                  {t}
                  {open === i && w && (
                    <span className="animate-fade absolute left-0 top-full z-10 mt-2 whitespace-nowrap rounded-xl bg-ink px-3 py-1.5 text-sm font-bold text-white dark:bg-white dark:text-ink">
                      {w.tr.split(';')[0]}
                    </span>
                  )}
                </button>
              )
            })}
          </h1>
          <AudioButton text={s.nl} opts={{ kind: 'sentence' }} size="md" autoPlay={autoplay} className="flex-col" />
        </div>
        <p className="mt-3 text-[20px] font-black leading-snug text-cobalt dark:text-delft-300">{s.tr}</p>
        {s.note && <p className="mt-4 rounded-[18px] bg-tangerine-soft p-3.5 text-[15px] font-bold text-ink dark:bg-tangerine/10 dark:text-orange-100">{s.note}</p>}
        <p className="mt-3 text-[13px] font-bold text-slate-400">Altı noktalı kelimelere dokun → anlamı</p>
      </div>
    </div>
  )
}

export function NoteEditor({ id }: { id: string }) {
  const note = useStore((s) => s.notes[id] ?? '')
  const [open, setOpen] = useState(false)
  if (!open && !note)
    return (
      <button onClick={() => setOpen(true)} className="mt-3 inline-flex items-center gap-1.5 self-start px-1 text-[14px] font-extrabold text-cobalt dark:text-delft-300">
        <PenLine size={15} /> Ezber notu ekle
      </button>
    )
  return (
    <div className="mt-3">
      <textarea
        autoFocus={open && !note}
        defaultValue={note}
        onBlur={(e) => setState((s) => { s.notes[id] = e.target.value.trim(); if (!s.notes[id]) delete s.notes[id] })}
        placeholder="Kendi hatırlatman: ör. 'huis → höys: ev höyük gibi'"
        className="w-full resize-none rounded-2xl bg-tangerine-soft p-3 text-[15px] font-bold outline-none placeholder:text-tangerine-ink/50 dark:bg-tangerine/10"
        rows={2}
      />
    </div>
  )
}

// ---------------- Mini ders ----------------
export function LessonView({ id, onNext, nextLabel = 'Derse geç' }: { id: string; onNext?: () => void; nextLabel?: string }) {
  const l = lessons.find((x) => x.id === id)!
  useEffect(() => {
    setState((s) => { s.lessonsSeen[id] = Date.now() })
  }, [id])
  return (
    <div className="animate-rise flex flex-1 flex-col">
      <div><Eyebrow tone={l.kind === 'telaffuz' ? 'delft' : 'amber'}>Mini ders · {l.kind === 'telaffuz' ? 'Telaffuz' : 'Gramer'}</Eyebrow></div>
      <div className="flex items-center gap-3.5">
        <span className="box grid h-14 w-14 shrink-0 place-items-center text-3xl"><Emoji e={l.emoji} /></span>
        <h1 className="text-[28px] font-black leading-tight">{l.title}</h1>
      </div>
      <div className="mt-5 space-y-3">
        {l.blocks.map((b, i) => {
          if (b.t === 'p') return <p key={i} className="text-[17px] font-semibold leading-relaxed text-slate-700 dark:text-slate-300">{b.text}</p>
          if (b.t === 'tip') return <p key={i} className="rounded-2xl border-l-4 border-tangerine bg-tangerine-soft p-4 text-[15px] font-bold leading-relaxed text-ink dark:bg-tangerine/10 dark:text-orange-100">{b.text}</p>
          if (b.t === 'ex')
            return (
              <div key={i} className="card flex items-center gap-3 p-3.5">
                <AudioButton text={b.nl} opts={{ voice: 'F', kind: 'sentence' }} size="sm" />
                <div className="min-w-0">
                  <p className="text-[17px] font-black">{b.nl} {b.say && <Say text={b.say} />}</p>
                  <p className="text-[14px] text-slate-500 dark:text-slate-400">{b.tr}</p>
                </div>
              </div>
            )
          return (
            <div key={i} className="card overflow-hidden">
              <table className="w-full text-[15px]">
                <tbody>
                  {b.rows.map((r, j) => (
                    <tr key={j} className={cx(j === 0 ? 'bg-cobalt font-black text-white' : 'border-t-[1.5px] border-line even:bg-mist/60 dark:border-white/5 dark:even:bg-white/[0.02]')}>
                      {r.map((c, m) => <td key={m} className="px-3.5 py-2.5">{c}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        })}
      </div>
      <a
        href={`https://www.youtube.com/results?search_query=${encodeURIComponent(l.video)}`}
        target="_blank"
        rel="noreferrer"
        className="tap box mt-5 flex items-center gap-3 p-4 font-extrabold"
      >
        <Youtube size={22} className="text-tangerine" /> Bu konuyla ilgili videoları izle
      </a>
      {onNext && <ReadOn onNext={onNext} label={nextLabel} />}
    </div>
  )
}

// ---------------- Çoktan seçmeli ----------------
export function MC({ ex, onAnswer }: ExProps & { ex: Extract<Ex, { type: 'mc' }> }) {
  const it = getItem(ex.id)
  const autoplay = useStore((s) => s.settings.autoplay)
  const { choose, stateOf, chosen } = useChoice(ex.id, onAnswer)
  return (
    <Prompt label={ex.dir === 'nl-tr' ? 'Bu ne demek?' : 'Hollandacası hangisi?'}>
      {ex.dir === 'nl-tr' ? (
        <div className="card mb-6 p-5">
          <AudioButton text={it.nl} opts={{ kind: it.kind }} size={it.kind === 'word' ? 'md' : 'sm'} autoPlay={autoplay} />
          <h2 className={cx('font-display mt-3 break-words font-semibold', it.kind === 'word' ? fit(display(it)) : 'text-[26px] leading-snug')}>{display(it)}</h2>
        </div>
      ) : (
        <div className="card mb-6 flex items-center gap-4 p-5">
          {it.kind === 'word' && <div className="grid h-16 w-16 shrink-0 place-items-center rounded-[20px] bg-mist text-4xl dark:bg-white/5"><Emoji e={it.emoji} /></div>}
          <h2 className={cx('font-display min-w-0 font-semibold', it.kind === 'word' ? 'text-[30px] leading-tight' : 'text-[26px] leading-snug')}>{it.tr}</h2>
        </div>
      )}
      <div className={cx('grid gap-2.5', ex.options.every((id) => { const o = getItem(id); return (ex.dir === 'nl-tr' ? o.tr : display(o)).length <= 13 }) && 'grid-cols-2')}>
        {ex.options.map((id) => {
          const o = getItem(id)
          return (
            <Option key={id} state={stateOf(id)} disabled={!!chosen} onClick={() => { choose(id); if (ex.dir === 'tr-nl') playItem(o) }}>
              {ex.dir === 'nl-tr' ? o.tr : display(o)}
            </Option>
          )
        })}
      </div>
    </Prompt>
  )
}

// ---------------- Dinle ve seç ----------------
export function Listen({ ex, onAnswer }: ExProps & { ex: Extract<Ex, { type: 'listen' }> }) {
  const it = getItem(ex.id)
  const { choose, stateOf, chosen } = useChoice(ex.id, onAnswer)
  return (
    <Prompt label="Dinle ve duyduğunu seç">
      <div className="mb-8 flex justify-center">
        <AudioButton text={it.nl} opts={{ kind: it.kind }} size="lg" autoPlay />
      </div>
      <div className="grid gap-2.5">
        {ex.options.map((id) => (
          <Option key={id} state={stateOf(id)} disabled={!!chosen} onClick={() => choose(id)}>
            {display(getItem(id))}
          </Option>
        ))}
      </div>
    </Prompt>
  )
}

// ---------------- Yazma & dikte ----------------
export function TypeAnswer({ ex, onAnswer, answered }: ExProps & { ex: Extract<Ex, { type: 'type' | 'dictation' }> }) {
  const it = getItem(ex.id)
  const [val, setVal] = useState('')
  const [result, setResult] = useState<'correct' | 'typo' | 'wrong' | null>(null)
  const answers = it.kind === 'word' ? [it.nl, withArt(it)] : [it.nl]
  const submit = () => {
    if (!val.trim() || result) return
    const r = checkTyped(val, answers)
    setResult(r)
    onAnswer({ correct: r !== 'wrong', hard: r === 'typo' })
  }
  const dict = ex.type === 'dictation'
  return (
    <Prompt label={dict ? 'Dinle ve yaz' : 'Hollandaca yaz'}>
      {dict ? (
        <div className="mb-7 flex justify-center"><AudioButton text={it.nl} opts={{ kind: it.kind }} size="lg" autoPlay /></div>
      ) : (
        <div className="mb-7">
          {it.kind === 'word' && <div className="mb-3 grid h-16 w-16 place-items-center rounded-[20px] bg-mist text-4xl dark:bg-white/5"><Emoji e={it.emoji} /></div>}
          <h2 className="font-display text-[32px] font-semibold leading-tight">{it.tr}</h2>
          {it.kind === 'word' && it.pos === 'n' && <p className="mt-1 text-[14px] text-slate-500">İstersen artikelle yaz (de / het)</p>}
        </div>
      )}
      <form onSubmit={(e) => { e.preventDefault(); submit() }}>
        <input
          autoFocus
          value={val}
          disabled={answered}
          onChange={(e) => setVal(e.target.value)}
          autoCapitalize="none"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
          lang="nl"
          placeholder="Cevabını yaz…"
          className={cx(
            'h-16 w-full rounded-2xl bg-white px-5 text-xl font-extrabold outline-none ring-2 transition dark:bg-night-2',
            !result && 'ring-line focus:ring-cobalt dark:ring-white/10',
            result === 'correct' && 'ring-emerald-500',
            result === 'typo' && 'ring-tangerine',
            result === 'wrong' && 'animate-shake ring-rose-500',
          )}
        />
        {!answered && <Button type="submit" className="mt-4 w-full" disabled={!val.trim()}>Kontrol et</Button>}
      </form>
      {result === 'typo' && <p className="mt-3 text-[15px] font-bold text-tangerine-ink dark:text-orange-300">Küçük bir yazım hatası var. Doğrusu: <b>{display(it)}</b></p>}
    </Prompt>
  )
}

// ---------------- de / het ----------------
export function DeHet({ ex, onAnswer }: ExProps & { ex: Extract<Ex, { type: 'dehet' }> }) {
  const it = getItem(ex.id) as Extract<Item, { kind: 'word' }>
  const [chosen, setChosen] = useState<string | null>(null)
  const pickArt = (a: string) => {
    if (chosen) return
    setChosen(a)
    onAnswer({ correct: a === it.art })
    play(it.nl, { kind: 'word' })
  }
  return (
    <Prompt label="de mi, het mi?">
      <div className="mb-10 text-center">
        <div className="mx-auto mb-4 grid h-20 w-20 place-items-center rounded-full bg-mist text-5xl dark:bg-white/5"><Emoji e={it.emoji} /></div>
        <h2 className={cx('font-display break-words font-semibold', fit(`het ${it.nl}`, 'xl'))}>
          <span className={cx('mr-2 transition', chosen ? (it.art === 'het' ? 'text-tangerine' : 'text-cobalt') : 'text-slate-300 dark:text-slate-600')}>{chosen ? it.art : '___'}</span>
          {it.nl}
        </h2>
        <p className="mt-2 text-lg text-slate-500">{it.tr}</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {(['de', 'het'] as const).map((a) => (
          <button
            key={a}
            disabled={!!chosen}
            onClick={() => pickArt(a)}
            className={cx(
              'h-24 rounded-3xl text-[34px] font-black text-white transition-all duration-100 active:translate-y-[3px]',
              !chosen && (a === 'de'
                ? 'bg-cobalt shadow-[0_5px_0_var(--color-cobalt-dark)]'
                : 'bg-tangerine shadow-[0_5px_0_#d45f0a]'),
              chosen && a === it.art && 'animate-pop bg-emerald-500 shadow-[0_5px_0_#047857]',
              chosen && a !== it.art && a === chosen && 'animate-shake bg-rose-500 shadow-[0_5px_0_#be123c]',
              chosen && a !== it.art && a !== chosen && 'bg-slate-300 opacity-40 dark:bg-white/10',
            )}
          >
            {a}
          </button>
        ))}
      </div>
    </Prompt>
  )
}

// ---------------- Eşleştirme ----------------
export function Match({ ex, onAnswer }: ExProps & { ex: Extract<Ex, { type: 'match' }> }) {
  const left = useMemo(() => shuffle(ex.ids), [ex.key]) // eslint-disable-line react-hooks/exhaustive-deps
  const right = useMemo(() => shuffle(ex.ids), [ex.key]) // eslint-disable-line react-hooks/exhaustive-deps
  const [sel, setSel] = useState<string | null>(null)
  const [done, setDone] = useState<string[]>([])
  const [bad, setBad] = useState<string | null>(null)
  const mistakes = useRef<Record<string, boolean>>({})
  const tryMatch = (r: string) => {
    if (!sel || done.includes(r)) return
    if (r === sel) {
      const nd = [...done, r]
      setDone(nd)
      setSel(null)
      sfx.tap()
      if (nd.length === ex.ids.length) {
        const perItem = Object.fromEntries(ex.ids.map((id) => [id, !mistakes.current[id]]))
        setTimeout(() => onAnswer({ correct: Object.values(perItem).every(Boolean), perItem, auto: true }), 350)
      }
    } else {
      mistakes.current[sel] = true
      setBad(r)
      sfx.wrong()
      haptic([20, 40, 20])
      setTimeout(() => setBad(null), 400)
    }
  }
  const tile = (active: boolean, isDone: boolean, isBad: boolean) =>
    cx(
      'min-h-16 w-full rounded-2xl px-3 py-3 text-[16px] font-extrabold transition-all duration-100',
      isDone ? 'bg-emerald-50 text-emerald-700 opacity-40 ring-1 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-400/20' :
        isBad ? 'animate-shake bg-rose-50 ring-2 ring-rose-500 dark:bg-rose-500/15' :
          active ? 'bg-mist text-cobalt ring-2 ring-cobalt dark:bg-delft-400/15 dark:text-delft-100' : pressable,
    )
  return (
    <Prompt label="Eşleştir">
      <div className="grid grid-cols-2 gap-2.5">
        <div className="grid gap-2.5">
          {left.map((id) => (
            <button key={id} disabled={done.includes(id)} onClick={() => { setSel(id); playItem(getItem(id)) }} className={tile(sel === id, done.includes(id), false)}>
              {getItem(id).nl}
            </button>
          ))}
        </div>
        <div className="grid gap-2.5">
          {right.map((id) => (
            <button key={id} disabled={done.includes(id)} onClick={() => tryMatch(id)} className={tile(false, done.includes(id), bad === id)}>
              {getItem(id).tr.split(';')[0]}
            </button>
          ))}
        </div>
      </div>
    </Prompt>
  )
}

// ---------------- Cümle kur ----------------
export function Build({ ex, onAnswer, answered }: ExProps & { ex: Extract<Ex, { type: 'build' }> }) {
  const it = getItem(ex.id)
  const [used, setUsed] = useState<number[]>([])
  const [res, setRes] = useState<boolean | null>(null)
  const check = () => {
    const given = used.map((i) => ex.tokens[i]).join(' ')
    const ok = normalize(given) === normalize(tokenize(it.nl).join(' '))
    setRes(ok)
    onAnswer({ correct: ok })
  }
  return (
    <Prompt label="Cümleyi kur">
      <h2 className="font-display mb-5 text-[26px] font-semibold leading-snug">{it.tr}</h2>
      <div className={cx('mb-5 flex min-h-[7.5rem] flex-wrap content-start gap-2 rounded-3xl border-2 border-dashed p-3 transition', res === null ? 'border-sky-line bg-white dark:border-white/10 dark:bg-white/[0.02]' : res ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-500/10' : 'animate-shake border-rose-500 bg-rose-50/50 dark:bg-rose-500/10')}>
        {used.map((i, j) => (
          <button key={j} disabled={answered} onClick={() => setUsed(used.filter((_, m) => m !== j))} className="animate-pop rounded-xl bg-cobalt px-3.5 py-2.5 text-[17px] font-extrabold text-white transition-all duration-100 active:translate-y-[2px]">
            {ex.tokens[i]}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {ex.tokens.map((t, i) => (
          <button
            key={i}
            disabled={used.includes(i) || answered}
            onClick={() => { setUsed([...used, i]); sfx.tap() }}
            className={cx('rounded-xl px-3.5 py-2.5 text-[17px] font-extrabold transition-all duration-100', used.includes(i) ? 'bg-line text-transparent dark:bg-white/5' : pressable)}
          >
            {t}
          </button>
        ))}
      </div>
      {!answered && <Button className="mt-6 w-full" disabled={!used.length} onClick={check}>Kontrol et</Button>}
    </Prompt>
  )
}

// ---------------- Boşluk doldur ----------------
export function Cloze({ ex, onAnswer }: ExProps & { ex: Extract<Ex, { type: 'cloze' }> }) {
  const it = getItem(ex.id)
  const [chosen, setChosen] = useState<string | null>(null)
  const tr = it.kind === 'word' ? it.exTr : it.tr
  const choose = (o: string) => {
    if (chosen) return
    setChosen(o)
    onAnswer({ correct: o === ex.answer })
  }
  return (
    <Prompt label="Boşluğu doldur">
      <h2 className="font-display text-[26px] font-semibold leading-snug">
        {ex.before}{' '}
        {/* Boşluk ve hemen ardındaki noktalama aynı satırda kalır */}
        <span className="whitespace-nowrap">
          <span className={cx('inline-block min-w-20 rounded-lg border-b-4 px-1 text-center', chosen ? (chosen === ex.answer ? 'border-emerald-500 text-emerald-600' : 'border-rose-500 text-rose-600') : 'border-cobalt text-transparent')}>
            {chosen ?? '____'}
          </span>
          {ex.after.match(/^\S*/)![0]}
        </span>
        {ex.after.replace(/^\S*/, '')}
      </h2>
      <p className="mb-7 mt-3 text-[16px] font-bold text-muted">{tr}</p>
      <div className="grid grid-cols-2 gap-2.5">
        {ex.options.map((o) => (
          <Option key={o} disabled={!!chosen} onClick={() => choose(o)} state={!chosen ? undefined : o === ex.answer ? 'right' : o === chosen ? 'wrong' : 'dim'}>
            <span className="block text-center">{o}</span>
          </Option>
        ))}
      </div>
    </Prompt>
  )
}

// ---------------- Ses ayırt etme (HVPT) ----------------
export function Pair({ ex, onAnswer }: ExProps & { ex: Extract<Ex, { type: 'pair' }> }) {
  const p = minimalPairs[ex.pair]
  const target = ex.target === 0 ? p[0] : p[2]
  const [chosen, setChosen] = useState<0 | 1 | null>(null)
  const replay = () => play(target, { voice: ex.voice, kind: 'word' })
  useEffect(() => { replay() }, [ex.key]) // eslint-disable-line react-hooks/exhaustive-deps
  const choose = (i: 0 | 1) => {
    if (chosen !== null) return
    setChosen(i)
    onAnswer({ correct: i === ex.target })
  }
  return (
    <Prompt label={`Hangisini duydun? (${p[4]})`}>
      <div className="mb-8 flex justify-center">
        <button onClick={replay} className="tap grid h-24 w-24 place-items-center rounded-full bg-cobalt text-white shadow-[0_0_0_10px_var(--color-mist-2)] dark:shadow-[0_0_0_10px_rgb(255_255_255/0.08)]">
          <Volume2 size={38} />
        </button>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {([0, 1] as const).map((i) => {
          const word = i === 0 ? p[0] : p[2]
          const mean = i === 0 ? p[1] : p[3]
          const st = chosen === null ? undefined : i === ex.target ? 'right' : i === chosen ? 'wrong' : 'dim'
          return (
            <Option key={i} state={st} disabled={chosen !== null} onClick={() => choose(i)}>
              <span className="block text-center">
                <span className="block text-[32px] font-black">{word}</span>
                <span className="mt-1 block text-[14px] font-bold opacity-75">{mean}</span>
              </span>
            </Option>
          )
        })}
      </div>
      {chosen !== null && (
        <div className="mt-5 grid grid-cols-2 gap-3">
          {[p[0], p[2]].map((w) => (
            <button key={w} onClick={() => play(w, { voice: ex.voice, kind: 'word' })} className="tap flex items-center justify-center gap-2 rounded-2xl bg-mist py-3 font-black text-cobalt dark:bg-white/5 dark:text-delft-200">
              <Volume2 size={18} /> {w}
            </button>
          ))}
        </div>
      )}
    </Prompt>
  )
}

// ---------------- Konuşma (gölgeleme + otomatik tanıma) ----------------
type SR = { lang: string; interimResults: boolean; maxAlternatives: number; start(): void; stop(): void; onresult: ((e: { results: { 0: { transcript: string } }[] }) => void) | null; onerror: (() => void) | null; onend: (() => void) | null }
const SRClass: (new () => SR) | undefined = typeof window !== 'undefined' ? ((window as unknown as Record<string, unknown>).SpeechRecognition ?? (window as unknown as Record<string, unknown>).webkitSpeechRecognition) as (new () => SR) | undefined : undefined

export function useRecorder() {
  const [rec, setRec] = useState(false)
  const [url, setUrl] = useState<string | null>(null)
  const [transcript, setTranscript] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const mr = useRef<MediaRecorder | null>(null)
  const sr = useRef<SR | null>(null)
  const start = async () => {
    setErr(null)
    setTranscript(null)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const chunks: Blob[] = []
      const m = new MediaRecorder(stream)
      m.ondataavailable = (e) => chunks.push(e.data)
      m.onstop = () => {
        stream.getTracks().forEach((t) => t.stop())
        const blob = new Blob(chunks, { type: m.mimeType || 'audio/mp4' })
        setUrl((old) => { if (old) URL.revokeObjectURL(old); return URL.createObjectURL(blob) })
      }
      m.start()
      mr.current = m
      setRec(true)
      if (SRClass) {
        try {
          const r = new SRClass()
          r.lang = 'nl-NL'
          r.interimResults = false
          r.maxAlternatives = 1
          r.onresult = (e) => setTranscript(e.results[0][0].transcript)
          r.onerror = () => {}
          r.start()
          sr.current = r
        } catch { /* desteklenmiyor */ }
      }
    } catch {
      setErr('Mikrofon izni verilmedi. Telefon ayarlarından mikrofon iznini açabilirsin.')
    }
  }
  const stop = () => {
    mr.current?.stop()
    sr.current?.stop()
    setRec(false)
  }
  return { rec, url, transcript, err, start, stop, supported: typeof MediaRecorder !== 'undefined' }
}

export function Speak({ ex, onAnswer }: ExProps & { ex: Extract<Ex, { type: 'speak' }> }) {
  const it = getItem(ex.id)
  return (
    <Prompt label="Dinle, sonra sesli söyle">
      <SpeakPanel text={it.nl} tr={it.tr} kind={it.kind} onDone={(ok) => onAnswer({ correct: ok })} onSkip={() => onAnswer({ correct: true, skipped: true, auto: true })} />
    </Prompt>
  )
}

export function SpeakPanel({ text, tr, kind, onDone, onSkip }: { text: string; tr: string; kind: 'word' | 'sentence'; onDone?: (ok: boolean) => void; onSkip?: () => void }) {
  const { rec, url, transcript, err, start, stop, supported } = useRecorder()
  const [playing, setPlaying] = useState(false)
  const audio = useRef<HTMLAudioElement | null>(null)
  const score = transcript ? Math.round(similarity(transcript, text) * 100) : null
  const playMine = () => {
    if (!url) return
    audio.current?.pause()
    const a = new Audio(url)
    audio.current = a
    setPlaying(true)
    a.onended = () => setPlaying(false)
    a.play()
  }
  const compare = async () => {
    await play(text, { kind })
    setTimeout(playMine, 300)
  }
  return (
    <div>
      <div className="card mb-6 p-5">
        <div className="flex items-center gap-3">
          <AudioButton text={text} opts={{ kind }} autoPlay />
          <div className="min-w-0">
            <h2 className="text-[24px] font-black leading-snug">{text}</h2>
            <p className="text-[15px] font-bold text-muted">{tr}</p>
          </div>
        </div>
      </div>
      {!supported ? (
        <p className="rounded-2xl bg-tangerine-soft p-4 font-bold text-ink dark:bg-tangerine/10 dark:text-orange-100">Bu cihaz ses kaydını desteklemiyor. Cümleyi sesli tekrar et ve kendini değerlendir.</p>
      ) : (
        <div className="flex flex-col items-center">
          <button
            onClick={rec ? stop : start}
            className={cx('tap grid h-24 w-24 place-items-center rounded-full text-white transition', rec ? 'animate-pulse bg-tangerine shadow-[0_0_0_12px_rgb(255_122_26/0.2)]' : 'bg-cobalt shadow-[0_0_0_10px_var(--color-mist-2)] dark:shadow-[0_0_0_10px_rgb(255_255_255/0.08)]')}
          >
            {rec ? <Square size={32} fill="currentColor" /> : <Mic size={36} />}
          </button>
          <p className="mt-3 text-[15px] font-bold text-muted">{rec ? 'Kaydediliyor… bitince dokun' : url ? 'Tekrar kaydetmek için dokun' : 'Kaydetmek için dokun'}</p>
          {err && <p className="mt-3 text-center text-[14px] text-rose-600">{err}</p>}
          {url && !rec && (
            <div className="mt-5 grid w-full grid-cols-2 gap-3">
              <Button variant="secondary" size="md" onClick={playMine}>{playing ? <Pause size={18} /> : <Play size={18} />} Kendi sesim</Button>
              <Button variant="secondary" size="md" onClick={compare}><RotateCcw size={18} /> Karşılaştır</Button>
            </div>
          )}
          {score !== null && (
            <div className={cx('mt-5 w-full rounded-2xl p-4 text-center', score >= 80 ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-200' : 'bg-tangerine-soft text-ink dark:bg-tangerine/10 dark:text-orange-100')}>
              <p className="text-[13px] font-black">Telefonun duyduğu</p>
              <p className="mt-1 text-lg font-black">"{transcript}"</p>
              <p className="mt-1 text-[15px] font-bold">Benzerlik: %{score} {score >= 80 ? '· çok iyi' : '· biraz daha dene'}</p>
            </div>
          )}
        </div>
      )}
      {onDone && (
        <div className="mt-6 grid gap-2.5">
          <Button variant="success" onClick={() => onDone(true)} disabled={supported && !url}><Check size={20} /> İyi söyledim</Button>
          <Button variant="secondary" onClick={() => onDone(false)} disabled={supported && !url}>Daha çalışmalıyım</Button>
          {onSkip && <Button variant="ghost" size="md" onClick={onSkip}>Şu an konuşamıyorum, atla</Button>}
        </div>
      )}
    </div>
  )
}
