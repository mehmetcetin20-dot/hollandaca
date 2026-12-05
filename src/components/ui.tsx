import { useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ChevronLeft, Turtle, Volume2 } from 'lucide-react'
import { play, type PlayOpts } from '../lib/audio'
import { back } from '../lib/router'

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(' ')
}

/** Uzun kelimeler dar ekrandan taşmasın diye yazı boyutunu uzunluğa göre seç */
export function fit(text: string, big: 'xl' | 'lg' = 'lg') {
  const n = text.length
  if (big === 'xl') return n <= 7 ? 'text-5xl' : n <= 11 ? 'text-4xl' : n <= 15 ? 'text-3xl' : 'text-2xl'
  return n <= 9 ? 'text-[44px]' : n <= 13 ? 'text-4xl' : 'text-3xl'
}

/** Riso çizimi (public/img/r-*.webp, şeffaf zemin) */
export const artSrc = (name: string) => `${import.meta.env.BASE_URL}img/r-${name}.webp`
export function Art({ name, alt = '', className, style }: { name: string; alt?: string; className?: string; style?: React.CSSProperties }) {
  return <img src={artSrc(name)} alt={alt} draggable={false} decoding="async" className={cx('select-none object-contain', className)} style={style} />
}

/**
 * Büyük yel değirmeni çizimi (Ben sayfası): kule ve kanatlar iki ayrı resim.
 * Kanat resmi göbek ortada olacak şekilde kesildi; kule tuvaliyle aynı genişlikte ve üstten hizalı
 * (resimler: public/img/r-molen.webp, r-wieken.webp). `spin` iken kanatlar döner.
 */
export function Windmill({ spin, alt = '', className }: { spin?: boolean; alt?: string; className?: string }) {
  return (
    <div role="img" aria-label={alt} className={cx('relative aspect-[1041/1245] select-none', className)}>
      <Art name="molen" className="absolute inset-0 h-full w-full" />
      <Art
        name="wieken"
        className={cx('absolute left-0 top-0 h-auto w-full', spin && 'motion-safe:animate-spin')}
        style={{ animationDuration: '7s' }}
      />
    </div>
  )
}

/** Seri ikonu: küçük yel değirmeni. `spin` iken kanatlar yavaşça döner (hareket azaltma açıksa durur). */
export function Mill({ size = 22, spin, className }: { size?: number; spin?: boolean; className?: string }) {
  const blade = 'M11 9 5.5 3.5 4 5l5.5 5.5'
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d="M10.2 13 8.6 21.5h6.8L13.8 13" className="fill-current opacity-20" />
      <path d="M10.2 13 8.6 21.5h6.8L13.8 13" />
      <g
        className={cx(spin && 'motion-safe:animate-spin')}
        style={{ transformOrigin: '12px 10px', transformBox: 'view-box', animationDuration: '6s' }}
      >
        {[0, 90, 180, 270].map((r) => <path key={r} d={blade} transform={`rotate(${r} 12 10)`} />)}
      </g>
      <circle cx="12" cy="10" r="1.3" className="fill-current" />
    </svg>
  )
}

type BtnVariant ='primary' | 'secondary' | 'ghost' | 'success' | 'danger' | 'orange'
export function Button({
  children, onClick, variant = 'primary', className, disabled, size = 'lg', type = 'button',
}: {
  children: ReactNode; onClick?: () => void; variant?: BtnVariant; className?: string; disabled?: boolean; size?: 'md' | 'lg'; type?: 'button' | 'submit'
}) {
  // Düz renk, altta koyu düz gölge: basınca aşağı iner
  const v: Record<BtnVariant, string> = {
    primary: 'bg-cobalt text-white shadow-[0_4px_0_var(--color-cobalt-dark)]',
    orange: 'bg-tangerine text-white shadow-[0_4px_0_#d45f0a]',
    secondary: 'bg-white text-ink shadow-[inset_0_0_0_1.5px_var(--color-line),0_4px_0_var(--color-line)] dark:bg-night-2 dark:text-slate-100 dark:shadow-[inset_0_0_0_1.5px_rgb(255_255_255/0.1),0_4px_0_rgb(0_0_0/0.35)]',
    ghost: 'text-muted hover:bg-mist dark:text-slate-300 dark:hover:bg-white/5',
    success: 'bg-emerald-500 text-white shadow-[0_4px_0_#047857]',
    danger: 'bg-rose-500 text-white shadow-[0_4px_0_#be123c]',
  }
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-full font-black transition-all duration-100 active:translate-y-[3px] active:shadow-none disabled:pointer-events-none disabled:opacity-40',
        size === 'lg' ? 'h-14 px-6 text-[18px]' : 'h-11 px-4 text-[15px]',
        v[variant],
        className,
      )}
    >
      {children}
    </button>
  )
}

export function AudioButton({ text, opts, size = 'md', autoPlay, className, onBlue }: { text: string; opts?: PlayOpts; size?: 'sm' | 'md' | 'lg'; autoPlay?: boolean; className?: string; onBlue?: boolean }) {
  const [busy, setBusy] = useState(false)
  const run = (slow = false) => {
    setBusy(true)
    play(text, { ...opts, slow }).finally(() => setBusy(false))
  }
  useEffect(() => {
    if (autoPlay) run()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, autoPlay])
  const s = size === 'lg' ? 'h-20 w-20' : size === 'sm' ? 'h-9 w-9' : 'h-14 w-14'
  const icon = size === 'lg' ? 34 : size === 'sm' ? 17 : 25
  return (
    <span className={cx('inline-flex items-center gap-2', className)}>
      <button
        aria-label="Dinle"
        onClick={(e) => {
          e.stopPropagation()
          run()
        }}
        className={cx(
          'tap relative grid shrink-0 place-items-center rounded-full',
          size === 'sm' ? 'bg-mist text-cobalt dark:bg-white/10 dark:text-delft-300' : onBlue ? 'bg-white text-cobalt' : 'bg-cobalt text-white shadow-[0_4px_0_var(--color-cobalt-dark)]',
          s,
          busy && (size === 'sm' ? 'ring-2 ring-cobalt/30' : 'ring-[6px] ring-cobalt/20'),
        )}
      >
        <Volume2 size={icon} fill={size === 'sm' ? 'none' : 'currentColor'} strokeWidth={2.4} />
      </button>
      {size !== 'sm' && (
        <button
          aria-label="Yavaş dinle"
          onClick={(e) => {
            e.stopPropagation()
            run(true)
          }}
          className={cx('tap grid h-10 w-10 place-items-center rounded-full', onBlue ? 'bg-cobalt-soft text-white' : 'bg-mist text-cobalt dark:bg-white/10 dark:text-delft-300')}
        >
          <Turtle size={19} strokeWidth={2.4} />
        </button>
      )}
    </span>
  )
}

/** Geri düğmeli üst çubuk (alt sayfalar) */
export function TopBar({ title, right, onBack }: { title?: ReactNode; right?: ReactNode; onBack?: () => void }) {
  return (
    <header className="pt-safe sticky top-0 z-20 bg-white/[0.97] dark:bg-night/[0.97]">
      <div className="mx-auto flex h-14 max-w-xl items-center gap-3 px-4">
        <BackButton onClick={onBack} />
        <div className="flex-1 truncate text-[20px] font-black">{title}</div>
        {right}
      </div>
    </header>
  )
}

export function BackButton({ onClick, label = 'Geri' }: { onClick?: () => void; label?: string }) {
  return (
    <button onClick={onClick ?? back} aria-label={label} className="tap grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white text-ink shadow-[inset_0_0_0_1.5px_var(--color-line)] dark:bg-night-2 dark:text-slate-100 dark:shadow-[inset_0_0_0_1.5px_rgb(255_255_255/0.1)]">
      <ChevronLeft size={24} strokeWidth={2.6} />
    </button>
  )
}

/** Kanal suyu gibi dalgalı alt kenar (mavi bandın altına) */
export function Wave({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 390 24" preserveAspectRatio="none" aria-hidden="true" className={cx('pointer-events-none absolute inset-x-0 -bottom-px h-6 w-full', className)}>
      <path d="M0 12Q24.4 0 48.75 12T97.5 12T146.25 12T195 12T243.75 12T292.5 12T341.25 12T390 12V24H0Z" className="fill-white dark:fill-night" />
    </svg>
  )
}

/** Sekme sayfalarının mavi başlık bandı: büyük başlık, alt yazı, dalgalı kenar */
export function BlueHeader({ title, sub, right, children, className, onBack }: { title: ReactNode; sub?: ReactNode; right?: ReactNode; children?: ReactNode; className?: string; onBack?: () => void }) {
  return (
    <header className={cx('riso relative -mx-4 px-5 pb-10 short:pb-8', className)} style={{ paddingTop: 'calc(max(env(safe-area-inset-top), 0.75rem) + 1.75rem)' }}>
      <div className="flex items-start justify-between gap-3">
        {onBack && (
          <button onClick={onBack} aria-label="Geri" className="tap -ml-3 -mr-1 grid h-10 w-9 shrink-0 place-items-center rounded-full text-white">
            <ChevronLeft size={28} strokeWidth={2.8} />
          </button>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="text-[38px] font-black leading-none short:text-[34px]">{title}</h1>
          {sub && <p className="mt-2 text-[15px] font-bold text-[#d6e2ff]">{sub}</p>}
        </div>
        {right}
      </div>
      {children}
      <Wave />
    </header>
  )
}

/** Kartpostal pulu (turuncu, noktalı çerçeve) */
export function Stamp({ big, small, className }: { big: ReactNode; small: ReactNode; className?: string }) {
  return (
    <div aria-hidden="true" className={cx('stamp flex h-[66px] w-[58px] rotate-[5deg] flex-col items-center justify-center leading-none', className)}>
      <span className="text-[26px] font-black">{big}</span>
      <span className="mt-0.5 text-[11px] font-black">{small}</span>
    </div>
  )
}

/** Posta damgası çizgileri */
export function Postmark({ className }: { className?: string }) {
  return (
    <svg width="120" height="40" viewBox="0 0 120 40" aria-hidden="true" className={cx('pointer-events-none opacity-35', className)}>
      <path d="M2 8c10-6 20 6 30 0s20 6 30 0 20 6 30 0 20 6 26 2M2 20c10-6 20 6 30 0s20 6 30 0 20 6 30 0 20 6 26 2M2 32c10-6 20 6 30 0s20 6 30 0 20 6 30 0 20 6 26 2" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="text-cobalt dark:text-delft-300" />
    </svg>
  )
}

export function Ring({ value, size = 64, stroke = 7, children, color = 'stroke-cobalt dark:stroke-delft-300', track = 'stroke-mist-2 dark:stroke-white/10' }: { value: number; size?: number; stroke?: number; children?: ReactNode; color?: string; track?: string }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const v = Math.max(0, Math.min(1, value))
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} className={cx('fill-none', track)} />
        <circle
          cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} strokeLinecap="round"
          className={cx('fill-none transition-[stroke-dashoffset] duration-700', color)}
          strokeDasharray={c} strokeDashoffset={c * (1 - v)}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  )
}

export function Progress({ value, className, tone = 'cobalt' }: { value: number; className?: string; tone?: 'cobalt' | 'orange' }) {
  return (
    <div className={cx('h-3 overflow-hidden rounded-full bg-line dark:bg-white/10', className)}>
      <div
        className={cx('h-full rounded-full transition-[width] duration-500', tone === 'orange' ? 'bg-tangerine' : 'bg-cobalt dark:bg-delft-400')}
        style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }}
      />
    </div>
  )
}

export type Tone = 'blue' | 'orange' | 'green' | 'red'
const badge: Record<Tone, string> = {
  blue: 'bg-mist text-cobalt dark:bg-white/10 dark:text-delft-300',
  orange: 'bg-tangerine-soft text-tangerine-ink dark:bg-tangerine/15 dark:text-orange-300',
  green: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-400/15 dark:text-emerald-300',
  red: 'bg-rose-50 text-rose-600 dark:bg-rose-400/15 dark:text-rose-300',
}
/** Küçük ikon kutusu: açık zemin, renkli ikon */
export function IconBadge({ tone = 'blue', children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return <span className={cx('grid h-11 w-11 shrink-0 place-items-center rounded-2xl', badge[tone], className)}>{children}</span>
}

export function Chip({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cx('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-extrabold', className)}>{children}</span>
}

/** de = mavi, het = turuncu (her yerde aynı) */
export function ArtBadge({ art, onBlue }: { art: string; onBlue?: boolean }) {
  if (!art) return null
  return (
    <Chip className={art === 'het' ? 'bg-tangerine text-white' : onBlue ? 'bg-white text-cobalt' : 'bg-cobalt text-white'}>
      {art}
    </Chip>
  )
}

export function Section({ title, sub, children, action }: { title: string; sub?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="mt-7">
      <div className="mb-3 flex items-end justify-between gap-3 px-1">
        <div className="min-w-0">
          <h2 className="text-[19px] font-black leading-tight">{title}</h2>
          {sub && <p className="mt-0.5 text-[14px] font-bold text-muted">{sub}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}

export function Sheet({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  if (!open) return null
  // body'ye taşınır: animasyonlu sayfa kapsayıcısı alt menünün altında kalmasına yol açıyordu
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" onClick={onClose}>
      <div className="animate-fade absolute inset-0 bg-ink/50" />
      <div onClick={(e) => e.stopPropagation()} className="animate-rise pb-safe relative max-h-[88vh] w-full max-w-xl overflow-y-auto rounded-t-[28px] bg-white p-5 sm:rounded-[28px] dark:bg-night-2">
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-line dark:bg-white/15" />
        {children}
      </div>
    </div>,
    document.body,
  )
}

export function Say({ text }: { text: string }) {
  // Büyük H (boğaz sesi) vurgulanır
  return (
    <span className="text-[15px] font-bold text-muted">
      [
      {text.split('').map((ch, i) =>
        ch === 'H' ? <b key={i} className="text-tangerine-ink dark:text-orange-300">H</b> : ch,
      )}
      ]
    </span>
  )
}
