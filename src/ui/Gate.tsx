import { useRef, useState } from 'react'
import { ladder } from '../data/concepts'
import type { Lesson } from '../data/lessons/types'
import { climb, GATE_STREAK, nextStreak, passGate } from '../engine/progress'
import { rng } from '../engine/rng'
import { save, useSaved } from '../store'
import { Rich } from './Rich'

export function parseAnswer(raw: string): number | null {
  const s = raw.trim().replace(/[−–]/g, '-').replace(/^(-?\d+),(\d+)$/, '$1.$2'), n = String.raw`-?(?:\d+\.?\d*|\.\d+)`
  const m = s.match(new RegExp(`^(${n})(?:\\s*/\\s*(${n}))?$`))
  if (!m) return null
  const v = Number(m[1]) / (m[2] === undefined ? 1 : Number(m[2]))
  return Number.isFinite(v) ? v : null
}

export function Gate({ lesson }: { lesson: Lesson }) {
  const { progress } = useSaved(), g = useRef(rng(crypto.getRandomValues(new Uint32Array(1))[0]!))
  const [q, setQ] = useState(() => lesson.gate.make(g.current)), [text, setText] = useState(''), [streak, setStreak] = useState(0)
  const [result, setResult] = useState<'right' | 'wrong' | null>(null), [bad, setBad] = useState(false), input = useRef<HTMLInputElement>(null)
  const passed = streak >= GATE_STREAK
  const next = () => {
    let n = lesson.gate.make(g.current)
    while (n.ask === q.ask) n = lesson.gate.make(g.current)
    setQ(n); setText(''); setResult(null); setTimeout(() => input.current?.focus())
  }
  const check = () => {
    const v = parseAnswer(text)
    setBad(v === null); if (v === null) return
    const right = Math.abs(v - q.answer) <= q.tolerance, s = nextStreak(streak, right)
    setResult(right ? 'right' : 'wrong'); setStreak(s)
    if (s >= GATE_STREAK) save({ progress: passGate(progress, lesson.id, Date.now()) })
  }
  const onward = climb(ladder, progress)[0]
  return (
    <div className="gate">
      <div className="streak" role="img" aria-label={`${streak} of ${GATE_STREAK} in a row`}>{Array.from({ length: GATE_STREAK }, (_, i) => <i key={i} className={i < streak ? 'on' : ''} />)}</div>
      {passed ? <div role="status"><h3>You passed {ladder.get(lesson.id).title.replace(/^The /, 'the ')}.</h3><p>We’ll check it again in a few days, because remembering later is the real test.</p>
          <p className="actions">{onward && <a className="button" href={`#/ladder/${onward}`}>Next: {ladder.get(onward).title}</a>}<a className="button line" href="#/ladder">Back to the ladder</a></p></div>
        : <form onSubmit={e => { e.preventDefault(); result ? next() : check() }}>
          <p className="ask"><Rich>{q.ask}</Rich></p>
          <label>Your answer<input ref={input} value={text} readOnly={!!result} onChange={e => { setText(e.target.value); setBad(false) }} autoComplete="off" aria-invalid={bad} aria-describedby="gate-help" /></label>
          <p id="gate-help" className="note" role={bad ? 'alert' : undefined}>{bad ? 'Enter one number, such as 4, −2.5 or 3/10.' : 'A number or a fraction.'}</p>
          {result && <div className={`result ${result}`} role="status"><b>{result === 'right' ? 'Correct.' : `Not this time. The answer is ${String(q.answer).replace('-', '−')}.`}</b> <Rich>{q.because}</Rich>
            {result === 'wrong' && <p>Your run starts again. {lesson.gate.revisit[0] === lesson.id ? <>If this keeps happening, go back to the worked examples above.</> : <>If this keeps happening, look back at {lesson.gate.revisit.map((id, i) => <span key={id}>{i > 0 && ' and '}<a href={`#/ladder/${id}`}>{ladder.get(id).title.toLowerCase()}</a></span>)}.</>}</p>}</div>}
          <button className="button">{result ? 'Next question' : 'Check answer'}</button>
        </form>}
    </div>
  )
}
