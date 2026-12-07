import { useEffect, useRef, useState } from 'react'
import Facade from './Facade'
import { hallVars, reduceMotion } from '../lib'

/** First screen: the building. Tap "Enter the gallery" to walk in. Scroll down for all the art in a grid. */
export default function Entrance({ name, colors, avatar, artworks = [], ready, onOpenArt, onDone }) {
  const [started, setStarted] = useState(false)
  const [phase, setPhase] = useState('closed') // closed → open → zoom → fade
  const root = useRef(null)
  const done = useRef(onDone)
  done.current = onDone
  const still = useRef(reduceMotion())

  useEffect(() => {
    if (!started || !ready) return
    if (still.current) { done.current(); return }
    const timers = [
      setTimeout(() => setPhase('open'), 100),
      setTimeout(() => setPhase('zoom'), 800),
      setTimeout(() => setPhase('fade'), 1600),
      setTimeout(() => done.current(), 2050),
    ]
    return () => timers.forEach(clearTimeout)
  }, [started, ready])

  // Entering from further down the page: scroll back to the building first so the doors are in view.
  function enter() {
    const el = root.current
    if (el && el.scrollTop > 8) {
      el.scrollTo({ top: 0, behavior: 'smooth' })
      setTimeout(() => setStarted(true), 450)
    } else setStarted(true)
  }

  const open = phase !== 'closed'
  const zoom = phase === 'zoom' || phase === 'fade'
  const hasArt = artworks.length > 0

  return (
    <div
      ref={root}
      className={`entrance ${open ? 'open' : ''} ${phase === 'fade' ? 'fade' : ''} ${started ? 'locked' : ''}`}
      style={{ ...hallVars(colors), '--door': colors.door }}
    >
      <div className="ent-screen">
        <div className={`facade-wrap ${zoom ? 'zoom' : ''}`}>
          <Facade name={name} colors={colors} door={false} />
          <div className="doorway">
            <div className="inside" />
            <div className="door l" />
            <div className="door r" />
          </div>
          {avatar && <img className={`ent-avatar ${started ? 'gone' : ''}`} src={avatar} alt="" draggable="false" />}
        </div>
        <button className={`enter-btn ${started ? 'gone' : ''}`} onClick={enter} disabled={started}>
          {started && !ready ? 'Opening…' : 'Enter the gallery'}
        </button>
        {hasArt && !started && <div className="ent-hint" aria-hidden="true">Scroll down to see the art<span>⌄</span></div>}
      </div>

      {hasArt && (
        <section className={`ent-grid ${started ? 'gone' : ''}`} aria-label="All the art">
          <h2>{artworks.length} {artworks.length === 1 ? 'piece' : 'pieces'}</h2>
          <div className="g-grid">
            {artworks.map((a, i) => (
              <button className="g-item" key={a.id} data-thumb={i} onClick={() => onOpenArt(i)} aria-label={`Open ${a.title}`}>
                <span className="g-frame"><img src={a.url} alt="" decoding="async" /></span>
                <b>{a.title}</b>
                {(a.medium || a.year) && <small>{[a.medium, a.year].filter(Boolean).join(' · ')}</small>}
                {a.note && <span className="g-note">{a.note}</span>}
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
