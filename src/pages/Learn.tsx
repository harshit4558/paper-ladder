import { useRef } from 'react'
import { ladder, mine } from '../data/current'
import { lessons } from '../data/current'
import { Gate } from '../ui/Gate'
import { hasShape } from '../ui/figures'
import { useFigures } from '../ui/useFigures'
import { useStill } from '../store'
import { Rich } from '../ui/Rich'
import { AttentionWidget, DotWidget, EmbeddingWidget, SoftmaxWidget, SpreadWidget, VectorWidget } from '../ui/Widgets'

const parts = ['Goals', 'Before you start', 'The idea', 'Worked examples', 'Your turn', 'Code it', 'Mini-project', 'Reading', 'In research', 'The gate']
const widgets = { vectors: VectorWidget, spread: SpreadWidget, embeddings: EmbeddingWidget, dot: DotWidget, softmax: SoftmaxWidget, attention: AttentionWidget }
export default function Learn({ id }: { id: string }) {
  const l = lessons[id]!, c = ladder.get(id), W = l.widget && widgets[l.widget]
  const root = useRef<HTMLElement>(null), still = useStill(), formula = `text:${c.formula}`, own = hasShape(id) ? id : formula
  const shapes = [own, 'steps', own, own === formula ? 'knot' : formula, 'text:?', 'text:{ }', 'cube', 'book', 'page', 'gate:0']
  useFigures(root, still, own, [id, still])
  const jump = (n: number) => { const el = document.getElementById(`part-${n}`); el?.scrollIntoView(); el?.focus({ preventScroll: true }) }
  const H = ({ n }: { n: number }) => <h2 id={`part-${n}`} tabIndex={-1} data-figure={shapes[n]}>{parts[n]}</h2>
  return (
    <main className="learn" ref={root}>
      <nav aria-label="In this lesson"><a href={`#ladder-${id}`}>← Ladder</a><ol>{parts.map((p, n) => <li key={p}><button onClick={() => jump(n)}>{p}</button></li>)}</ol></nav>
      <article>
        <header><h1>{c.title}</h1><p className="lead">{c.line}</p><p className="note">About {l.minutes} minutes, plus the project.</p>{mine && <p className="note">Claude wrote this lesson. Its gate questions were answered twice and matched. Nobody has reviewed the rest, and the code hasn’t been run.</p>}</header>
        <H n={0} /><p>By the end you’ll be able to:</p><ul>{l.objectives.map(o => <li key={o}><Rich>{o}</Rich></li>)}</ul>
        <H n={1} />{!l.recall.length && <p>Nothing. This step starts from the ground.</p>}<dl>{l.recall.map(r => <div key={r.concept}><dt><a href={`#ladder-${r.concept}`}>{ladder.get(r.concept).title}</a></dt><dd><Rich>{r.text}</Rich></dd></div>)}</dl>
        <H n={2} />{l.theory.map((t, i) => <section key={t.heading}><h3>{t.heading}</h3>{t.body.map(b => <p key={b}><Rich>{b}</Rich></p>)}{i === (l.widget === 'spread' ? 3 : 1) && W && <W />}</section>)}
        <H n={3} />{l.examples.map(e => <section key={e.title}><h3>{e.title}</h3><ol>{e.steps.map(s => <li key={s}><Rich>{s}</Rich></li>)}</ol></section>)}
        <H n={4} /><p>Try each one before you open the answer. They get harder.</p>{l.problems.map(p => <div className="problem" key={p.ask}><p><Rich>{p.ask}</Rich></p><details><summary>Show the answer</summary><p><Rich>{p.answer}</Rich></p></details></div>)}
        <H n={5} /><p>{l.practice.goal}</p><pre tabIndex={0}><code>{l.practice.starter}</code></pre><p>It should print:</p><pre tabIndex={0}><code>{l.practice.expected}</code></pre><details><summary>Show one solution</summary><pre tabIndex={0}><code>{l.practice.solution}</code></pre></details>
        <H n={6} /><p><b>{l.project.goal}</b></p><ol>{l.project.steps.map(s => <li key={s}>{s}</li>)}</ol><p><b>Hand in:</b> {l.project.deliver}</p><p><b>It’s good when:</b></p><ul>{l.project.judge.map(s => <li key={s}>{s}</li>)}</ul><p><b>Go further:</b> {l.project.extend}</p>
        <H n={7} />{l.reading.map(r => <div className="book" key={r.title}><p><a href={r.url}>{mine ? `Find “${r.title}”` : r.title}</a><br /><span className="note">{r.by}</span></p><p><b>Read:</b> {r.what} {r.why}</p></div>)}
        <H n={8} />{l.research.map(r => <p key={r}><Rich>{r}</Rich></p>)}
        <H n={9} /><p>{l.gate.note}</p><Gate key={id} lesson={l} />
      </article>
    </main>
  )
}
