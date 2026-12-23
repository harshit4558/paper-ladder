import type { Graph } from './graph'

/** shown: answered or passed directly. assumed: inferred from something harder. */
export type State = 'shown' | 'assumed' | 'missing'
export interface Mark { state: State; passes?: number; passedAt?: number }
export type Progress = Record<string, Mark>

const DAY = 86_400_000
const REVIEW_DAYS = [3, 10, 30]
export const isKnown = (p: Progress, id: string) => p[id]?.state === 'shown' || p[id]?.state === 'assumed'

/** Ask whatever settles the most concepts whichever way the answer goes. */
export function nextQuestion(g: Graph, p: Progress): string | null {
  const undecided = g.concepts.filter(c => c.question && !p[c.id]).map(c => c.id)
  const left = new Set(undecided)
  const count = (s: Set<string>) => [...s].filter(x => left.has(x)).length
  let best: string | null = null, bestScore = -1
  for (const id of undecided) {
    const down = count(g.below(id)), up = count(g.above(id))
    const score = Math.min(down, up) * 100 + down + up
    if (score > bestScore) { best = id; bestScore = score }
  }
  return best
}

export function answerPlacement(g: Graph, p: Progress, id: string, right: boolean): Progress {
  const next = { ...p }
  next[id] = { state: right ? 'shown' : 'missing' }
  for (const x of right ? g.below(id) : g.above(id))
    if (!next[x]) next[x] = { state: right ? 'assumed' : 'missing' }
  return next
}

/** Everything still to learn, in an order that never skips a prerequisite. */
export const climb = (g: Graph, p: Progress) => g.order().filter(id => id !== 'paper' && !isKnown(p, id))
export const ready = (g: Graph, p: Progress, id: string) => g.get(id).needs.every(n => isKnown(p, n.id))

export function passGate(p: Progress, id: string, now: number): Progress {
  return { ...p, [id]: { state: 'shown', passes: (p[id]?.passes ?? 0) + 1, passedAt: now } }
}
export function reviewDue(m: Mark | undefined, now: number): boolean {
  if (m?.passedAt === undefined || !m.passes) return false
  const wait = REVIEW_DAYS[m.passes - 1]
  return wait !== undefined && now >= m.passedAt + wait * DAY
}

export const GATE_STREAK = 3
export const nextStreak = (streak: number, right: boolean) => (right ? streak + 1 : 0)

const RANK = { missing: 0, assumed: 1, shown: 2 }
/** Joins progress from two devices. Nothing learned on either is lost. */
export function merge(a: Progress, b: Progress): Progress {
  const out = { ...a }
  for (const [id, m] of Object.entries(b)) {
    const o = out[id]
    if (!o || (m.passedAt ?? -1) > (o.passedAt ?? -1) || ((m.passedAt ?? -1) === (o.passedAt ?? -1) && RANK[m.state] > RANK[o.state])) out[id] = { ...m, ...(o?.passes || m.passes ? { passes: Math.max(o?.passes ?? 0, m.passes ?? 0) } : {}) }
  }
  return out
}
