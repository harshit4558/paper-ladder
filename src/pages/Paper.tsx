import { useEffect } from 'react'
import { ladder } from '../data/concepts'
import { paper } from '../data/paper'
import { isKnown } from '../engine/progress'
import { useSaved } from '../store'

export default function Paper() {
  const { progress, placed } = useSaved()
  useEffect(() => { scrollTo(0, 0) }, [])
  return (
    <main className="learn paper"><article>
      <header><h1>{paper.title}</h1><p className="lead">{paper.authors}, {paper.year}</p>
        <p>This guide explains each section in our own words. Keep the <a href={paper.html}>original paper</a> open beside it.</p></header>
      {paper.sections.map(s => {
        const gaps = s.needs.filter(n => !isKnown(progress, n))
        return <section key={s.n} className="part"><h2><span>{s.n}</span> {s.title}</h2><p>{s.plain}</p><p><b>As you read:</b> {s.look}</p>
          <p className="note">{placed && !gaps.length ? 'You know everything this section needs.' : <>{placed ? 'Learn first: ' : 'It uses: '}{(placed ? gaps : s.needs).map((n, i) => <span key={n}>{i > 0 && ', '}<a href={`#/ladder/${n}`}>{ladder.get(n).title.toLowerCase()}</a></span>)}.</>}</p>
          <p><a href={`${paper.html}#${s.anchor}`}>Read section {s.n} on arXiv</a></p></section>
      })}
    </article></main>
  )
}
