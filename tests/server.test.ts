import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import Anthropic from '@anthropic-ai/sdk'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createApp, type Settings } from '../server/app'
import { openDb } from '../server/db'
import { respond } from './fake.mjs'

const open: Server[] = []
afterAll(() => open.forEach(s => s.close()))
async function boot(o: Partial<Settings> = {}, wait = 0, writes = true) {
  const db = openDb(':memory:'), client = new Anthropic({ apiKey: 'sk-ant-test', maxRetries: 0, fetch: async (url, init) => {
    await new Promise((ok, no) => { const t = setTimeout(ok, wait); init?.signal?.addEventListener('abort', () => { clearTimeout(t); no(new DOMException('stop', 'AbortError')) }) })
    const r = respond(String(url), JSON.parse(String(init!.body))); return new Response(r.body, { headers: { 'content-type': r.type } }) } })
  const app = createApp(db, writes ? client : null, { secure: false, dist: 'tests', ...o }), s = createServer((q, r) => void app(q, r)); open.push(s)
  await new Promise<void>(f => s.listen(0, '127.0.0.1', f)); const at = `http://127.0.0.1:${(s.address() as AddressInfo).port}`
  const person = () => { let cookie = ''; return async (method: string, path: string, body?: unknown, headers: Record<string, string> = {}) => {
    const raw = body instanceof Uint8Array, r = await fetch(`${at}/api${path}`, { method, body: body === undefined ? undefined : raw ? body as BodyInit : JSON.stringify(body), headers: { origin: at, cookie, ...(raw && { 'content-type': 'application/pdf' }), ...headers } })
    const c = r.headers.get('set-cookie'); if (c) cookie = c.split(';')[0]!
    return { status: r.status, cookie: c, data: await r.json() as any }
  } }
  return { db, at, person }
}
const pdf = new TextEncoder().encode('%PDF-1.4 pretend')
async function finish(me: any, id: string) { for (let i = 0; i < 200; i++) { const { data } = await me('GET', `/jobs/${id}`); if (data.status === 'done' || data.status === 'failed') return data; await new Promise(f => setTimeout(f, 15)) } throw new Error('never finished') }

describe('accounts', () => {
  let s: Awaited<ReturnType<typeof boot>>; beforeAll(async () => { s = await boot() })
  it('joins, leaves, signs in, and recovers with a code that works once', async () => {
    const a = s.person(), j = await a('POST', '/join', { name: 'Ada', password: 'correct horse' })
    expect(j.status).toBe(200); expect(j.cookie).toMatch(/HttpOnly; SameSite=Lax/); expect((await a('GET', '/me')).data.user.name).toBe('Ada')
    const stored = s.db.prepare('SELECT * FROM users').get() as any, session = s.db.prepare('SELECT * FROM sessions').get() as any
    expect(JSON.stringify(stored)).not.toContain('correct horse'); expect(JSON.stringify(stored)).not.toContain(j.data.code); expect(j.cookie).not.toContain(session.hash)
    await a('POST', '/leave'); expect((await a('GET', '/data')).status).toBe(401)
    expect((await a('POST', '/enter', { name: 'ada', password: 'wrong horse!' })).status).toBe(401); expect((await a('POST', '/enter', { name: 'ada', password: 'correct horse' })).status).toBe(200)
    const b = s.person(), r = await b('POST', '/recover', { name: 'Ada', code: j.data.code.toLowerCase(), password: 'a new password' })
    expect(r.status).toBe(200); expect((await a('GET', '/data')).status).toBe(401)
    expect((await b('POST', '/recover', { name: 'Ada', code: j.data.code, password: 'another password' })).status).toBe(401)
  })
  it('refuses taken names, short passwords, other sites and endless guessing', async () => {
    const a = s.person(); expect((await a('POST', '/join', { name: 'ADA', password: 'long enough!' })).status).toBe(409); expect((await a('POST', '/join', { name: 'Bob', password: 'short' })).data.error).toMatch(/10 characters/)
    expect((await a('POST', '/join', { name: 'Eve', password: 'long enough!' }, { origin: 'https://evil.test' })).status).toBe(403)
    let last = 0; for (let i = 0; i < 9; i++) last = (await a('POST', '/enter', { name: 'target', password: 'guess' })).status; expect(last).toBe(429)
  })
  it('deletes an account and everything in it', async () => {
    const a = s.person(); await a('POST', '/join', { name: 'Gone', password: 'long enough!' }); await a('PUT', '/progress/transformer', { placed: true, progress: { dot: { state: 'shown' } } })
    const id = (s.db.prepare("SELECT id FROM users WHERE name = 'Gone'").get() as any).id
    expect((await a('DELETE', '/me', { password: 'nope' })).status).toBe(401); expect((await a('DELETE', '/me', { password: 'long enough!' })).status).toBe(200)
    expect(s.db.prepare('SELECT * FROM progress WHERE user = ?').all(id)).toEqual([]); expect(s.db.prepare('SELECT * FROM sessions WHERE user = ?').all(id)).toEqual([])
  })
})
describe('papers on the server', () => {
  it('builds a ladder, writes a lesson, and keeps them private until shared', async () => {
    const s = await boot(), a = s.person(), b = s.person(); await a('POST', '/join', { name: 'Ada', password: 'long enough!' }); await b('POST', '/join', { name: 'Bob', password: 'long enough!' })
    expect((await s.person()('POST', '/ladders', pdf)).status).toBe(401)
    const j = await a('POST', '/ladders', pdf); expect(j.status).toBe(200); expect((await b('GET', `/jobs/${j.data.job}`)).status).toBe(404)
    const done = await finish(a, j.data.job); expect(done).toMatchObject({ status: 'done', kind: 'ladder' }); expect(done.found).toHaveLength(7)
    const l = await a('POST', `/books/${done.book}/lessons/vectors`); expect((await finish(a, l.data.job)).status).toBe('done')
    const { books } = (await a('GET', '/data')).data; expect(books).toHaveLength(1); expect(Object.keys(books[0].book.lessons)).toEqual(['vectors'])
    expect((await b('GET', '/data')).data.books).toEqual([]); for (const [m, p] of [['POST', '/share'], ['POST', '/lessons/gradients']] as const) expect((await b(m, `/books/${done.book}${p}`)).status).toBe(404)
    const { link } = (await a('POST', `/books/${done.book}/share`)).data; expect((await s.person()('GET', `/shared/${link}`)).data.book.paper.title).toMatch(/Residual/)
    expect((await b('GET', '/library')).data).toEqual([]); expect((await b('PUT', `/shared/${link}/reviewed`, { reviewed: true })).status).toBe(403)
    s.db.prepare("UPDATE users SET admin = 1 WHERE name = 'Bob'").run(); await b('PUT', `/shared/${link}/reviewed`, { reviewed: true }); expect((await a('GET', '/library')).data[0]).toMatchObject({ steps: 7, lessons: 1 })
    const changed = structuredClone(books[0].book); changed.paper.title = 'Something else'; await a('PUT', '/books', changed); expect((await a('GET', '/library')).data).toEqual([]) // changed after review
    await a('DELETE', `/books/${done.book}/share`); expect((await b('GET', `/shared/${link}`)).status).toBe(404)
  })
  it('refuses to fetch anything but arXiv, or to accept what isn’t a PDF', async () => {
    const s = await boot(), a = s.person(); await a('POST', '/join', { name: 'Ada', password: 'long enough!' })
    for (const link of ['http://127.0.0.1/x.pdf', 'http://169.254.169.254/latest', 'https://arxiv.org.evil.test/pdf/1', 'https://evil.test/arxiv.org/pdf/1']) expect((await a('POST', '/ladders', { link })).status, link).toBe(400)
    expect((await a('POST', '/ladders', new TextEncoder().encode('<html>'))).data.error).toMatch(/isn’t a PDF/); expect((s.db.prepare('SELECT COUNT(*) n FROM jobs').get() as any).n).toBe(0)
  })
  it('keeps to one job each, the daily allowance and the monthly budget', async () => {
    const s = await boot({ dailyLadders: 1, monthly: 4 }, 40), [a, b, c] = [s.person(), s.person(), s.person()]
    for (const [p, name] of [[a, 'Ada'], [b, 'Bob'], [c, 'Cat']] as const) await p('POST', '/join', { name, password: 'long enough!' })
    const both = await Promise.all([a('POST', '/ladders', pdf), a('POST', '/ladders', pdf)]); expect(both.map(x => x.status).sort()).toEqual([200, 409])
    const j2 = await b('POST', '/ladders', pdf); expect(j2.status).toBe(200); expect((await c('POST', '/ladders', pdf)).data.error).toMatch(/budget/)
    await finish(a, both.find(x => x.status === 200)!.data.job); expect((await a('POST', '/ladders', pdf)).data.error).toMatch(/today/)
  })
  it('stops when asked, and counts what an interrupted request may have cost', async () => {
    const s = await boot({}, 60), a = s.person(); await a('POST', '/join', { name: 'Ada', password: 'long enough!' })
    const { data } = await a('POST', '/ladders', pdf); await new Promise(f => setTimeout(f, 90)); await a('DELETE', `/jobs/${data.job}`)
    expect(await finish(a, data.job)).toMatchObject({ status: 'failed', error: 'Stopped.' }); expect((s.db.prepare('SELECT spent FROM jobs').get() as any).spent).toBeGreaterThan(0); expect((await a('GET', '/data')).data.books).toEqual([])
  })
  it('says so when writing is switched off', async () => { const s = await boot({}, 0, false), a = s.person(); await a('POST', '/join', { name: 'Ada', password: 'long enough!' }); expect((await a('GET', '/me')).data.writes).toBe(false); expect((await a('POST', '/ladders', pdf)).status).toBe(503) })
})
describe('progress and files', () => {
  it('joins two devices, and starts over only when told to', async () => {
    const s = await boot(), a = s.person(); await a('POST', '/join', { name: 'Ada', password: 'long enough!' }); const put = (progress: unknown, reset?: boolean) => a('PUT', '/progress/transformer', { placed: true, progress, reset })
    await put({ dot: { state: 'shown', passes: 1, passedAt: 50 }, softmax: { state: 'missing' } })
    expect((await put({ dot: { state: 'missing' }, softmax: { state: 'assumed' } })).data.progress).toEqual({ dot: { state: 'shown', passes: 1, passedAt: 50 }, softmax: { state: 'assumed' } })
    expect((await put({}, true)).data.progress).toEqual({}); expect((await put({ dot: { state: 'admin' } })).status).toBe(400); expect((await a('PUT', '/progress/p000000000000', { placed: true, progress: {} })).status).toBe(404)
  })
  it('serves only the site folder', async () => {
    const s = await boot(); for (const p of ['/..%2fpackage.json', '/%2e%2e/package.json', '/....//package.json', '/%00', '/server.test.ts%00.js']) expect([400, 404], p).toContain((await fetch(s.at + p)).status)
    expect((await fetch(`${s.at}/fake.mjs`)).status).toBe(200)
  })
})
