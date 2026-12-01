import { useState } from 'react'
import { Volume2 } from 'lucide-react'
import { Button, Windmill, cx } from '../components/ui'
import { play } from '../lib/audio'
import { PACES, totalDays } from '../lib/plan'
import { updateSettings } from '../lib/store'
import { InstallGuide } from './Me'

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
          <div className="hero mt-8 flex h-52 items-end justify-center rounded-[32px]">
            <div className="tiles absolute inset-0 -z-10 opacity-[0.12]" />
            <div className="absolute inset-x-0 bottom-0 -z-10 h-14 bg-gradient-to-t from-emerald-500/40 to-transparent" />
            <span className="absolute right-9 top-8 -z-10 h-12 w-12 rounded-full bg-amber-300 shadow-[0_0_48px_14px_rgba(252,211,77,0.35)]" />
            <Windmill className="animate-float h-44 w-auto text-white" />
            <span className="absolute left-5 top-5 rounded-full bg-white/15 px-3 py-1 text-[12px] font-bold uppercase tracking-wider ring-1 ring-white/20">Nederlands · A1</span>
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
          <h1 className="font-display mt-12 text-[34px] font-semibold leading-tight">Günde kaç yeni kelime?</h1>
          <p className="mt-2 text-slate-600 dark:text-slate-300">Araştırmalar 15 dakikalık çalışma için 5–15 yeni kelime öneriyor. Tekrarlar her zaman önce gelir. Bunu sonra değiştirebilirsin.</p>
          <div className="mt-8 grid gap-3">
            {PACES.map((p) => (
              <button key={p} onClick={() => setPace(p)} className={cx('tap flex items-center gap-4 rounded-[22px] p-4 text-left transition', p === pace ? 'hero' : 'card')}>
                <span className={cx('grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-xl font-bold', p === pace ? 'bg-white/20 ring-1 ring-white/25' : 'bg-delft-50 text-delft-700 dark:bg-white/5 dark:text-delft-300')}>{p}</span>
                <div className="flex-1">
                  <p className="text-[17px] font-bold">{p} kelime / gün</p>
                  <p className={cx('text-[14px]', p === pace ? 'text-white/75' : 'text-slate-500')}>{p === 5 ? 'Rahat · ~10 dk' : p === 10 ? 'Önerilen · ~15 dk' : p === 15 ? 'Hızlı · ~20 dk' : 'Yoğun · ~30 dk'}</p>
                </div>
                <span className={cx('text-[15px] font-semibold', p === pace ? 'text-white' : 'text-delft-600 dark:text-delft-300')}>{totalDays(p)} gün</span>
              </button>
            ))}
          </div>
          <div className="mt-auto pt-8"><Button className="w-full" onClick={() => setStep(2)}>Devam</Button></div>
        </div>
      )}

      {step === 2 && (
        <div className="animate-rise flex flex-1 flex-col">
          <h1 className="font-display mt-12 text-[34px] font-semibold leading-tight">Sesi dene 🎧</h1>
          <button onClick={() => play('Goedemorgen! Hoe gaat het met je?', { kind: 'sentence' })} className="tap hero mt-6 flex items-center gap-4 rounded-[26px] p-5 text-left">
            <div className="tiles absolute inset-0 -z-10 opacity-[0.08]" />
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-white text-delft-700 shadow-lg"><Volume2 size={26} /></span>
            <div>
              <p className="font-display text-[20px] font-medium leading-snug">Goedemorgen! Hoe gaat het met je?</p>
              <p className="text-white/75">Günaydın! Nasılsın?</p>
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
