import { shuffle, type Rng } from '../../engine/rng'
import type { GateItem, Lesson } from './types'
/** A gate question as data. No wrong options means the learner types a number. */
export interface BankItem { ask: string; answer: string; wrong: string[]; because: string }
export interface RawLesson extends Omit<Lesson, 'id' | 'widget' | 'gate' | 'reading'> {
  reading: { title: string; by: string; what: string; why: string }[]
  bank: BankItem[]
}
export function parseAnswer(raw: string): number | null {
  const s = raw.trim().replace(/[−–]/g, '-').replace(/^(-?\d+),(\d+)$/, '$1.$2'), n = String.raw`-?(?:\d+\.?\d*|\.\d+)`
  const m = s.match(new RegExp(`^(${n})(?:\\s*/\\s*(${n}))?$`))
  if (!m) return null
  const v = Number(m[1]) / (m[2] === undefined ? 1 : Number(m[2]))
  return Number.isFinite(v) ? v : null
}
export const near = (a: number, b: number) => Math.abs(a - b) <= Math.max(0.005, Math.abs(b) * 0.01)

/** Deals questions like a deck of cards, so none repeats until all have been seen. */
export function hydrate(id: string, l: RawLesson): Lesson {
  let deck: BankItem[] = []
  const make = (r: Rng): GateItem => {
    if (!deck.length) deck = shuffle(r, l.bank)
    const q = deck.pop()!, check = { kind: 'bank', nums: [] }
    if (!q.wrong.length) { const answer = parseAnswer(q.answer)!; return { ask: q.ask, answer, tolerance: Math.max(0.005, Math.abs(answer) * 0.01), because: q.because, check } }
    const options = shuffle(r, [q.answer, ...q.wrong])
    return { ask: q.ask, options, answer: options.indexOf(q.answer), tolerance: 0, because: q.because, check }
  }
  return { ...l, id, reading: l.reading.map(x => ({ ...x, url: `https://scholar.google.com/scholar?q=${encodeURIComponent(`${x.title} ${x.by}`)}` })), gate: { note: 'Answer three in a row to pass.', revisit: l.recall.length ? l.recall.slice(0, 2).map(x => x.concept) : [id], make } }
}
