import { useState } from 'react'
import { ArrowRight, Check, Lightbulb, Star, Volume2 } from 'lucide-react'
import { Button, cx } from '../components/ui'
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
    <div className="pt-safe pb-safe mx-auto flex min-h-dvh max-w-xl flex-col px-6">
      <div className="mt-4 flex gap-1.5">
        {[0, 1, 2].map((i) => <div key={i} className={cx('h-1.5 flex-1 rounded-full transition', i <= step ? 'bg-gradient-to-r from-delft-400 to-delft-600' : 'bg-slate-900/10 dark:bg-white/10')} />)}
      </div>

      {step === 0 && (
        <div className="animate-rise flex flex-1 flex-col">
          <div className="relative mt-8 h-56 overflow-hidden rounded-[32px] bg-delft-100 shadow-[0_22px_44px_-24px_rgba(33,76,169,0.7)] dark:bg-night-3">
            <img src={`${import.meta.env.BASE_URL}img/hero-welcome.webp`} alt="Amsterdam'da kanal evleri" className="h-full w-full object-cover" />
            <div className="absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-delft-950/35 to-transparent" />
            <span className="absolute left-5 top-5 rounded-full bg-white/90 px-3 py-1 text-[12px] font-bold uppercase tracking-wider text-delft-700 shadow-sm backdrop-blur">Nederlands · A1</span>
          </div>
          <h1 className="font-display mt-8 text-[44px] font-semibold leading-none">Welkom!</h1>
          <p className="mt-3 text-lg text-slate-600 dark:text-slate-300">
            Sıfırdan A1'e: Hollanda'da günlük hayatın için en çok kullanılan <b>500 kelime</b> ve <b>100 cümle</b>. Her gün 15 dakika yeter.
          </p>
          <label className="mt-10 text-[15px] font-semibold">Adın ne?</label>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Adını yaz" className="mt-2 h-14 rounded-2xl bg-white px-5 text-lg shadow-[0_8px_24px_-16px_rgba(29,45,104,0.4)] outline-none ring-1 ring-slate-900/10 focus:ring-2 focus:ring-delft-500 dark:bg-night-2 dark:ring-white/10" />
          <div className="mt-auto pt-8"><Button className="w-full" onClick={() => setStep(1)}>Devam</Button></div>
        </div>
      )}

      {step === 1 && (
        <div className="animate-rise flex flex-1 flex-col">
          <h1 className="font-display mt-10 text-[36px] font-semibold leading-[1.08] text-delft-900 dark:text-white">Günde kaç yeni kelime öğrenmek istersin?</h1>
          <p className="mt-3 text-[16px] text-slate-600 dark:text-slate-300">Kendine uygun bir seçenek belirle. Sonra değiştirebilirsin.</p>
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
                    'tap relative flex items-center gap-4 rounded-[22px] px-4 py-4 text-left transition',
                    on ? 'bg-gradient-to-b from-[#2b59c3] to-delft-800 text-white shadow-[0_16px_30px_-16px_rgba(28,61,136,0.95)]' : 'card',
                  )}
                >
                  <span className={cx('grid h-8 w-8 shrink-0 place-items-center rounded-full', on ? 'bg-white text-delft-700' : 'ring-2 ring-slate-300 dark:ring-white/20')}>
                    {on && <Check size={18} strokeWidth={3} />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[17px] font-bold">{p} kelime / gün</p>
                    <p className={cx('text-[14px]', on ? 'text-white/75' : 'text-slate-500 dark:text-slate-400')}>{info.sub} · {totalDays(p)} gün</p>
                  </div>
                  <span className={cx('text-[15px] font-medium', on ? 'text-white/90' : 'text-slate-500 dark:text-slate-400')}>{info.min}</span>
                  {p === 10 && (
                    <span className="absolute -top-2.5 right-4 flex items-center gap-1 rounded-full bg-amber-300 px-2.5 py-0.5 text-[12px] font-bold text-amber-950 shadow-sm">
                      <Star size={11} fill="currentColor" /> Önerilen
                    </span>
                  )}
                </button>
              )
            })}
          </div>

          {/* İpucu kartı: sağda kanal evleri */}
          <div className="card relative mt-5 flex min-h-[92px] items-center overflow-hidden">
            <img
              src={`${import.meta.env.BASE_URL}img/hero-welcome.webp`}
              alt=""
              className="absolute inset-y-0 right-0 h-full w-[38%] object-cover object-[75%_40%]"
              style={{ maskImage: 'linear-gradient(to right, transparent, #000 45%)', WebkitMaskImage: 'linear-gradient(to right, transparent, #000 45%)' }}
            />
            <Lightbulb size={26} className="relative ml-4 shrink-0 text-amber-500" fill="currentColor" fillOpacity={0.25} />
            <p className="relative w-[52%] py-4 pl-3 text-[14px] leading-snug text-slate-700 dark:text-slate-200">
              Düzenli çalışmak, Hollandaca'da daha hızlı ilerlemeni sağlar.
            </p>
          </div>

          <div className="mt-auto pt-8">
            <Button className="w-full" onClick={() => setStep(2)}>Devam et <ArrowRight size={19} strokeWidth={2.5} /></Button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="animate-rise flex flex-1 flex-col">
          <h1 className="font-display mt-12 text-[34px] font-semibold leading-tight">Sesi dene 🎧</h1>
          <button onClick={() => play('Goedemorgen! Hoe gaat het met je?', { kind: 'sentence' })} className="tap card mt-6 overflow-hidden p-3 text-left">
            <div className="relative h-32 overflow-hidden rounded-[20px]">
              <img src={`${import.meta.env.BASE_URL}img/cafe.webp`} alt="" className="h-full w-full object-cover" />
              <span className="absolute bottom-3 right-3 grid h-14 w-14 place-items-center rounded-full bg-gradient-to-b from-[#2b59c3] to-delft-800 text-white shadow-[0_12px_24px_-10px_rgba(28,61,136,0.95)] ring-4 ring-white/70">
                <Volume2 size={26} />
              </span>
            </div>
            <div className="px-2 pb-2 pt-4">
              <p className="font-display text-[22px] font-semibold leading-snug">Goedemorgen! Hoe gaat het met je?</p>
              <p className="mt-1 text-slate-500 dark:text-slate-400">Günaydın! Nasılsın? · Dinlemek için dokun</p>
            </div>
          </button>
          <p className="mt-3 text-[14px] text-slate-500">Ses gelmiyorsa telefonun sessiz modda olabilir.</p>
          {!isStandalone && <div className="card mt-6 p-5"><InstallGuide /></div>}
          <div className="mt-auto pt-8">
            <Button className="w-full" onClick={() => updateSettings({ name: name.trim(), pace, onboarded: true })}>Başlayalım!</Button>
          </div>
        </div>
      )}
    </div>
  )
}
