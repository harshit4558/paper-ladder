import { useSyncExternalStore } from 'react'
import { bookId } from './data/current'
import type { Progress } from './engine/progress'
import { progressKey } from './library'

const KEY = progressKey(bookId)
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
  subs.forEach(f => f()); tell(state, next === empty)
}
export const reset = () => save(empty)
let tell: (s: Saved, reset: boolean) => void = () => {}
export const onSave = (f: typeof tell) => { tell = f }
/** Takes progress that came from the account, without sending it straight back. */
export function adopt(s: Saved) { state = s; subs.forEach(f => f()) }
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }
export const useSaved = () => useSyncExternalStore(subscribe, () => state)

const onHash = (f: () => void) => { addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }
export const useRoute = () => useSyncExternalStore(onHash, () => location.hash.slice(1))

const mq = matchMedia('(prefers-reduced-motion: reduce)')
export const useStill = () => useSyncExternalStore(f => { mq.addEventListener('change', f); return () => mq.removeEventListener('change', f) }, () => mq.matches)

/** Where the 3D world should be heading. Changes many times a second, so it lives outside React.
 *  stage: 0 storm, 1 ladder, 2 attention, 3 landscape, 4 the paper. */
export const view = { stage: 0, rung: 0, px: 0, py: 0, word: 5, figure: 0, shape: '', mood: 0, turn: 0, spin: 0, wake: () => {} }
/** Where it is right now, eased by the camera rig. */
export const now = { stage: 0, rung: 0, figure: 0 }
export function look(rung: number, stage = 1) { view.rung = rung; view.stage = stage; view.figure = 0; view.wake() }
/** Shapes the swarm into a figure from ui/figures.ts. The mood picks the colour of the sky. */
export function figure(shape: string, mood: number) { view.figure = 1; view.mood = mood; view.shape = shape; send('figure'); view.wake() }
/** Messages between the page and the 3D world. */
export const bus = new EventTarget()
export const send = (name: string, detail?: unknown) => bus.dispatchEvent(new CustomEvent(name, { detail }))
