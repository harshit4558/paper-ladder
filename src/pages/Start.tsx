import { useEffect, useMemo, useRef, useState } from 'react'
import { ladder } from '../data/current'
import { answerPlacement, climb, nextQuestion, type Progress } from '../engine/progress'
import { rng, shuffle } from '../engine/rng'
import { look, save, send } from '../store'
import { Rich } from '../ui/Rich'
import { rungOf } from '../data/rungs'

export default function Start({ onDraft }: { onDraft: (p: Progress | null) => void }) {
  const [p, setP] = useState<Progress>({}), [asked, setAsked] = useState(0), [seed] = useState(() => Date.now()), [picked, setPicked] = useState<string | null>(null)
  const id = nextQuestion(ladder, p), q = id ? ladder.get(id).question! : null, head = useRef<HTMLHeadingElement>(null)
  const options = useMemo(() => (q ? shuffle(rng(seed + asked), [q.right, ...q.wrong]) : []), [q, seed, asked])
  useEffect(() => { onDraft(p); return () => onDraft(null) }, [p, onDraft])
  useEffect(() => { look(id ? rungOf(id) : rungOf(climb(ladder, p)[0] ?? 'paper')); if (asked) head.current?.focus() }, [id, asked, p])
  const left = ladder.concepts.filter(c => c.question && !p[c.id]).length
  const go = () => { send('burst'); setP(answerPlacement(ladder, p, id!, picked === q!.right)); setAsked(asked + 1); setPicked(null) }
  if (!q) {
    const todo = climb(ladder, p), known = ladder.concepts.length - 1 - todo.length
    return <main className="stage"><div className="card">
      <h1 ref={head} tabIndex={-1}>{todo.length ? `You have ${todo.length} steps to climb.` : 'You’re ready for the paper.'}</h1>
      <p>{known ? `Your answers suggest you already know ${known} of the ${known + todo.length} concepts.` : 'You’re starting from the ground, and the first steps assume nothing.'} {todo[0] && <>Your first step is <b>{ladder.get(todo[0]).title.toLowerCase()}</b>.</>}</p>
      <p className="note">A short quiz can be wrong. You can open any step on the ladder.</p>
      <p className="actions"><button className="button" onClick={() => { save({ progress: p, placed: true }); location.hash = todo.length ? '#ladder' : '#paper' }}>{todo.length ? 'Show my ladder' : 'Open the paper guide'}</button></p>
    </div></main>
  }
  return <main className="stage"><form className="card" onSubmit={e => { e.preventDefault(); if (picked) go() }}>
    <p className="count">Question {asked + 1}. {left} {left === 1 ? 'concept' : 'concepts'} still to place.</p>
    <h1 ref={head} tabIndex={-1} className="ask"><Rich>{q.ask}</Rich></h1>
    <fieldset><legend className="sr">Choose an answer</legend>
      {[...options, 'I don’t know'].map(o => <label key={o} className={`option${picked === o ? ' on' : ''}`}><input type="radio" name="a" checked={picked === o} onChange={() => setPicked(o)} /><span><Rich>{o}</Rich></span></label>)}
    </fieldset>
    <button className="button" disabled={!picked}>Next</button>
  </form></main>
}
