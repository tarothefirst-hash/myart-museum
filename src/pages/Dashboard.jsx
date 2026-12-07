import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import Nav from '../components/Nav'
import MuseumCard from '../components/MuseumCard'
import MuseumForm from '../components/MuseumForm'
import { useAuth } from '../auth'
import { useToast } from '../components/Toast'
import { supabase } from '../supabase'
import { friendlyError } from '../lib'

export default function Dashboard() {
  const { user, displayName } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const [museums, setMuseums] = useState(null)
  const [creating, setCreating] = useState(params.get('new') === '1')

  useEffect(() => {
    document.title = 'My museums · MyArt Museum'
    let alive = true
    supabase
      .from('museums')
      .select('id, name, slug, colors, visibility, owner_name, views')
      .eq('owner_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (!alive) return
        if (error) toast(friendlyError(error))
        setMuseums(data || [])
      })
    return () => { alive = false }
  }, [user.id, toast])

  function closeCreate() {
    setCreating(false)
    if (params.get('new')) setParams({}, { replace: true })
  }

  async function create(values) {
    const { error } = await supabase.from('museums').insert({ ...values, owner_name: displayName })
    if (error) throw new Error(friendlyError(error))
    toast('Museum created! Tap ⋯ to change its colors.')
    navigate(`/m/${values.slug}`)
  }

  return (
    <main className="page">
      <Nav />
      <section className="section dash">
        <div className="dash-head">
          <div>
            <h2>My museums</h2>
            <p className="sub">Signed in as {displayName}</p>
          </div>
          <button className="btn btn-primary" onClick={() => setCreating(true)}>+ New museum</button>
        </div>
        {museums === null ? (
          <div className="page-loading small"><span className="spinner" /></div>
        ) : museums.length === 0 ? (
          <div className="empty-state">
            <p>You don't have a museum yet.</p>
            <button className="btn btn-primary" onClick={() => setCreating(true)}>Make your museum</button>
          </div>
        ) : (
          <div className="cards">{museums.map((m) => <MuseumCard key={m.id} museum={m} showVisibility />)}</div>
        )}
      </section>
      {creating && <MuseumForm mode="create" onSubmit={create} onClose={closeCreate} />}
    </main>
  )
}
