import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Hall from '../components/Hall'
import FocusView from '../components/FocusView'
import Entrance from '../components/Entrance'
import ArtworkForm from '../components/ArtworkForm'
import MuseumForm from '../components/MuseumForm'
import Customize from '../components/Customize'
import Modal from '../components/Modal'
import { useAuth } from '../auth'
import { useToast } from '../components/Toast'
import { supabase, BUCKET } from '../supabase'
import {
  compressImage, copyText, friendlyError, hallVars, museumLink, reduceMotion, resolveColors, VISIBILITY, withUrl,
} from '../lib'

const ShareIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
    <path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1" /><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1" />
  </svg>
)

export default function Museum() {
  const { slug } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const hallRef = useRef(null)
  const detailsRef = useRef(null)

  const [museum, setMuseum] = useState(null)
  const [artworks, setArtworks] = useState([])
  const [status, setStatus] = useState('loading') // loading | ready | missing | error
  const [entering, setEntering] = useState(!reduceMotion())
  const [hallIdx, setHallIdx] = useState(0)
  const [focusIdx, setFocusIdx] = useState(null)
  const [startPart, setStartPart] = useState(null)
  const [modal, setModal] = useState(null) // 'add' | 'edit' | 'settings' | 'menu' | 'customize'

  const isOwner = Boolean(user && museum && user.id === museum.owner_id)
  const colors = useMemo(() => resolveColors(museum?.colors), [museum])

  // ---------- Load ----------
  useEffect(() => {
    let alive = true
    ;(async () => {
      const { data: m, error } = await supabase.from('museums').select('*').eq('slug', slug).maybeSingle()
      if (!alive) return
      if (error) return setStatus('error')
      if (!m) return setStatus('missing')
      const { data: a, error: e2 } = await supabase
        .from('artworks').select('*').eq('museum_id', m.id)
        .order('position').order('created_at')
      if (!alive) return
      if (e2) return setStatus('error')
      setMuseum(m)
      setArtworks((a || []).map(withUrl))
      setStatus('ready')
    })()
    return () => { alive = false }
  }, [slug, user?.id])

  // Count one visit per browser per day. The server ignores the owner and private museums.
  const museumId = museum?.id
  useEffect(() => {
    if (!museumId) return
    try {
      const key = `mv:${museumId}`
      const today = new Date().toISOString().slice(0, 10)
      if (localStorage.getItem(key) === today) return
      localStorage.setItem(key, today)
    } catch { /* storage blocked: count it anyway */ }
    supabase.rpc('record_view', { p_museum: museumId }).then(() => {}, () => {})
  }, [museumId])

  useEffect(() => {
    if (museum) document.title = `${museum.name} · MyArt Museum`
  }, [museum])

  const finishEntrance = useCallback(() => {
    setEntering(false)
    window.scrollTo(0, 0)
    hallRef.current?.focus()
  }, [])

  // ---------- Hall keyboard ----------
  useEffect(() => {
    const onKey = (e) => {
      if (modal || focusIdx !== null || entering || status !== 'ready') return
      if (e.target.closest?.('input, textarea')) return
      const h = hallRef.current
      if (!h) return
      if (e.key === 'ArrowRight') { e.preventDefault(); h.goTo(h.getIndex() + 1) }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); h.goTo(h.getIndex() - 1) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [modal, focusIdx, entering, status])

  const stepFocus = (d) => {
    const n = focusIdx + d
    if (n < 0 || n >= artworks.length) return
    setFocusIdx(n)
    hallRef.current?.goTo(n, false)
  }

  // ---------- Owner actions ----------
  async function addArtwork(values, file) {
    const img = await compressImage(file)
    const path = `${user.id}/${museum.id}/${crypto.randomUUID()}.${img.ext}`
    const up = await supabase.storage.from(BUCKET).upload(path, img.blob, {
      contentType: img.type, cacheControl: '31536000', upsert: false,
    })
    if (up.error) throw new Error(up.error.message)
    const position = (artworks.length ? artworks[artworks.length - 1].position : 0) + 1
    const { data, error } = await supabase
      .from('artworks')
      .insert({ ...values, museum_id: museum.id, image_path: path, width: img.width, height: img.height, position })
      .select().single()
    if (error) {
      await supabase.storage.from(BUCKET).remove([path])
      throw new Error(friendlyError(error))
    }
    const nextIndex = artworks.length
    setArtworks((a) => [...a, withUrl(data)])
    setModal(null)
    toast('Added to your museum')
    requestAnimationFrame(() => requestAnimationFrame(() => hallRef.current?.goTo(nextIndex)))
  }

  async function editArtwork(values) {
    const art = artworks[focusIdx]
    const { data, error } = await supabase.from('artworks').update(values).eq('id', art.id).select().single()
    if (error) throw new Error(friendlyError(error))
    setArtworks((list) => list.map((a) => (a.id === art.id ? withUrl(data) : a)))
    setModal(null)
    toast('Saved')
  }

  async function deleteArtwork() {
    const art = artworks[focusIdx]
    const { error } = await supabase.from('artworks').delete().eq('id', art.id)
    if (error) return toast(friendlyError(error))
    await supabase.storage.from(BUCKET).remove([art.image_path])
    const remaining = artworks.filter((a) => a.id !== art.id)
    setArtworks(remaining)
    setFocusIdx(remaining.length ? Math.min(focusIdx, remaining.length - 1) : null)
    toast('Removed')
  }

  async function moveArtwork(d) {
    const i = focusIdx
    const j = i + d
    if (j < 0 || j >= artworks.length) return
    const a = artworks[i]
    const b = artworks[j]
    let pa = a.position
    let pb = b.position
    if (pa === pb) { pa = i + 1; pb = j + 1 }
    const [r1, r2] = await Promise.all([
      supabase.from('artworks').update({ position: pb }).eq('id', a.id),
      supabase.from('artworks').update({ position: pa }).eq('id', b.id),
    ])
    if (r1.error || r2.error) return toast(friendlyError(r1.error || r2.error))
    const list = [...artworks]
    list[i] = { ...b, position: pa }
    list[j] = { ...a, position: pb }
    setArtworks(list)
    setFocusIdx(j)
    requestAnimationFrame(() => hallRef.current?.goTo(j, false))
  }

  async function saveMuseum(values) {
    const { data, error } = await supabase.from('museums').update(values).eq('id', museum.id).select().single()
    if (error) throw new Error(friendlyError(error))
    setMuseum(data)
    setModal(null)
    toast('Saved')
  }

  async function deleteMuseum() {
    const paths = artworks.map((a) => a.image_path)
    const { error } = await supabase.from('museums').delete().eq('id', museum.id)
    if (error) throw new Error(friendlyError(error))
    if (paths.length) await supabase.storage.from(BUCKET).remove(paths)
    toast('Museum deleted')
    navigate('/dashboard')
  }

  async function share() {
    setModal(null)
    const url = museumLink(museum.slug)
    const ok = await copyText(url)
    if (museum.visibility === 'private') {
      toast('This museum is private. Make it Public or Unlisted in Settings so others can open the link.')
    } else {
      toast(ok ? 'Link copied!' : `Share this link: ${url}`)
    }
  }

  // ---------- Render ----------
  if (status === 'missing' || status === 'error') {
    return (
      <main className="page center-page">
        <div className="empty-state">
          <h2>{status === 'missing' ? 'This museum is closed' : 'Something went wrong'}</h2>
          <p>{status === 'missing'
            ? "There's no museum at this link. It may be private or deleted."
            : "We couldn't load this museum. Check your connection and try again."}</p>
          <Link className="btn btn-primary" to="/">Go home</Link>
        </div>
      </main>
    )
  }

  const count = artworks.length
  const countLabel = count === 0
    ? (isOwner ? 'No art yet' : '')
    : hallIdx < count ? `${hallIdx + 1} of ${count}` : 'Add art'

  return (
    <div className={`museum-root wall-${colors.wallStyle}`} style={hallVars(colors)}>
      {status === 'ready' && (
        <section className="hall" aria-label={museum.name}>
          <Hall
            ref={hallRef}
            museum={museum}
            colors={colors}
            artworks={artworks}
            isOwner={isOwner}
            onOpen={(i) => setFocusIdx(i)}
            onAdd={() => setModal('add')}
            onIndexChange={setHallIdx}
          />
          {count > 0 && (
            <button
              className={`scroll-hint ${isOwner ? 'right' : ''}`}
              onClick={() => detailsRef.current?.scrollIntoView({ behavior: 'smooth' })}
              aria-label="Scroll down to read about each piece"
            >⌄</button>
          )}
          {isOwner && (
            <div className="look-bar" role="group" aria-label="Change the look of this hall">
              {[['wall', 'Wall'], ['floor', 'Floor'], ['frame', 'Frames']].map(([k, l]) => (
                <button key={k} onClick={() => { setStartPart(k); setModal('customize') }}>
                  <i style={{ background: colors[k] }} />{l}
                </button>
              ))}
            </div>
          )}
          <header className="hall-bar">
            <button className="icon-btn" onClick={() => navigate(isOwner ? '/dashboard' : '/')} aria-label={isOwner ? 'Back to my museums' : 'Back home'}>←</button>
            <div className="hall-title">
              <b>{museum.name}</b>
              <small>
                {countLabel}
                {isOwner && ` · ${museum.views || 0} ${museum.views === 1 ? 'view' : 'views'}`}
                {isOwner && museum.visibility !== 'public' && ` · ${VISIBILITY[museum.visibility].label}`}
              </small>
            </div>
            {isOwner ? (
              <button className="icon-btn" onClick={() => setModal('menu')} aria-label="Museum options">⋯</button>
            ) : (
              <button className="icon-btn" onClick={share} aria-label="Copy share link"><ShareIcon /></button>
            )}
          </header>
        </section>
      )}

      {status === 'ready' && count > 0 && (
        <section className="details" ref={detailsRef} aria-label="About the art">
          <h2>{museum.name}</h2>
          <p className="d-sub">{count} {count === 1 ? 'piece' : 'pieces'}{museum.owner_name ? ` · by ${museum.owner_name}` : ''}</p>
          <div className="d-list">
            {artworks.map((a) => (
              <article className="d-item" key={a.id}>
                <div className="d-frame"><img src={a.url} alt={a.title} loading="lazy" /></div>
                <div className="d-text">
                  <h3>{a.title}</h3>
                  {(a.year || a.medium) && <p className="d-meta">{[a.medium, a.year].filter(Boolean).join(' · ')}</p>}
                  {a.note && <p className="d-note">{a.note}</p>}
                </div>
              </article>
            ))}
          </div>
          <button className="d-top" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>↑ Back to the hall</button>
        </section>
      )}

      {entering && (
        <Entrance name={museum?.name || ''} colors={colors} avatar={museum?.avatar_url} ready={status === 'ready'} onDone={finishEntrance} />
      )}
      {!entering && status === 'loading' && <div className="page-loading"><span className="spinner" /></div>}

      {focusIdx !== null && artworks[focusIdx] && (
        <FocusView
          museum={museum}
          colors={colors}
          artworks={artworks}
          index={focusIdx}
          isOwner={isOwner}
          paused={modal !== null}
          getSourceRect={(i) => hallRef.current?.getFrameRect(i)}
          onClose={() => { setFocusIdx(null); hallRef.current?.focus() }}
          onStep={stepFocus}
          onEdit={() => setModal('edit')}
          onDelete={deleteArtwork}
          onMove={moveArtwork}
        />
      )}

      {modal === 'menu' && (
        <Modal onClose={() => setModal(null)} label="Museum options">
          <div className="sheet menu">
            <button onClick={() => { setStartPart(null); setModal('customize') }}>Customize look</button>
            <button onClick={() => setModal('add')}>Add art</button>
            <button onClick={() => setModal('settings')}>Name &amp; visibility</button>
            <button onClick={share}>Copy share link</button>
            <button className="menu-cancel" onClick={() => setModal(null)}>Close</button>
          </div>
        </Modal>
      )}
      {modal === 'customize' && (
        <Customize
          name={museum.name}
          initial={colors}
          start={startPart}
          onSave={(c) => saveMuseum({ colors: c })}
          onClose={() => setModal(null)}
        />
      )}
      {modal === 'add' && <ArtworkForm mode="add" defaultFrame={colors.frameStyle} onSubmit={addArtwork} onClose={() => setModal(null)} />}
      {modal === 'edit' && focusIdx !== null && (
        <ArtworkForm mode="edit" defaultFrame={colors.frameStyle} initial={artworks[focusIdx]} onSubmit={editArtwork} onClose={() => setModal(null)} />
      )}
      {modal === 'settings' && (
        <MuseumForm mode="settings" initial={museum} onSubmit={saveMuseum} onDelete={deleteMuseum} onClose={() => setModal(null)} />
      )}
    </div>
  )
}
