import { useEffect, useMemo, useRef, useState } from 'react'
import { Emoji } from '../components/Emoji'
import { ChevronLeft, ChevronRight, Search, Star, X } from 'lucide-react'
import { catInfo, sentences, words, withArt, type Item, type Pos, type Sentence, type SentenceCat, type Word } from '../data'
import { AudioButton, PageHeader, cx } from '../components/ui'
import { navigate } from '../lib/router'
import { isMastered } from '../lib/srs'
import { useStore, type CardState } from '../lib/store'
import { normalize } from '../lib/text'

type Tab = 'words' | 'sentences' | 'fav'
type PosGroup = 'all' | 'n' | 'v' | 'adj' | 'int' | 'other'
type Status = 'all' | 'new' | 'learning' | 'solid'

const posGroups: [PosGroup, string][] = [['all', 'Hepsi'], ['n', 'İsimler'], ['v', 'Fiiller'], ['adj', 'Sıfatlar'], ['int', 'Kalıplar'], ['other', 'Diğer']]
const inGroup = (p: Pos, g: PosGroup) => g === 'all' || (g === 'other' ? !['n', 'v', 'adj', 'int'].includes(p) : p === g)
const statusOf = (c: CardState | undefined): Exclude<Status, 'all'> => (!c ? 'new' : isMastered(c) ? 'solid' : 'learning')
const letterOf = (w: Word) => {
  const ch = normalize(w.nl).charAt(0).toUpperCase()
  return /[A-Z]/.test(ch) ? ch : '#'
}
const sortedWords = [...words].sort((a, b) => a.nl.localeCompare(b.nl, 'nl', { sensitivity: 'base' }))
const cats = Object.keys(catInfo) as SentenceCat[]

// Ayrıntıya gidip dönünce seçimler kaybolmasın
const memo: { tab: Tab; pos: PosGroup; status: Status; cat: SentenceCat | null } = { tab: 'words', pos: 'all', status: 'all', cat: null }

export default function Dictionary() {
  const [q, setQ] = useState('')
  const [tab, setTabS] = useState<Tab>(memo.tab)
  const [pos, setPosS] = useState<PosGroup>(memo.pos)
  const [status, setStatusS] = useState<Status>(memo.status)
  const [cat, setCatS] = useState<SentenceCat | null>(memo.cat)
  const setTab = (v: Tab) => { memo.tab = v; setTabS(v) }
  const setPos = (v: PosGroup) => { memo.pos = v; setPosS(v) }
  const setStatus = (v: Status) => { memo.status = v; setStatusS(v) }
  const setCat = (v: SentenceCat | null) => { memo.cat = v; setCatS(v); window.scrollTo({ top: 0 }) }

  const cards = useStore((s) => s.cards)
  const favs = useStore((s) => s.favorites)
  const nq = normalize(q)
  const match = (x: Item) => !nq || normalize(x.nl).includes(nq) || normalize(x.tr).includes(nq)

  // Kelimeler: filtrele → harflere göre grupla
  const wordSections = useMemo(() => {
    const list = sortedWords.filter((w) => inGroup(w.pos, pos) && (status === 'all' || statusOf(cards[w.id]) === status) && match(w))
    const map = new Map<string, Word[]>()
    for (const w of list) {
      const k = letterOf(w)
      if (!map.has(k)) map.set(k, [])
      map.get(k)!.push(w)
    }
    return { total: list.length, groups: [...map.entries()] }
  }, [pos, status, nq, cards]) // eslint-disable-line react-hooks/exhaustive-deps

  const posCount = (g: PosGroup) => words.filter((w) => inGroup(w.pos, g)).length
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({})
  const stickyRef = useRef<HTMLDivElement>(null)
  const stripRef = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState<string | null>(null)
  const jump = (k: string) => sectionRefs.current[k]?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  // Kaydırırken şu anki harfi bul ve şeritte görünür tut
  useEffect(() => {
    if (tab !== 'words') return
    let raf = 0
    const onScroll = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const limit = (stickyRef.current?.getBoundingClientRect().bottom ?? 0) + 24
        let cur: string | null = null
        for (const [k] of wordSections.groups) {
          const el = sectionRefs.current[k]
          if (el && el.getBoundingClientRect().top <= limit) cur = k
        }
        setActive(cur)
      })
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => { window.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf) }
  }, [tab, wordSections])
  useEffect(() => {
    if (!active) return
    // Sadece şeridi yatay kaydır (sayfanın kaydırmasını bölmesin)
    const strip = stripRef.current
    const btn = strip?.querySelector<HTMLElement>(`[data-k="${active}"]`)
    if (strip && btn) strip.scrollTo({ left: btn.offsetLeft - strip.clientWidth / 2 + btn.offsetWidth / 2, behavior: 'smooth' })
  }, [active])

  // Cümleler
  const sentList = sentences.filter((x) => (!cat || x.cat === cat) && match(x))
  const favList = [...words, ...sentences].filter((x) => favs[x.id] && match(x))

  return (
    <div className="animate-fade">
      <PageHeader eyebrow={`${words.length} kelime · ${sentences.length} cümle`} title="Sözlük" />

      <div ref={stickyRef} className="sticky top-0 z-10 -mx-5 mt-3 bg-cream/[0.97] px-5 pb-3 pt-2 dark:bg-night/[0.97]" style={{ paddingTop: 'max(env(safe-area-inset-top), 0.5rem)' }}>
        <div className="relative">
          <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-delft-500" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={tab === 'sentences' ? 'Ara: goedemorgen, günaydın…' : 'Ara: koffie, kahve…'}
            className="h-14 w-full rounded-[20px] bg-white pl-12 pr-11 text-[16px] shadow-[0_14px_30px_-18px_rgba(33,76,169,0.55)] outline-none ring-1 ring-delft-900/[0.06] placeholder:text-slate-400 focus:ring-2 focus:ring-delft-500 dark:bg-night-2 dark:ring-white/10"
          />
          {q && (
            <button aria-label="Aramayı temizle" onClick={() => setQ('')} className="tap absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-slate-400 hover:bg-slate-900/5">
              <X size={18} />
            </button>
          )}
        </div>

        {/* Sekmeler */}
        <div className="mt-3 grid grid-cols-3 gap-1 rounded-2xl bg-slate-900/[0.05] p-1 dark:bg-white/5">
          {([['words', 'Kelimeler'], ['sentences', 'Cümleler'], ['fav', 'Favoriler']] as const).map(([k, l]) => (
            <button
              key={k}
              onClick={() => setTab(k)}
              className={cx('tap rounded-xl py-2 text-[14px] font-bold transition', tab === k ? 'bg-white text-delft-700 shadow-sm dark:bg-night-3 dark:text-delft-200' : 'text-slate-500')}
            >
              {l}
            </button>
          ))}
        </div>

        {/* Kelimeler: harf şeridi */}
        {tab === 'words' && wordSections.groups.length > 1 && (
          <div ref={stripRef} className="scrollbar-none -mx-5 mt-3 flex gap-1 overflow-x-auto px-5">
            {wordSections.groups.map(([k]) => (
              <button
                key={k}
                data-k={k}
                onClick={() => jump(k)}
                className={cx(
                  'tap font-display grid h-9 min-w-9 shrink-0 place-items-center rounded-xl text-[17px] font-semibold transition-colors',
                  active === k ? 'bg-gradient-to-b from-delft-500 to-delft-700 text-white shadow-[0_6px_14px_-6px_rgba(42,75,209,0.8)]' : 'bg-white text-delft-700 ring-1 ring-slate-900/[0.07] dark:bg-night-2 dark:text-delft-200 dark:ring-white/10',
                )}
              >
                {k}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ---------------- KELİMELER ---------------- */}
      {tab === 'words' && (
        <>
          {/* Tek satır filtre: kelime türü | öğrenme durumu */}
          <div className="scrollbar-none -mx-5 flex items-center gap-2 overflow-x-auto px-5 pb-1">
            {posGroups.map(([g, l]) => (
              <Chip key={g} active={pos === g} onClick={() => setPos(g)}>
                {l}{g !== 'all' && <span className={cx('ml-1 text-[12px]', pos === g ? 'text-white/75' : 'text-slate-400')}>{posCount(g)}</span>}
              </Chip>
            ))}
            <span className="mx-1 h-6 w-px shrink-0 bg-slate-900/10 dark:bg-white/15" />
            {([['new', 'Yeni', 'bg-slate-300 dark:bg-white/30'], ['learning', 'Öğreniliyor', 'bg-amber-400'], ['solid', 'Sağlam', 'bg-emerald-500']] as const).map(([k, l, dot]) => (
              <Chip key={k} active={status === k} onClick={() => setStatus(status === k ? 'all' : k)}>
                <span className={cx('mr-1.5 inline-block h-2.5 w-2.5 rounded-full align-[1px]', dot, status === k && 'ring-2 ring-white/80')} />
                {l}
              </Chip>
            ))}
          </div>
          <p className="mt-3 px-1 text-[13px] font-semibold text-slate-500">{wordSections.total} kelime{status !== 'all' || pos !== 'all' ? ' · filtreli' : ''}</p>

          {wordSections.total === 0 && <Empty text="Bu filtrelerle kelime bulunamadı." />}

          {wordSections.groups.map(([k, list]) => (
            <section
              key={k}
              ref={(el) => { sectionRefs.current[k] = el }}
              className="mt-4 scroll-mt-48"
              // Ekran dışındaki harf bölümleri çizilmez (500 satır zayıf telefonda yavaşlatıyordu)
              style={{ contentVisibility: 'auto', containIntrinsicSize: `auto ${list.length * 73 + 40}px` }}
            >
              <div className="mb-2 flex items-baseline gap-2 px-1">
                <span className="font-display text-[26px] font-semibold leading-none text-delft-700 dark:text-delft-300">{k}</span>
                <span className="text-[13px] font-semibold text-slate-400">{list.length}</span>
              </div>
              <div className="card divide-y divide-slate-900/5 overflow-hidden dark:divide-white/5">
                {list.map((w) => <Row key={w.id} it={w} c={cards[w.id]} fav={!!favs[w.id]} />)}
              </div>
            </section>
          ))}
        </>
      )}

      {/* ---------------- CÜMLELER ---------------- */}
      {tab === 'sentences' && !cat && !nq && (
        <div className="mt-1 grid grid-cols-2 gap-3">
          {cats.map((c) => {
            const all = sentences.filter((x) => x.cat === c)
            const learned = all.filter((x) => cards[x.id]).length
            return (
              <button key={c} onClick={() => setCat(c)} className="tap card flex flex-col items-start p-4 text-left">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-delft-50 to-delft-100 text-[26px] ring-1 ring-delft-200/60 dark:from-white/10 dark:to-white/5 dark:ring-white/10"><Emoji e={catInfo[c].emoji} /></span>
                <p className="mt-3 text-[15px] font-bold leading-snug">{catInfo[c].label}</p>
                <p className="mt-0.5 text-[13px] text-slate-500">{learned} / {all.length} öğrenildi</p>
                <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-900/[0.07] dark:bg-white/10">
                  <div className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-600" style={{ width: `${(learned / all.length) * 100}%` }} />
                </div>
              </button>
            )
          })}
        </div>
      )}

      {tab === 'sentences' && cat && (
        <div className="mt-1">
          <button onClick={() => setCat(null)} className="tap -ml-1 flex items-center gap-1 rounded-full px-2 py-1 text-[14px] font-bold text-delft-600 dark:text-delft-300">
            <ChevronLeft size={18} /> Tüm konular
          </button>
          <div className="mt-2 flex items-center gap-3 px-1">
            <span className="text-[30px]"><Emoji e={catInfo[cat].emoji} /></span>
            <div>
              <h2 className="font-display text-[26px] font-semibold leading-tight">{catInfo[cat].label}</h2>
              <p className="text-[13px] text-slate-500">{sentList.length} cümle</p>
            </div>
          </div>
          {sentList.length === 0 ? <Empty text="Bu konuda aramana uyan cümle yok." /> : (
            <div className="card mt-4 divide-y divide-slate-900/5 overflow-hidden dark:divide-white/5">
              {sentList.map((x) => <Row key={x.id} it={x} c={cards[x.id]} fav={!!favs[x.id]} />)}
            </div>
          )}
        </div>
      )}

      {tab === 'sentences' && !cat && nq && (
        sentList.length === 0 ? <Empty text="Cümle bulunamadı." /> : (
          cats.map((c) => {
            const list = sentList.filter((x) => x.cat === c)
            if (!list.length) return null
            return (
              <section key={c} className="mt-5">
                <p className="mb-2 px-1 text-[13px] font-bold uppercase tracking-[0.12em] text-slate-500"><Emoji e={catInfo[c].emoji} /> {catInfo[c].label}</p>
                <div className="card divide-y divide-slate-900/5 overflow-hidden dark:divide-white/5">
                  {list.map((x) => <Row key={x.id} it={x} c={cards[x.id]} fav={!!favs[x.id]} />)}
                </div>
              </section>
            )
          })
        )
      )}

      {/* ---------------- FAVORİLER ---------------- */}
      {tab === 'fav' && (
        favList.length === 0 ? (
          <Empty text={nq ? 'Favorilerde sonuç yok.' : 'Henüz favori yok. Bir kelimeye dokunup sağ üstteki ⭐ ile ekleyebilirsin.'} />
        ) : (
          <div className="card mt-1 divide-y divide-slate-900/5 overflow-hidden dark:divide-white/5">
            {favList.map((x) => <Row key={x.id} it={x} c={cards[x.id]} fav />)}
          </div>
        )
      )}
    </div>
  )
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={cx(
        'tap shrink-0 whitespace-nowrap rounded-full px-3.5 py-2 text-[14px] font-bold',
        active ? 'bg-gradient-to-b from-[#2b59c3] to-delft-800 text-white shadow-[0_8px_16px_-8px_rgba(28,61,136,0.9)]' : 'bg-white text-slate-600 shadow-[0_6px_14px_-10px_rgba(33,76,169,0.4)] ring-1 ring-delft-900/[0.06] dark:bg-night-2 dark:text-slate-300 dark:ring-white/10',
      )}
    >
      {children}
    </button>
  )
}

function Row({ it, c, fav }: { it: Word | Sentence; c: CardState | undefined; fav: boolean }) {
  const st = statusOf(c)
  return (
    <div role="button" tabIndex={0} onClick={() => navigate({ name: 'item', id: it.id })} className="flex cursor-pointer items-center gap-3 px-4 py-3.5 active:bg-slate-900/5 dark:active:bg-white/5">
      {it.kind === 'word' && (
        <span className="relative grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-delft-50 text-[22px] dark:bg-white/5">
          <Emoji e={it.emoji} />
          {st !== 'new' && (
            <span
              className={cx('absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full ring-2 ring-white dark:ring-night-2', st === 'solid' ? 'bg-emerald-500' : 'bg-amber-400')}
              title={st === 'solid' ? 'Sağlam' : 'Öğreniliyor'}
            />
          )}
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p className={cx(it.kind === 'word' ? 'font-display truncate text-[19px] font-semibold leading-tight' : 'text-[16px] font-semibold leading-snug')}>{it.kind === 'word' ? withArt(it) : it.nl}</p>
        <p className={cx('text-[14px] text-slate-500 dark:text-slate-400', it.kind === 'word' ? 'mt-0.5 truncate' : 'mt-0.5 leading-snug')}>{it.tr}</p>
      </div>
      {fav && <Star size={16} className="shrink-0 fill-amber-400 text-amber-400" />}
      {it.kind === 'sentence' && st !== 'new' && (
        <span className={cx('h-2.5 w-2.5 shrink-0 rounded-full', st === 'solid' ? 'bg-emerald-500' : 'bg-amber-400')} title={st === 'solid' ? 'Sağlam' : 'Öğreniliyor'} />
      )}
      <AudioButton text={it.nl} opts={{ kind: it.kind }} size="sm" />
      {it.kind === 'word' && <ChevronRight size={16} className="-ml-1 shrink-0 text-slate-300 dark:text-slate-600" />}
    </div>
  )
}

function Empty({ text }: { text: string }) {
  return <p className="mt-10 px-6 text-center text-slate-500">{text}</p>
}
