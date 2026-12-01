// FNV-1a 32-bit (UTF-8). scripts/generate_audio.py ile birebir aynı olmalı.
export function fnv1a(str: string): string {
  const bytes = new TextEncoder().encode(str)
  let h = 0x811c9dc5
  for (const b of bytes) {
    h ^= b
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h.toString(16).padStart(8, '0')
}

export type Voice = 'F' | 'M' | 'C'

export function audioFile(text: string, voice: Voice): string {
  return `audio/${fnv1a(`${voice}|${text}`)}.mp3`
}
