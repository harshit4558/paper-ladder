export const words = ['The', 'animal', 'was', 'tired', 'so', 'it', 'slept'] as const
// Hand-made for teaching: [is a living thing, is a state, is an action]
const keys = [[0, 0, 0], [3, 0, 0], [0, 0.6, 0.6], [0, 3, 0], [0, 0, 0], [1, 0, 0], [0.4, 0.6, 3]]
export const asks: Record<number, { q: number[]; says: string }> = {
  5: { q: [1.3, 0.1, 0], says: '“it” is looking for a living thing' }, 3: { q: [1.2, 0.5, 0], says: '“tired” is looking for who is tired' }, 6: { q: [1, 0.9, 0], says: '“slept” is looking for who slept, and why' },
}
export const softmaxOf = (x: number[]) => { const m = Math.max(...x), e = x.map(v => Math.exp(v - m)), s = e.reduce((a, b) => a + b, 0); return e.map(v => v / s) }
export const attend = (at: number, sharp = 1) => softmaxOf(keys.map(k => sharp * k.reduce((s, v, i) => s + v * asks[at]!.q[i]!, 0)))
