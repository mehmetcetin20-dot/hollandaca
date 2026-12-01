export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)]

export function normalize(s: string) {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[.,!?;:"“”„()¿¡…]/g, '')
    .replace(/[’`]/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0
  const m = a.length
  const n = b.length
  if (!m) return n
  if (!n) return m
  let prev = Array.from({ length: n + 1 }, (_, i) => i)
  for (let i = 1; i <= m; i++) {
    const cur = [i]
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    }
    prev = cur
  }
  return prev[n]
}

export function similarity(a: string, b: string) {
  const x = normalize(a)
  const y = normalize(b)
  const max = Math.max(x.length, y.length) || 1
  return 1 - levenshtein(x, y) / max
}

export type Verdict = 'correct' | 'typo' | 'wrong'

/** Yazılı cevabı kontrol eder. Küçük yazım hatalarına tolerans gösterir. */
export function checkTyped(input: string, answers: string[]): Verdict {
  const x = normalize(input)
  if (!x) return 'wrong'
  let best: Verdict = 'wrong'
  for (const ans of answers) {
    const y = normalize(ans)
    if (x === y) return 'correct'
    const d = levenshtein(x, y)
    const tol = y.length >= 12 ? 3 : y.length >= 8 ? 2 : y.length >= 4 ? 1 : 0
    if (d <= tol) best = 'typo'
  }
  return best
}

/** Cümleyi kelime parçalarına böler (noktalama atılır). */
export function tokenize(s: string): string[] {
  return s
    .replace(/[.,!?;:]/g, '')
    .split(/\s+/)
    .filter(Boolean)
}
