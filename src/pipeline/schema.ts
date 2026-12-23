import { z } from 'zod'
z.config({ jitless: true }) // the site's security rules forbid building code from text
const s = z.string()
export const Question = z.object({ ask: s, right: s, wrong: z.array(s), because: s })
export const Draft = z.object({
  paper: z.object({ readable: z.boolean(), problem: s.describe('If readable is false, one sentence saying why. Otherwise empty.'), title: s, authors: s.describe('Short form, such as "He and three co-authors"'), year: z.number().int().describe('0 if unknown') }),
  concepts: z.array(z.object({ id: s, title: s, formula: s, line: s, needs: z.array(z.object({ id: s, why: s })), inPaper: s, question: Question })),
  sections: z.array(z.object({ n: s, title: s, needs: z.array(s), plain: s, look: s })),
})
export type Draft = z.infer<typeof Draft>
export const Review = z.object({
  answers: z.array(z.object({ id: s, choice: s.describe('The letter, or NONE when no option or more than one option is correct') })),
  links: z.array(z.object({ from: s, to: s, verdict: z.enum(['needed', 'helpful', 'wrong']) })),
})
export const Rewrite = z.object({ questions: z.array(Question.extend({ id: s })) })
export const Solved = z.object({ answers: z.array(z.object({ n: z.number().int(), answer: s.describe('The letter, a plain number, or NONE') })) })
const steps = z.array(s)
export const LessonDraft = z.object({
  minutes: z.number().int(), objectives: steps, recall: z.array(z.object({ concept: s, text: s })),
  theory: z.array(z.object({ heading: s, body: steps })),
  examples: z.array(z.object({ title: s, steps })),
  problems: z.array(z.object({ level: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]), ask: s, answer: s })),
  practice: z.object({ goal: s, starter: s, solution: s, expected: s }),
  project: z.object({ goal: s, steps, deliver: s, judge: steps, extend: s }),
  reading: z.array(z.object({ title: s, by: s, what: s, why: s })),
  research: steps,
  bank: z.array(z.object({ ask: s, answer: s, wrong: steps, because: s })),
})
const PaperInfo = z.object({ title: s, authors: s, year: z.number(), abs: z.string().regex(/^https:\/\//).optional(), html: z.string().regex(/^https:\/\//).optional(), sections: z.array(z.object({ n: s, title: s, anchor: s.optional(), needs: steps, plain: s, look: s })) })
/** A saved ladder file. Files come from anywhere, so nothing in one is trusted. */
export const BookFile = z.object({ v: z.literal(1), id: z.string().regex(/^p[0-9a-f]{12}$/), paper: PaperInfo, concepts: z.array(z.object({ id: z.string().regex(/^[a-z0-9]+$/), title: s, formula: s, line: s, needs: z.array(z.object({ id: s, why: s })), inPaper: s, question: Question.optional() })).min(1).max(20), lessons: z.record(s, LessonDraft), notes: steps, cost: z.number() })
