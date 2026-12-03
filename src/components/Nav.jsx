import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth'
import { supabase } from '../supabase'
import { Logo } from './Facade'

export default function Nav() {
  const { user } = useAuth()
  const navigate = useNavigate()

  async function signOut() {
    await supabase.auth.signOut()
    navigate('/')
  }

  return (
    <header className="topbar">
      <Link to="/" className="brand"><Logo />MyArt Museum</Link>
      <nav className="nav-right">
        {user ? (
          <>
            <Link className="btn btn-ghost btn-sm" to="/dashboard">My museums</Link>
            <button className="btn btn-ghost btn-sm" onClick={signOut}>Sign out</button>
          </>
        ) : (
          <Link className="btn btn-ghost btn-sm" to="/auth">Sign in</Link>
        )}
      </nav>
    </header>
  )
}
