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
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw error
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
        <h2>Welcome back</h2>
        <label>Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
        </label>
        <label>Password
          <input
            type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6}
            autoComplete="current-password"
          />
        </label>

        {err && <p className="form-error" role="alert">{err}</p>}
        {info && <p className="form-info" role="status">{info}</p>}

        <button type="submit" className="btn btn-primary wide" disabled={busy}>
          {busy ? 'Please wait…' : 'Sign in'}
        </button>
      </form>
    </main>
  )
}
