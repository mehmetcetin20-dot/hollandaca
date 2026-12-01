import { useEffect } from 'react'
import { BookOpen, CalendarDays, Dumbbell, Home as HomeIcon, User } from 'lucide-react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { cx } from './components/ui'
import { navigate, useRoute, type Tab } from './lib/router'
import { useStore } from './lib/store'
import Dictionary from './screens/Dictionary'
import Home from './screens/Home'
import ItemDetail from './screens/ItemDetail'
import Me from './screens/Me'
import { LessonScreen, ListenMode, SpeakMode } from './screens/Modes'
import Onboarding from './screens/Onboarding'
import Plan from './screens/Plan'
import Practice from './screens/Practice'
import Session from './screens/Session'

function useTheme() {
  const theme = useStore((s) => s.settings.theme)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && mq.matches)
      document.documentElement.classList.toggle('dark', dark)
      document.querySelector('meta[name="theme-color"]:not([media])')?.remove()
      const m = document.createElement('meta')
      m.name = 'theme-color'
      m.content = dark ? '#0a0d18' : '#eef5f1'
      document.head.appendChild(m)
    }
    apply()
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [theme])
}

function UpdateToast() {
  const { needRefresh: [needRefresh, setNeedRefresh], updateServiceWorker } = useRegisterSW({
    onRegisteredSW(_url, reg) {
      // Uygulama açıkken saatte bir yeni sürüm kontrolü
      if (reg) setInterval(() => reg.update(), 60 * 60 * 1000)
    },
  })
  if (!needRefresh) return null
  return (
    <div className="animate-rise fixed inset-x-3 top-3 z-[60] mx-auto flex max-w-md items-center gap-3 rounded-2xl bg-slate-900 p-3 pl-4 text-white shadow-2xl dark:bg-white dark:text-slate-900" style={{ top: 'max(env(safe-area-inset-top), 0.75rem)' }}>
      <span className="flex-1 text-[15px] font-medium">✨ Yeni sürüm hazır</span>
      <button onClick={() => setNeedRefresh(false)} className="px-2 text-[14px] opacity-70">Sonra</button>
      <button onClick={() => updateServiceWorker(true)} className="rounded-xl bg-delft-500 px-4 py-2 text-[14px] font-semibold text-white">Güncelle</button>
    </div>
  )
}

const tabs: { id: Tab; label: string; icon: typeof HomeIcon }[] = [
  { id: 'home', label: 'Bugün', icon: HomeIcon },
  { id: 'plan', label: 'Plan', icon: CalendarDays },
  { id: 'practice', label: 'Pratik', icon: Dumbbell },
  { id: 'dict', label: 'Sözlük', icon: BookOpen },
  { id: 'me', label: 'Ben', icon: User },
]

export default function App() {
  useTheme()
  const route = useRoute()
  const onboarded = useStore((s) => s.settings.onboarded)

  useEffect(() => {
    // Tarayıcıdan kalıcı depolama iste (iOS/Android verileri silmesin)
    navigator.storage?.persist?.().catch(() => {})
  }, [])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [onboarded])

  if (!onboarded) return <><Onboarding /><UpdateToast /></>

  let content: React.ReactNode
  if (route.name === 'session') content = <Session key={JSON.stringify(route)} route={route} />
  else if (route.name === 'item') content = <ItemDetail id={route.id} />
  else if (route.name === 'listen') content = <ListenMode />
  else if (route.name === 'speak') content = <SpeakMode />
  else if (route.name === 'lesson') content = <LessonScreen id={route.id} />
  else {
    const tab = route.tab
    content = (
      <div className="mx-auto min-h-dvh max-w-xl">
        <main className="pt-safe px-5 pb-32">
          <div className="pt-3">
            {tab === 'home' && <Home />}
            {tab === 'plan' && <Plan />}
            {tab === 'practice' && <Practice />}
            {tab === 'dict' && <Dictionary />}
            {tab === 'me' && <Me />}
          </div>
        </main>
        <nav className="pointer-events-none fixed inset-x-0 bottom-0 z-30 px-3" style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 0.75rem)' }}>
          <div className="pointer-events-auto mx-auto grid max-w-md grid-cols-5 gap-1 rounded-[28px] bg-white/85 p-1.5 shadow-[0_18px_40px_-18px_rgba(29,45,104,0.55),0_2px_6px_rgba(15,23,42,0.06)] ring-1 ring-slate-900/[0.06] backdrop-blur-xl dark:bg-night-3/85 dark:ring-white/10">
            {tabs.map(({ id, label, icon: Icon }) => {
              const active = id === tab
              return (
                <button
                  key={id}
                  onClick={() => navigate({ name: 'tabs', tab: id })}
                  className={cx(
                    'tap flex flex-col items-center gap-0.5 rounded-[22px] py-2 text-[11px] font-semibold transition-colors',
                    active ? 'bg-gradient-to-b from-delft-500 to-delft-700 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_8px_16px_-8px_rgba(42,75,209,0.9)]' : 'text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300',
                  )}
                >
                  <Icon size={21} strokeWidth={active ? 2.4 : 2} />
                  {label}
                </button>
              )
            })}
          </div>
        </nav>
      </div>
    )
  }
  return <>{content}<UpdateToast /></>
}
