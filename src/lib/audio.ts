// Ses çalma: önce üretilmiş MP3 (Microsoft nöral ses), olmazsa tarayıcının kendi sesi.
import { audioFile, type Voice } from './hash'
import { getState } from './store'

const player = typeof Audio !== 'undefined' ? new Audio() : null
let lastVoice: Voice = 'M'
let token = 0

function pickVoice(prefer?: Voice): Voice {
  if (prefer) return prefer
  const v = getState().settings.voice
  if (v !== 'mix') return v
  // HVPT: kadın ve erkek ses dönüşümlü → kulak farklı konuşuculara alışır
  lastVoice = lastVoice === 'F' ? 'M' : 'F'
  return lastVoice
}

export interface PlayOpts {
  voice?: Voice
  slow?: boolean
  kind?: 'word' | 'sentence'
}

export function stopAudio() {
  token++
  player?.pause()
  if ('speechSynthesis' in window) speechSynthesis.cancel()
}

/** Metni seslendirir. Bitince resolve olur. */
export function play(text: string, opts: PlayOpts = {}): Promise<void> {
  stopAudio()
  const my = ++token
  const voice = opts.kind === 'sentence' && !opts.voice ? pickVoice() : pickVoice(opts.voice)
  const rate = (opts.slow ? 0.7 : 1) * getState().settings.speed
  const src = import.meta.env.BASE_URL + audioFile(text, voice)
  return new Promise((resolve) => {
    if (!player) return resolve()
    player.src = src
    player.playbackRate = rate
    ;(player as HTMLAudioElement & { preservesPitch?: boolean }).preservesPitch = true
    player.onended = () => resolve()
    player.onerror = () => {
      if (my !== token) return resolve()
      speak(text, 'nl-NL', rate).then(resolve)
    }
    player.play().catch(() => {
      // Otomatik oynatma engellendi (iOS ilk dokunuştan önce) → sessizce geç
      resolve()
    })
  })
}

/** Tarayıcı TTS (yedek ve Türkçe okuma için) */
export function speak(text: string, lang: 'nl-NL' | 'tr-TR', rate = 1): Promise<void> {
  return new Promise((resolve) => {
    if (!('speechSynthesis' in window)) return resolve()
    const u = new SpeechSynthesisUtterance(text)
    u.lang = lang
    u.rate = rate
    const v = speechSynthesis.getVoices().find((x) => x.lang.replace('_', '-').startsWith(lang.slice(0, 2)))
    if (v) u.voice = v
    u.onend = () => resolve()
    u.onerror = () => resolve()
    speechSynthesis.speak(u)
    setTimeout(resolve, 6000)
  })
}

// ---- Kısa efekt sesleri (dosya gerektirmez) ----
let ctx: AudioContext | null = null
function tone(freqs: number[], dur = 0.09, type: OscillatorType = 'sine', gain = 0.06) {
  if (!getState().settings.sfx) return
  try {
    ctx ??= new AudioContext()
    let t = ctx.currentTime
    for (const f of freqs) {
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.type = type
      o.frequency.value = f
      g.gain.setValueAtTime(gain, t)
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur * 1.6)
      o.connect(g).connect(ctx.destination)
      o.start(t)
      o.stop(t + dur * 1.7)
      t += dur
    }
  } catch {
    /* yok say */
  }
}

export const sfx = {
  correct: () => tone([660, 880], 0.08, 'sine', 0.05),
  wrong: () => tone([220, 180], 0.11, 'triangle', 0.05),
  done: () => tone([523, 659, 784, 1046], 0.1, 'sine', 0.05),
  tap: () => tone([440], 0.03, 'sine', 0.02),
  /** Zil: bildirim sorusu açılırken iki nazik "ding" */
  bell: () => {
    tone([1318, 1046], 0.16, 'sine', 0.05)
    setTimeout(() => tone([1318, 1046], 0.16, 'sine', 0.035), 520)
  },
}

export function haptic(pattern: number | number[] = 12) {
  if ('vibrate' in navigator) navigator.vibrate(pattern)
}
