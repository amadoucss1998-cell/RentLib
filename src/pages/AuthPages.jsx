import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { DEMO, supabase, phoneEmail, normalizePhone, callFn } from '../lib/supabase'
import { QUESTIONS } from '../lib/constants'
import { Logo } from '../components/ui'
import { DemoPeople } from '../components/DemoBar'

function Shell({ title, sub, children }) {
  return (
    <div className="wrap auth">
      <div className="auth-card">
        <div className="center"><Logo size={40} /></div>
        <h1>{title}</h1>
        {sub && <p className="muted center" style={{ marginTop: -6 }}>{sub}</p>}
        {children}
      </div>
    </div>
  )
}
const digits = (p) => p.replace(/\D/g, '')

// Accounts made before numbers were tidied up may be stored exactly as typed, so try that second.
async function signIn(phone, password) {
  const first = await supabase.auth.signInWithPassword({ email: phoneEmail(normalizePhone(phone)), password })
  if (!first.error || digits(phone) === normalizePhone(phone) || !/invalid/i.test(first.error.message)) return first
  return supabase.auth.signInWithPassword({ email: phoneEmail(phone), password })
}

export function Login() {
  const nav = useNavigate()
  const loc = useLocation()
  const [phone, setPhone] = useState('')
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(e) {
    e.preventDefault(); setErr(''); setBusy(true)
    const { error } = await signIn(phone, pw)
    setBusy(false)
    if (error) return setErr(/invalid/i.test(error.message) ? 'Wrong phone number or password.' : error.message)
    nav(loc.state?.from || '/', { replace: true })
  }
  return (
    <Shell title="Log in" sub={loc.state?.msg}>
      <form className="form" onSubmit={submit}>
        <label>Phone number<input type="tel" required inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0770 000 000" /></label>
        <label>Password<input type="password" required autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} /></label>
        {err && <div className="error">{err}</div>}
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
        <div className="row-between small"><Link to="/forgot">Forgot password?</Link><Link to="/signup" state={loc.state}>Create an account</Link></div>
        {DEMO && <div><div className="label">Or try the demo as</div><DemoPeople onPick={() => nav(loc.state?.from || '/', { replace: true })} /></div>}
      </form>
    </Shell>
  )
}

export function Signup() {
  const nav = useNavigate()
  const loc = useLocation()
  const [f, setF] = useState({ name: '', phone: '', password: '', role: 'renter', agency_name: '', question: QUESTIONS[0], answer: '' })
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }))
  async function submit(e) {
    e.preventDefault(); setErr('')
    if (digits(f.phone).length < 7) return setErr('Please enter a valid phone number.')
    if (f.password.length < 8) return setErr('Password must be at least 8 characters.')
    setBusy(true)
    try {
      await callFn('signup', { ...f, phone: normalizePhone(f.phone) })
      const { error } = await signIn(f.phone, f.password)
      if (error) throw error
      nav(f.role === 'renter' ? (loc.state?.from || '/') : '/post', { replace: true })
    } catch (e2) { setErr(e2.message) }
    setBusy(false)
  }
  return (
    <Shell title="Create your account" sub="Free. No email needed.">
      <form className="form" onSubmit={submit}>
        <div>
          <div className="label">I want to</div>
          <div className="seg col3">
            <button type="button" className={f.role === 'renter' ? 'on' : ''} onClick={() => set('role', 'renter')}>Rent a home</button>
            <button type="button" className={f.role === 'landlord' ? 'on' : ''} onClick={() => set('role', 'landlord')}>Post my home</button>
            <button type="button" className={f.role === 'agent' ? 'on' : ''} onClick={() => set('role', 'agent')}>Post as an agent</button>
          </div>
        </div>
        <label>Your name<input required maxLength="60" autoComplete="name" value={f.name} onChange={(e) => set('name', e.target.value)} /></label>
        {f.role === 'agent' && <label>Agency name (optional)<input maxLength="80" value={f.agency_name} onChange={(e) => set('agency_name', e.target.value)} /></label>}
        <label>Phone number<input type="tel" required inputMode="tel" autoComplete="tel" value={f.phone} onChange={(e) => set('phone', e.target.value)} placeholder="0770 000 000" /></label>
        <label>Password<input type="password" required minLength="8" autoComplete="new-password" value={f.password} onChange={(e) => set('password', e.target.value)} placeholder="At least 8 characters" /></label>
        <label>Security question <span className="muted small">(to reset your password if you forget it)</span>
          <select value={f.question} onChange={(e) => set('question', e.target.value)}>{QUESTIONS.map((q) => <option key={q}>{q}</option>)}</select>
        </label>
        <label>Answer<input required maxLength="100" value={f.answer} onChange={(e) => set('answer', e.target.value)} /></label>
        <p className="muted small" style={{ margin: 0 }}>Your phone number is private. Other users only see your name.</p>
        {DEMO && <p className="note" style={{ margin: 0 }}>This is a demo. The account is only kept in this browser, so don't use a password you use elsewhere.</p>}
        {err && <div className="error">{err}</div>}
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button>
        <div className="center small">Already have an account? <Link to="/login" state={loc.state}>Log in</Link></div>
      </form>
    </Shell>
  )
}

export function Forgot() {
  const nav = useNavigate()
  const [phone, setPhone] = useState('')
  const [question, setQuestion] = useState('')
  const [stored, setStored] = useState('')
  const [answer, setAnswer] = useState('')
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  async function step1(e) {
    e.preventDefault(); setErr(''); setBusy(true)
    const ask = async (p) => { const r = await callFn('recover', { action: 'question', phone: p }); setStored(p); setQuestion(r.question) }
    try { await ask(normalizePhone(phone)) }
    catch (e2) {
      try { if (digits(phone) === normalizePhone(phone)) throw e2; await ask(digits(phone)) } catch (e3) { setErr(e3.message) }
    }
    setBusy(false)
  }
  async function step2(e) {
    e.preventDefault(); setErr(''); setBusy(true)
    try {
      await callFn('recover', { action: 'reset', phone: stored, answer, password: pw })
      await supabase.auth.signInWithPassword({ email: phoneEmail(stored), password: pw })
      setDone(true); setTimeout(() => nav('/'), 1200)
    } catch (e2) { setErr(e2.message) }
    setBusy(false)
  }
  return (
    <Shell title="Reset your password">
      {done ? <p className="center">Password changed. You're logged in.</p> : !question ? (
        <form className="form" onSubmit={step1}>
          <label>Phone number<input type="tel" required inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} /></label>
          {err && <div className="error">{err}</div>}
          <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Checking…' : 'Next'}</button>
          <div className="center small"><Link to="/login">Back to log in</Link></div>
        </form>
      ) : (
        <form className="form" onSubmit={step2}>
          <p style={{ margin: 0 }}><b>{question}</b></p>
          <label>Your answer<input required value={answer} onChange={(e) => setAnswer(e.target.value)} /></label>
          <label>New password<input type="password" required minLength="8" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} /></label>
          {err && <div className="error">{err}</div>}
          <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Saving…' : 'Change password'}</button>
        </form>
      )}
    </Shell>
  )
}
