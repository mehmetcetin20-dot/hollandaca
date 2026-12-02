import { useEffect } from 'react'
import { BookOpen, CalendarDays, Dumbbell, Home as HomeIcon, User } from 'lucide-react'
import { cx } from './components/ui'
import UpdatePrompt from './components/UpdatePrompt'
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
      m.content = dark ? '#0a0d18' : '#f8faff'
      document.head.appendChild(m)
    }
    apply()
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [theme])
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

  let content: React.ReactNode
  if (!onboarded) content = <Onboarding />
  else if (route.name === 'session') content = <Session key={JSON.stringify(route)} route={route} />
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
          <div className="pointer-events-auto mx-auto grid max-w-md grid-cols-5 gap-1 rounded-[28px] bg-white/90 px-1.5 pb-1.5 pt-2 shadow-[0_18px_40px_-18px_rgba(33,76,169,0.5),0_2px_6px_rgba(20,38,75,0.05)] ring-1 ring-delft-900/[0.05] backdrop-blur-xl dark:bg-night-3/85 dark:ring-white/10">
            {tabs.map(({ id, label, icon: Icon }) => {
              const active = id === tab
              return (
                <button
                  key={id}
                  onClick={() => navigate({ name: 'tabs', tab: id })}
                  aria-current={active ? 'page' : undefined}
                  className={cx(
                    'tap flex flex-col items-center gap-0.5 rounded-[20px] pb-1 pt-1 text-[11px] font-semibold transition-colors',
                    active ? 'text-delft-700 dark:text-delft-300' : 'text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300',
                  )}
                >
                  <Icon size={22} strokeWidth={active ? 2.4 : 1.9} fill={active ? 'currentColor' : 'none'} fillOpacity={active ? 0.12 : 0} />
                  {label}
                  <span className={cx('mt-0.5 h-[3px] w-7 rounded-full transition-colors', active ? 'bg-delft-600 dark:bg-delft-300' : 'bg-transparent')} />
                </button>
              )
            })}
          </div>
        </nav>
      </div>
    )
  }
  // Ders / alıştırma ekranlarında güncelleme penceresi beklesin
  const busy = onboarded && route.name !== 'tabs'
  return <>{content}<UpdatePrompt busy={busy} /></>
}
