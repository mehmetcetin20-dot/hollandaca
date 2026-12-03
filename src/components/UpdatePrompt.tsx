import { useEffect, useState } from 'react'
import { Check, Sparkles } from 'lucide-react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { Art, Button } from './ui'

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
      // Uygulama açık kaldıkça 15 dakikada bir yeni sürüm kontrolü
      setInterval(() => r.update().catch(() => {}), 15 * 60 * 1000)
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
      <div className="animate-fade absolute inset-0 bg-ink/55" />
      <div className="animate-rise relative w-full max-w-sm overflow-hidden rounded-[28px] bg-white dark:bg-night-2 dark:ring-1 dark:ring-white/10">
        <div className="riso relative flex h-36 items-center justify-center">
          <span className="grid h-24 w-24 place-items-center rounded-full bg-white shadow-[0_0_0_12px_var(--color-cobalt-soft)]">
            <Art name="bisiklet" alt="" className="h-20 w-20" />
          </span>
          <span className="stamp absolute right-5 top-4 grid h-10 w-10 rotate-[5deg] place-items-center">
            <Sparkles size={18} />
          </span>
        </div>
        <div className="p-6 pt-5">
          <h2 id="update-title" className="text-[26px] font-black leading-tight">Yeni sürüm hazır</h2>
          <p className="mt-1.5 text-[15px] font-bold text-muted">
            {notes?.title ?? 'Uygulamanın yeni bir sürümü var. Güncellemek birkaç saniye sürer, ilerlemen korunur.'}
          </p>
          {!!notes?.items?.length && (
            <ul className="mt-4 grid gap-2.5">
              {notes.items.map((it) => (
                <li key={it} className="flex items-start gap-2.5 text-[15px] font-bold">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-cobalt text-white">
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
            <button onClick={() => { setNeedRefresh(false); setDevForce(false) }} className="mt-2 w-full py-3 text-[15px] font-extrabold text-muted">
              Daha sonra
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
