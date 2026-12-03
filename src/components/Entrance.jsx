import { useEffect, useRef, useState } from 'react'
import Facade from './Facade'

/** Doors open, then the view zooms through the doorway into the hall. Tap to skip. */
export default function Entrance({ name, colors, ready, onDone }) {
  const [phase, setPhase] = useState('closed') // closed → open → zoom → fade
  const done = useRef(onDone)
  done.current = onDone

  useEffect(() => {
    if (!ready) return
    const timers = [
      setTimeout(() => setPhase('open'), 250),
      setTimeout(() => setPhase('zoom'), 950),
      setTimeout(() => setPhase('fade'), 1750),
      setTimeout(() => done.current(), 2200),
    ]
    return () => timers.forEach(clearTimeout)
  }, [ready])

  const open = phase !== 'closed'
  const zoom = phase === 'zoom' || phase === 'fade'

  return (
    <div
      className={`entrance ${open ? 'open' : ''} ${phase === 'fade' ? 'fade' : ''}`}
      style={{ '--sky': colors.sky, '--door': colors.door, '--wall': colors.wall }}
      onClick={() => ready && done.current()}
    >
      <div className={`facade-wrap ${zoom ? 'zoom' : ''}`}>
        <Facade name={name} colors={colors} door={false} />
        <div className="doorway">
          <div className="inside" />
          <div className="door l" />
          <div className="door r" />
        </div>
      </div>
      <div className="entrance-label">{ready ? 'Tap to skip' : 'Opening the doors…'}</div>
    </div>
  )
}
