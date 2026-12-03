import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { frameOf, reduceMotion } from '../lib'

const EASE_OUT = 'cubic-bezier(.2,.8,.2,1)'

/** Full-screen view of one piece. The frame grows out of its spot on the wall (FLIP animation). */
export default function FocusView({
  museum, colors, artworks, index, isOwner, paused,
  getSourceRect, onClose, onStep, onEdit, onDelete, onMove,
}) {
  const art = artworks[index]
  const frameRef = useRef(null)
  const imgRef = useRef(null)
  const prevIdx = useRef(index)
  const swiped = useRef(false)
  const start = useRef(null)
  const closing = useRef(false)
  const [shown, setShown] = useState(false)
  const [zoom, setZoom] = useState(false)
  const [origin, setOrigin] = useState('50% 50%')
  const [confirmDel, setConfirmDel] = useState(false)

  // Opening: grow from the frame on the wall.
  useLayoutEffect(() => {
    const fr = frameRef.current
    fr.style.opacity = '0'
    let cancelled = false
    ;(async () => {
      try { await imgRef.current.decode() } catch { /* still show it */ }
      if (cancelled) return
      const src = getSourceRect(index)
      const dst = fr.getBoundingClientRect()
      fr.style.opacity = ''
      setShown(true)
      if (!reduceMotion() && src && dst.width) {
        fr.animate(
          [
            { transform: `translate(${src.left - dst.left}px,${src.top - dst.top}px) scale(${src.width / dst.width},${src.height / dst.height})` },
            { transform: 'none' },
          ],
          { duration: 540, easing: EASE_OUT },
        )
      }
    })()
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Stepping to another piece: slide in from the side.
  useEffect(() => {
    if (prevIdx.current === index) return
    const dir = index > prevIdx.current ? 1 : -1
    prevIdx.current = index
    setZoom(false)
    setConfirmDel(false)
    if (!reduceMotion()) {
      frameRef.current?.animate(
        [{ opacity: 0, transform: `translateX(${dir * 40}px)` }, { opacity: 1, transform: 'none' }],
        { duration: 320, easing: 'ease-out' },
      )
    }
  }, [index])

  async function close() {
    if (closing.current) return
    closing.current = true
    setZoom(false)
    setShown(false)
    const fr = frameRef.current
    const a = getSourceRect(index)
    if (!reduceMotion() && a && fr) {
      const b = fr.getBoundingClientRect()
      const anim = fr.animate(
        [
          { transform: 'none' },
          { transform: `translate(${a.left - b.left}px,${a.top - b.top}px) scale(${a.width / b.width},${a.height / b.height})` },
        ],
        { duration: 380, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' },
      )
      try { await anim.finished } catch { /* interrupted */ }
    }
    onClose()
  }

  useEffect(() => {
    const onKey = (e) => {
      if (paused) return
      if (e.key === 'Escape') close()
      else if (e.key === 'ArrowRight') onStep(1)
      else if (e.key === 'ArrowLeft') onStep(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  useEffect(() => {
    if (!confirmDel) return
    const t = setTimeout(() => setConfirmDel(false), 3500)
    return () => clearTimeout(t)
  }, [confirmDel])

  if (!art) return null

  const pointOrigin = (e) => {
    const el = e.currentTarget
    const { offsetX, offsetY } = e.nativeEvent
    setOrigin(`${((offsetX / el.offsetWidth) * 100).toFixed(1)}% ${((offsetY / el.offsetHeight) * 100).toFixed(1)}%`)
  }

  return (
    <div
      className={`focus ${shown ? 'show' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label={art.title}
      onClick={(e) => e.target === e.currentTarget && close()}
    >
      <div className="f-top">
        <span className="f-count">{index + 1} / {artworks.length}</span>
        <div className="f-nav">
          <button className="round" onClick={() => onStep(-1)} disabled={index === 0} aria-label="Previous piece">‹</button>
          <button className="round" onClick={() => onStep(1)} disabled={index === artworks.length - 1} aria-label="Next piece">›</button>
          <button className="round" onClick={close} aria-label="Back to the hall">✕</button>
        </div>
      </div>

      <div
        className="f-stage"
        onPointerDown={(e) => { start.current = { x: e.clientX, y: e.clientY } }}
        onPointerUp={(e) => {
          if (!start.current) return
          const dx = e.clientX - start.current.x
          const dy = e.clientY - start.current.y
          start.current = null
          if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) && !zoom) {
            swiped.current = true
            onStep(dx < 0 ? 1 : -1)
            setTimeout(() => { swiped.current = false }, 60)
          }
        }}
      >
        <div className={`f-frame fr-${frameOf(art, colors)}`} ref={frameRef}>
          <div className="mat">
            <img
              ref={imgRef}
              src={art.url}
              alt={art.title}
              draggable={false}
              className={zoom ? 'zoomed' : ''}
              style={{ transformOrigin: origin }}
              onClick={(e) => {
                if (swiped.current) return
                pointOrigin(e)
                setZoom((z) => !z)
              }}
              onMouseMove={(e) => zoom && pointOrigin(e)}
            />
          </div>
        </div>
      </div>

      <div className="f-plaque">
        <h2>{art.title}</h2>
        <p className="meta">{[museum.owner_name, art.year, art.medium].filter(Boolean).join(' · ')}</p>
        {art.note && <p className="note">{art.note}</p>}
      </div>

      {isOwner ? (
        <div className="owner-tools">
          <button className="btn btn-sm btn-light" onClick={() => onMove(-1)} disabled={index === 0}>← Move</button>
          <button className="btn btn-sm btn-light" onClick={onEdit}>Edit plaque &amp; frame</button>
          <button className="btn btn-sm btn-light" onClick={() => onMove(1)} disabled={index === artworks.length - 1}>Move →</button>
          <button
            className={`btn btn-sm btn-danger ${confirmDel ? 'armed' : ''}`}
            onClick={() => (confirmDel ? onDelete() : setConfirmDel(true))}
          >
            {confirmDel ? 'Tap again to delete' : 'Delete'}
          </button>
        </div>
      ) : (
        <p className="f-hint">Tap the art to zoom · swipe for the next piece</p>
      )}
    </div>
  )
}
