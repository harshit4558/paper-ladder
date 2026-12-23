import { useSyncExternalStore } from 'react'
import { bookId } from './data/current'
import { merge, type Progress } from './engine/progress'
import { bookKey, books, progressKey, removeBook, saveBook, type Book } from './library'
import { adopt, onSave } from './store'
/** The server adds this tag to the page it sends. The free static copy has no server, and everything stays in the browser. */
export const online = !!document.querySelector('meta[name="paper-ladder-server"]')
export interface RemoteJob { id: string; kind: 'ladder' | 'lesson'; status: 'queued' | 'running' | 'done' | 'failed'; step: 0 | 1 | 2 | 3; found: string[]; part: string; error: string | null; book: string | null; concept: string | null }
export interface Me { ready: boolean; writes: boolean; user: { name: string; admin: boolean } | null; job: RemoteJob | null; links: Record<string, string>; trouble: string }
let me: Me = { ready: !online, writes: false, user: null, job: null, links: {}, trouble: '' }
const subs = new Set<() => void>(), set = (x: Partial<Me>) => { me = { ...me, ...x }; subs.forEach(f => f()) }
export const useMe = () => useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f) } }, () => me)

export async function api<T>(method: string, path: string, body?: unknown): Promise<T> {
  let r: Response
  try { r = await fetch(`api${path}`, { method, ...(body instanceof Blob ? { body, headers: { 'content-type': 'application/pdf' } } : body === undefined ? {} : { body: JSON.stringify(body), headers: { 'content-type': 'application/json' } }) }) } catch { throw new Error('We couldn’t reach the server. Check your connection and try again.') }
  const x = await r.json().catch(() => null); if (r.ok) return x as T
  if (r.status === 401 && me.user && path !== '/me') set({ user: null })
  throw new Error(x?.error ?? 'Something went wrong. Try again.')
}

const SYNCED = 'paper-ladder:synced', read = (k: string) => { try { return JSON.parse(localStorage.getItem(k) ?? 'null') } catch { return null } }
type Saved = { progress: Progress; placed: boolean }
/** Brings this browser and the account to the same state. */
export async function sync() {
  if (!me.user) return
  const far = await api<{ books: { book: Book; link: string | null }[]; progress: Record<string, Saved> }>('GET', '/data'), had = new Set<string>(read(SYNCED) ?? []), there = new Map(far.books.map(b => [b.book.id, b.book]))
  const before = localStorage.getItem(bookKey(bookId)); let gone = false
  for (const b of books()) {
    const r = there.get(b.id)
    if (!r && had.has(b.id)) { removeBook(b.id); gone ||= b.id === bookId; continue } // deleted on another device
    if (!r || Object.keys(b.lessons).some(k => !r.lessons[k])) there.set(b.id, (await api<{ book: Book }>('PUT', '/books', b)).book)
  }
  for (const b of there.values()) saveBook(b)
  for (const id of ['transformer', ...there.keys()]) {
    const here = read(progressKey(id)) as Saved | null, r = far.progress[id]
    if (!here && !r) continue
    const both = { progress: merge(r?.progress ?? {}, here?.progress ?? {}), placed: !!(r?.placed || here?.placed) }
    if (JSON.stringify(both) !== JSON.stringify(r)) await api('PUT', `/progress/${id}`, both)
    localStorage.setItem(progressKey(id), JSON.stringify(both)); if (id === bookId) adopt(both)
  }
  localStorage.setItem(SYNCED, JSON.stringify([...there.keys()])); set({ links: Object.fromEntries(far.books.filter(b => b.link).map(b => [b.book.id, b.link!])), trouble: '' })
  if (gone || before !== localStorage.getItem(bookKey(bookId)) && bookId !== 'transformer') location.reload() // the open ladder changed
}
export async function refresh() {
  if (!online) return
  try { const x = await api<Pick<Me, 'writes' | 'user' | 'job'>>('GET', '/me'); set({ ...x, ready: true }); await sync() } catch (e) { set({ ready: true, trouble: (e as Error).message }) }
}
let timer = 0, clear = false
onSave((s, reset) => { // send progress shortly after it changes
  if (!me.user) return
  clear ||= reset; clearTimeout(timer)
  timer = window.setTimeout(() => { const r = clear; clear = false; api('PUT', `/progress/${bookId}`, { ...s, ...(r && { reset: true }) }).then(() => set({ trouble: '' }), e => { clear ||= r; set({ trouble: `Your progress is saved here but not in your account yet. ${e.message}` }) }) }, 400)
})
/** Signing out leaves nothing behind, so a shared computer is safe. Everything is stored first, or nothing is removed. */
export async function signOut() { clearTimeout(timer); await sync(); await api('POST', '/leave'); wipe() }
export function wipe() { for (const b of books()) removeBook(b.id); localStorage.removeItem(progressKey('transformer')); localStorage.removeItem(SYNCED); location.hash = '#'; location.reload() }
export async function forget(id: string) { if (me.user) await api('DELETE', `/books/${id}`); localStorage.setItem(SYNCED, JSON.stringify(((read(SYNCED) ?? []) as string[]).filter(x => x !== id))); removeBook(id) }
export async function share(id: string, on: boolean) { const { link } = await api<{ link?: string }>(on ? 'POST' : 'DELETE', `/books/${id}/share`), { [id]: _, ...rest } = me.links; void _; set({ links: link ? { ...rest, [id]: link } : rest }) }
/** Checks on work the server is doing until it ends. */
export async function follow(id: string, tell: (j: RemoteJob) => void, signal: AbortSignal): Promise<RemoteJob> {
  for (let misses = 0; ;) {
    if (signal.aborted) throw new Error('Stopped.')
    try { const j = await api<RemoteJob>('GET', `/jobs/${id}`); misses = 0; if (signal.aborted) continue; tell(j); if (j.status === 'done') { set({ job: null }); return j } if (j.status === 'failed') { set({ job: null }); throw Object.assign(new Error(j.error ?? 'It didn’t finish. Try again.'), { final: true }) } }
    catch (e) { if ((e as { final?: boolean }).final || ++misses > 5) throw e }
    await new Promise(f => setTimeout(f, 1200))
  }
}
