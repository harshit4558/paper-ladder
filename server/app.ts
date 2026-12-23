import { readFile, stat } from 'node:fs/promises'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { extname, join, normalize, sep } from 'node:path'
import type { DatabaseSync } from 'node:sqlite'
import type Anthropic from '@anthropic-ai/sdk'
import { z } from 'zod'
import { graphOf } from '../src/data/current'
import { merge, type Progress } from '../src/engine/progress'
import type { Book } from '../src/library'
import { readFile as readBook } from '../src/pipeline/checks'
import { explain, makeLadder, makeLesson, Purse } from '../src/pipeline/make'
import { base64, checkPdf, pdfLink } from '../src/pipeline/source'
import { checkPassword, decoy, digest, hashPassword, recoveryCode, tidyCode, token } from './secrets'

export interface Settings { dist: string; secure: boolean; proxy: boolean; monthly: number; ladderCap: number; lessonCap: number; dailyLadders: number; dailyLessons: number; atOnce: number }
export const defaults: Settings = { dist: 'dist', secure: true, proxy: false, monthly: 20, ladderCap: 2, lessonCap: 1.5, dailyLadders: 3, dailyLessons: 20, atOnce: 2 }
class Fail extends Error { constructor(readonly status: number, message: string) { super(message) } }
interface User { id: number; name: string; pass: string; recovery: string; admin: number }
interface Row { owner: number; id: string; body: string; link: string | null; reviewed: number }
interface Job { id: string; user: number | null; kind: string; book: string | null; concept: string | null; status: string; step: number; found: string; part: string; cap: number; spent: number; error: string | null }

const DAY = 86_400_000, WEEKS = 30 * DAY, MAX_PDF = 30e6, MAX_BOOKS = 60
const Name = z.string().regex(/^[A-Za-z0-9_-]{3,24}$/, 'Names use 3 to 24 letters, numbers, dashes or underscores.')
const Pass = z.string().min(10, 'Use at least 10 characters for the password.').max(200)
const Saved = z.object({ placed: z.boolean(), reset: z.boolean().optional(), progress: z.record(z.string().max(80), z.object({ state: z.enum(['shown', 'assumed', 'missing']), passes: z.number().int().min(0).max(1e4).optional(), passedAt: z.number().min(0).max(1e14).optional() })) })
const types: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.svg': 'image/svg+xml', '.png': 'image/png' }

export function createApp(db: DatabaseSync, client: Anthropic | null, given: Partial<Settings> = {}) {
  const set = { ...defaults, ...given }, stops = new Map<string, AbortController>(), work = new Map<string, () => Promise<void>>(), tries = new Map<string, { n: number; until: number }>()
  const get = <T>(sql: string, ...a: (string | number | null)[]) => db.prepare(sql).get(...a) as T | undefined
  const all = <T>(sql: string, ...a: (string | number | null)[]) => db.prepare(sql).all(...a) as T[]
  const run = (sql: string, ...a: (string | number | null)[]) => db.prepare(sql).run(...a)

  // ---- limits
  function slow(key: string, most: number, ms: number) {
    const now = Date.now()
    if (tries.size > 20_000) for (const [k, t] of tries) if (t.until < now) tries.delete(k)
    const t = tries.get(key); if (!t || t.until < now) { tries.set(key, { n: 1, until: now + ms }); return }
    if (++t.n > most) throw new Fail(429, 'Too many tries. Wait a few minutes, then try again.')
  }
  const monthStart = () => { const d = new Date(); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) }
  /** Unfinished jobs count at their cap, so work already promised can't push the month over budget. */
  const committed = () => get<{ s: number }>("SELECT COALESCE(SUM(CASE WHEN status IN ('queued','running') THEN cap ELSE spent END), 0) s FROM jobs WHERE made >= ?", monthStart())!.s
  function allow(u: User, kind: 'ladder' | 'lesson') {
    if (!client) throw new Fail(503, 'This server can’t write ladders yet. Use your own Claude key instead.')
    if (get("SELECT 1 FROM jobs WHERE user = ? AND status IN ('queued','running')", u.id)) throw new Fail(409, 'You already have something being written. Wait for it to finish, or stop it.')
    const most = kind === 'ladder' ? set.dailyLadders : set.dailyLessons, cap = kind === 'ladder' ? set.ladderCap : set.lessonCap
    if (get<{ n: number }>("SELECT COUNT(*) n FROM jobs WHERE user = ? AND kind = ? AND made > ? AND (spent > 0 OR status <> 'failed')", u.id, kind, Date.now() - DAY)!.n >= most) throw new Fail(429, `You’ve used today’s ${most} ${kind}s. Come back tomorrow, or use your own Claude key.`)
    if (committed() + cap > set.monthly) throw new Fail(503, 'This month’s budget is used up. You can still use your own Claude key.')
    return cap
  }

  // ---- jobs
  function start(u: User, kind: 'ladder' | 'lesson', cap: number, about: { book?: string; concept?: string }, task: (purse: Purse, id: string) => Promise<string>) {
    const id = token(); run('INSERT INTO jobs (id, user, kind, book, concept, status, cap, made) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', id, u.id, kind, about.book ?? null, about.concept ?? null, 'queued', cap, Date.now())
    const stop = new AbortController(); stops.set(id, stop)
    work.set(id, async () => {
      const purse = new Purse(client!, cap, stop.signal)
      run("UPDATE jobs SET status = 'running' WHERE id = ?", id)
      try { const book = await task(purse, id); run("UPDATE jobs SET status = 'done', spent = ?, book = ? WHERE id = ?", purse.spent, book, id) }
      catch (e) { if (!stop.signal.aborted) console.error('job failed:', (e as Error).name, (e as Error).message); run("UPDATE jobs SET status = 'failed', spent = ?, error = ? WHERE id = ?", purse.spent, stop.signal.aborted ? 'Stopped.' : own(explain(e)), id) }
      finally { stops.delete(id) }
    })
    next(); return { job: id }
  }
  // The visitor didn't supply this key, so messages about it are ours to fix, not theirs.
  const own = (s: string) => /that key|Claude returned an error|Your Claude account/.test(s) ? 'Something went wrong on our side. Try again later.' : s.replace(/ Raise the (?:spending )?limit.*$/, '')
  let busy = 0
  function next() {
    for (const [id, go] of work) { if (busy >= set.atOnce) return; work.delete(id); busy++; void go().finally(() => { busy--; next() }) }
  }
  const showJob = (j: Job) => ({ id: j.id, kind: j.kind, status: j.status, step: j.step, found: JSON.parse(j.found), part: j.part, error: j.error, book: j.book, concept: j.concept })
  function keep(owner: number, b: Book) {
    if (!get('SELECT 1 FROM books WHERE owner = ? AND id = ?', owner, b.id) && get<{ n: number }>('SELECT COUNT(*) n FROM books WHERE owner = ?', owner)!.n >= MAX_BOOKS) throw new Fail(409, `You can keep ${MAX_BOOKS} papers. Delete one you’ve finished with first.`)
    // Any change takes a book off the reviewed shelf, because the reviewer hasn't seen it.
    run('INSERT INTO books (owner, id, body, made) VALUES (?, ?, ?, ?) ON CONFLICT (owner, id) DO UPDATE SET reviewed = CASE WHEN body = excluded.body THEN reviewed ELSE 0 END, body = excluded.body', owner, b.id, JSON.stringify(b), Date.now())
  }

  // ---- requests
  async function body(req: IncomingMessage, most: number) {
    if (Number(req.headers['content-length'] ?? 0) > most) throw new Fail(413, 'That file is too big.')
    const parts: Buffer[] = []; let n = 0
    for await (const c of req) { n += (c as Buffer).length; if (n > most) throw new Fail(413, 'That file is too big.'); parts.push(c as Buffer) }
    return Buffer.concat(parts)
  }
  async function json<S extends z.ZodType>(req: IncomingMessage, schema: S): Promise<z.infer<S>> {
    let x: unknown; try { x = JSON.parse((await body(req, 1e6)).toString()) } catch (e) { if (e instanceof Fail) throw e; throw new Fail(400, 'That request couldn’t be read.') }
    const r = schema.safeParse(x); if (!r.success) throw new Fail(400, r.error.issues[0]?.message ?? 'That request couldn’t be read.')
    return r.data
  }
  const cookieName = set.secure ? '__Host-ladder' : 'ladder'
  const cookie = (v: string, age: number) => `${cookieName}=${v}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${set.secure ? '; Secure' : ''}`
  const session = (req: IncomingMessage) => req.headers.cookie?.split(/; */).find(c => c.startsWith(`${cookieName}=`))?.slice(cookieName.length + 1)
  const who = (req: IncomingMessage) => { const s = session(req); return s ? get<User>('SELECT users.* FROM sessions JOIN users ON users.id = sessions.user WHERE hash = ? AND ends > ?', digest(s), Date.now()) : undefined }
  const need = (req: IncomingMessage) => { const u = who(req); if (!u) throw new Fail(401, 'Sign in first.'); return u }
  function enter(res: ServerResponse, user: number) {
    const s = token(); run('DELETE FROM sessions WHERE ends < ?', Date.now()); run('INSERT INTO sessions VALUES (?, ?, ?)', digest(s), user, Date.now() + WEEKS); res.setHeader('set-cookie', cookie(s, WEEKS / 1000))
  }
  const ip = (req: IncomingMessage) => (set.proxy && String(req.headers['x-forwarded-for'] ?? '').split(',').pop()!.trim()) || req.socket.remoteAddress || '?'
  const mine = (u: User, id: string) => { const b = get<Row>('SELECT * FROM books WHERE owner = ? AND id = ?', u.id, id); if (!b) throw new Fail(404, 'That paper isn’t in your account.'); return b }
  const card = (r: Row) => { const b = JSON.parse(r.body) as Book; return { link: r.link, title: b.paper.title, authors: b.paper.authors, year: b.paper.year, steps: b.concepts.length, lessons: Object.keys(b.lessons).length } }

  type Handler = (req: IncomingMessage, res: ServerResponse, a: string[]) => unknown
  const routes: [string, RegExp, Handler][] = [
    ['GET', /^\/me$/, req => {
      const u = who(req), job = u && get<Job>("SELECT * FROM jobs WHERE user = ? AND status IN ('queued','running')", u.id)
      return { writes: !!client, user: u ? { name: u.name, admin: !!u.admin } : null, job: job ? showJob(job) : null }
    }],
    ['POST', /^\/join$/, async (req, res) => {
      slow(`join ${ip(req)}`, 8, DAY / 24); const x = await json(req, z.object({ name: Name, password: Pass })), code = recoveryCode(), pass = await hashPassword(x.password)
      if (get('SELECT 1 FROM users WHERE name = ?', x.name)) throw new Fail(409, 'That name is taken.')
      enter(res, Number(run('INSERT INTO users (name, pass, recovery, made) VALUES (?, ?, ?, ?)', x.name, pass, digest(tidyCode(code)), Date.now()).lastInsertRowid)); return { code }
    }],
    ['POST', /^\/enter$/, async (req, res) => {
      const x = await json(req, z.object({ name: z.string().max(80), password: z.string().max(200) })); slow(`ip ${ip(req)}`, 40, DAY / 96); slow(`name ${x.name.toLowerCase()} ${ip(req)}`, 8, DAY / 96)
      const u = get<User>('SELECT * FROM users WHERE name = ?', x.name), ok = await checkPassword(x.password, u?.pass ?? await decoy)
      if (!u || !ok) throw new Fail(401, 'That name and password don’t match.')
      enter(res, u.id); return {}
    }],
    ['POST', /^\/recover$/, async (req, res) => {
      slow(`recover ${ip(req)}`, 8, DAY / 24); const x = await json(req, z.object({ name: z.string().max(80), code: z.string().max(60), password: Pass }))
      const u = get<User>('SELECT * FROM users WHERE name = ?', x.name)
      if (!u || digest(tidyCode(x.code)) !== u.recovery) throw new Fail(401, 'That name and recovery code don’t match.')
      const code = recoveryCode(), pass = await hashPassword(x.password)
      // The old code must still be the current one, so it can't be used twice at once.
      if (!run('UPDATE users SET pass = ?, recovery = ? WHERE id = ? AND recovery = ?', pass, digest(tidyCode(code)), u.id, u.recovery).changes) throw new Fail(401, 'That recovery code has been used.')
      run('DELETE FROM sessions WHERE user = ?', u.id); enter(res, u.id); return { code }
    }],
    ['POST', /^\/leave$/, (req, res) => { const s = session(req); if (s) run('DELETE FROM sessions WHERE hash = ?', digest(s)); res.setHeader('set-cookie', cookie('', 0)); return {} }],
    ['DELETE', /^\/me$/, async (req, res) => {
      const u = need(req), x = await json(req, z.object({ password: z.string().max(200) })); slow(`delete ${u.id}`, 8, DAY / 96)
      if (!await checkPassword(x.password, u.pass)) throw new Fail(401, 'That password isn’t right.')
      for (const j of all<Job>("SELECT * FROM jobs WHERE user = ? AND status IN ('queued','running')", u.id)) halt(j)
      run('DELETE FROM users WHERE id = ?', u.id); res.setHeader('set-cookie', cookie('', 0)); return {}
    }],
    ['GET', /^\/data$/, req => {
      const u = need(req)
      return { books: all<Row>('SELECT * FROM books WHERE owner = ?', u.id).map(b => ({ book: JSON.parse(b.body), link: b.link })), progress: Object.fromEntries(all<{ book: string; body: string }>('SELECT * FROM progress WHERE user = ?', u.id).map(p => [p.book, JSON.parse(p.body)])) }
    }],
    ['PUT', /^\/progress\/(transformer|p[0-9a-f]{12})$/, async (req, _, [book]) => {
      const u = need(req), x = await json(req, Saved), old = get<{ body: string }>('SELECT body FROM progress WHERE user = ? AND book = ?', u.id, book!)
      if (book !== 'transformer') mine(u, book!)
      const before = old && !x.reset ? JSON.parse(old.body) as { progress: Progress; placed: boolean } : { progress: {}, placed: false }
      const now = { progress: merge(before.progress, x.progress as Progress), placed: before.placed || x.placed }
      run('INSERT INTO progress VALUES (?, ?, ?) ON CONFLICT (user, book) DO UPDATE SET body = excluded.body', u.id, book!, JSON.stringify(now)); return now
    }],
    ['PUT', /^\/books$/, async req => {
      const u = need(req), text = (await body(req, 4e6)).toString(); let b: Book
      try { b = readBook(text) } catch (e) { throw new Fail(400, (e as Error).message) }
      const had = get<Row>('SELECT * FROM books WHERE owner = ? AND id = ?', u.id, b.id)
      if (had) b.lessons = { ...b.lessons, ...(JSON.parse(had.body) as Book).lessons } // keep lessons made on another device
      keep(u.id, b); return { book: b }
    }],
    ['DELETE', /^\/books\/(p[0-9a-f]{12})$/, (req, _, [id]) => { const u = need(req); run('DELETE FROM books WHERE owner = ? AND id = ?', u.id, id!); run('DELETE FROM progress WHERE user = ? AND book = ?', u.id, id!); return {} }],
    ['POST', /^\/books\/(p[0-9a-f]{12})\/share$/, (req, _, [id]) => { const u = need(req), b = mine(u, id!), link = b.link ?? token().slice(0, 16).replace(/[-_]/g, 'x'); run('UPDATE books SET link = ? WHERE owner = ? AND id = ?', link, u.id, id!); return { link } }],
    ['DELETE', /^\/books\/(p[0-9a-f]{12})\/share$/, (req, _, [id]) => { const u = need(req); mine(u, id!); run('UPDATE books SET link = NULL, reviewed = 0 WHERE owner = ? AND id = ?', u.id, id!); return {} }],
    ['GET', /^\/shared\/([A-Za-z0-9]{16})$/, (_, __, [link]) => {
      const r = get<Row>('SELECT * FROM books WHERE link = ?', link!); if (!r) throw new Fail(404, 'That link doesn’t open a paper. It may have been turned off.')
      return { book: { ...JSON.parse(r.body), cost: 0 }, reviewed: !!r.reviewed }
    }],
    ['PUT', /^\/shared\/([A-Za-z0-9]{16})\/reviewed$/, async (req, _, [link]) => {
      if (!need(req).admin) throw new Fail(403, 'Only reviewers can do that.')
      const x = await json(req, z.object({ reviewed: z.boolean() })); if (!run('UPDATE books SET reviewed = ? WHERE link = ?', x.reviewed ? 1 : 0, link!).changes) throw new Fail(404, 'That paper isn’t shared any more.'); return {}
    }],
    ['GET', /^\/library$/, () => all<Row>('SELECT * FROM books WHERE reviewed = 1 AND link IS NOT NULL ORDER BY made DESC LIMIT 100').map(card)],
    ['POST', /^\/ladders$/, async req => {
      const u = need(req), cap = allow(u, 'ladder'); slow(`make ${u.id}`, 30, DAY / 24); let pdf: Uint8Array | null = null, at: ReturnType<typeof pdfLink> = null
      if (req.headers['content-type'] === 'application/pdf') { try { pdf = checkPdf(await body(req, MAX_PDF)) } catch (e) { throw e instanceof Fail ? e : new Fail(400, (e as Error).message) } }
      else {
        at = pdfLink((await json(req, z.object({ link: z.string().max(500) }))).link)
        // Only arXiv: fetching any address a visitor types would let them reach machines behind this server.
        if (!at || !at.pdf.startsWith('https://arxiv.org/pdf/')) throw new Fail(400, 'We can only open arXiv links. Download the PDF, then drop it here.')
      }
      allow(u, 'ladder') // the upload took time, so look again
      return start(u, 'ladder', cap, {}, async (purse, id) => {
        const bytes = pdf ?? await arxiv(at!.pdf, purse.signal!); pdf = null
        const b = await makeLadder(purse, base64(bytes), { abs: at?.abs }, p => run('UPDATE jobs SET step = ?, found = ?, spent = ? WHERE id = ?', p.step, JSON.stringify(p.found ?? []), p.spent, id))
        purse.signal!.throwIfAborted(); keep(u.id, b); return b.id
      })
    }],
    ['POST', /^\/books\/(p[0-9a-f]{12})\/lessons\/([a-z0-9]{1,60})$/, (req, _, [id, concept]) => {
      const u = need(req), b = JSON.parse(mine(u, id!).body) as Book
      if (!b.concepts.some(c => c.id === concept)) throw new Fail(404, 'That step isn’t on this ladder.')
      if (b.lessons[concept!]) throw new Fail(409, 'That lesson is already written. Reload the page to see it.')
      return start(u, 'lesson', allow(u, 'lesson'), { book: id!, concept: concept! }, async (purse, job) => {
        const l = await makeLesson(purse, graphOf(b), b.paper, concept!, part => run('UPDATE jobs SET part = ? WHERE id = ?', part, job))
        purse.signal!.throwIfAborted(); const fresh = JSON.parse(mine(u, id!).body) as Book // it may have changed while Claude was writing
        keep(u.id, { ...fresh, cost: fresh.cost + purse.spent, lessons: { ...fresh.lessons, [concept!]: l } }); return id!
      })
    }],
    ['GET', /^\/jobs\/([\w-]{32})$/, (req, _, [id]) => { const j = get<Job>('SELECT * FROM jobs WHERE id = ? AND user = ?', id!, need(req).id); if (!j) throw new Fail(404, 'We can’t find that.'); return showJob(j) }],
    ['DELETE', /^\/jobs\/([\w-]{32})$/, (req, _, [id]) => { const j = get<Job>('SELECT * FROM jobs WHERE id = ? AND user = ?', id!, need(req).id); if (j) halt(j); return {} }],
  ]
  function halt(j: Job) {
    if (work.delete(j.id)) { stops.delete(j.id); run("UPDATE jobs SET status = 'failed', error = 'Stopped.' WHERE id = ?", j.id) } else stops.get(j.id)?.abort()
  }
  async function arxiv(url: string, signal: AbortSignal) {
    const r = await fetch(url, { signal: AbortSignal.any([signal, AbortSignal.timeout(60_000)]), redirect: 'error' }).catch(() => { throw new Error('We couldn’t reach arXiv. Try again in a minute.') })
    if (!r.ok || Number(r.headers.get('content-length') ?? 0) > MAX_PDF) { await r.body?.cancel(); throw new Error(r.status === 404 ? 'There’s no paper at that link.' : 'arXiv wouldn’t send that paper. Download the PDF, then drop it here.') }
    return checkPdf(new Uint8Array(await r.arrayBuffer()))
  }

  // ---- the site itself
  const root = normalize(join(process.cwd(), set.dist))
  async function site(req: IncomingMessage, res: ServerResponse, path: string) {
    let file: string; try { file = normalize(join(root, decodeURIComponent(path === '/' ? '/index.html' : path))) } catch { throw new Fail(400, 'Bad address.') }
    if (!file.startsWith(root + sep) || file.includes('\0') || !(await stat(file).catch(() => null))?.isFile()) throw new Fail(404, 'There’s nothing here.')
    let data: Buffer | string = await readFile(file)
    if (file === join(root, 'index.html')) data = data.toString().replace('<title>', '<meta name="paper-ladder-server" content="1"><title>') // tells the page it has a backend
    res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream', 'cache-control': path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache' }); res.end(req.method === 'HEAD' ? undefined : data)
  }

  return async (req: IncomingMessage, res: ServerResponse) => {
    const path = (req.url ?? '/').split('?')[0]!
    res.setHeader('x-content-type-options', 'nosniff'); res.setHeader('referrer-policy', 'no-referrer'); res.setHeader('content-security-policy', "frame-ancestors 'none'"); if (set.secure) res.setHeader('strict-transport-security', 'max-age=31536000')
    try {
      if (path === '/health') { get('SELECT 1'); res.end('ok'); return }
      if (!path.startsWith('/api/')) { if (req.method !== 'GET' && req.method !== 'HEAD') throw new Fail(405, 'Not allowed.'); await site(req, res, path); return }
      res.setHeader('cache-control', 'no-store')
      // Another site can't make a signed-in browser change anything here.
      if (req.method !== 'GET') { let from = ''; try { from = new URL(req.headers.origin ?? '').host } catch { /* no origin */ } if (from !== req.headers.host) throw new Fail(403, 'That request came from another site.') }
      for (const [method, shape, go] of routes) { const m = path.slice(4).match(shape); if (m && method === req.method) { const out = await go(req, res, m.slice(1)); res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(out)); return } }
      throw new Fail(404, 'There’s nothing here.')
    } catch (e) {
      if (!(e instanceof Fail)) console.error(req.method, path, e)
      const status = e instanceof Fail ? e.status : 500; if (status === 413) res.setHeader('connection', 'close')
      if (!res.headersSent) { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify({ error: e instanceof Fail ? e.message : 'Something went wrong on our side. Try again.' })) } else res.end()
    }
  }
}
