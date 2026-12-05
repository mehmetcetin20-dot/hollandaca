// Ders sonunda açılan "Yarın hatırlatayım mı?" penceresi: alttan yaylanarak çıkar, zil sallanır ve çalar.
// Telefonun kendi izin penceresi ancak "Evet, hatırlat"a dokununca açılır (tarayıcılar bunu şart koşuyor).
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Bell, Check } from 'lucide-react'
import { Button } from './ui'
import { haptic, sfx } from '../lib/audio'
import { enable, fmtMinute, markAsked, reminderMinute, support } from '../lib/notify'

type Step = 'ask' | 'ios' | 'busy' | 'done' | 'denied' | 'error'

export function NotifyAsk({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState<Step>('ask')

  useEffect(() => {
    sfx.bell()
    haptic([20, 60, 20])
  }, [])

  const later = () => {
    markAsked()
    onClose()
  }
  const yes = async () => {
    if (support() === 'ios-install') return setStep('ios')
    setStep('busy')
    const r = await enable()
    setStep(r === 'ok' ? 'done' : r)
    if (r === 'ok') {
      sfx.done()
      setTimeout(onClose, 1800)
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center" onClick={step === 'busy' ? undefined : later}>
      <div className="animate-fade absolute inset-0 bg-ink/50" />
      <div onClick={(e) => e.stopPropagation()} className="animate-spring-up pb-safe relative w-full max-w-xl rounded-t-[28px] bg-white px-5 pb-5 pt-3 dark:bg-night-2">
        <div className="mx-auto mb-5 h-1.5 w-10 rounded-full bg-line dark:bg-white/15" />

        {step === 'ios' ? (
          <IosSteps onDone={later} />
        ) : step === 'done' ? (
          <div className="animate-pop flex flex-col items-center py-4 text-center">
            <span className="grid h-20 w-20 place-items-center rounded-full bg-cobalt text-white shadow-[0_0_0_10px_var(--color-cobalt-soft)]">
              <Check size={40} strokeWidth={3} />
            </span>
            <p className="mt-5 text-[22px] font-black">Tamam, anlaştık!</p>
            <p className="mt-1 text-[15px] font-bold text-muted">Çalışmadığın günlerde {fmtMinute(reminderMinute())} civarı nazikçe yazacağım.</p>
          </div>
        ) : (
          <>
            <div className="flex flex-col items-center text-center">
              {/* Zil: etrafında dalgalar, kendisi sallanır */}
              <span className="relative grid h-24 w-24 place-items-center">
                <span className="animate-ripple absolute inset-2 rounded-full bg-tangerine/40 motion-reduce:hidden" />
                <span className="animate-ripple absolute inset-2 rounded-full bg-tangerine/30 motion-reduce:hidden" style={{ animationDelay: '1.2s' }} />
                <span className="relative grid h-20 w-20 place-items-center rounded-[26px] bg-tangerine text-white shadow-[0_5px_0_#d45f0a]">
                  <Bell size={40} strokeWidth={2.4} className="animate-ring origin-[50%_10%] motion-reduce:animate-none" />
                </span>
              </span>
              <h3 className="mt-4 text-[24px] font-black leading-tight">Yarın sana hatırlatayım mı?</h3>
              <p className="mt-2 max-w-[30ch] text-[15px] font-bold text-muted">
                Günde en fazla bir kez, genelde çalıştığın saatte. O gün çalıştıysan hiç gelmez.
              </p>
            </div>

            {/* Kilit ekranında nasıl görüneceği */}
            <div className="animate-rise mt-5 flex gap-3 rounded-2xl bg-mist p-3 dark:bg-white/5" style={{ animationDelay: '0.5s' }}>
              <img src={`${import.meta.env.BASE_URL}icon-192.png`} alt="" className="h-10 w-10 shrink-0 rounded-xl" />
              <div className="min-w-0">
                <p className="flex justify-between gap-2 text-[14px] font-black"><span className="truncate">Tijd voor Nederlands!</span><span className="shrink-0 font-bold text-muted">{fmtMinute(reminderMinute())}</span></p>
                <p className="text-[13px] font-bold text-muted">Bugünkü dersin seni bekliyor, değirmen dönsün.</p>
              </div>
            </div>

            {step === 'denied' && <p className="mt-3 text-center text-[14px] font-bold text-rose-600">İzin verilmedi. İstersen telefonun ayarlarından açabilirsin.</p>}
            {step === 'error' && <p className="mt-3 text-center text-[14px] font-bold text-rose-600">Şu an bağlanamadım. Daha sonra Ben › Ayarlar'dan açabilirsin.</p>}

            <div className="mt-5 grid gap-2">
              <Button variant="orange" onClick={yes} disabled={step === 'busy'}>
                {step === 'busy' ? 'Bir saniye…' : 'Evet, hatırlat'}
              </Button>
              <Button variant="ghost" onClick={later} disabled={step === 'busy'}>Şimdi değil</Button>
            </div>
          </>
        )}
      </div>
    </div>,
    document.body,
  )
}

function IosSteps({ onDone }: { onDone: () => void }) {
  const steps = [
    <>Safari'de <b>Paylaş</b> düğmesine dokun (kare ve yukarı ok).</>,
    <><b>Ana Ekrana Ekle</b> seç, sonra <b>Ekle</b>.</>,
    <>Ana ekrandaki <b>Nederlands</b> simgesinden aç. Bu soru orada tekrar çıkar.</>,
  ]
  return (
    <div>
      <div className="flex items-center gap-3.5">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-tangerine text-white"><Bell size={24} strokeWidth={2.4} /></span>
        <div>
          <h3 className="text-[21px] font-black leading-tight">iPhone'da önce bir adım</h3>
          <p className="text-[14px] font-bold text-muted">Apple, bildirimi sadece ana ekrandaki uygulamalara izin veriyor.</p>
        </div>
      </div>
      <ol className="mt-4 divide-y-[1.5px] divide-line dark:divide-white/5">
        {steps.map((s, i) => (
          <li key={i} className="flex items-center gap-3.5 py-3 text-[15px] font-bold">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-mist font-black text-cobalt dark:bg-white/5">{i + 1}</span>
            <span>{s}</span>
          </li>
        ))}
      </ol>
      <p className="mt-1 rounded-2xl bg-mist px-3 py-2.5 text-[13px] font-extrabold text-cobalt dark:bg-white/5 dark:text-delft-300">
        Safari'deki ilerleme ana ekrana kendiliğinden geçmeyebilir. Önce Ben › Yedek ile indir, açınca geri yükle.
      </p>
      <Button className="mt-5 w-full" onClick={onDone}>Anladım</Button>
    </div>
  )
}
