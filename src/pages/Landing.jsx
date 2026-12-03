import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Nav from '../components/Nav'
import Facade from '../components/Facade'
import MuseumCard from '../components/MuseumCard'
import { useAuth } from '../auth'
import { supabase } from '../supabase'

export default function Landing() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const listRef = useRef(null)
  const [museums, setMuseums] = useState(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    document.title = 'MyArt Museum'
    let alive = true
    supabase
      .from('museums')
      .select('id, name, slug, colors, owner_name')
      .eq('visibility', 'public')
      .order('created_at', { ascending: false })
      .limit(24)
      .then(({ data, error: e }) => {
        if (!alive) return
        if (e) setError(true)
        setMuseums(data || [])
      })
    return () => { alive = false }
  }, [])

  function start() {
    if (user) navigate('/dashboard?new=1')
    else navigate(`/auth?mode=signup&next=${encodeURIComponent('/dashboard?new=1')}`)
  }

  return (
    <main className="page">
      <Nav />

      <section className="hero">
        <div className="hero-art"><Facade name="MyArt Museum" /></div>
        <div>
          <h1>Your art deserves a museum.</h1>
          <p>Make your own museum, put your art on the walls, and share one link. People can walk through it right from their phone.</p>
          <div className="cta-row">
            <button className="btn btn-primary" onClick={start}>Make your museum</button>
            <button className="btn btn-ghost" onClick={() => listRef.current?.scrollIntoView({ behavior: 'smooth' })}>Visit museums</button>
          </div>
        </div>
      </section>

      <section className="section" ref={listRef}>
        <h2>Museums</h2>
        <p className="sub">Tap one to go inside.</p>
        {museums === null ? (
          <div className="page-loading small"><span className="spinner" /></div>
        ) : error ? (
          <p className="sub">Couldn't load museums. Refresh to try again.</p>
        ) : museums.length === 0 ? (
          <div className="empty-state">
            <p>No museums yet. Be the first!</p>
            <button className="btn btn-primary" onClick={start}>Make your museum</button>
          </div>
        ) : (
          <div className="cards">{museums.map((m) => <MuseumCard key={m.id} museum={m} />)}</div>
        )}
      </section>
    </main>
  )
}
