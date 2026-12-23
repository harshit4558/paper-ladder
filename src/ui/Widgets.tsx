import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'

const f = (n: number, d = 2) => (Math.abs(n) < 0.5 * 10 ** -d ? 0 : n).toFixed(d).replace('-', '−')
export const softmaxOf = (x: number[]) => { const m = Math.max(...x), e = x.map(v => Math.exp(v - m)), s = e.reduce((a, b) => a + b, 0); return e.map(v => v / s) }

type P = [number, number]
export function VectorWidget() {
  const [a, setA] = useState<P>([3, 2]), [b, setB] = useState<P>([-1, 3]), [c, setC] = useState(2), s: P = [a[0] + c * b[0], a[1] + c * b[1]]
  const slide = (label: string, v: number, set: (n: number) => void, max = 3) => <label>{label}<input type="range" min={-max} max={max} step={1} value={v} onChange={e => set(+e.target.value)} /><output>{f(v, 0)}</output></label>
  return (
    <div className="widget split">
      <svg viewBox="-10 -10 20 20" className="wide" role="img" aria-label={`a plus ${c} times b is ${s[0]}, ${s[1]}`}>
        {Array.from({ length: 19 }, (_, i) => i - 9).map(n => <g key={n} className="grid"><line x1={n} x2={n} y1={-9.5} y2={9.5} /><line y1={n} y2={n} x1={-9.5} x2={9.5} /></g>)}
        <g className="va"><line x1={0} y1={0} x2={a[0]} y2={-a[1]} /></g><g className="vb"><line x1={a[0]} y1={-a[1]} x2={s[0]} y2={-s[1]} /></g>
        <g className="vs"><line x1={0} y1={0} x2={s[0]} y2={-s[1]} /><circle cx={s[0]} cy={-s[1]} r={0.4} /></g>
      </svg>
      <div className="readout"><p>Walk along <b className="ca">a</b>, then along <b className="cb">b</b>. The dark arrow is the shortcut.</p>
        <div className="sliders">{slide('a, east', a[0], n => setA([n, a[1]]))}{slide('a, north', a[1], n => setA([a[0], n]))}{slide('b, east', b[0], n => setB([n, b[1]]))}{slide('b, north', b[1], n => setB([b[0], n]))}{slide('Stretch b', c, setC, 2)}</div>
        <p aria-live="polite">You end at <b>({f(s[0], 0)}, {f(s[1], 0)})</b>, which is <b>{f(Math.hypot(...s))}</b> from the start.</p></div>
    </div>
  )
}

/** Chance of each total after n coin-flip steps of +1 or -1. */
function walkOdds(n: number) { let p = [1]; for (let i = 0; i < n; i++) p = Array.from({ length: p.length + 1 }, (_, k) => ((p[k] ?? 0) + (p[k - 1] ?? 0)) / 2); return p }
export function SpreadWidget() {
  const [n, setN] = useState(4), p = walkOdds(n), top = Math.max(...p), sd = Math.sqrt(n), x = (t: number) => 50 + t * 1.45
  return (
    <div className="widget">
      <svg viewBox="0 0 100 42" role="img" aria-label={`Where ${n} random steps end up. The standard deviation is ${f(sd)}.`}>
        <rect className="band" x={x(-sd)} width={x(sd) - x(-sd)} y={0} height={36} />
        {p.map((q, k) => <rect key={k} className="col" x={x(2 * k - n) - 1.05} width={2.1} y={36 - (q / top) * 32} height={(q / top) * 32} />)}
        <line x1={0} x2={100} y1={36} y2={36} className="axis" />{[-32, -16, 0, 16, 32].map(t => <text key={t} x={x(t)} y={40.5} textAnchor="middle" className="small">{f(t, 0)}</text>)}
      </svg>
      <div className="sliders"><label>Steps<input type="range" min={1} max={32} value={n} onChange={e => setN(+e.target.value)} /><output>{n}</output></label></div>
      <p aria-live="polite">After <b>{n}</b> steps of +1 or −1, the furthest you can be is {n}. The shaded band, one standard deviation each way, is <b>{f(sd)}</b>.</p>
      <p>Go from 4 steps to 16. Four times the steps gives only twice the spread.</p>
    </div>
  )
}

// Hand-made positions for the picture.
const places: [string, number, number][] = [['cat', 2, 7.4], ['dog', 3.1, 8.2], ['horse', 4.1, 6.9], ['bus', 8, 3.2], ['car', 7.1, 2.3], ['train', 8.8, 2], ['happy', 2.2, 2.4], ['sad', 3.2, 1.7], ['angry', 2.6, 0.9], ['bank', 6.4, 5.6]]
export function EmbeddingWidget() {
  const [w, setW] = useState('cat'), me = places.find(p => p[0] === w)!, near = places.filter(p => p[0] !== w).map(p => ({ p, d: Math.hypot(p[1] - me[1], p[2] - me[2]) })).sort((a, b) => a.d - b.d).slice(0, 3)
  return (
    <div className="widget split">
      <svg viewBox="0 0 10.7 9.4" role="img" aria-label={`Map of words. Nearest to ${w}: ${near.map(n => n.p[0]).join(', ')}`}>
        {near.map(n => <line key={n.p[0]} className="near" x1={me[1]} y1={9 - me[2]} x2={n.p[1]} y2={9 - n.p[2]} />)}
        {places.map(p => <g key={p[0]} className={p[0] === w ? 'dot on' : 'dot'} onClick={() => setW(p[0])}><circle cx={p[1]} cy={9 - p[2]} r={0.17} /><text x={p[1] + 0.28} y={9 - p[2] + 0.16}>{p[0]}</text></g>)}
      </svg>
      <div className="readout"><p>Choose a word to see its neighbours.</p><div className="chips">{places.map(p => <button key={p[0]} aria-pressed={p[0] === w} onClick={() => setW(p[0])}>{p[0]}</button>)}</div>
        <p aria-live="polite">Closest to “{w}”: {near.map(n => `${n.p[0]} (${f(n.d, 1)})`).join(', ')}.</p><p className="note">We placed these by hand. A real map has hundreds of directions and is learned from text.</p></div>
    </div>
  )
}

export function DotWidget() {
  const [v, setV] = useState<[P, P]>([[3, 1], [1, 3]]), held = useRef<number | null>(null), svg = useRef<SVGSVGElement>(null)
  const clamp = (n: number) => Math.max(-4, Math.min(4, Math.round(n * 2) / 2))
  const put = (i: number, p: P) => setV(o => (i === 0 ? [p, o[1]] : [o[0], p]))
  const move = (e: PointerEvent) => {
    if (held.current === null || !svg.current) return
    const b = svg.current.getBoundingClientRect()
    put(held.current, [clamp(((e.clientX - b.left) / b.width) * 10 - 5), clamp(5 - ((e.clientY - b.top) / b.height) * 10)])
  }
  const key = (i: number) => (e: KeyboardEvent) => {
    const d = ({ ArrowLeft: [-0.5, 0], ArrowRight: [0.5, 0], ArrowUp: [0, 0.5], ArrowDown: [0, -0.5] } as Record<string, P>)[e.key]
    if (d) { e.preventDefault(); put(i, [clamp(v[i]![0] + d[0]), clamp(v[i]![1] + d[1])]) }
  }
  const [a, b] = v, dot = a[0] * b[0] + a[1] * b[1], la = Math.hypot(...a), lb = Math.hypot(...b), cos = la && lb ? dot / (la * lb) : null
  return (
    <div className="widget split">
      <svg ref={svg} viewBox="-5 -5 10 10" onPointerMove={move} onPointerUp={() => (held.current = null)} role="group" aria-label="Two arrows you can move">
        {Array.from({ length: 9 }, (_, i) => i - 4).map(n => <g key={n} className="grid"><line x1={n} x2={n} y1={-4.5} y2={4.5} /><line y1={n} y2={n} x1={-4.5} x2={4.5} /></g>)}
        {v.map((p, i) => <g key={i} className={i ? 'vb' : 'va'}>
          <line x1={0} y1={0} x2={p[0]} y2={-p[1]} />
          <circle className="grab" cx={p[0]} cy={-p[1]} r={0.75} tabIndex={0} role="button" aria-label={`Arrow ${'ab'[i]} at ${p[0]}, ${p[1]}. Use the arrow keys to move it.`} onKeyDown={key(i)}
            onPointerDown={e => { held.current = i; svg.current?.setPointerCapture(e.pointerId) }} />
          <circle className="tip" cx={p[0]} cy={-p[1]} r={0.24} /><text x={p[0] + 0.4} y={-p[1] - 0.35}>{'ab'[i]}</text></g>)}
      </svg>
      <div className="readout" aria-live="polite">
        <p>Drag either arrow.</p>
        <output className="big">{f(dot, dot % 1 ? 2 : 0)}</output>
        <p className="calc">{f(a[0], 1)} × {f(b[0], 1)} + {f(a[1], 1)} × {f(b[1], 1)}</p>
        <p>{dot === 0 ? 'Zero: they’re at right angles, or one has no length.' : dot > 0 ? 'Positive: they point broadly the same way.' : 'Negative: they point broadly apart.'}</p>
        <p>Cosine similarity: <b>{cos === null ? 'undefined' : f(cos)}</b></p>
      </div>
    </div>
  )
}

export function SoftmaxWidget() {
  const [x, setX] = useState([2, 1, -1]), [scale, setScale] = useState(1), p = softmaxOf(x.map(v => v * scale))
  return (
    <div className="widget">
      <div className="bars">{p.map((w, i) => <div key={i} className="bar"><i style={{ height: `${Math.max(w * 100, 0.6)}%` }} /><b>{f(w)}</b></div>)}</div>
      <div className="sliders">
        {x.map((v, i) => <label key={i}>Score {i + 1}<input type="range" min={-4} max={4} step={0.5} value={v} onChange={e => setX(x.map((o, j) => (j === i ? +e.target.value : o)))} /><output>{f(v, 1)}</output></label>)}
        <label>Multiply all by<input type="range" min={0} max={8} step={0.25} value={scale} onChange={e => setScale(+e.target.value)} /><output>{f(scale)}</output></label>
      </div>
      <button className="quiet" onClick={() => setX(x.map(v => v + (Math.max(...x) + 1 > 4 ? -1 : 1)))}>Shift every score by one</button>
      <p>Shift all the scores and watch the bars stay still. Then change the multiplier.</p>
      <p>Slope of the top weight: <b>{f(Math.max(...p) * (1 - Math.max(...p)), 3)}</b>. As it nears zero, learning stalls.</p>
    </div>
  )
}

const words = ['The', 'animal', 'was', 'tired', 'so', 'it', 'slept'] as const
// Hand-made: [is a living thing, is a state, is an action]
const keys = [[0, 0, 0], [3, 0, 0], [0, 0.6, 0.6], [0, 3, 0], [0, 0, 0], [1, 0, 0], [0.4, 0.6, 3]]
const asks: Record<number, { q: number[]; says: string }> = {
  5: { q: [1.3, 0.1, 0], says: '“it” is looking for a living thing' }, 3: { q: [1.2, 0.5, 0], says: '“tired” is looking for who is tired' }, 6: { q: [1, 0.9, 0], says: '“slept” is looking for who slept, and why' },
}
export function AttentionWidget() {
  const [at, setAt] = useState(5), [sharp, setSharp] = useState(1)
  const ask = asks[at]!, w = softmaxOf(keys.map(k => sharp * k.reduce((s, v, i) => s + v * ask.q[i]!, 0)))
  return (
    <div className="widget">
      <p>Choose a word to ask the question. Darker words get more attention.</p>
      <div className="words">{words.map((x, i) => {
        const style = { '--w': w[i] } as React.CSSProperties, inner = <><span>{x}</span><small>{f(w[i]!)}</small></>
        return asks[i] ? <button key={i} style={style} aria-pressed={at === i} onClick={() => setAt(i)}>{inner}</button> : <div key={i} style={style}>{inner}</div>
      })}</div>
      <p aria-live="polite">Here, {ask.says}.</p>
      <div className="sliders"><label>Score size<input type="range" min={0} max={4} step={0.1} value={sharp} onChange={e => setSharp(+e.target.value)} /><output>{f(sharp, 1)}</output></label></div>
      <p>At zero, every word counts equally. At four, one word takes nearly everything.</p>
      <p className="note">We made these numbers by hand to show the mechanism. They don’t come from a trained model.</p>
    </div>
  )
}
