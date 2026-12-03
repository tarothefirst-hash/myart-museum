import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../auth'
import { supabase } from '../supabase'
import { Logo } from '../components/Facade'

export default function Auth() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const next = params.get('next') || '/dashboard'
  const safeNext = next.startsWith('/') && !next.startsWith('//') ? next : '/dashboard'

  const [mode, setMode] = useState(params.get('mode') === 'signup' ? 'signup' : 'signin')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [info, setInfo] = useState('')

  useEffect(() => { document.title = 'Sign in · MyArt Museum' }, [])
  useEffect(() => { if (user) navigate(safeNext, { replace: true }) }, [user, safeNext, navigate])

  async function submit(e) {
    e.preventDefault()
    setErr('')
    setInfo('')
    setBusy(true)
    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { display_name: name.trim() },
            emailRedirectTo: `${window.location.origin}${safeNext}`,
          },
        })
        if (error) throw error
        if (!data.session) {
          setInfo('Almost there! Check your email and click the confirmation link, then come back and sign in.')
          setMode('signin')
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
      }
    } catch (ex) {
      setErr(ex.message || 'Something went wrong.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth-page">
      <Link to="/" className="brand auth-brand"><Logo />MyArt Museum</Link>
      <form className="sheet auth-card" onSubmit={submit}>
        <div className="tabs" role="tablist">
          <button type="button" role="tab" aria-selected={mode === 'signin'} className={mode === 'signin' ? 'on' : ''} onClick={() => setMode('signin')}>Sign in</button>
          <button type="button" role="tab" aria-selected={mode === 'signup'} className={mode === 'signup' ? 'on' : ''} onClick={() => setMode('signup')}>Create account</button>
        </div>
        <h2>{mode === 'signup' ? 'Make your museum' : 'Welcome back'}</h2>

        {mode === 'signup' && (
          <label>Your name (shown on your plaques)
            <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={60} placeholder="Stephen" autoComplete="name" />
          </label>
        )}
        <label>Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
        </label>
        <label>Password
          <input
            type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6}
            autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
          />
        </label>

        {err && <p className="form-error" role="alert">{err}</p>}
        {info && <p className="form-info" role="status">{info}</p>}

        <button type="submit" className="btn btn-primary wide" disabled={busy}>
          {busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : 'Sign in'}
        </button>
      </form>
    </main>
  )
}
