import { useEffect, useRef, useState } from 'react'
import { ladder, mine } from '../data/current'
import { lessons } from '../data/current'
import { Rich } from '../ui/Rich'
import { climb, isKnown, ready, reviewDue } from '../engine/progress'
import { look, reset, useSaved } from '../store'
import { Write } from '../ui/Claude'
import { rungOf, rungs } from '../data/rungs'

export default function Ladder({ id }: { id: string }) {
  const { progress, placed } = useSaved(), c = ladder.get(id), i = rungOf(id), box = useRef<HTMLDivElement>(null), first = useRef(true), [sure, setSure] = useState(false)
  useEffect(() => { look(i); if (first.current) first.current = false; else if (box.current) box.current.scrollTop = 0 }, [i])
  const known = isKnown(progress, id), lesson = lessons[id], next = climb(ladder, progress)[0], due = reviewDue(progress[id], Date.now())
  const start = climb(ladder, progress).find(x => lessons[x] && ready(ladder, progress, x))
  const opens = ladder.concepts.filter(x => x.needs.some(n => n.id === id)), missing = c.needs.filter(n => !isKnown(progress, n.id))
  const status = id === 'paper' ? null : due ? 'Time to check you still remember this.' : progress[id]?.passedAt !== undefined ? 'Passed.' : known ? (progress[id]?.state === 'shown' ? 'You got this right in the quiz.' : 'We think you know this, from a harder question.') : !placed ? null : id === next ? 'This is your next step.' : ready(ladder, progress, id) ? 'You’re ready for this one.' : 'Still above you.'
  return (
    <main className="stage climb"><div className="card" ref={box}>
      <nav className="steps" aria-label="Move along the ladder">
        {i > 0 ? <a href={`#ladder-${rungs[i - 1]}`}>↓ Down</a> : <span />}<span>{i + 1} of {rungs.length}</span>{i < rungs.length - 1 ? <a href={`#ladder-${rungs[i + 1]}`}>Up ↑</a> : <span />}
      </nav>
      <h1>{c.title}</h1>
      <p><Rich>{`${c.line} ${c.inPaper}`}</Rich></p>
      {status && <p className={`status${id === next && placed ? ' hot' : ''}`}>{status}</p>}
      <p className="actions">
        {id === 'paper' ? <a className="button" href="#paper">Open the paper guide</a> : lesson ? <a className="button" href={`#learn-${id}`}>{known ? 'Revisit the lesson' : 'Start the lesson'}</a> : !mine && <span className="note">This lesson is still being written.</span>}
        {placed && next && next !== id && <a className="button line" href={`#ladder-${next}`}>Go to my next step</a>}
        {placed && !mine && !lesson && id === next && start && <a className="button" href={`#ladder-${start}`}>Try {ladder.get(start).title.toLowerCase()} instead</a>}
        {!placed && <a className="button line" href="#start">Find my gaps</a>}
      </p>
      {mine && !lesson && id !== 'paper' && <Write key={id} id={id} />}
      {c.needs.length > 0 && <><h2>What it rests on</h2><ul className="needs">{c.needs.map(n => <li key={n.id}><a href={`#ladder-${n.id}`}>{ladder.get(n.id).title}</a>{isKnown(progress, n.id) && <span className="tick"> known</span>}<br /><Rich>{n.why}</Rich></li>)}</ul></>}
      {placed && !known && missing.length > 0 && id !== next && <p className="note">You can open this now, but it’ll make more sense after {new Intl.ListFormat('en').format(missing.map(m => ladder.get(m.id).title.toLowerCase()))}.</p>}
      {opens.length > 0 && <><h2>What it opens up</h2><p>{opens.map((o, k) => <span key={o.id}>{k > 0 && ', '}<a href={`#ladder-${o.id}`}>{o.title}</a></span>)}</p></>}
      <details><summary>All {rungs.length} steps</summary><ol className="all">{rungs.map(r => <li key={r}><a href={`#ladder-${r}`} aria-current={r === id ? 'step' : undefined}>{ladder.get(r).title}</a>{isKnown(progress, r) && <span className="tick"> known</span>}{lessons[r] && <span className="tick"> lesson ready</span>}</li>)}</ol></details>
      {placed && (sure ? <div role="alert"><p>This clears your progress on this device.</p><p className="actions"><button className="button" onClick={() => { reset(); location.hash = '#start' }}>Clear it and retake the quiz</button><button className="button line" onClick={() => setSure(false)}>Keep it</button></p></div> : <button className="quiet" onClick={() => setSure(true)}>Start over</button>)}
    </div></main>
  )
}
