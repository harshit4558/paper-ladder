import { useRef, useState } from 'react'
import { ladder } from '../data/current'
import { parseAnswer } from '../data/lessons/bank'
import type { Lesson } from '../data/lessons/types'
import { climb, GATE_STREAK, nextStreak, passGate } from '../engine/progress'
import { rng } from '../engine/rng'
import { figure, save, send, useSaved } from '../store'
import { Rich } from './Rich'

export function Gate({ lesson }: { lesson: Lesson }) {
  const { progress } = useSaved(), g = useRef(rng(crypto.getRandomValues(new Uint32Array(1))[0]!))
  const [q, setQ] = useState(() => lesson.gate.make(g.current)), [text, setText] = useState(''), [streak, setStreak] = useState(0)
  const [result, setResult] = useState<'right' | 'wrong' | null>(null), [bad, setBad] = useState(false), input = useRef<HTMLInputElement>(null)
  const passed = streak >= GATE_STREAK
  const next = () => {
    let n = lesson.gate.make(g.current)
    for (let i = 0; n.ask === q.ask && i < 20; i++) n = lesson.gate.make(g.current)
    setQ(n); setText(''); setResult(null); setTimeout(() => input.current?.focus())
  }
  const check = () => {
    const v = q.options ? (text ? Number(text) : null) : parseAnswer(text)
    setBad(v === null); if (v === null) return
    const right = Math.abs(v - q.answer) <= q.tolerance, s = nextStreak(streak, right)
    setResult(right ? 'right' : 'wrong'); setStreak(s)
    figure(s >= GATE_STREAK ? 'gate:3' : `gate:${s}`, 9 + s); if (right) send('burst')
    if (s >= GATE_STREAK) save({ progress: passGate(progress, lesson.id, Date.now()) })
  }
  const onward = climb(ladder, progress)[0]
  return (
    <div className="gate">
      <div className="streak" role="img" aria-label={`${streak} of ${GATE_STREAK} in a row`}>{Array.from({ length: GATE_STREAK }, (_, i) => <i key={i} className={i < streak ? 'on' : ''} />)}</div>
      {passed ? <div role="status"><h3>You passed {ladder.get(lesson.id).title.replace(/^The /, 'the ')}.</h3><p>We’ll check it again in a few days, because remembering later is the real test.</p>
          <p className="actions">{onward && <a className="button" href={`#ladder-${onward}`}>Next: {ladder.get(onward).title}</a>}<a className="button line" href="#ladder">Back to the ladder</a></p></div>
        : <form onSubmit={e => { e.preventDefault(); result ? next() : check() }}>
          <p className="ask"><Rich>{q.ask}</Rich></p>
          {q.options ? <fieldset disabled={!!result}><legend className="sr">Choose an answer</legend>{q.options.map((o, i) => <label key={o} className={`option${text === String(i) ? ' on' : ''}`}><input type="radio" name="gate" checked={text === String(i)} onChange={() => { setText(String(i)); setBad(false) }} /><span><Rich>{o}</Rich></span></label>)}</fieldset>
            : <label>Your answer<input ref={input} value={text} readOnly={!!result} onChange={e => { setText(e.target.value); setBad(false) }} autoComplete="off" aria-invalid={bad} aria-describedby="gate-help" /></label>}
          <p id="gate-help" className="note" role={bad ? 'alert' : undefined}>{q.options ? (bad ? 'Choose an answer first.' : '') : bad ? 'Enter one number, such as 4, −2.5 or 3/10.' : 'A number or a fraction.'}</p>
          {result && <div className={`result ${result}`} role="status"><b>{result === 'right' ? 'Correct.' : `Not this time. The answer is ${q.options ? '' : `${String(q.answer).replace('-', '−')}.`}`}</b> {q.options && result === 'wrong' && <><Rich>{q.options[q.answer]!}</Rich>. </>}<Rich>{q.because}</Rich>
            {result === 'wrong' && <p>Your run starts again. {lesson.gate.revisit[0] === lesson.id ? <>If this keeps happening, go back to the worked examples above.</> : <>If this keeps happening, look back at {lesson.gate.revisit.map((id, i) => <span key={id}>{i > 0 && ' and '}<a href={`#ladder-${id}`}>{ladder.get(id).title.toLowerCase()}</a></span>)}.</>}</p>}</div>}
          <button className="button">{result ? 'Next question' : 'Check answer'}</button>
        </form>}
    </div>
  )
}
