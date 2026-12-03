import { useMemo, useState } from 'react'
import { ChevronRight, Library, Sparkles } from 'lucide-react'
import { lessons } from '../data/lessons'
import { Art, BlueHeader, IconBadge, Sheet, cx } from '../components/ui'
import { thisWeek } from '../components/Week'
import { navigate } from '../lib/router'
import { difficultIds, dueIds } from '../lib/srs'
import { useStore } from '../lib/store'

/*
  Esnek düzen: kartlar ekranın kalan boyunu eşit paylaşır.
  Uzun telefonda kartlar ve resimler büyür, kısa telefonda küçülür; son kart menünün 16 px üstünde biter.
*/
export default function Practice() {
  const s = useStore((x) => x)
  const due = useMemo(() => dueIds().length, [s.cards]) // eslint-disable-line react-hooks/exhaustive-deps
  const hard = useMemo(() => difficultIds().length, [s.cards]) // eslint-disable-line react-hooks/exhaustive-deps
  const known = Object.keys(s.cards).length
  const week = thisWeek(s.activity).filter((d) => d.done).length
  const seen = lessons.filter((l) => s.lessonsSeen[l.id]).length
  const best = s.testScores['genel']
  const [exam, setExam] = useState(false)

  return (
    <div className="animate-fade flex flex-1 flex-col">
      <BlueHeader title="Pratik" sub={week ? `Bu hafta ${week} gün pratik yaptın` : 'Tekrar, dinleme, konuşma'} />

      <div className="relative -mt-3 flex flex-1 flex-col gap-3">
        {/* Öne çıkan: dinleme modu */}
        <button
          onClick={() => navigate({ name: 'listen' })}
          className="tap card flex min-h-[100px] items-center overflow-hidden pl-[18px] pr-1.5 text-left"
          style={{ flex: '1 1 0', maxHeight: 150 }}
        >
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-[20px] font-black leading-tight">Dinleme modu</span>
            <span className="mt-0.5 text-[14px] font-bold text-muted">Yürürken, otobüste</span>
            <span className="mt-2 self-start rounded-full bg-cobalt px-3.5 py-1.5 text-[14px] font-black text-white">Başlat</span>
          </span>
          <Art name="dinleme" alt="Bankta kulaklık" className="aspect-square h-full max-h-[150px] w-auto" />
        </button>

        <div className="grid grid-cols-2 grid-rows-3 gap-3" style={{ flex: '3.4 1 0', minHeight: 3 * 108 + 24, maxHeight: 3 * 150 + 24 }}>
          <Tile art="tekrar" alt="Kum saati ve kartlar" title="Aralıklı tekrar" sub={due ? 'hazır öğe' : 'Şu an tekrar yok'} badge={due || undefined} onClick={() => navigate({ name: 'session', mode: 'review' })} />
          <Tile art="zor" alt="Bayraklı taşlar" title="Zor kelimeler" sub={hard ? `${hard} kelime` : 'Yanlışların burada'} onClick={() => navigate({ name: 'session', mode: 'difficult' })} />
          <Tile art="ses" alt="İki kanal evi" title="Ses ayırt et" sub="huis / hoes" onClick={() => navigate({ name: 'session', mode: 'pairs' })} />
          <Tile art="konusma" alt="Kafe masası" title="Konuşma" sub="Dinle, kaydet" onClick={() => navigate({ name: 'speak' })} />
          <Tile art="deneme" alt="Sınav kâğıdı" title="Deneme" sub={best !== undefined ? `En iyi %${best}` : 'Seviyeni ölç'} onClick={() => setExam(true)} />
          <Tile art="ders" alt="Laleli kitap" title="Mini dersler" sub={`${seen} / ${lessons.length} okundu`} onClick={() => navigate({ name: 'lessons' })} />
        </div>
      </div>

      <Sheet open={exam} onClose={() => setExam(false)}>
        <h2 className="text-[26px] font-black leading-tight">Deneme sınavı</h2>
        <p className="mt-1 text-[15px] font-bold text-muted">Nerede olduğunu gör, eksiklerini bul.</p>
        <div className="mt-5 grid gap-3">
          <ExamRow
            icon={<Sparkles size={22} />}
            title="Öğrendiklerimden"
            sub={known >= 4 ? `30 soru · ${known} öğe içinden${best !== undefined ? ` · en iyi %${best}` : ''}` : 'Önce birkaç ders tamamla'}
            disabled={known < 4}
            onClick={() => { setExam(false); navigate({ name: 'session', mode: 'exam' }) }}
          />
          <ExamRow
            icon={<Library size={22} />}
            title="Tüm içerikten"
            sub="500 kelime + 100 cümle: seviyeni ölç"
            onClick={() => { setExam(false); navigate({ name: 'session', mode: 'exam', all: true }) }}
          />
        </div>
      </Sheet>
    </div>
  )
}

function Tile({ art, alt, title, sub, badge, onClick }: { art: string; alt: string; title: string; sub: string; badge?: number; onClick: () => void }) {
  return (
    <button onClick={onClick} className="tap card relative flex min-h-0 flex-col items-start overflow-hidden px-3.5 pb-2.5 pt-2 text-left">
      {/* Resim kartın boyuna göre büyür/küçülür */}
      <span className="-ml-2 flex min-h-0 w-full flex-1">
        <Art name={art} alt={alt} className="h-full max-h-[88px] w-auto object-left" />
      </span>
      {badge !== undefined && (
        <span className="absolute right-3 top-3 rounded-[10px] bg-tangerine px-2 py-0.5 text-[13px] font-black text-white">{badge}</span>
      )}
      <span className="mt-1 block text-[16px] font-black leading-tight short:text-[15px]">{title}</span>
      <span className="block truncate text-[13px] font-bold text-muted">{sub}</span>
    </button>
  )
}

function ExamRow({ icon, title, sub, onClick, disabled }: { icon: React.ReactNode; title: string; sub: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button onClick={onClick} disabled={disabled} className={cx('tap card flex w-full items-center gap-3.5 p-4 text-left', disabled && 'opacity-50')}>
      <IconBadge>{icon}</IconBadge>
      <span className="min-w-0 flex-1">
        <span className="block text-[17px] font-black">{title}</span>
        <span className="block text-[14px] font-bold text-muted">{sub}</span>
      </span>
      <ChevronRight size={20} className="text-slate-400" />
    </button>
  )
}
