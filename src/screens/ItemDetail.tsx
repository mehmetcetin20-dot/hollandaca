import { useState } from 'react'
import { Mic, Star } from 'lucide-react'
import { getItem } from '../data'
import { NoteEditor, SentenceCard, SpeakPanel, WordCard } from '../components/Exercises'
import { Button, TopBar, cx } from '../components/ui'
import { setState, useStore } from '../lib/store'

export default function ItemDetail({ id }: { id: string }) {
  const it = getItem(id)
  const fav = useStore((s) => !!s.favorites[id])
  const card = useStore((s) => s.cards[id])
  const [speak, setSpeak] = useState(false)
  const due = card ? new Date(card.fsrs.due) : null
  const days = due ? Math.round((due.getTime() - Date.now()) / 86400000) : null
  return (
    <div className="mx-auto min-h-dvh max-w-xl">
      <TopBar
        title={it.kind === 'word' ? 'Kelime' : 'Cümle'}
        right={
          <button aria-label="Favori" onClick={() => setState((s) => { if (s.favorites[id]) delete s.favorites[id]; else s.favorites[id] = true })} className="tap grid h-10 w-10 place-items-center rounded-full">
            <Star size={22} className={cx(fav ? 'fill-amber-400 text-amber-400' : 'text-slate-400')} />
          </button>
        }
      />
      <main className="px-5 pb-16 pt-2">
        {it.kind === 'word' ? <WordCard w={it} autoplay /> : <SentenceCard s={it} autoplay />}
        <div className="flex flex-col"><NoteEditor id={id} /></div>

        <div className="card mt-5 grid grid-cols-3 divide-x divide-slate-900/5 p-4 text-center dark:divide-white/5">
          <div><p className="text-xl font-bold text-emerald-600 dark:text-emerald-400">{card?.correct ?? 0}</p><p className="text-[12px] text-slate-500">doğru</p></div>
          <div><p className="text-xl font-bold text-rose-600 dark:text-rose-400">{card?.wrong ?? 0}</p><p className="text-[12px] text-slate-500">yanlış</p></div>
          <div>
            <p className="text-xl font-bold text-delft-700 dark:text-delft-300">{days === null ? '—' : days <= 0 ? 'Bugün' : `${days} gün`}</p>
            <p className="text-[12px] text-slate-500">sonraki tekrar</p>
          </div>
        </div>

        {!speak ? (
          <Button variant="secondary" className="mt-5 w-full" onClick={() => setSpeak(true)}><Mic size={20} /> Telaffuzunu çalış</Button>
        ) : (
          <div className="mt-6"><SpeakPanel text={it.nl} tr={it.tr} kind={it.kind} /></div>
        )}
      </main>
    </div>
  )
}
