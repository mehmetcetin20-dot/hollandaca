import { useMemo, useState } from 'react'
import { ChevronRight, Search, Star, X } from 'lucide-react'
import { catInfo, sentences, words, withArt, type Item, type Pos, type Sentence, type SentenceCat, type Word } from '../data'
import { Art, AudioButton, BackButton, BlueHeader, cx } from '../components/ui'
import { navigate, type Route } from '../lib/router'
import { isMastered } from '../lib/srs'
import { useStore, type CardState } from '../lib/store'
import { normalize } from '../lib/text'

type Tab = 'words' | 'sentences' | 'fav'
type PosGroup = 'n' | 'v' | 'adj' | 'int' | 'other'
type Status = 'new' | 'learning' | 'solid'

const posGroups: [PosGroup, string][] = [['n', 'İsimler'], ['v', 'Fiiller'], ['adj', 'Sıfatlar'], ['int', 'Kalıplar'], ['other', 'Diğer']]
const inGroup = (p: Pos, g: PosGroup) => (g === 'other' ? !['n', 'v', 'adj', 'int'].includes(p) : p === g)
const statusOf = (c: CardState | undefined): Status => (!c ? 'new' : isMastered(c) ? 'solid' : 'learning')
const statusLabel: Record<Status, string> = { new: 'Yeni', learning: 'Öğreniyorum', solid: 'Sağlam' }
const letterOf = (w: Word) => {
  const ch = normalize(w.nl).charAt(0).toUpperCase()
  return /[A-Z]/.test(ch) ? ch : '#'
}
const sortedWords = [...words].sort((a, b) => a.nl.localeCompare(b.nl, 'nl', { sensitivity: 'base' }))
const letters = (() => {
  const m = new Map<string, number>()
  for (const w of sortedWords) m.set(letterOf(w), (m.get(letterOf(w)) ?? 0) + 1)
  return [...m.entries()]
})()
const cats = Object.keys(catInfo) as SentenceCat[]

// Listeden dönünce seçili sekme kaybolmasın
const memo: { tab: Tab } = { tab: 'words' }

/** Sözlük giriş ekranı: ara ya da bir kapıdan gir (kaydırmasız) */
export default function Dictionary() {
  const [q, setQ] = useState('')
  const [tab, setTabS] = useState<Tab>(memo.tab)
  const setTab = (v: Tab) => { memo.tab = v; setTabS(v) }
  const cards = useStore((s) => s.cards)
  const favs = useStore((s) => s.favorites)
  const nq = normalize(q)

  const counts = useMemo(() => {
    const c: Record<Status, number> = { new: 0, learning: 0, solid: 0 }
    for (const w of words) c[statusOf(cards[w.id])]++
    return c
  }, [cards])

  const results = useMemo(() => {
    if (!nq) return []
    const m = (x: Item) => normalize(x.nl).includes(nq) || normalize(x.tr).includes(nq)
    return [...sortedWords.filter(m), ...sentences.filter(m)].slice(0, 80)
  }, [nq])
  const favList = [...words, ...sentences].filter((x) => favs[x.id])

  return (
    <div className="animate-fade flex flex-1 flex-col">
      <BlueHeader title="Sözlük" sub={`${words.length} kelime · ${sentences.length} cümle`} className="pb-12" />

      {/* Arama */}
      <label className="card relative z-10 -mt-7 flex h-[54px] items-center gap-2.5 rounded-full px-[18px]">
        <Search size={20} strokeWidth={2.8} className="shrink-0 text-cobalt dark:text-delft-300" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={tab === 'sentences' ? 'Ara: goedemorgen, günaydın…' : 'Ara: koffie, kahve…'}
          className="min-w-0 flex-1 bg-transparent text-[16px] font-bold outline-none placeholder:text-slate-400"
        />
        {q && (
          <button aria-label="Aramayı temizle" onClick={() => setQ('')} className="tap -mr-2 grid h-8 w-8 place-items-center rounded-full text-slate-400">
            <X size={18} strokeWidth={2.6} />
          </button>
        )}
      </label>

      {nq ? (
        <div className="mt-4">
          <p className="mb-2 px-1 text-[14px] font-black text-muted">{results.length ? `${results.length} sonuç` : 'Sonuç bulunamadı'}</p>
          {results.length > 0 && <ItemList items={results} />}
        </div>
      ) : (
        <>
          {/* Sekmeler */}
          <div className="mt-4 flex gap-1 rounded-2xl bg-[#ebedf1] p-1 dark:bg-white/5">
            {([['words', 'Kelimeler'], ['sentences', 'Cümleler'], ['fav', 'Favoriler']] as const).map(([k, l]) => (
              <button
                key={k}
                onClick={() => setTab(k)}
                className={cx('h-[38px] flex-1 rounded-xl text-[14px] font-black', tab === k ? 'bg-white text-cobalt shadow-[0_0_0_1.5px_var(--color-line)] dark:bg-night-3 dark:text-delft-200 dark:shadow-none' : 'text-muted')}
              >
                {l}
              </button>
            ))}
          </div>

          {tab === 'words' && (
            <div className="mt-4 flex flex-1 flex-col">
              <Label>Durumuna göre</Label>
              <div className="grid grid-cols-3 gap-2.5">
                {(['new', 'learning', 'solid'] as const).map((k) => (
                  <button key={k} onClick={() => navigate({ name: 'wordlist', status: k })} className="tap card rounded-[18px] p-3 text-left">
                    <span className={cx('block text-[22px] font-black leading-none', k === 'learning' ? 'text-tangerine-ink dark:text-orange-300' : k === 'solid' ? 'text-cobalt dark:text-delft-300' : '')}>{counts[k]}</span>
                    <span className="mt-1 block text-[13px] font-extrabold text-muted">{statusLabel[k]}</span>
                  </button>
                ))}
              </div>

              <Label className="mt-[18px]">Türüne göre</Label>
              <div className="grid grid-cols-5 gap-1.5">
                {posGroups.map(([g, l]) => (
                  <button key={g} onClick={() => navigate({ name: 'wordlist', pos: g })} className="tap box h-9 rounded-full px-1 text-[13px] font-extrabold">
                    {l}
                  </button>
                ))}
              </div>

              <Label className="mt-[18px]">Harfe göre</Label>
              <div
                className="grid flex-1 grid-cols-7 gap-1.5"
                style={{ gridTemplateRows: `repeat(${Math.ceil(letters.length / 7)}, minmax(46px, 1fr))`, maxHeight: Math.ceil(letters.length / 7) * 64 }}
              >
                {letters.map(([k, n]) => (
                  <button key={k} onClick={() => navigate({ name: 'wordlist', letter: k })} className="tap box flex flex-col items-center justify-center rounded-xl">
                    <span className="text-[18px] font-black leading-none">{k}</span>
                    <span className="mt-0.5 text-[11px] font-extrabold text-muted">{n}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {tab === 'sentences' && (
            <div className="mt-4 flex flex-1 flex-col">
              <Label>Konular</Label>
              <div className="grid flex-1 grid-cols-2 gap-3" style={{ gridTemplateRows: `repeat(${Math.ceil(cats.length / 2)}, minmax(54px, 1fr))`, maxHeight: Math.ceil(cats.length / 2) * 76 }}>
                {cats.map((c) => {
                  const all = sentences.filter((x) => x.cat === c)
                  const learned = all.filter((x) => cards[x.id]).length
                  return (
                    <button key={c} onClick={() => navigate({ name: 'wordlist', cat: c })} className="tap card flex items-center justify-between gap-2 rounded-2xl pl-3.5 pr-2.5 text-left">
                      <span className="min-w-0">
                        <span className="block truncate text-[14px] font-black">{catInfo[c].label}</span>
                        <span className="block text-[12px] font-bold text-muted">{learned} / {all.length}</span>
                      </span>
                      <ChevronRight size={16} strokeWidth={3} className="shrink-0 text-cobalt dark:text-delft-300" />
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {tab === 'fav' && (
            favList.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
                <Art name="lale" alt="Vazoda lale" className="h-40 w-auto short:h-28" />
                <p className="mt-3 text-[18px] font-black">Henüz favorin yok</p>
                <p className="mt-1 text-[15px] font-bold text-muted">Bir kelimede yıldıza dokun, burada toplansın.</p>
              </div>
            ) : (
              <div className="mt-4"><ItemList items={favList} /></div>
            )
          )}
        </>
      )}
    </div>
  )
}

function Label({ children, className }: { children: React.ReactNode; className?: string }) {
  return <p className={cx('mb-2 ml-0.5 text-[14px] font-black', className)}>{children}</p>
}

/** Bir kapıdan girilen liste: harf, tür, durum ya da konu */
export function WordList({ route }: { route: Extract<Route, { name: 'wordlist' }> }) {
  const cards = useStore((s) => s.cards)
  const favs = useStore((s) => s.favorites)
  const [letter, setLetter] = useState(route.letter)

  let title = ''
  let items: Item[] = []
  if (letter) {
    title = `${letter} ile başlayanlar`
    items = sortedWords.filter((w) => letterOf(w) === letter)
  } else if (route.pos) {
    title = posGroups.find(([g]) => g === route.pos)?.[1] ?? 'Kelimeler'
    items = sortedWords.filter((w) => inGroup(w.pos, route.pos as PosGroup))
  } else if (route.status) {
    const st = route.status as Status
    title = st === 'new' ? 'Yeni kelimeler' : st === 'learning' ? 'Öğrendiğin kelimeler' : 'Sağlam kelimeler'
    items = sortedWords.filter((w) => statusOf(cards[w.id]) === st)
  } else if (route.cat) {
    const c = route.cat as SentenceCat
    title = catInfo[c]?.label ?? 'Cümleler'
    items = sentences.filter((x) => x.cat === c)
  } else if (route.fav) {
    title = 'Favoriler'
    items = [...words, ...sentences].filter((x) => favs[x.id])
  }
  const noun = items[0]?.kind === 'sentence' ? 'cümle' : 'kelime'

  return (
    <div className="animate-fade">
      <div className="pt-safe sticky top-0 z-10 -mx-4 bg-white/[0.97] px-4 pb-2 dark:bg-night/[0.97]">
        <div className="flex items-center gap-3 pt-2">
          <BackButton />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[24px] font-black leading-tight">{title}</p>
            <p className="text-[14px] font-bold text-muted">{items.length} {noun}</p>
          </div>
        </div>
        {letter && (
          <div className="scrollbar-none -mx-4 mt-3 flex gap-1.5 overflow-x-auto px-4 pb-1">
            {letters.map(([k]) => (
              <button
                key={k}
                onClick={() => { setLetter(k); window.scrollTo({ top: 0 }) }}
                className={cx('grid h-10 w-10 shrink-0 place-items-center rounded-xl text-[17px] font-black', k === letter ? 'bg-cobalt text-white' : 'box')}
              >
                {k}
              </button>
            ))}
          </div>
        )}
      </div>
      {items.length === 0 ? (
        <p className="mt-12 px-6 text-center font-bold text-muted">Burada henüz bir şey yok.</p>
      ) : (
        <div className="mt-2"><ItemList items={items} /></div>
      )}
    </div>
  )
}

function ItemList({ items }: { items: Item[] }) {
  const cards = useStore((s) => s.cards)
  const favs = useStore((s) => s.favorites)
  return (
    <div className="divide-y-[1.5px] divide-[#e8eaef] dark:divide-white/[0.07]">
      {items.map((it) => <Row key={it.id} it={it} c={cards[it.id]} fav={!!favs[it.id]} />)}
    </div>
  )
}

function Row({ it, c, fav }: { it: Word | Sentence; c: CardState | undefined; fav: boolean }) {
  const st = statusOf(c)
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => navigate({ name: 'item', id: it.id })}
      className="flex min-h-14 cursor-pointer items-center gap-3 px-1 py-2.5 active:bg-mist dark:active:bg-white/5"
      style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 60px' }}
    >
      <div className="min-w-0 flex-1">
        <p className={cx('font-black', it.kind === 'word' ? 'truncate text-[17px]' : 'text-[16px] leading-snug')}>
          {it.kind === 'word' ? withArt(it) : it.nl}
        </p>
        <p className={cx('text-[14px] font-bold text-muted', it.kind === 'word' ? 'truncate' : 'leading-snug')}>{it.tr}</p>
      </div>
      {fav && <Star size={16} className="shrink-0 fill-tangerine text-tangerine" />}
      {st !== 'new' && (
        <span className={cx('h-2.5 w-2.5 shrink-0 rounded-full', st === 'solid' ? 'bg-cobalt' : 'bg-tangerine')} title={statusLabel[st]} />
      )}
      <AudioButton text={it.nl} opts={{ kind: it.kind }} size="sm" />
    </div>
  )
}
