import katex from 'katex'
import { Fragment } from 'react'
const PARTS = /(\$\$[\s\S]+?\$\$|\$[^$]+?\$[.,;:?!)]*|\*\*[^*]+\*\*|https?:\/\/[^\s)]+)/g
const tex = (s: string, displayMode: boolean) => ({ __html: katex.renderToString(s, { displayMode, throwOnError: false, output: 'htmlAndMathml' }) })
/** Small markup: $maths$, $$display maths$$, **bold** and links. Content is ours, never user input. */
export function Rich({ children }: { children: string }) {
  return <>{children.split(PARTS).map((s, i) => {
    if (s.startsWith('$$')) return <span key={i} className="display" tabIndex={0} dangerouslySetInnerHTML={tex(s.slice(2, -2), true)} />
    if (s.startsWith('$')) { // keep a full stop on the same line as its formula
      const end = s.lastIndexOf('$')
      return <span key={i} className={end < 40 ? 'hold' : undefined}><span dangerouslySetInnerHTML={tex(s.slice(1, end), false)} />{s.slice(end + 1)}</span>
    }
    if (s.startsWith('**')) return <strong key={i}>{s.slice(2, -2)}</strong>
    if (s.startsWith('http')) return <a key={i} href={s}>{s.replace(/^https?:\/\/(www\.)?/, '')}</a>
    return <Fragment key={i}>{s}</Fragment>
  })}</>
}
