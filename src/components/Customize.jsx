import { useEffect, useRef, useState } from 'react'
import Facade from './Facade'
import GalleryPreview from './GalleryPreview'
import { BUILDING_PARTS, GALLERY_PARTS, PRESETS, SWATCHES, WALL_STYLES, FRAME_STYLES } from '../lib'

const PART_KEYS = [...BUILDING_PARTS, ...GALLERY_PARTS].map((p) => p.key)

/** Full-screen editor: pick a starting style, then recolor any part, and choose wall and frame styles. */
export default function Customize({ name, initial, start, onSave, onClose }) {
  const [colors, setColors] = useState(initial)
  const [history, setHistory] = useState([])
  const [tab, setTab] = useState(start ? 'gallery' : 'building')
  const [active, setActive] = useState(start || null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const lastPush = useRef(0)

  const parts = tab === 'building' ? BUILDING_PARTS : GALLERY_PARTS
  const changed = JSON.stringify(colors) !== JSON.stringify(initial)
  // Colors already used somewhere in this museum, so an earlier pick is one tap away.
  const used = [...new Set(PART_KEYS.map((k) => colors[k]))]

  // Every change goes through here so it can be undone. Dragging the color
  // picker fires many changes; those close together count as one step.
  function change(next) {
    const now = Date.now()
    if (now - lastPush.current > 500) setHistory((h) => [...h.slice(-49), colors])
    lastPush.current = now
    setColors(next)
  }
  const setColor = (key, value) => change({ ...colors, [key]: value.toLowerCase() })

  function undo() {
    if (!history.length) return
    setColors(history[history.length - 1])
    setHistory((h) => h.slice(0, -1))
    lastPush.current = 0
  }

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
        <div className="cz-head-r">
          <button className="btn btn-light btn-sm" onClick={undo} disabled={busy || !history.length} aria-label="Undo">↶ Undo</button>
          <button className="btn btn-primary btn-sm" onClick={save} disabled={busy || !changed}>
            {busy ? 'Saving…' : 'Save'}
          </button>
        </div>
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
              <button key={key} className="preset" onClick={() => change({ ...colors, ...p.colors })}>
                <i>{[p.colors.roof, p.colors.columns, p.colors.door].map((col, i) => <span key={i} style={{ background: col }} />)}</i>
                {p.label}
              </button>
            ))}
          </div>

          {tab === 'gallery' && (
            <>
              <p className="cz-label">Wall style</p>
              <div className="chips">
                {WALL_STYLES.map((s) => (
                  <button key={s.key} className={`chip ${colors.wallStyle === s.key ? 'on' : ''}`} onClick={() => change({ ...colors, wallStyle: s.key })}>
                    {s.label}
                  </button>
                ))}
              </div>
              <p className="cz-label">Frame style <span>(you can also pick a frame for each piece)</span></p>
              <div className="chips">
                {FRAME_STYLES.map((s) => (
                  <button key={s.key} className={`chip ${colors.frameStyle === s.key ? 'on' : ''}`} onClick={() => change({ ...colors, frameStyle: s.key })}>
                    {s.label}
                  </button>
                ))}
              </div>
            </>
          )}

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
                    <div className="swatch-wrap">
                      <p className="swatch-title">Used in your museum</p>
                      <div className="swatches">
                        {used.map((s) => (
                          <button key={s} className={`swatch-btn ${colors[p.key] === s ? 'on' : ''}`} style={{ background: s }} aria-label={`Use ${s}`} onClick={() => setColor(p.key, s)} />
                        ))}
                      </div>
                      <p className="swatch-title">More colors</p>
                      <div className="swatches">
                        {SWATCHES.map((s) => (
                          <button key={s} className={`swatch-btn ${colors[p.key] === s ? 'on' : ''}`} style={{ background: s }} aria-label={`Use ${s}`} onClick={() => setColor(p.key, s)} />
                        ))}
                        <label className="custom-color">
                          Custom
                          <input type="color" value={colors[p.key]} onChange={(e) => setColor(p.key, e.target.value)} />
                        </label>
                      </div>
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
