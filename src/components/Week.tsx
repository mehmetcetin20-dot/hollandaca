import { Check } from 'lucide-react'
import { todayKey, type DayActivity } from '../lib/store'
import { cx } from './ui'

const LABELS = ['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz']

/** Bu haftanın günleri (pazartesiden pazara), her gün çalışıldı mı? */
export function thisWeek(activity: Record<string, DayActivity>) {
  const now = new Date()
  const monday = new Date(now)
  monday.setDate(now.getDate() - ((now.getDay() + 6) % 7))
  const today = todayKey(now)
  return LABELS.map((label, i) => {
    const d = new Date(monday)
    d.setDate(monday.getDate() + i)
    const key = todayKey(d)
    return { label, key, done: (activity[key]?.xp ?? 0) > 0, isToday: key === today, future: key > today }
  })
}

/** Haftanın yedi günü: çalışılan günler tikli daire */
export function WeekStrip({ activity, className }: { activity: Record<string, DayActivity>; className?: string }) {
  return (
    <div className={cx('grid grid-cols-7 gap-1', className)}>
      {thisWeek(activity).map((d) => (
        <div key={d.key} className={cx('flex flex-col items-center gap-1.5 rounded-2xl py-2', d.isToday && 'bg-mist dark:bg-white/5')}>
          <span
            className={cx(
              'grid h-8 w-8 place-items-center rounded-full transition',
              d.done
                ? 'bg-cobalt text-white'
                : d.isToday
                  ? 'ring-2 ring-tangerine'
                  : 'ring-2 ring-line dark:ring-white/15',
              d.future && 'opacity-60',
            )}
          >
            {d.done && <Check size={16} strokeWidth={3} />}
          </span>
          <span className={cx('text-[12px] font-extrabold', d.isToday ? 'text-ink dark:text-white' : 'text-slate-400')}>{d.label}</span>
        </div>
      ))}
    </div>
  )
}
