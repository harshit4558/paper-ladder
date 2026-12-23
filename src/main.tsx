import { lazy, StrictMode, Suspense, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/bricolage-grotesque'
import '@fontsource-variable/atkinson-hyperlegible-next'
import 'katex/dist/katex.min.css'
import './style.css'
import { ladder } from './data/current'
import { lessons } from './data/current'
import { climb, type Progress } from './engine/progress'
import { rungs } from './data/rungs'
import Home from './pages/Home'
import Ladder from './pages/Ladder'
import Learn from './pages/Learn'
import Papers from './pages/Papers'
import Paper from './pages/Paper'
import Start from './pages/Start'
import { useRoute, useSaved } from './store'
const World = lazy(() => import('./ui/World'))

function App() {
  const [page = '', id = ''] = useRoute().split('-'), { progress, placed } = useSaved(), [draft, setDraft] = useState<Progress | null>(null)
  const next = climb(ladder, progress)[0], focus = ladder.byId.has(id) ? id : placed ? next ?? 'paper' : rungs[0]!
  const reading = page === 'paper' || (page === 'learn' && !!lessons[id])
  const home = !reading && page !== 'start' && page !== 'ladder' && page !== 'papers'
  useEffect(() => { document.title = page === 'learn' && lessons[id] ? `${ladder.get(id).title} · Paper Ladder` : page === 'paper' ? 'Paper guide · Paper Ladder' : 'Paper Ladder' }, [page, id])
  return <>
    <Suspense fallback={<div className="world" />}><World progress={draft ?? progress} placed={placed} focus={page === 'ladder' ? focus : undefined} active={!reading} home={home} onPick={page === 'start' ? undefined : x => { location.hash = `#ladder-${x}` }} /></Suspense>
    <header className={`top${reading ? ' ink' : ''}`}><a href="#" className="brand">Paper Ladder</a><nav aria-label="Main"><a href="#ladder">Ladder</a><a href="#paper">Guide</a><a href="#papers">Papers</a></nav></header>
    {page === 'papers' ? <Papers /> : page === 'start' ? <Start onDraft={setDraft} /> : page === 'ladder' ? <Ladder id={focus} /> : reading ? (page === 'paper' ? <Paper /> : <Learn id={id} />) : <Home />}
  </>
}
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
