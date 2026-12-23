import { useEffect, useState } from 'react'
import { api, useMe } from '../account'
import { books, openBook, saveBook, type Book } from '../library'
import { figure } from '../store'
export default function Shared({ link }: { link: string }) {
  const me = useMe(), [got, setGot] = useState<{ book: Book; reviewed: boolean } | null>(null), [error, setError] = useState('')
  useEffect(() => { figure('page', 1); api<{ book: Book; reviewed: boolean }>('GET', `/shared/${encodeURIComponent(link)}`).then(setGot, e => setError(e.message)) }, [link])
  const add = () => { // your own copy, unless you already have this one
    try { if (!books().some(b => b.id === got!.book.id)) saveBook(got!.book); openBook(got!.book.id, '#start') } catch (e) { setError((e as Error).message) }
  }
  return <main className="stage"><div className="card">{got ? <><h1>{got.book.paper.title}</h1><p>{[got.book.paper.authors, got.book.paper.year || ''].filter(Boolean).join(', ')}</p>
    <p>A ladder of {got.book.concepts.length} steps, with {((n: number) => `${n} ${n === 1 ? 'lesson' : 'lessons'}`)(Object.keys(got.book.lessons).length)} written so far.</p><p className="note">{got.reviewed ? 'A person has reviewed this ladder.' : 'Claude wrote this ladder and nobody has reviewed it, so trust the paper over it.'}</p>{error && <p role="alert" className="wrong">{error}</p>}
    <p className="actions"><button className="button" onClick={add}>Climb this ladder</button>{me.user?.admin && <button className="button line" onClick={() => api('PUT', `/shared/${link}/reviewed`, { reviewed: !got.reviewed }).then(() => setGot({ ...got, reviewed: !got.reviewed }), e => setError(e.message))}>{got.reviewed ? 'Take off the shelf' : 'Mark as reviewed'}</button>}</p></>
    : error ? <><h1>We can’t open that.</h1><p>{error}</p><p className="actions"><a className="button" href="#papers">See my papers</a></p></> : <p role="status">Opening the ladder…</p>}</div></main>
}
