import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ladder } from '../data/concepts'
import { lessons } from '../data/lessons'
import { look, useSaved, useStill } from '../store'
gsap.registerPlugin(ScrollTrigger)

const total = ladder.concepts.filter(c => c.question).length
const ready = Object.keys(lessons).length

export default function Home() {
  const root = useRef<HTMLDivElement>(null), still = useStill(), { placed } = useSaved()
  useEffect(() => {
    look(0)
    const ctx = gsap.context(() => {
      ScrollTrigger.create({ trigger: root.current, start: 'top top', end: 'bottom bottom', onUpdate: s => look(s.progress * (ladder.concepts.length - 1)) })
      if (!still) gsap.utils.toArray<HTMLElement>('.scene > div').forEach((el, i) => {
        if (i) gsap.fromTo(el, { y: 90, opacity: 0 }, { y: 0, opacity: 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top 95%', end: 'top 58%', scrub: 0.4 } })
      })
    }, root)
    return () => ctx.revert()
  }, [still])
  const start = placed ? <a className="button" href="#/ladder">Continue climbing</a> : <a className="button" href="#/start">Find my gaps</a>
  return (
    <main ref={root} className="home">
      <section className="scene first"><div>
        <h1>Read the paper you can’t read yet.</h1>
        <p>Paper Ladder finds what you’re missing and teaches you that. Then you read the real thing.</p>
        <p className="actions">{start}<a className="button line" href="#/ladder">Look around</a></p>
      </div></section>
      <section className="scene"><div>
        <h2>About six questions find your gaps.</h2>
        <p>Each concept rests on the ones below it. Get a hard one right and the easier ones under it light up too.</p>
      </div></section>
      <section className="scene"><div>
        <h2>Every step says why it’s there.</h2>
        <p>You learn the dot product before attention because attention uses it to score each key against the query. If a step has no reason, it isn’t on the ladder.</p>
      </div></section>
      <section className="scene"><div>
        <h2>You move up when you can do it.</h2>
        <p>Answer three fresh questions in a row to pass a step. We ask again after 3, 10 and 30 days.</p>
      </div></section>
      <section className="scene last"><div>
        <h2>Then you read it.</h2>
        <p>The first ladder climbs to <cite>Attention Is All You Need</cite>, the paper that introduced the Transformer. {ready} of its {total} lessons are ready, and the rest are being written.</p>
        <p className="actions">{start}<a className="button line" href="#/paper">Open the paper guide</a></p>
      </div></section>
    </main>
  )
}
