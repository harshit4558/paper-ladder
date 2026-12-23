export interface Need { id: string; why: string }
export interface Question { ask: string; right: string; wrong: string[]; because: string }
export interface Concept {
  id: string; title: string; formula: string; line: string
  needs: Need[]; inPaper: string; question?: Question
}

export class Graph {
  readonly byId: Map<string, Concept>
  constructor(readonly concepts: Concept[]) {
    this.byId = new Map(concepts.map(c => [c.id, c]))
    if (this.byId.size !== concepts.length) throw new Error('Two concepts share an id')
    for (const c of concepts) for (const n of c.needs)
      if (!this.byId.has(n.id)) throw new Error(`${c.id} needs unknown concept ${n.id}`)
    this.order() // throws when the links form a loop
  }
  get(id: string): Concept {
    const c = this.byId.get(id)
    if (!c) throw new Error(`Unknown concept ${id}`)
    return c
  }
  /** Prerequisites always come before the things that need them. */
  order(): string[] {
    const done = new Set<string>(), open = new Set<string>(), out: string[] = []
    const visit = (id: string) => {
      if (done.has(id)) return
      if (open.has(id)) throw new Error(`Loop in the ladder at ${id}`)
      open.add(id)
      this.get(id).needs.forEach(n => visit(n.id))
      open.delete(id); done.add(id); out.push(id)
    }
    this.concepts.forEach(c => visit(c.id))
    return out
  }
  below(id: string): Set<string> {
    const out = new Set<string>()
    const walk = (x: string) => this.get(x).needs.forEach(n => { if (!out.has(n.id)) { out.add(n.id); walk(n.id) } })
    walk(id)
    return out
  }
  above(id: string): Set<string> {
    return new Set(this.concepts.filter(c => this.below(c.id).has(id)).map(c => c.id))
  }
  height(id: string): number {
    const needs = this.get(id).needs
    return needs.length ? 1 + Math.max(...needs.map(n => this.height(n.id))) : 0
  }
}
