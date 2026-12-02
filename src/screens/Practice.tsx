import { useMemo } from 'react'
import { Emoji } from '../components/Emoji'
import { Check, ChevronRight, Ear, GraduationCap, Headphones, Library, Mic, RotateCcw, TriangleAlert } from 'lucide-react'
import { lessons } from '../data/lessons'
import { ColorTile, IconBadge, PageHeader, Section, cx, type Tone } from '../components/ui'
import { navigate } from '../lib/router'
import { difficultIds, dueIds } from '../lib/srs'
import { useStore } from '../lib/store'

export default function Practice() {
  const s = useStore((x) => x)
  const due = useMemo(() => dueIds().length, [s.cards]) // eslint-disable-line react-hooks/exhaustive-deps
  const hard = useMemo(() => difficultIds().length, [s.cards]) // eslint-disable-line react-hooks/exhaustive-deps
  const known = Object.keys(s.cards).length
  return (
    <div className="animate-fade">
      <PageHeader eyebrow="Ek çalışma" title="Pratik" sub="Tekrar, dinleme, konuşma ve denemeler." />

      <Section title="Hafıza" sub="Unutmak üzere olduklarını doğru zamanda tekrarla.">
        <div className="grid grid-cols-2 gap-3">
          <ColorTile tone="delft" icon={<RotateCcw size={22} />} title="Aralıklı tekrar" sub={due ? `${due} öğe hazır` : 'Şu an tekrar yok'} onClick={() => navigate({ name: 'session', mode: 'review' })} />
          <ColorTile tone="rose" icon={<TriangleAlert size={22} />} title="Zor kelimelerim" sub={hard ? `${hard} kelime` : 'Yanlışların burada'} onClick={() => navigate({ name: 'session', mode: 'difficult' })} />
        </div>
      </Section>

      <Section title="Telaffuz ve dinleme" sub="Kulağını ve ağzını Hollandacaya alıştır.">
        <div className="card divide-y divide-slate-900/5 dark:divide-white/5">
          <Row icon={<Ear size={20} />} tone="sky" title="Ses ayırt et" sub="huis/hoes, goud/koud: 3 farklı sesle (HVPT)" onClick={() => navigate({ name: 'session', mode: 'pairs' })} />
          <Row icon={<Mic size={20} />} tone="emerald" title="Konuşma (gölgeleme)" sub="Dinle → kaydet → karşılaştır" onClick={() => navigate({ name: 'speak' })} />
          <Row icon={<Headphones size={20} />} tone="violet" title="Dinleme modu" sub="Yürürken, otobüste: eller serbest" onClick={() => navigate({ name: 'listen' })} />
        </div>
      </Section>

      <Section title="Denemeler" sub="Nerede olduğunu gör, eksiklerini bul.">
        <div className="card divide-y divide-slate-900/5 dark:divide-white/5">
          <Row icon={<GraduationCap size={20} />} tone="amber" title="Öğrendiklerimden deneme" sub={known >= 4 ? `30 soru · ${known} öğe içinden${s.testScores['genel'] !== undefined ? ` · en iyi %${s.testScores['genel']}` : ''}` : 'Önce birkaç ders tamamla'} onClick={() => navigate({ name: 'session', mode: 'exam' })} />
          <Row icon={<Library size={20} />} tone="slate" title="Tüm içerikten deneme" sub="500 kelime + 100 cümle: seviyeni ölç" onClick={() => navigate({ name: 'session', mode: 'exam', all: true })} />
        </div>
      </Section>

      <Section title="Mini dersler" sub="Kısa telaffuz ve gramer notları.">
        <div className="grid grid-cols-2 gap-3">
          {lessons.map((l) => {
            const seen = !!s.lessonsSeen[l.id]
            const pron = l.kind === 'telaffuz'
            return (
              <button key={l.id} onClick={() => navigate({ name: 'lesson', id: l.id })} className="tap card relative flex flex-col items-start p-4 text-left">
                <span className={cx('grid h-12 w-12 place-items-center rounded-2xl text-[26px] ring-1', pron ? 'bg-sky-50 ring-sky-100 dark:bg-sky-400/10 dark:ring-sky-400/15' : 'bg-amber-50 ring-amber-100 dark:bg-amber-400/10 dark:ring-amber-400/15')}><Emoji e={l.emoji} /></span>
                {seen && <span className="absolute right-3 top-3 grid h-6 w-6 place-items-center rounded-full bg-emerald-500 text-white"><Check size={14} strokeWidth={3} /></span>}
                <p className="mt-3 text-[15px] font-semibold leading-snug">{l.title}</p>
                <p className={cx('mt-1 text-[12px] font-bold uppercase tracking-wider', pron ? 'text-sky-600 dark:text-sky-300' : 'text-amber-600 dark:text-amber-300')}>{pron ? 'Telaffuz' : 'Gramer'}</p>
              </button>
            )
          })}
        </div>
      </Section>
    </div>
  )
}

function Row({ icon, tone, title, sub, onClick }: { icon: React.ReactNode; tone: Tone; title: string; sub: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="tap flex w-full items-center gap-3.5 p-4 text-left">
      <IconBadge tone={tone}>{icon}</IconBadge>
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{title}</p>
        <p className="truncate text-[14px] text-slate-500 dark:text-slate-400">{sub}</p>
      </div>
      <ChevronRight size={18} className="text-slate-400" />
    </button>
  )
}
