import { useRef, useState } from 'react'
import { Camera, Check, Trash2 } from 'lucide-react'
import { updateSettings, useStore } from '../lib/store'
import { Emoji } from './Emoji'
import { Sheet, cx } from './ui'

/** Seçilebilir çizim avatarlar: Notionists (Zoish, CC0) — DiceBear ile üretildi, public/avatars/a01..a16.svg */
export const AVATARS = Array.from({ length: 16 }, (_, i) => `a${String(i + 1).padStart(2, '0')}`)
const avatarSrc = (id: string) => `${import.meta.env.BASE_URL}avatars/${id}.svg`

/** Profil resmi: kendi fotoğrafı, 3D avatar ya da adın baş harfi */
export function Avatar({ size = 48, ring = 3, className }: { size?: number; ring?: number; className?: string }) {
  const name = useStore((s) => s.settings.name)
  const avatar = useStore((s) => s.settings.avatar)
  const style = { width: size, height: size, boxShadow: `0 0 0 ${ring}px var(--avatar-ring, #fff), 0 10px 22px -10px rgba(28,61,136,0.8)` }
  if (avatar.startsWith('data:image/')) {
    return <img src={avatar} alt="Profil fotoğrafı" style={style} className={cx('shrink-0 rounded-full object-cover', className)} />
  }
  if (avatar.startsWith('avatar:')) {
    return <img src={avatarSrc(avatar.slice(7))} alt="Profil resmi" style={style} className={cx('shrink-0 rounded-full bg-delft-50 object-cover', className)} />
  }
  if (avatar.startsWith('emoji:')) {
    return (
      <span style={{ ...style, fontSize: size * 0.56 }} className={cx('grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-delft-50 to-delft-200 dark:from-delft-800 dark:to-delft-950', className)}>
        <Emoji e={avatar.slice(6)} className="h-[1.15em] w-[1.15em] align-middle" />
      </span>
    )
  }
  return (
    <span style={{ ...style, fontSize: size * 0.44 }} className={cx('font-display grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-delft-500 to-delft-800 font-semibold text-white', className)}>
      {(name || 'N').charAt(0).toLocaleUpperCase('tr')}
    </span>
  )
}

/** Fotoğrafı ortadan kare kırpıp 256 px JPEG'e küçültür (~20 KB) */
async function toSmallJpeg(file: File): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const s = Math.min(img.naturalWidth, img.naturalHeight)
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 256
    canvas.getContext('2d')!.drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, 256, 256)
    return canvas.toDataURL('image/jpeg', 0.82)
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** Avatara dokununca açılan seçim penceresi */
export function AvatarPicker({ open, onClose }: { open: boolean; onClose: () => void }) {
  const avatar = useStore((s) => s.settings.avatar)
  const fileRef = useRef<HTMLInputElement>(null)
  const [err, setErr] = useState<string | null>(null)
  const pick = (v: string) => { updateSettings({ avatar: v }); onClose() }

  return (
    <Sheet open={open} onClose={onClose}>
      <h2 className="font-display text-[26px] font-semibold">Profil resmi</h2>
      <p className="mt-1 text-[15px] text-slate-500 dark:text-slate-400">Fotoğraf sadece bu telefonda saklanır, hiçbir yere gönderilmez.</p>

      <button onClick={() => fileRef.current?.click()} className="tap mt-5 flex w-full items-center gap-3.5 rounded-[20px] bg-delft-50 p-4 text-left ring-1 ring-delft-100 dark:bg-white/5 dark:ring-white/10">
        <span className="grid h-12 w-12 place-items-center rounded-full bg-gradient-to-b from-[#2b59c3] to-delft-800 text-white"><Camera size={22} /></span>
        <div>
          <p className="font-semibold">Fotoğraf seç</p>
          <p className="text-[14px] text-slate-500 dark:text-slate-400">Galeriden ya da kamerayla</p>
        </div>
      </button>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={async (e) => {
          const f = e.target.files?.[0]
          e.target.value = ''
          if (!f) return
          try {
            setErr(null)
            pick(await toSmallJpeg(f))
          } catch {
            setErr('Bu fotoğraf açılamadı. Başka bir fotoğraf dene.')
          }
        }}
      />
      {err && <p className="mt-2 text-[14px] font-medium text-rose-600">{err}</p>}

      <p className="mt-6 px-1 text-[13px] font-bold uppercase tracking-[0.12em] text-slate-400">Ya da bir avatar seç</p>
      <div className="mt-3 grid grid-cols-4 gap-3">
        {AVATARS.map((a) => {
          const on = avatar === `avatar:${a}`
          return (
            <button
              key={a}
              onClick={() => pick(`avatar:${a}`)}
              aria-label={`Avatar ${a.slice(1)}`}
              className={cx('tap relative aspect-square rounded-full shadow-[0_8px_18px_-12px_rgba(33,76,169,0.6)] ring-1 ring-delft-900/[0.06]', on && 'ring-[3px] ring-delft-600 ring-offset-2 ring-offset-white dark:ring-delft-300 dark:ring-offset-night-2')}
            >
              <img src={avatarSrc(a)} alt="" className="h-full w-full rounded-full object-cover" />
              {on && <span className="absolute -right-0.5 -top-0.5 grid h-6 w-6 place-items-center rounded-full bg-delft-600 text-white"><Check size={14} strokeWidth={3} /></span>}
            </button>
          )
        })}
      </div>

      {avatar && (
        <button onClick={() => pick('')} className="tap mt-5 flex w-full items-center justify-center gap-2 py-3 text-[15px] font-semibold text-slate-500 dark:text-slate-400">
          <Trash2 size={17} /> Kaldır, adımın baş harfini kullan
        </button>
      )}
    </Sheet>
  )
}
