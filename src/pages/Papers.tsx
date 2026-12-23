import { useEffect, useRef, useState } from 'react'
import { ladder as example } from '../data/concepts'
import { bookId } from '../data/current'
import { api, follow, forget, online, refresh, share, sync, useMe } from '../account'
import { apiKey, books, openBook, progressKey, saveBook, type Book } from '../library'
import { look, send } from '../store'
import { KeyAndLimit, validLimit } from '../ui/Claude'

const steps = ['Get the paper', 'Read it and map the ideas', 'Test every link and question', 'Fix what failed']
const known = (id: string) => { try { return Object.values(JSON.parse(localStorage.getItem(progressKey(id)) ?? '{}').progress ?? {}).filter(m => (m as { state: string }).state !== 'missing').length } catch { return 0 } }
interface Job { step: number; found: string[]; spent: number }

export default function Papers() {
  const [list, setList] = useState(books), [link, setLink] = useState(''), [file, setFile] = useState<File | null>(null), [over, setOver] = useState(false)
  const [key, setKey] = useState(apiKey.get), [limit, setLimit] = useState('2'), [error, setError] = useState(''), [job, setJob] = useState<Job | null>(null), [done, setDone] = useState<Book | null>(null), [sure, setSure] = useState('')
  const stop = useRef<AbortController | null>(null), pick = useRef<HTMLInputElement>(null), head = useRef<HTMLHeadingElement>(null)
  const me = useMe(), [ownKey, setOwnKey] = useState(false), ours = !!me.user && me.writes && !ownKey, remote = useRef(''), [shelf, setShelf] = useState<{ link: string; title: string; authors: string; year: number; steps: number }[]>([]), [copied, setCopied] = useState('')
  useEffect(() => () => stop.current?.abort(), [])
  useEffect(() => { if (online) api<typeof shelf>('GET', '/library').then(setShelf, () => {}) }, [])
  useEffect(() => { setList(books()) }, [me])
  const watch = async (id: string) => {
    const c = new AbortController(); stop.current = c; remote.current = id; setJob(j => j ?? { step: 0, found: [], spent: 0 })
    try { const end = await follow(id, j => setJob({ step: j.step, found: j.found, spent: 0 }), c.signal); await sync(); setList(books()); setDone(books().find(b => b.id === end.book) ?? null) }
    catch (e) { if (!c.signal.aborted) setError((e as Error).message) } finally { if (stop.current === c) { setJob(null); remote.current = '' } }
  }
  const running = me.job?.kind === 'ladder' ? me.job.id : ''
  useEffect(() => { if (running && !remote.current) void watch(running) }, [running])
  // The storm calms towards a ladder while the work goes on.
  useEffect(() => { look(0, done ? 0.4 : job ? 0.05 + job.step * 0.07 + Math.min(job.found.length, 14) * 0.01 : 0) }, [job, done])
  useEffect(() => { if (done) head.current?.focus() }, [done])
  useEffect(() => { // dropping outside the box must not replace the page
    const no = (e: DragEvent) => e.preventDefault(); addEventListener('dragover', no); addEventListener('drop', no)
    return () => { removeEventListener('dragover', no); removeEventListener('drop', no) }
  }, [])
  const take = async (f?: File) => {
    if (!f) return
    setError(''); send('burst')
    if (!/\.json$/i.test(f.name)) { setFile(f); setLink(''); return }
    try { const { readFile } = await import('../pipeline/checks'), got = readFile(await f.text()), b = books().some(x => x.id === got.id) ? { ...got, id: `p${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}` } : got; saveBook(b); setList(books()); setDone(b); void refresh() } catch (e) { setError((e as Error).message) }
  }
  const build = async () => {
    const most = validLimit(limit), src = await import('../pipeline/source'), at = link ? src.pdfLink(link) : null
    if (!file && !link) return setError('Paste a link or choose a PDF first.')
    if (link && !at) return setError('That doesn’t look like a link to a paper. Try an arXiv link, or drop the PDF here.')
    if (ours) {
      setError(''); setJob({ step: 0, found: [], spent: 0 }); send('burst')
      try { return await watch((await api<{ job: string }>('POST', '/ladders', file ? new Blob([await file.arrayBuffer()], { type: 'application/pdf' }) : { link })).job) } catch (e) { setJob(null); return setError((e as Error).message) }
    }
    if (!key.startsWith('sk-ant-')) return setError('Paste a Claude API key. It starts with sk-ant-.')
    if (!most) return setError('Set a limit between $0.01 and $50.')
    apiKey.set(key); setError(''); setJob({ step: 0, found: [], spent: 0 }); send('burst')
    const c = new AbortController(); stop.current = c
    const m = await import('../pipeline/make')
    try {
      const pdf = file ? src.checkPdf(new Uint8Array(await file.arrayBuffer())) : await src.fetchPdf(at!.pdf, c.signal)
      const b = await m.makeLadder(new m.Purse(m.browserClient(key), most, c.signal), src.base64(pdf), { abs: at?.abs }, p => { if (!c.signal.aborted) setJob({ step: p.step, found: p.found ?? [], spent: p.spent }) })
      if (c.signal.aborted) return
      setDone(b); saveBook(b); setList(books()); void refresh()
    } catch (e) { if (!c.signal.aborted) setError(m.explain(e)) } finally { if (stop.current === c) setJob(null) }
  }
  const keep = (b: Book) => { const u = URL.createObjectURL(new Blob([JSON.stringify(b)], { type: 'application/json' })), a = document.createElement('a'); a.href = u; a.download = `${b.paper.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 50)}.ladder.json`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000) }

  if (done) return <main className="stage"><div className="card">
    <h1 ref={head} tabIndex={-1}>Your ladder is ready.</h1>
    <p><b>{done.paper.title}</b> takes {done.concepts.length} steps. A short quiz will find the ones you can skip.</p>
    {done.notes.length > 0 && <><h2>What our checks changed</h2><ul>{done.notes.map(n => <li key={n}>{n}</li>)}</ul></>}
    <p className="note">Claude wrote this ladder{done.cost > 0 && <> for about ${done.cost.toFixed(2)}</>}. Nobody has reviewed it, so trust the paper over the ladder.</p>
    {error && <p role="alert" className="wrong">{error}</p>}
    <p className="actions">{!error && <button className="button" onClick={() => openBook(done.id, '#start')}>Find my gaps</button>}<button className="button line" onClick={() => keep(done)}>Save a copy</button></p>
  </div></main>

  if (job) return <main className="stage"><div className="card making">
    <h1>Building your ladder</h1>
    <ol className="job">{steps.map((s, i) => <li key={s} className={i < job.step ? 'past' : i === job.step ? 'now' : ''} aria-current={i === job.step ? 'step' : undefined}>{s}</li>)}</ol>
    <div className="pulse" />
    <p role="status">{job.found.length ? `${job.found.length} ${job.found.length === 1 ? 'idea' : 'ideas'} found so far.` : job.step ? 'Claude is reading. Long papers take a few minutes.' : 'Fetching the PDF…'}</p>
    <ul className="found">{job.found.map((t, i) => <li key={i}>{t}</li>)}</ul>
    <p className="note">{remote.current ? 'You can leave. It carries on without you, and will be here when you come back.' : 'Keep this page open.'}{job.spent > 0 && ` About $${job.spent.toFixed(2)} spent so far.`}</p>
    <button className="button line" onClick={() => { stop.current?.abort(); if (remote.current) void api('DELETE', `/jobs/${remote.current}`).then(refresh, () => {}); remote.current = ''; setJob(null) }}>Stop</button>
  </div></main>

  return <main className="stage"><div className="card">
    <h1>Which paper do you want to read?</h1>
    <form onSubmit={e => { e.preventDefault(); void build() }}>
      <label className="field">Paste a link<input value={link} onChange={e => { setLink(e.target.value); setFile(null) }} placeholder="arxiv.org/abs/1512.03385" autoComplete="off" spellCheck={false} /></label>
      <button type="button" className={`drop${over ? ' over' : ''}`} onClick={() => pick.current?.click()} onDragOver={e => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)} onDrop={e => { e.preventDefault(); setOver(false); void take(e.dataTransfer.files[0]) }}>
        {file ? <><b>{file.name}</b><span>Choose a different file</span></> : <><b>Or drop a PDF here</b><span>You can also open a saved ladder</span></>}</button>
      <input ref={pick} type="file" accept=".pdf,.json,application/pdf" hidden onChange={e => { void take(e.target.files?.[0]); e.target.value = '' }} />
      {ours ? <p className="note">We’ll write this one for you. <button type="button" className="quiet" onClick={() => setOwnKey(true)}>Use my own key instead</button></p> : <>{me.writes && !me.user && <p><a href="#account">Sign in</a> and we’ll write it for you, or use your own key.</p>}<KeyAndLimit value={key} onKey={setKey} limit={limit} onLimit={setLimit} /></>}
      {error && <p role="alert" className="wrong">{error}</p>}
      <button className="button">Build my ladder</button>
    </form>
    {me.trouble && <p role="alert" className="wrong">{me.trouble}</p>}
    <h2>Your papers</h2>
    <ul className="books">
      <li><button className="quiet" onClick={() => openBook('transformer', '#ladder')}>Attention Is All You Need</button><span className="note">Our example. {known('transformer')} of {example.concepts.length - 1} concepts known{bookId === 'transformer' && ', open now'}.</span></li>
      {list.map(b => <li key={b.id}><button className="quiet" onClick={() => openBook(b.id, '#ladder')}>{b.paper.title}</button><span className="note">{known(b.id)} of {b.concepts.length} concepts known{bookId === b.id && ', open now'}.</span>
        {sure === b.id ? <span role="alert">Delete it with its lessons and progress? <button className="quiet" onClick={() => { void forget(b.id).then(() => { if (bookId === b.id) location.reload(); setList(books()); setSure('') }, e => setError(e.message)) }}>Delete</button> <button className="quiet" onClick={() => setSure('')}>Keep</button></span>
          : <span><button className="quiet" aria-label={`Save a copy of ${b.paper.title}`} onClick={() => keep(b)}>Save a copy</button> {me.user && <button className="quiet" aria-label={`${me.links[b.id] ? 'Stop sharing' : 'Share'} ${b.paper.title}`} onClick={() => void share(b.id, !me.links[b.id]).catch(e => setError(e.message))}>{me.links[b.id] ? 'Stop sharing' : 'Share'}</button>} <button className="quiet" aria-label={`Delete ${b.paper.title}`} onClick={() => setSure(b.id)}>Delete</button></span>}{me.links[b.id] && <span className="link"><code>{`${location.origin}${location.pathname}#shared-${me.links[b.id]}`}</code><button className="quiet" onClick={() => void navigator.clipboard.writeText(`${location.origin}${location.pathname}#shared-${me.links[b.id]}`).then(() => setCopied(b.id), () => {})}>{copied === b.id ? 'Copied' : 'Copy link'}</button></span>}</li>)}
    </ul>
    {shelf.length > 0 && <><h2>Reviewed by a person</h2><ul className="books">{shelf.map(s => <li key={s.link}><a href={`#shared-${s.link}`}>{s.title}</a><span className="note">{[s.authors, s.year || ''].filter(Boolean).join(', ')}. {s.steps} steps.</span></li>)}</ul></>}
  </div></main>
}
