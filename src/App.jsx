import { Link, Route, Routes } from 'react-router-dom'
import { isConfigured } from './supabase'
import { RequireAuth } from './auth'
import Landing from './pages/Landing'
import Auth from './pages/Auth'
import Dashboard from './pages/Dashboard'
import Museum from './pages/Museum'

function SetupNotice() {
  return (
    <main className="page center-page">
      <div className="empty-state setup">
        <h2>Connect Supabase to open the doors</h2>
        <p>Copy <code>.env.example</code> to <code>.env.local</code>, paste in your Supabase project URL and anon/publishable key, then restart <code>npm run dev</code>.</p>
        <p>The README has the full setup steps.</p>
      </div>
    </main>
  )
}

function NotFound() {
  return (
    <main className="page center-page">
      <div className="empty-state">
        <h2>Page not found</h2>
        <p>This page doesn't exist.</p>
        <Link className="btn btn-primary" to="/">Go home</Link>
      </div>
    </main>
  )
}

export default function App() {
  if (!isConfigured) return <SetupNotice />
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/auth" element={<Auth />} />
      <Route path="/dashboard" element={<RequireAuth><Dashboard /></RequireAuth>} />
      <Route path="/m/:slug" element={<Museum />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
