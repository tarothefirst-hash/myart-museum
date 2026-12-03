import { forwardRef, useCallback, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react'
import { frameOf, reduceMotion } from '../lib'

/**
 * The walkable hallway: a native horizontal scroller with scroll-snap,
 * one "bay" per artwork. Colors come from CSS variables set by the museum page.
 */
const Hall = forwardRef(function Hall({ museum, colors, artworks, isOwner, onOpen, onAdd, onIndexChange }, ref) {
  const scRef = useRef(null)
  const raf = useRef(0)
  const idxRef = useRef(-1)
  const [idx, setIdx] = useState(0)

  const getBays = () => (scRef.current ? [...scRef.current.querySelectorAll('.bay')] : [])

  const update = useCallback(() => {
    raf.current = 0
    const sc = scRef.current
    if (!sc || !sc.clientWidth) return
    const vw = sc.clientWidth
    const mid = sc.scrollLeft + vw / 2
    const motion = !reduceMotion()
    let best = 0
    let bestDist = Infinity
    getBays().forEach((bay, i) => {
      const o = Math.abs((bay.offsetLeft + bay.offsetWidth / 2 - mid) / vw)
      const a = Math.min(o, 1)
      const inner = bay.firstElementChild
      if (motion) inner.style.transform = `scale(${(1 - a * 0.12).toFixed(3)})`
      inner.style.opacity = (1 - a * 0.45).toFixed(2)
      if (o < bestDist) { bestDist = o; best = i }
    })
    if (best !== idxRef.current) {
      idxRef.current = best
      setIdx(best)
      onIndexChange?.(best)
    }
  }, [onIndexChange])

  useLayoutEffect(() => { update() }, [artworks, isOwner, update])

  useLayoutEffect(() => {
    const onResize = () => update()
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [update])

  const goTo = useCallback((i, smooth = true) => {
    const bays = getBays()
    if (!bays.length) return
    const bay = bays[Math.max(0, Math.min(bays.length - 1, i))]
    const sc = scRef.current
    sc.scrollTo({
      left: bay.offsetLeft - (sc.clientWidth - bay.offsetWidth) / 2,
      behavior: smooth && !reduceMotion() ? 'smooth' : 'auto',
    })
    if (!smooth) update()
  }, [update])

  useImperativeHandle(ref, () => ({
    goTo,
    getIndex: () => Math.max(0, idxRef.current),
    getFrameRect: (i) => getBays()[i]?.querySelector('.frame')?.getBoundingClientRect() ?? null,
    focus: () => scRef.current?.focus({ preventScroll: true }),
  }), [goTo])

  const onScroll = () => { if (!raf.current) raf.current = requestAnimationFrame(update) }

  const showEmpty = !isOwner && artworks.length === 0
  const bayCount = artworks.length + (isOwner ? 1 : 0) + (showEmpty ? 1 : 0)

  return (
    <>
      <div className="floor" />
      <div className="scroller" ref={scRef} onScroll={onScroll} tabIndex={0} aria-label="Artworks. Swipe sideways to walk the hall.">
        <div className="spacer" />
        {artworks.map((a, i) => (
          <div className="bay" key={a.id}>
            <div className="bay-inner">
              <button className={`frame fr-${frameOf(a, colors)}`} onClick={() => onOpen(i)} aria-label={`Look closer at ${a.title}`}>
                <div className="mat">
                  <img
                    src={a.url} alt={a.title}
                    width={a.width || undefined} height={a.height || undefined}
                    loading={i < 3 ? 'eager' : 'lazy'} decoding="async" draggable={false}
                  />
                </div>
              </button>
              <div className="plaque">
                <b>{a.title}</b>
                <span>{[museum.owner_name, a.year].filter(Boolean).join(' · ')}</span>
              </div>
            </div>
          </div>
        ))}
        {isOwner && (
          <div className="bay">
            <div className="bay-inner">
              <button className="add-frame" onClick={onAdd}><span>+</span>Add art</button>
              <div className="plaque"><b>Your next piece</b><span>Upload &amp; name it</span></div>
            </div>
          </div>
        )}
        {showEmpty && (
          <div className="bay">
            <div className="bay-inner"><p className="empty-wall">No art on the walls yet.<br />Check back soon.</p></div>
          </div>
        )}
        <div className="spacer" />
      </div>
      {bayCount > 1 && (
        <nav className="hall-nav" aria-label="Walk the hall">
          <button className="round" onClick={() => goTo(idx - 1)} disabled={idx === 0} aria-label="Previous piece">‹</button>
          {bayCount <= 12 && (
            <div className="dots">{Array.from({ length: bayCount }, (_, i) => <i key={i} className={i === idx ? 'on' : ''} />)}</div>
          )}
          <button className="round" onClick={() => goTo(idx + 1)} disabled={idx >= bayCount - 1} aria-label="Next piece">›</button>
        </nav>
      )}
    </>
  )
})

export default Hall
