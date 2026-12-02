import available from '../data/emoji3d.json'
import { cx } from './ui'

// Microsoft Fluent Emoji 3D (MIT lisansı) — public/emoji/<kod>.webp, 160 px.
// Sette olmayan emoji (bayraklar, bazı aile emojileri) telefonun kendi emojisiyle gösterilir.
const set = new Set(available as string[])

export const emojiCode = (e: string) =>
  [...e].map((c) => c.codePointAt(0)!).filter((c) => c !== 0xfe0f).map((c) => c.toString(16)).join('-')

/** Emojiyi her telefonda aynı görünen 3D resim olarak gösterir. Boyutu yazı boyutuna göre ayarlanır (1em). */
export function Emoji({ e, className }: { e: string; className?: string }) {
  const code = emojiCode(e)
  if (!set.has(code)) return <span className={className}>{e}</span>
  return (
    <img
      src={`${import.meta.env.BASE_URL}emoji/${code}.webp`}
      alt={e}
      draggable={false}
      loading="lazy"
      decoding="async"
      className={cx('inline-block h-[1.2em] w-[1.2em] select-none object-contain align-[-0.25em]', className)}
    />
  )
}
