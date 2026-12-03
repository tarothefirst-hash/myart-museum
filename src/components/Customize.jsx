import { useEffect, useState } from 'react'
import Facade from './Facade'
import GalleryPreview from './GalleryPreview'
import { BUILDING_PARTS, GALLERY_PARTS, PRESETS, SWATCHES } from '../lib'

/** Full-screen color editor: pick a starting style, then recolor any part of the building or gallery. */
export default function Customize({ name, initial, onSave, onClose }) {
  const [colors, setColors] = useState(initial)
  const [tab, setTab] = useState('building')
  const [active, setActive] = useState(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const parts = tab === 'building' ? BUILDING_PARTS : GALLERY_PARTS
  const changed = JSON.stringify(colors) !== JSON.stringify(initial)
  const setColor = (key, value) => setColors((c) => ({ ...c, [key]: value.toLowerCase() }))

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && !busy && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [busy, onClose])

  async function save() {
    setBusy(true)
    setErr('')
    try {
      await onSave(colors)
    } catch (e) {
      setErr(e.message || 'Could not save.')
      setBusy(false)
    }
  }

  function switchTab(t) {
    setTab(t)
    setActive(null)
  }

  return (
    <div className="cz" role="dialog" aria-modal="true" aria-label="Customize your museum">
      <header className="cz-head">
        <button className="btn btn-ghost btn-sm" onClick={onClose} disabled={busy}>Cancel</button>
        <h2>Customize</h2>
        <button className="btn btn-primary btn-sm" onClick={save} disabled={busy || !changed}>
          {busy ? 'Saving…' : 'Save'}
        </button>
      </header>

      <div className="cz-body">
        <div className="cz-preview">
          {tab === 'building'
            ? <Facade name={name} colors={colors} highlight={active} />
            : <GalleryPreview colors={colors} highlight={active} />}
        </div>

        <div className="cz-controls">
          <div className="seg" role="tablist">
            <button role="tab" aria-selected={tab === 'building'} className={tab === 'building' ? 'on' : ''} onClick={() => switchTab('building')}>Building</button>
            <button role="tab" aria-selected={tab === 'gallery'} className={tab === 'gallery' ? 'on' : ''} onClick={() => switchTab('gallery')}>Gallery</button>
          </div>

          <p className="cz-label">Start from a style</p>
          <div className="presets">
            {Object.entries(PRESETS).map(([key, p]) => (
              <button key={key} className="preset" onClick={() => setColors({ ...p.colors })}>
                <i>{[p.colors.roof, p.colors.columns, p.colors.door].map((col, i) => <span key={i} style={{ background: col }} />)}</i>
                {p.label}
              </button>
            ))}
          </div>

          <p className="cz-label">Tap a part to change its color</p>
          <div className="parts">
            {parts.map((p) => {
              const open = active === p.key
              return (
                <div className={`part ${open ? 'open' : ''}`} key={p.key}>
                  <button className="part-row" onClick={() => setActive(open ? null : p.key)} aria-expanded={open}>
                    <span className="dot" style={{ background: colors[p.key] }} />
                    {p.label}
                    <small>{colors[p.key]}</small>
                  </button>
                  {open && (
                    <div className="swatches">
                      {SWATCHES.map((s) => (
                        <button
                          key={s}
                          className={`swatch-btn ${colors[p.key] === s ? 'on' : ''}`}
                          style={{ background: s }}
                          aria-label={`Use ${s}`}
                          onClick={() => setColor(p.key, s)}
                        />
                      ))}
                      <label className="custom-color">
                        Custom
                        <input type="color" value={colors[p.key]} onChange={(e) => setColor(p.key, e.target.value)} />
                      </label>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
          {err && <p className="form-error" role="alert">{err}</p>}
        </div>
      </div>
    </div>
  )
}
