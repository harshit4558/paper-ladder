import Anthropic from '@anthropic-ai/sdk'
import { describe, expect, it } from 'vitest'
import { graphOf } from '../src/data/current'
import { hydrate } from '../src/data/lessons/bank'
import { answerPlacement, climb, nextQuestion, type Progress } from '../src/engine/progress'
import { rng } from '../src/engine/rng'
import { clean, problems, readFile, tidy } from '../src/pipeline/checks'
import { explain, makeLadder, makeLesson, Purse } from '../src/pipeline/make'
import { checkPdf, pdfLink } from '../src/pipeline/source'
import { draft, respond } from './fake.mjs'

type Options = Parameters<typeof respond>[2] & { status?: number }
function pretend(o: Options = {}) {
  const calls: string[] = [], bodies: any[] = []
  const client = new Anthropic({ apiKey: 'sk-ant-test', maxRetries: 0, fetch: async (url, init) => {
    if (o.status) return new Response(JSON.stringify({ type: 'error', error: { type: 'authentication_error', message: 'no' } }), { status: o.status, headers: { 'content-type': 'application/json' } })
    const body = JSON.parse(String(init!.body)), r = respond(String(url), body, { ...o, calls }); bodies.push(body)
    return new Response(r.body, { headers: { 'content-type': r.type } })
  } })
  return { client, calls, bodies }
}
const build = (o: Options = {}, limit = 5) => { const p = pretend(o), purse = new Purse(p.client, limit), seen: string[][] = []; return { ...p, purse, seen, run: () => makeLadder(purse, 'JVBERi0=', { abs: 'https://arxiv.org/abs/1512.03385' }, x => { seen.push(x.found ?? []) }) } }

describe('building a ladder', () => {
  it('maps, checks, rewrites the doubtful question and drops the bad link', async () => {
    const b = build(), book = await b.run()
    expect(b.calls).toEqual(['map', 'review', 'rewrite', 'review'])
    const by = new Map(book.concepts.map(c => [c.id, c]))
    expect(by.get('convolution')!.needs.map(n => n.id)).toEqual(['vectors'])
    expect(by.get('degradation')!.needs.map(n => n.id)).toEqual(['backprop'])
    expect(by.get('degradation')!.question!.ask).toMatch(/plain network/)
    expect(book.notes).toEqual(['Removed 1 link that didn’t hold up.', 'Rewrote 1 quiz question after a second check disagreed.'])
    expect(b.seen.some(s => s.length > 0 && s.length < 7)).toBe(true) // names arrive while it is still writing
    expect(book.cost).toBeCloseTo(4 * (30_000 * 4e-6 + 10_000 * 20e-6), 6)
    const g = graphOf(book)
    expect(g.get('paper').needs.map(n => n.id)).toEqual(['residual'])
    let p: Progress = {}, asked = 0
    for (let id = nextQuestion(g, p); id; id = nextQuestion(g, p)) { p = answerPlacement(g, p, id, false); asked++ }
    expect(asked).toBeLessThan(6); expect(climb(g, p)).toHaveLength(7)
  })
  it('never shows the answer key to the checker', async () => {
    const b = build(); await b.run()
    const sent = b.bodies.filter(x => x.output_config.format.schema.properties.links && x.max_tokens).map(x => x.messages[0].content[0].text)
    expect(sent.length).toBe(2); for (const s of sent) expect(s).not.toMatch(/"right"|"wrong"|"because"/)
  })
  it('stops before a request that could pass the limit', async () => {
    const b = build({}, 0.4); await expect(b.run()).rejects.toThrow(/limit/); expect(b.calls).toEqual([])
    const c = build({}, 0.9); await expect(c.run()).rejects.toThrow(/limit/); expect(c.purse.spent).toBeLessThanOrEqual(0.9)
  })
  it('charges for and reports a refusal, a cut-off answer and a paper it cannot read', async () => {
    const a = build({ stop: 'refusal' }); await expect(a.run()).rejects.toThrow(/declined/); expect(a.purse.spent).toBeGreaterThan(0)
    await expect(build({ stop: 'max_tokens' }).run()).rejects.toThrow(/ran out of room/)
    await expect(build({ reply: { ...draft, paper: { ...draft.paper, readable: false, problem: 'This is a menu.' } } }).run()).rejects.toThrow('This is a menu.')
  })
  it('retries once when the answer has the wrong shape', async () => { const b = build({ stop: 'schema_enforcement_failed' }); await expect(b.run()).rejects.toThrow(/shape/); expect(b.calls).toEqual(['map', 'map']) })
  it('explains a rejected key and charges nothing', async () => { const b = build({ status: 401 }); const e = await b.run().catch(x => x); expect(explain(e)).toMatch(/didn’t accept that key/); expect(b.purse.spent).toBe(0) })
})
describe('checks', () => {
  it('catches loops, flat ladders and bad questions', () => {
    const d = tidy(draft); expect(problems(d)).toEqual([])
    const loop = structuredClone(d); loop.concepts[0]!.needs = [{ id: 'residual', why: '' }]; expect(problems(loop).join()).toMatch(/loop/i)
    const flat = structuredClone(d); flat.concepts.forEach(c => { c.needs = [] }); expect(problems(flat).join()).toMatch(/flat/)
    const bad = structuredClone(d); bad.concepts[0]!.question.wrong = ['5', '7', '8']; expect(problems(bad).join()).toMatch(/three different/)
  })
  it('removes links and broken maths but keeps good maths', () => { expect(clean({ a: ['see https://x.test/y now', '$x^2$', String.raw`$\frac{1$`] })).toEqual({ a: ['see  now', '$x^2$', String.raw`\frac{1`] }) })
  it('refuses files that are not ladders, and unsafe links', async () => {
    const good = await build().run(); expect(readFile(JSON.stringify(good)).paper.abs).toBe('https://arxiv.org/abs/1512.03385')
    expect(() => readFile('{}')).toThrow(/isn’t a Paper Ladder file/)
    expect(() => readFile(JSON.stringify({ ...good, paper: { ...good.paper, html: 'javascript:alert(1)' } }))).toThrow()
    expect(() => readFile(JSON.stringify({ ...good, concepts: good.concepts.slice(1) }))).toThrow(/fit together/)
  })
})
describe('writing a lesson', () => {
  it('drops the question whose key is wrong, and fills in recall', async () => {
    const book = await build().run(), g = graphOf(book), p = pretend()
    const l = await makeLesson(new Purse(p.client, 3), g, book.paper, 'backprop', () => {})
    expect(p.calls).toEqual(['lesson', 'solve']); expect(l.bank).toHaveLength(11); expect(l.bank.some(q => q.ask.startsWith('WRONG'))).toBe(false)
    expect(l.recall.map(r => r.concept)).toEqual(['layers', 'gradients']); expect(JSON.stringify(l)).not.toMatch(/https?:/)
    const lesson = hydrate('backprop', l), r = rng(1), asks = Array.from({ length: 11 }, () => lesson.gate.make(r))
    expect(new Set(asks.map(a => a.ask)).size).toBe(11)
    for (const a of asks.filter(x => x.options)) expect(a.options![a.answer]).toBe(`It is ${2 * Number(a.ask.match(/\d+/)![0])}`)
  })
})
describe('links', () => {
  it('finds the PDF behind arXiv links and refuses nonsense', () => {
    for (const s of ['1512.03385', 'arxiv.org/abs/1512.03385', 'https://arxiv.org/pdf/1512.03385.pdf', 'http://www.arxiv.org/html/1512.03385']) expect(pdfLink(s)?.pdf, s).toBe('https://arxiv.org/pdf/1512.03385')
    expect(pdfLink('hep-th/9901001')?.pdf).toBe('https://arxiv.org/pdf/hep-th/9901001')
    for (const s of ['', 'hello', 'javascript:alert(1)', 'file:///etc/passwd', 'https://arxiv.org/list/cs']) expect(pdfLink(s), s).toBeNull()
  })
  it('accepts only PDFs', () => { expect(() => checkPdf(new TextEncoder().encode('<html>'))).toThrow(/isn’t a PDF/); checkPdf(new TextEncoder().encode('%PDF-1.7')) })
})
