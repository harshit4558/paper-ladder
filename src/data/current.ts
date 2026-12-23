/** The paper being climbed right now. It is read once at load, so switching papers reloads the page. */
import { Graph, type Concept } from '../engine/graph'
import { bookKey, currentId, type Book } from '../library'
import { ladder as example } from './concepts'
import { lessons as exampleLessons } from './lessons'
import { hydrate } from './lessons/bank'
import type { Lesson } from './lessons/types'
import { paper as examplePaper, type PaperInfo } from './paper'

function open(): { id: string; ladder: Graph; lessons: Record<string, Lesson | undefined>; paper: PaperInfo; mine: boolean } {
  const id = currentId()
  if (id !== 'transformer') try {
    const b = JSON.parse(localStorage.getItem(bookKey(id))!) as Book
    return { id, mine: true, ladder: graphOf(b), paper: b.paper, lessons: Object.fromEntries(Object.entries(b.lessons).map(([k, l]) => [k, hydrate(k, l)])) }
  } catch { /* a missing or damaged ladder falls back to the example */ }
  return { id: 'transformer', mine: false, ladder: example, lessons: exampleLessons, paper: examplePaper }
}
/** Adds the paper itself on top, resting on every concept that nothing else rests on. */
export function graphOf(b: Pick<Book, 'concepts' | 'paper'>): Graph {
  const used = new Set(b.concepts.flatMap(c => c.needs.map(n => n.id)))
  const top: Concept = { id: 'paper', title: b.paper.title, formula: [b.paper.authors, b.paper.year].filter(Boolean).join(', '), line: 'The paper you came for.', inPaper: '',
    needs: b.concepts.filter(c => !used.has(c.id)).map(c => ({ id: c.id, why: c.inPaper })) }
  return new Graph([...b.concepts, top])
}
export const { id: bookId, ladder, lessons, paper, mine } = open()
