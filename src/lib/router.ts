// Basit yönlendirici: Android geri tuşu ve iOS kaydırma-geri ile uyumlu.
import { useSyncExternalStore } from 'react'

export type Tab = 'home' | 'practice' | 'audio' | 'dict' | 'me'

export type SessionMode = 'day' | 'review' | 'exam' | 'pairs' | 'difficult' | 'resume'

export type Route =
  | { name: 'tabs'; tab: Tab }
  | { name: 'session'; mode: SessionMode; day?: number; testKey?: string; from?: number; to?: number; all?: boolean }
  | { name: 'lesson'; id: string }
  | { name: 'listen' }
  | { name: 'speak' }
  | { name: 'item'; id: string }
  /** Sözlükte bir kapıdan girilen liste (harf, tür, durum, konu ya da favoriler) */
  | { name: 'wordlist'; letter?: string; pos?: string; status?: string; cat?: string; fav?: boolean }
  /** Pratik › Mini dersler listesi */
  | { name: 'lessons' }
  /** Bugün › Haftanın planı (alt menüde Bugün seçili kalır) */
  | { name: 'plan' }

let stack: Route[] = [{ name: 'tabs', tab: 'home' }]
let ignorePops = 0
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

if (typeof window !== 'undefined') {
  history.replaceState({ depth: 0 }, '')
  window.addEventListener('popstate', () => {
    if (ignorePops > 0) {
      ignorePops--
      return
    }
    if (stack.length > 1) {
      stack = stack.slice(0, -1)
      emit()
    }
  })
}

export function navigate(r: Route) {
  if (r.name === 'tabs') {
    stack = [r]
    emit()
    window.scrollTo(0, 0)
    return
  }
  stack = [...stack, r]
  history.pushState({ depth: stack.length - 1 }, '')
  emit()
  window.scrollTo(0, 0)
}

export function back() {
  if (stack.length > 1) history.back()
  else navigate({ name: 'tabs', tab: 'home' })
}

/** Oturum bitince sekmeye dön (geçmişi temizler) */
export function goTab(tab: Tab) {
  const depth = stack.length - 1
  stack = [{ name: 'tabs', tab }]
  if (depth > 0) {
    ignorePops++
    history.go(-depth)
  }
  emit()
  window.scrollTo(0, 0)
}

export function useRoute(): Route {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => stack[stack.length - 1],
  )
}
