import { useEffect, useRef, useState } from 'react'
import Facade from './Facade'

/** The building waits. Tap "Enter the gallery" and the doors open, then the view zooms into the hall. */
export default function Entrance({ name, colors, avatar, ready, onDone }) {
  const [started, setStarted] = useState(false)
  const [phase, setPhase] = useState('closed') // closed → open → zoom → fade
  const done = useRef(onDone)
  done.current = onDone

  useEffect(() => {
    if (!started || !ready) return
    const timers = [
      setTimeout(() => setPhase('open'), 100),
      setTimeout(() => setPhase('zoom'), 800),
      setTimeout(() => setPhase('fade'), 1600),
      setTimeout(() => done.current(), 2050),
    ]
    return () => timers.forEach(clearTimeout)
  }, [started, ready])

  const open = phase !== 'closed'
  const zoom = phase === 'zoom' || phase === 'fade'

  return (
    <div
      className={`entrance ${open ? 'open' : ''} ${phase === 'fade' ? 'fade' : ''}`}
      style={{ '--sky': colors.sky, '--door': colors.door, '--wall': colors.wall }}
    >
      <div className={`facade-wrap ${zoom ? 'zoom' : ''}`}>
        <Facade name={name} colors={colors} door={false} />
        <div className="doorway">
          <div className="inside" />
          <div className="door l" />
          <div className="door r" />
        </div>
        {avatar && <img className={`ent-avatar ${started ? 'gone' : ''}`} src={avatar} alt="" draggable="false" />}
      </div>
      <button
        className={`enter-btn ${started ? 'gone' : ''}`}
        onClick={() => setStarted(true)}
        disabled={started}
      >
        {started && !ready ? 'Opening…' : 'Enter the gallery'}
      </button>
    </div>
  )
}
