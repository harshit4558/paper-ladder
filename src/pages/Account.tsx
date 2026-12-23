import { useEffect, useRef, useState } from 'react'
import { api, refresh, signOut, useMe, wipe } from '../account'
import { figure, send } from '../store'

const modes = { enter: ['Sign in', 'Sign in'], join: ['Make an account', 'Make my account'], recover: ['Use your recovery code', 'Set a new password'] } as const
export default function Account() {
  const me = useMe(), [mode, setMode] = useState<keyof typeof modes>('enter'), [name, setName] = useState(''), [password, setPassword] = useState(''), [code, setCode] = useState(''), [given, setGiven] = useState(''), [error, setError] = useState(''), [busy, setBusy] = useState(false), [sure, setSure] = useState(false), head = useRef<HTMLHeadingElement>(null)
  useEffect(() => { figure(me.user ? `text:${me.user.name}` : 'door', me.user ? 1 : 0) }, [me.user])
  useEffect(() => { if (given) head.current?.focus() }, [given])
  const act = async (f: () => Promise<void>) => { setBusy(true); setError(''); try { await f() } catch (e) { setError((e as Error).message) } setBusy(false) }
  const go = () => act(async () => {
    const r = await api<{ code?: string }>('POST', `/${mode}`, mode === 'recover' ? { name, code, password } : { name, password })
    send('burst'); setPassword(''); setCode(''); if (r.code) setGiven(r.code); await refresh()
  })
  const wrong = error && <p role="alert" className="wrong">{error}</p>
  if (given) return <main className="stage"><div className="card"><h1 ref={head} tabIndex={-1}>Keep this code safe.</h1><p>It’s the only way back in if you forget your password. We don’t ask for your email, so we can’t send you a new one.</p>
    <p className="code">{given}</p><p className="actions"><button className="button" onClick={() => { setGiven(''); location.hash = '#papers' }}>I’ve saved it</button></p></div></main>
  if (me.user) return <main className="stage"><div className="card"><h1>Hello, {me.user.name}.</h1><p>Your papers, lessons and progress follow you to any device you sign in on.</p>{me.trouble && <p role="alert" className="wrong">{me.trouble}</p>}
    {sure ? <form onSubmit={e => { e.preventDefault(); void act(async () => { await api('DELETE', '/me', { password }); wipe() }) }}><h2>Delete your account?</h2><p>This removes your papers, lessons, progress and share links for good.</p>
      <label className="field">Your password<input type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" /></label>{wrong}<p className="actions"><button className="button" disabled={busy}>Delete it all</button><button type="button" className="button line" onClick={() => { setSure(false); setError('') }}>Keep my account</button></p></form>
      : <>{wrong}<p className="actions"><a className="button" href="#papers">My papers</a><button className="button line" disabled={busy} onClick={() => act(signOut)}>Sign out</button></p><p className="note">Signing out clears your papers from this browser. They stay in your account.</p><button className="quiet" onClick={() => setSure(true)}>Delete my account</button></>}</div></main>
  const swap = (m: keyof typeof modes, label: string) => <button type="button" className="quiet" onClick={() => { setMode(m); setError('') }}>{label}</button>
  return <main className="stage"><div className="card"><h1>{modes[mode][0]}</h1>{mode === 'join' && <p>Your progress on this device comes with you.</p>}
    <form onSubmit={e => { e.preventDefault(); void go() }}>
      <label className="field">Name<input value={name} onChange={e => setName(e.target.value.trim())} autoComplete="username" autoCapitalize="none" spellCheck={false} required /></label>
      {mode === 'recover' && <label className="field">Recovery code<input value={code} onChange={e => setCode(e.target.value)} autoComplete="off" spellCheck={false} required /></label>}
      <label className="field">{mode === 'enter' ? 'Password' : 'New password'}<input type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete={mode === 'enter' ? 'current-password' : 'new-password'} minLength={mode === 'enter' ? undefined : 10} required /></label>{mode !== 'enter' && <p className="note">At least 10 characters.</p>}
      {wrong}<button className="button" disabled={busy}>{busy ? 'One moment…' : modes[mode][1]}</button></form>
    <p className="swap">{mode !== 'join' && swap('join', 'Make an account')}{mode !== 'enter' && swap('enter', 'Sign in instead')}{mode !== 'recover' && swap('recover', 'I forgot my password')}</p></div></main>
}
