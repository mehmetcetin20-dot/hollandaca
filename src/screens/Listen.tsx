import { useState } from 'react'
import { ArrowUpRight, Check, ChevronRight } from 'lucide-react'
import { episodes, PODCAST_URL } from '../data/podcast'
import { lessons } from '../data/lessons'
import { Art, AudioButton, BlueHeader, Sheet, cx } from '../components/ui'
import { currentDay, lessonDay } from '../lib/plan'
import { navigate } from '../lib/router'
import { setState, useStore } from '../lib/store'

/*
  Dinle sekmesi: üstte uygulamadaki Dinleme modu, altında podcast bölümleri.
  Podcast sesi Spotify'da çalar (ekran kapalıyken, indirilmiş olarak); burada liste, kısa bilgi ve "Dinledim" işareti var.
  Sayfa kaydırmaz: liste en fazla 6 bölüm gösterir, hepsi "Tüm bölümler" sayfasında.
*/
const VISIBLE = 6

type EpState = 'heard' | 'new' | 'open' | 'soon'

function useEpisodes() {
  const s = useStore((x) => x)
  const cur = currentDay(s)
  const pace = s.settings.pace
  return episodes.map((e) => {
    const day = lessonDay(e.lesson, pace)
    const state: EpState = s.podcastsHeard[e.lesson] ? 'heard' : !e.url && !e.audio ? 'soon' : day <= cur ? 'new' : 'open'
    return { ...e, day, state }
  })
}

type Ep = ReturnType<typeof useEpisodes>[number]

export default function Listen() {
  const eps = useEpisodes()
  const [open, setOpen] = useState<Ep | null>(null)
  const [all, setAll] = useState(false)
  // Pencere: dinlenmemiş ilk bölümden bir önceki bölümle başlar
  const firstLeft = eps.findIndex((e) => e.state !== 'heard')
  const start = Math.max(0, Math.min(eps.length - VISIBLE, (firstLeft < 0 ? eps.length : firstLeft) - 1))
  const shown = eps.slice(start, start + VISIBLE)
  const live = eps.filter((e) => e.url).length

  return (
    <div className="animate-fade flex flex-1 flex-col">
      <BlueHeader title="Dinle" sub="Yürürken, otobüste, ekran kapalıyken" />

      {/* Uygulamadaki dinleme modu */}
      <button
        onClick={() => navigate({ name: 'listen' })}
        className="tap card relative z-10 -mt-6 flex h-[124px] shrink-0 items-center overflow-hidden pl-[18px] pr-1 text-left short:-mt-7 short:h-[104px]"
      >
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-[13px] font-black tracking-[0.04em] text-tangerine-ink dark:text-orange-300">UYGULAMADA</span>
          <span className="text-[21px] font-black leading-tight">Dinleme modu</span>
          <span className="text-[14px] font-bold text-muted short:hidden">Kelimeler ve cümleler sırayla</span>
          <span className="mt-2 self-start rounded-full bg-cobalt px-3.5 py-1.5 text-[14px] font-black text-white short:mt-1.5">Başlat</span>
        </span>
        <Art name="dinleme" alt="Bankta kulaklık" className="aspect-square h-[136px] w-auto short:h-[112px]" />
      </button>

      {/* Podcast başlığı */}
      <div className="mt-5 flex items-end gap-2.5 pl-1 short:mt-3.5">
        <div className="min-w-0 flex-1">
          <h2 className="text-[22px] font-black leading-tight">Podcast</h2>
          <p className="truncate text-[13px] font-bold text-muted">Türkçe anlatım, Hollandaca örnekler · 5–10 dk</p>
        </div>
        {PODCAST_URL ? (
          <a href={PODCAST_URL} target="_blank" rel="noopener noreferrer" className="tap flex h-[34px] shrink-0 items-center gap-1.5 rounded-full bg-mist px-3 text-[13px] font-black text-cobalt dark:bg-white/10 dark:text-delft-300">
            Spotify'da takip et <ArrowUpRight size={14} strokeWidth={2.8} />
          </a>
        ) : live ? (
          <span className="shrink-0 pb-0.5 text-[13px] font-extrabold text-muted">{live} bölüm</span>
        ) : null}
      </div>

      {/* Bölümler: kalan boyu doldurur */}
      <section className="card mt-3 flex flex-1 flex-col overflow-hidden">
        {shown.map((e, i) => (
          <EpisodeRow key={e.lesson} e={e} first={i === 0} onClick={() => setOpen(e)} />
        ))}
        <button
          onClick={() => setAll(true)}
          className="flex min-h-[44px] max-h-[56px] flex-1 items-center justify-center gap-1 border-t-[1.5px] border-[#eef0f4] bg-[#f5f8ff] text-[15px] font-black text-cobalt dark:border-white/5 dark:bg-white/[0.04] dark:text-delft-300 short:min-h-[38px]"
        >
          Tüm bölümler ({eps.length}) <ChevronRight size={17} strokeWidth={2.8} />
        </button>
      </section>

      <Sheet open={all} onClose={() => setAll(false)}>
        <h2 className="text-[24px] font-black">Tüm bölümler</h2>
        <p className="mt-1 text-[15px] font-bold text-muted">Her bölüm bir mini dersle birlikte gelir.</p>
        <div className="box mt-4 overflow-hidden">
          {eps.map((e, i) => (
            <EpisodeRow key={e.lesson} e={e} first={i === 0} fixed onClick={() => { setAll(false); setOpen(e) }} />
          ))}
        </div>
      </Sheet>

      <Sheet open={open !== null} onClose={() => setOpen(null)}>
        {open && <EpisodeDetail e={open} />}
      </Sheet>
    </div>
  )
}

function EpisodeRow({ e, first, fixed, onClick }: { e: Ep; first: boolean; fixed?: boolean; onClick: () => void }) {
  const meta = `${e.state === 'soon' ? 'Yakında · ' : e.minutes ? `${e.minutes} dk · ` : ''}Gün ${e.day} dersiyle`
  return (
    <button
      onClick={onClick}
      className={cx(
        'flex w-full items-center gap-3 pl-3 pr-3.5 text-left active:bg-mist dark:active:bg-white/5',
        fixed ? 'h-[60px]' : 'max-h-[64px] min-h-[46px] flex-1 short:min-h-[40px]',
        !first && 'border-t-[1.5px] border-[#eef0f4] dark:border-white/5',
      )}
    >
      <span
        className={cx(
          'grid h-[32px] w-[32px] shrink-0 place-items-center rounded-full text-[14px] font-black',
          e.state === 'heard' ? 'bg-cobalt text-white'
            : e.state === 'new' ? 'bg-tangerine text-white'
              : e.state === 'open' ? 'text-cobalt shadow-[inset_0_0_0_1.5px_var(--color-sky-line)] dark:text-delft-300'
                : 'bg-[#f3f5f9] text-slate-400 dark:bg-white/5',
        )}
      >
        {e.state === 'heard' ? <Check size={16} strokeWidth={3.2} /> : e.n}
      </span>
      <span className="min-w-0 flex-1">
        <span className={cx('block truncate text-[16px] font-black leading-tight', e.state === 'soon' && 'text-slate-500 dark:text-slate-400')}>{e.title}</span>
        <span className="block truncate text-[13px] font-bold text-muted">{meta}</span>
      </span>
      {e.state === 'heard' && <span className="text-[12px] font-black text-slate-500">Dinlendi</span>}
      {e.state === 'new' && <span className="text-[12px] font-black text-tangerine-ink dark:text-orange-300">Yeni</span>}
      <ChevronRight size={16} strokeWidth={2.8} className="shrink-0 text-slate-400" />
    </button>
  )
}

function EpisodeDetail({ e }: { e: Ep }) {
  const heard = useStore((s) => !!s.podcastsHeard[e.lesson])
  const lesson = lessons.find((l) => l.id === e.lesson)
  const examples = (lesson?.blocks ?? []).flatMap((b) => (b.t === 'ex' ? [b] : [])).slice(0, 3)
  const toggle = () =>
    setState((s) => {
      if (s.podcastsHeard[e.lesson]) delete s.podcastsHeard[e.lesson]
      else s.podcastsHeard[e.lesson] = Date.now()
    })

  return (
    <div>
      <div className="flex items-center gap-3.5">
        <Art name="dinleme" alt="" className="h-[92px] w-[92px] shrink-0 rounded-2xl bg-mist dark:bg-white/10" />
        <div className="min-w-0">
          <p className="text-[13px] font-black tracking-[0.04em] text-tangerine-ink dark:text-orange-300">
            BÖLÜM {e.n}{e.minutes ? ` · ${e.minutes} DK` : ''}
          </p>
          <h2 className="mt-1 text-[22px] font-black leading-tight">{e.title}</h2>
          <p className="mt-0.5 text-[13px] font-bold text-muted">Gün {e.day} dersiyle birlikte</p>
        </div>
      </div>

      <p className="mt-4 text-[15px] font-semibold leading-relaxed text-ink/85 dark:text-slate-200">{e.summary}</p>

      {examples.length > 0 && (
        <>
          <p className="mt-5 px-1 text-[13px] font-black tracking-[0.04em] text-muted">BU BÖLÜMDEKİ ÖRNEKLER</p>
          <div className="box mt-2 overflow-hidden">
            {examples.map((x, i) => (
              <div key={x.nl} className={cx('flex items-center gap-3 px-3 py-2.5', i > 0 && 'border-t-[1.5px] border-[#eef0f4] dark:border-white/5')}>
                <AudioButton text={x.nl} opts={{ kind: 'sentence' }} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block text-[17px] font-black">{x.nl}</span>
                  <span className="block text-[14px] font-bold text-muted">{x.tr}</span>
                </span>
              </div>
            ))}
          </div>
        </>
      )}

      {e.audio && (
        <div className="mt-6">
          <p className="px-1 text-[13px] font-black tracking-[0.04em] text-muted">BURADA DİNLE · TEST</p>
          <audio controls preload="metadata" src={`${import.meta.env.BASE_URL}${e.audio}`} className="mt-2 w-full" />
        </div>
      )}
      {e.url ? (
        <a
          href={e.url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-6 flex h-14 w-full items-center justify-center gap-2.5 rounded-full bg-cobalt text-[18px] font-black text-white shadow-[0_4px_0_var(--color-cobalt-dark)] transition-all duration-100 active:translate-y-[3px] active:shadow-none"
        >
          Spotify'da dinle <ArrowUpRight size={19} strokeWidth={2.8} />
        </a>
      ) : (
        <div className="mt-4 flex h-14 w-full items-center justify-center rounded-full bg-[#f3f5f9] text-[17px] font-black text-slate-500 dark:bg-white/5">
          Yakında Spotify'da
        </div>
      )}
      {(e.url || e.audio) && <><button
        onClick={toggle}
        className={cx(
          'tap mt-3 flex h-[50px] w-full items-center justify-center gap-2 rounded-full text-[16px] font-black',
          heard ? 'bg-mist text-cobalt dark:bg-white/10 dark:text-delft-300' : 'text-ink shadow-[inset_0_0_0_1.5px_#d5dae3] dark:text-slate-100 dark:shadow-[inset_0_0_0_1.5px_rgb(255_255_255/0.15)]',
        )}
      >
        <Check size={18} strokeWidth={3} /> {heard ? 'Dinlendi' : 'Dinledim'}
      </button>
      {e.url && <p className="mt-2.5 text-center text-[13px] font-bold text-muted">Spotify uygulaması açılır · ücretsiz hesapla dinlenir</p>}</>}
    </div>
  )
}
