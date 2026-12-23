import type { Concept } from './engine/graph'
import type { PaperInfo } from './data/paper'
import type { RawLesson } from './data/lessons/bank'
export interface Book { v: 1; id: string; paper: PaperInfo; concepts: Concept[]; lessons: Record<string, RawLesson>; notes: string[]; cost: number }

const CURRENT = 'paper-ladder:current'
export const bookKey = (id: string) => `paper-ladder:book:${id}`
export const progressKey = (id: string) => `paper-ladder:${id}:v1`
const read = (k: string) => { try { return localStorage.getItem(k) } catch { return null } }
export const currentId = () => read(CURRENT) ?? 'transformer'

export function books(): Book[] {
  const out: Book[] = []
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)!
      if (k.startsWith(bookKey(''))) try { out.push(JSON.parse(localStorage.getItem(k)!)) } catch { /* skip a damaged one */ }
    }
  } catch { /* storage is blocked */ }
  return out.sort((a, b) => a.paper.title.localeCompare(b.paper.title))
}
/** Throws a readable error when the browser has no room left. */
export function saveBook(b: Book) {
  try { localStorage.setItem(bookKey(b.id), JSON.stringify(b)) } catch { throw new Error('This browser has no room left to save it. Delete a paper you’ve finished with, then try again.') }
}
export function addLesson(id: string, concept: string, lesson: RawLesson, cost: number) {
  const b = JSON.parse(localStorage.getItem(bookKey(id))!) as Book
  saveBook({ ...b, cost: b.cost + cost, lessons: { ...b.lessons, [concept]: lesson } })
}
export function removeBook(id: string) { localStorage.removeItem(bookKey(id)); localStorage.removeItem(progressKey(id)); if (currentId() === id) localStorage.removeItem(CURRENT) }
export function openBook(id: string, hash: string) {
  if (id === currentId()) { location.hash = hash; return }
  localStorage.setItem(CURRENT, id); location.hash = hash; location.reload()
}

const KEY = 'paper-ladder:key'
let memory = ''
/** The key stays in this tab. Closing the tab forgets it. */
export const apiKey = { get: () => { try { return sessionStorage.getItem(KEY) ?? memory } catch { return memory } }, set: (k: string) => { memory = k; try { k ? sessionStorage.setItem(KEY, k) : sessionStorage.removeItem(KEY) } catch { /* memory only */ } } }
