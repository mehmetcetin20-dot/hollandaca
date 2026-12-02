import { useEffect, useState } from 'react'
import { Check, Sparkles } from 'lucide-react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { Button } from './ui'

type Notes = { title?: string; items?: string[] }

/**
 * Yeni sürüm hazır olduğunda ekranın ortasında çıkan pencere.
 * "Daha sonra" denirse uygulama her açıldığında / uygulamaya dönüldüğünde tekrar gösterilir.
 * Ders ortasında (busy) gösterilmez; ders bitince çıkar.
 */
export default function UpdatePrompt({ busy }: { busy: boolean }) {
  const [reg, setReg] = useState<ServiceWorkerRegistration>()
  const {
    needRefresh: [swNeedRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, r) {
      if (!r) return
      setReg(r)
      // Uygulama açık kaldıkça saatte bir yeni sürüm kontrolü
      setInterval(() => r.update().catch(() => {}), 60 * 60 * 1000)
    },
  })
  // Yalnızca geliştirme: ?update ile pencereyi görmek için
  const [devForce, setDevForce] = useState(() => import.meta.env.DEV && location.search.includes('update'))
  const needRefresh = swNeedRefresh || devForce

  // Uygulamaya her dönüşte: yeni sürüm var mı bak, ertelenmiş güncellemeyi tekrar göster.
  // (iPhone'da uygulama arka plandan dönünce sayfa yeniden yüklenmez.)
  useEffect(() => {
    if (!reg) return
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return
      if (reg.waiting) setNeedRefresh(true)
      reg.update().catch(() => {})
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [reg, setNeedRefresh])

  // Yenilikler listesi sunucudaki yeni sürümden okunur (önbellek atlanır)
  const [notes, setNotes] = useState<Notes | null>(null)
  useEffect(() => {
    if (!needRefresh || notes) return
    fetch(`${import.meta.env.BASE_URL}changelog.json`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: Notes | null) => j && setNotes(j))
      .catch(() => {})
  }, [needRefresh, notes])

  const [updating, setUpdating] = useState(false)
  const update = () => {
    setUpdating(true)
    updateServiceWorker(true)
    // Bazı tarayıcılarda otomatik yenileme gecikebilir
    setTimeout(() => window.location.reload(), 4000)
  }

  if (!needRefresh || busy) return null

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-5" role="dialog" aria-modal="true" aria-labelledby="update-title">
      <div className="animate-fade absolute inset-0 bg-delft-950/45 backdrop-blur-sm" />
      <div className="animate-rise relative w-full max-w-sm overflow-hidden rounded-[30px] bg-white shadow-[0_30px_60px_-20px_rgba(13,26,54,0.6)] dark:bg-night-2 dark:ring-1 dark:ring-white/10">
        <div className="relative flex h-32 items-center justify-center bg-delft-100 dark:bg-night-3">
          <img src={`${import.meta.env.BASE_URL}img/hero-home.webp`} alt="" className="absolute inset-0 h-full w-full object-cover object-[65%_35%]" />
          <div className="absolute inset-0 bg-gradient-to-t from-white via-white/10 to-transparent dark:from-night-2" />
          <span className="relative mt-10 grid h-14 w-14 place-items-center rounded-full bg-gradient-to-b from-delft-500 to-delft-700 text-white shadow-[0_10px_22px_-8px_rgba(33,76,169,0.9)] ring-4 ring-white dark:ring-night-2">
            <Sparkles size={26} />
          </span>
        </div>
        <div className="p-6 pt-5">
          <h2 id="update-title" className="font-display text-[26px] font-semibold leading-tight">Yeni sürüm hazır</h2>
          <p className="mt-1.5 text-[15px] text-slate-500 dark:text-slate-400">
            {notes?.title ?? 'Uygulamanın yeni bir sürümü var. Güncellemek birkaç saniye sürer, ilerlemen korunur.'}
          </p>
          {!!notes?.items?.length && (
            <ul className="mt-4 grid gap-2.5">
              {notes.items.map((it) => (
                <li key={it} className="flex items-start gap-2.5 text-[15px]">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-delft-50 text-delft-600 dark:bg-delft-400/15 dark:text-delft-300">
                    <Check size={13} strokeWidth={3} />
                  </span>
                  {it}
                </li>
              ))}
            </ul>
          )}
          <Button onClick={update} disabled={updating} className="mt-6 w-full">
            {updating ? 'Güncelleniyor…' : 'Şimdi güncelle'}
          </Button>
          {!updating && (
            <button onClick={() => { setNeedRefresh(false); setDevForce(false) }} className="tap mt-2 w-full py-3 text-[15px] font-semibold text-slate-500 dark:text-slate-400">
              Daha sonra
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
