import { useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ArrowUpRight, ChevronLeft, Turtle, Volume2 } from 'lucide-react'
import { play, type PlayOpts } from '../lib/audio'
import { back } from '../lib/router'

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(' ')
}

/** Uzun kelimeler dar ekrandan taşmasın diye yazı boyutunu uzunluğa göre seç */
export function fit(text: string, big: 'xl' | 'lg' = 'lg') {
  const n = text.length
  if (big === 'xl') return n <= 7 ? 'text-5xl' : n <= 11 ? 'text-4xl' : n <= 15 ? 'text-3xl' : 'text-2xl'
  return n <= 9 ? 'text-4xl' : n <= 13 ? 'text-3xl' : 'text-2xl'
}

type BtnVariant = 'primary' | 'secondary' | 'ghost' | 'success' | 'danger'
export function Button({
  children, onClick, variant = 'primary', className, disabled, size = 'lg', type = 'button',
}: {
  children: ReactNode; onClick?: () => void; variant?: BtnVariant; className?: string; disabled?: boolean; size?: 'md' | 'lg'; type?: 'button' | 'submit'
}) {
  // Yumuşak gölgeli, dolgun butonlar; basınca hafifçe küçülür
  const v: Record<BtnVariant, string> = {
    primary: 'bg-gradient-to-b from-[#2b59c3] to-delft-800 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_14px_28px_-14px_rgba(28,61,136,0.95)] dark:from-delft-500 dark:to-delft-700',
    secondary: 'bg-white text-slate-800 ring-1 ring-delft-900/[0.07] shadow-[0_8px_22px_-14px_rgba(33,76,169,0.35)] hover:bg-delft-50/50 dark:bg-night-3 dark:text-slate-100 dark:ring-white/10 dark:shadow-none',
    ghost: 'text-slate-600 hover:bg-slate-900/5 dark:text-slate-300 dark:hover:bg-white/5',
    success: 'bg-gradient-to-b from-emerald-500 to-emerald-600 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_12px_26px_-12px_rgba(5,150,105,0.9)]',
    danger: 'bg-gradient-to-b from-rose-500 to-rose-600 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_12px_26px_-12px_rgba(225,29,72,0.9)]',
  }
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-full font-semibold tracking-[-0.01em] transition-all duration-100 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40',
        size === 'lg' ? 'h-14 px-6 text-[17px]' : 'h-11 px-4 text-[15px]',
        v[variant],
        className,
      )}
    >
      {children}
    </button>
  )
}

export function AudioButton({ text, opts, size = 'md', autoPlay, className }: { text: string; opts?: PlayOpts; size?: 'sm' | 'md' | 'lg'; autoPlay?: boolean; className?: string }) {
  const [busy, setBusy] = useState(false)
  const run = (slow = false) => {
    setBusy(true)
    play(text, { ...opts, slow }).finally(() => setBusy(false))
  }
  useEffect(() => {
    if (autoPlay) run()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, autoPlay])
  const s = size === 'lg' ? 'h-16 w-16' : size === 'sm' ? 'h-9 w-9' : 'h-12 w-12'
  const icon = size === 'lg' ? 28 : size === 'sm' ? 16 : 22
  return (
    <span className={cx('inline-flex items-center gap-2', className)}>
      <button
        aria-label="Dinle"
        onClick={(e) => {
          e.stopPropagation()
          run()
        }}
        className={cx('tap relative grid place-items-center rounded-full bg-gradient-to-br from-delft-400 to-delft-700 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_6px_16px_-6px_rgba(42,75,209,0.9)]', s, busy && 'ring-4 ring-delft-400/30')}
      >
        <Volume2 size={icon} />
      </button>
      {size !== 'sm' && (
        <button
          aria-label="Yavaş dinle"
          onClick={(e) => {
            e.stopPropagation()
            run(true)
          }}
          className="tap grid h-10 w-10 place-items-center rounded-full bg-delft-50 text-delft-700 ring-1 ring-delft-200/70 dark:bg-white/5 dark:text-delft-300 dark:ring-white/10"
        >
          <Turtle size={18} />
        </button>
      )}
    </span>
  )
}

export function TopBar({ title, right, onBack }: { title?: ReactNode; right?: ReactNode; onBack?: () => void }) {
  return (
    <header className="pt-safe sticky top-0 z-20 bg-cream/85 backdrop-blur-xl dark:bg-night/85">
      <div className="mx-auto flex h-14 max-w-xl items-center gap-3 px-4">
        <button onClick={onBack ?? back} aria-label="Geri" className="tap grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white text-slate-700 shadow-[0_8px_20px_-12px_rgba(33,76,169,0.55)] ring-1 ring-delft-900/[0.05] dark:bg-night-2 dark:text-slate-200 dark:ring-white/10">
          <ChevronLeft size={24} strokeWidth={2.4} />
        </button>
        <div className="font-display flex-1 truncate text-[20px] font-semibold">{title}</div>
        {right}
      </div>
    </header>
  )
}

export function Ring({ value, size = 64, stroke = 7, children, color = 'stroke-delft-600 dark:stroke-delft-400', track = 'stroke-slate-900/8 dark:stroke-white/10' }: { value: number; size?: number; stroke?: number; children?: ReactNode; color?: string; track?: string }) {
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

export function Progress({ value, className }: { value: number; className?: string }) {
  return (
    <div className={cx('h-3 overflow-hidden rounded-full bg-slate-900/[0.07] dark:bg-white/10', className)}>
      <div
        className="relative h-full rounded-full bg-gradient-to-r from-delft-400 to-delft-600 transition-[width] duration-500 after:absolute after:inset-x-1.5 after:top-[3px] after:h-[3px] after:rounded-full after:bg-white/35 dark:from-delft-400 dark:to-delft-300"
        style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }}
      />
    </div>
  )
}

/** Sekme sayfalarının başlığı: serif başlık + küçük üst etiket */
export function PageHeader({ eyebrow, title, sub, right }: { eyebrow?: string; title: ReactNode; sub?: ReactNode; right?: ReactNode }) {
  return (
    <header className="flex items-end justify-between gap-3">
      <div className="min-w-0">
        {eyebrow && <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-delft-600 dark:text-delft-300">{eyebrow}</p>}
        <h1 className="font-display mt-1 text-[36px] font-semibold leading-[1.05]">{title}</h1>
        {sub && <p className="mt-2 text-[15px] text-slate-500 dark:text-slate-400">{sub}</p>}
      </div>
      {right}
    </header>
  )
}

/** Yavaşça dönen yel değirmeni (dekoratif) */
export function Windmill({ className, spin = true }: { className?: string; spin?: boolean }) {
  const sail = (a: number) => (
    <g key={a} transform={`rotate(${a} 60 52)`}>
      <line x1="60" y1="52" x2="60" y2="6" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
      <rect x="61.5" y="8" width="10" height="38" rx="1.5" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.4" />
      <path d="M61.5 15.5h10M61.5 23h10M61.5 30.5h10M61.5 38h10M66.5 8v38" stroke="currentColor" strokeWidth="1" />
    </g>
  )
  return (
    <svg viewBox="0 0 120 140" className={className} aria-hidden="true">
      <path d="M44 138 L51 60 H69 L76 138 Z" fill="currentColor" fillOpacity="0.9" />
      <path d="M48 62 Q60 40 72 62 Z" fill="currentColor" />
      <rect x="55" y="112" width="10" height="26" rx="5" fill="currentColor" fillOpacity="0.35" />
      <circle cx="60" cy="86" r="4" fill="currentColor" fillOpacity="0.35" />
      <g className={spin ? 'animate-spin-slow' : undefined} style={{ transformOrigin: '60px 52px', transformBox: 'view-box' }}>
        {[0, 90, 180, 270].map(sail)}
      </g>
      <circle cx="60" cy="52" r="4.5" fill="currentColor" />
    </svg>
  )
}

/** Beyaz kısayol kartı, renkli ikonlu */
export function ColorTile({ icon, title, sub, tone, onClick, className }: { icon: ReactNode; title: string; sub: string; tone: Tone; onClick: () => void; className?: string }) {
  return (
    <button onClick={onClick} className={cx('tap card relative flex min-h-[124px] flex-col items-start p-4 text-left', className)}>
      <ArrowUpRight size={20} className="absolute right-3.5 top-3.5 text-slate-400" />
      <IconBadge tone={tone}>{icon}</IconBadge>
      <p className="mt-auto pt-3 text-[16px] font-bold leading-tight">{title}</p>
      <p className="text-[13px] text-slate-500 dark:text-slate-400">{sub}</p>
    </button>
  )
}

export type Tone = 'violet' | 'sky' | 'emerald' | 'rose' | 'amber' | 'delft' | 'slate'
const grads: Record<Tone, string> = {
  violet: 'bg-gradient-to-br from-violet-500 to-indigo-600',
  sky: 'bg-gradient-to-br from-sky-400 to-cyan-600',
  emerald: 'bg-gradient-to-br from-emerald-400 to-teal-600',
  rose: 'bg-gradient-to-br from-rose-400 to-pink-600',
  amber: 'bg-gradient-to-br from-amber-400 to-orange-500',
  delft: 'bg-gradient-to-br from-delft-400 to-delft-700',
  slate: 'bg-gradient-to-br from-slate-500 to-slate-700',
}
const glows: Record<Tone, string> = {
  violet: 'shadow-[0_14px_28px_-14px_rgba(109,40,217,0.8)]',
  sky: 'shadow-[0_14px_28px_-14px_rgba(2,132,199,0.8)]',
  emerald: 'shadow-[0_14px_28px_-14px_rgba(5,150,105,0.8)]',
  rose: 'shadow-[0_14px_28px_-14px_rgba(225,29,72,0.8)]',
  amber: 'shadow-[0_14px_28px_-14px_rgba(217,119,6,0.8)]',
  delft: 'shadow-[0_14px_28px_-14px_rgba(42,75,209,0.8)]',
  slate: 'shadow-[0_14px_28px_-14px_rgba(15,23,42,0.7)]',
}
export const tones = Object.fromEntries((Object.keys(grads) as Tone[]).map((k) => [k, `${grads[k]} ${glows[k]}`])) as Record<Tone, string>
const pastels: Record<Tone, string> = {
  violet: 'bg-violet-50 text-violet-600 dark:bg-violet-400/15 dark:text-violet-300',
  sky: 'bg-sky-50 text-sky-600 dark:bg-sky-400/15 dark:text-sky-300',
  emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-400/15 dark:text-emerald-300',
  rose: 'bg-rose-50 text-rose-600 dark:bg-rose-400/15 dark:text-rose-300',
  amber: 'bg-amber-50 text-amber-600 dark:bg-amber-400/15 dark:text-amber-300',
  delft: 'bg-delft-50 text-delft-600 dark:bg-delft-400/15 dark:text-delft-300',
  slate: 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300',
}
/** Liste satırlarındaki küçük ikon kutusu: açık renk zemin, renkli ikon */
export function IconBadge({ tone, children, className }: { tone: Tone; children: ReactNode; className?: string }) {
  return <span className={cx('grid h-11 w-11 shrink-0 place-items-center rounded-2xl', pastels[tone], className)}>{children}</span>
}

export function Chip({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cx('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold', className)}>{children}</span>
}

export function ArtBadge({ art }: { art: string }) {
  if (!art) return null
  return (
    <Chip className={art === 'het' ? 'bg-amber-100 text-amber-800 dark:bg-amber-400/15 dark:text-amber-300' : 'bg-delft-100 text-delft-800 dark:bg-delft-400/15 dark:text-delft-200'}>
      {art}
    </Chip>
  )
}

export function Section({ title, sub, children, action }: { title: string; sub?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="mt-8">
      <div className="mb-3 flex items-end justify-between gap-3 px-1">
        <div className="min-w-0">
          <h2 className="text-[19px] font-bold leading-tight text-slate-900 dark:text-white">{title}</h2>
          {sub && <p className="mt-0.5 text-[14px] text-slate-500 dark:text-slate-400">{sub}</p>}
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
      <div className="animate-fade absolute inset-0 bg-slate-950/40 backdrop-blur-sm" />
      <div onClick={(e) => e.stopPropagation()} className="animate-rise pb-safe relative max-h-[88vh] w-full max-w-xl overflow-y-auto rounded-t-[28px] bg-white p-5 sm:rounded-[28px] dark:bg-night-2">
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-slate-900/10 dark:bg-white/15" />
        {children}
      </div>
    </div>,
    document.body,
  )
}

export function Say({ text }: { text: string }) {
  // Büyük H (boğaz sesi) vurgulanır
  return (
    <span className="font-mono text-[15px] text-slate-500 dark:text-slate-400">
      [
      {text.split('').map((ch, i) =>
        ch === 'H' ? <b key={i} className="text-delft-600 dark:text-delft-300">H</b> : ch,
      )}
      ]
    </span>
  )
}
