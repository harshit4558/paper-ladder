import type { Rng } from '../../engine/rng'
export interface GateItem { ask: string; options?: string[]; answer: number; tolerance: number; because: string; check: { kind: string; nums: number[] } }
export interface Lesson {
  id: string; minutes: number
  objectives: string[]
  recall: { concept: string; text: string }[]
  theory: { heading: string; body: string[] }[]
  widget?: 'vectors' | 'spread' | 'embeddings' | 'dot' | 'softmax' | 'attention'
  examples: { title: string; steps: string[] }[]
  problems: { level: 1 | 2 | 3 | 4 | 5; ask: string; answer: string }[]
  practice: { goal: string; starter: string; solution: string; expected: string }
  project: { goal: string; steps: string[]; deliver: string; judge: string[]; extend: string }
  reading: { title: string; by: string; url: string; what: string; why: string }[]
  research: string[]
  gate: { note: string; revisit: string[]; make: (r: Rng) => GateItem }
}
