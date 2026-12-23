import katex from 'katex'
import { graphOf } from '../data/current'
import type { Book } from '../library'
import { BookFile, type Draft } from './schema'

export const MAX_CONCEPTS = 20
/** Removes web links and any maths that would not display, everywhere in the text. */
export function clean<T>(x: T): T {
  if (typeof x === 'string') return x.replace(/https?:\/\/\S+/g, '').replace(/\$\$([\s\S]+?)\$\$|\$([^$]+?)\$/g, (all, a, b) => { try { katex.renderToString(a ?? b, { throwOnError: true, strict: 'ignore' }); return all } catch { return a ?? b } }) as T
  if (Array.isArray(x)) return x.map(clean) as T
  if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, clean(v)])) as T
  return x
}
const slug = (s: string) => { const id = s.toLowerCase().replace(/[^a-z0-9]/g, ''); return id === 'paper' ? 'thepaper' : id }
/** Repairs that need no judgement: tidy ids, and drop links that point nowhere. */
export function tidy(d: Draft): Draft {
  const concepts = clean(d.concepts).map(c => ({ ...c, id: slug(c.id) })), ids = new Set(concepts.map(c => c.id))
  return { ...d, paper: clean(d.paper), concepts: concepts.map(c => ({ ...c, needs: [...new Map(c.needs.map(n => [slug(n.id), { ...n, id: slug(n.id) }])).values()].filter(n => ids.has(n.id) && n.id !== c.id) })),
    sections: clean(d.sections).map(x => ({ ...x, needs: [...new Set(x.needs.map(slug))].filter(n => ids.has(n)) })) }
}
/** Everything wrong with a ladder, in words Claude can act on. */
export function problems(d: Draft): string[] {
  const out: string[] = [], ids = d.concepts.map(c => c.id)
  if (ids.length < 6 || ids.length > MAX_CONCEPTS) out.push(`There are ${ids.length} concepts. Use between 6 and ${MAX_CONCEPTS}.`)
  ids.filter((x, i) => !x || ids.indexOf(x) !== i).forEach(x => out.push(`The id "${x}" is empty or used twice.`))
  for (const c of d.concepts) {
    const all = [c.question.right, ...c.question.wrong].map(x => x.trim().toLowerCase())
    if (c.question.wrong.length !== 3 || new Set(all).size !== 4) out.push(`The question for "${c.id}" needs one right answer and three different wrong ones.`)
    if (c.title.length > 48) out.push(`The title of "${c.id}" is too long. Use at most 48 characters.`)
  }
  if (!out.length) try {
    const g = graphOf({ concepts: d.concepts, paper: { ...d.paper, sections: [] } })
    if (g.height('paper') < 3) out.push('The ladder is too flat. Break ideas into steps that build on each other.')
  } catch (e) { out.push(`${(e as Error).message}. Prerequisite links must not form a loop.`) }
  if (d.sections.length < 3) out.push('Cover at least three sections of the paper.')
  return out
}
export function readFile(text: string): Book {
  let b: Book
  try { b = clean(BookFile.parse(JSON.parse(text))) as Book } catch { throw new Error('That file isn’t a Paper Ladder file, or it’s damaged.') }
  // Links were cleaned out above, so put back only the paper's own, which the schema limits to https.
  const { abs, html } = (JSON.parse(text) as Book).paper
  b.paper = { ...b.paper, abs, html }
  try {
    const g = graphOf(b)
    for (const x of b.paper.sections) x.needs.forEach(n => g.get(n))
    for (const [id, l] of Object.entries(b.lessons)) { g.get(id); l.recall.forEach(r => g.get(r.concept)); if (!l.bank.length) throw new Error('empty gate') }
  } catch { throw new Error('That ladder’s steps don’t fit together, so it can’t be opened.') }
  return b
}
