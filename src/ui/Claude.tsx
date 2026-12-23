import { useEffect, useRef, useState } from 'react'
import { bookId, ladder, lessons, paper } from '../data/current'
import { hydrate } from '../data/lessons/bank'
import { addLesson, apiKey } from '../library'

/** Asks for a Claude key and the most this may spend. */
export function KeyAndLimit({ value, onKey, limit, onLimit, disabled }: { value: string; onKey: (k: string) => void; limit: string; onLimit: (l: string) => void; disabled?: boolean }) {
  return <>
    <label className="field">Your Claude API key<input type="password" value={value} disabled={disabled} onChange={e => onKey(e.target.value.trim())} placeholder="sk-ant-…" autoComplete="off" spellCheck={false} aria-describedby="key-help" /></label>
    <p id="key-help" className="note">It stays in this tab, goes only to Anthropic, and is forgotten when you close the tab. Claude bills your account. <a href="https://platform.claude.com/settings/keys">Get a key</a></p>
    <label className="field short">Spend at most (US dollars)<input inputMode="decimal" value={limit} disabled={disabled} onChange={e => onLimit(e.target.value)} /></label>
  </>
}
export const validLimit = (s: string) => { const n = Number(s); return n > 0 && n <= 50 ? n : null }

const saying: Record<string, string> = { objectives: 'Setting the goals…', theory: 'Explaining the idea…', examples: 'Working through examples…', problems: 'Writing practice problems…', practice: 'Writing the coding exercise…', project: 'Planning a mini-project…', reading: 'Choosing what to read…', bank: 'Writing gate questions…', check: 'Answering the gate questions again to check them…' }
export function Write({ id }: { id: string }) {
  const [open, setOpen] = useState(false), [key, setKey] = useState(apiKey.get), [limit, setLimit] = useState('2'), [doing, setDoing] = useState<string | null>(null), [error, setError] = useState('')
  const stop = useRef<AbortController | null>(null)
  useEffect(() => () => stop.current?.abort(), [])
  const go = async () => {
    const most = validLimit(limit)
    if (!key.startsWith('sk-ant-')) { setOpen(true); setError('Paste a Claude API key. It starts with sk-ant-.'); return }
    if (!most) { setError('Set a limit between $0.01 and $50.'); return }
    apiKey.set(key); setError(''); setDoing('Getting started…')
    const c = new AbortController(); stop.current = c
    const m = await import('../pipeline/make')
    try {
      const purse = new m.Purse(m.browserClient(key), most, c.signal), raw = await m.makeLesson(purse, ladder, paper, id, p => setDoing(saying[p] ?? 'Writing…'))
      if (c.signal.aborted) return
      addLesson(bookId, id, raw, purse.spent); lessons[id] = hydrate(id, raw); location.hash = `#learn-${id}`
    } catch (e) { if (!c.signal.aborted) setError(m.explain(e)); setDoing(null) }
  }
  if (doing) return <div className="making"><p role="status">{doing}</p><div className="pulse" /><p className="note">Keep this page open. A lesson can take a few minutes.</p><button className="button line" onClick={() => { stop.current?.abort(); setDoing(null) }}>Stop</button></div>
  if (!open) return <p><button className="button" onClick={() => setOpen(true)}>Write this lesson</button></p>
  return <form className="making" onSubmit={e => { e.preventDefault(); void go() }}><h2>Write this lesson with Claude</h2>
    <KeyAndLimit value={key} onKey={setKey} limit={limit} onLimit={setLimit} />{error && <p role="alert" className="wrong">{error}</p>}<button className="button">Write it</button></form>
}
