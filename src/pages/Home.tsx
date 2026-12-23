import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ladder } from '../data/current'
import { lessons } from '../data/current'
import { mine, paper } from '../data/current'
import { rungs } from '../data/rungs'
import { asks, words } from '../data/sentence'
import { lowest } from '../engine/hill'
import { bus, look, send, useSaved, useStill, view } from '../store'
gsap.registerPlugin(ScrollTrigger)

const total = ladder.concepts.length - 1, ready = Object.keys(lessons).length
const useBus = (name: string, f: (detail: never) => void) => { const g = useRef(f); g.current = f; useEffect(() => { const h = (e: Event) => g.current((e as CustomEvent).detail as never); bus.addEventListener(name, h); return () => bus.removeEventListener(name, h) }, [name]) }

export default function Home() {
  const root = useRef<HTMLElement>(null), still = useStill(), { placed } = useSaved()
  const [word, setWord] = useState(5), [touched, setTouched] = useState<string | null>(null), [ball, setBall] = useState('Click the hills, or use the button.')
  useBus('word', (i: number) => setWord(i)); useBus('touch', (id: string | null) => setTouched(id))
  useBus('dropped', () => setBall('Rolling downhill…'))
  useBus('landed', (d: { loss: number; best: boolean }) => setBall(d.best ? `It found the lowest valley, with an error of ${d.loss.toFixed(2)}.` : `It got stuck at an error of ${d.loss.toFixed(2)}. The lowest valley is ${lowest.toFixed(2)}. Try another spot.`))
  useEffect(() => { view.word = word; view.wake() }, [word])
  useEffect(() => {
    // Each chapter holds its scene while pinned. The scene changes during the one screen of scrolling between chapters.
    const chapters = [...root.current!.querySelectorAll<HTMLElement>('.chapter')]
    const place = () => {
      const y = scrollY, h = innerHeight; let stage = 0, climb = 0
      chapters.forEach((c, i) => {
        const top = c.offsetTop, hold = Math.max(c.offsetHeight - h, 1)
        if (i === 1) climb = gsap.utils.clamp(0, 1, (y - top) / hold)
        if (i) stage += gsap.utils.clamp(0, 1, (y - top + h) / h)
      })
      look(climb * (rungs.length - 2), stage)
    }
    const ctx = gsap.context(() => {
      ScrollTrigger.create({ trigger: root.current, start: 'top top', end: 'bottom bottom', onUpdate: place, onRefresh: place })
      if (!still) chapters.forEach((c, i) => {
        if (i) gsap.from(c.querySelectorAll('.say > *'), { y: 70, opacity: 0, stagger: 0.12, ease: 'power2.out', scrollTrigger: { trigger: c, start: 'top 45%', end: 'top 5%', scrub: 0.5 } })
      })
    }, root)
    place()
    return () => ctx.revert()
  }, [still])
  const add = <a className="button" href="#papers">Add your paper</a>
  const start = placed ? <a className="button line" href="#ladder">Continue climbing</a> : <a className="button line" href="#start">Find my gaps</a>
  const beneath = touched ? ladder.below(touched).size : 0
  return (
    <main ref={root} className="home">
      <section className="chapter"><div className="pin"><div className="say">
        <h1>Read the paper you can’t read yet.</h1>
        <p>Give us a research paper. We’ll find what you’re missing and teach you that, so you can read the real thing.</p>
        <p className="actions">{add}{placed ? <a className="button line" href="#ladder">Continue climbing</a> : <a className="button line" href="#start">Try the example</a>}</p>
        <p className="hint">Click the storm to scatter it.</p>
      </div></div></section>
      <section className="chapter climbing"><div className="pin"><div className="say">
        <h2>Out of the storm, a ladder.</h2>
        <p>Each concept rests on the ones below it. About six questions show where you already stand.</p>
        <p className="hint" aria-live="polite">{touched ? <><b>{ladder.get(touched).title}</b> {beneath ? `rests on ${beneath} other ${beneath === 1 ? 'concept' : 'concepts'}.` : 'rests on nothing. You can start here.'}</> : 'Touch a sheet to light up everything beneath it.'}</p>
      </div></div></section>
      <section className="chapter"><div className="pin"><div className="say">
        <h2>See attention happen.</h2>
        <p>This is the big idea in our example paper. Choose a word and see which other words it’s looking at.</p>
        <p className="actions">{Object.keys(asks).map(Number).sort().map(i => <button key={i} className="button line" aria-pressed={word === i} onClick={() => setWord(i)}>{words[i]}</button>)}</p>
        <p className="hint" aria-live="polite">Here, {asks[word]!.says}. We made these numbers by hand.</p>
      </div></div></section>
      <section className="chapter"><div className="pin"><div className="say">
        <h2>Learning is rolling downhill.</h2>
        <p>Height is how wrong a model is. Training nudges it downhill, a little at a time. Drop a ball and see where it ends up.</p>
        <p className="actions"><button className="button" onClick={() => send('drop')}>Drop a ball</button></p>
        <p className="hint" aria-live="polite">{ball}</p>
      </div></div></section>
      <section className="chapter dawn"><div className="pin"><div className="say">
        <h2>Then you read it.</h2>
        {mine ? <p>Your ladder climbs to <cite>{paper.title}</cite>, in {total} steps.</p> : <p>Bring any paper, or start with ours: <cite>Attention Is All You Need</cite>, which introduced the Transformer. {ready} of its {total} lessons are ready, and the rest are being written.</p>}
        <p className="actions">{add}{start}</p>
      </div></div></section>
    </main>
  )
}
