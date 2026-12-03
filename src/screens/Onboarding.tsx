import { useState } from 'react'
import { ArrowRight, Check, Star, Volume2 } from 'lucide-react'
import { Art, Button, Postmark, artSrc, cx } from '../components/ui'
import { play } from '../lib/audio'
import { PACES, totalDays } from '../lib/plan'
import { updateSettings } from '../lib/store'
import { InstallGuide } from './Me'

const PACE_INFO: Record<number, { sub: string; min: string }> = {
  5: { sub: 'Rahat başlangıç', min: '~10 dk' },
  10: { sub: 'En ideal seçenek', min: '~15 dk' },
  15: { sub: 'Hızlı ilerleme', min: '~20 dk' },
  20: { sub: 'Yoğun çalışma', min: '~30 dk' },
}

export default function Onboarding() {
  const [step, setStep] = useState(0)
  const [name, setName] = useState('')
  const [pace, setPace] = useState(10)
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone

  return (
    <div className="pt-safe pb-safe mx-auto flex min-h-dvh max-w-xl flex-col px-5">
      <div className="mt-4 flex gap-1.5">
        {[0, 1, 2].map((i) => <div key={i} className={cx('h-2 flex-1 rounded-full transition', i <= step ? 'bg-cobalt' : 'bg-line dark:bg-white/10')} />)}
      </div>

      {step === 0 && (
        <div className="animate-rise flex flex-1 flex-col">
          {/* Kartpostal: kanal sahnesi */}
          <div className="card relative mt-7 p-2.5">
            <div className="relative h-52 overflow-hidden rounded-[14px] short:h-40">
              <img src={artSrc('sahne')} alt="Kanal evleri ve köprüde bisiklet" className="h-full w-full object-cover object-[60%_80%]" />
            </div>
            <span className="stamp absolute -top-3 right-5 rotate-[5deg] px-3 py-2 text-[12px] font-black leading-none">NL · A1</span>
          </div>
          <h1 className="mt-7 text-[46px] font-black leading-none">Welkom!</h1>
          <p className="mt-3 text-[18px] font-bold text-muted">
            Sıfırdan A1'e: Hollanda'da günlük hayatın için en çok kullanılan <b>500 kelime</b> ve <b>100 cümle</b>. Her gün 15 dakika yeter.
          </p>
          <label className="mt-8 text-[15px] font-black">Adın ne?</label>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Adını yaz" className="mt-2 h-14 rounded-2xl bg-white px-5 text-lg font-bold outline-none ring-[1.5px] ring-line focus:ring-2 focus:ring-cobalt dark:bg-night-2 dark:ring-white/10" />
          <div className="mt-auto pt-8"><Button className="w-full" onClick={() => setStep(1)}>Devam</Button></div>
        </div>
      )}

      {step === 1 && (
        <div className="animate-rise flex flex-1 flex-col">
          <h1 className="mt-8 text-[34px] font-black leading-[1.08]">Günde kaç yeni kelime öğrenmek istersin?</h1>
          <p className="mt-3 text-[16px] font-bold text-muted">Kendine uygun bir seçenek belirle. Sonra değiştirebilirsin.</p>
          <div className="mt-7 grid gap-3">
            {PACES.map((p) => {
              const on = p === pace
              const info = PACE_INFO[p] ?? { sub: '', min: '' }
              return (
                <button
                  key={p}
                  onClick={() => setPace(p)}
                  aria-pressed={on}
                  className={cx(
                    'tap relative flex items-center gap-4 rounded-[20px] px-4 py-4 text-left',
                    on ? 'bg-cobalt text-white shadow-[0_4px_0_var(--color-cobalt-dark)]' : 'card',
                  )}
                >
                  <span className={cx('grid h-8 w-8 shrink-0 place-items-center rounded-full', on ? 'bg-white text-cobalt' : 'ring-2 ring-line dark:ring-white/20')}>
                    {on && <Check size={18} strokeWidth={3} />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[17px] font-black">{p} kelime / gün</p>
                    <p className={cx('text-[14px] font-bold', on ? 'text-white/80' : 'text-muted')}>{info.sub} · {totalDays(p)} gün</p>
                  </div>
                  <span className={cx('text-[15px] font-extrabold', on ? 'text-white/90' : 'text-muted')}>{info.min}</span>
                  {p === 10 && (
                    <span className="absolute -top-2.5 right-4 flex items-center gap-1 rounded-full bg-tangerine px-2.5 py-0.5 text-[12px] font-black text-white">
                      <Star size={11} fill="currentColor" /> Önerilen
                    </span>
                  )}
                </button>
              )
            })}
          </div>

          {/* İpucu kartı: yel değirmeni */}
          <div className="card mt-5 flex items-center gap-2 overflow-hidden pl-4">
            <p className="min-w-0 flex-1 py-4 text-[15px] font-bold leading-snug text-muted">
              <b className="text-ink dark:text-white">Her gün biraz:</b> düzenli çalışmak Hollandacada en hızlı ilerleme yolu.
            </p>
            <Art name="degirmen" alt="" className="h-24 w-24" />
          </div>

          <div className="mt-auto pt-8">
            <Button className="w-full" onClick={() => setStep(2)}>Devam et <ArrowRight size={19} strokeWidth={2.5} /></Button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="animate-rise flex flex-1 flex-col">
          <h1 className="mt-10 text-[34px] font-black leading-tight">Sesi dene</h1>
          <button onClick={() => play('Goedemorgen! Hoe gaat het met je?', { kind: 'sentence' })} className="tap card relative mt-6 p-2.5 text-left">
            <div className="riso relative flex h-36 items-center justify-center overflow-hidden rounded-[14px]">
              <span className="grid h-28 w-28 place-items-center rounded-full bg-white shadow-[0_0_0_14px_var(--color-cobalt-soft)]">
                <Art name="konusma" alt="Kafe masası" className="h-24 w-24" />
              </span>
              <span className="absolute bottom-3 right-3 grid h-14 w-14 place-items-center rounded-full bg-white text-cobalt">
                <Volume2 size={26} fill="currentColor" />
              </span>
            </div>
            <Postmark className="absolute right-4 top-[156px]" />
            <div className="px-2.5 pb-2 pt-4">
              <p className="text-[22px] font-black leading-snug">Goedemorgen! Hoe gaat het met je?</p>
              <p className="mt-1 font-bold text-muted">Günaydın! Nasılsın? · Dinlemek için dokun</p>
            </div>
          </button>
          <p className="mt-3 text-[14px] font-bold text-muted">Ses gelmiyorsa telefonun sessiz modda olabilir.</p>
          {!isStandalone && <div className="box mt-6 p-5"><InstallGuide /></div>}
          <div className="mt-auto pt-8">
            <Button className="w-full" onClick={() => updateSettings({ name: name.trim(), pace, onboarded: true })}>Başlayalım!</Button>
          </div>
        </div>
      )}
    </div>
  )
}
