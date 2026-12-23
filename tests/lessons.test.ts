import { execFileSync } from 'node:child_process'
import katex from 'katex'
import { describe, expect, it } from 'vitest'
import { ladder } from '../src/data/concepts'
import { lessons } from '../src/data/lessons'
import { rng } from '../src/engine/rng'

const soft = (x: number[]) => { const m = Math.max(...x), e = x.map(v => Math.exp(v - m)), s = e.reduce((a, b) => a + b); return e.map(v => v / s) }
/** Works each answer out again from the raw numbers, a different way from the lesson. */
const solve: Record<string, (n: number[]) => number> = {
  dot: n => n[0]! * n[3]! + n[1]! * n[4]! + n[2]! * n[5]!,
  perp: ([o, y, x]) => (-x! * o!) / y!,
  softmax: ([add, a, b, c]) => soft([a!, b!, c!].map(v => add! + Math.log(v)))[0]!,
  slope: ([p]) => { const x = Math.log(p! / (1 - p!)), h = 1e-5; return (soft([x + h, 0])[0]! - soft([x - h, 0])[0]!) / (2 * h) },
  blend: n => n[0]! * n[3]! + n[1]! * n[4]! + n[2]! * n[5]!,
  distance: n => Math.sqrt((n[2]! - n[0]!) ** 2 + (n[3]! - n[1]!) ** 2),
  combine: n => n[0]! + n[1]! * n[2]!,
  sum: n => Math.sqrt(Array.from({ length: n[0]! }, () => n[1]!).reduce((a, b) => a + b, 0)),
  variance: n => (n[0]! ** 2 + n[1]! ** 2) / 2 - ((n[0]! + n[1]!) / 2) ** 2,
  lookup: n => n[1 + n[0]!]!,
  attend: n => { const w = soft([n[0]! * n[2]! + n[1]! * n[3]!, n[0]! * n[4]! + n[1]! * n[5]!]); return w[0]! * n[6]! + w[1]! * n[7]! },
}
const strings = (x: unknown): string[] => typeof x === 'string' ? [x] : Array.isArray(x) ? x.flatMap(strings) : x && typeof x === 'object' ? Object.values(x).flatMap(strings) : []
const maths = (s: string) => [...s.matchAll(/\$\$([\s\S]+?)\$\$|\$([^$]+?)\$/g)].map(m => (m[1] ?? m[2])!)

for (const [id, l] of Object.entries(lessons)) describe(id, () => {
  it('has all ten parts', () => {
    expect(l!.id).toBe(id); ladder.get(id)
    for (const part of [l!.objectives, l!.theory, l!.examples, l!.problems, l!.project.steps, l!.reading, l!.research]) expect(part.length).toBeGreaterThan(0)
    expect(new Set(l!.problems.map(p => p.level)).size).toBe(5)
    l!.gate.revisit.forEach(x => ladder.get(x))
    expect(l!.recall.map(x => x.concept).sort()).toEqual(ladder.get(id).needs.map(n => n.id).sort())
  })
  it('gives correct gate answers', () => {
    for (let seed = 0; seed < 2000; seed++) {
      const q = l!.gate.make(rng(seed))
      expect(Math.abs(q.answer - solve[q.check.kind]!(q.check.nums)), q.ask).toBeLessThan(0.002)
    }
  })
  it('runs its Python solution', () => expect(execFileSync('python3', ['-I', '-c', l!.practice.solution], { encoding: 'utf8' }).trim()).toBe(l!.practice.expected))
  it('has maths that renders', () => {
    const { practice, ...rest } = l!; void practice
    const all = [...strings(rest), ...Array.from({ length: 60 }, (_, i) => l!.gate.make(rng(i))).flatMap(q => [q.ask, q.because])]
    for (const m of all.flatMap(maths)) expect(() => katex.renderToString(m, { throwOnError: true, strict: 'ignore' }), m).not.toThrow()
  })
})
describe('placement questions', () => it('have maths that renders', () => { for (const m of strings(ladder.concepts).flatMap(maths)) katex.renderToString(m, { throwOnError: true }) }))
