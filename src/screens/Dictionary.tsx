import { useMemo, useState } from 'react'
import { Search, Star } from 'lucide-react'
import { catInfo, sentences, words, withArt, type Item, type SentenceCat } from '../data'
import { AudioButton, PageHeader, cx } from '../components/ui'
import { navigate } from '../lib/router'
import { isMastered } from '../lib/srs'
import { useStore } from '../lib/store'
import { normalize } from '../lib/text'

type Tab = 'words' | 'sentences' | 'fav'

export default function Dictionary() {
  const [q, setQ] = useState('')
  const [tab, setTab] = useState<Tab>('words')
  const cards = useStore((s) => s.cards)
  const favs = useStore((s) => s.favorites)
  const list = useMemo(() => {
    const base: Item[] = tab === 'words' ? words : tab === 'sentences' ? sentences : [...words, ...sentences].filter((x) => favs[x.id])
    const nq = normalize(q)
    if (!nq) return base
    return base.filter((x) => normalize(x.nl).includes(nq) || normalize(x.tr).includes(nq))
  }, [q, tab, favs])

  return (
    <div className="animate-fade">
      <PageHeader eyebrow={`${words.length + sentences.length} öğe`} title="Sözlük" />
      <div className="sticky top-0 z-10 -mx-5 mt-3 bg-cream/90 px-5 pb-3 pt-2 backdrop-blur-xl dark:bg-night/90">
        <div className="relative">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Hollandaca ya da Türkçe ara…"
            className="h-12 w-full rounded-2xl bg-white pl-11 pr-4 shadow-[0_8px_24px_-16px_rgba(29,45,104,0.4)] outline-none ring-1 ring-slate-900/[0.07] focus:ring-2 focus:ring-delft-500 dark:bg-night-2 dark:ring-white/10"
          />
        </div>
        <div className="mt-3 flex gap-2">
          {([['words', `Kelimeler (${words.length})`], ['sentences', `Cümleler (${sentences.length})`], ['fav', 'Favoriler']] as const).map(([k, l]) => (
            <button key={k} onClick={() => setTab(k)} className={cx('tap whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] font-semibold', tab === k ? 'bg-gradient-to-b from-delft-500 to-delft-700 text-white shadow-[0_6px_14px_-6px_rgba(42,75,209,0.8)]' : 'bg-white text-slate-600 ring-1 ring-slate-900/[0.07] dark:bg-night-2 dark:text-slate-300 dark:ring-white/10')}>
              {l}
            </button>
          ))}
        </div>
      </div>

      {list.length === 0 && <p className="mt-10 text-center text-slate-500">{tab === 'fav' ? 'Henüz favori yok. Bir kelimeye dokunup ⭐ ekleyebilirsin.' : 'Sonuç bulunamadı.'}</p>}

      <div className="card mt-1 divide-y divide-slate-900/5 dark:divide-white/5">
        {list.map((it, i) => {
          const c = cards[it.id]
          const prevCat = i > 0 && list[i - 1].kind === 'sentence' ? (list[i - 1] as { cat: SentenceCat }).cat : null
          return (
            <div key={it.id}>
              {it.kind === 'sentence' && it.cat !== prevCat && tab === 'sentences' && !q && (
                <p className="bg-slate-900/[0.02] px-4 py-2 text-[12px] font-semibold uppercase tracking-wider text-slate-500 dark:bg-white/[0.02]">{catInfo[it.cat].emoji} {catInfo[it.cat].label}</p>
              )}
              <div role="button" tabIndex={0} onClick={() => navigate({ name: 'item', id: it.id })} className="flex cursor-pointer items-center gap-3 px-4 py-3 active:bg-slate-900/5 dark:active:bg-white/5">
                {it.kind === 'word' && <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-delft-50 text-xl dark:bg-white/5">{it.emoji}</span>}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{it.kind === 'word' ? withArt(it) : it.nl}</p>
                  <p className="truncate text-[14px] text-slate-500 dark:text-slate-400">{it.tr}</p>
                </div>
                {favs[it.id] && <Star size={15} className="shrink-0 fill-amber-400 text-amber-400" />}
                <span className={cx('h-2.5 w-2.5 shrink-0 rounded-full', !c ? 'bg-slate-200 dark:bg-white/10' : isMastered(c) ? 'bg-emerald-500' : 'bg-amber-400')} title={!c ? 'Yeni' : isMastered(c) ? 'Sağlam' : 'Öğreniliyor'} />
                <AudioButton text={it.nl} opts={{ kind: it.kind }} size="sm" />
              </div>
            </div>
          )
        })}
      </div>
      <p className="mt-3 flex items-center justify-center gap-4 text-[12px] text-slate-500">
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-slate-300" />yeni</span>
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-amber-400" />öğreniliyor</span>
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-emerald-500" />sağlam (21+ gün)</span>
      </p>
    </div>
  )
}
