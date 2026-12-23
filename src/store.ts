import { useSyncExternalStore } from 'react'
import type { Progress } from './engine/progress'

const KEY = 'paper-ladder:transformer:v1'
interface Saved { progress: Progress; placed: boolean }
const empty: Saved = { progress: {}, placed: false }
function load(): Saved {
  try {
    const x = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    return x && typeof x.progress === 'object' && x.progress ? { progress: x.progress, placed: !!x.placed } : empty
  } catch { return empty }
}
let state = load()
const subs = new Set<() => void>()
export function save(next: Partial<Saved>) {
  state = { ...state, ...next }
  try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* private browsing: progress lasts for this visit */ }
  subs.forEach(f => f())
}
export const reset = () => save(empty)
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }
export const useSaved = () => useSyncExternalStore(subscribe, () => state)

const onHash = (f: () => void) => { addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }
export const useRoute = () => useSyncExternalStore(onHash, () => location.hash.replace(/^#\/?/, ''))

const mq = matchMedia('(prefers-reduced-motion: reduce)')
export const useStill = () => useSyncExternalStore(f => { mq.addEventListener('change', f); return () => mq.removeEventListener('change', f) }, () => mq.matches)

/** What the 3D camera should look at. Changed many times a second, so it lives outside React. */
export const view = { rung: 0, px: 0, py: 0, wake: () => {} }
export function look(rung: number) { view.rung = rung; view.wake() }
