import { describe, expect, it } from 'vitest'
import { Graph } from '../src/engine/graph'
import { descend, EDGE, hill, isFlat, lowest } from '../src/engine/hill'
import { ladder } from '../src/data/concepts'
import { paper } from '../src/data/paper'
import { answerPlacement, climb, isKnown, nextQuestion, nextStreak, passGate, ready, reviewDue, type Progress } from '../src/engine/progress'

const c = (id: string, ...needs: string[]) => ({ id, title: id, formula: '', line: '', inPaper: '', needs: needs.map(n => ({ id: n, why: 'x' })) })
/** Simulate someone who knows exactly `known`. */
function place(known: Set<string>) {
  let p: Progress = {}, asked = 0
  for (let q = nextQuestion(ladder, p); q; q = nextQuestion(ladder, p)) { p = answerPlacement(ladder, p, q, known.has(q)); asked++ }
  return { p, asked }
}
const quizzed = ladder.concepts.filter(x => x.question).map(x => x.id)

describe('graph', () => {
  it('rejects loops, unknown links and repeated ids', () => {
    expect(() => new Graph([c('a', 'b'), c('b', 'a')])).toThrow(/Loop/)
    expect(() => new Graph([c('a', 'zzz')])).toThrow(/unknown/)
    expect(() => new Graph([c('a'), c('a')])).toThrow(/share/)
  })
  it('puts prerequisites first and gives every link a reason', () => {
    const o = ladder.order()
    for (const x of ladder.concepts) for (const n of x.needs) { expect(o.indexOf(n.id)).toBeLessThan(o.indexOf(x.id)); expect(n.why.length).toBeGreaterThan(15) }
  })
  it('makes every concept part of the way to the paper', () => expect(ladder.below('paper').size).toBe(ladder.concepts.length - 1))
  it('has four different options for every placement question', () => {
    for (const id of quizzed) { const q = ladder.get(id).question!; expect(new Set([q.right, ...q.wrong]).size).toBe(4) }
  })
  it('only uses real concepts in the reader', () => paper.sections.forEach(s => s.needs.forEach(n => ladder.get(n))))
})

describe('placement', () => {
  it('recovers exactly what a consistent learner knows, for every possible frontier', () => {
    const worst: number[] = []
    for (const id of quizzed) {
      const known = new Set([id, ...ladder.below(id)]), { p, asked } = place(known)
      for (const q of quizzed) expect(isKnown(p, q), `${id}: ${q}`).toBe(known.has(q))
      worst.push(asked)
    }
    console.log('questions asked: min', Math.min(...worst), 'max', Math.max(...worst))
    expect(Math.max(...worst)).toBeLessThan(quizzed.length)
  })
  it('handles a beginner and an expert', () => {
    const none = place(new Set()), all = place(new Set(quizzed))
    console.log('beginner', none.asked, 'expert', all.asked)
    expect(climb(ladder, none.p)).toHaveLength(quizzed.length)
    expect(climb(ladder, all.p)).toHaveLength(0)
  })
  it('always leaves a next step that is ready to learn', () => {
    let { p } = place(new Set(['vectors']))
    while (climb(ladder, p).length) { const n = climb(ladder, p)[0]!; expect(ready(ladder, p, n)).toBe(true); p = passGate(p, n, 0) }
  })
})

describe('the landscape', () => {
  it('always rolls downhill, stays on the map and comes to rest', () => {
    let best = 0, stuck = 0, uphill = 0
    for (let i = 0; i < 400; i++) {
      let x = ((i % 20) / 19 - 0.5) * 2 * EDGE, z = (Math.floor(i / 20) / 19 - 0.5) * 2 * EDGE, steps = 0
      while (!isFlat(x, z) && steps < 780) { const [a, b] = descend(x, z, 0.012); if (hill(a, b) > hill(x, z) + 1e-9) uphill++; x = a; z = b; steps++ }
      expect(Math.max(Math.abs(x), Math.abs(z))).toBeLessThanOrEqual(EDGE + 1e-6)
      if (hill(x, z) - lowest < 0.05) best++; else stuck++
    }
    expect(uphill).toBe(0)
    expect(best).toBeGreaterThan(60); expect(stuck).toBeGreaterThan(60) // both endings are worth seeing
  })
})

describe('gates and reviews', () => {
  it('resets the streak on a miss', () => expect([true, true, false, true].reduce(nextStreak, 0)).toBe(1))
  it('re-checks after 3, 10 and 30 days, then stops', () => {
    const d = 86_400_000; let p: Progress = {}, now = 0
    for (const wait of [3, 10, 30]) { p = passGate(p, 'dot', now); expect(reviewDue(p.dot, now + wait * d - 1)).toBe(false); now += wait * d; expect(reviewDue(p.dot, now)).toBe(true) }
    p = passGate(p, 'dot', now); expect(reviewDue(p.dot, now + 1000 * d)).toBe(false)
  })
})
