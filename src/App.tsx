import { useEffect } from 'react'
import { BookOpen, Dumbbell, Headphones, Home as HomeIcon, User } from 'lucide-react'
import { cx } from './components/ui'
import UpdatePrompt from './components/UpdatePrompt'
import { navigate, useRoute, type Tab } from './lib/router'
import { useStore } from './lib/store'
import Dictionary, { WordList } from './screens/Dictionary'
import Home from './screens/Home'
import ItemDetail from './screens/ItemDetail'
import Listen from './screens/Listen'
import Me from './screens/Me'
import { LessonScreen, LessonsList, ListenMode, SpeakMode } from './screens/Modes'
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
      m.content = dark ? '#0b1122' : '#ffffff'
      document.head.appendChild(m)
    }
    apply()
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [theme])
}

const tabs: { id: Tab; label: string; icon: typeof HomeIcon }[] = [
  { id: 'home', label: 'Bugün', icon: HomeIcon },
  { id: 'practice', label: 'Pratik', icon: Dumbbell },
  { id: 'audio', label: 'Dinle', icon: Headphones },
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

  // Alt menülü sayfalar: sekmeler + sözlük listeleri + mini ders listesi + plan (Bugün'ün altında)
  const shellTab: Tab | null =
    route.name === 'tabs' ? route.tab
      : route.name === 'wordlist' ? 'dict'
        : route.name === 'lessons' ? 'practice'
          : route.name === 'plan' ? 'home'
            : null

  let content: React.ReactNode
  if (!onboarded) content = <Onboarding />
  else if (route.name === 'session') content = <Session key={JSON.stringify(route)} route={route} />
  else if (route.name === 'item') content = <ItemDetail id={route.id} />
  else if (route.name === 'listen') content = <ListenMode />
  else if (route.name === 'speak') content = <SpeakMode />
  else if (route.name === 'lesson') content = <LessonScreen id={route.id} />
  else if (shellTab) {
    content = (
      <div className="mx-auto flex min-h-dvh max-w-xl flex-col">
        {/* Sayfa en az ekran boyu kadar; içerik alt menünün 16 px üstünde biter */}
        <main className="flex flex-1 flex-col px-4" style={{ paddingBottom: 'calc(var(--nav-h) + 16px)' }}>
          {route.name === 'wordlist' && <WordList key={JSON.stringify(route)} route={route} />}
          {route.name === 'lessons' && <LessonsList />}
          {route.name === 'plan' && <Plan />}
          {route.name === 'tabs' && (
            <>
              {shellTab === 'home' && <Home />}
              {shellTab === 'practice' && <Practice />}
              {shellTab === 'audio' && <Listen />}
              {shellTab === 'dict' && <Dictionary />}
              {shellTab === 'me' && <Me />}
            </>
          )}
        </main>
        <nav className="fixed inset-x-0 bottom-0 z-30 bg-white shadow-[0_-1.5px_0_var(--color-line)] dark:bg-night-2 dark:shadow-[0_-1px_0_rgb(255_255_255/0.08)]" style={{ height: 'var(--nav-h)' }}>
          <div className="mx-auto grid max-w-xl grid-cols-5 px-1 pt-1.5">
            {tabs.map(({ id, label, icon: Icon }) => {
              const active = id === shellTab
              return (
                <button
                  key={id}
                  onClick={() => navigate({ name: 'tabs', tab: id })}
                  aria-current={active ? 'page' : undefined}
                  className={cx(
                    'flex flex-col items-center gap-0.5 text-[12px] font-extrabold',
                    active ? 'text-cobalt dark:text-delft-300' : 'text-slate-500 dark:text-slate-400',
                  )}
                >
                  <span className={cx('grid h-8 w-14 place-items-center rounded-2xl transition-colors', active && 'bg-mist dark:bg-white/10')}>
                    <Icon size={23} strokeWidth={active ? 2.7 : 2.2} />
                  </span>
                  {label}
                </button>
              )
            })}
          </div>
        </nav>
      </div>
    )
  }
  // Ders / alıştırma ekranlarında güncelleme penceresi beklesin
  const busy = onboarded && !shellTab
  return <>{content}<UpdatePrompt busy={busy} /></>
}
